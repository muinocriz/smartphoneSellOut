(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const { researchPosterAxisText } = namespace.chartCore;
  const { drawAdjacentStackRibbons } = namespace.chartComposition;
  const researchPosterLayout = namespace.posterLayout;
  const researchPosterChartLayout = namespace.posterChartLayout;

  function crossAxisText(ctx,value,x,y,size,color,align='left',maxWidth=Infinity,weight='400'){
   if(researchPosterLayout.posterAudits.get(ctx)?.bodyTypography)return researchPosterLayout.posterFitText(ctx,value,x,y,size,color,researchPosterLayout.posterBodyWeight(ctx,weight),align,maxWidth);
   const font=getComputedStyle(document.body).getPropertyValue('--ui-font-body').trim()||'system-ui,sans-serif';
   const str=String(value??'');ctx.save();ctx.font=weight+' '+size+'px '+font;
   const measured=ctx.measureText(str).width;
   if(measured>maxWidth&&maxWidth>0)ctx.font=weight+' '+Math.max(1,size*maxWidth/measured)+'px '+font;
   ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='alphabetic';if(maxWidth>0)ctx.fillText(str,x,y);ctx.restore();
  }

  function crossRule(ctx,x0,y0,x1,y1,color,width=1){
   ctx.save();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();ctx.restore();
  }

  function crossPeriodTicks(ctx,periods,x,y,plotWidth,font,p,preview=false){
   if(!preview){const a=x(0),b=x(periods.length-1),edge=periods.length>1?(b-a)/(periods.length-1)/2:plotWidth/2;researchPosterChartLayout.posterWeekTicks(ctx,periods,x,y-font-7,a-edge,b+edge,p,plotWidth<researchPosterLayout.posterDp(160)?3:5);return;}
   const n=periods.length,maxTicks=Math.max(2,Math.floor(plotWidth/(font*6))),stride=Math.max(1,Math.ceil((n-1)/(maxTicks-1)));
   periods.forEach((period,i)=>{
    if(i===0||i===n-1||(i%stride===0&&n-1-i>=stride*.65)){
     const maxWidth=Math.min(font*6,plotWidth/Math.max(1,n)*stride*.93);
     if(preview)crossAxisText(ctx,period,x(i),y,font,p.sub,'center',maxWidth);
     else researchPosterAxisText(ctx,period,x(i),y,'period',p.sub,'center',maxWidth,font);
    }
   });
  }

  function drawDualBrandFlowMulti(ctx,chart,box,p,note=''){
   const {left,right,top,bottom,width,height}=box,panels=chart.panels||[],periods=chart.periods||[];
   if(panels.length!==2||!periods.length)return;
   if(!researchPosterLayout.auditPlot(ctx,width,height,'TOP30与全市场多周堆叠流向图',380,380))return;
   const f=Math.min(1.12,width/1050,height/1010),gap=Math.max(12,20*f),
         subtitleSize=Math.max(10,Math.min(17,15*f)),labelSize=Math.max(10,Math.min(19,17*f)),
         titleSize=Math.max(14,Math.min(27,23*f)),legendH=Math.max(28,39*f),
         noteH=note?Math.max(22,30*f):0,
         mobile=researchPosterLayout.mobilePosterActive(ctx),axisLayout=mobile?researchPosterChartLayout.posterWeekLayout(ctx,periods):null,
         axisBottomPad=mobile?axisLayout.height+researchPosterLayout.POSTER_SPACE.xs:Math.max(33,42*f),axisBaselineOffset=mobile?axisLayout.baseline:Math.max(17,20*f),
         legendExtra=researchPosterLayout.mobilePosterActive(ctx)?Math.max(0,researchPosterChartLayout.posterAxisLegendDistance(ctx,periods.map(v=>researchPosterChartLayout.posterWeekLabel(v,periods)),researchPosterLayout.MOBILE_POSTER_TYPE.axis,window.BrandUtils.groups.filter(g=>g.id!=='other').map(g=>g.label),researchPosterLayout.MOBILE_POSTER_TYPE.legend,Math.max(10,17*f)*.72)-(gap/2+axisBottomPad-axisBaselineOffset)):0,
         panelH=(height-legendH-noteH-gap*2-legendExtra)/2;
   if(panelH<165){researchPosterLayout.auditIssue(ctx,'多周堆叠流向图空间不足，可使用9:16图卡',true);return;}
   const brands=window.BrandUtils.groups.filter(g=>g.id!=='other');
   const draw=(role,s,x,y,size,color=p.ink,weight='600',align='left',max=Infinity)=>
    researchPosterLayout.posterRoleFit(ctx,role,s,x,y,size,color,weight,align,max);
   function drawPanel(panel,y){
    const x=left,w=width,h=panelH;
    researchPosterLayout.rounded(ctx,x+1,y+1,w-2,h-2,Math.max(6,10*f),'#ffffff');
    ctx.save();ctx.strokeStyle=p.hair;ctx.lineWidth=Math.max(1,1.2*f);
    ctx.beginPath();ctx.roundRect(x+1,y+1,w-2,h-2,Math.max(6,10*f));ctx.stroke();ctx.restore();
    const chipW=Math.max(68,84*f),chipX=x+Math.max(9,17*f),chipY=y+Math.max(9,12*f),
          chipH=Math.max(21,28*f);
    researchPosterLayout.rounded(ctx,chipX,chipY,chipW,chipH,chipH/2,'#3b82f6');
    draw('axisTitle',panel.key==='top'?'TOP30':'全市场',chipX+chipW/2,chipY+chipH*.73,labelSize,'#ffffff','800','center',chipW-6);
    draw('axisTitle',panel.title||'',chipX+chipW+Math.max(10,15*f),chipY+chipH*.75,titleSize,p.ink,'800','left',w-chipW-55);
    draw('chartLabel',panel.subtitle||'',chipX,y+Math.max(57,64*f),subtitleSize,p.sub,'500','left',w-30);
    const x0=x+(mobile?researchPosterLayout.POSTER_SPACE.xs+researchPosterChartLayout.posterAxisGutter(ctx,[0,25,50,75,100],v=>v+'%'):Math.max(54,62*f)),x1=x+w-Math.max(11,20*f),
          y0=y+Math.max(76,89*f),y1=y+h-axisBottomPad,
          plotW=x1-x0,plotH=y1-y0,slot=plotW/periods.length,
          preferred=Math.min(Math.max(30,88*f),slot*.62),
           bw=researchPosterLayout.mobilePosterActive(ctx)?researchPosterChartLayout.posterStackBarWidth(ctx,slot,preferred,panel.weeks.flatMap(week=>week.valid?week.series.filter(s=>Number.isFinite(s.share)&&s.share>0).map(s=>s.share.toFixed(1)+'%'):[])):preferred,
           barXs=periods.map((_,i)=>x0+slot*(i+.5));
    if(plotH<=80||slot<=8){researchPosterLayout.auditIssue(ctx,'周次过多或图幅过窄，堆叠柱无法清晰显示',true);return;}
    if(slot<55)researchPosterLayout.auditIssue(ctx,'多周数据较密集，可缩短统计区间或改用较宽的图卡');
    for(let k=0;k<=4;k++){
     const pct=k*25,gy=y1-plotH*pct/100;
     ctx.save();ctx.strokeStyle=p.hair;ctx.lineWidth=Math.max(.7,1*f);ctx.beginPath();ctx.moveTo(x0,gy);ctx.lineTo(x1,gy);ctx.stroke();ctx.restore();
     if(mobile)researchPosterChartLayout.posterYAxisTick(ctx,pct+'%',x0,gy,p);else draw('axis',pct+'%',x0-Math.max(5,7*f),gy+subtitleSize*.33,subtitleSize,p.sub,'550','right',x0-x-9);
    }
    const geometries=panel.weeks.map(week=>{
     if(!week.valid)return null;
     let acc=0;
     return week.series.map(s=>{
      const bottomPct=acc;acc+=s.share;
      const sy1=y1-bottomPct/100*plotH,sy0=y1-acc/100*plotH;
      return {key:s.key,color:s.color,label:s.label,value:s.share,top:sy0,bottom:sy1,
        mid:(sy0+sy1)/2,h:sy1-sy0};
     });
    });
    // Identical ribbons for all multiweek stacks. Incomplete weeks are null,
    // so no colored band crosses a missing week or changes categories.
    drawAdjacentStackRibbons(ctx,geometries.map((segments,i)=>segments?{
     left:barXs[i]-bw/2,right:barXs[i]+bw/2,segments
    }:null));
    geometries.forEach((segs,i)=>{
     const cx=barXs[i],bx=cx-bw/2;
     if(!segs){
      ctx.save();ctx.strokeStyle=p.hair;ctx.lineWidth=Math.max(1,1.4*f);ctx.setLineDash([4,4]);
      ctx.strokeRect(bx,y0,bw,plotH);ctx.restore();
      draw('chartLabel','缺失',cx,y0+plotH/2,labelSize,p.sub,'650','center',bw-3);
     }else segs.forEach(seg=>{
      if(seg.h<=0)return;
      researchPosterLayout.rounded(ctx,bx,seg.top,bw,Math.max(.1,seg.h-Math.min(.9,seg.h*.08)),
        Math.min(3*f,seg.h/2),seg.color);
      if(researchPosterLayout.mobilePosterActive(ctx))researchPosterChartLayout.posterStackSegmentValue(ctx,seg.value.toFixed(1)+'%',cx,seg.mid,bw,seg.h,'#fff');
       else if(seg.h>=labelSize+4&&bw>=37)
        draw('stackValue',seg.value.toFixed(1)+'%',cx,seg.mid+labelSize*.34,labelSize,'#fff','800','center',bw-3);
     });
     const label=researchPosterChartLayout.posterWeekLabel(periods[i],periods);
     if(mobile)researchPosterChartLayout.posterXAxisTick(ctx,label,cx,y1,axisLayout,p,Math.max(8,slot*.93));else draw('axis',label,cx,y1+axisBaselineOffset,subtitleSize,p.sub,'650','center',Math.max(8,slot*.93));
    });
   }
   drawPanel(panels[0],top);
   drawPanel(panels[1],top+panelH+gap);
   const legendY=top+panelH*2+gap*1.5+legendExtra,cellW=width/brands.length;
   brands.forEach((g,i)=>{
    const x=left+i*cellW,sw=Math.max(10,17*f);
    researchPosterLayout.rounded(ctx,x,legendY-sw*.72,sw,sw*.69,2,g.color);
    researchPosterChartLayout.posterCompactLegendText(ctx,g.label,x+sw+Math.max(3,5*f),legendY,p.ink,subtitleSize,'650','left',cellW-sw-6);
   });
   if(note)draw('chartNote',note,left,bottom-Math.max(4,7*f),subtitleSize,p.sub,'500','left',width);
  }

  function drawBrandContributionPair(ctx,chart,box,p,preview=false){
   const {left,right,top,bottom,width,height}=box,rows=chart.contributions||[],n=rows.length;
   if(!n||!researchPosterLayout.auditPlot(ctx,width,height,'品牌市场份额变化贡献',360,300))return;
   const f=Math.max(.52,Math.min(1.7,width/780,height/470)),font=23*f,small=15*f;
   const labelW=Math.min(width*.30,Math.max(110*f,width*.21)),x0=left+labelW+9*f,x1=right-27*f,mid=(x0+x1)/2;
   const cap=chart.scaleMax||2,step=chart.scaleStep||cap/2,x=v=>mid+v/cap*(x1-x0)/2;
   const mobile=!preview&&researchPosterLayout.mobilePosterActive(ctx),xLayout=mobile?researchPosterChartLayout.posterXAxisLayout(ctx,Array.from({length:2*Math.round(cap/step)+1},(_,i)=>String((i-Math.round(cap/step))*step))):null;
   const gridTop=top+48*f,gridBottom=bottom-(mobile?xLayout.height+researchPosterLayout.posterDp(4)+researchPosterLayout.MOBILE_POSTER_TYPE.axisTitle:39*f),rowH=(gridBottom-gridTop)/n;
   // Non-axis labels retain the existing UI typography; exported axes use the poster standard.
   const text=(role,ctx,value,x,y,size,color,weight='400',align='left',maxWidth=Infinity)=>researchPosterLayout.posterAudits.get(ctx)?.bodyTypography?researchPosterLayout.posterRoleFit(ctx,role,value,x,y,size,color,weight,align,maxWidth):crossAxisText(ctx,value,x,y,size,color,align,maxWidth,weight);
   const inColor='#4079D5',trackedColor='#10b981',outColor='#A5C1E8',positive='#dc3535',negative='#15956f';
   const expanded=!!chart.expanded;
   const fmt=v=>Number.isFinite(v)?v.toFixed(1)+'%':'—';
   const pp=v=>{if(!Number.isFinite(v))return '—';const d=Math.round(v*10)/10;return (d>0?'+':'')+d.toFixed(1)+' pp';};
   const tick=v=>{const d=Number(v.toFixed(5));return (d>0?'+':'')+d;};
   function line(a,b,c,d,color,w=1){ctx.save();ctx.strokeStyle=color;ctx.lineWidth=w*f;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke();ctx.restore();}
   function diamond(cx,cy,r){ctx.save();ctx.beginPath();ctx.moveTo(cx,cy-r);ctx.lineTo(cx+r,cy);ctx.lineTo(cx,cy+r);ctx.lineTo(cx-r,cy);ctx.closePath();ctx.fillStyle=p.ink;ctx.fill();ctx.lineWidth=1.7*f;ctx.strokeStyle=p.card||'#fff';ctx.stroke();ctx.restore();}
   const legendItems=expanded?[[inColor,'榜内贡献'],[trackedColor,'榜外已追踪'],[outColor,'纯未知榜外']]:[[inColor,'榜内贡献'],[outColor,'榜外贡献']];
   const legendStep=expanded?126*f:135*f,legendTotal=legendItems.length*legendStep+115*f;
   const legendY=top+18*f,legendStart=left+Math.max(0,(width-legendTotal)/2);
   legendItems.forEach(([color,label],i)=>{
    const lx=legendStart+i*legendStep;ctx.fillStyle=color;ctx.fillRect(lx,legendY-9*f,16*f,12*f);text('legend',ctx,label,lx+22*f,legendY,small,p.sub,'600');
   });
   const dx=legendStart+legendItems.length*legendStep+8*f;
   diamond(dx,legendY-3*f,7*f);text('legend',ctx,'总份额变化',dx+12*f,legendY,small,p.sub,'600');
   const ticks=Math.round(cap/step);
   for(let i=-ticks;i<=ticks;i++){const v=i*step,xx=x(v);line(xx,gridTop,xx,gridBottom,i===0?p.sub:p.hair,i===0?1.5:1);if(preview)text('axis',ctx,tick(v),xx,gridBottom+20*f,small,p.sub,'500','center',Math.max(25,(x1-x0)/(2*ticks+1)));else if(mobile)researchPosterChartLayout.posterXAxisTick(ctx,tick(v),xx,gridBottom,xLayout,p,Math.max(25,(x1-x0)/(2*ticks+1)));else researchPosterAxisText(ctx,tick(v),xx,gridBottom+20*f,'tick',p.sub,'center',Math.max(25,(x1-x0)/(2*ticks+1)),small);}
   if(preview)text('axisTitle',ctx,'百分点（pp）',right,gridBottom+36*f,small*.85,p.sub,'500','right');else researchPosterAxisText(ctx,'百分点（pp）',right,mobile?bottom:gridBottom+36*f,'title',p.sub,'right',Infinity,small*.85);
   rows.forEach((g,i)=>{
    const yy=gridTop+(i+.5)*rowH,barH=Math.min(31*f,rowH*.45),a=g.inside.delta,t=expanded?g.trackedOut?.delta:null,b=g.outside.delta,d=g.market.delta;
    ctx.fillStyle=g.color;ctx.fillRect(left+2*f,yy-16*f,4*f,32*f);
    text('chartLabel',ctx,g.label,left+13*f,yy-5*f,font,p.ink,'700','left',labelW-16*f);
    text('chartValue',ctx,fmt(g.market.a.value)+' → '+fmt(g.market.b.value),left+13*f,yy+15*f,small,p.sub,'500','left',labelW-16*f);
    const segReady=Number.isFinite(a)&&Number.isFinite(b)&&(!expanded||Number.isFinite(t));
    if(segReady){
     let pos=0,neg=0;
     const segs=expanded?[[a,inColor],[t,trackedColor],[b,outColor]]:[[a,inColor],[b,outColor]];
     for(const [v,color] of segs){
      const origin=v>=0?pos:neg,end=origin+v;if(v>=0)pos=end;else neg=end;
      if(v!==0){ctx.fillStyle=color;ctx.fillRect(Math.min(x(origin),x(end)),yy-barH/2,Math.abs(x(end)-x(origin)),barH);}
     }
     if(g.inside.status==='估算方向不确定'||g.outside.status==='估算方向不确定'||(expanded&&g.trackedOut?.status==='估算方向不确定')){
      text('chartLabel',ctx,'贡献方向不确定',mid,yy+barH/2+15*f,small*.85,p.sub,'500','center',x1-x0);
     }
    }else text('chartLabel',ctx,'贡献不可估算',mid,yy+barH/2+15*f,small,p.sub,'500','center',x1-x0);
    if(Number.isFinite(d)){
     const xx=x(d),r=Math.min(8*f,barH*.43),rounded=Math.round(d*10)/10;
     diamond(xx,yy,r);
     text('chartValue',ctx,pp(d),Math.max(x0+23*f,Math.min(x1-23*f,xx)),yy-barH/2-5*f,font*.85,researchPosterLayout.rounded>0?positive:researchPosterLayout.rounded<0?negative:p.sub,'700','center',75*f);
    }else text('chartLabel',ctx,'总变化缺失',mid,yy-barH/2-5*f,small,p.sub,'500','center',x1-x0);
   });
  }

  function drawDualBrandShareComparison(ctx,chart,box,p){
   const {left,right,top,bottom,width,height}=box,panels=chart.panels||[];
   if(panels.length!==3)return;
   const groups=window.BrandUtils.groups.filter(g=>g.id!=='other'),n=groups.length;
   if(!n||!researchPosterLayout.auditPlot(ctx,width,height,'双周品牌市场份额对比',650,400))return;
   const f=Math.max(.65,Math.min(1.5,width/1050,height/560)),font=18*f,small=15*f;
   const cap=chart.scaleMax||100,labelW=Math.max(68,104*f),gap=18*f;
   const mobile=researchPosterLayout.mobilePosterActive(ctx),xLayout=mobile?researchPosterChartLayout.posterXAxisLayout(ctx,[0,cap/2,cap].map(v=>v+'%')):null;
   const colW=(width-labelW-gap*2)/3,headY=top+60*f,gridTop=headY+18*f,gridBottom=bottom-(mobile?xLayout.height+researchPosterLayout.POSTER_SPACE.xs:38*f);
   const rowH=(gridBottom-gridTop)/n,rr=Math.min(6*f,rowH*.12);
   const positive='#dc3535',negative='#15956f',neutral=p.sub,baseColor='#9ca3af';
   const fmt=v=>Number.isFinite(v)?v.toFixed(1)+'%':'—';
   const pp=v=>{if(!Number.isFinite(v))return '—';const a=Math.round(v*10)/10;return (a>0?'+':'')+a.toFixed(1)+' pp';};
   function marker(x,y,color,hollow){ctx.save();ctx.beginPath();ctx.arc(x,y,rr,0,Math.PI*2);ctx.fillStyle=color;ctx.strokeStyle=color;ctx.lineWidth=2*f;if(hollow){ctx.fillStyle=p.card||'#ffffff';ctx.fill();ctx.stroke();}else ctx.fill();ctx.restore();}
   function line(xa,ya,xb,yb,color,dash=false,weight=2){ctx.save();ctx.strokeStyle=color;ctx.lineWidth=weight*f;if(dash)ctx.setLineDash([5*f,4*f]);ctx.beginPath();ctx.moveTo(xa,ya);ctx.lineTo(xb,yb);ctx.stroke();ctx.restore();}
   const legendX=left+width*.5-120*f;
   marker(legendX,top+16*f,baseColor,false);researchPosterChartLayout.posterCompactLegendText(ctx,chart.periods[0],legendX+12*f,top+21*f,p.sub,small,'600','left',Math.max(1,130*f));
   marker(legendX+145*f,top+16*f,p.ink,false);researchPosterChartLayout.posterCompactLegendText(ctx,chart.periods[1]+'（品牌色）',legendX+157*f,top+21*f,p.sub,small,'600','left',Math.max(20,right-legendX-157*f));
   groups.forEach((g,i)=>researchPosterLayout.posterRoleCanvas(ctx,'chartLabel',g.label,left+labelW-10*f,gridTop+i*rowH+rowH*.44,font,p.ink,'650','right',labelW-12*f));
   panels.forEach((panel,j)=>{
    const estimated=panel.key==='outside',x0=left+labelW+j*(colW+gap)+8*f,x1=x0+colW-16*f;
    const x=v=>x0+v/cap*(x1-x0);
    researchPosterLayout.posterRoleCanvas(ctx,'axisTitle',panel.title,(x0+x1)/2,headY,font,p.ink,'750','center',colW);
    for(const t of [0,cap/2,cap]){
     line(x(t),gridTop,x(t),gridBottom,p.hair,false,1);
     if(mobile)researchPosterChartLayout.posterXAxisTick(ctx,t+'%',x(t),gridBottom,xLayout,p,colW/3);else researchPosterLayout.posterRoleCanvas(ctx,'axis',t+'%',x(t),gridBottom+22*f,small,p.sub,'500','center',colW/3);
    }
    panel.series.forEach((d,i)=>{
     const yy=gridTop+i*rowH+rowH*.30,hasA=Number.isFinite(d.base),hasB=Number.isFinite(d.compare);
     if(estimated){
      for(const [lo,hi,color,offset] of [[d.baseLow,d.baseHigh,baseColor,-4*f],[d.compareLow,d.compareHigh,d.color,4*f]]){
       if(!Number.isFinite(lo)||!Number.isFinite(hi))continue;
       const y=yy+offset;
       line(x(lo),y,x(hi),y,color,false,1.25);
       line(x(lo),y-3*f,x(lo),y+3*f,color,false,1);
       line(x(hi),y-3*f,x(hi),y+3*f,color,false,1);
      }
     }
     if(hasA&&hasB)line(x(d.base),yy,x(d.compare),yy,d.color,estimated,2.5);
     if(hasA)marker(x(d.base),yy,baseColor,estimated);
     if(hasB)marker(x(d.compare),yy,d.color,estimated);
     const c=(x0+x1)/2,roundedDelta=Number.isFinite(d.delta)?Math.round(d.delta*10)/10:null;
     const uncertain=estimated&&d.deltaStatus==='估算方向不确定',deltaColor=uncertain||roundedDelta===null||roundedDelta===0?neutral:roundedDelta>0?positive:negative;
     researchPosterLayout.posterRoleCanvas(ctx,'chartValue',fmt(d.base)+' → '+fmt(d.compare),c,yy+rowH*.29,small,p.sub,'500','center',colW-4*f);
     researchPosterLayout.posterRoleCanvas(ctx,'chartValue',pp(d.delta)+(uncertain?' · 不确定':''),c,yy+rowH*.54,font,deltaColor,'700','center',colW-4*f);
    });
   });
  }

  function drawDualBrandFlow(ctx,chart,box,p,note=''){
   const {left,right,top,bottom,width,height}=box,panels=chart.panels||[];
   if(panels.length!==2||!chart.periods?.length)return;
   if(!researchPosterLayout.auditPlot(ctx,width,height,'TOP与全市场双流向图',380,380))return;
   const f=Math.min(1.1,width/960,height/990),textSize=Math.max(11,Math.min(19,17*f)),
         labelSize=Math.max(11,Math.min(20,18*f)),headingSize=Math.max(14,Math.min(26,23*f)),
         noteSize=Math.max(10,Math.min(17,15*f)),gap=Math.max(12,19*f),
         legendHeight=Math.max(32,38*f),noteHeight=note?Math.max(27,34*f):0,
         panelH=(height-legendHeight-noteHeight-gap*2)/2;
   if(panelH<160){researchPosterLayout.auditIssue(ctx,'双流向图空间不足，建议改用9:16或缩短标题与注释',true);return;}
   const fixedGroups=window.BrandUtils.groups.filter(g=>g.id!=='other');
   const fmt=v=>v.toFixed(1)+'%';
   function drawText(role,str,x,y,size,color=p.ink,weight='650',align='left',max=Infinity){
    researchPosterLayout.posterRoleFit(ctx,role,str,x,y,size,color,weight,align,max);
   }
   function drawOne(panel,boxY){
    const x=left,y=boxY,w=width,h=panelH;
    researchPosterLayout.rounded(ctx,x+1,y+1,w-2,h-2,Math.max(6,11*f),'#ffffff');
    ctx.save();ctx.strokeStyle=p.hair;ctx.lineWidth=Math.max(1,1.3*f);
    ctx.beginPath();ctx.roundRect(x+1,y+1,w-2,h-2,Math.max(6,11*f));ctx.stroke();ctx.restore();
    researchPosterLayout.rounded(ctx,x+Math.max(12,20*f),y+Math.max(10,14*f),Math.max(70,84*f),Math.max(22,29*f),16,'#3b82f6');
    drawText('axisTitle',panel.key==='top'?'TOP30':'全市场',x+Math.max(47,62*f),y+Math.max(28,34*f),labelSize,'#ffffff','800','center',Math.max(61,75*f));
    drawText('axisTitle',panel.title||'',x+Math.max(102,120*f),y+Math.max(29,35*f),headingSize,p.ink,'800','left',w-Math.max(130,155*f));
    drawText('chartLabel',panel.subtitle||'',x+Math.max(12,20*f),y+Math.max(54,67*f),noteSize,p.sub,'500','left',w-38);
    const labelW=Math.max(59,w*.092),barW=Math.min(240,w*.22),deltaW=Math.max(77,w*.108);
    const lx=x+labelW+Math.max(11,16*f),rx=x+w-deltaW-barW-Math.max(13,20*f),dx=rx+barW+Math.max(4,7*f);
    const yHead=y+Math.max(83,94*f),plotTop=yHead+Math.max(29,35*f),plotBottom=y+h-Math.max(14,22*f),plotH=plotBottom-plotTop;
    drawText('axisTitle','基准周',lx+barW/2,yHead,Math.max(12,17*f),p.ink,'750','center',barW+12);
    drawText('axis',chart.periods[0],lx+barW/2,yHead+Math.max(15,19*f),noteSize,p.sub,'600','center',barW+12);
    drawText('axisTitle','对比周',rx+barW/2,yHead,Math.max(12,17*f),p.ink,'750','center',barW+12);
    drawText('axis',chart.periods[1],rx+barW/2,yHead+Math.max(15,19*f),noteSize,p.sub,'600','center',barW+12);
    drawText('axisTitle','变化',dx+deltaW*.47,yHead,Math.max(12,17*f),p.ink,'750','center',deltaW-5);
    drawText('axisTitle','(pp)',dx+deltaW*.47,yHead+Math.max(15,19*f),noteSize,p.sub,'550','center',deltaW-5);
    if(panel.status!=='ok'){
     drawText('chartLabel',panel.message||'数据不完整，无法绘制',x+w/2,plotTop+plotH/2,headingSize,p.sub,'600','center',w-60);
     return;
    }
    const data=panel.series||[],diffs=data.map(row=>Math.round((row.compare-row.base)*10)/10);
    const maxUp=Math.max(0,...diffs),minDown=Math.min(0,...diffs);
    const segments=(field)=>{
     let cursor=plotBottom;
     return data.map(row=>{
      const val=row[field],length=Math.max(0,val/100*plotH);
      const seg={...row,v:val,top:cursor-length,bottom:cursor,h:length,mid:cursor-length/2};
      cursor-=length;return seg;
     });
    };
    const base=segments('base'),compare=segments('compare'),pathL=lx+barW,pathR=rx,
          c1=pathL+(pathR-pathL)*.43,c2=pathL+(pathR-pathL)*.57;
    base.forEach((a,i)=>{
     const b=compare[i];if(a.h<=0&&b.h<=0)return;
     ctx.save();ctx.globalAlpha=.18;ctx.fillStyle=a.color;
     ctx.beginPath();ctx.moveTo(pathL,a.top);ctx.bezierCurveTo(c1,a.top,c2,b.top,pathR,b.top);
     ctx.lineTo(pathR,b.bottom);ctx.bezierCurveTo(c2,b.bottom,c1,a.bottom,pathL,a.bottom);
     ctx.closePath();ctx.fill();ctx.restore();
    });
    base.forEach((a,i)=>{
     const b=compare[i],d=diffs[i],rise=maxUp>0&&d===maxUp,fall=minDown<0&&d===minDown,
           cy=b.mid,delta=(d>0?'+':'')+d.toFixed(1)+'pp';
     for(const [seg,bx] of [[a,lx],[b,rx]]){
      if(seg.h<=0)continue;
      researchPosterLayout.rounded(ctx,bx,seg.top,barW,Math.max(.1,seg.h-Math.min(1,seg.h*.09)),Math.min(6,seg.h/2),seg.color);
      if(researchPosterLayout.mobilePosterActive(ctx))researchPosterChartLayout.posterStackSegmentValue(ctx,fmt(seg.v),bx+barW/2,seg.mid,barW,seg.h,'#ffffff');else if(seg.h>=textSize+3)drawText('stackValue',fmt(seg.v),bx+barW/2,seg.mid+textSize*.34,textSize,'#ffffff','800','center',barW-6);
     }
     if(a.h>=labelSize+1)drawText('stackLabel',a.label,lx-Math.max(5,7*f),a.mid+labelSize*.34,labelSize,p.ink,'700','right',labelW-5);
     // Highlight ONLY the numerical change field: no shading or callouts on the bars.
     if(rise||fall){
      const bg=rise?'rgba(239,68,68,0.13)':'rgba(34,197,94,0.13)';
      researchPosterLayout.rounded(ctx,dx-2,cy-textSize*.82,Math.max(36,x+w-dx-7),textSize*1.55,Math.max(2,4*f),bg);
     }
     drawText('chartValue',delta,dx+Math.max(3,5*f),cy+textSize*.35,textSize,d>0?'#c93630':d<0?'#265a87':p.sub,'800','left',Math.max(24,x+w-dx-13));
    });
   }
   drawOne(panels[0],top);
   drawOne(panels[1],top+panelH+gap);
   const legendY=top+panelH*2+gap*1.5,cellW=width/fixedGroups.length;
   fixedGroups.forEach((g,i)=>{
    const xx=left+i*cellW;
    researchPosterLayout.rounded(ctx,xx,legendY-Math.max(8,11*f),Math.max(10,17*f),Math.max(9,11*f),2,g.color);
    researchPosterChartLayout.posterCompactLegendText(ctx,g.label,xx+Math.max(15,22*f),legendY,p.ink,noteSize,'650','left',cellW-Math.max(17,25*f));
   });
   if(note)drawText('chartNote',note,left,bottom-Math.max(4,7*f),noteSize,p.sub,'550','left',width);
  }

  function drawMobileCoverageLayers(ctx,chart,box,p){
   const {left,right,top,bottom,width}=box,n=chart.periods.length;
   if(!n)return;
   const labels=chart.lines.filter(l=>l.panel==='scale'),layers=chart.lines.filter(l=>l.panel==='layers');
   const upper={...chart,lines:labels},T=researchPosterLayout.MOBILE_POSTER_TYPE,titleH=researchPosterLayout.posterDp(17),gap=researchPosterLayout.posterDp(8),footerH=researchPosterChartLayout.posterWeekLayout(ctx,chart.periods).height+researchPosterLayout.POSTER_SPACE.xs;
   const legend1=[...labels,...(chart.bands||[]).map(b=>({...b,name:b.name||'区间范围',legendBand:true}))];
   researchPosterAxisText(ctx,'市场规模（万台）',left,top+T.label,'title',p.ink,'left',width);
   const upperTop=researchPosterChartLayout.posterLineLegend(ctx,legend1,{left,right,width,top:top+titleH,bottom},p)+researchPosterLayout.posterDp(4);
   // Measure the lower legend independently so both panels get equal plotting height.
   const lowerLegend=layers.map(l=>({...l,marker:null}));
   // Compute its exact wrapped-row height without leaving marks in the drawing.
   const scratch=document.createElement('canvas').getContext('2d');
   const lowerLegendH=researchPosterChartLayout.posterLineLegend(scratch,lowerLegend,{left:0,right:width,width,top:0},p);
   const plotH=(bottom-upperTop-titleH-gap-lowerLegendH-footerH-researchPosterLayout.posterDp(8))/2;
   if(plotH<researchPosterLayout.posterDp(32)){researchPosterLayout.auditIssue(ctx,'市场规模与销量分层绘图区不足，请精简图例或拆图',true);return;}
   const axis=namespace.chartCore.lineAxis(upper),pctTicks=SalesChartLayout.integerAxis(0,100).ticks;
   const x0=left+Math.max(researchPosterChartLayout.posterAxisGutter(ctx,axis.ticks),researchPosterChartLayout.posterAxisGutter(ctx,pctTicks,v=>v+'%')),x1=right-researchPosterLayout.posterDp(4),slot=(x1-x0)/n,x=i=>x0+(i+.5)*slot;
   if(!researchPosterLayout.auditPlot(ctx,x1-x0,plotH,'市场销量分层绘图区',250,96))return;
   const upperBottom=upperTop+plotH,scale=namespace.chartCore.lineScale(upper,{left:x0,right:x1,top:upperTop,bottom:upperBottom},axis);
   researchPosterChartLayout.posterYTicks(ctx,axis.ticks,scale.y,x0,x1,p);
   namespace.chartLines.canvasLine(ctx,upper,{...scale,x});
   const lowerTitleTop=upperBottom+gap;
   researchPosterAxisText(ctx,'市场销量分层（%）',left,lowerTitleTop+T.label,'title',p.ink,'left',width);
   const lowerTop=researchPosterChartLayout.posterLineLegend(ctx,lowerLegend,{left,right,width,top:lowerTitleTop+titleH,bottom},p)+researchPosterLayout.posterDp(4);
   const lowerBottom=lowerTop+plotH,yp=v=>lowerBottom-v/100*plotH;
   researchPosterChartLayout.posterYTicks(ctx,pctTicks,yp,x0,x1,p,v=>v+'%');
   const bw=Math.min(slot*.63,researchPosterLayout.posterDp(25));let count=0;
   chart.periods.forEach((_,i)=>{
    if(!layers.length||!layers.every(l=>Number.isFinite(l.values[i])))return;
    count++;let accumulated=0;
    layers.forEach((l,j)=>{const v=l.values[i];ctx.save();ctx.fillStyle=l.color;ctx.globalAlpha=j===layers.length-1?.65:1;ctx.fillRect(x(i)-bw/2,yp(accumulated+v),bw,yp(accumulated)-yp(accumulated+v));ctx.restore();accumulated+=v;});
   });
   if(!count)researchPosterLayout.posterRoleFit(ctx,'chartLabel','无可行市场区间，分层暂不绘制',(x0+x1)/2,(lowerTop+lowerBottom)/2,T.value,p.sub,'500','center',x1-x0);
   researchPosterChartLayout.posterWeekTicks(ctx,chart.periods,x,lowerBottom,left,right,p);
  }

  function drawCoverageLayers(ctx,chart,box,p,preview=false){
   if(!preview&&researchPosterLayout.mobilePosterActive(ctx))return drawMobileCoverageLayers(ctx,chart,box,p);
   const {left,right,top,bottom,width,height}=box,n=chart.periods.length;
   if(!n)return;
   const f=Math.max(.65,Math.min(1.25,width/850,height/750)),font=(preview?13:18)*f,head=(preview?17:23)*f;
   const x0=left+Math.max(44,62*f),x1=right-22*f,plotW=x1-x0,slot=plotW/n,x=i=>x0+(i+.5)*slot;
   const panelH=(height-18*f)/2,secondTop=top+panelH+18*f;
   const labels=chart.lines.filter(l=>l.panel==='scale'),layers=chart.lines.filter(l=>l.panel==='layers');
   const upper={...chart,lines:labels},topY=top+head+28*f,bottomY=top+panelH-33*f;
   const lowerY=secondTop+head+28*f,lowerBottom=bottom-33*f;
   if(!researchPosterLayout.auditPlot(ctx,plotW,Math.min(bottomY-topY,lowerBottom-lowerY),'市场规模与销量分层绘图区',250,110))return;
   crossAxisText(ctx,'市场规模（万台）',left,top+head,head,p.ink,'left',width,'600');
   const bandItems=(chart.bands||[]).length?['区间范围']:[];
   const legend=[...labels.map(l=>({name:l.name,color:l.color})),...bandItems.map(name=>({name,color:'#a78bfa',band:true}))];
   legend.forEach((l,i)=>{const lx=left+i*width/legend.length,ly=top+head+15*f;ctx.save();ctx.fillStyle=l.color;ctx.globalAlpha=l.band?.25:1;ctx.fillRect(lx,ly-7*f,13*f,5*f);ctx.restore();crossAxisText(ctx,l.name,lx+18*f,ly,font,p.sub,'left',width/legend.length-21*f);});
   const scale=namespace.chartCore.lineScale(upper,{left:x0,right:x1,top:topY,bottom:bottomY});
   const y=scale.y;
   for(const v of scale.axis.ticks){const yy=y(v);crossRule(ctx,x0,yy,x1,yy,p.hair);if(preview)crossAxisText(ctx,v,x0-8*f,yy+4*f,font,p.sub,'right',x0-left-9*f);else researchPosterAxisText(ctx,v,x0-8*f,yy+4*f,'tick',p.sub,'right',x0-left-9*f,font);}
   namespace.chartLines.canvasLine(ctx,upper,{...scale,x});
   crossPeriodTicks(ctx,chart.periods,x,bottomY+font+7*f,plotW,font,p,preview);
   crossAxisText(ctx,'市场销量分层（%）',left,secondTop+head,head,p.ink,'left',width,'600');
   layers.forEach((l,i)=>{const lx=left+i*width/layers.length,ly=secondTop+head+15*f;ctx.save();ctx.fillStyle=l.color;ctx.globalAlpha=i===layers.length-1?.65:1;ctx.fillRect(lx,ly-8*f,13*f,8*f);ctx.restore();crossAxisText(ctx,l.name,lx+18*f,ly,font,p.sub,'left',width/layers.length-21*f);});
   const yp=v=>lowerBottom-v/100*(lowerBottom-lowerY);
   for(const v of SalesChartLayout.integerAxis(0,100).ticks){const yy=yp(v);crossRule(ctx,x0,yy,x1,yy,p.hair);if(preview)crossAxisText(ctx,v+'%',x0-8*f,yy+4*f,font,p.sub,'right',x0-left-9*f);else researchPosterAxisText(ctx,v+'%',x0-8*f,yy+4*f,'tick',p.sub,'right',x0-left-9*f,font);}
   const bw=Math.min(slot*.63,76*f);
   let count=0;
   chart.periods.forEach((_,i)=>{
    if(!layers.length||!layers.every(l=>Number.isFinite(l.values[i])))return;
    count++;let accumulated=0;
    layers.forEach((l,j)=>{const v=l.values[i];ctx.save();ctx.fillStyle=l.color;ctx.globalAlpha=j===layers.length-1?.65:1;ctx.fillRect(x(i)-bw/2,yp(accumulated+v),bw,yp(accumulated)-yp(accumulated+v));ctx.restore();accumulated+=v;});
   });
   if(!count)crossAxisText(ctx,'无可行市场区间，分层暂不绘制',x0+plotW/2,(lowerY+lowerBottom)/2,font,p.sub,'center',plotW-8*f);
   crossPeriodTicks(ctx,chart.periods,x,lowerBottom+font+7*f,plotW,font,p,preview);
  }

  function drawBrandCompetitionHeatmap(ctx,chart,box,p,preview=false){
   const {left,right,top,bottom,width,height}=box,n=chart.periods.length,lines=chart.lines;
   if(!n||!lines.length)return;
   const f=Math.max(.65,Math.min(1.35,width/800,height/400)),font=(preview?13:17)*f;
   const x0=left+Math.max(72,82*f),x1=right-8*f,y0=top+43*f,y1=bottom-62*f;
   const slot=(x1-x0)/n,rowH=Math.min(60*f,(y1-y0)/lines.length);
   if(!researchPosterLayout.auditPlot(ctx,x1-x0,y1-y0,'品牌竞争热力图绘图区',240,125))return;
   const peak=lines.reduce((m,l)=>l.values.reduce((a,v)=>Number.isFinite(v)?Math.max(a,Math.abs(v)):a,m),0);
   const cap=Math.max(.1,Math.ceil(peak*10)/10);
   const color=v=>{
    const neutral=[241,245,249],target=v>=0?[185,28,28]:[29,78,216],t=Math.min(1,Math.abs(v)/cap);
    return 'rgb('+neutral.map((c,i)=>Math.round(c+(target[i]-c)*t)).join(',')+')';
   };
   const fmt=v=>{const rounded=Math.round(v*10)/10;return (researchPosterLayout.rounded>0?'+':'')+researchPosterLayout.rounded.toFixed(1);};
   const labelStep=Math.max(1,Math.ceil(52*f/slot));
   researchPosterLayout.posterRoleCanvas(ctx,'axisTitle','全市场份额环比变化（pp）',left,top+font,font,p.ink,'600','left',width);
   chart.periods.forEach((period,i)=>{
    if(i%labelStep!==0&&i!==n-1)return;
    if(i!==n-1&&n-1-i<labelStep*.7)return;
    const label=researchPosterChartLayout.posterWeekLabel(period,chart.periods);
    researchPosterLayout.posterRoleCanvas(ctx,'axis',label,x0+(i+.5)*slot,y0-10*f,font,p.sub,'500','center',Math.max(slot,slot*labelStep)-3);
   });
   lines.forEach((l,j)=>{
    const y=y0+j*rowH;
    researchPosterLayout.posterRoleCanvas(ctx,'chartLabel',l.name,x0-9*f,y+rowH/2+font*.32,font,p.ink,'600','right',x0-left-12*f);
    l.values.forEach((v,i)=>{
     const valid=Number.isFinite(v),x=x0+i*slot,gap=Math.min(3*f,slot*.12);
     researchPosterLayout.rounded(ctx,x+gap/2,y+gap/2,slot-gap,rowH-gap,3*f,valid?color(v):'#d1d5db');
     const label=valid?fmt(v):'—',ink=valid&&Math.abs(v)/cap>.66?'#ffffff':'#17263c';
     if(slot>=15*f)researchPosterLayout.posterRoleCanvas(ctx,'chartValue',label,x+slot/2,y+rowH/2+font*.32,font,ink,'600','center',Math.max(1,slot-gap-4));
    });
   });
   const legendW=Math.min(width*.48,300*f),lx=left+(width-legendW)/2,ly=y0+rowH*lines.length+15*f;
   const gradient=ctx.createLinearGradient(lx,ly,lx+legendW,ly);
   gradient.addColorStop(0,color(-cap));gradient.addColorStop(.5,color(0));gradient.addColorStop(1,color(cap));
   ctx.fillStyle=gradient;ctx.fillRect(lx,ly,legendW,9*f);
   researchPosterLayout.posterRoleCanvas(ctx,'legend','−'+cap.toFixed(1),lx,ly+24*f,font,p.sub,'500','center');
   researchPosterLayout.posterRoleCanvas(ctx,'legend','0',lx+legendW/2,ly+24*f,font,p.sub,'500','center');
   researchPosterLayout.posterRoleCanvas(ctx,'legend','+'+cap.toFixed(1),lx+legendW,ly+24*f,font,p.sub,'500','center');
   researchPosterLayout.posterRoleCanvas(ctx,'legend','蓝：下跌',left,ly+9*f,font,p.sub,'500','left',Math.max(1,lx-left-8*f));
   researchPosterLayout.posterRoleCanvas(ctx,'legend','红：上涨',right,ly+9*f,font,p.sub,'500','right',Math.max(1,right-lx-legendW-8*f));
   researchPosterLayout.posterRoleCanvas(ctx,'legend','— 缺失或不可比较',right,ly+24*f,font,p.sub,'500','right',Math.max(1,right-lx-legendW-8*f));
  }

  function drawBrandGrowth(ctx,chart,box,p,preview=false){
   const {left,right,top,bottom,width,height}=box,n=chart.periods.length;
   if(!n)return;
   const groups=window.BrandUtils.groups.filter(g=>g.id!=='other');
   const f=Math.max(.6,Math.min(1.2,width/850,height/760)),font=(preview?12:17)*f,head=(preview?17:23)*f;
   const gap=preview?18*f:researchPosterLayout.posterDp(6),entries=[['榜内环比','#64748b','bar'],['榜外环比','#64748b','light'],['品牌总销量环比',p.ink,'line']];
   const legendH=preview?35*f:researchPosterChartLayout.posterLineLegend(ctx,entries.map(([name,color,role])=>({name,color,legendBand:role==='light',marker:role==='line'?'○':null})),box,p)-top;
   const cellW=(width-gap)/2,cellH=(height-legendH-gap*2)/3;
   if(!researchPosterLayout.auditPlot(ctx,cellW-45*f,cellH-head-35*f,'六品牌增长贡献子图',120,68))return;
   const peak=chart.lines.reduce((m,l)=>l.values.reduce((a,v)=>Number.isFinite(v)?Math.max(a,Math.abs(v)):a,m),1);
   const {high:cap,ticks:yTicks}=SalesChartLayout.integerAxis(-peak,peak);
   if(preview)entries.forEach(([label,color,role],i)=>{const lx=left+i*width/3,ly=top+font;ctx.save();ctx.fillStyle=color;ctx.globalAlpha=role==='light'?.34:1;if(role==='line')crossRule(ctx,lx,ly-4*f,lx+18*f,ly-4*f,color,2*f);else ctx.fillRect(lx,ly-9*f,16*f,10*f);ctx.restore();crossAxisText(ctx,label,lx+22*f,ly,font,p.sub,'left',width/3-24*f);});
   groups.forEach((g,j)=>{
    const lines=chart.lines.filter(l=>l.brandKey===g.key),listed=lines.find(l=>l.role==='listed'),tail=lines.find(l=>l.role==='tail'),total=lines.find(l=>l.role==='total');
    const xx=left+(j%2)*(cellW+gap),yy=top+legendH+Math.floor(j/2)*(cellH+gap);
    if(!researchPosterLayout.posterAudits.get(ctx)?.bodyTypography)crossAxisText(ctx,g.label,xx,yy+head,head,p.ink,'left',cellW*.6,'600');else researchPosterLayout.posterRoleFit(ctx,'axisTitle',g.label,xx,yy+head,head,p.ink,'600','left',cellW*.6);
    if(preview)crossAxisText(ctx,'万台',xx+cellW,yy+head,font,p.sub,'right',cellW*.3);else researchPosterAxisText(ctx,'万台',xx+cellW,yy+head,'title',p.sub,'right',cellW*.3,font);
    const ticks=yTicks;
     const x0=xx+(preview?Math.max(29,40*f):researchPosterChartLayout.posterAxisGutter(ctx,ticks)),x1=xx+cellW-(preview?6*f:researchPosterLayout.posterDp(2)),y0=yy+(preview?head+10*f:researchPosterLayout.posterDp(17)),y1=yy+cellH-(preview?font+10*f:(j>=4?researchPosterChartLayout.posterWeekLayout(ctx,chart.periods).height+researchPosterLayout.POSTER_SPACE.xs:researchPosterLayout.posterDp(5))),slot=(x1-x0)/n,bw=Math.min(slot*.28,18*f),x=i=>x0+(i+.5)*slot,y=v=>y1-(v+cap)/(2*cap)*(y1-y0);
     if(!preview&&(x1<=x0||y1-y0<researchPosterLayout.posterDp(16))){researchPosterLayout.auditIssue(ctx,'品牌增长子图空间不足，请减少安全区或拆图',true);return;}
    if(preview){for(const v of ticks){const ypos=y(v);crossRule(ctx,x0,ypos,x1,ypos,v===0?p.sub:p.hair,v===0?1.3:1);crossAxisText(ctx,Number(v.toPrecision(8)),x0-5*f,ypos+4*f,font,p.sub,'right',x0-xx-6*f);}}
     else researchPosterChartLayout.posterYTicks(ctx,ticks,y,x0,x1,p);
    if(!listed||!tail||!total)return;
    for(let i=0;i<n;i++)for(const [l,offset,alpha] of [[listed,-bw*.55,1],[tail,bw*.55,.34]]){
     const v=l.values[i];if(!Number.isFinite(v)||v===0)continue;ctx.save();ctx.fillStyle=g.color;ctx.globalAlpha=alpha;ctx.fillRect(x(i)+offset-bw/2,Math.min(y(v),y(0)),bw,Math.abs(y(v)-y(0)));ctx.restore();
    }
    namespace.chartLines.canvasLine(ctx,{periods:chart.periods,lines:[{...total,color:p.ink,marker:'○'}]},{x,y});
    if(!lines.some(l=>l.values.some(Number.isFinite))){if(researchPosterLayout.posterAudits.get(ctx)?.bodyTypography)researchPosterLayout.posterRoleFit(ctx,'chartLabel','无相邻有效周',(x0+x1)/2,(y0+y1)/2,font,p.sub,'500','center',x1-x0-4*f);else crossAxisText(ctx,'无相邻有效周',(x0+x1)/2,(y0+y1)/2,font,p.sub,'center',x1-x0-4*f);}
    if(preview)crossPeriodTicks(ctx,chart.periods,x,y1+font+5*f,x1-x0,font,p,true);else if(j>=4)researchPosterChartLayout.posterWeekTicks(ctx,chart.periods,x,y1,xx,xx+cellW,p,3);
   });
  }

  namespace.chartMarket = Object.freeze({
    crossAxisText, crossRule, crossPeriodTicks, drawDualBrandFlowMulti, drawBrandContributionPair,
    drawDualBrandShareComparison, drawDualBrandFlow, drawMobileCoverageLayers, drawCoverageLayers,
    drawBrandCompetitionHeatmap, drawBrandGrowth

  });
})(window);
