/* Popular Models and Ranking Research calibration and raw estimate UI. */
'use strict';
let currentDataset={id:'custom',label:'未导入榜单',base:0,width:0,height:0,bars:[],calibrations:[]};
let mode='single', picked=[], timer;
let historyEstimateDraft = null;
let newRankingControls = null;
function $(id){return document.getElementById(id)};
function e(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function fmt(v,d=2){return Number(v).toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d})}
function tf(v){return !Number.isFinite(v)?'—':fmt(v,Math.abs(v)>=100?1:Math.abs(v)>=10?2:Math.abs(v)>=1?3:4)}
// 只接受单个非负数或两个非负累计值相减；不执行任意 JavaScript 表达式。
function parseAmount(raw){const normalized=String(raw).trim().replace(/[－−–—]/g,'-').replace(/\s+/g,'');const match=normalized.match(/^(\d+(?:\.\d+)?|\.\d+)(?:-(\d+(?:\.\d+)?|\.\d+))?$/);if(!match)return null;const a=Number(match[1]),b=match[2]===undefined?null:Number(match[2]);const result=b===null?a:Number((a-b).toPrecision(12));return Number.isFinite(result)?{value:result,isDifference:b!==null,normalized}:null}
function previewAmount(){const raw=$('amount').value,parsed=parseAmount(raw),unit=$('inputUnit').selectedOptions[0].textContent,el=$('amountPreview');if(!raw.trim()){el.textContent='支持直接输入销量，或用“本期累计销量 - 上期累计销量”自动计算本期销量。';el.style.color='light-dark(#8d9cae,var(--site-muted))';return}if(!parsed){el.textContent='格式错误：请输入数字，或两个累计销量相减（例如 782.87-689.03）。';el.style.color='light-dark(#b43333,var(--red))';return}if(parsed.value<=0){el.textContent='差值必须大于 0，请确认累计销量的前后顺序。';el.style.color='light-dark(#b43333,var(--red))';return}el.textContent=parsed.isDifference?`差值 = ${fmt(parsed.value,Math.min(8,Math.max(2,(String(parsed.value).split('.')[1]||'').length)))} ${unit}，将作为本期销量参与标定`:`将以 ${fmt(parsed.value,2)} ${unit} 参与标定`;el.style.color='light-dark(#266943,var(--green))'}
function ds(){return historyEstimateDraft || currentDataset}

function showHistoryEstimateDraft(draft) {
  const fields = ['outlier', 'singleSelect', 'amount', 'inputUnit', 'poolSearch', 'searchRows'];
  if (draft && !historyEstimateDraft) {
    if (rankingOcrRequest) resetRankingOCR();
    newRankingControls = {mode, picked, values: fields.map(id => $(id).value)};
  }
  historyEstimateDraft = draft;
  $('uploadPanel').hidden = Boolean(draft);
  $('historyEstimatePanel').hidden = !draft;
  resetCalibrationInputs();
  if (draft) {
    $('historyEstimateTitle').textContent = '重新估算 · ' + draft.label;
    $('outlier').value = draft.outlier;
  } else if (newRankingControls) {
    const previous = newRankingControls;
    newRankingControls = null;
    renderOptions();
    fields.forEach((id, i) => { $(id).value = previous.values[i]; });
    picked = previous.picked;
    $(previous.mode === 'group' ? 'modeGroup' : 'modeSingle').click();
    previewAmount();
  } else {
    $('outlier').value = '0.15';
  }
  const selected = $('singleSelect').value;
  renderAll(true, true);
  if (Array.from($('singleSelect').options).some(option => option.value === selected)) {
    $('singleSelect').value = selected;
  }
}

