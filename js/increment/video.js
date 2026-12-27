'use strict';
// === 5a. Mobile chart animation & MP4 export ===
const mobileVideoFPS=30,mobileVideoSeconds=2;
const videoMix=(a,b,t)=>a+(b-a)*t;
const videoClamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
function videoSmooth(t){t=videoClamp(t);return t*t*(3-2*t)}

function captureMobileVideo(){
  const snapshot=captureChartExport(true);
  const metric=byId('metric').dataset.value,lifeMode=byId('axis').dataset.value==='life';
  const visible=snapshot.chart.sets.filter(set=>set.points.some(p=>p&&(!snapshot.log||p.value>0)));
  const ticks=new Set(snapshot.chart.ticks);
  const axisKey=row=>lifeMode?row.life:row.period;
  const valid=point=>Number.isFinite(point?.value)&&(!snapshot.log||point.value>0);
  const rowsByKey=new Map(current.sets.map(set=>[set.key,set.rows]));
  // A fully displayed series also includes its calendar-only launch-week records.
  // For a manually restricted range, keep only observations from that visible window.
  const full=visible.every(set=>rowsByKey.get(set.key).every(row=>
    !valid(row[metric])||axisKey(row)==null||ticks.has(axisKey(row))));
  const selectedRows=visible.map(set=>rowsByKey.get(set.key).filter(row=>
    valid(row[metric])&&(full||ticks.has(axisKey(row)))));
  const naturalWeeks=new Set(selectedRows.flatMap(rows=>rows.map(row=>row.period)));
  const salesWeeks=selectedRows.flatMap(rows=>rows.map(row=>row.life)).filter(Number.isInteger);
  if(!salesWeeks.length)throw Error('当前机型和周期没有完整销售周数据，无法制作横轴过渡视频');
  const first=periods.findIndex(period=>naturalWeeks.has(period));
  const last=periods.findLastIndex(period=>naturalWeeks.has(period));
  const naturalTicks=lifeMode?periods.slice(first,last+1):snapshot.chart.ticks.slice();
  const lifeFirst=Math.min(...salesWeeks),lifeLast=Math.max(...salesWeeks);
  const lifeTicks=lifeMode?snapshot.chart.ticks.slice():Array.from({length:lifeLast-lifeFirst+1},(_,i)=>lifeFirst+i);
  const lifeIndex=new Map(lifeTicks.map((week,i)=>[week,i]));
  const lifeSets=[];
  const sets=visible.map((set,i)=>{
    const byPeriod=new Map(selectedRows[i].map(row=>[row.period,row]));
    const points=naturalTicks.map(period=>{
      const row=byPeriod.get(period);
      return row?Object.freeze({...row[metric]}):null;
    });
    const lifeIndices=naturalTicks.map(period=>lifeIndex.get(byPeriod.get(period)?.life)??-1);
    const lifePoints=lifeTicks.map(()=>null);
    lifeIndices.forEach((index,j)=>{if(index>=0)lifePoints[index]=points[j]});
    lifeSets.push(Object.freeze({...set,points:Object.freeze(lifePoints)}));
    return Object.freeze({...set,points:Object.freeze(points),lifeIndices:Object.freeze(lifeIndices)});
  });
  return Object.freeze({...snapshot,
    chart:Object.freeze({sets:Object.freeze(sets),ticks:Object.freeze(naturalTicks),rangeLabel:isoWeekLabel}),
    life:Object.freeze({sets:Object.freeze(lifeSets),ticks:Object.freeze(lifeTicks),rangeLabel:week=>'第'+week+'周'}),
    bandNote:errorBandNote(sets.flatMap(set=>set.points)),
    filename:snapshot.filename.replace(/-(销售周|自然周)-手机-(\d+)\.png$/,'-销售周至自然周-手机-$2.mp4')
  });
}

