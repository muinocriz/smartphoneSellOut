import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { incrementScripts } from '../scripts/studio-assets.mjs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function createClassList() {
  const set = new Set();
  return {
    add: (...names) => names.forEach(n => set.add(n)),
    remove: (...names) => names.forEach(n => set.delete(n)),
    toggle: (name, force) => {
      if (force === undefined) {
        if (set.has(name)) { set.delete(name); return false; }
        set.add(name); return true;
      }
      if (force) set.add(name);
      else set.delete(name);
      return Boolean(force);
    },
    contains: name => set.has(name),
    toString: () => [...set].join(' ')
  };
}

function createElement(tagName = 'div', id = '') {
  const el = {
    tagName: String(tagName).toUpperCase(),
    id,
    dataset: {},
    style: {},
    children: [],
    parentNode: null,
    attributes: new Map(),
    classList: createClassList(),
    textContent: '',
    value: '',
    defaultValue: '',
    type: '',
    checked: false,
    disabled: false,
    hidden: false,
    open: false,
    title: '',
    valueAsNumber: NaN,
    selectedIndex: 0,
    options: [],
    get selectedOptions() {
      const opt = el.options[el.selectedIndex];
      return opt ? [opt] : [];
    },
    get length() {
      return el.options.length;
    },
    get lastElementChild() {
      return el.children[el.children.length - 1] ?? null;
    },
    setAttribute(name, val) {
      el.attributes.set(name, String(val));
      if (name === 'id') el.id = String(val);
    },
    getAttribute(name) {
      return el.attributes.get(name) ?? null;
    },
    append(...nodes) {
      for (const n of nodes) {
        if (n == null) continue;
        if (typeof n === 'string') {
          el.textContent += n;
        } else {
          n.parentNode = el;
          el.children.push(n);
          if (el.tagName === 'SELECT' && n.tagName === 'OPTION') {
            el.options.push(n);
          }
        }
      }
    },
    replaceChildren(...nodes) {
      el.children.length = 0;
      el.options.length = 0;
      el.textContent = '';
      el.append(...nodes);
      if (el.tagName === 'SELECT' && el.options.length > 0 && el.selectedIndex >= el.options.length) {
        el.selectedIndex = 0;
      }
    },
    remove() {
      if (!el.parentNode) return;
      const idx = el.parentNode.children.indexOf(el);
      if (idx >= 0) el.parentNode.children.splice(idx, 1);
      el.parentNode = null;
    },
    querySelector(selector) {
      return el.querySelectorAll(selector)[0] ?? null;
    },
    querySelectorAll(selector) {
      const results = [];
      const match = node => {
        if (selector === 'button') return node.tagName === 'BUTTON';
        if (selector === 'button[data-value]') return node.tagName === 'BUTTON' && node.dataset.value !== undefined;
        if (selector === '[aria-pressed="true"]') return node.getAttribute('aria-pressed') === 'true';
        if (selector === 'input') return node.tagName === 'INPUT';
        if (selector.startsWith('#')) return node.id === selector.slice(1);
        return false;
      };
      const walk = root => {
        for (const child of root.children) {
          if (match(child)) results.push(child);
          walk(child);
        }
      };
      walk(el);
      return results;
    },
    closest(selector) {
      if (selector === 'button[data-value]' && el.tagName === 'BUTTON' && el.dataset.value !== undefined) return el;
      return null;
    },
    getBoundingClientRect() {
      return { left: 0, top: 0, width: 900, height: 380, right: 900, bottom: 380 };
    },
    getContext() {
      return {
        font: '',
        textAlign: 'left',
        measureText: text => ({
          width: String(text).length * 7,
          actualBoundingBoxLeft: 0,
          actualBoundingBoxRight: String(text).length * 7,
          actualBoundingBoxAscent: 10,
          actualBoundingBoxDescent: 2
        })
      };
    },
    createTHead() {
      const thead = createElement('thead');
      el.append(thead);
      return thead;
    },
    createTBody() {
      const tbody = createElement('tbody');
      el.append(tbody);
      return tbody;
    },
    insertRow() {
      const tr = createElement('tr');
      el.append(tr);
      return tr;
    },
    insertCell() {
      const td = createElement('td');
      el.append(td);
      return td;
    },
    showModal() { el.open = true; },
    close() { el.open = false; if (el.onclose) el.onclose(); },
    focus() {},
    blur() {},
    click() { if (el.onclick) el.onclick({ target: el }); },
    setCustomValidity() {},
    reportValidity() {},
    addEventListener() {}
  };

  Object.defineProperty(el, 'value', {
    get() {
      if (el.tagName === 'SELECT' && el.options.length) {
        return el.options[el.selectedIndex]?.value ?? '';
      }
      return el._value ?? '';
    },
    set(v) {
      const str = String(v);
      el._value = str;
      if (el.tagName === 'SELECT') {
        const idx = el.options.findIndex(o => o.value === str);
        if (idx >= 0) el.selectedIndex = idx;
      }
    }
  });

  return el;
}