function estimatedSale(bar, fit) {
  if (fit.k === null) return null;
  return fit.preserved ? bar.originalSale : fit.k * bar.pixels;
}
function notify(t){const q=$('toast');q.textContent=t;q.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>q.classList.remove('show'),2700)}
function setInfo(msg,kind=''){let el=$('addInfo');el.className='msg'+(kind?' '+kind:'');el.textContent=msg}
function resetCalibrationInputs(){mode='single';picked=[];$('searchRows').value='';$('poolSearch').value='';$('amount').value='';previewAmount();$('modeSingle').classList.add('on');$('modeGroup').classList.remove('on');$('singlePane').hidden=false;$('groupPane').hidden=true;}
function renderOptions(){const bars=ds().bars;$('singleSelect').innerHTML=bars.map((m,i)=>`<option value="${i}">#${m.rank} ${e(m.name)} · ${m.pixels} px</option>`).join('');renderPool()}
function renderPool(){const term=$('poolSearch').value.trim().toLowerCase(), bars=ds().bars;$('pickedCount').textContent=`已选 ${picked.length} / 5 · ${picked.reduce((t,i)=>t+bars[i].pixels,0)} px`;$('pool').innerHTML=bars.map((m,i)=>({m,i})).filter(({m})=>!term||m.name.toLowerCase().includes(term)||String(m.rank).includes(term)).map(({m,i})=>`<label class="option"><input type="checkbox" value="${i}" ${picked.includes(i)?'checked':''}><span class="rank">#${m.rank}</span><span class="name">${e(m.name)}</span><span class="len">${m.pixels} px</span></label>`).join('')||'<div class="empty">没有匹配的机型</div>'; $('pool').querySelectorAll('input').forEach(x=>x.addEventListener('change',()=>{const i=Number(x.value);if(x.checked){if(picked.length>=5){x.checked=false;notify('每组最多选择 5 款机型');return}picked.push(i)}else picked=picked.filter(n=>n!==i);picked.sort((a,b)=>a-b);renderPool()}))}
function getFit(){const cs=ds().calibrations||[];let k=null, warn=[], statuses=[], fitMode='none', accepted=[];const th=+$('outlier').value;
 if (!cs.length) {
   const original = ds().originalFit;
   return original ? {...original, preserved:true, warn, statuses, accepted} : {k,warn,statuses,fitMode,accepted};
 }
 const rates=cs.map(x=>x.value/x.pixels),n=rates.length,sorted=[...rates].sort((a,b)=>a-b),med=n%2?sorted[(n-1)/2]:(sorted[n/2-1]+sorted[n/2])/2;
 const relative=rates.map(v=>Math.abs(v/med-1));
 if(n===1){accepted=[0]; statuses=['ok'];fitMode='single'}
 else if(n===2){accepted=[0,1];const gap=Math.abs(rates[0]-rates[1])/med; if(gap>th){statuses=['conflict','conflict'];warn.push(`两组标定比例相差 ${fmt(gap*100,1)}%，仅凭这两组无法判断哪一组有误，请核对输入。`);fitMode='conflict'}else{statuses=['ok','ok'];fitMode='fit'}}
 else {statuses=relative.map(v=>v>th?'outlier':'ok');accepted=statuses.map((s,i)=>s==='ok'?i:-1).filter(i=>i>=0);
   if(accepted.length<2){statuses=relative.map(v=>v>th?'suspicious':'ok');warn.push('多组标定无法形成至少两组一致的参考值，暂采用比例中位数估算；结果不可靠，请检查所有输入。');fitMode='median';accepted=[]}
   else if(accepted.length<n){warn.push(`已暂时排除 ${n-accepted.length} 组明显偏离的标定，请核对标红条目的销量、单位或机型选择。`);fitMode='robust'}else fitMode='fit';}
 if(fitMode==='median')k=med;
 else {let top=0,bot=0;accepted.forEach(i=>{top+=cs[i].pixels*cs[i].value;bot+=cs[i].pixels**2});k=bot>0?top/bot:null;}
 return {k,warn,statuses,fitMode,accepted,med,rates};
}
function renderCalibration(fit){const cs=ds().calibrations||[],b=ds().bars;
 if(!cs.length){$('calList').innerHTML='<div class="empty">还没有标定数据</div>'; $('fitInfo').className='msg'; $('fitInfo').textContent=fit.preserved?'当前沿用原估算。历史存档只保留标定结果；可加入新的已知销量重算。':'添加一组已知销量后，即可推算全部机型。';return}
 $('calList').innerHTML=cs.map((a,i)=>{const status=fit.statuses[i],pct=fit.k?((a.value/a.pixels)/fit.k-1)*100:0;return `<div class="cal"><div class="calhead"><div class="calname">#${i+1} ${a.ids.map(idx=>e(b[idx].name)).join(' + ')} ${a.trackingModel?' <span class="labelchip">长表自动标定</span>':''}${a.ids.length>1?`<span class="labelchip">合计 ${a.ids.length} 款</span>`:''}</div><div class="calval">${fmt(a.value/10000,a.value/10000<1?3:2)} 万台</div><button type="button" class="xbtn" data-rm="${i}" title="移除该组标定">×</button></div><div class="smallline">柱长合计 ${a.pixels} px · ${tf(a.value/a.pixels)} 台/px · 相对拟合 ${pct>=0?'+':''}${fmt(pct,1)}%</div>${a.isDifference?`<div class="smallline">累计销量差值：${e(a.rawInput)} ${e(a.unit)} = ${fmt(a.value/(a.unit==='万台'?10000:1),2)} ${e(a.unit)}</div>`:''}${status==='outlier'?'<div class="flag">⚠ 明显偏离其他数据；已暂时排除</div>':status==='conflict'?'<div class="flag">⚠ 与另一组冲突，无法判定哪组有误</div>':status==='suspicious'?'<div class="flag">⚠ 与中位数偏差较大，建议核对</div>':''}</div>`}).join('');
 document.querySelectorAll('[data-rm]').forEach(b=>b.addEventListener('click',()=>{ds().calibrations.splice(Number(b.dataset.rm),1);renderAll(false)}));
 let msg;if(fit.warn.length){msg=fit.warn.join(' ');$('fitInfo').className='msg warn'}else if(cs.length===1){msg='只有 1 组标定，已按比例推算；添加更多已知销量可以交叉校验。';$('fitInfo').className='msg'}else{msg=`${cs.length} 组标定比例在允许偏差内，当前拟合结果可供比较。`;$('fitInfo').className='msg good'}$('fitInfo').textContent=msg;
}
function renderRows(fit){const d=ds(),bars=d.bars,max=bars.length?bars[0].pixels:0,term=$('searchRows').value.trim().toLowerCase(),matched=bars.filter(m=>!term||m.name.toLowerCase().includes(term)||String(m.rank)===term);$('visibleCount').textContent=`显示 ${matched.length} / ${bars.length} 款`;
 const revising = Boolean(d.sourceRows);
 $('originalEstimateHeading').hidden = $('estimateDeltaHeading').hidden = !revising;
 $('estimateHeading').textContent = revising ? '本次估算 / 万台' : '估算销量 / 万台';
 $('rows').innerHTML = matched.map(bar => {
   const units = estimatedSale(bar, fit);
   const sale = displayWan(units);
   const rel = bar.pixels / max * 100;
   const name = revising
     ? `<input class="field ui-field" data-history-rank="${bar.rank}" aria-label="第 ${bar.rank} 名机型名称" value="${e(bar.name)}">`
     : e(bar.name);
   const previous = revising ? `<td class="num">${displayWan(bar.originalSale)}</td>` : '';
   const delta = revising && units !== null ? Math.round(units) - bar.originalSale : 0;
   const change = Math.abs(delta) < 500 ? '—' : (delta > 0 ? '+' : '−') + displayWan(Math.abs(delta));
   return `<tr><td class="rankcell">${bar.rank}</td><td class="namecol">${name}</td><td class="num">${bar.pixels.toLocaleString('zh-CN')}</td><td><div class="barline"><span style="width:${rel.toFixed(2)}%"></span></div><div class="relative">${fmt(rel,1)}%</div></td>${previous}<td class="num ${units !== null ? 'sale' : 'pending-sale'}">${sale}</td>${revising ? `<td class="num estimate-delta">${change}</td>` : ''}</tr>`;
 }).join('') || `<tr><td colspan="${revising ? 7 : 5}" class="empty">${bars.length ? '没有匹配的机型' : '请先导入新榜单截图'}</td></tr>`;
 $('mRows').textContent=bars.length+' 款';$('mMax').textContent=(max||0)+' px';$('mCal').textContent=d.calibrations.length+' 组';$('mRate').textContent=fit.k!=null?tf(fit.k)+' 台':'尚未标定';
 $('tableDesc').textContent=fit.k!=null?`${d.label} · 拟合系数 ${tf(fit.k)} 台/px · 每个机型的销量依据自身柱长推算`:`${d.label} · 已测量全部 ${bars.length} 条柱长，输入至少一组真实销量即可计算。`;
}
function renderCalibrationView(changeOptions=true){let d=ds();if(changeOptions)renderOptions();let fit=getFit();renderCalibration(fit);renderRows(fit);if(!d.bars.length)setInfo('导入截图后自动测量柱条。');else setInfo('确认输入的是当前榜单同一统计周期、同一口径的销量。')}
function renderAll(changeOptions=true,switched=false){
 window.SalesEstimateArchive.syncTrackingCalibrations();
 renderCalibrationView(changeOptions);
 if(!socialArchiveDataset&&!researchStudioActive())updateSocial();
 if(switched&&socialArchiveDataset)setSocialArchiveDataset(null);
 window.SalesEstimateArchive.updateControls(switched);
}
$('rows').addEventListener('input', event => {
  const rank = event.target.dataset.historyRank;
  if (!rank || !historyEstimateDraft) return;
  const bar = ds().bars.find(item => item.rank === Number(rank));
  bar.name = event.target.value.trim();
  const select = $('singleSelect');
  const selected = select.selectedIndex;
  renderOptions();
  select.selectedIndex = selected;
  renderCalibration(getFit());
  if (!socialArchiveDataset && !researchStudioActive()) updateSocial();
  window.SalesEstimateArchive.updateControls();
});

