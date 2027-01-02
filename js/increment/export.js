'use strict';
// === 5. PNG & Clipboard Export ===
// Draw exported text with the loaded page fonts. SVG loaded as an image cannot use the page's font stylesheet.
function takeChartText(svg){
  return Array.from(svg.querySelectorAll('text'),node=>{
    const x=Number(node.getAttribute('x'));
    let y=Number(node.getAttribute('y'));
    const spans=Array.from(node.querySelectorAll('tspan'));
    const lines=spans.length?spans.map(span=>{
      y+=Number(span.getAttribute('dy'));
      return {text:span.textContent,x:Number(span.getAttribute('x')??x),y};
    }):[{text:Array.from(node.childNodes).filter(child=>child.nodeType===Node.TEXT_NODE).map(child=>child.textContent).join(''),x,y}];
    const font=(node.getAttribute('font-size')||svg.getAttribute('font-size'))+'px '+(node.getAttribute('font-family')||svg.getAttribute('font-family'));
    const fill=node.getAttribute('fill')||svg.getAttribute('fill');
    const stroke=node.getAttribute('stroke'),strokeWidth=Number(node.getAttribute('stroke-width'));
    const align={middle:'center',end:'right'}[node.getAttribute('text-anchor')]||'left';
    const baseline=node.hasAttribute('dominant-baseline')?'middle':'alphabetic';
    node.remove();
    return {lines,font,fill,align,baseline,stroke,strokeWidth};
  });
}
let exportChartLibrary;
function loadExportChartLibrary(){
  exportChartLibrary??=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='https://cdnjs.cloudflare.com/ajax/libs/echarts/5.4.3/echarts.min.js';
    script.onload=()=>resolve(window.echarts);
    script.onerror=()=>{
      script.remove();
      exportChartLibrary=null;
      reject(new Error('图表库加载失败'));
    };
    document.head.append(script);
  });
  return exportChartLibrary;
}

const isMobileObservedPoint=point=>point?.op==='='&&!point.estimated;
function mobileExportSeries(set,name,theme,style,showSymbol,bandLow=null){
  const {points,color}=set;
  const isExact=isMobileObservedPoint;
  const observed=SalesChartLayout.observedLine({
    name,data:points.map(point=>isExact(point)?point.value:null),color,panel:theme.pn,style,showSymbol
  });
  // Follow visible category labels for both line types, independent of marker diameter.
  observed.showAllSymbol=false;
  const hollowStroke=1;
  // Match the visible diameter after the solid point's background outline and the hollow point's colored outline.
  const hollowSize=observed.symbolSize-observed.itemStyle.borderWidth-hollowStroke;
  const hollowStyle={color:theme.pn,borderColor:color,borderWidth:hollowStroke};
  const dashedEdge=(left,right)=>Boolean(left&&right&&(!isExact(left)||!isExact(right)));
  const series=[observed];
  if(bandLow!=null){
    const spans=errorBandSpans(points,Boolean);
    if(spans.length){
      series.push({
        name,type:'custom',silent:true,z:1,data:[0],
        renderItem:(_,api)=>({
          type:'group',
          children:spans.map(([bandStart,bandEnd])=>{
            const upper=[],lower=[];
            for(let i=bandStart;i<=bandEnd;i++){
              const p=points[i],err=p.error||0;
              upper.push(api.coord([i,p.value+err]));
              lower.unshift(api.coord([i,Math.max(bandLow,p.value-err)]));
            }
            return {type:'polygon',shape:{points:upper.concat(lower)},style:{fill:color,opacity:0.14}};
          })
        })
      });
    }
  }
  // Keep dashed runs separate so unrelated or observed intervals aren't drawn twice.
  let start=-1;
  for(let i=1;i<=points.length;i++){
    if(dashedEdge(points[i-1],points[i])){
      if(start<0)start=i-1;
      continue;
    }
    if(start<0)continue;
    // Inherit the solid line's category-label sampling for every dashed run.
    series.push({
      ...observed,silent:true,symbolSize:hollowSize,itemStyle:hollowStyle,
      data:points.map((point,j)=>{
        if(j<start||j>=i)return null;
        return point.op==='≈'?point.value:{value:point.value,symbol:'none'};
      }),
      lineStyle:{...observed.lineStyle,type:'dashed'}
    });
    start=-1;
  }

  const markers=points.flatMap((point,i)=>{
    if(!point)return [];
    const value=[i,point.value];
    if(isExact(point)){
      // A lone observation has no solid line segment to keep it visible between ticks.
      if(isExact(points[i-1])||isExact(points[i+1]))return [];
      return {value,symbolSize:style.sym,itemStyle:observed.itemStyle};
    }
    if(point.op==='≈'){
      if(dashedEdge(points[i-1],point)||dashedEdge(point,points[i+1]))return [];
      return {value,symbolSize:hollowSize,itemStyle:hollowStyle};
    }
    return {
      value,symbolSize:9,itemStyle:{color:'transparent'},
      label:{show:true,position:'inside',formatter:point.op==='>='?'↑':'↓',color,fontFamily:bodyFont,fontSize:9}
    };
  });
  if(markers.length)series.push({name,type:'scatter',silent:true,symbol:'circle',data:markers});
  return series;
}

