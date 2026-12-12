#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';

// ================= 基础配置 =================
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const DEFAULT_HTMLS = [
  'index.html',
  'sales-data-editor.html',
  'sales-estimator.html',
  'sales-increment.html',
];

const IGNORE_DIRS = new Set([
  'node_modules',
  '.git',
  '.github',
  '.wrangler',
  '.vscode',
  'dist',
  'build',
  'docs',
  'scripts',
  'services',
  'tests',
]);

// 解析命令行参数：支持自定义 HTML 列表与 --out 输出路径
const args = process.argv.slice(2);
const outFlagIdx = args.indexOf('--out');
let outArg = 'docs/deps-graph.json';
if (outFlagIdx !== -1 && args[outFlagIdx + 1]) {
  outArg = args[outFlagIdx + 1];
  args.splice(outFlagIdx, 2);
}
const targetHtmls = args.length > 0 ? args : DEFAULT_HTMLS;

const astCache = new Map();

// ================= 工具函数 =================

/** 递归收集项目目录中所有本地 .js/.mjs 文件 */
function collectAllProjectJs(dir, result = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectAllProjectJs(fullPath, result);
    } else if (/\.(js|mjs)$/i.test(entry.name)) {
      result.push(path.relative(projectRoot, fullPath).replace(/\\/g, '/'));
    }
  }
  return result;
}

/** 安全解析 JS 代码为 AST（兼容 script 与 module） */
function parseJS(code, label) {
  try {
    return acorn.parse(code, {
      ecmaVersion: 'latest',
      sourceType: 'script',
      allowReturnOutsideFunction: true,
    });
  } catch {
    try {
      return acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' });
    } catch (err) {
      console.warn(`[跳过解析失败] ${label}: ${err.message}`);
      return null;
    }
  }
}

/** 提取顶层声明与 window/globalThis 挂载的全局符号 */
function extractGlobalDefines(ast) {
  const defines = new Map();

  const recordDecl = (node) => {
    if (!node) return;
    if (node.type === 'FunctionDeclaration' && node.id) {
      defines.set(node.id.name, 'function');
    } else if (node.type === 'ClassDeclaration' && node.id) {
      defines.set(node.id.name, 'class');
    } else if (node.type === 'VariableDeclaration') {
      for (const decl of node.declarations) {
        if (decl.id.type === 'Identifier') {
          const isFn =
            decl.init &&
            (decl.init.type === 'ArrowFunctionExpression' ||
              decl.init.type === 'FunctionExpression');
          defines.set(decl.id.name, isFn ? 'function' : 'object/var');
        }
      }
    } else if (node.type === 'ExportNamedDeclaration' && node.declaration) {
      recordDecl(node.declaration);
    }
  };

  for (const node of ast.body) {
    recordDecl(node);
  }

  walk.simple(ast, {
    AssignmentExpression(node) {
      if (
        node.left.type === 'MemberExpression' &&
        !node.left.computed &&
        node.left.object.type === 'Identifier' &&
        (node.left.object.name === 'window' || node.left.object.name === 'globalThis') &&
        node.left.property.type === 'Identifier'
      ) {
        const isFn =
          node.right.type === 'ArrowFunctionExpression' ||
          node.right.type === 'FunctionExpression';
        defines.set(node.left.property.name, isFn ? 'window-fn' : 'window-prop');
      }
    },
  });

  return defines;
}

/** 读取并缓存外部 JS 文件 */
function loadExternalScript(absPath, relPath) {
  if (astCache.has(relPath)) return astCache.get(relPath);
  const code = fs.readFileSync(absPath, 'utf-8');
  const ast = parseJS(code, relPath);
  const defines = ast ? extractGlobalDefines(ast) : new Map();
  const data = {
    id: relPath,
    type: 'external',
    lines: code.split('\n').length,
    ast,
    defines,
  };
  astCache.set(relPath, data);
  return data;
}

