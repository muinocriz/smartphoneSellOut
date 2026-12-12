const MAX_BODY_BYTES = 32 * 1024;

const ALLOWED_BRANDS = new Map([
  ['APPLE', 'Apple'], ['苹果', 'Apple'], ['IPHONE', 'Apple'],
  ['华为', '华为'], ['HUAWEI', '华为'],
  ['OSTA', 'OSTA'], ['星芒', 'OSTA'], ['OSTA星芒', 'OSTA'], ['星芒OSTA', 'OSTA'],
  ['小米', '小米'], ['XIAOMI', '小米'],
  ['REDMI', 'REDMI'], ['红米', 'REDMI'],
  ['OPPO', 'OPPO'],
  ['一加', '一加'], ['ONEPLUS', '一加'],
  ['REALME', 'realme'], ['真我', 'realme'],
  ['VIVO', 'vivo'],
  ['IQOO', 'iQOO'],
  ['荣耀', '荣耀'], ['HONOR', '荣耀']
]);

const ALLOWED_BRAND_GROUPS = new Map([
  ['APPLE', 'Apple'], ['苹果', 'Apple'], ['IPHONE', 'Apple'],
  ['华为', '华为'], ['华为系', '华为'], ['HUAWEI', '华为'], ['OSTA', '华为'], ['星芒', '华为'],
  ['小米', '小米系'], ['小米系', '小米系'], ['XIAOMI', '小米系'], ['REDMI', '小米系'], ['红米', '小米系'],
  ['OPPO', 'OPPO系'], ['OPPO系', 'OPPO系'], ['一加', 'OPPO系'], ['ONEPLUS', 'OPPO系'], ['REALME', 'OPPO系'], ['真我', 'OPPO系'],
  ['VIVO', 'vivo系'], ['VIVO系', 'vivo系'], ['IQOO', 'vivo系'],
  ['荣耀', '荣耀'], ['HONOR', '荣耀'],
  ['其他', '其他'], ['其它', '其他'], ['OTHER', '其他']
]);

const BRAND_TO_GROUP = new Map([
  ['Apple', 'Apple'],
  ['华为', '华为'],
  ['OSTA', '华为'],
  ['小米', '小米系'],
  ['REDMI', '小米系'],
  ['OPPO', 'OPPO系'],
  ['一加', 'OPPO系'],
  ['realme', 'OPPO系'],
  ['vivo', 'vivo系'],
  ['iQOO', 'vivo系'],
  ['荣耀', '荣耀']
]);

const ALLOWED_FORM_FACTORS = new Map([
  ['直板', '直板'], ['直屏', '直板'], ['直板机', '直板'], ['常规直板', '直板'],
  ['横折', '横折'], ['大折叠', '横折'], ['横向折叠', '横折'], ['左右折叠', '横折'], ['内折', '横折'],
  ['竖折', '竖折'], ['小折叠', '竖折'], ['竖向折叠', '竖折'], ['上下折叠', '竖折']
]);

const ALLOWED_CHIP_VENDORS = new Map([
  ['高通', '高通'], ['QUALCOMM', '高通'], ['高通骁龙', '高通'],
  ['联发科', '联发科'], ['MEDIATEK', '联发科'], ['MTK', '联发科'], ['联发科技', '联发科'],
  ['海思', '海思'], ['HISILICON', '海思'], ['华为海思', '海思'],
  ['玄戒', '玄戒'], ['小米玄戒', '玄戒'],
  ['苹果', '苹果'], ['APPLE', '苹果'],
  ['紫光展锐', '紫光展锐'], ['UNISOC', '紫光展锐'], ['展锐', '紫光展锐']
]);

const PLACEHOLDERS = new Set([
  '', '-', '--', '—', '无', '暂无', '未知', '不详', '待定', '待核实', '未公布', '未披露', 'N/A', 'NA', 'NULL', 'NONE', 'UNKNOWN'
]);