function chartColors(){
  return {paper:themeColor('--paper'),ink:themeColor('--ink'),grid:themeColor('--grid'),sub:themeColor('--sub')};
}

function prepareMobileChart({chart,log,footer:footerText,colors,metric,showBand,bandNote}){
  const size=SalesChartLayout.exportSize();
  const {W,H}=size;
  const theme={
    pn:colors.paper,fg:colors.ink,mu:colors.sub,ln:colors.grid,
    axisText:colors.ink,subtitle:colors.ink
  };
  const sel=chart.sets.map(set=>({
    ...set,points:set.points.map(p=>p&&(!log||p.value>0)?p:null)
  })).filter(set=>set.points.some(Boolean));
  const multiBrand=new Set(sel.map(set=>set.brand)).size>1;
  const label=set=>set.shortName?set.name:multiBrand||SalesChartLayout.needsBrand(set.model)?set.brand+' '+set.model:set.model;
  const layout=SalesChartLayout.create({
    font:()=>bodyFont,mono:numberFont,theme:()=>theme,colorOf:set=>set.color,label,
    flagPrefix:point=>point?.op==='='||!point?'':point.op==='>='?'≥':point.op
  });
  const footer=layout.exportFooter(W,footerText);
  const cats=chart.ticks.map(tick=>chart.rangeLabel(tick,'\n'));
  const o={
    exp:true,mobile:true,W,H,footerHeight:footer.height,lo:0,hi:cats.length-1,
    estFlags:sel.map(set=>set.points),preserveSeriesColors:true
  };
  const datas=sel.map(set=>set.points.map(point=>point?.value??null));
  layout.mobileRank(sel,datas,o);
  const style=layout.spec(o);
  const points=sel.flatMap(set=>set.points);
  const notes=[
    points.some(point=>point?.lowerBound)?'≈含累计下限估算':points.some(point=>point?.estimated)?'虚线/≈为估算':'',
    points.some(point=>point?.op==='≈'&&!point.estimated)?'≈含录入约数':'',
    bandNote,
    points.some(point=>point?.op==='>=')?'↑为下限':'',
    points.some(point=>point?.op==='<')?'↓为上限':''
  ];
  const values=showBand
    ? sel.flatMap(set=>set.points.filter(Boolean).flatMap(p=>{
        if(!(p.error>0))return [p.value];
        const lo=p.value-p.error,hi=p.value+p.error;
        return log?(lo>0?[lo,hi]:[p.value,hi]):[Math.max(0,lo),hi];
      }))
    : datas.flat().filter(Number.isFinite);
  let axis=null;
  if(log)o.logAxis=SalesChartLayout.logAxis(values);
  else axis=SalesChartLayout.integerAxis(Math.min(0,...values),Math.max(0,...values));
  const bandLow=showBand?(log?o.logAxis.low:axis.low):null;
  // Keep one base series per model at the front for label coordinate conversion.
  const layers=sel.map(set=>mobileExportSeries(set,label(set),theme,style,sel.length<=12,bandLow));
  const series=layers.map(layer=>layer[0]).concat(layers.flatMap(layer=>layer.slice(1)));
  const opt=layout.chartOption(cats,series,o,log,metric);
  if(!log){
    Object.assign(opt.yAxis,{min:axis.low,max:axis.high,interval:axis.step});
  }
  layout.setExportTitle(opt,cats,sel,o,log,metric,notes);
  return {size,theme,sel,layout,footer,cats,o,datas,style,bandLow,notes,opt};
}

function exportMobileChart(echarts,snapshot,timing){
  const {size,theme,sel,layout,footer,o,datas,opt}=prepareMobileChart(snapshot);
  return SalesChartLayout.renderPNG(echarts,size,footer.height,theme.pn,inst=>{
    inst.setOption(opt);
    layout.placeLabels(inst,{sel,datas,o,base:[...layout.mobileList(o),...footer.graphic]},o.lo,o.hi);
  },timing);
}