/** 从单个 HTML 提取按顺序加载的本地脚本、内联 script 与 on* DOM 事件 */
function extractScriptsFromHtml(htmlAbsPath, htmlRelPath) {
  const htmlDir = path.dirname(htmlAbsPath);
  const rawHtml = fs.readFileSync(htmlAbsPath, 'utf-8');
  const cleanHtml = rawHtml.replace(/<!--[\s\S]*?-->/g, '');
  const entries = [];
  let inlineIdx = 0;

  const scriptRegex = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = scriptRegex.exec(cleanHtml)) !== null) {
    const attrs = match[1];
    const body = match[2].trim();
    const srcMatch = attrs.match(/\bsrc\s*=\s*["']([^"']+)["']/i);

    if (srcMatch) {
      const rawSrc = srcMatch[1].trim();
      if (/^(https?:)?\/\//i.test(rawSrc) || /^data:/i.test(rawSrc)) continue;

      const cleanSrc = rawSrc.split('?')[0].split('#')[0];
      const absPath = cleanSrc.startsWith('/')
        ? path.resolve(projectRoot, cleanSrc.slice(1))
        : path.resolve(htmlDir, cleanSrc);
      const relPath = path.relative(projectRoot, absPath).replace(/\\/g, '/');

      if (!fs.existsSync(absPath)) {
        console.warn(`[文件不存在] ${htmlRelPath} 引用了 ${rawSrc}`);
        continue;
      }
      entries.push(loadExternalScript(absPath, relPath));
    } else if (body) {
      inlineIdx++;
      const id = `${htmlRelPath}#inline-${inlineIdx}`;
      const ast = parseJS(body, id);
      entries.push({
        id,
        type: 'inline-script',
        lines: body.split('\n').length,
        ast,
        defines: ast ? extractGlobalDefines(ast) : new Map(),
      });
    }
  }

  const eventCodeParts = [];
  const eventRegex = /\bon[a-z]+\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  while ((match = eventRegex.exec(cleanHtml)) !== null) {
    const snippet = (match[1] || match[2] || '').trim();
    if (snippet) eventCodeParts.push(snippet);
  }
  if (eventCodeParts.length > 0) {
    const id = `${htmlRelPath}#dom-events`;
    const code = eventCodeParts.join(';\n');
    const ast = parseJS(code, id);
    entries.push({
      id,
      type: 'html-events',
      lines: eventCodeParts.length,
      ast,
      defines: new Map(),
    });
  }

  return entries;
}

/** 排除声明位、属性键、参数名等非引用标识符 */
function isNonReferenceIdentifier(node, parent) {
  if (!parent) return true;
  if (parent.type === 'MemberExpression' && parent.property === node && !parent.computed) return true;
  if (parent.type === 'Property' && parent.key === node && !parent.computed) return true;
  if (parent.type === 'MethodDefinition' && parent.key === node && !parent.computed) return true;
  if (parent.type === 'VariableDeclarator' && parent.id === node) return true;
  if (
    (parent.type === 'FunctionDeclaration' ||
      parent.type === 'FunctionExpression' ||
      parent.type === 'ClassDeclaration') &&
    parent.id === node
  ) {
    return true;
  }
  if (Array.isArray(parent.params) && parent.params.includes(node)) return true;
  if (parent.type === 'LabeledStatement' && parent.label === node) return true;
  return false;
}

/** 在单个 HTML 作用域内提取跨文件全局调用与引用 */
function extractGlobalReferences(ast, ownDefines, globalSymbolOwner) {
  const refs = new Map();
  const record = (symbol, usageLabel) => {
    if (ownDefines.has(symbol)) return;
    const owner = globalSymbolOwner.get(symbol);
    if (!owner) return;
    if (!refs.has(symbol)) {
      refs.set(symbol, { targetFile: owner, count: 0, usages: new Set() });
    }
    const item = refs.get(symbol);
    item.count += 1;
    if (usageLabel) item.usages.add(usageLabel);
  };

  walk.ancestor(ast, {
    CallExpression(node) {
      const callee = node.callee;
      if (callee.type === 'Identifier') {
        record(callee.name, `${callee.name}()`);
      } else if (
        callee.type === 'MemberExpression' &&
        !callee.computed &&
        callee.object.type === 'Identifier'
      ) {
        const objName = callee.object.name;
        const propName = callee.property.name;
        if (objName === 'window' || objName === 'globalThis') {
          record(propName, `window.${propName}()`);
        } else {
          record(objName, `${objName}.${propName}()`);
        }
      }
    },
    Identifier(node, ancestors) {
      const parent = ancestors[ancestors.length - 2];
      if (parent?.type === 'CallExpression' && parent.callee === node) return;
      if (isNonReferenceIdentifier(node, parent)) return;
      record(node.name, node.name);
    },
  });

  return refs;
}

// ================= 主流程 =================
const pagesReport = {};
const fileAggMap = new Map();
const referencedExternalFiles = new Set();