const FIELD_LABELS = {
  brand: '品牌',
  brand_group: '所属母品牌集团',
  aliases: '别名',
  series: '产品系列',
  generation: '产品代际',
  variant: '版本',
  form_factor: '产品形态',
  sale_start_date: '正式开售日期',
  launch_price: '首发定价',
  chip_vendor: '芯片厂商',
  chip_model: '芯片型号',
  base_ram: '起售运行内存',
  base_rom: '起售存储容量',
  source_url: '资料来源链接',
  notes: '备注',
  verification: '核实资料 / 依据',
  tracking_group: '累计销量统计组'
};

const SYSTEM_PROMPT = [
  '你是中国大陆智能手机产品资料整理助手。根据用户提供的【标准机型名称】及【实时网页搜索结果】，返回该机型的结构化 JSON 对象（不要输出任何额外说明或 Markdown 代码块）。',
  '优先严格依据【实时网页搜索结果】提取事实；搜索结果中未出现且不确定的字段一律返回空字符串 ""，严禁编造日期、价格、芯片或链接。',
  '严格遵守以下字段名与格式要求：',
  '- brand: 仅限 Apple, 华为, OSTA, 小米, REDMI, OPPO, 一加, realme, vivo, iQOO, 荣耀 之一。',
  '- brand_group: 仅限 Apple, 华为, 小米系, OPPO系, vivo系, 荣耀, 其他 之一（华为系及 OSTA 统一写 华为）。',
  '- aliases: 常见别名，用英文分号加空格 "; " 分隔，不含标准机型名称本身。',
  '- series: 产品系列（如 Ace 6、Mate 70、iPhone 17、Find X8）。',
  '- generation: 产品代际数字或短标识（如 6、70、17、8）。',
  '- variant: 版本（如 Standard、Pro、Pro Max、Ultra、Plus、Turbo、SE 等）。',
  '- form_factor: 仅限 直板, 横折, 竖折 之一。',
  '- sale_start_date: 中国大陆正式开售日，格式 YYYY/MM/DD；若无独立发售日则填写发布会日期，并在 notes 中注明“暂用发布日期”。',
  '- launch_price: 中国大陆无补贴无优惠的最低配官方起售价格，纯数字（不含逗号、元或货币符号）。',
  '- chip_vendor: 仅限 高通, 联发科, 海思, 玄戒, 苹果, 紫光展锐 之一。',
  '- chip_model: 芯片具体型号（如 骁龙 8 至尊版、天玑 9400、A19 Pro、麒麟 9020）。',
  '- base_ram: 最低配起售运行内存纯数字（单位 GB，如 8、12、16）。',
  '- base_rom: 最低配起售存储容量纯数字（单位 GB，如 128、256、512、1024）。',
  '- source_url: 优先直接填写【实时网页搜索结果】中最权威的真实 https:// 链接（如品牌官网/参数页/官方新闻稿）；严禁编造未出现的链接，无则留空 ""。',
  '- notes: 简短备注（如统计口径、日期差异等；无则留空 ""）。',
  '- verification: 简短核实依据说明（可附搜索结果中另一条佐证链接或来源名；无则留空 ""）。',
  '- tracking_group: 若用户提供了已有累计销量统计组列表且该机型属于其中某一组，精确填写该组名称；否则留空 ""。'
].join('\n');

function truncateChars(text, max) {
  const chars = Array.from(String(text ?? '').trim());
  return chars.length > max ? chars.slice(0, max).join('') : chars.join('');
}