function createSandbox() {
  const elements = new Map();
  const register = (id, tag = 'div', init) => {
    const el = createElement(tag, id);
    if (init) init(el);
    elements.set(id, el);
    return el;
  };

  const makeSegmented = (id, values, initial) => {
    register(id, 'div', el => {
      el.dataset.value = initial;
      for (const [val, label] of values) {
        const btn = createElement('button');
        btn.type = 'button';
        btn.dataset.value = val;
        btn.textContent = label;
        btn.setAttribute('aria-pressed', String(val === initial));
        el.append(btn);
      }
    });
  };

  const makeSelect = (id, opts, initial) => {
    register(id, 'select', el => {
      for (const [val, label] of opts) {
        const opt = createElement('option');
        opt.value = val;
        opt.textContent = label ?? val;
        el.append(opt);
      }
      el.value = initial;
    });
  };

  makeSegmented('brand', [['', '全部品牌']], '');
  makeSegmented('metric', [['cumulative', '累计销量'], ['weekly', '周销量增量']], 'cumulative');
  makeSegmented('axis', [['iso', '自然周'], ['life', '完整销售第 N 周']], 'iso');
  makeSegmented('gap', [['raw', '仅原始观测'], ['linear', '线性插值'], ['fit', '历史趋势约束']], 'raw');

  makeSelect('window', [['3', '3'], ['4', '4'], ['6', '6'], ['8', '8']], '6');
  makeSelect('errorBand', [['off', '关闭'], ['linear', '线性累加'], ['sqrt', '随机 √n']], 'off');
  makeSelect('errorRate', [['1', '±1%'], ['3', '±3%'], ['5', '±5%'], ['10', '±10%'], ['15', '±15%']], '5');
  makeSelect('editMetric', [['cumulative', '累计销量'], ['weekly', '周销量增量']], 'cumulative');
  makeSelect('choiceSort', [['default', '默认'], ['dateDesc', '最新开售']], 'default');
  makeSelect('specialOp', [['=', '='], ['≈', '≈'], ['>=', '>='], ['<', '<']], '≈');
  register('from', 'select');
  register('to', 'select');
  register('milestoneStep', 'input', el => { el.value = '50'; el.valueAsNumber = 50; });
  register('log', 'input', el => { el.checked = false; });
  register('labels', 'input', el => { el.checked = true; });
  register('choiceCategory', 'div', el => { el.dataset.value = ''; });
  register('incrementChart', 'svg');
  register('downloadSelected', 'button');
  register('downloadUpdates', 'button');
  for (const id of ['exportChart', 'exportMobileChart', 'copyChart', 'copyMobileChart']) {
    register(id, 'button');
  }

  const documentMock = {
    documentElement: { dataset: { theme: 'light' } },
    fonts: { addEventListener() {} },
    getElementById(id) {
      if (!elements.has(id)) register(id, 'div');
      return elements.get(id);
    },
    querySelector(sel) {
      if (sel.startsWith('#')) return documentMock.getElementById(sel.slice(1));
      return null;
    },
    createElement(tag) {
      return createElement(tag);
    },
    createElementNS(_ns, tag) {
      return createElement(tag);
    }
  };

  function Option(text, value) {
    const opt = createElement('option');
    opt.textContent = String(text);
    opt.value = String(value ?? text);
    return opt;
  }

  const makeStorage = () => {
    const store = new Map();
    return {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)); },
      removeItem: k => { store.delete(k); },
      clear: () => { store.clear(); }
    };
  };

  const context = {
    console,
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Set,
    Map,
    JSON,
    Date,
    RegExp,
    Error,
    Promise,
    URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} },
    Blob: class MockBlob { constructor(parts, opts) { this.parts = parts; this.type = opts?.type; } },
    Option,
    setTimeout,
    clearTimeout,
    structuredClone,
    alert: () => {},
    confirm: () => true,
    ResizeObserver: class ResizeObserver { observe() {} unobserve() {} disconnect() {} },
    getComputedStyle: () => ({ getPropertyValue: () => '#18243b' }),
    localStorage: makeStorage(),
    sessionStorage: makeStorage(),
    document: documentMock,
    window: null,
    addEventListener: () => {},
    ImageFonts: {
      sans: 'Noto Sans SC',
      mono: 'IBM Plex Mono',
      ready: Promise.resolve(false)
    },
    StudioCopy: {
      ready: new Promise(() => {})
    },
    PosterExport: {
      copyImageBlob: async () => {}
    },
    SalesSite: {
      projectUsesDatabase: false,
      sessionRead: () => null,
      sessionWrite: () => true,
      readProject: () => new Promise(() => {})
    }
  };
  context.window = context;
  context.globalThis = context;
  vm.createContext(context);

  for (const file of ['js/iso-sales-week.js', 'js/sales-long-data.js', 'js/csv-utils.js', 'js/sales-chart-layout.js']) {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    vm.runInContext(src, context, { filename: file });
  }

  const incrementSrc = incrementScripts.map(file => fs.readFileSync(path.join(ROOT, file), 'utf8')).join('\n;\n');
  const exportTail = `
;globalThis.__testApi = {
  records, metadata, periods, selected, activeLists,
  loadSource, seriesRows, fillWeeklyGaps, trendSlope, errorBandSpans,
  weeklyMilestoneKeys, presets, longCSV, groupRecordsByKey, display, byId, selectFilter
};`;
  vm.runInContext(incrementSrc + exportTail, context, { filename: 'js/sales-increment.js' });
  return context.__testApi;
}

function makeCsv(rows) {
  const header = 'brand,model,category,date,period,metric,value_wan,operator';
  const lines = rows.map(([brand, model, week, kind, value, op = '=', category = '旗舰', date = '2026-09-18']) =>
    [brand, model, category, date, week, kind, value, op].join(',')
  );
  return [header, ...lines].join('\n');
}