function captureChartExport(mobile){
  if(!incrementCopyReady)throw Error(incrementCopyMessage);
  if(activeEdit)throw Error('请先保存或取消当前编辑');
  const log=byId('log').checked;
  if(!current?.sets.some(s=>Number.isFinite(lastVisible(s,log))))throw Error('当前范围没有可导出的销量');
  const sets=current.sets.map(set=>{
    const collection=collections.get(set.key);
    const [brand,model]=metadata[set.key]??[collection.brand,collection.shortName];
    const points=set.points.map(point=>point?Object.freeze({...point}):point);
    return Object.freeze({key:set.key,name:nameOf(set.key),brand,model,shortName:collection?.shortName,color:set.color,points:Object.freeze(points)});
  });
  const chart=Object.freeze({
    sets:Object.freeze(sets),ticks:Object.freeze(current.ticks.slice()),rangeLabel:current.rangeLabel
  });
  const entries=presets();
  const listNames=[...activeLists].sort((a,b)=>a-b).map(i=>entries[i]?.name).filter(Boolean);
  for(const set of sets)if(set.shortName)listNames.push(set.name);
  const weekly=byId('metric').dataset.value==='weekly';
  const filename=SalesChartLayout.exportFilename({
    weekly,subject:listNames.join('+')||byId('brand').dataset.value||'全部',
    salesWeek:byId('axis').dataset.value!=='iso',mobile
  });
  return Object.freeze({
    chart,mobile,log,filename,colors:Object.freeze(chartColors()),
    labels:byId('labels').checked,showBand:errorBandActive(),
    bandNote:errorBandNote(sets.filter(s=>Number.isFinite(lastVisible(s,log))).flatMap(s=>
      mobile&&log?s.points.filter(p=>p?.value>0):s.points)),
    metric:weekly?'周环比增量（万台）':'累计销量（万台）',
    heading:byId('heading').textContent,footer:byId('footer').value.trim()
  });
}

const chartPngCache=window.PngRuntime?.cache(2);
const chartProgress=['desktopProgress','mobileProgress'].map(id=>
  window.PngRuntime?.progress(id,()=>chartWarm.schedule(true)));
