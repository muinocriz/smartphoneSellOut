(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const {
    COLORS, RESEARCH_POSTER_AXIS, bandRuns, lineAxis, lineScale, points, researchPosterAxisText,
    svgMarker
  } = namespace.chartCore;
  const researchPosterLayout = namespace.posterLayout;
  const researchPosterChartLayout = namespace.posterChartLayout;

  function svgLine(host,legend,chart,label,precision=2){
    const n=chart.periods.length;if(!n||!chart.lines.length)return;
    const axis=lineAxis(chart);
    const L=chart.logY?Math.max(56,...axis.ticks.map(tick=>String(tick).length*7+10)):56;
    const W=Math.max(720,n*48+110),H=310,R=W-55,T=25,B=265;
    const scale=lineScale(chart,{left:L,right:R,top:T,bottom:B},axis),{x,y}=scale;
    const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    let content='<text x="'+L+'" y="13" font-size="11" fill="currentColor">'+esc((chart.unit??'')+(chart.logY?' · 对数':''))+'</text>';
    for(const tick of axis.ticks){
     const yy=y(tick);
     content+='<line x1="'+L+'" x2="'+R+'" y1="'+yy+'" y2="'+yy+'" stroke="currentColor" opacity=".14"/><text x="'+(L-8)+'" y="'+(yy+4)+'" text-anchor="end" fill="currentColor" font-size="11">'+tick+'</text>';
    }
    if(axis.hasValues===false)content+='<text x="'+(L+R)/2+'" y="'+(T+B)/2+'" text-anchor="middle" fill="currentColor" font-size="13">当前区间无正销量记录</text>';
    const stride=Math.max(1,Math.ceil(n/15));chart.periods.forEach((w,i)=>{if(i%stride===0||i===n-1)content+='<text x="'+x(i)+'" y="'+(B+20)+'" text-anchor="middle" fill="currentColor" font-size="10">'+esc(w)+'</text>';});
    for(const band of chart.bands||[])for(const run of bandRuns(chart,band)){
     const color=esc(band.color||'#7c3aed'),alpha=Number.isFinite(band.opacity)?Math.max(0,Math.min(1,band.opacity)):.18;
     if(run.length===1){
      const i=run[0];
      content+='<rect x="'+(x(i)-5)+'" y="'+y(band.upper[i])+'" width="10" height="'+(y(band.lower[i])-y(band.upper[i]))+'" fill="'+color+'" opacity="'+alpha+'"/>';
     }else{
      const upper=run.map((i,j)=>(j?'L':'M')+x(i)+','+y(band.upper[i])).join(' ');
      const lower=[...run].reverse().map(i=>'L'+x(i)+','+y(band.lower[i])).join(' ');
      content+='<path d="'+upper+' '+lower+' Z" fill="'+color+'" opacity="'+alpha+'"/>';
     }
    }
    points(chart,scale,p=>{const color=esc(p.color);if(p.previous)content+='<line x1="'+p.previous.x+'" y1="'+p.previous.y+'" x2="'+p.x+'" y2="'+p.y+'" stroke="'+color+'" stroke-width="2.5" '+(p.previous.dashed?'stroke-dasharray="6 4"':'')+'/>';
     content+=svgMarker(p.marker,p.x,p.y,4.5,color,p.estimated,'<title>'+esc(p.name+' · '+p.period+' · '+p.value.toFixed(precision)+' '+chart.unit+(p.estimated?'（含插补）':''))+'</title>');
    });
    if(chart.alerts&&chart.lines[1])chart.alerts.forEach((level,i)=>{
     const value=chart.lines[1].values[i];
     if(!level||!Number.isFinite(value))return;
     const color=level==='persistent'?'#b91c1c':'#c2410c';
     content+='<circle cx="'+x(i)+'" cy="'+y(value)+'" r="9" stroke="'+color+'" stroke-width="2" fill="none"><title>'+
      esc(chart.periods[i]+' · '+(chart.alertReasons?.[i]||'自动一致性警告'))+'</title></circle>';
    });
    chart.lines.forEach((l,i)=>{const span=document.createElement('span');span.style.color=l.color||COLORS[i%COLORS.length];span.textContent=(l.marker||'●')+' '+l.name;legend.append(span);});
    for(const band of chart.bands||[]){const span=document.createElement('span');span.style.color=band.color||'#7c3aed';span.textContent='▰ '+(band.name||'情景区间');legend.append(span);}
    if(chart.alerts?.some(Boolean)){const span=document.createElement('span');span.style.color='#c2410c';span.textContent='◉ 异常标记（详情见下表）';legend.append(span);}

    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('role','img');svg.setAttribute('aria-label',label);svg.style.cssText='width:100%;min-width:560px';svg.innerHTML=content;host.append(svg);
   }

  function canvasLine(ctx,chart,scale){
    for(const band of chart.bands||[])for(const run of bandRuns(chart,band)){
     ctx.save();ctx.fillStyle=band.color||'#7c3aed';ctx.globalAlpha=Number.isFinite(band.opacity)?Math.max(0,Math.min(1,band.opacity)):.18;
     if(run.length===1){
      const i=run[0];ctx.fillRect(scale.x(i)-6,scale.y(band.upper[i]),12,scale.y(band.lower[i])-scale.y(band.upper[i]));
     }else{
      ctx.beginPath();
      run.forEach((i,j)=>j?ctx.lineTo(scale.x(i),scale.y(band.upper[i])):ctx.moveTo(scale.x(i),scale.y(band.upper[i])));
      [...run].reverse().forEach(i=>ctx.lineTo(scale.x(i),scale.y(band.lower[i])));
      ctx.closePath();ctx.fill();
     }
     ctx.restore();
    }
    points(chart,scale,p=>{if(p.previous){ctx.save();ctx.strokeStyle=p.color;ctx.lineWidth=researchPosterLayout.mobilePosterActive(ctx)?researchPosterLayout.MOBILE_POSTER_TYPE.line:4;ctx.setLineDash(p.previous.dashed?[11,8]:[]);ctx.beginPath();ctx.moveTo(p.previous.x,p.previous.y);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.restore();}
     researchPosterLayout.canvasMarker(ctx,p.marker,p.x,p.y,researchPosterLayout.mobilePosterActive(ctx)?(chart.periods.length>35?researchPosterLayout.posterDp(1.2):researchPosterLayout.MOBILE_POSTER_TYPE.marker):(chart.periods.length>35?3.5:5),p.color,p.estimated);
    });
    if(chart.alerts&&chart.lines[1])chart.alerts.forEach((level,i)=>{
     const v=chart.lines[1].values[i];
     if(!level||!Number.isFinite(v))return;
     ctx.save();ctx.strokeStyle=level==='persistent'?'#b91c1c':'#c2410c';ctx.lineWidth=2.5;
     ctx.beginPath();ctx.arc(scale.x(i),scale.y(v),11,0,Math.PI*2);ctx.stroke();ctx.restore();
    });
   }

  function drawGenerationDualAxis(ctx,chart,box,p,preview=false){
   const {left,right,top,bottom,width,height}=box,{periods,lines}=chart;
   if(!periods.length||lines.length!==2)return;
   const [volume,rate]=lines,n=periods.length;
   const barColor=volume.color||'#2563eb',rateColor=rate.color||'#7c3aed';
   const f=Math.max(.65,Math.min(1.4,width/780,height/466));
   const font=preview?14*f:36;
   // Live previews keep UI typography; posters and direct PNG use shared axis typography.
   const axis=preview?{title:12,tick:12,period:12,titleWeight:'400',tickWeight:'400'}:RESEARCH_POSTER_AXIS;
   const axisFont=getComputedStyle(document.body).getPropertyValue('--ui-font-body').trim()||'system-ui,-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif';
   const axisText=(value,x,y,role,color,align,maxWidth)=>{
    if(!preview)return researchPosterAxisText(ctx,value,x,y,role,color,align,maxWidth);
    const size=axis[role],weight=role==='title'?axis.titleWeight:axis.tickWeight;
    const str=String(value??'');ctx.save();
    ctx.font=weight+' '+size+'px '+axisFont;
    const measured=ctx.measureText(str).width;
    if(measured>maxWidth&&maxWidth>0)ctx.font=weight+' '+Math.max(1,size*maxWidth/measured)+'px '+axisFont;
    ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='alphabetic';
    if(maxWidth>0)ctx.fillText(str,x,y);
    ctx.restore();
   };
   const legendStep=Math.max(22,30*f),legendY=top+font+3;
   const legendBottom=preview?top+legendStep:researchPosterChartLayout.posterLineLegend(ctx,[{...volume,color:barColor},{...rate,color:rateColor,marker:'○'}],box,p);
   const y0=legendBottom+Math.max(axis.title+14,31*f),y1=bottom-(preview?Math.max(axis.period+14,36*f):researchPosterChartLayout.posterWeekLayout(ctx,periods).height+researchPosterLayout.POSTER_SPACE.xs);
   const volumeAxis=SalesChartLayout.integerAxis(0,Math.max(1,...volume.values.filter(Number.isFinite)));
   const rateTicks=SalesChartLayout.integerAxis(0,100).ticks;
   const previewRateTicks=[...rateTicks,50].sort((a,b)=>a-b);
   const x0=left+(preview?Math.max(45,62*f):researchPosterChartLayout.posterAxisGutter(ctx,volumeAxis.ticks)),x1=right-(preview?Math.max(47,61*f):researchPosterChartLayout.posterAxisGutter(ctx,rateTicks,v=>v+'%'));
   if(!researchPosterLayout.auditPlot(ctx,x1-x0,y1-y0,'代际替代双轴绘图区',260,150))return;
   const slot=(x1-x0)/n,bw=Math.min(slot*.62,76*f);
   if(bw<3){researchPosterLayout.auditIssue(ctx,'代际替代图周次过多，柱宽不足',true);return;}
   const {high:cap,ticks:volumeTicks}=volumeAxis,plotH=y1-y0;
   const x=i=>x0+(i+.5)*slot,y=v=>y1-v/cap*plotH,yp=v=>y1-v/100*plotH;
   const text=(v,a,b,size,color=p.sub,weight='550',align='left',maxWidth=width)=>researchPosterLayout.posterFitText(ctx,String(v),a,b,size,color,weight,align,maxWidth);
   const rule=(a,b,c,d,color,lw=1,dash=[])=>{ctx.save();ctx.strokeStyle=color;ctx.lineWidth=lw;ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke();ctx.restore();};
   // Use the same typography, spacing and theme tokens as other research posters.
   const half=width/2;
   if(preview){
   ctx.fillStyle=barColor;ctx.fillRect(left,legendY-font*.75,16*f,9*f);
   text(volume.name,left+22*f,legendY,font,p.ink,'600','left',half-26*f);
   const lx=left+half;
   rule(lx,legendY-font*.4,lx+20*f,legendY-font*.4,rateColor,2.5*f);
   researchPosterLayout.canvasMarker(ctx,'○',lx+10*f,legendY-font*.4,3.5*f,rateColor);
   text(rate.name,lx+26*f,legendY,font,p.ink,'600','left',half-28*f);
   }
   axisText('合计周增量 / 万台',x0,y0-12,'title',p.sub,'left',(x1-x0)/2);
   axisText('替代率 / %',x1,y0-12,'title',p.sub,'right',(x1-x0)/2);
   for(const v of preview?volumeTicks:researchPosterChartLayout.posterSpacedTicks(volumeTicks,y,ctx)){
    const yy=y(v),fraction=v/cap;
    if(![.5,.8].some(ref=>Math.abs(fraction-ref)<1e-9))rule(x0,yy,x1,yy,p.hair,preview?1.2*f:researchPosterLayout.posterDp(researchPosterLayout.POSTER_DESIGN.chart.grid));
    if(preview)axisText(Number(v.toPrecision(12)),x0-10,yy+5,'tick',p.sub,'right',x0-left-12);
    else researchPosterChartLayout.posterYAxisTick(ctx,researchPosterChartLayout.posterAxisLabel(v),x0,yy,p);
   }
   for(const v of preview?previewRateTicks:researchPosterChartLayout.posterSpacedTicks(rateTicks,yp,ctx,v=>v+'%')){
    if(preview)axisText(v+'%',x1+10,yp(v)+5,'tick',p.sub,'left',right-x1-12);
    else researchPosterChartLayout.posterYAxisTick(ctx,v+'%',x1,yp(v),p,'left');
   }
   rule(x0,y0,x0,y1,p.hair,1.2*f);
   rule(x1,y0,x1,y1,p.hair,1.2*f);
   periods.forEach((period,i)=>{
    const v=volume.values[i];
    if(Number.isFinite(v)&&v>0){
     ctx.save();ctx.fillStyle=barColor;ctx.globalAlpha=volume.imputed?.[i] ? .55 : 1;
     ctx.fillRect(x(i)-bw/2,y(v),bw,y1-y(v));ctx.restore();
    }
   });
   // No reference labels or legend entries: the right-axis ticks suffice.
   for(const v of [50,80])rule(x0,yp(v),x1,yp(v),v===80?p.accent:p.sub,1.5*f,[6*f,5*f]);
   rate.values.forEach((v,i)=>{
    if(!Number.isFinite(v))return;
    if(i>0&&Number.isFinite(rate.values[i-1]))rule(x(i-1),yp(rate.values[i-1]),x(i),yp(v),rateColor,preview?2.8*f:researchPosterLayout.MOBILE_POSTER_TYPE.line,rate.imputed?.[i]||rate.imputed?.[i-1]?[7*f,5*f]:[]);
   });
   rate.values.forEach((v,i)=>{
    if(Number.isFinite(v))researchPosterLayout.canvasMarker(ctx,'○',x(i),yp(v),Math.min(preview?4.4*f:researchPosterLayout.MOBILE_POSTER_TYPE.marker,slot*.23),rateColor,!!rate.imputed?.[i]);
   });
   if(!preview){researchPosterChartLayout.posterWeekTicks(ctx,periods,x,y1,left,right,p);return;}
   const tickCount=Math.max(2,Math.floor((x1-x0)/Math.max(76*f,axis.period*4.8))),stride=Math.max(1,Math.ceil((n-1)/(tickCount-1)));
   periods.forEach((period,i)=>{
    if(i===0||i===n-1||(i%stride===0&&n-1-i>=stride*.65))
     axisText(period,x(i),y1+axis.period+8,'period',p.sub,'center',Math.min(Math.max(104*f,axis.period*5.8),slot*stride*.95));
   });
  }

  namespace.chartLines = Object.freeze({
    svgLine, canvasLine, drawGenerationDualAxis
  });
})(window);
