'use strict';
// === 5b. Mobile chart animation & format export ===
const mobileVideoFPS=30,mobileVideoSeconds=2;
const videoMix=(a,b,t)=>a+(b-a)*t;
const videoClamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
function videoSmooth(t){t=videoClamp(t);return t*t*(3-2*t)}
function videoSmoother(t){t=videoClamp(t);return t*t*t*(t*(t*6-15)+10)}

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
  if(!salesWeeks.length)throw Error('当前机型和周期没有完整销售周数据，无法制作横轴过渡动画');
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
  const prefix=brands.length===1&&brands[0]?brands[0]+' · ':'';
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

// Remove the unchanged pixels from each endpoint's title/axis layer. This lets
// the two sets of text cross-fade and slide without moving the common layout.
function mobileVideoTextLayer(canvas,basePixels){
  const ctx=canvas.getContext('2d');
  const image=ctx.getImageData(0,0,canvas.width,canvas.height);
  const pixels=new Uint32Array(image.data.buffer,image.data.byteOffset,image.data.length/4);
  for(let i=0;i<pixels.length;i++)if(pixels[i]===basePixels[i])pixels[i]=0;
  ctx.putImageData(image,0,0);
}

function prepareMobileVideo(echarts,snapshot,format='mp4'){
  const prepared=prepareMobileChart(snapshot);
  const {size,theme,sel,layout,footer,cats,o,datas,style,bandLow,opt}=prepared;
  const lifeCats=snapshot.life.ticks.map(snapshot.life.rangeLabel);
  const lifeSets=snapshot.life.sets;
  const lifeDatas=lifeSets.map(set=>set.points.map(point=>point?.value??null));
  const header=mobileVideoHeader(prepared,lifeCats,snapshot.metric,snapshot.log);
  const {W,H,dpr}=size,height=(H+footer.height)*dpr;
  const width=W*dpr,videoHeight=format==='mp4'||format==='live'||format==='shortcut'?height+height%2:height;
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
    const maxTravel=Math.max(1,...models.map(model=>model.travel));
    for(const model of models){
      // Give larger displacements the full transition and let shorter ones settle slightly earlier.
      const stagger=1-model.travel/maxTravel;
      model.motionStart=.065*stagger;model.motionEnd=1-.055*stagger;
    }
    const base=common.canvas.getContext('2d').getImageData(0,0,width,height).data;
    const basePixels=new Uint32Array(base.buffer,base.byteOffset,base.length/4);
    mobileVideoTextLayer(start.canvas,basePixels);mobileVideoTextLayer(end.canvas,basePixels);
    const canvas=mobileVideoCanvas(width,videoHeight);
    canvases.push(canvas);
    if(format==='webp'||format==='gif')canvas.getContext('2d',{willReadFrequently:true});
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
  const travel=points.reduce((max,point)=>point?Math.max(max,Math.abs(point.x1-point.x0)):max,0);
  return {color:set.color,points,runs,bands,travel,label0:start.labels.get(i),label1:end.labels.get(i),tail:points.findLast(Boolean)};
}

