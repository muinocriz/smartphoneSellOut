'use strict';
// === 4. SVG Chart Layout & Interaction ===
function svgNode(parent,tag,attrs={},content){
  const node=document.createElementNS(svgNS,tag);
  for(const [attr,value] of Object.entries(attrs))node.setAttribute(attr,value);
  if(content!=null)node.textContent=content;
  parent.append(node);return node;
}
let current;
let labelPreferenceChanged=false;
function salesWeekLabel(week){
  return week===0?'开售当周':'第'+week+'周';
}
function draw({resetRange=false}={}){
  if(!periods.length)return;
  byId('editStatus').textContent=hasDraft()?'含临时数据。导出更新涵盖所有机型的新增和修改，不含删除。':'';
  const life=byId('axis').dataset.value!=='iso';
  const dark=document.documentElement.dataset.theme==='dark';
  const grouped=groupRecordsByKey();
  const sets=[...selected].map(key=>({key,color:styles.get(key)[dark?'cd':'cl'],rows:seriesRows(key,grouped)}));
  if(!selected.has(focused))focused=null;
  const lifeWeeks=sets.flatMap(s=>s.rows.filter(r=>r.life!=null&&(r.cumulative||r.weekly)).map(r=>r.life));
  let axis=periods;
  if(life){
    const start=Math.min(...lifeWeeks),end=Math.max(...lifeWeeks);
    axis=lifeWeeks.length?Array.from({length:end-start+1},(_,i)=>start+i):[];
  }
  const rangeLabel=(v,separator=' ')=>life?salesWeekLabel(v):isoWeekLabel(v,separator);
  for(const id of ['from','to']){
    const input=byId(id),old=input.value,atEnd=id==='to'&&input.selectedIndex===input.length-1;
    input.replaceChildren(...axis.map(v=>new Option(rangeLabel(v),v)));
    if(!atEnd&&axis.some(t=>String(t)===old))input.value=old;
    else input.selectedIndex=id==='to'?axis.length-1:0;
  }
  const metric=byId('metric').dataset.value,log=byId('log').checked;
  const notices=[];
  for(const set of sets){
    const conflicts=set.rows.filter(row=>row.calibrationConflict).map(row=>row.period);
    if(conflicts.length)notices.push(nameOf(set.key)+' 累计与周增量冲突，保留原始观测：'+conflicts.join('、'));
    if(!collections.has(set.key))continue;
    const negatives=set.rows.filter(row=>row[metric+'Negative']).map(row=>row.period);
    if(negatives.length)notices.push(nameOf(set.key)+' 负值已留空：'+negatives.join('、'));
    if(log&&set.rows.some(row=>row[metric]?.value===0))notices.push(nameOf(set.key)+' 对数轴不显示零值');
  }
  byId('collectionNotice').textContent=notices.join('。');
  for(const set of sets){
    set.lookup=new Map(set.rows.map(r=>[life?r.life:r.period,r[metric]]));
  }
  const hasVisiblePoint=week=>sets.some(set=>{
    const point=set.lookup.get(week);
    return point!=null&&(!log||point.value>0);
  });
  const dataStart=axis.findIndex(hasVisiblePoint);
  const dataEnd=axis.findLastIndex(hasVisiblePoint);
  const useDataRange=resetRange&&dataStart>=0;
  const from=useDataRange?dataStart:byId('from').selectedIndex;
  const to=useDataRange?dataEnd:Math.max(from,byId('to').selectedIndex);
  byId('from').selectedIndex=from;
  byId('to').selectedIndex=to;
  const ticks=axis.slice(from,to+1);
  for(const set of sets)set.points=ticks.map(t=>set.lookup.get(t));
  current={sets,ticks,rangeLabel,axis};
  byId('fullRange').disabled=dataStart<0;
  byId('hoverReadout').textContent='';
  const matrix=byId('matrix');matrix.replaceChildren();
  byId('matrixTitle').textContent='多机对比 · '+filterLabel('metric')+'（万台）';
  const columns=[...ticks].reverse();
  const header=matrix.createTHead().insertRow();
  for(const name of ['机型',...columns.map(v=>rangeLabel(v))]){
    const th=document.createElement('th');th.textContent=name;header.append(th);
  }
  const matrixBody=matrix.createTBody();
  for(const s of sets){
    const row=matrixBody.insertRow(),name=row.insertCell();name.textContent=nameOf(s.key);name.style.color=s.color;
    for(const t of columns)row.insertCell().textContent=display(s.lookup.get(t));
  }
  const title=filterLabel('metric')+' · '+filterLabel('axis');
  byId('heading').textContent=title;
  drawChartAndLegend();
  byId('windowLabel').hidden=byId('gap').dataset.value!=='fit';
  const allowErrorBand=metric==='cumulative'&&byId('gap').dataset.value!=='raw';
  byId('errorBandLabel').hidden=!allowErrorBand;
  byId('errorRateLabel').hidden=!allowErrorBand||byId('errorBand').value==='off';
}
function drawChartAndLegend(){
  scheduleChartPreview();
  const {sets}=current;
  const svg=document.getElementById('incrementChart');
  const w=Math.max(300,Math.round(svg.getBoundingClientRect().width)||800);
  if(!labelPreferenceChanged)byId('labels').checked=w>600;
  plot(svg,current,w,Math.max(260,Math.min(420,w*.42)),{mobile:w<=600,interactive:true});
  const legend=byId('legend');legend.replaceChildren();
  const ranked=[...sets].sort((a,b)=>lastVisible(b)-lastVisible(a));
  for(const [index,s] of ranked.entries()){
    const mark=document.createElement('i');mark.style.background=s.color;
    const el=document.createElement('button');el.type='button';el.setAttribute('aria-pressed',String(focused===s.key));
    el.append(mark,(w<=600&&Number.isFinite(lastVisible(s))?(index+1)+'. ':'')+legendText(s));el.onclick=()=>{focused=focused===s.key?null:s.key;drawChartAndLegend()};legend.append(el);
  }

}
function lastVisible(s,log=byId('log').checked){return s.points.findLast(p=>p&&(!log||p.value>0))?.value??-Infinity}
function legendValue(s){
  const point=s.points.filter(p=>p&&(!byId('log').checked||p.value>0)).at(-1);
  return display(point,SalesChartLayout.formatSales);
}
function legendText(s){return nameOf(s.key)+'  '+legendValue(s)}
const bodyFont=ImageFonts.sans;
const numberFont=ImageFonts.mono;
function fitText(context,text,width,shortName){
  if(context.measureText(text).width<=width)return text;
  if(shortName){
    if(context.measureText(shortName).width<=width)return shortName;
    text=shortName;
  }
  const chars=Array.from(text);
  while(chars.length&&context.measureText(chars.join('')+'…').width>width)chars.pop();
  return chars.length?chars.join('')+'…':'';
}
function segHitsBox(x1,y1,x2,y2,r){ // Liang–Barsky
  let t0=0,t1=1;const dx=x2-x1,dy=y2-y1;
  for(const [p,q] of [[-dx,x1-r.x0],[dx,r.x1-x1],[-dy,y1-r.y0],[dy,r.y1-y1]]){
    if(p===0){if(q<0)return false}else{const t=q/p;if(p<0){if(t>t1)return false;if(t>t0)t0=t}else{if(t<t0)return false;if(t<t1)t1=t}}}
  return true}