function scheduleChartPreview(){
  for(const indicator of chartProgress)indicator?.reset();
  chartWarm?.schedule();
}
function chartBlob(snapshot,t){
  const {filename,chart,...visual}=snapshot;
  const key={...visual,sets:chart.sets,labelsByTick:chart.ticks.map(x=>chart.rangeLabel(x))};
  return chartPngCache.get(key,ready=>renderChartBlob(snapshot,t,ready),t,chartProgress[Number(snapshot.mobile)]);
}
const chartWarm=window.PngRuntime?.idle(async valid=>{
  if(!incrementCopyReady||activeEdit||!current?.sets.length)return;
  for(const mobile of [false,true]){
    if(!valid()||activeEdit)return;
    if(chartExportJob){chartExportJob.resumePreview=true;return}
    const t=PngRuntime.trace(mobile?'mobile.prepare':'desktop.prepare');
    try{
      const snap=t.measure('snapshot',()=>captureChartExport(mobile));
      await chartBlob(snap,t);
      t.finish();
    }catch{t.finish(false)}
  }
});
const chartFonts=window.PngRuntime?.idle(()=>{
  const fonts=PngRuntime.warmFonts();
  for(const indicator of chartProgress)indicator.warm(fonts);
  return fonts;
},80);
async function renderChartBlob(snapshot,t,ready){
  const {chart,mobile,log,footer,heading,bandNote,colors}=snapshot;
  const [library]=await Promise.all([
    mobile?t.measure('library',loadExportChartLibrary):null,
    t.measure('fonts',()=>ImageFonts.prepare()).then(ready)
  ]);
  if(mobile){
    const url=t.measure('draw',()=>ImageFonts.guard(()=>exportMobileChart(library,snapshot,t)));
    return t.measure('convert',async()=> (await fetch(url)).blob());
  }
  const width=1200,base=675,scale=2;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),font='14px '+bodyFont;
  const {svg,chartText,chartH,notes}=t.measure('draw',()=>ImageFonts.guard(()=>{
  ctx.font=font;
  const lines=text=>{
    const result=[];
    for(const paragraph of text.split('\n')){
      let line='';
      for(const c of paragraph){if(line&&ctx.measureText(line+c).width>width-44){result.push(line);line=''}line+=c}
      result.push(line);
    }
    return result;
  };
  const notes=footer?lines(footer):[];
  const ranked=chart.sets.filter(s=>Number.isFinite(lastVisible(s,log))).sort((a,b)=>lastVisible(b,log)-lastVisible(a,log));
  const height=base+notes.length*20;
  canvas.width=width*scale;canvas.height=height*scale;ctx.scale(scale,scale);
  ctx.fillStyle=colors.paper;ctx.fillRect(0,0,width,height);
  ctx.fillStyle=colors.ink;ctx.font='700 22px '+bodyFont;ctx.fillText('销量增量追踪',18,34);
  ctx.font=font;
  const sub=heading+' · 万台 · '+chart.rangeLabel(chart.ticks[0])+' 至 '+chart.rangeLabel(chart.ticks.at(-1))+(bandNote?' · '+bandNote:'');
  ctx.fillText(sub,18,61,width-36);
  const chartH=height-92-20*notes.length;
  const svg=document.createElementNS(svgNS,'svg');plot(svg,{...chart,sets:ranked},width,chartH,{snapshot});
  svg.setAttribute('width',width);svg.setAttribute('height',chartH);
  const chartText=takeChartText(svg);
  return {svg,chartText,chartH,notes};
  }));
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));
  try{
    const img=new Image();img.src=url;await t.measure('decode',()=>img.decode());
    t.measure('draw',()=>ImageFonts.guard(()=>{
    ctx.drawImage(img,0,67);
    for(const label of chartText){
      ctx.font=label.font;ctx.fillStyle=label.fill;ctx.textAlign=label.align;ctx.textBaseline=label.baseline;
      if(label.stroke){
        ctx.strokeStyle=label.stroke;ctx.lineWidth=label.strokeWidth;ctx.lineJoin='round';
      }
      for(const line of label.lines){
        if(label.stroke)ctx.strokeText(line.text,line.x,67+line.y);
        ctx.fillText(line.text,line.x,67+line.y);
      }
    }
    ctx.textBaseline='alphabetic';
    let y=chartH+86;
    ctx.textAlign='left';ctx.font=font;ctx.fillStyle=colors.sub;for(const line of notes){ctx.fillText(line,18,y);y+=20}
    }));
    const blob=await t.measure('encode',()=>new Promise((resolve,reject)=>{
      canvas.toBlob(b=>b?resolve(b):reject(Error('图像生成失败')),'image/png');
    }));
    return blob;
  }finally{URL.revokeObjectURL(url);canvas.width=0;canvas.height=0}
}
async function copyImageBlob(blobPromise){
  if(typeof ClipboardItem!=='function'||!navigator.clipboard||typeof navigator.clipboard.write!=='function'){
    Promise.resolve(blobPromise).catch(()=>{});
    throw Error('当前浏览器或环境不支持复制图片到剪贴板');
  }
  let renderError=null;
  const safePromise=Promise.resolve(blobPromise).catch(err=>{renderError=err;throw err});
  safePromise.catch(()=>{});
  try{
    await navigator.clipboard.write([new ClipboardItem({'image/png':safePromise})]);
  }catch(err){
    if(renderError)throw renderError;
    if(err?.name==='NotAllowedError')throw Error('剪贴板写入权限被拒绝，请确认在 HTTPS 环境下并允许剪贴板访问');
    const blob=await safePromise;
    try{
      await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);
    }catch(fallbackErr){
      if(fallbackErr?.name==='NotAllowedError')throw Error('剪贴板写入权限被拒绝，请确认在 HTTPS 环境下并允许剪贴板访问');
      throw fallbackErr;
    }
  }
}
function downloadChart({blob,filename}){
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  try{link.download=filename;link.href=url;document.body.append(link);link.click()}
  finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),4000)}
}