function drawMobileVideoFrame(scene,progress){
  const {canvas,common,start,end,models,rect,style,theme,dpr}=scene;
  const ctx=canvas.getContext('2d');
  const motions=models.map(model=>{
    const p=videoSmoother((progress-model.motionStart)/(model.motionEnd-model.motionStart));
    return {model,p,x:point=>videoMix(point.x0,point.x1,p),appearing:videoSmooth((p-.12)/.72)};
  });
  ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
  ctx.fillStyle=theme.pn;ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(common,0,0);
  const oldFade=1-videoSmooth((progress-.16)/.43),newFade=videoSmooth((progress-.39)/.43);
  ctx.globalAlpha=oldFade;ctx.drawImage(start,0,-2*dpr*(1-oldFade));
  ctx.globalAlpha=newFade;ctx.drawImage(end,0,8*dpr/3*(1-newFade));ctx.globalAlpha=1;
  ctx.scale(dpr,dpr);
  ctx.save();
  ctx.beginPath();ctx.rect(rect.left-style.sym,rect.top-style.sym,rect.right-rect.left+2*style.sym,rect.bottom-rect.top+2*style.sym);ctx.clip();
  for(const {model,x,appearing} of motions){
    ctx.fillStyle=model.color;
    for(const band of model.bands){
      ctx.globalAlpha=.14*(band.entering?appearing:1);
      ctx.beginPath();ctx.moveTo(x(band.a),band.upperA);ctx.lineTo(x(band.b),band.upperB);
      ctx.lineTo(x(band.b),band.lowerB);ctx.lineTo(x(band.a),band.lowerA);ctx.closePath();ctx.fill();
    }
    ctx.globalAlpha=1;
  }
  for(const {model,x,appearing} of motions){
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
  for(const {model,p,x,appearing} of motions){
    for(const point of model.points){
      if(!point)continue;
      const alpha=point.inLife?videoMix(Number(point.marker0),Number(point.marker1),videoSmooth(p)):Number(point.marker1)*appearing;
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
  for(const {model,p,x,appearing} of motions){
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

function mobileAnimationLibrary(url,name,valid){
  let loading,attempt=0;
  return ()=>{
    if(loading)return loading;
    const retry=attempt++;
    let timeout;
    const deadline=new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('请求超时')),30000)});
    loading=Promise.race([import(retry?url+'?retry='+retry:url),deadline]).then(library=>{
      if(!valid(library))throw Error('编码库缺少所需接口');
      return library;
    }).catch(error=>{
      loading=null;
      throw Error(name+' 编码库加载失败，请检查网络后重试',{cause:error});
    }).finally(()=>clearTimeout(timeout));
    return loading;
  };
}
const loadMobileVideoLibrary=mobileAnimationLibrary('https://cdn.jsdelivr.net/npm/mediabunny@1.66.8/dist/bundles/mediabunny.mjs',
  'H.264',library=>library.CanvasSource&&library.canEncodeVideo&&library.MovOutputFormat);
const loadMobileGIFLibrary=mobileAnimationLibrary('https://cdn.jsdelivr.net/npm/gifenc@1.0.3/dist/gifenc.esm.js',
  'GIF',library=>library.GIFEncoder&&library.quantize&&library.applyPalette);

async function encodeMobileVideo(library,scene,signal,onProgress,container='mp4'){
  const {canvas}=scene,frames=mobileVideoFPS*mobileVideoSeconds;
  const quality=new library.Quality({bitrate:Math.round(canvas.width*canvas.height*mobileVideoFPS*.16)});
  const supported=await waitMobileVideo(library.canEncodeVideo('avc',{width:canvas.width,height:canvas.height,frameRate:mobileVideoFPS,quality}),signal);
  signal.throwIfAborted();
  if(!supported)throw Error(`此浏览器不支持 ${canvas.width} × ${canvas.height} 的 H.264 编码，请尝试最新版 Chrome、Edge 或 Safari`);
  const mov=container==='mov';
  const output=new library.Output({format:mov?new library.MovOutputFormat({fastStart:false}):new library.Mp4OutputFormat(),target:new library.BufferTarget()});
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
    if(!output.target.buffer?.byteLength)throw Error(container.toUpperCase()+' 编码未生成有效文件');
    return new Blob([output.target.buffer],{type:mov?'video/quicktime':'video/mp4'});
  }finally{
    signal.removeEventListener('abort',cancel);
    if(!complete)await cancel();
  }
}

// WebP's RIFF animation format uses 24-bit little-endian frame geometry and time.
function webPFourCC(bytes,offset,name){
  for(let i=0;i<4;i++)bytes[offset+i]=name.charCodeAt(i);
}
function webPWrite24(bytes,offset,value){
  bytes[offset]=value&255;bytes[offset+1]=(value>>>8)&255;bytes[offset+2]=(value>>>16)&255;
}
function webPChunk(name,parts){
  const length=parts.reduce((total,part)=>total+part.byteLength,0);
  const header=new Uint8Array(8);
  webPFourCC(header,0,name);new DataView(header.buffer).setUint32(4,length,true);
  return length%2?[header,...parts,new Uint8Array(1)]:[header,...parts];
}

