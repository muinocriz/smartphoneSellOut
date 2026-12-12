import { packageEstimator } from './package-estimator.mjs';
import { mkdir, rm, copyFile, readFile, writeFile, cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { incrementScripts, publicFiles, studioFiles } from './studio-assets.mjs';
import { prepareImageFonts } from './prepare-image-fonts.mjs';
import { generateSalesPanel } from './generate-sales-panel.mjs';
import { MANIFEST_FILE, SNAPSHOT_FILES, verifySnapshot } from './export-db-snapshot.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const gitHead = spawnSync('git', ['rev-parse', 'HEAD'], {cwd:root, encoding:'utf8'});
const sha = gitHead.stdout?.trim();
const commit = gitHead.status === 0 && /^[0-9a-f]{40}$/.test(sha) ? sha : '';

function prepareModulePage(html, prefix = '') {
  const version = commit ? '?v=' + commit : '';
  const page = html.replace('src="js/site-shell.js"', `src="${prefix}js/site-shell.js${version}"`)
    .replace('href="site-shell.css"', `href="${prefix}site-shell.css${version}"`)
    .replace('href="favicon-adaptive.svg"', `href="${prefix}favicon-adaptive.svg"`)
    .replace('src="js/png-runtime.js"', `src="js/png-runtime.js${prefix ? '' : version}"`)
    .replace('src="js/sales-increment.js"', `src="js/sales-increment.js${version}"`)
    .replace('src="js/image-fonts.js"', `src="${prefix}js/image-fonts.js${version}"`);
  return commit ? page.replace('<html ', `<html data-site-commit="${commit}" `) : page;
}
const snapshot = process.env.SALES_SNAPSHOT_DIR;
if (snapshot) await verifySnapshot(snapshot);
const assetSource = file => join(snapshot && SNAPSHOT_FILES.has(file) ? snapshot : root, file);
// 只按白名单复制站点资源，绝不递归复制仓库根目录。
await rm(dist, {recursive:true, force:true});
await mkdir(join(dist, 'studio'), {recursive:true});
await writeFile(join(dist,'_headers'),'/studio/bundle-*.js\n  Cache-Control: public, max-age=31536000, immutable\n/image-fonts/*.woff2\n  Cache-Control: public, max-age=31536000, immutable\n');
const siteShell = await readFile(join(root, 'js/site-shell.js'), 'utf8');
const configuredOrigin = process.env.SALES_PAGES_API_ORIGIN;
const pagesOrigin = configuredOrigin ? new URL(configuredOrigin) : null;
if (pagesOrigin && (pagesOrigin.protocol !== 'https:' || pagesOrigin.username || pagesOrigin.password)) {
  throw Error('SALES_PAGES_API_ORIGIN must be a public HTTPS origin');
}
const fontDir = join(dist, 'image-fonts');
if (process.env.WORKERS_CI === '1' || pagesOrigin) {
  // Both production sites use the standalone static font project. Keep licenses and small local faces.
  const source = join(root, 'image-fonts');
  const manifest = JSON.parse(await readFile(join(source, 'manifest.json'), 'utf8'));
  await mkdir(fontDir, {recursive:true});
  const localFaces = manifest.faces.filter(face => face.family === 'SalesImageMono');
  for (const file of [...manifest.licenses, ...localFaces.map(face => face.file)]) {
    await copyFile(join(source, file), join(fontDir, file));
  }
  manifest.fontOrigin = 'https://smartphonesellout-fonts.zirconium.workers.dev';
  if (process.env.WORKERS_CI === '1') {
    // Cached manifests and older Pages clients may still use the main origin.
    const redirects = manifest.faces.filter(face => face.family !== 'SalesImageMono')
      .map(({file}) => `/image-fonts/${file} ${manifest.fontOrigin}/image-fonts/${file} 302`);
    await writeFile(join(dist, '_redirects'), redirects.join('\n') + '\n');
  }
  await writeFile(join(fontDir, 'manifest.json'), JSON.stringify(manifest) + '\n');
} else {
  await cp(await prepareImageFonts(), fontDir, {recursive:true});
}
await mkdir(join(dist, 'js'), {recursive:true});
await writeFile(join(dist, 'js/site-shell.js'),siteShell.replace(
  "'sales-estimator.html'", "'studio/sales-estimator.html'"
).replace("const projectAPIOrigin = '';", `const projectAPIOrigin = ${JSON.stringify(pagesOrigin?.origin || '')};`));
for (const file of publicFiles) {
  const destination = join(dist, file);
  await mkdir(dirname(destination), { recursive: true });
  if (file === 'index.html') {
    const html = await readFile(join(root, file), 'utf8');
    await writeFile(destination, html.replace("'sales-estimator.html'", "'studio/sales-estimator.html'"));
  } else if (file === 'sales-increment.html') {
    // Keep the original single request and the same classic-script lexical scope.
    const html = (await readFile(join(root, file), 'utf8')).replace(/\r\n/g, '\n');
    const tags = incrementScripts.map(src => `<script src="${src}"></script>`).join('\n');
    if (!html.includes(tags)) throw Error('Increment script order differs from the build manifest');
    await writeFile(destination, prepareModulePage(html.replace(tags, '<script src="js/sales-increment.js"></script>')));
  } else if (file === 'js/sales-increment.js') {
    const sources = await Promise.all(incrementScripts.map(src => readFile(join(root, src), 'utf8')));
    await writeFile(destination, sources.join('\n;\n'));
  } else if (file.endsWith('.html')) {
    const html = await readFile(join(root, file), 'utf8');
    await writeFile(destination, prepareModulePage(html));
  } else await copyFile(assetSource(file), destination);
}
for (const file of studioFiles) {
  const destination = join(dist, 'studio', file);
  await mkdir(dirname(destination), { recursive: true });
  if(file.endsWith('.html')){
    const html=await readFile(join(root,file),'utf8');
    await writeFile(destination,await packageEstimator(prepareModulePage(html, '../'),root,join(dist,'studio')));
  }else await copyFile(assetSource(file),destination);
}
if (snapshot) await copyFile(join(snapshot, MANIFEST_FILE), join(dist, MANIFEST_FILE));
await generateSalesPanel(join(dist, 'studio', 'sales-estimates.csv'), join(dist, 'studio'));
const graph=spawnSync(process.execPath,['scripts/scan-deps.mjs','--out',join(dist,'docs/deps-graph.json')],{cwd:root,stdio:'inherit'});
if(graph.status!==0)throw Error('Architecture report generation failed');
console.log('Site assets: three independent modules');