// Reserve a single range-text slot so the title, metric and qualifiers stay still.
function mobileVideoHeader(prepared,lifeCats,metric,log){
  const {size,theme,sel,layout,cats,notes}=prepared;
  const range=labels=>labels[0].split('\n')[0]+' – '+labels.at(-1).split('\n')[0];
  const ranges=[range(lifeCats),range(cats)],brands=[...new Set(sel.map(set=>set.brand))];
  const prefix=brands.length===1?brands[0]+' · ':'';
  const suffix=' · '+metric+(log?' · 对数纵轴':'');
  const width=text=>layout.textW(text,12,400);
  const maxRange=Math.ceil(Math.max(...ranges.map(width))),maxWidth=size.W-36;
  const text=(text,x,y)=>({type:'text',silent:true,z:10,x,y,
    style:{text,fill:theme.subtitle,font:`12px ${bodyFont}`,textVerticalAlign:'top',lineHeight:17}});
  let rangeX=16,y=44;
  const common=[];
  if(width(prefix)+maxRange+width(suffix)<=maxWidth){
    if(prefix)common.push(text(prefix,16,y));
    rangeX+=width(prefix);
    common.push(text(suffix,rangeX+maxRange,y));
    y+=17;
  }else{
    y+=17;
    const meta=[brands.length===1?brands[0]:'',metric,log?'对数纵轴':''];
    for(const line of layout.wrapExportSub(meta,maxWidth,12)){common.push(text(line,16,y));y+=17}
  }
  for(const line of layout.wrapExportSub(notes,maxWidth,12)){common.push(text(line,16,y));y+=17}
  return {common,ranges:ranges.map(label=>text(label,rangeX,44)),top:Math.max(78,y+12)};
}

function mobileVideoCanvas(width,height){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  return canvas;
}

function prepareMobileVideo(echarts,snapshot){
  const prepared=prepareMobileChart(snapshot);
  const {size,theme,sel,layout,footer,cats,o,datas,style,bandLow,opt}=prepared;
  const lifeCats=snapshot.life.ticks.map(snapshot.life.rangeLabel);
  const lifeSets=snapshot.life.sets;
  const lifeDatas=lifeSets.map(set=>set.points.map(point=>point?.value??null));
  const header=mobileVideoHeader(prepared,lifeCats,snapshot.metric,snapshot.log);
  const {W,H,dpr}=size,height=(H+footer.height)*dpr;
  const width=W*dpr,videoHeight=height+height%2;
  const div=document.createElement('div');
  div.style.cssText=`position:fixed;left:-10000px;top:0;width:${W}px;height:${H+footer.height}px`;
  document.body.appendChild(div);
  const canvases=[];
  let inst;
  try{
    inst=echarts.init(div,null,{renderer:'canvas',devicePixelRatio:dpr,width:W,height:H+footer.height});
    const chartOptions=(labels,values,showTicks=true,grid={...opt.grid,top:header.top})=>({
      ...opt,title:{...opt.title,subtext:''},grid,
      xAxis:{...opt.xAxis,data:labels,axisLabel:{...opt.xAxis.axisLabel,show:showTicks}},
      // Keep ECharts' category sampling and coordinate system without painting motion geometry.
      series:values.map(data=>({type:'line',data,silent:true,showSymbol:false,lineStyle:{opacity:0}}))
    });
    const rects=[[lifeCats,lifeDatas],[cats,datas]].map(([labels,values])=>{
      inst.setOption(chartOptions(labels,values),true);
      const {x,y,width,height}=inst.getModel().getComponent('grid').coordinateSystem.getRect();
      return {x,y,right:x+width,bottom:y+height};
    });
    const left=Math.max(...rects.map(r=>r.x)),top=Math.max(...rects.map(r=>r.y));
    const right=Math.min(...rects.map(r=>r.right)),bottom=Math.min(...rects.map(r=>r.bottom));
    if(right-left<30||bottom-top<30)throw Error('标题、图例或附注占用过多空间，请缩短文案后重试');
    const rect={left,top,right,bottom};
    const fixedGrid={left,top,width:right-left,height:bottom-top,containLabel:false};
    const staticGraphics=[...header.common,...layout.mobileList(o),...footer.graphic];
    const capture=(labels,values,sets,rangeGraphic)=>{
      inst.setOption(chartOptions(labels,values,Boolean(rangeGraphic),fixedGrid),true);
      const endpoint={sel:sets,datas:values,o:{...o,hi:labels.length-1,estFlags:sets.map(set=>set.points)},
        base:rangeGraphic?[...staticGraphics,rangeGraphic]:staticGraphics,renderLabels:false};
      layout.placeLabels(inst,endpoint,0,labels.length-1);
      const xs=labels.map((_,i)=>inst.convertToPixel({xAxisIndex:0},i));
      const ticks=new Set(inst.getModel().getComponent('xAxis').axis.getViewLabels().map(tick=>tick.tickValue));
      const rendered=inst.renderToCanvas({pixelRatio:dpr,backgroundColor:theme.pn});
      if(rendered.width!==width||rendered.height!==height)throw Error('图表画布尺寸异常');
      const canvas=mobileVideoCanvas(width,height);
      canvases.push(canvas);
      canvas.getContext('2d').drawImage(rendered,0,0);
      return {canvas,xs,ticks,labels:new Map(endpoint.labels.map(label=>[label.i,label]))};
    };
    const common=capture(cats,datas,sel,null);
    const start=capture(lifeCats,lifeDatas,lifeSets,header.ranges[0]);
    const end=capture(cats,datas,sel,header.ranges[1]);
    const y=value=>inst.convertToPixel({yAxisIndex:0},value);
    const models=sel.map((set,i)=>mobileVideoModel(set,lifeSets[i],i,start,end,rect,y,bandLow,sel.length<=12));
    const canvas=mobileVideoCanvas(width,videoHeight);
    canvases.push(canvas);
    return {canvas,canvases,common:common.canvas,start:start.canvas,end:end.canvas,models,rect,style,theme,dpr,height};
  }catch(error){
    for(const canvas of canvases){canvas.width=0;canvas.height=0}
    throw error;
  }finally{
    inst?.dispose();div.remove();
  }
}