// Canvas creates single-frame WebP files. Keep only their image chunks, which
// become the payload of each animation frame; reject a browser's PNG fallback.
function readWebPFrame(buffer,width,height){
  const bytes=new Uint8Array(buffer),view=new DataView(buffer);
  const tag=offset=>String.fromCharCode(...bytes.subarray(offset,offset+4));
  if(bytes.length<12||tag(0)!=='RIFF'||tag(8)!=='WEBP'||view.getUint32(4,true)+8!==bytes.length)throw Error('浏览器返回了无效的 WebP 帧');
  const parts=[];
  let alpha=false,imageCount=0;
  for(let offset=12;offset+8<=bytes.length;){
    const name=tag(offset),length=view.getUint32(offset+4,true),data=offset+8,end=data+length+length%2;
    if(end>bytes.length)throw Error('WebP 帧数据不完整');
    if(name==='ALPH'){
      alpha=true;parts.push(bytes.subarray(offset,end));
    }else if(name==='VP8 '||name==='VP8L'){
      if(++imageCount!==1)throw Error('WebP 帧包含多个图像数据块');
      let w,h;
      if(name==='VP8L'){
        if(length<5||bytes[data]!==0x2f)throw Error('WebP 无损帧头无效');
        const dimensions=view.getUint32(data+1,true);
        w=(dimensions&0x3fff)+1;h=((dimensions>>>14)&0x3fff)+1;alpha||=Boolean((dimensions>>>28)&1);
      }else{
        if(length<10||bytes[data+3]!==0x9d||bytes[data+4]!==0x01||bytes[data+5]!==0x2a)throw Error('WebP 有损帧头无效');
        w=view.getUint16(data+6,true)&0x3fff;h=view.getUint16(data+8,true)&0x3fff;
      }
      if(w!==width||h!==height)throw Error('WebP 帧分辨率与画布不一致');
      parts.push(bytes.subarray(offset,end));
    }
    offset=end;
  }
  if(imageCount!==1)throw Error('WebP 帧缺少图像数据');
  return {parts,alpha};
}

// Encode only the changed rectangle between frames. Align offsets to WebP's
// two-pixel granularity and pad edges for the lossy encoder's neighboring pixels.
function mobileWebPBounds(previous,current,width,height){
  let left=width,top=height,right=-1,bottom=-1;
  for(let y=0;y<height;y++){
    const row=y*width;
    for(let x=0;x<width;x++){
      if(previous[row+x]===current[row+x])continue;
      left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
    }
  }
  if(right<0)return null;
  const x=Math.max(0,(left-8)&~1),y=Math.max(0,(top-8)&~1);
  return {x,y,width:Math.min(width,right+9)-x,height:Math.min(height,bottom+9)-y};
}

function muxMobileWebP(width,height,frames){
  const extended=new Uint8Array(10);
  extended[0]=0x02|(frames.some(frame=>frame.alpha)?0x10:0);
  webPWrite24(extended,4,width-1);webPWrite24(extended,7,height-1);
  // Opaque background, little-endian loop count 1: play once and hold the final frame.
  const animation=Uint8Array.of(0,0,0,255,1,0);
  const parts=[...webPChunk('VP8X',[extended]),...webPChunk('ANIM',[animation])];
  for(const frame of frames){
    const header=new Uint8Array(16);
    webPWrite24(header,0,frame.x/2);webPWrite24(header,3,frame.y/2);
    webPWrite24(header,6,frame.width-1);webPWrite24(header,9,frame.height-1);
    webPWrite24(header,12,frame.duration);header[15]=0x02; // replace, keep the current canvas after display
    parts.push(...webPChunk('ANMF',[header,...frame.parts]));
  }
  const length=4+parts.reduce((total,part)=>total+part.byteLength,0);
  if(length>0xffffffff)throw Error('WebP 文件超过格式上限');
  const riff=new Uint8Array(12);
  webPFourCC(riff,0,'RIFF');new DataView(riff.buffer).setUint32(4,length,true);webPFourCC(riff,8,'WEBP');
  return new Blob([riff,...parts],{type:'image/webp'});
}