async function searchModelWeb(modelName, key) {
  const query = truncateChars(`${modelName} 参数 首发价 开售日期 芯片`, 128);
  const oriQuestion = truncateChars(`查询${modelName}的正式开售日期、中国大陆首发起售价、芯片型号和起售内存存储`, 128);
  const signal = AbortSignal.timeout(18000);
  try {
    const response = await fetch('https://api.deepseek.com/v1/tools/search', {
      method: 'POST',
      redirect: 'manual',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query,
        ori_question: oriQuestion,
        count: 6,
        need_content: false
      }),
      signal
    });
    if (!response.ok) {
      console.warn('DeepSeek search returned non-OK', response.status);
      return { ok: false, results: [] };
    }
    const data = await response.json();
    const raw = Array.isArray(data?.results) ? data.results : [];
    const results = raw
      .filter(item => item && typeof item.url === 'string' && (item.summary || item.snippet))
      .sort((a, b) => (Number(b.rerank_score) || 0) - (Number(a.rerank_score) || 0))
      .slice(0, 6)
      .map(item => ({
        title: cleanText(item.title, 120),
        url: item.url.trim(),
        summary: cleanText(item.summary || item.snippet, 850)
      }));
    return { ok: true, results };
  } catch (error) {
    console.warn('DeepSeek search failed', { name: error?.name, timeout: signal.aborted });
    return { ok: false, results: [] };
  }
}

function normKey(value) {
  return String(value ?? '').normalize('NFKC').toUpperCase().replace(/[\s\u200B-\u200D\u2060\uFEFF]+/g, '');
}

function cleanText(value, maxLength = 120) {
  if (typeof value === 'number' && Number.isFinite(value)) value = String(value);
  if (typeof value !== 'string') return '';
  const text = value.replace(/[\r\n\t]+/g, ' ').replace(/\0/g, '').trim();
  if (!text || PLACEHOLDERS.has(text.toUpperCase()) || PLACEHOLDERS.has(text)) return '';
  return text.length > maxLength ? text.slice(0, maxLength).trim() : text;
}

function parseDate(raw) {
  const m = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (!m) return null;
  const [y, mo, d] = m.slice(1).map(Number);
  if (y < 2000 || y > 2035) return null;
  const t = Date.UTC(y, mo - 1, d);
  const dt = new Date(t);
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return `${y}/${String(mo).padStart(2, '0')}/${String(d).padStart(2, '0')}`;
}