function addCal(){const d=ds(),ids=mode==='single'?[Number($('singleSelect').value)]:[...picked];const parsed=parseAmount($('amount').value);const q=parsed?.value;const factor=Number($('inputUnit').value);if(!ids.length||ids.some(i=>!d.bars[i])){setInfo('先选择至少一款机型。','bad');return}if(mode==='group'&&(ids.length<2||ids.length>5)){setInfo('合计标定需选 2–5 款机型。','bad');return}if(!Number.isFinite(q)||q<=0){setInfo('请输入大于 0 的销量，可填数字或“本期累计-上期累计”，例如 782.87-689.03。','bad');$('amount').focus();return}let pixels=ids.reduce((sum,i)=>sum+d.bars[i].pixels,0);if(pixels<=0){setInfo('像素长度不可为 0，请检查榜单。','bad');return}
 const sameGroup = entry => entry.ids.join(',') === ids.join(',');
 const replaceGroup = entry => (d.sourceRows || entry.trackingModel) && sameGroup(entry);
 if(d.calibrations.length>=50&&!d.calibrations.some(replaceGroup)){setInfo('单张榜单最多加入 50 组标定。','bad');return}
 d.calibrations=d.calibrations.filter(entry=>!replaceGroup(entry));
 d.calibrations.push({ids:[...ids],pixels,value:q*factor,rawInput:parsed.normalized,unit:$('inputUnit').selectedOptions[0].textContent,isDifference:parsed.isDifference});$('amount').value='';previewAmount();if(mode==='group'){picked=[];renderPool()};renderAll(false);notify('已加入计算列表，估算结果已更新')}