function loadFixture(api, csvText, {
  gap = 'fit',
  windowSize = '6',
  errorBand = 'off',
  errorRate = '5',
  metric = 'cumulative',
  axis = 'iso',
  milestoneStep = 50,
  sourceKey = 'test'
} = {}) {
  api.selectFilter('gap', gap);
  api.selectFilter('metric', metric);
  api.selectFilter('axis', axis);
  api.byId('window').value = String(windowSize);
  api.byId('errorBand').value = errorBand;
  api.byId('errorRate').value = String(errorRate);
  api.byId('milestoneStep').value = String(milestoneStep);
  api.byId('milestoneStep').valueAsNumber = milestoneStep;
  api.loadSource(csvText, sourceKey, [], { fresh: true });
  // Re-apply gap/metric/axis after loadSource (which resets brand and reads session view)
  api.selectFilter('gap', gap);
  api.selectFilter('metric', metric);
  api.selectFilter('axis', axis);
  api.byId('window').value = String(windowSize);
  api.byId('errorBand').value = errorBand;
  api.byId('errorRate').value = String(errorRate);

  const grouped = api.groupRecordsByKey();
  return {
    grouped,
    rowsOf(brand, model) {
      const key = JSON.stringify([brand, model]);
      return api.seriesRows(key, grouped);
    },
    rowAt(brand, model, period) {
      return this.rowsOf(brand, model).find(r => r.period === period);
    }
  };
}

function approxEqual(actual, expected, tol = 1e-6, message) {
  assert.ok(
    typeof actual === 'number' && Math.abs(actual - expected) <= tol,
    message ?? `Expected ${actual} ≈ ${expected} (±${tol})`
  );
}

const plain = v => JSON.parse(JSON.stringify(v));

// ---------------------------------------------------------------------------
// T1: 原始观测与数据纯净性（raw 模式）
// ---------------------------------------------------------------------------
test('T1.1 raw 模式不插值、不填补缺失周、不做递推累计，且双精确累计差优先于直接周记录', () => {
  const api = createSandbox();
  const csv = makeCsv([
    ['苹果', 'Test17', '2026-W46', 'cumulative', 500, '='],
    ['苹果', 'Test17', '2026-W47', 'cumulative', 520, '='],
    ['苹果', 'Test17', '2026-W47', 'weekly', 19, '='],
    ['苹果', 'Test17', '2026-W48', 'weekly', 22, '='],
    // W49 缺失
    ['苹果', 'Test17', '2026-W50', 'weekly', 18, '=']
  ]);
  const fx = loadFixture(api, csv, { gap: 'raw' });
  const rows = fx.rowsOf('苹果', 'Test17');

  const w47 = rows.find(r => r.period === '2026-W47');
  assert.equal(w47.weekly.value, 20);
  assert.equal(w47.weekly.op, '=');
  assert.equal(w47.direct.value, 19);

  const w48 = rows.find(r => r.period === '2026-W48');
  assert.equal(w48.cumulative, undefined);
  assert.equal(w48.weekly.value, 22);

  const w49 = rows.find(r => r.period === '2026-W49');
  assert.equal(w49.weekly, undefined);
  assert.equal(w49.cumulative, undefined);

  const w50 = rows.find(r => r.period === '2026-W50');
  assert.equal(w50.cumulative, undefined);
  assert.equal(w50.weekly.value, 18);
});

test('T1.2 seriesRows 不修改原始 records 与 metadata', () => {
  const api = createSandbox();
  const csv = makeCsv([
    ['苹果', 'Test17', '2026-W46', 'cumulative', 500, '='],
    ['苹果', 'Test17', '2026-W47', 'weekly', 20, '='],
    ['苹果', 'Test17', '2026-W49', 'weekly', 15, '=']
  ]);
  loadFixture(api, csv, { gap: 'fit', errorBand: 'linear' });
  const before = JSON.stringify(api.records);
  api.seriesRows(JSON.stringify(['苹果', 'Test17']), api.groupRecordsByKey());
  api.selectFilter('gap', 'linear');
  api.seriesRows(JSON.stringify(['苹果', 'Test17']), api.groupRecordsByKey());
  const after = JSON.stringify(api.records);
  assert.equal(after, before);
});

// ---------------------------------------------------------------------------
// T2: 短缺口夹逼插补与总量约束（fillWeeklyGaps）
// ---------------------------------------------------------------------------
test('T2.1 1~3 周内部缺口：fit 对数内插、零端点算术退回、linear 算术内插', () => {
  const api = createSandbox();
  const csv = makeCsv([
    ['苹果', 'ModelA', '2026-W46', 'cumulative', 500, '='],
    ['苹果', 'ModelA', '2026-W47', 'weekly', 20, '='],
    // W48 缺失
    ['苹果', 'ModelA', '2026-W49', 'weekly', 15, '=']
  ]);

  const fitFx = loadFixture(api, csv, { gap: 'fit' });
  const w47Fit = fitFx.rowAt('苹果', 'ModelA', '2026-W47');
  const w48Fit = fitFx.rowAt('苹果', 'ModelA', '2026-W48');
  const w49Fit = fitFx.rowAt('苹果', 'ModelA', '2026-W49');

  assert.equal(w47Fit.cumulative.value, 520);
  assert.equal(w47Fit.cumulative.derivedFromWeekly, true);
  approxEqual(w48Fit.weekly.value, Math.sqrt(300), 1e-6);
  assert.equal(w48Fit.weekly.op, '≈');
  assert.equal(w48Fit.weekly.estimated, true);
  assert.equal(w48Fit.weekly.gapFill, true);
  approxEqual(w49Fit.cumulative.value, 535 + Math.sqrt(300), 1e-6);
  assert.equal(w49Fit.cumulative.op, '≈');

  // 零端点退回算术线性内插
  const zeroCsv = makeCsv([
    ['苹果', 'ModelZero', '2026-W46', 'cumulative', 500, '='],
    ['苹果', 'ModelZero', '2026-W47', 'weekly', 20, '='],
    ['苹果', 'ModelZero', '2026-W49', 'weekly', 0, '=']
  ]);
  const zeroFx = loadFixture(api, zeroCsv, { gap: 'fit' });
  approxEqual(zeroFx.rowAt('苹果', 'ModelZero', '2026-W48').weekly.value, 10, 1e-6);

  // linear 模式采用算术内插
  const linFx = loadFixture(api, csv, { gap: 'linear' });
  approxEqual(linFx.rowAt('苹果', 'ModelA', '2026-W48').weekly.value, 17.5, 1e-6);
  approxEqual(linFx.rowAt('苹果', 'ModelA', '2026-W49').cumulative.value, 552.5, 1e-6);
});

