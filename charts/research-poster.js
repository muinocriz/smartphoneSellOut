(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const { drawDataCard, posterRule } = namespace.posterFrame;
  const salesPosterLayout = namespace.posterLayout;
  const salesPosterChartLayout = namespace.posterChartLayout;

  function drawTrackerTrendPoster(ctx,p,s,box){
   const {left,right,top,bottom,width,height}=box,chart=s.chart,n=chart.periods.length,lines=chart.lines,count=lines.length,kind=chart.kind;
   const rankOnly=kind==='trackerRank',matrix=kind==='trackerMatrix',both=kind==='trackerBoth';
   const rankLines=both?chart.rankLines:lines;
   const ranks=rankLines.flatMap(l=>l.values.filter(Number.isFinite));
   const min=ranks.length?Math.min(...ranks):0,max=ranks.length?Math.max(...ranks):0,span=max-min;
   const notes=String(s.chartNote??'').split(/\r?\n/).filter(v=>v.trim());
   const noteHeight=notes.length?notes.length*24+8:0;
   const note=()=>notes.forEach((v,i)=>salesPosterLayout.posterRoleFit(ctx,'chartNote',v,left,bottom-8-(notes.length-1-i)*24,19,p.sub,'550','left',width));
   if(!n||!count)return;
   if(matrix){
    const labelW=Math.min(width*.31,210),cw=(width-labelW)/n,ch=Math.min(56,(height-42-noteHeight)/count);
    if(cw<20||ch<20){salesPosterLayout.auditIssue(ctx,'排名矩阵过密，请缩短区间、减少机型或使用9:16图卡',true);return;}
    chart.periods.forEach((v,i)=>salesPosterLayout.posterRoleFit(ctx,'axis',salesPosterChartLayout.posterWeekLabel(v,chart.periods),left+labelW+(i+.5)*cw,top+23,Math.min(18,cw*.45),p.sub,'400','center',cw-3));
    lines.forEach((l,j)=>{
     const y=top+34+j*ch;
     salesPosterLayout.posterRoleFit(ctx,'chartLabel',l.name,left+labelW-9,y+ch*.64,Math.min(22,ch*.52),p.ink,'650','right',labelW-12);
     l.values.forEach((v,i)=>{
      const valid=Number.isFinite(v),x=left+labelW+i*cw;
      const color=!valid?'#eef1f5':v===1?'#164e87':v<=3?'#327ab5':v<=5?'#83b6dc':v<=10?'#c6ddf0':'#e8f0f8';
      salesPosterLayout.rounded(ctx,x+2,y+2,cw-4,ch-4,3,color);
      salesPosterLayout.posterRoleFit(ctx,'chartValue',valid?String(v):l.statuses?.[i]==='榜单缺失'?'×':'—',x+cw/2,y+ch*.66,Math.min(23,ch*.56,cw*.53),valid&&v<=3?'#fff':'#334155','700','center',cw-6);
     });
    });
    note();return;
   }
   const legendBottom=salesPosterChartLayout.posterLineLegend(ctx,lines,box,p);
   const plotTop=legendBottom,plotBottom=bottom-noteHeight,axisBottom=(salesPosterChartLayout.posterWeekLayout(ctx,chart.periods).height+salesPosterLayout.POSTER_SPACE.xs),titleH=Math.max(salesPosterLayout.posterDp(19),salesPosterLayout.MOBILE_POSTER_TYPE.axisTitle+salesPosterLayout.posterDp(6)),gap=both?salesPosterLayout.posterDp(8):0;
   const plotH=(plotBottom-plotTop-axisBottom-gap-titleH*(both?2:1))/(both?2:1);
   if(plotH<salesPosterLayout.posterDp(30)){salesPosterLayout.auditIssue(ctx,'机型追踪绘图区不足，请减少图例或拆分图卡',true);return;}
   const salesAxis=rankOnly?null:ResearchCharts.lineAxis(chart);
   const rankAxis=chart.rankLogY?SalesChartLayout.logAxis(ranks,{rank:true}):ResearchCharts.rankAxis(ranks.length?min:1,ranks.length?max:1);
   const gutter=Math.max(salesAxis?salesPosterChartLayout.posterAxisGutter(ctx,salesAxis.ticks):0,both||rankOnly?salesPosterChartLayout.posterAxisGutter(ctx,rankAxis.ticks):0),x0=left+gutter,x1=right-salesPosterLayout.posterDp(4);
   if(!salesPosterLayout.auditPlot(ctx,x1-x0,plotH,'机型追踪绘图区',260,95))return;
   function plot(isRank,yStart,showWeeks){
    const y0=yStart+titleH,y1=y0+plotH,series=isRank?rankLines:lines;
    const axis=isRank?rankAxis:salesAxis;
    const scale=isRank?{x:i=>n===1?(x0+x1)/2:x0+i*(x1-x0)/(n-1),y:v=>y0+axis.ratio(v)*(y1-y0)}:ResearchCharts.lineScale(chart,{left:x0,right:x1,top:y0,bottom:y1},axis);
    const title=isRank?'原始榜单排名':(chart.salesLabel||'销量走势')+' / 万台';
    researchPosterAxisText(ctx,title+((isRank?chart.rankLogY:chart.logY)?' · 对数':''),x0,y0-salesPosterLayout.posterDp(5),'title',p.ink,'left',x1-x0);
    const empty=isRank&&!ranks.length?'无原始排名记录':!isRank&&axis.hasValues===false?'无正销量记录':'';
    if(empty){salesPosterLayout.posterRoleFit(ctx,'chartLabel',empty,(x0+x1)/2,(y0+y1)/2,salesPosterLayout.MOBILE_POSTER_TYPE.value,p.sub,'500','center',x1-x0);}
    else{salesPosterChartLayout.posterYTicks(ctx,axis.ticks,scale.y,x0,x1,p);ResearchCharts.canvasLine(ctx,{...chart,lines:series},scale);}
    if(showWeeks)salesPosterChartLayout.posterWeekTicks(ctx,chart.periods,scale.x,y1,left,right,p);
   }
   if(both){plot(false,plotTop,false);plot(true,plotTop+titleH+plotH+gap,true);}else plot(rankOnly,plotTop,true);
   note();
  }

  function drawResearchPosterContent(ctx,L,p,s){
   if(!s)return;
   const {cardX,cardWidth,bodyTop,bodyBottom,bodyHeight}=L;
   drawDataCard(ctx,cardX,bodyTop,cardWidth,bodyHeight,p);
   const inset=salesPosterLayout.POSTER_SPACE.md,left=cardX+inset,right=cardX+cardWidth-inset,start=bodyTop+inset,bottom=bodyBottom-inset;
   drawResearchChartContent(ctx,p,s,{left,right,top:start,bottom,width:right-left,height:bottom-start});
  }

  function drawPosterRibbon(ctx,chart,box,p){
   const {left,right,top,bottom,width}=box,{periods,lines,unit,limit}=chart,T=salesPosterLayout.MOBILE_POSTER_TYPE,S=salesPosterLayout.POSTER_SPACE,sz=salesPosterLayout.posterTypeSize('chartValue',T.value),label=salesPosterLayout.posterTypeSize('stackLabel',T.label),pct=unit==='%';
   if(periods.length!==2||!lines.length||!lines.every(l=>l.values.slice(0,2).length===2&&l.values.slice(0,2).every(v=>Number.isFinite(v)&&v>=0))){salesPosterLayout.auditIssue(ctx,'双周流向图数据不完整',true);return;}
   const fmt=v=>v.toFixed(1)+(pct?'%':'');
   const change=(a,b)=>{const d=b-a;return (d>=.05?'+':'')+(Math.abs(d)<.05?'0.0':d.toFixed(1))+(pct?'pp':'万台');};
   const measure=(v,font=sz,weight='600')=>salesPosterLayout.posterRoleMeasure(ctx,'axis',v,font,weight).width;
   const weeks=periods.map(v=>salesPosterChartLayout.posterWeekLabel(v,periods));
   const nw=Math.max(...lines.map(l=>salesPosterLayout.posterRoleMeasure(ctx,'stackLabel',l.name,label,'550').width)),dw=Math.max(salesPosterLayout.posterRoleMeasure(ctx,'axisTitle','变化',sz,'500').width,...lines.map(l=>salesPosterLayout.posterRoleMeasure(ctx,'chartValue',change(l.values[0],l.values[1]),sz,'600').width));
   const bw=Math.max(salesPosterLayout.posterDp(44),...lines.flatMap(l=>l.values.slice(0,2).map(v=>salesPosterChartLayout.posterStackValueMetrics(ctx,fmt(v)).width+2*S.xs)),...weeks.map(v=>measure(v)+S.xs),...(PosterTypography.has('axisTitle')?['基准周','对比周'].map(v=>salesPosterLayout.posterRoleMeasure(ctx,'axisTitle',v,sz,'500').width+S.xs):[]));
   const lx=left+nw+S.xs,rx=right-dw-S.xs-bw,L=lx+bw,R=rx,y0=top+salesPosterLayout.posterDp(pct?36:52),y1=bottom,plotH=y1-y0;
   const max=Math.max(1,...[0,1].map(i=>lines.reduce((sum,l)=>sum+l.values[i],0))),cap=SalesChartLayout.integerAxis(0,limit||max).high;
   if(R-L<salesPosterLayout.posterDp(8)||plotH<=0){salesPosterLayout.auditIssue(ctx,'双周流向图空间不足，请精简文案或调整安全区',true);return;}
   const segments=i=>{let y=y1;return lines.map(l=>{const v=l.values[i],h=v/cap*plotH,seg={v,h,top:y-h,bottom:y,mid:y-h/2,color:l.color,name:l.name};y-=h;return seg;});};
   const base=segments(0),comp=segments(1),pitch=Math.max(label,sz)+salesPosterLayout.posterDp(3);
   const place=segs=>{const order=segs.map((v,i)=>({i,y:v.mid})).sort((a,b)=>a.y-b.y);if(order.length*pitch>plotH)return null;order.forEach((v,i)=>v.y=Math.max(y0+pitch/2,v.y,i?order[i-1].y+pitch:-Infinity));for(let i=order.length-1;i>=0;i--)order[i].y=Math.min(order[i].y,i===order.length-1?y1-pitch/2:order[i+1].y-pitch);return Object.fromEntries(order.map(v=>[v.i,v.y]));};
   const ay=place(base),by=place(comp);
   if(!ay||!by){salesPosterLayout.auditIssue(ctx,'双周流向图标签过密，无法保留完整数值，请减少分组或拆图',true);return;}
   for(const [x,h,w] of [[lx,'基准周',weeks[0]],[rx,'对比周',weeks[1]]]){salesPosterLayout.posterRoleFit(ctx,'axisTitle',h,x+bw/2,top+salesPosterLayout.posterTypeSize('axisTitle',sz),sz,p.sub,'500','center',bw);salesPosterLayout.posterRoleFit(ctx,'axis',w,x+bw/2,top+salesPosterLayout.posterDp(28),sz,p.ink,'600','center',bw);}
   salesPosterLayout.posterRoleFit(ctx,'axisTitle','变化',right,top+salesPosterLayout.posterDp(28),sz,p.sub,'500','right',dw);
   if(!pct)salesPosterLayout.posterRoleFit(ctx,'axisTitle','共同销量轴 · 峰值 '+cap.toFixed(1)+' 万台',left,y0-S.xs,sz,p.sub,'500','left',width);
   const c1=L+(R-L)*.45,c2=L+(R-L)*.55;
   base.forEach((s,i)=>{const t=comp[i];ctx.save();ctx.fillStyle=s.color;ctx.globalAlpha=.20;ctx.beginPath();ctx.moveTo(L,s.top);ctx.bezierCurveTo(c1,s.top,c2,t.top,R,t.top);ctx.lineTo(R,t.bottom);ctx.bezierCurveTo(c2,t.bottom,c1,s.bottom,L,s.bottom);ctx.closePath();ctx.fill();ctx.restore();for(const [seg,x] of [[s,lx],[t,rx]])if(seg.h>0)salesPosterLayout.rounded(ctx,x,seg.top,bw,Math.max(0,seg.h-Math.min(1,seg.h*.08)),salesPosterLayout.posterDp(2),seg.color);});
   const ink=color=>{const m=/^#([0-9a-f]{6})$/i.exec(color||'');if(!m)return '#17263c';const rgb=m[1].match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]>.179?'#000000':'#ffffff';};
   function lead(x1,y1,x2,y2){ctx.save();ctx.strokeStyle=p.sub;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.restore();}
   base.forEach((s,i)=>{
    const t=comp[i],d=t.v-s.v;
    if(Math.abs(ay[i]-s.mid)>2)lead(lx-S.xs/2,ay[i],lx,s.mid);
    if(Math.abs(by[i]-t.mid)>2)lead(rx+bw,t.mid,rx+bw+S.xs/2,by[i]);
    salesPosterLayout.posterRoleFit(ctx,'stackLabel',s.name,lx-S.xs,ay[i]+label*.32,label,p.ink,'550','right',nw);
    salesPosterLayout.posterRoleFit(ctx,'chartValue',change(s.v,t.v),right,by[i]+sz*.32,sz,d>=.05?'#b72f2a':d<=-.05?'#265a87':p.sub,'600','right',dw);
    for(const [seg,x,y,side] of [[s,lx,ay[i],1],[t,rx,by[i],-1]]){
     const val=fmt(seg.v),fits=seg.h>=pitch&&Math.abs(y-seg.mid)<=Math.max(0,(seg.h-pitch)/2);
     if(fits&&salesPosterChartLayout.posterStackValueFits(ctx,val,bw,seg.h)){salesPosterChartLayout.posterStackValueText(ctx,val,x+bw/2,y,ink(seg.color));continue;}
     // Prefer an outside callout in the ribbon, falling back to an opaque label in its column.
     const w=salesPosterChartLayout.posterStackValueMetrics(ctx,val).width+S.xs,external=R-L>=2*(w+S.xs),cx=external?(side===1?L+S.xs+w/2:R-S.xs-w/2):x+bw/2;
     lead(side===1?x+bw:x,seg.mid,external?cx-side*w/2:cx+side*w/2,y);
     salesPosterLayout.rounded(ctx,cx-w/2,y-pitch/2,w,pitch,salesPosterLayout.posterDp(2),'#ffffff');
     salesPosterChartLayout.posterStackValueText(ctx,val,cx,y,p.ink);
     salesPosterLayout.auditIssue(ctx,'部分较小色块使用引导标注，已保留原始占比与数值');
    }
   });
  }

  function drawResearchChartContent(ctx,p,s,box){
   const {left,right,top:start,bottom,width}=box;
   const caption=salesPosterLayout.MOBILE_POSTER_TYPE.caption,notes=salesPosterLayout.posterRoleWrap(ctx,'chartNote',s.chartNote,width,caption,'400');
   const noteBlock=salesPosterLayout.posterRoleBlock(ctx,'chartNote',notes,caption,'400',0),noteHeight=notes.length?noteBlock.height+salesPosterLayout.POSTER_SPACE.xs:0,chartBottom=bottom-noteHeight;
   const chartBox={left,right,top:start,bottom:chartBottom,width,height:chartBottom-start};
   const drawNotes=()=>notes.forEach((line,i)=>salesPosterLayout.posterCaption(ctx,line,left,chartBottom+salesPosterLayout.POSTER_SPACE.xs+noteBlock.y+i*noteBlock.step,p.sub,'left',width));
   if(notes.length>6)salesPosterLayout.auditIssue(ctx,'图表内附注超过6行，建议精简');
   if(!salesPosterLayout.auditPlot(ctx,width,chartBox.height,'研究图表内容区',360,230))return;
   if(['trackerBoth','trackerRank','trackerMatrix'].includes(s.chart?.kind)){drawTrackerTrendPoster(ctx,p,{...s,chartNote:''},chartBox);drawNotes();return;}
   if(s.chart?.kind==='boardFlow'){ResearchCharts.canvasBoardFlow(ctx,s.chart,chartBox,p);drawNotes();return;}
   if(s.chart?.kind==='coverageLayers'){drawCoverageLayers(ctx,s.chart,chartBox,p);drawNotes();return;}
   if(s.chart?.kind==='brandContributionPair'){drawBrandContributionPair(ctx,s.chart,chartBox,p);drawNotes();return;}
   if(s.chart?.kind==='dualBrandShareComparison'){drawDualBrandShareComparison(ctx,s.chart,chartBox,p);drawNotes();return;}
   if(s.chart?.kind==='brandCompetitionHeatmap'){drawBrandCompetitionHeatmap(ctx,s.chart,chartBox,p);drawNotes();return;}
   if(s.chart?.kind==='brandGrowth'){drawBrandGrowth(ctx,s.chart,chartBox,p);drawNotes();return;}
   if(s.chart?.kind==='generationDualAxis'){drawGenerationDualAxis(ctx,s.chart,chartBox,p);drawNotes();return;}
   if(s.chart?.kind==='heatmap'){drawResearchHeatmap(ctx,s.chart,chartBox,p,'');drawNotes();return;}
   if(s.chart?.kind==='dualBrandFlowMulti'){drawDualBrandFlowMulti(ctx,s.chart,chartBox,p,'');drawNotes();return;}
    if(s.chart?.kind==='dualBrandFlow'){drawDualBrandFlow(ctx,s.chart,chartBox,p,'');drawNotes();return;}
   if(s.chart?.kind==='brandRibbon'){drawPosterRibbon(ctx,s.chart,chartBox,p);drawNotes();return;}
   if(s.chart?.kind==='brandStack'){drawBrandComposition(ctx,s.chart,chartBox,p,'');drawNotes();return;}
   if(s.chart?.kind==='bars'||s.chart?.kind==='scatter'||s.chart?.kind==='lifecycleQuadrant'){drawHeadStaticPoster(ctx,p,{...s,chartNote:''},chartBox);drawNotes();return;}
   if(s.chart){
    const {periods,lines,unit}=s.chart,n=periods.length,bands=s.chart.bands||[],legendItems=[...lines.map(l=>({...l,legendBand:false})),...bands.map(b=>({...b,legendBand:true}))],count=legendItems.length;
    const legendBottom=salesPosterChartLayout.posterLineLegend(ctx,legendItems,chartBox,p);
      const y0=legendBottom+Math.max(salesPosterLayout.posterDp(19),salesPosterLayout.MOBILE_POSTER_TYPE.axisTitle+salesPosterLayout.posterDp(6)),y1=chartBottom-(salesPosterChartLayout.posterWeekLayout(ctx,periods).height+salesPosterLayout.POSTER_SPACE.xs),axis=ResearchCharts.lineAxis(s.chart);
      const x0=left+salesPosterChartLayout.posterAxisGutter(ctx,axis.ticks),x1=right-salesPosterLayout.posterDp(4);
      if(!salesPosterLayout.auditPlot(ctx,x1-x0,y1-y0,'折线图绘图区',260,220))return;
      const scale=ResearchCharts.lineScale(s.chart,{left:x0,right:x1,top:y0,bottom:y1},axis),{x,y}=scale;
      researchPosterAxisText(ctx,unit+(s.chart.logY?' · 对数':''),x0,y0-salesPosterLayout.posterDp(5),'title',p.sub,'left',x1-x0);
      salesPosterChartLayout.posterYTicks(ctx,axis.ticks,y,x0,x1,p);
      salesPosterChartLayout.posterWeekTicks(ctx,periods,x,y1,left,right,p);
      ResearchCharts.canvasLine(ctx,s.chart,scale);
    drawNotes();
   }else if(s.table){
    const rows=s.table.rows,isLife=s.key==='lifecycle';
    const indices=isLife?[0,2,5,6,7,10]:[0,1,2,3,7],labels=isLife?['机型','W1','累计','W4/W1','W8/W1','试行评级']:['机型','观测周','最长连续','末周连续','上榜合计/万台'];
    const widths=(isLife?[.26,.11,.13,.13,.13,.24]:[.36,.14,.14,.14,.22]).map(f=>f*width),headY=start+salesPosterLayout.posterTypeSize('tableHead',23);
    let off=left;labels.forEach((label,i)=>{salesPosterLayout.posterRoleFit(ctx,'tableHead',label,off+(i?widths[i]-8:0),headY,22,p.sub,'650',i?'right':'left',widths[i]-12);off+=widths[i];});
    const maxRows=Math.min(10,rows.length),step=Math.min(78,(chartBottom-headY-22)/Math.max(1,maxRows));
    if(!salesPosterLayout.auditPlot(ctx,width,step,'研究表格行',360,32))return;
    if(step<Math.max(17,salesPosterLayout.posterTypeSize('tableBody',0)*1.2)){salesPosterLayout.auditIssue(ctx,'研究表格行过小，无法完整显示',true);return;}
    rows.slice(0,maxRows).forEach((row,i)=>{const yy=headY+(i+1)*step;let xx=left;posterRule(ctx,left,right,yy+Math.min(10,step*.18),p);indices.forEach((k,j)=>{salesPosterLayout.posterRoleFit(ctx,'tableBody',row[k]??'',xx+(j?widths[j]-8:0),yy,Math.min(24,step*.57),p.ink,j?'600':'700',j?'right':'left',widths[j]-12);xx+=widths[j];});});
    drawNotes();
   }
  }

  namespace.researchPoster = Object.freeze({
    drawTrackerTrendPoster, drawResearchPosterContent, drawPosterRibbon, drawResearchChartContent
  });
})(window);