function exportCSV(){const d=ds(),f=getFit(),rows=[['榜单','排名','机型','柱长（像素）','估算销量（台）','估算销量（万台）','相对第一名柱长（%）']];for(const m of d.bars){const v=estimatedSale(m,f)??'';rows.push([d.label,m.rank,m.name,m.pixels,v===''?'':v.toFixed(0),v===''?'':(v/10000).toFixed(4),(m.pixels/d.bars[0].pixels*100).toFixed(2)])}rows.push([]);rows.push(['标定组别','机型','合计像素','输入已知销量（台）','原始输入（数字或累计差值）','输入单位','比例（台/px）','状态']);d.calibrations.forEach((c,i)=>rows.push([i+1,c.ids.map(idx=>d.bars[idx].name).join('+'),c.pixels,c.value,c.rawInput||'',c.unit||'',(c.value/c.pixels).toFixed(6),f.statuses[i]||'']));rows.push([]);rows.push(['拟合比例 台/px',f.k??'无']);const str='﻿'+rows.map(row=>row.map(val=>'"'+String(val).replace(/"/g,'""')+'"').join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([str],{type:'text/csv;charset=utf-8-sig'}));const a=document.createElement('a');a.href=url;a.download=(d.label.replace(/[^a-zA-Z0-9一-龥]+/g,'_')||'榜单')+'_销量像素推算.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);notify('CSV 已导出')}
function parseImage(image){const canvas=document.createElement('canvas'),w=image.naturalWidth,h=image.naturalHeight;canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);const data=ctx.getImageData(0,0,w,h).data;const y0=Math.floor(h*.07),y1=Math.floor(h*.97),x0=Math.floor(w*.08),x1=Math.floor(w*.96),minCount=Math.max(35,Math.floor(w*.025));let lines=[];
 for(let y=y0;y<y1;y++){let count=0,first=-1,last=-1;for(let x=x0;x<x1;x++){let p=(y*w+x)*4,r=data[p],g=data[p+1],b=data[p+2];if(b-r>23&&b-g>8&&r<175){count++;if(first<0)first=x;last=x}}if(count>=minCount)lines.push({y,first,last,count})}
 let groups=[];for(let line of lines){const last=groups.at(-1);if(!last||line.y>last.at(-1).y+1)groups.push([line]);else last.push(line)}groups=groups.filter(g=>g.length>=3&&g.length<=Math.max(22,Math.ceil(h*.025)));
 if(groups.length<2||groups.length>100)throw Error(`识别 ${groups.length} 条柱条，不符合常见排行榜格式。请确认蓝柱和白底样式。`);
 let starts=groups.map(g=>g[Math.floor(g.length/2)].first).sort((a,b)=>a-b),base=starts[Math.max(0,Math.floor(starts.length*.1))],bars=groups.map((g,i)=>{const m=g[Math.floor(g.length/2)];return {rank:i+1,name:`第${i+1}名`,pixels:m.last-base+1,left:m.first,right:m.last,centerY:m.y}});
 if(bars.some(a=>a.pixels<=0))throw Error('检测到异常柱长，截图可能包含其他蓝色装饰或颜色不符合预期。');return {base,bars,width:w,height:h};}
$('modeSingle').onclick=()=>{mode='single';$('singlePane').hidden=false;$('groupPane').hidden=true;$('modeSingle').classList.add('on');$('modeGroup').classList.remove('on')};
$('modeGroup').onclick=()=>{mode='group';$('singlePane').hidden=true;$('groupPane').hidden=false;$('modeSingle').classList.remove('on');$('modeGroup').classList.add('on')};
$('amount').addEventListener('input',previewAmount);$('inputUnit').addEventListener('change',previewAmount);$('poolSearch').addEventListener('input',renderPool);$('searchRows').addEventListener('input',()=>renderRows(getFit()));$('resetSearch').onclick=()=>{$('searchRows').value='';renderRows(getFit())};$('addCal').onclick=addCal;$('outlier').addEventListener('change',()=>renderAll(false));$('clearCal').onclick=()=>{window.SalesEstimateArchive.clearTrackingCalibrations();ds().calibrations=[];renderAll(false)};$('exportCsv').onclick=exportCSV;
let rankingImage;
let rankingCropTop = 0;
let rankingTitleHeight = 0;
let rankingUploadVersion = 0;
let rankingOcrRequest;
const rankingCrop = $('rankingCrop');
const rankingCropRight = $('rankingCropRight');
const rankingOcrButton = $('recognizeRankingNames');
const rankingOcrStatus = $('rankingOcrStatus');

function resetRankingOCR() {
  resetRankingPeriod();
  rankingOcrRequest?.abort();
  rankingOcrRequest = null;
  rankingOcrButton.disabled = false;
  rankingOcrStatus.hidden = true;
  $('rankingOcrRaw').hidden = true;
  $('rankingOcrRaw').open = false;
  $('rankingOcrRawText').textContent = '';
  $('rankingOcrReview').hidden = true;
  $('rankingOcrRows').replaceChildren();
}

function findRankingTitle(image, bottom) {
  if (!bottom) return null;
  const sample = document.createElement('canvas');
  sample.width = image.naturalWidth;
  sample.height = bottom;
  const context = sample.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, sample.width, bottom);
  const bands = [];
  for (let y = 0; y < bottom; y++) {
    let left = sample.width;
    let right = -1;
    let count = 0;
    for (let x = 0; x < sample.width; x++) {
      const offset = (y * sample.width + x) * 4;
      const r = data[offset], g = data[offset + 1], b = data[offset + 2];
      if (data[offset + 3] < 128 || Math.max(r, g, b) > 190 ||
          Math.max(r, g, b) - Math.min(r, g, b) > 20) continue;
      left = Math.min(left, x);
      right = x;
      count++;
    }
    if (count < 4) continue;
    const band = bands.at(-1);
    if (band && y - band.bottom <= 2) {
      band.bottom = y;
      band.left = Math.min(band.left, left);
      band.right = Math.max(band.right, right);
      band.ink += count;
    } else {
      bands.push({ top: y, bottom: y, left, right, ink: count });
    }
  }
  // The heading has more ink than the small byline. Ignore rules and borders.
  const title = bands.filter(band => band.bottom - band.top >= 3 && band.right - band.left >= 18)
    .sort((a, b) => b.ink - a.ink)[0];
  if (!title) return null;
  const left = Math.max(0, title.left - 4);
  const top = Math.max(0, title.top - 2);
  return {
    left, top,
    width: Math.min(sample.width, title.right + 5) - left,
    height: Math.min(bottom, title.bottom + 3) - top
  };
}