test('T2.2 双锚点总量归一化：单缺失周精确反算、多缺失周按先验比例分配、左锚点同周不重计', () => {
  const api = createSandbox();

  // 单缺失周精确剩余量
  const singleGapCsv = makeCsv([
    ['苹果', 'Anchor1', '2026-W46', 'cumulative', 500, '='],
    ['苹果', 'Anchor1', '2026-W47', 'weekly', 20, '='],
    // W48 缺失
    ['苹果', 'Anchor1', '2026-W49', 'weekly', 15, '='],
    ['苹果', 'Anchor1', '2026-W49', 'cumulative', 560, '=']
  ]);
  const fx1 = loadFixture(api, singleGapCsv, { gap: 'fit' });
  approxEqual(fx1.rowAt('苹果', 'Anchor1', '2026-W48').weekly.value, 25, 1e-9);
  approxEqual(fx1.rowAt('苹果', 'Anchor1', '2026-W48').cumulative.value, 545, 1e-9);
  assert.equal(fx1.rowAt('苹果', 'Anchor1', '2026-W49').cumulative.value, 560);
  assert.equal(fx1.rowAt('苹果', 'Anchor1', '2026-W49').cumulative.op, '=');

  // 多缺失周（2 周缺口）总量守恒 + 权重比例一致
  const multiGapCsv = makeCsv([
    ['苹果', 'Anchor2', '2026-W46', 'cumulative', 500, '='],
    ['苹果', 'Anchor2', '2026-W47', 'weekly', 20, '='],
    // W48, W49 缺失
    ['苹果', 'Anchor2', '2026-W50', 'weekly', 10, '='],
    ['苹果', 'Anchor2', '2026-W50', 'cumulative', 560, '=']
  ]);
  const fx2 = loadFixture(api, multiGapCsv, { gap: 'fit' });
  const d48 = fx2.rowAt('苹果', 'Anchor2', '2026-W48').weekly.value;
  const d49 = fx2.rowAt('苹果', 'Anchor2', '2026-W49').weekly.value;
  approxEqual(d48 + d49, 30, 1e-9);
  const p48 = Math.exp((2 / 3) * Math.log(20) + (1 / 3) * Math.log(10));
  const p49 = Math.exp((1 / 3) * Math.log(20) + (2 / 3) * Math.log(10));
  approxEqual(d48 / d49, p48 / p49, 1e-9);
  assert.equal(fx2.rowAt('苹果', 'Anchor2', '2026-W50').cumulative.value, 560);

  // 左锚点与左周增量同在 W46 时，不把 W46 的周增量重复计入 (W46, W48] 已知增量和
  const sameWeekAnchorCsv = makeCsv([
    ['苹果', 'SameWeek', '2026-W46', 'cumulative', 500, '='],
    ['苹果', 'SameWeek', '2026-W46', 'weekly', 20, '='],
    // W47 缺失
    ['苹果', 'SameWeek', '2026-W48', 'weekly', 10, '='],
    ['苹果', 'SameWeek', '2026-W48', 'cumulative', 550, '=']
  ]);
  const fx3 = loadFixture(api, sameWeekAnchorCsv, { gap: 'fit' });
  approxEqual(fx3.rowAt('苹果', 'SameWeek', '2026-W47').weekly.value, 40, 1e-9);
});

test('T2.3 矛盾总量保护：已知增量超过双锚点总差时跳过插补且不产生负值', () => {
  const api = createSandbox();
  const csv = makeCsv([
    ['苹果', 'Conflict', '2026-W46', 'cumulative', 500, '='],
    ['苹果', 'Conflict', '2026-W47', 'weekly', 40, '='],
    // W48 缺失
    ['苹果', 'Conflict', '2026-W49', 'weekly', 10, '='],
    ['苹果', 'Conflict', '2026-W49', 'cumulative', 530, '=']
  ]);
  const fx = loadFixture(api, csv, { gap: 'fit' });
  const w48 = fx.rowAt('苹果', 'Conflict', '2026-W48');
  assert.equal(w48.weekly, undefined);
  assert.equal(w48.cumulative, undefined);
  assert.equal(fx.rowAt('苹果', 'Conflict', '2026-W47').weekly.value, 40);
  assert.equal(fx.rowAt('苹果', 'Conflict', '2026-W49').cumulative.value, 530);
});