function mobileVideoMarker(points,i,ticks,showSymbols){
  const point=points[i];
  if(!point)return false;
  if(point.op==='>='||point.op==='<')return true;
  const adjacent=isMobileObservedPoint(point)?isMobileObservedPoint(points[i-1])||isMobileObservedPoint(points[i+1]):points[i-1]||points[i+1];
  return !adjacent||(showSymbols&&ticks.has(i));
}

function mobileVideoModel(set,lifeSet,i,start,end,rect,y,bandLow,showSymbols){
  const anchor=set.lifeIndices.findIndex(index=>index>=0);
  const oldStep=start.xs.length>1?start.xs[1]-start.xs[0]:rect.right-rect.left;
  const points=set.points.map((point,j)=>{
    if(!point)return null;
    const lifeIndex=set.lifeIndices[j],inLife=lifeIndex>=0;
    const x1=end.xs[j];
    const x0=inLife?start.xs[lifeIndex]:anchor<0?x1:videoClamp(start.xs[set.lifeIndices[anchor]]+(j-anchor)*oldStep,rect.left,rect.right);
    return {point,x0,x1,y:y(point.value),inLife,
      marker0:inLife&&mobileVideoMarker(lifeSet.points,lifeIndex,start.ticks,showSymbols),
      marker1:mobileVideoMarker(set.points,j,end.ticks,showSymbols)};
  });
  const runs=[];
  for(let j=1;j<points.length;j++){
    const a=points[j-1],b=points[j];
    if(!a||!b)continue;
    const dashed=!isMobileObservedPoint(a.point)||!isMobileObservedPoint(b.point),entering=!a.inLife||!b.inLife;
    const run=runs.at(-1);
    if(run&&run.end===j-1&&run.dashed===dashed&&run.entering===entering)run.end=j;
    else runs.push({start:j-1,end:j,dashed,entering});
  }
  const bands=bandLow==null?[]:errorBandSpans(set.points,Boolean).flatMap(([first,last])=>{
    const spans=[];
    for(let j=first;j<last;j++){
      const a=points[j],b=points[j+1];
      const upper=p=>y(p.point.value+(p.point.error||0));
      const lower=p=>y(Math.max(bandLow,p.point.value-(p.point.error||0)));
      spans.push({a,b,upperA:upper(a),upperB:upper(b),lowerA:lower(a),lowerB:lower(b),entering:!a.inLife||!b.inLife});
    }
    return spans;
  });
  return {color:set.color,points,runs,bands,label0:start.labels.get(i),label1:end.labels.get(i),tail:points.findLast(Boolean)};
}

