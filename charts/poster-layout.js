(function (root) {
  'use strict';
  const namespace = root.SalesResearch || (root.SalesResearch = {});

  // A per-render audit uses the actual sizes and plot dimensions used by the renderer.
  // It never alters the user's safety margins, chart data, or export resolution.
  const posterAudits=PosterTypography.audits;
  // Reference coordinates preserve export sizes: 1080 units = 360 logical design units.
  // 360 logical design units; preserve the existing 1080-coordinate rendering API.
  const POSTER_DESIGN=Object.freeze({baseWidth:360,referenceWidth:1080,spacing:Object.freeze({xs:4,sm:8,md:12,lg:16,xl:24,xxl:32}),type:Object.freeze({title:24,subtitle:14,tag:8,body:13,label:13,value:12,stackValue:10,stackValueMin:8,rank:12,axis:12,axisTitle:13,legend:10,note:12,caption:8,min:12}),weight:Object.freeze({body:'500',stackValue:'400',axis:'400',axisTitle:'500',legend:'400',caption:'400'}),chart:Object.freeze({highlightLine:1.8,grid:.5,axisGap:4,xAxisGap:8,yAxisGap:4,axisLegendGap:8,maxWeekTicks:5,legendLine:15})});
  const posterDp=v=>v*POSTER_DESIGN.referenceWidth/POSTER_DESIGN.baseWidth;
  const POSTER_SPACE=Object.freeze(Object.fromEntries(Object.entries(POSTER_DESIGN.spacing).map(([k,v])=>[k,posterDp(v)])));
  const MOBILE_POSTER_TYPE=Object.freeze(Object.defineProperties({get line(){return posterDp(PosterTypography.lineStyle('line'));},get marker(){return posterDp(PosterTypography.lineStyle('radius'));}},Object.fromEntries(Object.entries(POSTER_DESIGN.type).map(([k,v])=>[k,{enumerable:true,get:()=>posterTypeSize(({caption:'chartNote',label:'chartLabel',value:'chartValue'})[k]||k,posterDp(v))}]))));
  function posterBlock(ctx,lines,size,weight,top){
   let ascent=size*.85,descent=size*.15;
   ctx.save();
   for(const line of lines)for(const run of measureMixedCanvas(ctx,line,size,weight).runs){
    ctx.font=posterFont(ctx,size,weight,run.number?NUM_FONT:CJK_FONT);
    const m=ctx.measureText(run.text);ascent=Math.max(ascent,m.actualBoundingBoxAscent||0);descent=Math.max(descent,m.actualBoundingBoxDescent||0);
   }
   ctx.restore();
   const step=Math.max(size*1.18,ascent+descent+posterDp(2));
   return {y:top+ascent,step,height:lines.length?ascent+descent+(lines.length-1)*step:0};
  }
  function mobilePosterActive(ctx){return posterAudits.has(ctx);}
  // Role-specific readability targets follow the active poster typography.
  function posterReadabilityMin(ctx){const audit=posterAudits.get(ctx);return (audit?.minTextSize??PosterTypography.readabilityMin(MOBILE_POSTER_TYPE.min))*(audit?.referenceWidth||1080)/1080;}
  function posterBodyWeight(ctx,weight){return posterAudits.get(ctx)?.bodyTypography&&Number(weight)>500?POSTER_DESIGN.weight.body:weight;}
  function withPosterBody(ctx,draw){const a=posterAudits.get(ctx),old=a?.bodyTypography;if(a)a.bodyTypography=true;try{return draw();}finally{if(a)a.bodyTypography=old;}}
  function posterCaption(ctx,value,x,y,color,align='left',width=Infinity){const a=posterAudits.get(ctx),old=a?.minTextSize;if(a)a.minTextSize=MOBILE_POSTER_TYPE.caption;try{posterRoleFitBounded(ctx,'chartNote',value,x,y,MOBILE_POSTER_TYPE.caption,color,POSTER_DESIGN.weight.caption,align,width);}finally{if(a){if(old===undefined)delete a.minTextSize;else a.minTextSize=old;}}}
  function posterWrap(ctx,value,width,size,weight='550'){
   const lines=[];
   for(const raw of String(value??'').split(/\r?\n/)){
    let line='';
    for(const ch of raw){if(line&&measureMixedCanvas(ctx,line+ch,size,weight).width>width){lines.push(line.trim());line=ch;}else line+=ch;}
    if(line.trim())lines.push(line.trim());
   }
   return lines;
  }

  function auditIssue(ctx,message,blocking=false){
   const a=posterAudits.get(ctx);if(a)(blocking?a.errors:a.warnings).add(message);
  }
  function auditPlot(ctx,width,height,label,minWidth=180,minHeight=120){
   if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0){auditIssue(ctx,label+'无有效绘制空间',true);return false;}
   if(width<minWidth||height<minHeight)auditIssue(ctx,label+'较紧凑，建议减少留白或切换 9:16');
   return true;
  }

  function posterFitText(ctx,value,x,y,size,color,weight='600',align='left',width=Infinity){
   const str=String(value??'');weight=posterBodyWeight(ctx,weight);
   const measured=measureMixedCanvas(ctx,str,size,weight).width;
   const fit=measured>width?size*width/measured:size;
   if(str.trim()){
    if(!Number.isFinite(fit)||fit<=0){auditIssue(ctx,'文字区域无有效宽度',true);return;}
    if(mobilePosterActive(ctx)&&fit<posterReadabilityMin(ctx))auditIssue(ctx,'部分文字低于当前手机阅读目标，建议精简重复信息或减少展示项目');else if(fit<14||fit<size*.60)auditIssue(ctx,'部分文字因空间不足而缩小');
   }
   canvasText(ctx,str,x,y,Math.max(1,fit),color,weight,align);
  }

  const CJK_FONT=ImageFonts.sans;
  const NUM_FONT=ImageFonts.mono;
  // Standalone and middle-dot-separated numeric values use the numeric font; prose retains the body font.
  const CANVAS_NUMERIC_PATTERN=/^[+\-−]?\d[\d.,:/–-]*(?:\s*(?:%|％|pp|倍|万台|台|px))?(?:\s*[·•]\s*[+\-−]?\d[\d.,:/–-]*(?:\s*(?:%|％|pp|倍|万台|台|px))?)*$/;
  function measureMixedCanvas(ctx,text,size,weight='600'){
   weight=posterBodyWeight(ctx,weight);const runs=PosterThemes.numericTextRuns(text,CANVAS_NUMERIC_PATTERN);let width=0;
   const measured=runs.map(run=>{ctx.font=posterFont(ctx,size,weight,run.number?NUM_FONT:CJK_FONT);const m=ctx.measureText(run.text),w=m.width;width+=w;return {...run,width:w,ascent:m.actualBoundingBoxAscent??size*.8,descent:m.actualBoundingBoxDescent??size*.2}});
   return {runs:measured,width};
  }
  function canvasText(ctx,text,x,y,size,color,weight='600',align='left',maxWidth=null){
   if(!PosterTypography.visible())return;
   const original=String(text??'');weight=posterBodyWeight(ctx,weight);ctx.save();ctx.fillStyle=color;ctx.textBaseline='alphabetic';
   const measured=measureMixedCanvas(ctx,original,size,weight);
   const scale=maxWidth!==null&&measured.width>maxWidth?maxWidth/measured.width:1;
   if(original.trim()&&mobilePosterActive(ctx)&&size*scale<posterReadabilityMin(ctx))
    auditIssue(ctx,'部分文字低于当前手机阅读目标，建议精简重复信息或减少展示项目');
   let start=x-(align==='right'?measured.width*scale:align==='center'?measured.width*scale/2:0);
   PosterTypography.auditText(ctx,x,y,measured.width*scale,Math.max(0,...measured.runs.map(r=>r.ascent)),Math.max(0,...measured.runs.map(r=>r.descent)),align);
   // 独立数字行使用字形左边界做光学补偿（特别是数字 1）。
   if(align==='left'&&/^[+\-−]?\d[\d.,:%％×\s+\-−]*$/.test(original)){
    ctx.font=posterFont(ctx,size,weight,NUM_FONT);
    start-=Math.max(0,ctx.measureText(original).actualBoundingBoxLeft||0)*scale;
   }
   ctx.translate(start,y);ctx.scale(scale,1);ctx.textAlign='left';let offset=0;
   for(const run of measured.runs){ctx.font=posterFont(ctx,size,weight,run.number?NUM_FONT:CJK_FONT);ctx.fillText(run.text,offset,0);offset+=run.width}
   ctx.restore();
  }
  function rounded(ctx,x,y,w,h,r,color){if(w<=0||h<=0)return;ctx.beginPath();const rad=Math.min(r,w/2,h/2);ctx.roundRect(x,y,w,h,rad);ctx.fillStyle=color;ctx.fill()}

  function posterFont(ctx,size,weight,base,role){return PosterTypography.font(size,weight,base,role);}
  function posterTypeSize(role,size){return PosterTypography.size(role,size);}
  function posterRoleFit(ctx,role,value,x,y,size,...rest){return PosterTypography.withRole(role,()=>posterFitText(ctx,value,x,y,posterTypeSize(role,size),...rest));}
  function posterRoleFitBounded(ctx,role,value,x,y,size,...rest){return PosterTypography.withRole(role,()=>posterFitText(ctx,value,x,y,size,...rest));}
  function posterRoleCanvas(ctx,role,value,x,y,size,...rest){return PosterTypography.withRole(role,()=>canvasText(ctx,value,x,y,posterTypeSize(role,size),...rest));}
  function posterRoleMeasure(ctx,role,value,size,weight){return PosterTypography.withRole(role,()=>measureMixedCanvas(ctx,value,posterTypeSize(role,size),weight));}
  function posterRoleWrap(ctx,role,value,width,size,weight){return PosterTypography.withRole(role,()=>posterWrap(ctx,value,width,posterTypeSize(role,size),weight));}
  function posterRoleBlock(ctx,role,lines,size,weight,top){return PosterTypography.withRole(role,()=>posterBlock(ctx,lines,posterTypeSize(role,size),weight,top));}

  function markerGeometry(marker,x,y,r){
    const m=marker||'●',hollow='○△□◇▽⬠⬡▷◁'.includes(m);
    const sides='▲△▼▽◀◁▶▷'.includes(m)?3:'■□◆◇'.includes(m)?4:'⬟⬠'.includes(m)?5:'⬢⬡'.includes(m)?6:0;
    const rotation='■□'.includes(m)?Math.PI/4:'▼▽'.includes(m)?Math.PI/2:'◀◁'.includes(m)?Math.PI:'▶▷'.includes(m)?0:-Math.PI/2;
    return {hollow,vertices:sides?Array.from({length:sides},(_,i)=>[x+r*Math.cos(rotation+i*2*Math.PI/sides),y+r*Math.sin(rotation+i*2*Math.PI/sides)]):null};
   }

  function canvasMarker(ctx,marker,x,y,r,color,estimated=false){
    const mobile=mobilePosterActive(ctx);
    const shape=mobile&&PosterTypography.lineStyle('shape')==='circle'
      ? (markerGeometry(marker,x,y,r).hollow?'○':'●') : marker;
    const {hollow,vertices}=markerGeometry(shape,x,y,r);
    ctx.save();ctx.beginPath();
    if(vertices){vertices.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();}else ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fillStyle=estimated||hollow?'#ffffff':color;ctx.strokeStyle=color;const stroke=mobile?posterDp(PosterTypography.lineStyle('stroke')):1.8;ctx.fill();if(stroke>0){ctx.lineWidth=stroke;ctx.stroke();}ctx.restore();
   }

  namespace.posterLayout = Object.freeze({
    CJK_FONT, MOBILE_POSTER_TYPE, NUM_FONT, POSTER_DESIGN, POSTER_SPACE, auditIssue, auditPlot,
    canvasMarker, canvasText, markerGeometry, measureMixedCanvas, mobilePosterActive, posterAudits,
    posterBlock, posterBodyWeight, posterCaption, posterDp, posterFitText, posterFont,
    posterRoleBlock, posterRoleCanvas, posterRoleFit, posterRoleFitBounded, posterRoleMeasure,
    posterRoleWrap, posterTypeSize, posterWrap, rounded, withPosterBody
  });
})(window);