test('T2.4 缺口上限与尾部边界：超 3 周不插补、内部含累计不跨插、尾部不外推', () => {
  const api = createSandbox();
  const csv = makeCsv([
    ['苹果', 'LongGap', '2026-W46', 'cumulative', 500, '='],
    ['苹果', 'LongGap', '2026-W47', 'weekly', 20, '='],
    // W48, W49, W50, W51 连续 4 周缺失
    ['苹果', 'LongGap', '2026-W52', 'weekly', 10, '='],
    // 另一机型占满更晚周历 2026-W53 与 2027-W01，验证 LongGap 尾部不会外推
    ['小米', 'TailOther', '2027-W01', 'weekly', 12, '=']
  ]);
  const fx = loadFixture(api, csv, { gap: 'fit' });
  for (const w of ['2026-W48', '2026-W49', '2026-W50', '2026-W51', '2026-W53', '2027-W01']) {
    const r = fx.rowAt('苹果', 'LongGap', w);
    assert.equal(r.weekly, undefined, `${w} should have no weekly estimate`);
    assert.equal(r.cumulative, undefined, `${w} should have no cumulative estimate`);
  }
  assert.equal(fx.rowAt('苹果', 'LongGap', '2026-W52').cumulative, undefined);

  // 缺口中间存在原始 cumulative 时，fillWeeklyGaps 不跨过该累计锚点做周夹逼
  const midCumCsv = makeCsv([
    ['苹果', 'MidCum', '2026-W46', 'cumulative', 500, '='],
    ['苹果', 'MidCum', '2026-W47', 'weekly', 20, '='],
    ['苹果', 'MidCum', '2026-W48', 'cumulative', 540, '='],
    // W49 缺失
    ['苹果', 'MidCum', '2026-W50', 'weekly', 15, '=']
  ]);
  const fxMid = loadFixture(api, midCumCsv, { gap: 'fit' });
  assert.equal(fxMid.rowAt('苹果', 'MidCum', '2026-W48').cumulative.value, 540);
  assert.equal(fxMid.rowAt('苹果', 'MidCum', '2026-W48').weekly.gapFill, undefined);
  assert.equal(fxMid.rowAt('苹果', 'MidCum', '2026-W48').weekly.value, 20);
  assert.equal(fxMid.rowAt('苹果', 'MidCum', '2026-W49').weekly, undefined);
});

// ---------------------------------------------------------------------------
// T3: 累计区间插值、递推累计、断点反算与误差带
// ---------------------------------------------------------------------------
test('T3.1 连续周增量递推累计与无累计锚点不虚构累计', () => {
  const api = createSandbox();
  const csv = makeCsv([
    // 有累计锚点 + 连续周增量（= 与 ≈）
    ['苹果', 'Anchored', '2026-W46', 'cumulative', 500, '='],
    ['苹果', 'Anchored', '2026-W47', 'weekly', 20, '='],
    ['苹果', 'Anchored', '2026-W48', 'weekly', 18, '≈'],
    // 仅周增量，无累计锚点
    ['苹果', 'WeeklyOnly', '2026-W46', 'weekly', 20, '='],
    ['苹果', 'WeeklyOnly', '2026-W48', 'weekly', 16, '=']
  ]);
  const fx = loadFixture(api, csv, { gap: 'fit' });
  assert.equal(fx.rowAt('苹果', 'Anchored', '2026-W47').cumulative.value, 520);
  assert.equal(fx.rowAt('苹果', 'Anchored', '2026-W47').cumulative.derivedFromWeekly, true);
  assert.equal(fx.rowAt('苹果', 'Anchored', '2026-W48').cumulative.value, 538);
  assert.equal(fx.rowAt('苹果', 'Anchored', '2026-W48').cumulative.op, '≈');

  assert.equal(fx.rowAt('苹果', 'WeeklyOnly', '2026-W46').cumulative, undefined);
  approxEqual(fx.rowAt('苹果', 'WeeklyOnly', '2026-W47').weekly.value, Math.sqrt(20 * 16), 1e-6);
  assert.equal(fx.rowAt('苹果', 'WeeklyOnly', '2026-W47').cumulative, undefined);
  assert.equal(fx.rowAt('苹果', 'WeeklyOnly', '2026-W48').cumulative, undefined);
});

test('T3.2 交替断点周反算与矛盾断点保护', () => {
  const api = createSandbox();
  const okCsv = makeCsv([
    ['苹果', 'AltOk', '2026-W46', 'cumulative', 500, '='],
    ['苹果', 'AltOk', '2026-W47', 'weekly', 20, '='],
    ['苹果', 'AltOk', '2026-W48', 'weekly', 25, '='],
    ['苹果', 'AltOk', '2026-W49', 'cumulative', 560, '=']
  ]);
  const fxOk = loadFixture(api, okCsv, { gap: 'fit', errorBand: 'linear', errorRate: '10' });
  const w49 = fxOk.rowAt('苹果', 'AltOk', '2026-W49');
  assert.equal(w49.weekly.value, 15);
  assert.equal(w49.weekly.op, '≈');
  assert.equal(w49.weekly.estimated, true);
  assert.equal(w49.cumulative.error, undefined);

  // 矛盾断点：W49 原始累计 530 < 前周递推 545
  const badCsv = makeCsv([
    ['苹果', 'AltBad', '2026-W46', 'cumulative', 500, '='],
    ['苹果', 'AltBad', '2026-W47', 'weekly', 20, '='],
    ['苹果', 'AltBad', '2026-W48', 'weekly', 25, '='],
    ['苹果', 'AltBad', '2026-W49', 'cumulative', 530, '=']
  ]);
  const fxBad = loadFixture(api, badCsv, { gap: 'fit' });
  assert.equal(fxBad.rowAt('苹果', 'AltBad', '2026-W49').weekly, undefined);
  assert.equal(fxBad.rowAt('苹果', 'AltBad', '2026-W49').cumulative.value, 530);
});