for (const htmlArg of targetHtmls) {
  const htmlAbs = path.resolve(projectRoot, htmlArg);
  if (!fs.existsSync(htmlAbs)) {
    console.warn(`[跳过不存在的 HTML] ${htmlArg}`);
    continue;
  }

  const htmlRel = path.relative(projectRoot, htmlAbs).replace(/\\/g, '/');
  const scripts = extractScriptsFromHtml(htmlAbs, htmlRel);

  // 1. 构建当前 HTML 独立的全局符号表
  const pageSymbolOwner = new Map();
  const duplicateDefines = [];
  for (const s of scripts) {
    if (s.type === 'external') referencedExternalFiles.add(s.id);
    for (const [sym] of s.defines) {
      if (pageSymbolOwner.has(sym)) {
        duplicateDefines.push({
          symbol: sym,
          first: pageSymbolOwner.get(sym),
          overriddenBy: s.id,
        });
      }
      pageSymbolOwner.set(sym, s.id);
    }
  }

  // 2. 分析当前 HTML 内的文件依赖边
  const pageEdgesMap = new Map();
  for (const s of scripts) {
    if (!fileAggMap.has(s.id)) {
      fileAggMap.set(s.id, {
        file: s.id,
        type: s.type,
        lines: s.lines,
        usedByPages: new Set(),
        defines: Array.from(s.defines.entries()).map(([name, kind]) => ({ name, kind })),
        calls: new Map(),
        calledBy: new Set(),
      });
    }
    const agg = fileAggMap.get(s.id);
    agg.usedByPages.add(htmlRel);

    const refs = s.ast ? extractGlobalReferences(s.ast, s.defines, pageSymbolOwner) : new Map();
    for (const [symbol, info] of refs) {
      if (info.targetFile === s.id) continue;

      const edgeKey = `${s.id}|||${info.targetFile}`;
      if (!pageEdgesMap.has(edgeKey)) pageEdgesMap.set(edgeKey, new Set());
      pageEdgesMap.get(edgeKey).add(symbol);

      const callKey = `${info.targetFile}|||${symbol}`;
      if (!agg.calls.has(callKey)) {
        agg.calls.set(callKey, {
          symbol,
          targetFile: info.targetFile,
          pages: new Set(),
          usages: new Set(),
        });
      }
      const cItem = agg.calls.get(callKey);
      cItem.pages.add(htmlRel);
      info.usages.forEach((u) => cItem.usages.add(u));
    }
  }

  // 回填 calledBy（确保后加载文件被先加载文件调用时也能正确记录）
  for (const [edgeKey] of pageEdgesMap) {
    const [from, to] = edgeKey.split('|||');
    if (fileAggMap.has(to)) fileAggMap.get(to).calledBy.add(from);
  }

  pagesReport[htmlRel] = {
    loadOrder: scripts.map((s) => s.id),
    scriptCount: scripts.length,
    duplicateDefines,
    edges: Array.from(pageEdgesMap.entries()).map(([key, syms]) => {
      const [from, to] = key.split('|||');
      return { from, to, symbols: Array.from(syms) };
    }),
  };
}

// 3. 汇总输出
const files = Array.from(fileAggMap.values()).map((f) => ({
  file: f.file,
  type: f.type,
  lines: f.lines,
  usedByPages: Array.from(f.usedByPages),
  isShared: f.usedByPages.size > 1,
  defines: f.defines,
  calls: Array.from(f.calls.values()).map((c) => ({
    symbol: c.symbol,
    targetFile: c.targetFile,
    pages: Array.from(c.pages),
    usages: Array.from(c.usages),
  })),
  calledBy: Array.from(f.calledBy),
}));

const sharedFiles = files
  .filter((f) => f.type === 'external' && f.isShared)
  .map((f) => ({ file: f.file, usedByPages: f.usedByPages }));

const allProjectJs = collectAllProjectJs(projectRoot);
// HTML script tags cannot describe the server, build, tests or dynamic entry points.
const runtimeGroups = {
  browser: [...referencedExternalFiles].sort(),
  dynamic: ['js/ranking-scan.js','studio/zip-archive.js'],
  worker: allProjectJs.filter(f=>f.endsWith('.mjs')&&f!=='studio-assets.mjs').sort(),
  build: ['studio-assets.mjs',...collectAllProjectJs(path.join(projectRoot,'scripts'))].sort(),
  services: collectAllProjectJs(path.join(projectRoot,'services')).sort(),
  tests: collectAllProjectJs(path.join(projectRoot,'tests')).sort()
};
const classified=new Set(Object.values(runtimeGroups).flat());
const unreferencedFiles = allProjectJs.filter(f=>!classified.has(f));

const output = {
  runtimeGroups,
  generatedAt: new Date().toISOString(),
  entries: Object.keys(pagesReport),
  summary: {
    totalPages: Object.keys(pagesReport).length,
    totalReferencedJs: referencedExternalFiles.size,
    sharedJsCount: sharedFiles.length,
    unreferencedJsCount: unreferencedFiles.length,
  },
  sharedFiles,
  unreferencedFiles,
  pages: pagesReport,
  files,
};

const outPath = path.isAbsolute(outArg) ? outArg : path.resolve(projectRoot, outArg);
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(output, null, 2), 'utf-8');

console.log(
  `扫描完成: ${output.summary.totalPages} 个 HTML | ${output.summary.totalReferencedJs} 个被引用 JS | ${output.summary.sharedJsCount} 个跨页共用 JS | ${output.summary.unreferencedJsCount} 个未引用 JS -> ${path.relative(projectRoot, outPath)}`
);