function drawRankingCrop() {
  if (!rankingImage) return;
  const { bars, height } = ds();
  const first = bars[0].centerY;
  const last = bars.at(-1).centerY;
  rankingCropTop = Math.max(0, Math.floor(first - (bars[1].centerY - first) / 2));
  const bottom = Math.min(height, Math.ceil(last + (last - bars.at(-2).centerY) / 2));
  const namesWidth = Number(rankingCropRight.value);
  const namesHeight = bottom - rankingCropTop;
  const title = findRankingTitle(rankingImage, rankingCropTop);
  rankingTitleHeight = title ? title.height + 8 : 0;
  rankingCrop.width = Math.max(namesWidth, title?.width ?? 0);
  rankingCrop.height = rankingTitleHeight + namesHeight;
  const ctx = rankingCrop.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, rankingCrop.width, rankingCrop.height);
  if (title) {
    ctx.drawImage(rankingImage, title.left, title.top, title.width, title.height,
      Math.floor((rankingCrop.width - title.width) / 2), 0, title.width, title.height);
  }
  ctx.drawImage(rankingImage, 0, rankingCropTop, namesWidth, namesHeight,
    rankingCrop.width - namesWidth, rankingTitleHeight, namesWidth, namesHeight);
}

rankingCropRight.onchange = () => {
  if (!rankingImage) return;
  const right = Math.round(rankingCropRight.valueAsNumber);
  rankingCropRight.value = Number.isFinite(right) ? Math.min(ds().width, Math.max(1, right)) : ds().base;
  resetRankingOCR();
  drawRankingCrop();
};