test('T3.3 特殊运算符边界：< 停止递推、直接周增量不被阶段 2 覆盖、>= 锚点在现行实现中不冒充点估计', () => {
  const api = createSandbox();
  const csv = makeCsv([
    // 遇 < 停止递推
    ['苹果', 'UpperStop', '2026-W46', 'cumulative', 500, '='],
    ['苹果', 'UpperStop', '2026-W47', 'weekly', 20, '='],
    ['苹果', 'UpperStop', '2026-W48', 'weekly', 15, '<'],
    ['苹果', 'UpperStop', '2026-W49', 'weekly', 10, '='],

    // 累计锚点区间内有 direct weekly，阶段 2 跳过插值不覆盖直接周记录
    ['小米', 'HasDirect', '2026-W46', 'cumulative', 500, '='],
    ['小米', 'HasDirect', '2026-W47', 'weekly', 20, '='],
    ['小米', 'HasDirect', '2026-W49', 'cumulative', 560, '='],

    // >= 下限锚点后接精确周增量：现行实现不继续生成 ≈ 累计（不把下限当作点估计）
    ['华为', 'LowerAnchor', '2026-W46', 'cumulative', 500, '>='],
    ['华为', 'LowerAnchor', '2026-W47', 'weekly', 20, '=']
  ]);
  const fx = loadFixture(api, csv, { gap: 'fit' });

  assert.equal(fx.rowAt('苹果', 'UpperStop', '2026-W47').cumulative.value, 520);
  assert.equal(fx.rowAt('苹果', 'UpperStop', '2026-W48').cumulative, undefined);
  assert.equal(fx.rowAt('苹果', 'UpperStop', '2026-W49').cumulative, undefined);

  assert.equal(fx.rowAt('小米', 'HasDirect', '2026-W47').weekly.value, 20);
  assert.equal(fx.rowAt('小米', 'HasDirect', '2026-W48').weekly, undefined);
  assert.equal(fx.rowAt('小米', 'HasDirect', '2026-W48').cumulative, undefined);

  assert.equal(fx.rowAt('华为', 'LowerAnchor', '2026-W46').cumulative.op, '>=');
  assert.equal(fx.rowAt('华为', 'LowerAnchor', '2026-W47').cumulative, undefined);
});

test('累计下限不截断连续周增量，原始观测仍保留下限', () => {
  const csv = makeCsv([
    ['苹果', 'Bound', '2026-W46', 'cumulative', 4584.8634, '≈'],
    ['苹果', 'Bound', '2026-W50', 'cumulative', 4660, '>='],
    ...[23.4133, 20.7098, 20.3183, 20.7039, 20.3414].map((value, i) =>
      ['苹果', 'Bound', '2026-W' + (47 + i), 'weekly', value, '≈'])
  ]);
  for (const gap of ['linear', 'fit', 'raw']) {
    const fx = loadFixture(createSandbox(), csv, { gap });
    const w50 = fx.rowAt('苹果', 'Bound', '2026-W50');
    const w51 = fx.rowAt('苹果', 'Bound', '2026-W51');
    assert.equal(w51.weekly.value, 20.3414);
    if (gap === 'raw') {
      assert.equal(w50.cumulative.op, '>=');
      assert.equal(w51.cumulative, undefined);
    } else {
      assert.equal(w50.observedCumulative.op, '>=');
      approxEqual(w50.cumulative.value, 4670.0087);
      approxEqual(w51.cumulative.value, 4690.3501);
    }
  }
});

test('累计校准仅按比例调整估算贡献，保留直接周记录和精确增量', () => {
  for (const [op, value, expected] of [
    ['=', 140, 140], ['≈', 140, 150], ['>=', 170, 170], ['<', 160, 159.9999], ['<', 180, 160]
  ]) {
    const fx = loadFixture(createSandbox(), makeCsv([
      ['苹果', 'Adjust', '2026-W46', 'cumulative', 100, '='],
      ['苹果', 'Adjust', '2026-W47', 'weekly', 20, '≈'],
      ['苹果', 'Adjust', '2026-W48', 'weekly', 20, '='],
      ['苹果', 'Adjust', '2026-W49', 'weekly', 20, '≈'],
      ['苹果', 'Adjust', '2026-W49', 'cumulative', value, op],
      ['苹果', 'Adjust', '2026-W50', 'weekly', 10, '=']
    ]));
    const at = week => fx.rowAt('苹果', 'Adjust', '2026-W' + week);
    approxEqual(at(47).cumulative.value, 100 + (expected - 120) / 2);
    approxEqual(at(48).cumulative.value - at(47).cumulative.value, 20);
    approxEqual(at(49).cumulative.value, expected);
    approxEqual(at(50).cumulative.value, expected + 10);
    assert.equal(at(49).weekly.value, 20);
  }
});

test('精确累计与精确周记录冲突时保留两条观测并标记', () => {
  const fx = loadFixture(createSandbox(), makeCsv([
    ['苹果', 'Conflict', '2026-W46', 'cumulative', 100, '='],
    ['苹果', 'Conflict', '2026-W47', 'weekly', 20, '='],
    ['苹果', 'Conflict', '2026-W47', 'cumulative', 110, '=']
  ]));
  const row = fx.rowAt('苹果', 'Conflict', '2026-W47');
  assert.equal(row.calibrationConflict, true);
  assert.equal(row.weekly.value, 20);
  assert.equal(row.cumulative.value, 110);
});

test('T3.4 误差带传播与收口：linear / sqrt / off、= 不增误差、锚点重置与 errorBandSpans 吸附', () => {
  const api = createSandbox();
  const csv = makeCsv([
    ['苹果', 'ErrTest', '2026-W46', 'cumulative', 500, '='],
    ['苹果', 'ErrTest', '2026-W47', 'weekly', 20, '='],
    ['苹果', 'ErrTest', '2026-W48', 'weekly', 10, '≈'],
    ['苹果', 'ErrTest', '2026-W49', 'weekly', 20, '≈'],
    ['苹果', 'ErrTest', '2026-W50', 'cumulative', 570, '=']
  ]);

  const offFx = loadFixture(api, csv, { gap: 'fit', errorBand: 'off', errorRate: '10' });
  assert.equal(offFx.rowAt('苹果', 'ErrTest', '2026-W48').cumulative.error, undefined);

  const linFx = loadFixture(api, csv, { gap: 'fit', errorBand: 'linear', errorRate: '10' });
  assert.equal(linFx.rowAt('苹果', 'ErrTest', '2026-W47').cumulative.error, undefined);
  approxEqual(linFx.rowAt('苹果', 'ErrTest', '2026-W48').cumulative.error, 1, 1e-9);
  approxEqual(linFx.rowAt('苹果', 'ErrTest', '2026-W49').cumulative.error, 3, 1e-9);
  assert.equal(linFx.rowAt('苹果', 'ErrTest', '2026-W50').cumulative.error, undefined);

  const sqrtFx = loadFixture(api, csv, { gap: 'fit', errorBand: 'sqrt', errorRate: '10' });
  approxEqual(sqrtFx.rowAt('苹果', 'ErrTest', '2026-W48').cumulative.error, 1, 1e-9);
  approxEqual(sqrtFx.rowAt('苹果', 'ErrTest', '2026-W49').cumulative.error, Math.sqrt(1 * 1 + 2 * 2), 1e-9);
  assert.equal(sqrtFx.rowAt('苹果', 'ErrTest', '2026-W50').cumulative.error, undefined);

  const points = sqrtFx.rowsOf('苹果', 'ErrTest').map(r => r.cumulative);
  const spans = api.errorBandSpans(points, p => p != null);
  assert.deepEqual(plain(spans), [[1, 4]]);
});