async function encodeMobileWebP(scene,signal,onProgress){
  const {canvas}=scene,{width,height}=canvas,frames=mobileVideoFPS*mobileVideoSeconds;
  if(width>16383||height>16383)throw Error('原图尺寸超过 WebP 编码上限，请缩短导出附注后重试');
  const patch=mobileVideoCanvas(1,1),ctx=canvas.getContext('2d'),encoded=[];
  let previous;
  try{
    for(let frame=0;frame<frames;frame++){
      signal.throwIfAborted();
      ImageFonts.guard(()=>drawMobileVideoFrame(scene,frame/(frames-1)));
      const data=ctx.getImageData(0,0,width,height).data;
      const current=new Uint32Array(data.buffer,data.byteOffset,data.length/4);
      const duration=Math.round((frame+1)*1000/mobileVideoFPS)-Math.round(frame*1000/mobileVideoFPS);
      const bounds=frame===0||frame===frames-1?{x:0,y:0,width,height}:mobileWebPBounds(previous,current,width,height);
      previous=current;
      if(!bounds){
        // Identical pixels need only a longer display time, not another encoded frame.
        encoded.at(-1).duration+=duration;
      }else{
        let source=canvas;
        if(bounds.x!==0||bounds.y!==0||bounds.width!==width||bounds.height!==height){
          patch.width=bounds.width;patch.height=bounds.height;
          patch.getContext('2d').drawImage(canvas,bounds.x,bounds.y,bounds.width,bounds.height,0,0,bounds.width,bounds.height);
          source=patch;
        }
        const blob=await waitMobileVideo(new Promise(resolve=>source.toBlob(resolve,'image/webp',.84)),signal);
        if(blob?.type!=='image/webp')throw Error('当前浏览器不支持 WebP 图片编码，请使用最新版 Chrome、Edge 或 Safari');
        const payload=readWebPFrame(await blob.arrayBuffer(),bounds.width,bounds.height);
        encoded.push({...bounds,duration,...payload});
      }
      if((frame+1)%3===0||frame===frames-1){
        onProgress(Math.round((frame+1)*100/frames));
        await new Promise(resolve=>setTimeout(resolve,0));
      }
    }
    signal.throwIfAborted();
    return muxMobileWebP(width,height,encoded);
  }finally{patch.width=0;patch.height=0}
}