const chartExportButtons=[
  ['desktopPNG',false,false],['mobilePNG',true,false],
  ['desktopCopy',false,true],['mobileCopy',true,true]
];
function disableChartExports(disabled){
  for(const [id] of chartExportButtons)byId(id).disabled=disabled;
  for(const id of ['mobileWebP','mobileLivePhoto','mobileMotionPhoto','mobileMP4','mobileGIF'])byId(id).disabled=disabled;
  if(typeof updateMobileShortcutControls==='function')updateMobileShortcutControls(disabled);
}
let chartExportJob=null,exportTaskId=0,exportStatusTimer=0;
async function runChartExport(mobile,copy){
  if(chartExportJob)return;
  const t=PngRuntime.trace((mobile?'mobile':'desktop')+(copy?'.copy':'.download'));
  let snapshot;
  try{snapshot=t.measure('snapshot',()=>captureChartExport(mobile))}catch(error){t.finish(false);throw error}
  const job={id:++exportTaskId,phase:'preparing'};
  chartExportJob=job;
  const status=byId('exportStatus');
  clearTimeout(exportStatusTimer);
  status.textContent=copy?'正在复制…':'正在生成 PNG…';
  disableChartExports(true);
  let rendering;
  try{
    rendering=chartBlob(snapshot,t);
    if(copy)await PngRuntime.copy(rendering,copyImageBlob,t);
    else{
      const blob=await rendering;
      t.measure('download',()=>downloadChart({blob,filename:snapshot.filename}));
    }
    t.finish();
    if(job.id===exportTaskId){
      status.textContent=copy?(mobile?'已复制手机版 PNG 到剪贴板':'已复制桌面版 PNG 到剪贴板'):'已导出 PNG';
      exportStatusTimer=setTimeout(()=>{if(job.id===exportTaskId)status.textContent=''},3000);
    }
  }catch(error){
    await rendering?.catch(()=>{});
    t.finish(false);
    if(job.id===exportTaskId)status.textContent='';
    throw error;
  }finally{
    chartExportJob=null;
    if(job.resumePreview)chartWarm?.schedule();
    disableChartExports(false);
  }
}
for(const id of ['window','from','to','log','labels','errorBand','errorRate'])byId(id).onchange=()=>{
  if(id==='labels')labelPreferenceChanged=true;
  if(id==='to'&&byId('to').selectedIndex<byId('from').selectedIndex)byId('from').selectedIndex=byId('to').selectedIndex;
  draw();
};
for(const [id,mobile,copy] of chartExportButtons){
  byId(id).onclick=()=>runChartExport(mobile,copy).catch(error=>alert((copy?'图片复制失败：':'图片导出失败：')+error.message));
}
let incrementCopyReady=false,incrementCopyMessage='文案配置加载中，请稍后导出。';
const incrementFooter=byId('footer'),incrementFooterKey='increments.footer';
byId('defaultFooter').onclick=()=>{
 if(!incrementCopyReady)return;
 incrementFooter.value=incrementFooter.defaultValue;
 scheduleChartPreview();
 try{localStorage.removeItem(incrementFooterKey)}catch{}
};
incrementFooter.oninput=()=>{
 scheduleChartPreview();
 if(!incrementCopyReady)return;
 try{
  if(incrementFooter.value===incrementFooter.defaultValue)localStorage.removeItem(incrementFooterKey);
  else localStorage.setItem(incrementFooterKey,incrementFooter.value);
 }catch{}
};
StudioCopy.ready.then(config=>{
 incrementFooter.defaultValue=config.salesIncrement.footer;
 incrementFooter.value=config.salesIncrement.footer;
 try{incrementFooter.value=localStorage.getItem(incrementFooterKey)??incrementFooter.value}catch{}
 incrementCopyReady=true;
 chartFonts?.schedule();scheduleChartPreview();
 incrementFooter.disabled=false;
 byId('defaultFooter').disabled=false;
},error=>{
 incrementCopyMessage='文案配置加载失败，请刷新页面后重试。';
 const status=byId('footerConfigStatus');
 status.textContent=incrementCopyMessage;status.hidden=false;
 console.error('文案配置加载失败',error);
});

function exportListFile(entries,kind){
  if(!entries.length)return alert('没有可导出的'+kind);
  const url=URL.createObjectURL(new Blob([JSON.stringify(entries,null,2)],{type:'application/json'}));
  const link=document.createElement('a');
  link.href=url;
  link.download='销量增量追踪-'+kind+'.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
byId('exportLists').onclick=()=>exportListFile(savedLists,'机型列表');
byId('exportCollections').onclick=()=>exportListFile(savedCollections,'销量合集');
byId('importLists').onchange=async event=>{
  const file=event.target.files[0];if(!file)return;
  try{
    const data=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
    const incoming=normalizeLists(Array.isArray(data)?data:[data]);
    if(!incoming.length)return alert('文件中没有列表或合集');
    const lists=savedLists.slice(),groups=savedCollections.slice();
    let skipped=0;
    for(const entry of incoming){
      const target=entry.members?groups:lists;
      const prior=target.find(l=>l.name===entry.name||(entry.id&&l.id===entry.id));
      if(prior){
        if(JSON.stringify(prior)!==JSON.stringify(entry))throw Error('名称或 ID 冲突：'+entry.name);
        skipped++;
      }else target.push(entry);
    }
    const added=lists.length-savedLists.length,addedGroups=groups.length-savedCollections.length;
    if((added||addedGroups)&&!saveLists(lists,groups))return;
    byId('listFeedback').textContent='已导入 '+added+' 个列表、'+addedGroups+' 个合集，跳过重复 '+skipped+' 个。';
  }catch(error){alert('无法导入列表或合集：'+error.message)}finally{event.target.value=''}
};
