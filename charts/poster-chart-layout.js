(function (root) {
  'use strict';
  const namespace = root.SalesResearch || (root.SalesResearch = {});
  const {
    CJK_FONT, MOBILE_POSTER_TYPE, NUM_FONT, POSTER_DESIGN, auditIssue, canvasMarker,
    mobilePosterActive, posterAudits, posterDp, posterFitText, posterFont
  } = namespace.posterLayout;

  function posterWeekLabel(period,periods){
   const text=String(period);
   return /^\d{4}-W\d{2}$/.test(text)&&periods.every(v=>/^\d{4}-W\d{2}$/.test(String(v))&&String(v).slice(0,4)===text.slice(0,4))?text.slice(5):text;
  }
  // Fixed font axis labels: adjust the ticks and gutter rather than individual font sizes.
  function posterAxisLabel(v){return String(Number(v.toPrecision(12)));}
  // Reserve the full glyph extents (including marker height), not just a gap between baselines.
  function posterAxisLegendDistance(ctx,axisLabels,axisSize,legendLabels,legendSize,symbolRise=0,axisWeight=POSTER_DESIGN.weight.axis,legendWeight=POSTER_DESIGN.weight.legend){
   let descent=axisSize*.25,ascent=legendSize;
   ctx.save();
   for(const label of axisLabels){ctx.font=posterFont(ctx,axisSize,axisWeight,posterAxisFont(label),'axis');descent=Math.max(descent,ctx.measureText(String(label??'')).actualBoundingBoxDescent||0);}
   for(const label of legendLabels){ctx.font=posterFont(ctx,legendSize,legendWeight,CJK_FONT,'legend');ascent=Math.max(ascent,ctx.measureText(String(label??'')).actualBoundingBoxAscent||0);}
   ctx.restore();
   return descent+posterAxisGap('axisLegendGap')+Math.max(ascent,symbolRise);
  }
  // All calendar/numeric tick labels use the same explicit font, including W38 and 2026-W46.
  function posterAxisFont(value){return /^[\x20-\x7e\u2212\u2013\u2014\uff05]+$/.test(String(value??''))?NUM_FONT:CJK_FONT;}
  // Axis spacing is measured from visible glyphs, not the alphabetic baseline.
  function posterAxisGap(key){return posterDp(PosterTypography.spacing(key,POSTER_DESIGN.chart[key]));}
  function posterAxisMetrics(ctx,value,size=MOBILE_POSTER_TYPE.axis,align='left'){
   ctx.save();ctx.font=posterFont(ctx,size,POSTER_DESIGN.weight.axis,posterAxisFont(value),'axis');ctx.textAlign=align;ctx.textBaseline='alphabetic';
   const m=ctx.measureText(String(value??''));ctx.restore();
   return {width:m.width,ascent:Math.max(0,m.actualBoundingBoxAscent??size*.8),descent:Math.max(0,m.actualBoundingBoxDescent??size*.2),left:m.actualBoundingBoxLeft??(align==='right'?m.width:0),right:m.actualBoundingBoxRight??(align==='right'?0:m.width)};
  }
  function posterAxisMeasure(ctx,value,size=MOBILE_POSTER_TYPE.axis){return posterAxisMetrics(ctx,value,size).width;}
  function posterXAxisLayout(ctx,labels,size=MOBILE_POSTER_TYPE.axis){
   const metrics=labels.map(v=>posterAxisMetrics(ctx,v,size));
   const ascent=Math.max(0,...metrics.map(m=>m.ascent)),descent=Math.max(0,...metrics.map(m=>m.descent));
   const baseline=posterAxisGap('xAxisGap')+ascent;
   return {baseline,height:baseline+descent,ascent,descent};
  }
  function posterWeekLayout(ctx,periods){return posterXAxisLayout(ctx,periods.map(v=>posterWeekLabel(v,periods)));}
  function posterXAxisTick(ctx,value,x,axisY,layout,p,maxWidth=Infinity,size=MOBILE_POSTER_TYPE.axis){
   posterAxisText(ctx,value,x,axisY+layout.baseline,p.sub,'center',maxWidth,size);
  }
  function posterYAxisTick(ctx,value,axisX,y,p,align='right',size=MOBILE_POSTER_TYPE.axis){
   const m=posterAxisMetrics(ctx,value,size,align),gap=posterAxisGap('yAxisGap');
   const x=align==='right'?axisX-gap-m.right:axisX+gap+m.left;
   posterAxisText(ctx,value,x,y+(m.ascent-m.descent)/2,p.sub,align,Infinity,size);
  }
  function posterAxisText(ctx,value,x,y,color,align='left',maxWidth=Infinity,size=MOBILE_POSTER_TYPE.axis){
   const str=String(value??''),w=posterAxisMeasure(ctx,str,size),fit=w>maxWidth?size*maxWidth/w:size;
   if(!Number.isFinite(fit)||fit<=0){auditIssue(ctx,'坐标轴文字区域无有效宽度',true);return;}
   if(fit<MOBILE_POSTER_TYPE.axis)auditIssue(ctx,'局部坐标轴空间不足，刻度文字字号已缩小');
   ctx.save();ctx.font=posterFont(ctx,fit,POSTER_DESIGN.weight.axis,posterAxisFont(str),'axis');if(PosterTypography.hasAny()){const m=ctx.measureText(str);PosterTypography.auditText(ctx,x,y,m.width,m.actualBoundingBoxAscent??fit*.8,m.actualBoundingBoxDescent??fit*.2,align,'axis');}ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='alphabetic';if(PosterTypography.visible('axis'))ctx.fillText(str,x,y);ctx.restore();
  }
  function posterAxisGutter(ctx,ticks,format=posterAxisLabel){
   return Math.max(0,...ticks.map(v=>{const m=posterAxisMetrics(ctx,format(v));return Math.max(m.width,m.left+m.right); }))+posterAxisGap('yAxisGap');
  }
  function posterSpacedTicks(ticks,y,ctx,format=posterAxisLabel){
   const metrics=ticks.map(v=>posterAxisMetrics(ctx,format(v))),gap=Math.max(MOBILE_POSTER_TYPE.axis,...metrics.map(m=>m.ascent+m.descent))+posterDp(POSTER_DESIGN.chart.axisGap),ordered=[...new Set(ticks)].sort((a,b)=>y(a)-y(b)),result=[];
   for(const v of ordered){
    if(!result.length||Math.abs(y(v)-y(result[result.length-1]))>=gap)result.push(v);
    else if(v===ordered[ordered.length-1]&&result.length>1&&Math.abs(y(v)-y(result[result.length-2]))>=gap)result[result.length-1]=v;
   }
   return result;
  }
  function posterYTicks(ctx,ticks,y,x0,x1,p,format=posterAxisLabel){
   for(const v of posterSpacedTicks(ticks,y,ctx,format)){
    const yy=y(v);ctx.save();ctx.strokeStyle=p.isDark?(v===0?p.axisLine:p.gridLine):p.hair;ctx.lineWidth=posterDp(POSTER_DESIGN.chart.grid);ctx.beginPath();ctx.moveTo(x0,yy);ctx.lineTo(x1,yy);ctx.stroke();ctx.restore();
    posterYAxisTick(ctx,format(v),x0,yy,p);
   }
  }
  function posterWeekTicks(ctx,periods,x,axisY,left,right,p,maxCount=POSTER_DESIGN.chart.maxWeekTicks){
   if(!periods.length)return;
   const labels=periods.map(v=>posterWeekLabel(v,periods)),size=MOBILE_POSTER_TYPE.axis,n=labels.length,gap=posterDp(POSTER_DESIGN.chart.axisGap),layout=posterXAxisLayout(ctx,labels,size);
   const items=labels.map((label,i)=>{const w=posterAxisMeasure(ctx,label,size);return {label,w,x:Math.max(left+w/2,Math.min(right-w/2,x(i)))};});
   const dates=periods.map(period=>{
    const match=/^(\d{4})-W(\d{2})$/.exec(period);
    return match?root.IsoSalesWeek.isoWeekMonday(+match[1],+match[2]):null;
   });
   const continuous=dates.every((t,i)=>t!=null&&(!i||t-dates[i-1]===604800000));
   let selected=[];
   for(let count=Math.min(maxCount,n);count>=1;count--){
    // Prefer uniform ISO intervals ending at the latest available observation.
    const step=Math.ceil((n-1)/Math.max(1,count-1));
    const ids=count===1?[n-1]:continuous
     ?Array.from({length:Math.floor((n-1)/step)+1},(_,i)=>n-1-i*step).reverse()
     :Array.from({length:count},(_,i)=>Math.round(i*(n-1)/(count-1)));
    const chosen=ids.map(i=>items[i]);
    if(chosen.every((v,i)=>v.w<=right-left&&(!i||v.x-v.w/2>=chosen[i-1].x+chosen[i-1].w/2+gap))){selected=chosen;break;}
   }
   if(!selected.length){auditIssue(ctx,'横轴周次空间不足，请调整安全区');return;}
   selected.forEach(v=>posterXAxisTick(ctx,v.label,v.x,axisY,layout,p));
  }
  function posterLegendWrap(ctx,value,width,size){
   const lines=[];
   for(const raw of String(value??'').split(/\r?\n/)){
    let line='';
    const tokens=raw.match(/[A-Za-z0-9][A-Za-z0-9._/-]*|[ \t]+|[^\r\n]/gu)||[];
    for(const token of tokens){
     if(!line&&/^\s+$/.test(token))continue;
     if(line&&posterLegendMeasure(ctx,line+token,size)>width){if(line.trim())lines.push(line.trim());line=token.trimStart();}
     else line+=token;
    }
    if(line.trim())lines.push(line.trim());
   }
   return lines;
  }
  function posterLegendMeasure(ctx,value,size=MOBILE_POSTER_TYPE.legend){ctx.save();ctx.font=posterFont(ctx,size,POSTER_DESIGN.weight.legend,CJK_FONT,'legend');const w=ctx.measureText(String(value??'')).width;ctx.restore();return w;}
  function posterLegendText(ctx,value,x,y,p){
   const audit=posterAudits.get(ctx),old=audit?.minTextSize;
   if(audit)audit.minTextSize=MOBILE_POSTER_TYPE.legend;
   try{ctx.save();ctx.font=posterFont(ctx,MOBILE_POSTER_TYPE.legend,POSTER_DESIGN.weight.legend,CJK_FONT,'legend');if(PosterTypography.hasAny()){const m=ctx.measureText(String(value??''));PosterTypography.auditText(ctx,x,y,m.width,m.actualBoundingBoxAscent??MOBILE_POSTER_TYPE.legend*.8,m.actualBoundingBoxDescent??MOBILE_POSTER_TYPE.legend*.2,'left','legend');}ctx.fillStyle=p.ink;ctx.textAlign='left';ctx.textBaseline='alphabetic';if(PosterTypography.visible('legend'))ctx.fillText(String(value??''),x,y);ctx.restore();}
   finally{if(audit){if(old===undefined)delete audit.minTextSize;else audit.minTextSize=old;}}
  }
  function posterCompactLegendText(ctx,value,x,y,color,previewSize,previewWeight='600',align='left',width=Infinity){
   if(!mobilePosterActive(ctx))return posterFitText(ctx,value,x,y,previewSize,color,previewWeight,align,width);
   const str=String(value??''),size=MOBILE_POSTER_TYPE.legend,w=posterLegendMeasure(ctx,str,size),fit=w>width?size*width/w:size;
   if(!Number.isFinite(fit)||fit<=0){auditIssue(ctx,'图例文字区域无有效宽度',true);return;}
   if(fit<size)auditIssue(ctx,'局部图例空间不足，图例文字字号已缩小');
   ctx.save();ctx.font=posterFont(ctx,fit,POSTER_DESIGN.weight.legend,CJK_FONT,'legend');if(PosterTypography.hasAny()){const m=ctx.measureText(str);PosterTypography.auditText(ctx,x,y,m.width,m.actualBoundingBoxAscent??fit*.8,m.actualBoundingBoxDescent??fit*.2,align,'legend');}ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='alphabetic';if(PosterTypography.visible('legend'))ctx.fillText(str,x,y);ctx.restore();
  }
  function posterLegendLayout(ctx,items,left,width){
   const size=MOBILE_POSTER_TYPE.legend,step=Math.max(posterDp(POSTER_DESIGN.chart.legendLine),size*1.4),symbol=posterDp(8),prefix=symbol+posterDp(4),itemGap=posterDp(8);
   const colors=['#2563eb','#ea580c','#059669','#9333ea','#db2777','#0891b2','#92400e','#64748b','#be123c','#4d7c0f','#0369a1','#7c3aed'];
   const rows=[];let row=[],used=0;
   for(const [i,l] of items.entries()){
    const text=String(l.name??''),w=posterLegendMeasure(ctx,text,size);
    const wrapped=w<=width-prefix&&!/[\r\n]/.test(text)?[text]:posterLegendWrap(ctx,text,width-prefix,size);
    const itemW=prefix+Math.max(0,...wrapped.map(v=>posterLegendMeasure(ctx,v,size)));
    if(itemW>width){auditIssue(ctx,'图例完整英文词或机型名称超出可用宽度，请调整安全区',true);return null;}
    if(row.length&&used+itemGap+itemW>width){rows.push(row);row=[];used=0;}
    if(row.length)used+=itemGap;
    row.push({...l,color:l.color||colors[i%colors.length],wrapped,x:left+used});used+=itemW;
   }
   if(row.length)rows.push(row);
   const height=rows.reduce((sum,row)=>sum+Math.max(1,...row.map(l=>l.wrapped.length))*step,0);
   return {rows,height,size,step,symbol,prefix};
  }
  function drawPosterLegend(ctx,layout,top,p,swatches=false){
   const {rows,size,step,symbol,prefix}=layout,T=MOBILE_POSTER_TYPE;
   let yy=top;
   for(const group of rows){
    for(const l of group){
     if(!PosterTypography.visible('legend'))continue;
     const x=l.x,base=yy+size,mid=base-size*.33;
     if(swatches){ctx.fillStyle=l.color;ctx.fillRect(x,mid-posterDp(3),symbol,posterDp(6));}
     else if(l.legendBand){ctx.save();ctx.fillStyle=l.color;ctx.globalAlpha=.45;ctx.fillRect(x,mid-posterDp(2),symbol,posterDp(4));ctx.restore();}
     else if(l.marker)canvasMarker(ctx,l.marker,x+symbol/2,mid,T.marker,l.color);
     else {ctx.fillStyle=l.color;ctx.fillRect(x,mid-T.line/2,symbol,T.line);}
     l.wrapped.forEach((v,k)=>posterLegendText(ctx,v,x+prefix,base+k*step,p));
    }
    yy+=Math.max(1,...group.map(l=>l.wrapped.length))*step;
   }
  }
  function posterLineLegend(ctx,items,box,p){
   const {left,top,bottom,width}=box,layout=posterLegendLayout(ctx,items,left,width);
   if(!layout)return bottom??top;
   if(Number.isFinite(bottom)&&top+layout.height+posterDp(52)>bottom){auditIssue(ctx,'图例占用空间过多，请减少机型或拆分图卡',true);return bottom;}
   drawPosterLegend(ctx,layout,top,p);
   return top+layout.height+(layout.rows.length?posterDp(4):0);
  }

  function posterStackValueMetrics(ctx,value,size=MOBILE_POSTER_TYPE.stackValue){
   const weight=POSTER_DESIGN.weight.stackValue;
   ctx.save();ctx.font=posterFont(ctx,size,weight,NUM_FONT,'stackValue');const m=ctx.measureText(String(value??''));ctx.restore();
   return {width:m.width,ascent:Math.max(size*.8,m.actualBoundingBoxAscent||0),descent:Math.max(size*.2,m.actualBoundingBoxDescent||0)};
  }
  function posterStackValueText(ctx,value,x,y,color,size=MOBILE_POSTER_TYPE.stackValue){
   const m=posterStackValueMetrics(ctx,value,size);
   PosterTypography.auditText(ctx,x,y+(m.ascent-m.descent)/2,m.width,m.ascent,m.descent,'center','stackValue');
   ctx.save();ctx.font=posterFont(ctx,size,POSTER_DESIGN.weight.stackValue,NUM_FONT,'stackValue');ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillStyle=color;if(PosterTypography.visible('stackValue'))ctx.fillText(String(value??''),x,y+(m.ascent-m.descent)/2);ctx.restore();
  }
  function posterStackValueFits(ctx,value,width,height){
   const m=posterStackValueMetrics(ctx,value),pad=posterDp(2);
   return width>=m.width+2*pad&&height>=m.ascent+m.descent+2*pad;
  }
  // Prefer the approved 10dp size, then reduce padding and adapt only the affected label.
  function posterStackBarWidth(ctx,slot,preferred,labels){
   const needed=Math.max(0,...labels.map(v=>posterStackValueMetrics(ctx,v).width))+posterDp(4);
   return Math.min(slot*.9,Math.max(preferred,needed));
  }
  function posterStackSegmentValue(ctx,value,x,y,width,height,color){
   const T=MOBILE_POSTER_TYPE,base=T.stackValue,min=Math.min(base,T.stackValueMin);
   const m=posterStackValueMetrics(ctx,value),fullPad=posterDp(2);
   let size=base;
   if(width<m.width+2*fullPad||height<m.ascent+m.descent+2*fullPad){
    const pad=posterDp(.5);
    size=Math.min(base,base*(width-2*pad)/Math.max(1,m.width),base*(height-2*pad)/Math.max(1,m.ascent+m.descent));
   }
   if(!Number.isFinite(size)||size<min){auditIssue(ctx,'部分堆叠色块过小，无法显示8号数值；可缩短区间或扩大图幅');return false;}
   if(size<base-.01)auditIssue(ctx,'部分堆叠色块数值因空间不足局部适配至8–10号');
   posterStackValueText(ctx,value,x,y,color,size);return true;
  }

  namespace.posterChartLayout = Object.freeze({
    drawPosterLegend, posterAxisFont, posterAxisGutter, posterAxisLabel, posterAxisLegendDistance,
    posterAxisMeasure, posterAxisText, posterCompactLegendText, posterLegendLayout,
    posterLegendMeasure, posterLineLegend, posterSpacedTicks, posterStackBarWidth,
    posterStackSegmentValue, posterStackValueFits, posterStackValueMetrics, posterStackValueText,
    posterWeekLabel, posterWeekLayout, posterWeekTicks, posterXAxisLayout, posterXAxisTick,
    posterYAxisTick, posterYTicks
  });
})(window);
