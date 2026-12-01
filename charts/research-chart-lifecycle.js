(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const { points } = namespace.chartCore;
  const researchPosterLayout = namespace.posterLayout;
  const researchPosterChartLayout = namespace.posterChartLayout;

  function drawTailScatter(ctx,chart,box,p){
   const {left,right,top,bottom,width,height}=box,xx=chart.lines[0].values,yy=chart.lines[1].values,points=chart.tailPoints;
   const showWhisker=Boolean(chart.showWhisker);
   const f=Math.min(width/800,height/530,1.5),font=Math.max(12,15*f),small=Math.max(11,13*f);
   const legendExtra=researchPosterLayout.mobilePosterActive(ctx)?Math.max(0,researchPosterChartLayout.posterAxisLegendDistance(ctx,[chart.xLabel],font,['末周在榜','末周未上榜','末周未知'],small,4*f+Math.max(3,4.3*f)+Math.max(1.5,1.8*f)/2,'600','600')-24*f):0;
   const minX=84,maxX=Math.max(392,Math.ceil((Math.max(...xx)+20)/70)*70);
   const {ticks:yTicks,high:maxY}=SalesChartLayout.integerAxis(0,Math.max(1,...yy));
   const mobile=researchPosterLayout.mobilePosterActive(ctx),step=Math.max(70,Math.ceil((maxX-minX)/6/70)*70),xTicks=[];for(let v=Math.ceil(minX/step)*step;v<=maxX;v+=step)xTicks.push(v);
   const xLayout=mobile?researchPosterChartLayout.posterXAxisLayout(ctx,xTicks):null,extra=mobile?Math.max(0,xLayout.height+researchPosterLayout.posterDp(4)+researchPosterLayout.posterTypeSize('axisTitle',font)-40*f):0;
   const x0=left+(mobile?researchPosterChartLayout.posterAxisGutter(ctx,yTicks):58*f),x1=right-24*f,y0=top+58*f,y1=bottom-106*f-legendExtra-extra;
   if(!researchPosterLayout.auditPlot(ctx,x1-x0,y1-y0,'长尾韧性散点绘图区',260,160))return;
   const x=v=>x0+(v-minX)/(maxX-minX)*(x1-x0),y=v=>y1-v/maxY*(y1-y0);
   const color=p.bar||'#3167a4',ringAccent=p.accent||'#ea580c',bands=[[84,189,'W13–W26'],[189,371,'W27–W52'],[371,maxX,'W53及以上']];
   bands.forEach(([lo,hi,label],i)=>{ctx.save();ctx.fillStyle=color;ctx.globalAlpha=.045+i*.035;ctx.fillRect(x(lo),y0,x(hi)-x(lo),y1-y0);ctx.restore();researchPosterLayout.posterRoleCanvas(ctx,'chartLabel',label,(x(lo)+x(hi))/2,y0-10*f,small,p.sub,'600','center',x(hi)-x(lo)-4);});
   for(const v of yTicks){
    ctx.strokeStyle=p.hair;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x0,y(v));ctx.lineTo(x1,y(v));ctx.stroke();if(mobile)researchPosterChartLayout.posterYAxisTick(ctx,String(v),x0,y(v),p);else researchPosterLayout.posterRoleCanvas(ctx,'axis',String(v),x0-8*f,y(v)+4*f,small,p.sub,'500','right');
   }
   for(const v of xTicks){ctx.strokeStyle=p.hair;ctx.beginPath();ctx.moveTo(x(v),y0);ctx.lineTo(x(v),y1);ctx.stroke();if(mobile)researchPosterChartLayout.posterXAxisTick(ctx,String(v),x(v),y1,xLayout,p);else researchPosterLayout.posterRoleCanvas(ctx,'axis',String(v),x(v),y1+20*f,small,p.sub,'500','center');}
   ctx.strokeStyle=p.sub;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x0,y1);ctx.lineTo(x1,y1);ctx.stroke();
   researchPosterLayout.posterRoleCanvas(ctx,'axisTitle',chart.yLabel,left,top+17*f,font,p.ink,'600');
   researchPosterLayout.posterRoleCanvas(ctx,'axisTitle',chart.xLabel,right,y1+40*f+extra,font,p.sub,'600','right');
   const radius=n=>Math.max(3,4.3*f*Math.sqrt(n));
   const ringGap=Math.max(2.5,3.2*f);
   if(showWhisker){
    points.forEach((point,i)=>{
     if(!Number.isFinite(point.windowMeanLower)||!Number.isFinite(point.windowMeanUpper)||point.recentCount>=point.recentKnown)return;
     const px=x(xx[i]),pyMean=y(yy[i]),pyHi=y(point.windowMeanUpper),pyLo=y(point.windowMeanLower);
     ctx.save();
     ctx.strokeStyle=p.sub;ctx.globalAlpha=.72;ctx.lineWidth=Math.max(1.1,1.3*f);ctx.setLineDash([3*f,2.5*f]);
     ctx.beginPath();ctx.moveTo(px,pyMean);ctx.lineTo(px,pyLo);ctx.stroke();
     ctx.setLineDash([]);ctx.lineWidth=Math.max(1.6,2*f);
     ctx.beginPath();ctx.moveTo(px-5*f,pyHi);ctx.lineTo(px+5*f,pyHi);ctx.stroke();
     ctx.lineWidth=Math.max(1,1.2*f);
     ctx.beginPath();ctx.moveTo(px-3.2*f,pyLo);ctx.lineTo(px+3.2*f,pyLo);ctx.stroke();
     ctx.restore();
    });
   }
   function marker(px,py,n,status,rate){
    const r=radius(n);
    ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=Math.max(1.5,1.8*f);if(status==='unknown')ctx.setLineDash([3*f,2*f]);ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);if(status==='in')ctx.fill();ctx.stroke();ctx.restore();
    if(Number.isFinite(rate)){
     const rr=r+ringGap,ratio=Math.max(0,Math.min(1,rate/100));
     ctx.save();ctx.strokeStyle=p.hair;ctx.lineWidth=Math.max(1.4,1.8*f);ctx.beginPath();ctx.arc(px,py,rr,0,Math.PI*2);ctx.stroke();
     ctx.strokeStyle=ratio>=0.99?color:ringAccent;ctx.lineWidth=Math.max(1.6,2*f);ctx.lineCap='round';
     ctx.beginPath();ctx.arc(px,py,rr,-Math.PI/2,-Math.PI/2+Math.PI*2*ratio);ctx.stroke();ctx.restore();
    }
   }
   const occupied=points.map((point,i)=>{const rr=radius(point.recentCount)+(Number.isFinite(point.recentRate)?ringGap+2*f:2);return {x:x(xx[i])-rr,y:y(yy[i])-rr,w:2*rr,h:2*rr};});
   points.forEach((point,i)=>marker(x(xx[i]),y(yy[i]),point.recentCount,point.lastStatus,point.recentRate));
   const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
   points.forEach((point,i)=>{
    const px=x(xx[i]),py=y(yy[i]),r=radius(point.recentCount)+(Number.isFinite(point.recentRate)?ringGap+f:0),label=chart.periods[i],w=Math.min(width*.28,researchPosterLayout.posterRoleMeasure(ctx,'chartLabel',label,small,'600').width),h=researchPosterLayout.posterTypeSize('chartLabel',small)*1.25;
    const candidates=[[r+4,-h-3],[-w-r-4,-h-3],[r+4,3],[-w-r-4,3],[-w/2,-r-h-3],[-w/2,r+3]];
    let best=null,score=Infinity;
    for(const [dx,dy] of candidates){const b={x:Math.max(x0,Math.min(x1-w,px+dx)),y:Math.max(y0,Math.min(y1-h,py+dy)),w,h};const s=occupied.filter(o=>overlaps(o,b)).length;if(s<score){score=s;best=b;}}
    if(best){occupied.push(best);researchPosterLayout.posterRoleCanvas(ctx,'chartLabel',label,best.x,best.y+h*.85,small,p.ink,'600','left',w);}
   });
   const ly=y1+60*f+legendExtra+extra,legW=width/3;
   [['in','末周在榜'],['out','末周未上榜'],['unknown','末周未知']].forEach(([status,label],i)=>{const lx=left+12*f+i*legW;marker(lx,ly,1,status,100);researchPosterLayout.posterRoleCanvas(ctx,'legend',label,lx+14*f,ly+4*f,small,p.sub,'600','left',legW-24*f);});
   const note='气泡面积 ∝ 近期上榜次数 · 外环弧长 = 近期在榜率'+(showWhisker?' · 向下须线 = 窗口均销区间（横杠为门槛上界）':'')+' · 年龄分区为近似界线';
   researchPosterLayout.posterRoleCanvas(ctx,'chartNote',note,left,bottom-8*f,small,p.sub,'500','left',width);
  }

  function drawLifecycleQuadrant(ctx,chart,box,p){
   const {left,right,top,bottom,width,height}=box;
   const points=chart.lifecyclePoints||[],thresholds=chart.thresholds||[];
   const f=Math.min(width/800,height/530,1.5),font=Math.max(12,15*f),small=Math.max(11,13*f);
   const xx=points.map(pt=>pt.r4).filter(Number.isFinite),yy=points.map(pt=>pt.r8).filter(Number.isFinite);
   const maxX=Math.max(100,Math.ceil(Math.max(...xx,80)/20)*20);
   const {ticks:yTicks,high:maxY}=SalesChartLayout.integerAxis(0,Math.max(80,...yy));
   const mobile=researchPosterLayout.mobilePosterActive(ctx),xStep=Math.max(20,Math.ceil(maxX/6/20)*20),xTicks=[];
   for(let v=0;v<=maxX;v+=xStep)xTicks.push(v);
   const formatPercentTick=v=>v+'%';
   const xLayout=mobile?researchPosterChartLayout.posterXAxisLayout(ctx,xTicks.map(formatPercentTick)):null;
   const extra=mobile?Math.max(0,xLayout.height+researchPosterLayout.posterDp(4)+researchPosterLayout.posterTypeSize('axisTitle',font)-40*f):0;
   const x0=left+(mobile?researchPosterChartLayout.posterAxisGutter(ctx,yTicks,formatPercentTick):64*f),x1=right-24*f,y0=top+44*f,y1=bottom-82*f-extra;
   if(!researchPosterLayout.auditPlot(ctx,x1-x0,y1-y0,'生命周期象限绘图区',260,160))return;
   const x=v=>x0+Math.max(0,Math.min(maxX,v))/maxX*(x1-x0);
   const y=v=>y1-Math.max(0,Math.min(maxY,v))/maxY*(y1-y0);
   const zoneColor={S:'#059669',A:'#2563eb',B:'#d97706',C:'#ea580c',D:'#dc2626'};
   // Stepped grade zones from D -> C -> B -> A -> S.
   ctx.save();ctx.fillStyle=zoneColor.D;ctx.globalAlpha=.045;ctx.fillRect(x0,y0,x1-x0,y1-y0);ctx.restore();
   [...thresholds].reverse().forEach(t=>{
    const gx=x(t.w4),gy=y(t.w8),c=t.color||zoneColor[t.grade]||p.bar;
    ctx.save();ctx.fillStyle=c;ctx.globalAlpha=.065;ctx.fillRect(gx,y0,x1-gx,gy-y0);
    ctx.strokeStyle=c;ctx.globalAlpha=.5;ctx.lineWidth=Math.max(1,1.2*f);ctx.setLineDash([4*f,3*f]);
    ctx.beginPath();ctx.moveTo(gx,y0);ctx.lineTo(gx,gy);ctx.lineTo(x1,gy);ctx.stroke();ctx.restore();
    researchPosterLayout.posterRoleCanvas(ctx,'chartLabel',t.grade,gx+4*f,gy-4*f,small,c,'700','left',32*f);
   });
   for(const v of yTicks){
    ctx.strokeStyle=p.hair;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x0,y(v));ctx.lineTo(x1,y(v));ctx.stroke();
    const lb=formatPercentTick(v);
    if(mobile)researchPosterChartLayout.posterYAxisTick(ctx,lb,x0,y(v),p);else researchPosterLayout.posterRoleCanvas(ctx,'axis',lb,x0-8*f,y(v)+4*f,small,p.sub,'500','right');
   }
   for(const v of xTicks){
    ctx.strokeStyle=p.hair;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x(v),y0);ctx.lineTo(x(v),y1);ctx.stroke();
    const lb=formatPercentTick(v);
    if(mobile)researchPosterChartLayout.posterXAxisTick(ctx,lb,x(v),y1,xLayout,p);else researchPosterLayout.posterRoleCanvas(ctx,'axis',lb,x(v),y1+20*f,small,p.sub,'500','center');
   }
   // Diagonal W8 = W4 reference line.
   const diagMax=Math.min(maxX,maxY);
   ctx.save();ctx.strokeStyle=p.sub;ctx.globalAlpha=.42;ctx.lineWidth=Math.max(1,1.2*f);ctx.setLineDash([6*f,4*f]);
   ctx.beginPath();ctx.moveTo(x(0),y(0));ctx.lineTo(x(diagMax),y(diagMax));ctx.stroke();ctx.restore();
   researchPosterLayout.posterRoleCanvas(ctx,'chartNote','W8 = W4 (100%)',x(diagMax)-4*f,y(diagMax)+14*f,Math.max(10,small*.88),p.sub,'500','right',120*f);
   ctx.strokeStyle=p.sub;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x0,y1);ctx.lineTo(x1,y1);ctx.stroke();
   researchPosterLayout.posterRoleCanvas(ctx,'axisTitle','中期保持率 W8 / W1 (%)',left,top+16*f,font,p.ink,'600');
   researchPosterLayout.posterRoleCanvas(ctx,'axisTitle','初期保持率 W4 / W1 (%)',right,y1+40*f+extra,font,p.sub,'600','right');
   const maxSum=Math.max(...points.map(pt=>pt.sum8||0),1);
   const radius=s=>Math.max(7*f,(7+14*Math.sqrt(Math.max(0,s||0)/maxSum))*f);
   const hasSeries=points.some(pt=>pt.isSeries),hasEst=points.some(pt=>pt.hasEstimated);
   const occupied=points.map(pt=>{const r=radius(pt.sum8)+(pt.isSeries?6*f:2*f);return {x:x(pt.r4)-r,y:y(pt.r8)-r,w:2*r,h:2*r};});
   points.forEach(pt=>{
    const px=x(pt.r4),py=y(pt.r8),r=radius(pt.sum8),col=pt.color||p.bar;
    if(pt.hasEstimated){
     ctx.save();ctx.strokeStyle=col;ctx.globalAlpha=.6;ctx.lineWidth=Math.max(1.4,1.8*f);
     if(Number.isFinite(pt.r4Lo)&&Number.isFinite(pt.r4Hi)&&pt.r4Hi>pt.r4Lo){
      const lx=x(pt.r4Lo),rx=x(pt.r4Hi);
      ctx.beginPath();ctx.moveTo(lx,py);ctx.lineTo(rx,py);ctx.moveTo(lx,py-4*f);ctx.lineTo(lx,py+4*f);ctx.moveTo(rx,py-4*f);ctx.lineTo(rx,py+4*f);ctx.stroke();
     }
     if(Number.isFinite(pt.r8Lo)&&Number.isFinite(pt.r8Hi)&&pt.r8Hi>pt.r8Lo){
      const ty=y(pt.r8Hi),by=y(pt.r8Lo);
      ctx.beginPath();ctx.moveTo(px,ty);ctx.lineTo(px,by);ctx.moveTo(px-4*f,ty);ctx.lineTo(px+4*f,ty);ctx.moveTo(px-4*f,by);ctx.lineTo(px+4*f,by);ctx.stroke();
     }
     ctx.restore();
    }
    ctx.save();
    ctx.fillStyle=pt.hasEstimated?'#ffffff':col;ctx.globalAlpha=pt.hasEstimated?1:.88;
    ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fill();
    ctx.globalAlpha=1;ctx.strokeStyle=pt.hasEstimated?col:'#ffffff';ctx.lineWidth=Math.max(1.8,2.2*f);ctx.stroke();
    if(pt.isSeries){
     ctx.strokeStyle=col;ctx.lineWidth=Math.max(1.6,2*f);ctx.setLineDash([4*f,2.5*f]);
     ctx.beginPath();ctx.arc(px,py,r+4*f,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
    researchPosterLayout.posterRoleCanvas(ctx,'chartValue',pt.grade||'',px,py+Math.max(3.5,4.2*f),Math.max(10,Math.min(small,r*1.05)),pt.hasEstimated?col:'#ffffff','700','center',r*1.8);
   });
   const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
   points.forEach(pt=>{
    const px=x(pt.r4),py=y(pt.r8),r=radius(pt.sum8)+(pt.isSeries?4*f:0);
    const label=pt.name+(pt.hasEstimated?' (估)':'')+' '+Math.round(pt.r4)+'%/'+Math.round(pt.r8)+'%';
    const w=Math.min(width*.36,researchPosterLayout.posterRoleMeasure(ctx,'chartLabel',label,small,'600').width),h=researchPosterLayout.posterTypeSize('chartLabel',small)*1.28;
    const candidates=[[r+5*f,-h-2*f],[-w-r-5*f,-h-2*f],[r+5*f,2*f],[-w-r-5*f,2*f],[-w/2,-r-h-3*f],[-w/2,r+3*f]];
    let best=null,score=Infinity;
    for(const [dx,dy] of candidates){const b={x:Math.max(x0,Math.min(x1-w,px+dx)),y:Math.max(y0,Math.min(y1-h,py+dy)),w,h};const sc=occupied.filter(o=>overlaps(o,b)).length;if(sc<score){score=sc;best=b;}}
    if(best){occupied.push(best);researchPosterLayout.posterRoleCanvas(ctx,'chartLabel',label,best.x,best.y+h*.82,small,p.ink,pt.isSeries?'700':'600','left',w);}
   });
   const note='气泡面积 ∝ W1–W8 累计销量 · 阶梯色区为 S–D 试行双门槛'+(hasSeries?' · 实心=单机 / 深色虚环=合并系列':'')+(hasEst?' · 空心点+须线=含约束比例估算':'');
   researchPosterLayout.posterRoleCanvas(ctx,'chartNote',note,left,bottom-8*f,small,p.sub,'500','left',width);
  }

  function drawHeadStaticPoster(ctx,p,s,box){
   if(s.chart.kind==='lifecycleQuadrant'){drawLifecycleQuadrant(ctx,s.chart,box,p);return;}
   if(s.chart.tail){drawTailScatter(ctx,s.chart,box,p);return;}
   const {kind,periods,lines,unit,baseline}=s.chart;
   const {left,right,top,bottom,width,height}=box;
   const colors=['#2563eb','#ea580c','#059669','#9333ea','#db2777','#0891b2','#92400e','#64748b'];
   const noteY=bottom-12;
   if(!researchPosterLayout.auditPlot(ctx,width,height,'品牌分析图',360,230))return;
   if(kind==='scatter'){
    const xx=lines[0].values,yy=lines[1].values;
    const cols=2,legendRows=Math.ceil(periods.length/cols);
    const legendStep=Math.min(29,height*.065),legendH=legendRows*legendStep;
    const legendSize=Math.min(20,legendStep*.77),legendExtra=researchPosterLayout.mobilePosterActive(ctx)?Math.max(0,researchPosterChartLayout.posterAxisLegendDistance(ctx,[s.chart.xLabel||'头部销量富集指数'],20,periods,legendSize,12,'600','600')-19):0;
    const minimum=s.chart.xLabel?0.01:1.25,mx=Math.max(minimum,...xx.filter(Number.isFinite))*1.1;
    const {ticks:yTicks,high:my}=SalesChartLayout.integerAxis(0,Math.max(1,...yy.filter(Number.isFinite)));
    const mobile=researchPosterLayout.mobilePosterActive(ctx),xLayout=mobile?researchPosterChartLayout.posterXAxisLayout(ctx,Array.from({length:5},(_,i)=>(mx*i/4).toFixed(2))):null,extra=mobile?Math.max(0,xLayout.height+researchPosterLayout.posterDp(4)+researchPosterLayout.posterTypeSize('axisTitle',20)-46):0;
    const x0=left+(mobile?researchPosterChartLayout.posterAxisGutter(ctx,yTicks):62),x1=right-22,y0=top+28,y1=bottom-legendH-86-legendExtra-extra;
    if(!researchPosterLayout.auditPlot(ctx,x1-x0,y1-y0,'四象限绘图区',260,160))return;
    const x=v=>x0+v/mx*(x1-x0),y=v=>y1-v/my*(y1-y0);
    researchPosterLayout.posterRoleFit(ctx,'axisTitle','纵轴：'+(s.chart.yLabel||'单品销量强度指数'),left,top+17,22,p.sub,'600','left',width);
    for(let i=0;i<=4;i++){
     const a=mx*i/4;ctx.strokeStyle=p.hair;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x(a),y0);ctx.lineTo(x(a),y1);ctx.stroke();
     if(mobile)researchPosterChartLayout.posterXAxisTick(ctx,a.toFixed(2),x(a),y1,xLayout,p,(x1-x0)/4);else researchPosterLayout.posterRoleFit(ctx,'axis',a.toFixed(2),x(a),y1+22,18,p.sub,'550','center',54);
    }
    for(const b of yTicks){
     ctx.beginPath();ctx.moveTo(x0,y(b));ctx.lineTo(x1,y(b));ctx.stroke();
     if(mobile)researchPosterChartLayout.posterYAxisTick(ctx,String(b),x0,y(b),p);else researchPosterLayout.posterRoleFit(ctx,'axis',String(b),x0-8,y(b)+6,18,p.sub,'550','right',52);
    }
    if(!s.chart.xLabel){ctx.save();ctx.setLineDash([9,7]);ctx.strokeStyle=p.sub;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x(1),y0);ctx.lineTo(x(1),y1);ctx.moveTo(x0,y(1));ctx.lineTo(x1,y(1));ctx.stroke();ctx.restore();}
    periods.forEach((name,i)=>{if(!Number.isFinite(xx[i])||!Number.isFinite(yy[i]))return;ctx.fillStyle=window.BrandUtils.color(name)||colors[i%colors.length];ctx.beginPath();ctx.arc(x(xx[i]),y(yy[i]),6,0,Math.PI*2);ctx.fill();});
    researchPosterLayout.posterRoleFit(ctx,'axisTitle','横轴：'+(s.chart.xLabel||'头部销量富集指数'),right,y1+46+extra,20,p.sub,'600','right',width);
    periods.forEach((name,i)=>{const lx=left+(i%cols)*width/cols,ly=y1+65+extra+legendExtra+Math.floor(i/cols)*legendStep;ctx.fillStyle=window.BrandUtils.color(name)||colors[i%colors.length];ctx.fillRect(lx,ly-12,15,7);researchPosterLayout.posterRoleFit(ctx,'legend',name+'  '+(Number.isFinite(xx[i])&&Number.isFinite(yy[i])?xx[i].toFixed(2)+' / '+yy[i].toFixed(2):'—'),lx+22,ly,Math.min(20,legendStep*.77),p.ink,'600','left',width/cols-28);});
   }else{
    const y0=top+48,y1=bottom-40,row=(y1-y0)/Math.max(1,periods.length);
    let labelSize=Math.min(18,Math.max(12,row*.44));
    const maxLabelCap=width*.35;
    const maxLabelW=Math.max(0,...periods.map(name=>researchPosterLayout.posterRoleMeasure(ctx,'chartLabel',name,labelSize,'600').width));
    if(maxLabelW+20>maxLabelCap&&maxLabelW>0)labelSize=Math.max(11,labelSize*(maxLabelCap-20)/maxLabelW);
    const measuredW=Math.max(0,...periods.map(name=>researchPosterLayout.posterRoleMeasure(ctx,'chartLabel',name,labelSize,'600').width));
    const labelW=Math.min(maxLabelCap,Math.max(116,measuredW+20)),numberW=Math.min(96,width*.15),x0=left+labelW,x1=right-numberW;
    const max=Math.max(1,...lines.flatMap(l=>l.values.filter(Number.isFinite)),baseline||0),maxV=max*1.08,x=v=>x0+v/maxV*(x1-x0);
    const hasHatch=lines.some(l=>Array.isArray(l.barHatched)&&l.barHatched.some(Boolean));
    const hasBarEst=lines.some(l=>Array.isArray(l.barEstimated)&&l.barEstimated.some(Boolean));
    const legendNote=hasHatch||hasBarEst?[hasHatch?'纯色=单机 · 斜纹深色=系列':'',hasBarEst?'浅色虚框+须线=含约束估算':''].filter(Boolean).join(' · '):'';
    lines.forEach((l,i)=>{const lx=left+i*width/lines.length;ctx.fillStyle=l.color||colors[i];ctx.fillRect(lx,top+9,20,8);researchPosterLayout.posterRoleFit(ctx,'legend',l.name,lx+26,top+20,20,p.ink,'600','left',Math.max(120,width/lines.length-(legendNote&&lines.length===1?320:30)));});
    if(legendNote)researchPosterLayout.posterRoleFit(ctx,'chartNote',legendNote,right,top+19,13,p.sub,'500','right',310);
    if(baseline){
     const baseLabel=unit==='%'?baseline+'% 基准':Number(baseline).toFixed(2)+' 基准';
     ctx.save();ctx.strokeStyle=p.sub;ctx.setLineDash([8,6]);ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x(baseline),y0);ctx.lineTo(x(baseline),y1);ctx.stroke();ctx.restore();
     researchPosterLayout.posterRoleFit(ctx,'chartLabel',baseLabel,x(baseline),y0-6,15,p.sub,'550','center',110);
    }
    periods.forEach((name,i)=>{
     const cy=y0+(i+.5)*row,isHatched=lines.some(l=>l.barHatched?.[i]);
     researchPosterLayout.posterRoleCanvas(ctx,'chartLabel',name,x0-12,cy+labelSize*.35,labelSize,p.ink,isHatched?'700':'600','right',labelW-14);
     lines.forEach((l,j)=>{const v=l.values[i],bh=Math.min(22,(row*.72)/lines.length),gap=Math.min(5,row*.08),yy=cy+(j-(lines.length-1)/2)*(bh+gap)-bh/2;
      const valSize=Math.min(18,Math.max(12,bh*.88));
      if(Number.isFinite(v)){
       const bw=Math.max(0,x(v)-x0),col=l.barColors?.[i]||l.color||colors[j%colors.length],isEst=!!l.barEstimated?.[i],bounds=l.barBounds?.[i];
       ctx.save();
       ctx.fillStyle=col;if(isEst)ctx.globalAlpha=.32;
       ctx.fillRect(x0,yy,bw,bh);
       if(isEst&&bw>1){ctx.globalAlpha=.9;ctx.strokeStyle=col;ctx.lineWidth=1.5;ctx.setLineDash([4,3]);ctx.strokeRect(x0+.75,yy+.75,Math.max(0,bw-1.5),Math.max(0,bh-1.5));}
       ctx.restore();
       if(l.barHatched?.[i]&&bw>2){
        ctx.save();ctx.beginPath();ctx.rect(x0,yy,bw,bh);ctx.clip();
        ctx.strokeStyle='rgba(255,255,255,0.32)';ctx.lineWidth=2;
        for(let d=-bh;d<bw+bh;d+=9){ctx.beginPath();ctx.moveTo(x0+d,yy+bh);ctx.lineTo(x0+d+bh,yy);ctx.stroke();}
        ctx.restore();
       }
       let textX=x(v)+6;
       if(isEst&&Array.isArray(bounds)&&Number.isFinite(bounds[0])&&Number.isFinite(bounds[1])){
        const lx=x(bounds[0]),rx=x(bounds[1]),midY=yy+bh/2;
        ctx.save();ctx.strokeStyle=col;ctx.lineWidth=2;
        ctx.beginPath();ctx.moveTo(lx,midY);ctx.lineTo(rx,midY);ctx.moveTo(lx,midY-4);ctx.lineTo(lx,midY+4);ctx.moveTo(rx,midY-4);ctx.lineTo(rx,midY+4);ctx.stroke();
        ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(x(v),midY,4,0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.restore();
        textX=Math.max(textX,rx+6);
       }
       researchPosterLayout.posterRoleFit(ctx,'chartValue',v.toFixed(unit==='%'?1:2)+(unit==='%'?'%':'')+(isEst?' (估)':''),textX,yy+bh*.82,valSize,p.ink,'600','left',Math.max(36,Math.min(numberW+24,right-textX)));
      }
      else researchPosterLayout.posterRoleFit(ctx,'chartValue','—',x0+6,yy+bh*.82,valSize,p.sub,'600','left',numberW);
     });
    });
   }
   researchPosterLayout.posterRoleFit(ctx,'chartNote',s.chartNote,left,noteY,21,p.sub,'550','left',width);
  }

  namespace.chartLifecycle = Object.freeze({
    drawTailScatter, drawLifecycleQuadrant, drawHeadStaticPoster
  });
})(window);