function drawMobileVideoFrame(scene,progress){
  const {canvas,common,start,end,models,rect,style,theme,dpr}=scene;
  const ctx=canvas.getContext('2d'),p=(1-Math.cos(Math.PI*progress))/2;
  const x=point=>videoMix(point.x0,point.x1,p),appearing=videoSmooth((p-.12)/.72);
  ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
  ctx.fillStyle=theme.pn;ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(common,0,0);
  const axisFade=p<.5?1-videoSmooth((p-.12)/.38):videoSmooth((p-.5)/.38);
  ctx.globalAlpha=axisFade;ctx.drawImage(p<.5?start:end,0,0);ctx.globalAlpha=1;
  ctx.scale(dpr,dpr);
  ctx.save();
  ctx.beginPath();ctx.rect(rect.left-style.sym,rect.top-style.sym,rect.right-rect.left+2*style.sym,rect.bottom-rect.top+2*style.sym);ctx.clip();
  for(const model of models){
    ctx.fillStyle=model.color;
    for(const band of model.bands){
      ctx.globalAlpha=.14*(band.entering?appearing:1);
      ctx.beginPath();ctx.moveTo(x(band.a),band.upperA);ctx.lineTo(x(band.b),band.upperB);
      ctx.lineTo(x(band.b),band.lowerB);ctx.lineTo(x(band.a),band.lowerA);ctx.closePath();ctx.fill();
    }
    ctx.globalAlpha=1;
  }
  for(const model of models){
    ctx.strokeStyle=model.color;ctx.lineWidth=style.lw;ctx.lineJoin='round';ctx.lineCap='butt';
    for(const run of model.runs){
      ctx.globalAlpha=run.entering?appearing:1;ctx.setLineDash(run.dashed?[5,3.3]:[]);
      const first=model.points[run.start];
      ctx.beginPath();ctx.moveTo(x(first),first.y);
      for(let j=run.start+1;j<=run.end;j++){const point=model.points[j];ctx.lineTo(x(point),point.y)}
      ctx.stroke();
    }
    ctx.setLineDash([]);ctx.globalAlpha=1;
  }
  for(const model of models){
    for(const point of model.points){
      if(!point)continue;
      const alpha=point.inLife?videoMix(Number(point.marker0),Number(point.marker1),p):Number(point.marker1)*appearing;
      if(alpha<=0)continue;
      ctx.globalAlpha=alpha;
      if(point.point.op==='>='||point.point.op==='<'){
        ctx.fillStyle=model.color;ctx.font=`9px ${bodyFont}`;ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillText(point.point.op==='>='?'↑':'↓',x(point),point.y);
      }else{
        const exact=isMobileObservedPoint(point.point);
        ctx.fillStyle=exact?model.color:theme.pn;ctx.strokeStyle=exact?theme.pn:model.color;
        ctx.lineWidth=exact?1.5:1;ctx.beginPath();ctx.arc(x(point),point.y,(exact?style.sym:style.sym-2.5)/2,0,2*Math.PI);
        ctx.fill();ctx.stroke();
      }
    }
    ctx.globalAlpha=1;
  }
  ctx.restore();
  for(const model of models){
    const from=model.label0,to=model.label1,label=to||from;
    if(!label)continue;
    const tail=model.tail;
    const labelX=x(tail)+videoMix((from||to).x-(from||to).px,(to||from).x-(to||from).px,p);
    const labelY=videoMix((from||to).y,(to||from).y,p);
    const alpha=from&&to?1:from?1-p:appearing;
    const lead=videoMix(Number(Boolean(from?.lead)),Number(Boolean(to?.lead)),p);
    if(lead>0){
      ctx.globalAlpha=.7*alpha*lead;ctx.strokeStyle=model.color;ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(x(tail),tail.y);ctx.lineTo(labelX<x(tail)?labelX+label.w:labelX,labelY);ctx.stroke();
    }
    ctx.globalAlpha=.88*alpha;ctx.fillStyle=theme.pn;
    ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(labelX,labelY-label.h/2,label.w,label.h,3);
    else ctx.rect(labelX,labelY-label.h/2,label.w,label.h);
    ctx.fill();
    ctx.globalAlpha=alpha;ctx.fillStyle=model.color;ctx.font=`700 ${style.end}px ${bodyFont}`;
    ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(label.text,labelX+4,labelY);
  }
  ctx.globalAlpha=1;ctx.setTransform(1,0,0,1,0,0);
}

let mobileVideoLibrary,mobileVideoLibraryAttempt=0;
function loadMobileVideoLibrary(){
  if(!mobileVideoLibrary){
    const url='https://cdn.jsdelivr.net/npm/mediabunny@1.66.8/dist/bundles/mediabunny.mjs';
    const attempt=mobileVideoLibraryAttempt++;
    let timeout;
    const deadline=new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('请求超时')),30000)});
    mobileVideoLibrary=Promise.race([import(attempt?url+'?retry='+attempt:url),deadline]).then(library=>{
      if(!library.CanvasSource||!library.canEncodeVideo)throw Error('编码库缺少所需接口');
      return library;
    }).catch(error=>{
      mobileVideoLibrary=null;
      throw Error('MP4 编码库加载失败，请检查网络后重试',{cause:error});
    }).finally(()=>clearTimeout(timeout));
  }
  return mobileVideoLibrary;
}