async function encodeMobileGIF(library,scene,signal,onProgress){
  const {canvas}=scene,{width,height}=canvas,frames=mobileVideoFPS*mobileVideoSeconds;
  if(width>65535||height>65535)throw Error('原图尺寸超过 GIF 编码上限，请缩短导出附注');
  const ctx=canvas.getContext('2d');
  // Sample the two endpoints and middle of the transition for one global palette.
  // Reusing it for every frame prevents static chart colors from flickering.
  const step=5,samples=new Uint8Array(Math.ceil(width*height/step)*4*3);
  let used=0;
  for(const progress of [0,.5,1]){
    signal.throwIfAborted();
    ImageFonts.guard(()=>drawMobileVideoFrame(scene,progress));
    const pixels=ctx.getImageData(0,0,width,height).data;
    for(let i=0;i<pixels.length;i+=step*4){
      samples[used++]=pixels[i];samples[used++]=pixels[i+1];samples[used++]=pixels[i+2];samples[used++]=255;
    }
  }
  const palette=library.quantize(samples.subarray(0,used),256,{format:'rgb565'});
  const gif=library.GIFEncoder();
  for(let frame=0;frame<frames;frame++){
    signal.throwIfAborted();
    ImageFonts.guard(()=>drawMobileVideoFrame(scene,frame/(frames-1)));
    const pixels=ctx.getImageData(0,0,width,height).data;
    const index=library.applyPalette(pixels,palette,'rgb565');
    // GIF stores centiseconds. Distribute 30/40 ms delays without changing the total time.
    const delay=(Math.round((frame+1)*100/mobileVideoFPS)-Math.round(frame*100/mobileVideoFPS))*10;
    gif.writeFrame(index,width,height,{palette:frame===0?palette:undefined,delay,repeat:-1,dispose:1});
    if((frame+1)%3===0||frame===frames-1){
      onProgress(Math.round((frame+1)*100/frames));await new Promise(resolve=>setTimeout(resolve,0));
    }
  }
  signal.throwIfAborted();gif.finish();
  return new Blob([gif.bytesView()],{type:'image/gif'});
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

// A webpage can hand a generated video to the native share sheet. The user's
// Actions shortcut is responsible for importing the Live Photo with PhotoKit.
const iphoneShortcutDevice=/iPhone|iPad|iPod/.test(window.navigator?.userAgent??'')||
  (window.navigator?.platform==='MacIntel'&&window.navigator?.maxTouchPoints>1);
const iphoneShortcutSupported=iphoneShortcutDevice&&typeof window.navigator?.share==='function'&&
  typeof window.navigator?.canShare==='function'&&Boolean(window.File&&window.VideoEncoder&&window.VideoFrame);
let mobileShortcutPending=null,mobileShortcutSharing=false;

function mobileShortcutKey(snapshot){
  const {chart,life,log,colors,footer,metric,showBand,bandNote}=snapshot;
  return JSON.stringify({chart,life,log,colors,footer,metric,showBand,bandNote});
}
function updateMobileShortcutControls(disabled=false){
  if(!iphoneShortcutDevice)return;
  const area=byId('iphoneShortcutArea'),button=byId('iphoneShortcutImport'),download=byId('iphoneShortcutDownload');
  area.hidden=false;
  button.textContent=mobileShortcutPending?.canShare?'分享给快捷指令':'iPhone 快捷导入';
  button.disabled=disabled||mobileShortcutSharing||!iphoneShortcutSupported;
  download.hidden=!mobileShortcutPending;
  download.disabled=disabled||mobileShortcutSharing||!mobileShortcutPending;
  if(!iphoneShortcutSupported)byId('iphoneShortcutStatus').textContent='当前浏览器缺少视频编码或文件分享能力，请使用页面中可用的导出格式。';
}
function currentMobileShortcut(){
  if(!mobileShortcutPending)return null;
  try{
    if(mobileShortcutPending.key===mobileShortcutKey(captureMobileVideo()))return mobileShortcutPending;
  }catch{}
  mobileShortcutPending=null;
  updateMobileShortcutControls();
  byId('iphoneShortcutStatus').textContent='图表设置已变化，请重新生成导入视频。';
  return null;
}
function prepareMobileShortcutFile(blob,filename,key){
  const file=new window.File([blob],filename,{type:'video/mp4'});
  let canShare=false;
  try{canShare=window.navigator.canShare({files:[file]})}catch{}
  mobileShortcutPending={file,key,canShare};
  byId('iphoneShortcutStatus').textContent=canShare?'视频已生成，点击分享并选择「保存销量实况」。':'此浏览器无法分享该视频；可下载视频后在文件应用中分享给快捷指令。';
  return canShare;
}
async function shareMobileShortcut(pending=currentMobileShortcut()){
  if(chartExportJob||mobileShortcutSharing)return;
  if(!pending?.canShare)return;
  const status=byId('iphoneShortcutStatus');
  mobileShortcutSharing=true;disableChartExports(true);
  try{
    // A fresh tap is required when the encoding operation outlasts transient activation.
    await window.navigator.share({files:[pending.file]});
    status.textContent='已交给系统分享，请在照片应用确认快捷指令生成的 LIVE 照片。';
  }catch(error){
    status.textContent=error?.name==='AbortError'?'已取消分享，可再次分享。':'系统分享失败，可重试或下载待导入视频。';
  }finally{mobileShortcutSharing=false;disableChartExports(false)}
}

async function runMobileAnimationExport(format='mp4'){
  if(chartExportJob)return;
  const status=byId('exportStatus'),stop=byId('stopMobileAnimation');
  const shortcut=format==='shortcut',video=format==='mp4'||format==='live'||format==='motion'||shortcut;
  const name={mp4:'MP4',webp:'WebP',live:'Live Photo',motion:'Motion Photo',gif:'GIF',shortcut:'iPhone 快捷导入'}[format];
  clearTimeout(exportStatusTimer);
  let snapshot;
  try{
    if(shortcut&&!iphoneShortcutSupported)throw Error('当前浏览器不支持 iPhone 文件分享，请使用现有导出功能');
    if(video&&(!window.VideoEncoder||!window.VideoFrame))throw Error('当前浏览器不支持 WebCodecs 视频编码，请使用最新版 Chrome、Edge 或 Safari');
    snapshot=captureMobileVideo();
  }catch(error){status.textContent=name+' 导出失败：'+error.message;return}
  if(shortcut){mobileShortcutPending=null;byId('iphoneShortcutStatus').textContent='正在生成导入视频…'}
  const controller=new AbortController(),signal=controller.signal;
  const job={id:++exportTaskId,phase:'preparing',controller};
  chartExportJob=job;disableChartExports(true);stop.hidden=false;stop.disabled=false;
  status.textContent=`正在准备 ${name} · 完整销售周 → 自然周…`;
  const pagehide=()=>controller.abort();
  window.addEventListener('pagehide',pagehide,{once:true});
  let scene,shareReady=false;
  try{
    const encoder=video?loadMobileVideoLibrary():format==='gif'?loadMobileGIFLibrary():null;
    const [echarts,library]=await waitMobileVideo(Promise.all([loadExportChartLibrary(),encoder,ImageFonts.prepare()]),signal);
    signal.throwIfAborted();
    scene=ImageFonts.guard(()=>prepareMobileVideo(echarts,snapshot,(shortcut||format==='motion')?'mp4':format));
    const {width,height}=scene.canvas;
    job.phase='encoding';
    status.textContent=`正在编码 ${name} · ${width} × ${height} · 0%`;
    const progress=percent=>{
      if(!signal.aborted)status.textContent=percent===100?`正在封装 ${name}…`:`正在编码 ${name} · ${width} × ${height} · ${percent}%`;
    };
    const basename=snapshot.filename.replace(/\.mp4$/,'');
    let blob,filename=basename+'.'+format;
    if(format==='live'){
      const packageName=basename+'-LivePhoto';
      blob=await encodeMobileLivePhoto(library,scene,signal,progress,packageName);
      filename=packageName+'.pvt.zip';
    }else if(format==='motion'){
      blob=await encodeMobileMotionPhoto(library,scene,signal,progress);
      filename=basename+'-MP.jpg';
    }else if(format==='mp4'||shortcut)blob=await encodeMobileVideo(library,scene,signal,progress);
    else if(format==='gif')blob=await encodeMobileGIF(library,scene,signal,progress);
    else blob=await encodeMobileWebP(scene,signal,progress);
    signal.throwIfAborted();
    const sizeDetail=`${width} × ${height} · ${mobileVideoSeconds} 秒${height!==scene.height?'（底部补 1 px）':''}`;
    if(shortcut){
      shareReady=prepareMobileShortcutFile(blob,basename+'.mp4',mobileShortcutKey(snapshot));
      status.textContent=`已准备导入视频 · ${sizeDetail}`;
    }else{
      downloadChart({blob,filename});
      const detail=format==='live'?' · 解压得到 .pvt 文件包':format==='motion'?' · JPG 需兼容应用播放':video?'':' · 单次播放';
      status.textContent=`已导出 ${name} · ${sizeDetail}${detail}`;
    }
  }catch(error){
    status.textContent=signal.aborted?'已停止动画导出，可再次操作':name+' 导出失败：'+error.message+'，可再次重试';
    if(shortcut)byId('iphoneShortcutStatus').textContent=status.textContent;
  }finally{
    for(const canvas of scene?.canvases??[]){canvas.width=0;canvas.height=0}
    window.removeEventListener('pagehide',pagehide);
    chartExportJob=null;stop.hidden=true;stop.disabled=false;disableChartExports(false);
    if(job.resumePreview)chartWarm?.schedule();
  }
  // On browsers where the original tap is still active, open the share sheet
  // immediately. Otherwise keep the visible, explicit share button ready.
  if(shareReady&&window.navigator.userActivation?.isActive)await shareMobileShortcut();
}

byId('mobileMP4').onclick=()=>runMobileAnimationExport('mp4');
byId('mobileWebP').onclick=()=>runMobileAnimationExport('webp');
byId('mobileLivePhoto').onclick=()=>runMobileAnimationExport('live');
byId('mobileMotionPhoto').onclick=()=>runMobileAnimationExport('motion');
byId('mobileGIF').onclick=()=>runMobileAnimationExport('gif');
byId('iphoneShortcutImport').onclick=()=>{
  const pending=currentMobileShortcut();
  if(pending?.canShare)return shareMobileShortcut(pending);
  return runMobileAnimationExport('shortcut');
};
byId('iphoneShortcutDownload').onclick=()=>{
  const pending=currentMobileShortcut();
  if(!pending)return;
  downloadChart({blob:pending.file,filename:pending.file.name});
  byId('iphoneShortcutStatus').textContent='已导出视频，可在文件应用中分享给「保存销量实况」。';
};
updateMobileShortcutControls();
byId('stopMobileAnimation').onclick=()=>{
  if(!chartExportJob?.controller)return;
  byId('stopMobileAnimation').disabled=true;byId('exportStatus').textContent='正在停止动画导出…';
  chartExportJob.controller.abort();
};