// ---------------------------------------------------------------------------
// T4: 里程碑列表与模式/时间轴解耦（weeklyMilestoneKeys / presets）
// ---------------------------------------------------------------------------
test('T4.1 切换缺失周模式不改变 weeklyMilestoneKeys 与 presets 成员', () => {
  const api = createSandbox();
  const csv = makeCsv([
    ['苹果', 'WeeklyHit', '2026-W46', 'cumulative', 490, '='],
    ['苹果', 'WeeklyHit', '2026-W47', 'cumulative', 510, '='],
    ['苹果', 'LowerBoundStart', '2026-W45', 'cumulative', 480, '>='],
    ['苹果', 'LowerBoundStart', '2026-W46', 'weekly', 10, '='],
    ['苹果', 'LowerBoundStart', '2026-W47', 'weekly', 15, '=']
  ]);

  loadFixture(api, csv, { gap: 'raw' });
  const rawLists = api.weeklyMilestoneKeys();
  const rawPresets = api.presets().map(p => p.name);

  api.selectFilter('gap', 'linear');
  const linearLists = api.weeklyMilestoneKeys();

  api.selectFilter('gap', 'fit');
  const fitLists = api.weeklyMilestoneKeys();

  assert.deepEqual(plain(linearLists), plain(rawLists));
  assert.deepEqual(plain(fitLists), plain(rawLists));
  assert.deepEqual(plain(rawPresets), ['本周里程碑']);
});

test('T4.2 只比较相邻两周累计档位，估算与精确值同等处理', () => {
  const api = createSandbox();
  const csv = makeCsv([
    ['苹果', 'Bound', '2026-W45', 'cumulative', 100, '='],
    ['苹果', 'Bound', '2026-W46', 'weekly', 30, '≈'],
    ['苹果', 'Bound', '2026-W46', 'cumulative', 120, '>='],
    ['苹果', 'Bound', '2026-W47', 'weekly', 25, '≈'],
    ['苹果', 'Again', '2026-W45', 'cumulative', 160, '='],
    ['苹果', 'Again', '2026-W46', 'cumulative', 145, '='],
    ['苹果', 'Again', '2026-W47', 'cumulative', 150, '='],
    ['苹果', 'Same', '2026-W46', 'cumulative', 150, '='],
    ['苹果', 'Same', '2026-W47', 'cumulative', 180, '='],
    ['苹果', 'Gap', '2026-W45', 'cumulative', 140, '='],
    ['苹果', 'Gap', '2026-W47', 'cumulative', 160, '='],
    ['苹果', 'Upper', '2026-W46', 'cumulative', 140, '='],
    ['苹果', 'Upper', '2026-W47', 'cumulative', 150, '<']
  ]);
  loadFixture(api, csv, { gap: 'raw' });
  const weekly = api.weeklyMilestoneKeys();
  assert.deepEqual(plain(weekly).sort(), ['Again', 'Bound'].map(name => JSON.stringify(['苹果', name])));
});

test('旧会话只按保留的列表重建选择，手动选择独立恢复', () => {
  const api = createSandbox();
  const csv = makeCsv([
    ['苹果', 'Hit', '2026-W46', 'cumulative', 145, '='],
    ['苹果', 'Hit', '2026-W47', 'cumulative', 155, '='],
    ['苹果', 'Other', '2026-W47', 'cumulative', 155, '=']
  ]);
  const other = JSON.stringify(['苹果', 'Other']);
  for (const [activeLists, expected] of [
    [[1], []], [[0, 1], [JSON.stringify(['苹果', 'Hit'])]], [[], [other]]
  ]) {
    const liveView = { sourceKey: 'increments.draft.test', selected: [other], activeLists, collectionKeys: [] };
    api.loadSource(csv, 'test', [], { fresh: true, liveView });
    assert.deepEqual([...api.selected], expected);
  }
});

test('T4.3 生命周期周（life）与自然周（iso）对同一原始周期的计算结果一致', () => {
  const api = createSandbox();
  const csv = makeCsv([
    ['苹果', 'LifeSync', '2026-W46', 'cumulative', 500, '=', '旗舰', '2026-09-18'],
    ['苹果', 'LifeSync', '2026-W47', 'weekly', 20, '=', '旗舰', '2026-09-18'],
    ['苹果', 'LifeSync', '2026-W49', 'weekly', 15, '=', '旗舰', '2026-09-18']
  ]);
  const isoRows = loadFixture(api, csv, { gap: 'fit', axis: 'iso' }).rowsOf('苹果', 'LifeSync');
  const lifeRows = loadFixture(api, csv, { gap: 'fit', axis: 'life' }).rowsOf('苹果', 'LifeSync');

  assert.equal(lifeRows.length, isoRows.length);
  for (let i = 0; i < isoRows.length; i++) {
    assert.equal(lifeRows[i].period, isoRows[i].period);
    assert.deepEqual(lifeRows[i].cumulative, isoRows[i].cumulative);
    assert.deepEqual(lifeRows[i].weekly, isoRows[i].weekly);
    assert.ok(Number.isInteger(lifeRows[i].life));
  }
});