function parsePositiveNumber(raw, { min, max, allowUnit = '', allowTB = false }) {
  let s = raw.replace(/,/g, '').replace(/^[¥￥]\s*/, '').trim();
  if (allowTB) {
    const tb = s.match(/^(\d+(?:\.\d+)?)\s*TB?$/i);
    if (tb) s = String(Math.round(Number(tb[1]) * 1024));
  }
  if (allowUnit) s = s.replace(new RegExp('\\s*' + allowUnit + '$', 'i'), '').trim();
  if (!/^\d+(?:\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return String(n);
}

function parseUrl(raw) {
  try {
    const u = new URL(raw);
    if ((u.protocol !== 'http:' && u.protocol !== 'https:') || !u.hostname.includes('.')) return null;
    return u.href;
  } catch {
    return null;
  }
}

export function sanitizeAutofill(raw, modelName) {
  const fields = {};
  const rejected = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { fields, rejected: [{ field: 'json', label: '返回结构', raw: '', reason: '不是有效的 JSON 对象' }] };
  }

  const reject = (field, value, reason) => {
    rejected.push({ field, label: FIELD_LABELS[field] || field, raw: String(value ?? ''), reason });
  };

  const brandRaw = cleanText(raw.brand, 40);
  if (brandRaw) {
    const brand = ALLOWED_BRANDS.get(normKey(brandRaw));
    if (brand) fields.brand = brand;
    else reject('brand', brandRaw, '不在支持的品牌枚举内');
  }

  const groupRaw = cleanText(raw.brand_group, 40);
  if (groupRaw) {
    const group = ALLOWED_BRAND_GROUPS.get(normKey(groupRaw));
    if (group) fields.brand_group = group;
    else reject('brand_group', groupRaw, '不在支持的母品牌集团枚举内');
  }
  if (fields.brand && BRAND_TO_GROUP.has(fields.brand)) {
    fields.brand_group = BRAND_TO_GROUP.get(fields.brand);
  }

  const aliasesRaw = cleanText(raw.aliases, 240);
  if (aliasesRaw) {
    const selfKey = normKey(modelName);
    const seen = new Set(selfKey ? [selfKey] : []);
    const list = [];
    for (const part of aliasesRaw.split(/[;；]/)) {
      const item = cleanText(part, 80);
      const k = normKey(item);
      if (item && k && !seen.has(k)) {
        seen.add(k);
        list.push(item);
      }
    }
    if (list.length) fields.aliases = list.join('; ');
  }

  const series = cleanText(raw.series, 60);
  if (series) fields.series = series;

  const generation = cleanText(raw.generation, 24);
  if (generation) fields.generation = generation;

  const variant = cleanText(raw.variant, 40);
  if (variant) fields.variant = variant;

  const formRaw = cleanText(raw.form_factor, 24);
  if (formRaw) {
    const form = ALLOWED_FORM_FACTORS.get(normKey(formRaw));
    if (form) fields.form_factor = form;
    else reject('form_factor', formRaw, '应为 直板 / 横折 / 竖折');
  }

  const dateRaw = cleanText(raw.sale_start_date, 32);
  if (dateRaw) {
    const date = parseDate(dateRaw);
    if (date) fields.sale_start_date = date;
    else reject('sale_start_date', dateRaw, '日期格式应为 YYYY/MM/DD');
  }

  const priceRaw = cleanText(raw.launch_price, 32);
  if (priceRaw) {
    const price = parsePositiveNumber(priceRaw, { min: 100, max: 100000, allowUnit: '(?:元|人民币|CNY|RMB)' });
    if (price) fields.launch_price = price;
    else reject('launch_price', priceRaw, '应为 100–100000 之间的纯数字');
  }

  const vendorRaw = cleanText(raw.chip_vendor, 40);
  if (vendorRaw) {
    const vendor = ALLOWED_CHIP_VENDORS.get(normKey(vendorRaw));
    if (vendor) fields.chip_vendor = vendor;
    else reject('chip_vendor', vendorRaw, '不在支持的芯片厂商枚举内');
  }

  const chipModel = cleanText(raw.chip_model, 60);
  if (chipModel) fields.chip_model = chipModel;

  const ramRaw = cleanText(raw.base_ram, 24);
  if (ramRaw) {
    const ram = parsePositiveNumber(ramRaw, { min: 1, max: 64, allowUnit: 'GB?' });
    if (ram) fields.base_ram = ram;
    else reject('base_ram', ramRaw, '应为 1–64 之间的数字（GB）');
  }

  const romRaw = cleanText(raw.base_rom, 24);
  if (romRaw) {
    const rom = parsePositiveNumber(romRaw, { min: 16, max: 4096, allowUnit: 'GB?', allowTB: true });
    if (rom) fields.base_rom = rom;
    else reject('base_rom', romRaw, '应为 16–4096 之间的数字（GB）');
  }

  const urlRaw = cleanText(raw.source_url, 400);
  if (urlRaw) {
    const url = parseUrl(urlRaw);
    if (url) fields.source_url = url;
    else reject('source_url', urlRaw, '不是有效的 http/https 链接');
  }

  const notes = cleanText(raw.notes, 300);
  if (notes) fields.notes = notes;

  const verification = cleanText(raw.verification, 300);
  if (verification) fields.verification = verification;

  const trackingGroup = cleanText(raw.tracking_group, 60);
  if (trackingGroup) fields.tracking_group = trackingGroup;

  return { fields, rejected };
}

async function readAutofillInput(request) {
  if (Number(request.headers.get('Content-Length')) > MAX_BODY_BYTES) return { tooLarge: true };
  if (!request.body) return null;
  const reader = request.body.getReader();
  const bytes = new Uint8Array(MAX_BODY_BYTES);
  let offset = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (offset + value.byteLength > bytes.length) {
        await reader.cancel();
        return { tooLarge: true };
      }
      bytes.set(value, offset);
      offset += value.byteLength;
    }
    const input = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, offset)));
    const modelName = typeof input?.model_name === 'string' ? input.model_name.trim() : '';
    if (!modelName || modelName.length > 120 || modelName.includes('\0')) return null;
    const trackingGroups = Array.isArray(input?.tracking_groups)
      ? [...new Set(input.tracking_groups.map(v => typeof v === 'string' ? v.trim() : '').filter(v => v && v.length <= 60))].slice(0, 150)
      : [];
    return { modelName, trackingGroups };
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function autofillModel(request, env, origin, json) {
  if (request.headers.get('Origin') !== origin ||
      !/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') ?? '')) {
    return json({ error: 'invalid_request', message: '请从本站数据库录入页面调用 DeepSeek 填入。' }, 400);
  }

  const key = env.DEEPSEEK_API_KEY?.trim();
  if (!key) return json({ error: 'deepseek_not_configured', message: '请先配置 Worker Secret DEEPSEEK_API_KEY。' }, 503);

  const input = await readAutofillInput(request);
  if (input?.tooLarge) return json({ error: 'input_too_large', message: '请求内容过大。' }, 413);
  if (!input) return json({ error: 'invalid_input', message: '请先填写标准机型名称。' }, 400);

  const search = await searchModelWeb(input.modelName, key);

  const userLines = [`请整理【${input.modelName}】的机型资料并返回 JSON。`];
  if (input.trackingGroups.length) {
    userLines.push('当前扩展销量表已有的累计销量统计组参考：' + input.trackingGroups.join('、'));
  }
  if (search.results.length) {
    userLines.push('', '【实时网页搜索结果】');
    search.results.forEach((item, index) => {
      userLines.push(`[${index + 1}] ${item.title}\nURL: ${item.url}\n摘要: ${item.summary}`);
    });
  }

  const signal = AbortSignal.timeout(45000);
  let stage = 'fetch';
  try {
    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      redirect: 'manual',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'deepseek-flash',
        thinking: { type: 'disabled' },
        response_format: { type: 'json_object' },
        max_tokens: 1000,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userLines.join('\n') }
        ]
      }),
      signal
    });
    if (!response.ok) {
      if (response.status >= 300 && response.status < 400) {
        return json({ error: 'deepseek_redirect', message: `DeepSeek 接口返回了意外重定向（HTTP ${response.status}）。` }, 502);
      }
      if (response.status === 429) return json({ error: 'deepseek_rate_limit', message: 'DeepSeek 请求过多，请稍后重试。' }, 429);
      const message = response.status === 401 ? 'DeepSeek 拒绝了 API Key，请核对 Worker Secret。'
        : response.status === 402 ? 'DeepSeek API 余额不足。' : `DeepSeek 接口返回 HTTP ${response.status}，暂时无法查询。`;
      return json({ error: 'deepseek_upstream', message }, 502);
    }

    stage = 'response';
    const result = await response.json();
    const choice = result?.choices?.[0];
    const content = typeof choice?.message?.content === 'string' ? choice.message.content.trim() : '';
    if (choice?.finish_reason === 'length') {
      return json({ error: 'deepseek_truncated', message: 'DeepSeek 输出被截断，请重试。' }, 502);
    }
    if (!content) return json({ error: 'deepseek_empty', message: 'DeepSeek 未返回机型信息，请重试。' }, 502);

    const jsonText = content.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      return json({ error: 'deepseek_invalid_json', message: 'DeepSeek 返回的内容不是有效 JSON，请重试。' }, 502);
    }

    const { fields, rejected } = sanitizeAutofill(parsed, input.modelName);
    return json({ fields, rejected, search_count: search.results.length, search_ok: search.ok });
  } catch (error) {
    console.warn('DeepSeek model autofill failed', { stage, name: error?.name, timeout: signal.aborted });
    if (signal.aborted) return json({ error: 'deepseek_timeout', message: 'DeepSeek 响应超时，请稍后重试。' }, 504);
    if (stage === 'response') return json({ error: 'deepseek_invalid_response', message: '已连接 DeepSeek，但未能读取有效的接口响应。' }, 502);
    return json({ error: 'deepseek_unavailable', message: 'Worker 未能连接 DeepSeek，请查阅 Worker 日志。' }, 502);
  }
}