function boxesOverlap(a,b){
  return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
}
function plot(svg,{sets,ticks,rangeLabel},width,height,{mobile=false,interactive=false,snapshot}={}){
  const {paper,ink,grid}=snapshot?.colors??chartColors();
  const log=snapshot?.log??byId('log').checked;
  const ranked=sets.filter(s=>Number.isFinite(lastVisible(s,log))).sort((a,b)=>lastVisible(b,log)-lastVisible(a,log));
  const seriesName=set=>snapshot?set.name:nameOf(set.key);
  const labels=[],pointLabels=[],occupied=[],segments=[],markers=[];
  const showPointLabels=snapshot?.labels??byId('labels').checked;
  const lineWidth=2,markerGap=1;
  const dotRadius=lineWidth*.8,ringRadius=lineWidth*.65,ringStroke=1,arrowSize=9;
  const markerArrow=point=>point.op==='>='?'↑':point.op==='<'?'↓':'';
  function markerClearance(point){
    const radius=markerArrow(point)?arrowSize/2:point.op==='='?dotRadius:ringRadius+ringStroke/2;
    return radius+markerGap;
  }
  const fontSize=12;
  const measure=document.createElement('canvas').getContext('2d');
  measure.font=fontSize+'px '+numberFont;
  svg.replaceChildren();delete svg.dataset.plot;svg.setAttribute('viewBox','0 0 '+width+' '+height);
  svg.setAttribute('font-family',bodyFont);svg.setAttribute('font-size',fontSize);svg.setAttribute('fill',ink);
  const visible=p=>p!=null&&(!log||p.value>0);
  const showBand=snapshot?.showBand??errorBandActive();
  const nums=sets.flatMap(s=>s.points.filter(visible).flatMap(p=>{
    if(!showBand||!(p.error>0))return [p.value];
    const lo=p.value-p.error,hi=p.value+p.error;
    return log?(lo>0?[lo,hi]:[p.value,hi]):[Math.max(0,lo),hi];
  }));
  if(!nums.length){svgNode(svg,'text',{x:width/2,y:height/2,'text-anchor':'middle'},sets.length?'当前范围没有可显示的数据':'请选择对比机型');return}
  const axis=log?SalesChartLayout.logAxis(nums):SalesChartLayout.integerAxis(
    nums.reduce((a,b)=>Math.min(a,b),0),nums.reduce((a,b)=>Math.max(a,b),0)
  );
  const tickText=log?String:SalesChartLayout.formatSales;
  const left=log?Math.max(52,...axis.ticks.map(v=>Math.ceil(measure.measureText(tickText(v)).width)+8)):52;
  const right=width-(mobile?36:Math.min(170,width*.22)),top=26,bottom=height-43;
  const x=i=>ticks.length===1?(left+right)/2:left+i*(right-left)/(ticks.length-1);
  const ratio=axis.ratio??(v=>(v-axis.low)/(axis.high-axis.low));
  const y=v=>bottom-ratio(v)*(bottom-top);
  for(const tick of axis.ticks){
    const pos=y(tick);
    svgNode(svg,'line',{x1:left,x2:right,y1:pos,y2:pos,stroke:grid});
    svgNode(svg,'text',{x:left-5,y:pos+4,'text-anchor':'end','font-family':numberFont},tickText(tick));
  }
  const step=Math.max(1,Math.ceil(ticks.length/Math.max(2,Math.floor((right-left)/85))));
  ticks.forEach((t,i)=>{
    if(i%step!==0&&(i!==ticks.length-1||i%step<=step/2))return;
    const lines=rangeLabel(t,'\n').split('\n');
    const label=svgNode(svg,'text',{x:x(i),y:bottom+15,'text-anchor':'middle'});
    lines.forEach((line,index)=>svgNode(label,'tspan',{x:x(i),dy:index===0?0:13},line));
  });
  for(const s of sets){
    const group=svgNode(svg,'g',{opacity:interactive&&focused&&focused!==s.key?0.18:1});
    if(showBand){
      for(const [bandStart,bandEnd] of errorBandSpans(s.points,visible)){
        const upper=[],lower=[];
        for(let i=bandStart;i<=bandEnd;i++){
          const p=s.points[i],err=p.error||0;
          const hi=p.value+err,lo=Math.max(axis.low,p.value-err);
          upper.push(x(i)+','+y(hi));
          lower.unshift(x(i)+','+y(lo));
        }
        svgNode(group,'polygon',{points:upper.concat(lower).join(' '),fill:s.color,'fill-opacity':0.14,stroke:'none'});
      }
    }
    const end=s.points.findLastIndex(visible);
    if(end>=0){
      const rank=ranked.indexOf(s),text=mobile?(rank<0?'':String(rank+1)):seriesName(s);
      if(text)labels.push({text,shortName:snapshot?s.shortName:collections.get(s.key)?.shortName,color:s.color,key:s.key,x:x(end),y:y(s.points[end].value)});
    }
    s.points.forEach((point,i)=>{
      if(!visible(point))return;
      const prev=s.points[i-1],cx=x(i),cy=y(point.value);
      const arrow=markerArrow(point);
      const clearance=markerClearance(point)-markerGap;
      markers.push({left:cx-clearance,right:cx+clearance,top:cy-clearance,bottom:cy+clearance});
      const exactEdge=prev&&point.op==='='&&prev.op==='='&&!point.estimated&&!prev.estimated;
      if(visible(prev)){
        const px=x(i-1),py=y(prev.value),dx=cx-px,dy=cy-py;
        const length=Math.hypot(dx,dy);
        const startGap=markerClearance(prev),endGap=markerClearance(point);
        if(length>startGap+endGap){
          const segment={
            x1:px+dx*startGap/length,y1:py+dy*startGap/length,
            x2:cx-dx*endGap/length,y2:cy-dy*endGap/length
          };
          segments.push(segment);
          svgNode(group,'line',{...segment,stroke:s.color,'stroke-width':lineWidth,'stroke-dasharray':exactEdge?'none':'5 3'});
        }
      }
      const exact=point.op==='=';
      const node=arrow
        ? svgNode(group,'text',{x:cx,y:cy,fill:s.color,'font-size':arrowSize,'text-anchor':'middle','dominant-baseline':'central'},arrow)
        : svgNode(group,'circle',{
            cx,cy,r:exact?dotRadius:ringRadius,fill:exact?s.color:paper,
            stroke:s.color,'stroke-width':exact?0:ringStroke
          });
      svgNode(node,'title',{},seriesName(s)+' · '+rangeLabel(ticks[i])+' · '+display(point,SalesChartLayout.formatSales)+' 万台');
      if(showPointLabels)pointLabels.push({group,key:s.key,x:cx,y:cy-12,text:display(point,SalesChartLayout.formatSales)});
    });
  }
  function textBounds(text,x,y,align){
    measure.textAlign=align;
    const size=measure.measureText(text);
    return {
      left:x-(size.actualBoundingBoxLeft??(align==='center'?size.width/2:0))-2,
      right:x+(size.actualBoundingBoxRight??(align==='center'?size.width/2:size.width))+2,
      top:y-(size.actualBoundingBoxAscent??fontSize)-1,
      bottom:y+(size.actualBoundingBoxDescent??2)+1
    };
  }
  const labelFont=mobile?numberFont:bodyFont;
  measure.font=fontSize+'px '+labelFont;
  measure.textAlign='left';
  const placed=[];
  const labelHeight=fontSize+4,offset=mobile?6:8;
  labels.sort((a,b)=>Number(interactive&&b.key===focused)-Number(interactive&&a.key===focused)||b.x-a.x||a.y-b.y);
  for(const label of labels){
    const text=mobile?label.text:fitText(measure,label.text,width-right-offset-8,label.shortName);
    const labelWidth=Math.ceil(measure.measureText(text).width)+8;
    const rightX=label.x+offset,leftX=label.x-offset-labelWidth;
    let best;
    function consider(x,y,preference){
      const box={left:x,right:x+labelWidth,top:y-labelHeight/2,bottom:y+labelHeight/2};
      if(box.left<left||box.right>width-2||box.top<top-6||box.bottom>bottom+6)return;
      if(placed.some(item=>boxesOverlap(box,item.box)))return;
      const lineBox={x0:box.left,x1:box.right,y0:box.top,y1:box.bottom};
      let score=preference+Math.abs(y-label.y)/labelHeight+Math.abs(x-rightX)/100;
      if(markers.some(marker=>boxesOverlap(box,marker)))score+=30;
      if(segments.some(({x1,y1,x2,y2})=>segHitsBox(x1,y1,x2,y2,lineBox)))score+=40;
      if(!best||score<best.score)best={x,y,box,score};
    }
    // Start next to the endpoint, then try vertically offset slots and nearby alternatives.
    for(const [x,preference] of [[rightX,0],[leftX,8],[label.x-labelWidth/2,12]]){
      for(const dy of [0,-1,1,-2,2])consider(x,label.y+dy*labelHeight,preference);
    }
    if(!best||best.score>=20){
      const gutterX=Math.min(right+offset,width-labelWidth-2);
      for(let y=top+labelHeight/2;y<=bottom+3;y+=labelHeight+1){
        consider(rightX,y,5);
        consider(gutterX,y,18);
      }
    }
    if(best)placed.push({...best,label,text});
  }
  // Keep the tail labels and visible marks clear before placing numeric labels.
  measure.font=fontSize+'px '+numberFont;
  pointLabels.sort((a,b)=>Number(interactive&&b.key===focused)-Number(interactive&&a.key===focused)||b.x-a.x||a.y-b.y);
  for(const {group,x,y,text} of pointLabels){
    const box=textBounds(text,x,y,'center');
    if(box.left<left||box.right>width-2||box.top<2||box.bottom>bottom)continue;
    if(occupied.some(other=>boxesOverlap(box,other))||markers.some(marker=>boxesOverlap(box,marker))||
      placed.some(tail=>boxesOverlap(box,tail.box)))continue;
    const lineBox={x0:box.left-1,x1:box.right+1,y0:box.top-1,y1:box.bottom+1};
    if(segments.some(({x1,y1,x2,y2})=>segHitsBox(x1,y1,x2,y2,lineBox)))continue;
    svgNode(group,'text',{
      x,y,'text-anchor':'middle','font-family':numberFont,fill:ink,
      stroke:paper,'stroke-width':2,'stroke-linejoin':'round','paint-order':'stroke'
    },text);
    occupied.push(box);
  }
  // Put guides beneath label backgrounds so they cannot obscure text.
  for(const {label,x,y,box} of placed){
    if(Math.abs(y-label.y)<3&&Math.abs(x-(label.x+offset))<3)continue;
    const targetX=Math.max(box.left,Math.min(box.right,label.x));
    const dx=targetX-label.x,dy=y-label.y,distance=Math.hypot(dx,dy);
    if(distance<=5)continue;
    const startX=label.x+dx*5/distance,startY=label.y+dy*5/distance;
    const opacity=interactive&&focused&&focused!==label.key?0.15:.65;
    svgNode(svg,'line',{x1:startX,y1:startY,x2:targetX,y2:y,stroke:label.color,'stroke-width':.7,opacity});
  }
  for(const {label,text,x,y,box} of placed){
    const group=svgNode(svg,'g',{opacity:interactive&&focused&&focused!==label.key?0.2:1});
    svgNode(group,'rect',{x,y:box.top,width:box.right-box.left,height:labelHeight,rx:3,fill:paper,opacity:.9});
    svgNode(group,'text',{x:x+4,y:y+4,fill:label.color,'font-family':labelFont},text);
  }
  if(interactive)svg.dataset.plot=JSON.stringify({left,right,width});
}