function alignRankingLabels(raw, bars, top, height, titleHeight) {
  // DeepSeek reports coordinates relative to the submitted crop.
  const text = raw.replaceAll('｜', '|');
  const blocks = [...text.matchAll(/<\|ref\|>(.*?)<\|\/ref\|>\s*<\|(?:box|det)\|>\s*\[\[\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\]\](?:<\|\/(?:box|det)\|>)?/gs)];
  const labels = bars.map(() => []);
  let singleLineCount = 0;
  for (const block of blocks) {
    const [, ref, x1, y1, x2, y2] = block;
    if (+x1 >= +x2 || +y1 >= +y2 || +x2 > 1000 || +y2 > 1000) continue;
    const start = block.index + block[0].length;
    const nextRef = text.indexOf('<|ref|>', start);
    const body = text.slice(start, nextRef === -1 ? text.length : nextRef)
      .replace(/<\|[^|]*\|>/g, '').trim();
    const kind = ref.trim();
    const generic = /^(?:text|title|sub_title|caption|image|figure|table|list|formula|header|footer)$/i.test(kind);
    const name = (generic ? body : kind).replace(/^\s*(?:#\s*)?\d+(?:\s*[.、)）:：]\s*|\s+)/, '').trim();
    if (!name || /^\d+$|[\r\n]/.test(name)) continue;

    if (Number(y1) * height / 1000 < titleHeight) continue;
    singleLineCount++;
    const boxTop = top + Number(y1) * height / 1000;
    const boxBottom = top + Number(y2) * height / 1000;
    const center = (boxTop + boxBottom) / 2;
    const index = bars.findIndex((bar, row) => {
      const prior = bars[row - 1]?.centerY;
      const next = bars[row + 1]?.centerY;
      const leftGap = bar.centerY - (prior ?? (2 * bar.centerY - next));
      const rightGap = (next ?? (2 * bar.centerY - prior)) - bar.centerY;
      return center > bar.centerY - leftGap * 0.45 && center < bar.centerY + rightGap * 0.45 &&
        (prior === undefined || boxTop > prior) && (next === undefined || boxBottom < next);
    });
    if (index !== -1) labels[index].push(name);
  }
  return {
    labels: labels.map(names => [...new Set(names)]),
    blockCount: blocks.length,
    singleLineCount
  };
}

async function requestRankingOCR(canvas, request) {
  const image = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  request.signal.throwIfAborted();
  if (!image) throw Error('无法生成 PNG 裁片，请调整裁剪范围。');
  const response = await fetch('/admin/api/ranking-ocr', {
    method: 'POST',
    body: image,
    credentials: 'same-origin',
    redirect: 'manual',
    signal: request.signal
  });
  if (response.type === 'opaqueredirect' || response.status === 401 || response.status === 403) {
    throw Error('请先在 Cloudflare 管理后台登录，再进行识别。');
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || typeof result?.text !== 'string') {
    throw Error(result?.message || 'OCR 服务暂不可用，请重试或手动填写。');
  }
  request.signal.throwIfAborted();
  return result;
}

const rankingPeriodStatus = $('rankingPeriodStatus');
const applyRankingPeriod = $('applyRankingPeriod');
let recognizedRankingPeriod = '';

function resetRankingPeriod() {
  recognizedRankingPeriod = '';
  rankingPeriodStatus.hidden = true;
  applyRankingPeriod.hidden = true;
}

function readRankingPeriod(raw) {
  const text = raw.normalize('NFKC').replace(/<\|(?:box|det)\|>\s*\[\[[^\]]*\]\]/gi, ' ')
    .replace(/<\|[^|]*\|>/g, ' ');
  const weeks = [...text.matchAll(/(?<![0-9])([0-9]{4})\s*[-‐‑–—]?\s*W\s*([0-9]{1,2})(?![0-9])/gi)];
  const periods = new Set(weeks.map(([, year, week]) => window.IsoSalesWeek.isoWeekMonday(Number(year), Number(week)) === null
    ? '' : `${year}-W${week.padStart(2, '0')}`));
  return periods.size === 1 ? [...periods][0] : '';
}

applyRankingPeriod.onclick = () => {
  if (!recognizedRankingPeriod) return;
  const type = $('archiveType');
  if (type.value !== 'weekly') {
    type.value = 'weekly';
    type.dispatchEvent(new Event('input', { bubbles: true }));
  }
  const period = $('archivePeriod');
  period.value = recognizedRankingPeriod;
  period.dispatchEvent(new Event('input', { bubbles: true }));
  rankingPeriodStatus.textContent = `已填入统计周期 ${recognizedRankingPeriod}。`;
  applyRankingPeriod.hidden = true;
};

rankingOcrButton.onclick = async () => {
  if (!rankingImage || rankingOcrRequest) return;
  resetRankingOCR();
  const request = new AbortController();
  rankingOcrRequest = request;
  rankingOcrButton.disabled = true;
  rankingOcrStatus.hidden = false;
  rankingOcrStatus.textContent = '正在识别榜单标题和机型…';
  const { bars } = ds();
  const titleHeight = rankingTitleHeight;
  const top = rankingCropTop - titleHeight;
  const height = rankingCrop.height;

  try {
    const result = await requestRankingOCR(rankingCrop, request);
    if (request.signal.aborted) return;
    $('rankingOcrRawText').textContent = result.text || 'DeepSeek 返回了空文本。';
    $('rankingOcrRaw').hidden = false;
    if (titleHeight) {
      recognizedRankingPeriod = readRankingPeriod(result.text);
      rankingPeriodStatus.hidden = false;
      rankingPeriodStatus.textContent = recognizedRankingPeriod
        ? `识别到 ${recognizedRankingPeriod}。确认后将填入周榜统计周期。`
        : '标题里未识别到唯一有效的 ISO 周次，请手动填写统计周期。';
      applyRankingPeriod.hidden = !recognizedRankingPeriod;
    }
    const alignment = alignRankingLabels(result.text, bars, top, height, titleHeight);
    let { labels } = alignment;
    const { blockCount, singleLineCount } = alignment;
    const plainText = Boolean(result.text.trim()) && !/<[^>]*>|\[\[|^```/m.test(result.text);
    if (plainText) {
      const lines = result.text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
      if (titleHeight && (/\bTOP\s*\d+\b/i.test(lines[0]) || readRankingPeriod(lines[0] || ''))) {
        lines.shift();
      }
      if (lines.length !== bars.length) {
        $('rankingOcrRaw').open = true;
        throw Error(`去掉可识别的标题后剩余 ${lines.length} 行文字，检测到 ${bars.length} 条柱条。请查看原始返回并手动核对排名。`);
      }
      labels = lines.map(line => [line]);
    }
    if (!labels.some(names => names.length)) {
      $('rankingOcrRaw').open = true;
      const reason = !result.text.trim() ? 'DeepSeek 返回了空文本。'
        : !blockCount ? 'DeepSeek 返回了内容，但页面没有解析出坐标框。'
        : !singleLineCount ? `解析出 ${blockCount} 个坐标框，但未提取到带有效坐标的单行文字。`
        : `提取到 ${singleLineCount} 个单行文字框，但均未与柱条对齐。`;
      throw Error(reason + ' 请查看下方原始返回。');
    }
    const catalog = await window.ModelMaster.load();
    if (request.signal.aborted) return;

    const matches = labels.map(names => names.length === 1 ? catalog.resolve(names[0]) : null);
    const counts = new Map();
    for (const model of matches) {
      if (model) counts.set(model.model_id, (counts.get(model.model_id) || 0) + 1);
    }
    const draft = $('customNames');
    const names = draft.value.split(/\r?\n/);
    let filled = 0;
    let review = 0;
    labels.forEach((rawNames, index) => {
      const model = matches[index];
      const unique = model && counts.get(model.model_id) === 1;
      const item = document.createElement('li');
      const rawName = rawNames.join(' / ') || '未识别';
      if (!unique) {
        review++;
        item.textContent = `${rawName} · 待复核${model ? '（同一机型匹配到多行）' : ''}`;
      } else if (names[index]?.trim()) {
        item.textContent = `${rawName} → ${model.model_name}（保留已录入名称）`;
      } else {
        names[index] = model.model_name;
        item.textContent = `${rawName} → ${model.model_name}`;
        filled++;
      }
      $('rankingOcrRows').append(item);
    });
    draft.value = names.join('\n');
    $('rankingOcrReview').hidden = false;
    $('rankingOcrReview').open = plainText || review > 0;
    const alignmentNote = plainText ? '已按返回顺序对应排名，请逐行核对。' : '';
    rankingOcrStatus.textContent = `${alignmentNote}已填入 ${filled} 行，${review} 行待复核。请核对名单后点击“应用机型名称”。`;
  } catch (error) {
    if (!request.signal.aborted) rankingOcrStatus.textContent = error.message;
  } finally {
    if (rankingOcrRequest === request) {
      rankingOcrRequest = null;
      rankingOcrButton.disabled = false;
    }
  }
};

$('imageUpload').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  const version = ++rankingUploadVersion;
  resetRankingOCR();
  rankingImage = null;
  $('rankingCropPanel').hidden = true;
  rankingOcrButton.hidden = true;
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    if (version !== rankingUploadVersion) return;
    const data = parseImage(image);
    currentDataset = { id: 'custom', label: file.name, ...data, calibrations: [] };
    $('uploadResult').textContent = `已识别 ${data.bars.length} 条蓝色柱条。起点 x ≈ ${data.base}px。请核对排名及柱长。`;
    $('customNames').value = '';
    $('nameImportStatus').hidden = true;
    newRankingControls = null;
    if (!historyEstimateDraft) {
      $('outlier').value = '0.15';
      resetCalibrationInputs();
      renderAll(true, true);
    }

    rankingImage = image;
    rankingCropRight.max = data.width;
    rankingCropRight.value = data.base;
    drawRankingCrop();
    $('rankingCropPanel').hidden = false;
    rankingOcrButton.hidden = !window.SalesSite?.projectSupportsAdmin;
    notify(`识别完成：${data.bars.length} 条柱条`);
  } catch (error) {
    if (version !== rankingUploadVersion) return;
    $('uploadResult').textContent = '识别失败：' + error.message;
    notify('图片识别失败，请核对蓝柱样式');
  } finally {
    URL.revokeObjectURL(url);
  }
};
$('applyNames').onclick=()=>{
 const names=$('customNames').value.split(/\r?\n/).map(s=>s.trim()),bars=ds().bars,status=$('nameImportStatus');
 // Ignore trailing empty lines, but preserve interior blank lines so ranks never shift.
 while(names.length&&!names.at(-1))names.pop();
 status.hidden=false;
 if(!bars.length){status.className='msg warn';status.textContent='请先导入榜单图片并识别柱条。';return}
 const skipped=[],extra=[];
 for(let i=0;i<bars.length;i++){if(names[i])bars[i].name=names[i];else skipped.push(i+1)}
 for(let i=bars.length;i<names.length;i++)if(names[i])extra.push(i+1);
 renderAll();
 const o=derivedData(),missing=missingPostModels(o),unknown=unclassifiedModels(o).filter(m=>!isMissingPostLabel(m));
 const issues=[];
 if(names.length!==bars.length)issues.push(`输入行数 ${names.length}，识别柱条 ${bars.length} 条（按原始行号对应排名）。`);
 if(skipped.length)issues.push(`未填写的输入行：${skipped.join('、')}（保留原名称）。`);
 if(extra.length)issues.push(`超出榜单范围的输入行：${extra.join('、')}（未导入）。`);
 if(missing.length)issues.push(`仍缺少机型名称：${formatModelRows(missing)}。`);
 if(unknown.length)issues.push(`无法识别品牌：${formatModelRows(unknown)}。请核对品牌前缀。`);
 status.className='msg '+(issues.length?'warn':'good');
 status.textContent=issues.length?issues.join(' '):`已更新全部 ${bars.length} 条机型名称，品牌均已识别。`;
 notify(issues.length?'机型名称已应用，请检查下方详细提示':'机型名称已更新');
};
renderCalibrationView();previewAmount();

// --------------------------------------------
// 图文工作台：当前标定或已校验的历史快照，独立于上方标定编辑器。
// --------------------------------------------