async function encodeMobileVideo(library,scene,signal,onProgress){
  const {canvas}=scene,frames=mobileVideoFPS*mobileVideoSeconds;
  const quality=new library.Quality({bitrate:Math.round(canvas.width*canvas.height*mobileVideoFPS*.16)});
  const supported=await waitMobileVideo(library.canEncodeVideo('avc',{width:canvas.width,height:canvas.height,frameRate:mobileVideoFPS,quality}),signal);
  signal.throwIfAborted();
  if(!supported)throw Error(`此浏览器不支持 ${canvas.width} × ${canvas.height} 的 H.264 编码，请尝试最新版 Chrome、Edge 或 Safari`);
  const output=new library.Output({format:new library.Mp4OutputFormat(),target:new library.BufferTarget()});
  const source=new library.CanvasSource(canvas,{codec:'avc',quality,latencyMode:'quality',contentHint:'detail'});
  output.addVideoTrack(source,{frameRate:mobileVideoFPS});
  let complete=false,cancellation;
  const cancel=()=>cancellation??=output.cancel().catch(()=>{});
  signal.addEventListener('abort',cancel,{once:true});
  try{
    await output.start();
    for(let frame=0;frame<frames;frame++){
      signal.throwIfAborted();
      ImageFonts.guard(()=>drawMobileVideoFrame(scene,frame/(frames-1)));
      await source.add(frame/mobileVideoFPS,1/mobileVideoFPS);
      if((frame+1)%3===0||frame===frames-1){
        onProgress(Math.round((frame+1)*100/frames));
        // Yield to the browser so progress and the stop action remain responsive.
        await new Promise(resolve=>setTimeout(resolve,0));
      }
    }
    signal.throwIfAborted();
    await output.finalize();
    signal.throwIfAborted();complete=true;
    if(!output.target.buffer?.byteLength)throw Error('MP4 编码未生成有效文件');
    return new Blob([output.target.buffer],{type:'video/mp4'});
  }finally{
    signal.removeEventListener('abort',cancel);
    if(!complete)await cancel();
  }
}

// Stop initialization promptly even when a shared font/CDN request is still in flight.
function waitMobileVideo(promise,signal){
  return new Promise((resolve,reject)=>{
    const abort=()=>{signal.removeEventListener('abort',abort);reject(signal.reason)};
    signal.addEventListener('abort',abort,{once:true});
    if(signal.aborted)abort();
    Promise.resolve(promise).then(resolve,reject).finally(()=>signal.removeEventListener('abort',abort));
  });
}

async function runMobileVideoExport(){
  if(chartExportJob)return;
  const status=byId('exportStatus'),stop=byId('stopMobileMP4');
  clearTimeout(exportStatusTimer);
  let snapshot;
  try{
    if(!window.VideoEncoder||!window.VideoFrame)throw Error('当前浏览器不支持 WebCodecs 视频编码，请使用最新版 Chrome、Edge 或 Safari');
    snapshot=captureMobileVideo();
  }catch(error){status.textContent='视频导出失败：'+error.message;return}
  const controller=new AbortController(),signal=controller.signal;
  const job={id:++exportTaskId,phase:'preparing',controller};
  chartExportJob=job;disableChartExports(true);stop.hidden=false;stop.disabled=false;
  status.textContent='正在准备 MP4 · 完整销售周 → 自然周…';
  const pagehide=()=>controller.abort();
  window.addEventListener('pagehide',pagehide,{once:true});
  let scene;
  try{
    const [echarts,library]=await waitMobileVideo(Promise.all([loadExportChartLibrary(),loadMobileVideoLibrary(),ImageFonts.prepare()]),signal);
    signal.throwIfAborted();
    scene=ImageFonts.guard(()=>prepareMobileVideo(echarts,snapshot));
    const {width,height}=scene.canvas;
    job.phase='encoding';
    status.textContent=`正在编码 MP4 · ${width} × ${height} · 0%`;
    const blob=await encodeMobileVideo(library,scene,signal,percent=>{
      if(!signal.aborted)status.textContent=percent===100?'正在封装 MP4…':`正在编码 MP4 · ${width} × ${height} · ${percent}%`;
    });
    signal.throwIfAborted();
    downloadChart({blob,filename:snapshot.filename});
    status.textContent=`已导出 MP4 · ${width} × ${height} · ${mobileVideoSeconds} 秒${height!==scene.height?'（底部补 1 px）':''}`;
  }catch(error){
    status.textContent=signal.aborted?'已停止视频导出，可再次操作':'视频导出失败：'+error.message+'，可再次重试';
  }finally{
    for(const canvas of scene?.canvases??[]){canvas.width=0;canvas.height=0}
    window.removeEventListener('pagehide',pagehide);
    chartExportJob=null;stop.hidden=true;stop.disabled=false;disableChartExports(false);
    if(job.resumePreview)chartWarm?.schedule();
  }
}

byId('mobileMP4').onclick=runMobileVideoExport;
byId('stopMobileMP4').onclick=()=>{
  if(!chartExportJob?.controller)return;
  byId('stopMobileMP4').disabled=true;byId('exportStatus').textContent='正在停止视频导出…';
  chartExportJob.controller.abort();
};