let rangeFrame=0;
function scheduleDraw(){
 if(!rangeFrame)rangeFrame=requestAnimationFrame(()=>{rangeFrame=0;if(current&&!activeEdit)draw()});
}
function changeRange(lo,hi){
  if(activeEdit||!current?.axis.length)return;
  const end=current.axis.length-1;
  byId('from').selectedIndex=Math.max(0,Math.min(lo,end));
  byId('to').selectedIndex=Math.max(byId('from').selectedIndex,Math.min(hi,end));
  scheduleDraw();
}
byId('fullRange').onclick=()=>draw({resetRange:true});
const screenChart=document.getElementById('incrementChart');
// Keep page scrolling while preventing zoom gestures over the chart.
screenChart.addEventListener('wheel',event=>{
  if(event.ctrlKey||event.metaKey)event.preventDefault();
},{passive:false});
screenChart.addEventListener('touchmove',event=>{
  if(event.touches.length>1&&event.cancelable)event.preventDefault();
},{passive:false});
for(const type of ['gesturestart','gesturechange']){
  screenChart.addEventListener(type,event=>event.preventDefault(),{passive:false});
}
let drag=null;
function plotLocation(event){
  if(!screenChart.dataset.plot||!current?.ticks.length)return null;
  const {left,right,width}=JSON.parse(screenChart.dataset.plot);
  const rect=screenChart.getBoundingClientRect();
  const x=(event.clientX-rect.left)*width/rect.width;
  return {x,left,right};
}
screenChart.onpointerdown=e=>{
  const loc=plotLocation(e);
  if(activeEdit||!loc||e.pointerType!=='mouse'||e.button!==0||loc.x<loc.left||loc.x>loc.right)return;
  drag={x:loc.x,lo:byId('from').selectedIndex,hi:byId('to').selectedIndex};
  screenChart.setPointerCapture(e.pointerId);
};
screenChart.onpointermove=e=>{
  const loc=plotLocation(e);if(!loc||activeEdit)return;
  const {x,left,right}=loc,n=current.ticks.length;
  if(drag){
    const span=drag.hi-drag.lo;
    const lo=Math.max(0,Math.min(current.axis.length-1-span,drag.lo+Math.round((drag.x-x)*Math.max(1,span)/(right-left))));
    if(lo!==byId('from').selectedIndex)changeRange(lo,lo+span);
    return;
  }
  if(x<left||x>right){byId('hoverReadout').textContent='';return}
  const idx=Math.round((x-left)/(right-left)*Math.max(0,n-1));
  const showBand=errorBandActive();
  byId('hoverReadout').textContent=[current.rangeLabel(current.ticks[idx]),...current.sets.map(s=>{
    const p=s.points[idx],text=display(p,SalesChartLayout.formatSales);
    if(showBand&&p?.error>0){
      const lo=SalesChartLayout.formatSales(Math.max(0,p.value-p.error)),hi=SalesChartLayout.formatSales(p.value+p.error);
      return nameOf(s.key)+' '+text+'（'+lo+'~'+hi+'）';
    }
    return nameOf(s.key)+' '+text;
  })].join(' · ');
};
screenChart.onpointerup=screenChart.onpointercancel=screenChart.onlostpointercapture=()=>{drag=null};
screenChart.onpointerleave=()=>{byId('hoverReadout').textContent=''};
let chartWidth=0;
new ResizeObserver(entries=>{
  const width=entries[0].contentRect.width;
  if(width>0&&Math.abs(width-chartWidth)>1){chartWidth=width;if(current&&!activeEdit&&!rangeFrame)drawChartAndLegend()}
}).observe(screenChart);