// ---------------------------------------------------------------------------
// T5: 导出纯净性与真实数据快照不变量（sales-long.csv）
// ---------------------------------------------------------------------------
test('T5.1 longCSV() 仅输出原始记录，不包含任何估算或递推周', () => {
  const api = createSandbox();
  const csv = makeCsv([
    ['苹果', 'ExportPure', '2026-W46', 'cumulative', 500, '='],
    ['苹果', 'ExportPure', '2026-W47', 'weekly', 20, '='],
    ['苹果', 'ExportPure', '2026-W49', 'weekly', 15, '=']
  ]);
  loadFixture(api, csv, { gap: 'fit', errorBand: 'linear' });
  api.seriesRows(JSON.stringify(['苹果', 'ExportPure']), api.groupRecordsByKey());

  const exported = api.longCSV();
  const lines = exported.trim().split(/\r?\n/);
  assert.equal(lines.length, 4); // 1 表头 + 3 原始记录
  assert.equal(lines.some(line => line.includes('2026-W48')), false);
});

test('T5.2 真实 sales-long.csv 快照不变量与本周里程碑统计', t => {
  const csvText = fs.readFileSync(path.join(ROOT, 'sales-long.csv'), 'utf8');
  const api = createSandbox();
  loadFixture(api, csvText, { gap: 'raw' });

  const modelKeys = Object.keys(api.metadata);
  const recordCount = api.records.length;
  const rawSnapshot = JSON.stringify(api.records);
  assert.ok(modelKeys.length > 0, 'sales-long.csv should contain models');
  assert.ok(recordCount > 0, 'sales-long.csv should contain records');

  const milestonesByGap = {};
  const stats = {
    models: modelKeys.length,
    records: recordCount,
    gapFillWeeksFit: 0,
    derivedCumWeeksFit: 0,
    backCalcWeeksFit: 0,
    errorWeeksLinear: 0
  };

  for (const gap of ['raw', 'linear', 'fit']) {
    api.selectFilter('gap', gap);
    milestonesByGap[gap] = api.weeklyMilestoneKeys();
    const grouped = api.groupRecordsByKey();

    for (const band of ['off', 'linear', 'sqrt']) {
      api.byId('errorBand').value = band;
      for (const key of modelKeys) {
        const rows = api.seriesRows(key, grouped);
        for (const r of rows) {
          if (r.weekly) {
            assert.ok(Number.isFinite(r.weekly.value), `Non-finite weekly in ${key} ${r.period}`);
            if (r.weekly.estimated) {
              assert.ok(r.weekly.value >= -1e-12, `Negative estimated weekly in ${key} ${r.period}: ${r.weekly.value}`);
            }
          }
          if (r.cumulative) {
            assert.ok(Number.isFinite(r.cumulative.value), `Non-finite cumulative in ${key} ${r.period}`);
            assert.ok(r.cumulative.value >= -1e-12, `Negative cumulative in ${key} ${r.period}: ${r.cumulative.value}`);
            if (r.cumulative.error != null) {
              assert.ok(Number.isFinite(r.cumulative.error) && r.cumulative.error >= 0);
            }
          }
          if (gap === 'fit' && band === 'linear') {
            if (r.weekly?.gapFill) stats.gapFillWeeksFit++;
            if (r.cumulative?.derivedFromWeekly) stats.derivedCumWeeksFit++;
            if (r.weekly?.estimated && !r.weekly.gapFill && r.cumulative && !r.cumulative.estimated) stats.backCalcWeeksFit++;
            if (r.cumulative?.error > 0) stats.errorWeeksLinear++;
          }
        }
      }
    }
  }

  assert.deepEqual(plain(milestonesByGap.linear), plain(milestonesByGap.raw));
  assert.deepEqual(plain(milestonesByGap.fit), plain(milestonesByGap.raw));
  assert.equal(JSON.stringify(api.records), rawSnapshot);

  const weeklyKeys = milestonesByGap.fit;

  t.diagnostic(
    `Snapshot summary: models=${stats.models}, records=${stats.records}, ` +
    `weeklyMilestones=${weeklyKeys.length}, ` +
    `gapFillWeeks(fit)=${stats.gapFillWeeksFit}, derivedCumWeeks(fit)=${stats.derivedCumWeeksFit}, ` +
    `backCalcWeeks(fit)=${stats.backCalcWeeksFit}, errorWeeks(linear)=${stats.errorWeeksLinear}`
  );
});

test('缓存复用同一机型序列，窗口、误差率或估算模式改变后失效', () => {
  const api = createSandbox();
  loadFixture(api, makeCsv([
    ['苹果', 'Test17', '2026-W46', 'cumulative', 500, '='],
    ['苹果', 'Test17', '2026-W47', 'weekly', 20, '≈']
  ]), { gap: 'fit', errorBand: 'linear', errorRate: 10 });
  const read = () => api.seriesRows(JSON.stringify(['苹果','Test17']), api.groupRecordsByKey());
  const first = read();
  assert.equal(read(), first);
  api.byId('errorRate').value='15';
  const second = read();
  assert.notEqual(first,second);
  assert.equal(second[1].cumulative.error,3);
  api.byId('window').value='4';
  assert.notEqual(read(),second);
  api.selectFilter('gap','raw');
  assert.equal(read()[1].cumulative,undefined);
});
