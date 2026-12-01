(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const { researchPosterAxisText } = namespace.chartCore;
  const researchPosterLayout = namespace.posterLayout;
  const researchPosterChartLayout = namespace.posterChartLayout;

  function drawAdjacentStackRibbons(ctx,columns){
   for(let i=0;i<columns.length-1;i++){
    const previous=columns[i],next=columns[i+1];
    if(!previous||!next||!Number.isFinite(previous.right)||!Number.isFinite(next.left)||next.left<=previous.right)continue;
    const lhs=previous.right,rhs=next.left,c1=lhs+(rhs-lhs)*.43,c2=lhs+(rhs-lhs)*.57;
    const following=new Map(next.segments.map(s=>[s.key,s]));
    for(const seg of previous.segments){
     const target=following.get(seg.key);
     if(!target||!(seg.h>0||target.h>0))continue;
     if(![seg.top,seg.bottom,target.top,target.bottom].every(Number.isFinite))continue;
     ctx.save();ctx.fillStyle=seg.color;ctx.globalAlpha=.19;
     ctx.beginPath();ctx.moveTo(lhs,seg.top);ctx.bezierCurveTo(c1,seg.top,c2,target.top,rhs,target.top);
     ctx.lineTo(rhs,target.bottom);ctx.bezierCurveTo(c2,target.bottom,c1,seg.bottom,lhs,seg.bottom);
     ctx.closePath();ctx.fill();ctx.restore();
    }
   }
  }

  function drawBrandComposition(ctx,chart,box,p,note=''){
   const {left,right,top,bottom,width,height}=box;
   const {periods,lines,unit,limit}=chart,n=periods.length;
   if(!n||!lines.length)return;
   const fmt=v=>v.toFixed(1)+(unit==='%'?'%':'');
   const valid=i=>lines.every(l=>Number.isFinite(l.values[i]));
   const totals=periods.map((_,i)=>valid(i)?lines.reduce((a,l)=>a+l.values[i],0):null);
   const maximum=Math.max(1,...totals.filter(Number.isFinite));
   const {high:cap,ticks:yTicks}=SalesChartLayout.integerAxis(0,limit||maximum);
   const pct=unit==='%';
   const f=Math.min(width/780,height/466,1.4);
   const textSize=Math.max(10,14*f),small=Math.max(9,12*f);
   const cols=Math.max(1,Math.min(lines.length,Math.floor(width/(108*Math.max(.8,f)))));
   const mobile=researchPosterLayout.mobilePosterActive(ctx),legend=mobile?researchPosterChartLayout.posterLegendLayout(ctx,lines,left,width):null;
   if(mobile&&!legend)return;
   const legStep=Math.max(16,23*f),foot=note?Math.max(18,29*f):0;
   const legendTop=bottom-foot-(legend?.height??Math.ceil(lines.length/cols)*legStep);
   const legendY=legendTop+(legend?.size??legStep*.7);
   const drawText=(role,v,x,y,size,color=p.ink,weight='600',align='left',max=Infinity)=>researchPosterLayout.posterRoleFit(ctx,role,v,x,y,size,color,weight,align,max);
   function rect(x,y,w,h,color){if(w<=0||h<=0)return;ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
   function line(x1,y1,x2,y2){ctx.strokeStyle=p.hair;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
   function segments(i,bottomY,plotH){
    let acc=bottomY;
    return lines.map(l=>{const v=l.values[i],h=v/cap*plotH,seg={v,h,top:acc-h,bottom:acc,mid:acc-h/2,color:l.color,name:l.name};acc-=h;return seg;});
   }
   if(chart.kind==='brandRibbon'){
    const L=left+width*.24,R=right-width*.25,bw=Math.min(width*.16,130*Math.max(.8,f)),y0=top+Math.max(33,49*f),y1=legendY-Math.max(24,36*f);
    const plotH=y1-y0;if(!researchPosterLayout.auditPlot(ctx,R-L,plotH,'双周流向图',120,180))return;
    const base=segments(0,y1,plotH),comp=segments(1,y1,plotH);
    const lx=L-bw,rx=R;
    drawText('axisTitle','基准周',L-bw/2,top+textSize,textSize,p.ink,'800','center',bw+24);
    drawText('axis',periods[0],L-bw/2,top+textSize+small+3,small,p.sub,'600','center',bw+32);
    drawText('axisTitle','对比周',R+bw/2,top+textSize,textSize,p.ink,'800','center',bw+24);
    drawText('axis',periods[1],R+bw/2,top+textSize+small+3,small,p.sub,'600','center',bw+32);
    const c1=L+(R-L)*.45,c2=L+(R-L)*.55;
    base.forEach((s,i)=>{const t=comp[i];ctx.save();ctx.fillStyle=s.color;ctx.globalAlpha=.20;ctx.beginPath();ctx.moveTo(L,s.top);ctx.bezierCurveTo(c1,s.top,c2,t.top,R,t.top);ctx.lineTo(R,t.bottom);ctx.bezierCurveTo(c2,t.bottom,c1,s.bottom,L,s.bottom);ctx.closePath();ctx.fill();ctx.restore();});
    base.forEach((s,i)=>{
     const t=comp[i],d=t.v-s.v,delta=(d>0?'+':'')+(Math.abs(d)<.00005?'0.0':d.toFixed(1))+(pct?'pp':'万台');
     for(const [seg,x] of [[s,lx],[t,rx]]){
      if(seg.h>0){researchPosterLayout.rounded(ctx,x,seg.top,bw,Math.max(0,seg.h-Math.min(1,seg.h*.1)),Math.min(4,seg.h/2),seg.color);if(mobile)researchPosterChartLayout.posterStackSegmentValue(ctx,fmt(seg.v),x+bw/2,seg.mid,bw,seg.h,'#fff');else if(seg.h>=small+5)drawText('stackValue',fmt(seg.v),x+bw/2,seg.mid+small*.35,small,'#fff','800','center',bw-5);}
     }
     if(s.h>=small+2)drawText('stackLabel',s.name,lx-6,s.mid+small*.3,small,p.ink,'700','right',Math.max(10,lx-left-8));
     if(t.h>=small+2)drawText('chartValue',delta,rx+bw+6,t.mid+small*.3,small,d>0?'#c93630':d<0?'#265a87':p.sub,'750','left',Math.max(10,right-rx-bw-6));
    });
    if(!pct)drawText('axisTitle','共同销量轴 · 峰值 '+cap.toFixed(1)+' 万台',left,y0-4,small,p.sub,'550','left',width*.25);
   }else{
    const weekly=periods.every(v=>/^\d{4}-W\d{2}$/.test(String(v))),posterWeeks=weekly&&mobile;
    const axisLabels=periods.map(v=>weekly?researchPosterChartLayout.posterWeekLabel(v,periods):String(v)),axisLayout=mobile?researchPosterChartLayout.posterXAxisLayout(ctx,axisLabels):null;
    const axisBaselineOffset=mobile?axisLayout.baseline:small+6;
    const reserve=mobile?axisBaselineOffset+researchPosterChartLayout.posterAxisLegendDistance(ctx,axisLabels,researchPosterLayout.MOBILE_POSTER_TYPE.axis,lines.map(l=>l.name),legend.size,legend.size*.33+researchPosterLayout.posterDp(3)):Math.max(35,48*f);
    const tickLabel=v=>String(v)+(pct?'%':'');
    const x0=left+(mobile?researchPosterChartLayout.posterAxisGutter(ctx,yTicks,tickLabel):Math.max(36,57*f)),x1=right-Math.max(10,18*f),y0=top+(mobile?researchPosterLayout.posterDp(19):Math.max(16,22*f)),y1=legendY-reserve;
    const plotH=y1-y0,slot=(x1-x0)/n,preferred=Math.min(slot*.72,92*Math.max(.8,f));
    const bw=mobile?researchPosterChartLayout.posterStackBarWidth(ctx,slot,preferred,lines.flatMap(l=>l.values.filter(Number.isFinite).filter(v=>v>0).map(fmt))):preferred;
    if(!researchPosterLayout.auditPlot(ctx,x1-x0,plotH,'多周堆叠图',260,180))return;
    if(bw<3){researchPosterLayout.auditIssue(ctx,'堆叠柱过密，无法清楚区分各类别',true);return;}
    if(bw<25)researchPosterLayout.auditIssue(ctx,'周次较多，堆叠柱或内部标签较密集');
    if(mobile){
     researchPosterChartLayout.posterYTicks(ctx,yTicks,v=>y1-v/cap*plotH,x0,x1,p,tickLabel);
     researchPosterAxisText(ctx,unit,x0,y0-researchPosterLayout.posterDp(5),'title',p.sub,'left',x1-x0);
    }else{
     for(const v of yTicks){const y=y1-v/cap*plotH;line(x0,y,x1,y);drawText('axis',tickLabel(v),x0-6,y+small*.3,small,p.sub,'550','right',x0-left-7);}
     drawText('axisTitle',unit,x0,top+small*.7,small,p.sub,'600');
    }
    const stride=Math.max(1,Math.ceil(n/Math.max(1,Math.floor((x1-x0)/(65*Math.max(.8,f))))));
    // Chronological category stacks (brands, price bands, chips, ages) use
    // exactly the same ribbon geometry as the cross-module dual multiweek view.
    // Non-time-axis matrices deliberately omit connectAdjacentBands.
    if(chart.kind==='brandStack'&&(chart.connectAdjacentBands||chart.connectAdjacentBrands)){
     const columns=periods.map((_,i)=>{
      if(!valid(i))return null;
      const cx=x0+slot*(i+.5);
      return {left:cx-bw/2,right:cx+bw/2,segments:segments(i,y1,plotH).map((seg,j)=>({...seg,key:lines[j].name}))};
     });
     drawAdjacentStackRibbons(ctx,columns);
    }
    periods.forEach((period,i)=>{
     const x=x0+slot*(i+.5);
     if(valid(i)){
      segments(i,y1,plotH).forEach(s=>{if(s.h<=0)return;rect(x-bw/2,s.top,bw,Math.max(0,s.h-Math.min(.65,s.h*.08)),s.color);if(mobile)researchPosterChartLayout.posterStackSegmentValue(ctx,fmt(s.v),x,s.mid,bw,s.h,'#fff');else if(s.h>=small+4&&bw>=36)drawText('stackValue',fmt(s.v),x,s.mid+small*.3,small,'#fff','750','center',bw-3);});
     }else{
      ctx.save();ctx.strokeStyle=p.sub;ctx.setLineDash([3,4]);ctx.strokeRect(x-bw/2,y0,bw,plotH);ctx.restore();
      if(bw>=24)drawText('chartLabel','缺失',x,y0+plotH/2,small,p.sub,'600','center',bw);
     }
     if(!posterWeeks&&(i===0||i===n-1||(i%stride===0&&n-1-i>=stride*.65))){if(mobile)researchPosterChartLayout.posterXAxisTick(ctx,axisLabels[i],x,y1,axisLayout,p,slot*stride*.9);else drawText('axis',axisLabels[i],x,y1+small+6,small,p.sub,'550','center',Math.min(105,slot*stride*.9));}
    });
     if(posterWeeks)researchPosterChartLayout.posterWeekTicks(ctx,periods,i=>x0+slot*(i+.5),y1,x0,x1,p);
   }
   if(legend)researchPosterChartLayout.drawPosterLegend(ctx,legend,legendTop,p,true);
   else lines.forEach((l,i)=>{const x=left+(i%cols)*width/cols,y=legendY+Math.floor(i/cols)*legStep;rect(x,y-small*.68,small*.85,small*.7,l.color);researchPosterChartLayout.posterCompactLegendText(ctx,l.name,x+small+4,y,p.ink,small,'600','left',width/cols-small-7);});
   if(note)drawText('chartNote',note,left,bottom-3,small,p.sub,'550','left',width);
  }

  namespace.chartComposition = Object.freeze({
    drawAdjacentStackRibbons, drawBrandComposition
  });
})(window);
