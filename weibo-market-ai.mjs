// Admin-only semantic normalization; never writes to D1.
const MAX_BYTES = 48 * 1024;
async function readRaw(request) {
  if (Number(request.headers.get('Content-Length')) > MAX_BYTES || !request.body) return null;
  const reader = request.body.getReader();
  const bytes = new Uint8Array(MAX_BYTES);
  let offset = 0;
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      if (offset + value.byteLength > MAX_BYTES) { await reader.cancel(); return null; }
      bytes.set(value, offset); offset += value.byteLength;
    }
    const input = JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(bytes.subarray(0,offset)));
    return typeof input?.raw === 'string' ? input.raw.trim() : null;
  } catch { return null; } finally { reader.releaseLock(); }
}
export async function normalizeMarketWeibo(request, env, origin, json) {
  const fail = (message,status=502) => json({error:'market_weibo_parse',message},status);
  if (request.headers.get('Origin') !== origin ||
      !/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') || ''))
    return fail('请从本站管理员页面解析微博。',403);
  const key = env.DEEPSEEK_API_KEY?.trim();
  if (!key) return fail('请先配置 Worker Secret DEEPSEEK_API_KEY。',503);
  const raw = await readRaw(request);
  if (!raw) return fail('请提供有效的微博原文（请求不超过 48 KB）。',400);
  let prompt;
  try {
    const asset = await env.ASSETS.fetch(new Request(new URL('/studio-copy.json',origin)));
    if (!asset.ok) throw Error('config');
    const config = await asset.json();
    prompt = config?.deepseek?.marketShareParser?.prompt;
    if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 12000) throw Error('prompt');
  } catch { return fail('市场份额解析提示词配置无效或不可读取。',503); }
  const signal = AbortSignal.timeout(45000);
  try {
    const response = await fetch('https://api.deepseek.com/chat/completions',{
      method:'POST',redirect:'manual',signal,
      headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:JSON.stringify({model:'deepseek-flash',thinking:{type:'disabled'},max_tokens:4096,
        messages:[{role:'system',content:prompt},{role:'user',content:JSON.stringify({微博原文:raw})}]})
    });
    if (!response.ok) return fail('DeepSeek 接口返回 HTTP '+response.status+'。',response.status===429?429:502);
    const result = await response.json(), choice = result?.choices?.[0];
    if (choice?.finish_reason !== 'stop') return fail('DeepSeek 未完整返回解析结果，请缩短原文后重试。');
    const normalized = typeof choice?.message?.content === 'string' ? choice.message.content.trim() : '';
    if (!normalized) return fail('DeepSeek 未返回解析结果。');
    if (/^解析失败\s*[:：]/.test(normalized)) return fail(normalized,422);
    return json({normalized});
  } catch (error) {
    console.warn('Market Weibo normalization failed',{name:error?.name,timeout:signal.aborted});
    return fail(signal.aborted?'DeepSeek 响应超时。':'无法读取 DeepSeek 响应。',signal.aborted?504:502);
  }
}
