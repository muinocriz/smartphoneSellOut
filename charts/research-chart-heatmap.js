(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const researchPosterLayout = namespace.posterLayout;
  const researchPosterChartLayout = namespace.posterChartLayout;

  function drawMobileResearchHeatmap(ctx,chart,box,p,note=''){
   const {left,right,top,bottom,width}=box,rows=chart.periods,cols=chart.lines;
   if(!rows.length||!cols.length)return;
   const T=researchPosterLayout.MOBILE_POSTER_TYPE,S=researchPosterLayout.POSTER_DESIGN.weight,gap=researchPosterLayout.posterDp(4),pad=researchPosterLayout.posterDp(2),axis=T.axis;
   const wrap=(value,maxWidth)=>{
    const result=[];
    for(const raw of String(value??'').split(/\r?\n/)){
     let line='';
     for(const token of raw.match(/[A-Za-z0-9][A-Za-z0-9._/-]*|[ \t]+|[^\r\n]/gu)||[]){
      if(!line&&/^\s+$/.test(token))continue;
      if(line&&researchPosterChartLayout.posterAxisMeasure(ctx,line+token,axis)>maxWidth){if(line.trim())result.push(line.trim());line=token.trimStart();}
      else line+=token;
     }
     if(line.trim())result.push(line.trim());
    }
    return result.length?result:[''];
   };
   const longest=Math.max(0,...rows.map(v=>researchPosterChartLayout.posterAxisMeasure(ctx,v,axis)));
   // Only long labels pay the cost of wrapping; short labels do not reserve a fixed percentage.
   const labelW=Math.min(longest+gap,width*.34),x0=left+labelW,x1=right,cw=(x1-x0)/cols.length;
   if(labelW<=gap||cw<=2*pad){researchPosterLayout.auditIssue(ctx,'热力矩阵横向空间不足，请减少属性类别数',true);return;}
   const rowLines=rows.map(v=>wrap(v,labelW-gap)),colLines=cols.map(v=>wrap(v.name,cw-2*pad));
   const lineMetrics=lines=>{
    let ascent=axis*.85,descent=axis*.2;
    ctx.save();for(const text of lines){ctx.font=researchPosterLayout.posterFont(ctx,axis,S.axis,researchPosterChartLayout.posterAxisFont(text),'axis');const m=ctx.measureText(text);ascent=Math.max(ascent,m.actualBoundingBoxAscent||0);descent=Math.max(descent,m.actualBoundingBoxDescent||0);}ctx.restore();
    return {ascent,descent,step:Math.max(axis*1.2,ascent+descent+pad)};
   };
   const metrics=lineMetrics([...rowLines.flat(),...colLines.flat()]),blockH=lines=>metrics.ascent+metrics.descent+(lines.length-1)*metrics.step;
   const heading=chart.rowLabel+' × '+chart.colLabel+' · '+chart.unit;
   const headingLines=researchPosterLayout.posterRoleWrap(ctx,'axisTitle',heading,width,T.axisTitle,S.axisTitle),headingBlock=researchPosterLayout.posterRoleBlock(ctx,'axisTitle',headingLines,T.axisTitle,S.axisTitle,top);
   const headerBottom=top+headingBlock.height+gap+Math.max(...colLines.map(blockH));
   const y0=headerBottom+gap,legendH=T.legend+2*gap;
   const noteLines=note?researchPosterLayout.posterRoleWrap(ctx,'chartNote',note,width,T.caption,S.caption):[],noteBlock=researchPosterLayout.posterRoleBlock(ctx,'chartNote',noteLines,T.caption,S.caption,0);
   const y1=bottom-legendH-(noteLines.length?noteBlock.height+gap:0),rh=(y1-y0)/rows.length;
   if(!researchPosterLayout.auditPlot(ctx,x1-x0,y1-y0,'热力矩阵绘图区',220,150))return;
   if(rh<=2*pad||cw<=2*pad){researchPosterLayout.auditIssue(ctx,'热力矩阵单元过小，请减少属性类别数',true);return;}
   const max=Math.max(0,...cols.flatMap(v=>v.values.filter(Number.isFinite))),fmt=v=>chart.unit==='项次'?String(Math.round(v)):v.toFixed(1)+(chart.unit==='%'?'%':'');
   const vals=cols.flatMap(v=>v.values.map(n=>Number.isFinite(n)?fmt(n):'—'));
   const widest=Math.max(1,...vals.map(v=>researchPosterLayout.posterRoleMeasure(ctx,'chartValue',v,T.value,S.body).width));
   const valueSize=Math.min(T.value,T.value*(cw-2*pad)/widest,(rh-2*pad)/1.2);
   if(valueSize<T.value)researchPosterLayout.auditIssue(ctx,'矩阵单元空间不足，数字统一缩小；建议减少属性类别数或使用更宽图幅');
   if(valueSize<researchPosterLayout.posterDp(6)){researchPosterLayout.auditIssue(ctx,'热力矩阵数字无法清晰显示，请减少属性类别数',true);return;}
   headingLines.forEach((v,i)=>researchPosterLayout.posterRoleFitBounded(ctx,'axisTitle',v,left,headingBlock.y+i*headingBlock.step,T.axisTitle,p.sub,S.axisTitle,'left',width));
   colLines.forEach((lines,j)=>lines.forEach((v,k)=>researchPosterChartLayout.posterAxisText(ctx,v,x0+(j+.5)*cw,headerBottom-blockH(lines)+metrics.ascent+k*metrics.step,p.ink,'center',cw-2*pad)));
   rows.forEach((name,i)=>{
    const y=y0+i*rh,lines=rowLines[i],scale=Math.min(1,(rh-2*pad)/blockH(lines));
    if(scale<1)researchPosterLayout.auditIssue(ctx,'矩阵行标签空间不足，局部字号缩小');
    lines.forEach((v,k)=>researchPosterChartLayout.posterAxisText(ctx,v,x0-gap,y+(rh-blockH(lines)*scale)/2+(metrics.ascent+k*metrics.step)*scale,p.ink,'right',labelW-gap,axis*scale));
    cols.forEach((col,j)=>{
     const v=col.values[i],x=x0+j*cw,valid=Number.isFinite(v),ratio=valid&&max>0?Math.max(0,Math.min(1,v/max)):0;
     ctx.fillStyle=valid?'rgb('+Math.round(240-205*ratio)+','+Math.round(246-133*ratio)+','+Math.round(253-72*ratio)+')':'#e5e7eb';
     ctx.fillRect(x+1,y+1,Math.max(0,cw-2),Math.max(0,rh-2));
     researchPosterLayout.posterRoleFitBounded(ctx,'chartValue',valid?fmt(v):'—',x+cw/2,y+rh/2+valueSize*.32,valueSize,valid&&ratio>.65?'#ffffff':'#17263c',S.body,'center',cw-2*pad);
    });
   });
   const legendY=y1+gap+T.legend,zeroW=researchPosterChartLayout.posterLegendMeasure(ctx,'0'),maxText='最大 '+fmt(max),maxW=researchPosterChartLayout.posterLegendMeasure(ctx,maxText);
   const sw=Math.min(researchPosterLayout.posterDp(12),(width-zeroW-maxW-2*gap)/5),barH=researchPosterLayout.posterDp(4),barX=left+zeroW+gap;
   if(sw>0){
    researchPosterChartLayout.posterCompactLegendText(ctx,'0',left,legendY,p.sub,T.legend,S.legend);
    for(let j=0;j<5;j++){const r=j/4;ctx.fillStyle='rgb('+Math.round(240-205*r)+','+Math.round(246-133*r)+','+Math.round(253-72*r)+')';ctx.fillRect(barX+j*sw,legendY-T.legend*.55,Math.max(0,sw-1),barH);}
    researchPosterChartLayout.posterCompactLegendText(ctx,maxText,barX+5*sw+gap,legendY,p.sub,T.legend,S.legend);
   }else researchPosterLayout.auditIssue(ctx,'矩阵色阶图例空间不足',true);
   if(noteLines.length)noteLines.forEach((v,i)=>researchPosterLayout.posterCaption(ctx,v,left,bottom-noteBlock.height+noteBlock.y+i*noteBlock.step,p.sub,'left',width));
  }

  function drawResearchHeatmap(ctx,chart,box,p,note=''){
   if(researchPosterLayout.mobilePosterActive(ctx))return drawMobileResearchHeatmap(ctx,chart,box,p,note);
   const {left,right,top,bottom,width,height}=box,rows=chart.periods,cols=chart.lines;
   if(!rows.length||!cols.length)return;
   const labelW=Math.min(width*.29,Math.max(100,width*.22)),headerH=Math.min(75,height*.14),footH=note?62:43;
   const x0=left+labelW,y0=top+headerH,x1=right-8,y1=bottom-footH,cw=(x1-x0)/cols.length,rh=(y1-y0)/rows.length;
   if(!researchPosterLayout.auditPlot(ctx,x1-x0,y1-y0,'热力矩阵绘图区',220,150))return;
   if(cw<32||rh<20)researchPosterLayout.auditIssue(ctx,'热力矩阵单元较密，请缩小属性类别数');
   if(cw<16||rh<12){researchPosterLayout.auditIssue(ctx,'热力矩阵单元过小，无法完整显示',true);return;}
   const max=Math.max(0,...cols.flatMap(l=>l.values.filter(Number.isFinite))),font=Math.max(10,Math.min(20,cw*.27,rh*.43)),subFont=Math.max(10,Math.min(18,rh*.45));
   const fmt=v=>chart.unit==='项次'?String(Math.round(v)):v.toFixed(1)+(chart.unit==='%'?'%':'');
   researchPosterLayout.posterRoleFit(ctx,'axisTitle',chart.rowLabel+' × '+chart.colLabel+' · '+chart.unit,left,top+17,Math.min(19,headerH*.33),p.sub,'650','left',width);
   cols.forEach((l,j)=>researchPosterLayout.posterRoleFit(ctx,'axis',l.name,x0+(j+.5)*cw,y0-10,Math.min(17,headerH*.35),p.ink,'650','center',cw-5));
   rows.forEach((name,i)=>{
    const y=y0+i*rh;researchPosterLayout.posterRoleFit(ctx,'axis',name,x0-8,y+rh*.58,subFont,p.ink,'650','right',labelW-12);
    cols.forEach((l,j)=>{
     const v=l.values[i],x=x0+j*cw,valid=Number.isFinite(v),ratio=valid&&max>0?Math.max(0,Math.min(1,v/max)):0;
     ctx.fillStyle=valid?'rgb('+Math.round(240-205*ratio)+','+Math.round(246-133*ratio)+','+Math.round(253-72*ratio)+')':'#e5e7eb';
     ctx.fillRect(x+1,y+1,Math.max(0,cw-2),Math.max(0,rh-2));
     if(cw>=26&&rh>=17)researchPosterLayout.posterRoleFit(ctx,'chartValue',valid?fmt(v):'—',x+cw/2,y+rh*.59,font,valid&&ratio>.65?'#ffffff':'#17263c','650','center',cw-5);
    });
   });
   const ly=y1+13,sw=Math.min(26,width*.045);for(let j=0;j<5;j++){const r=j/4;ctx.fillStyle='rgb('+Math.round(240-205*r)+','+Math.round(246-133*r)+','+Math.round(253-72*r)+')';ctx.fillRect(left+45+j*sw,ly,sw-1,10);}
   researchPosterLayout.posterRoleFit(ctx,'legend','0',left+37,ly+10,12,p.sub,'550','right',32);
   researchPosterLayout.posterRoleFit(ctx,'legend','最大 '+fmt(max),left+48+5*sw,ly+10,12,p.sub,'550','left',width*.55);
   if(note)researchPosterLayout.posterRoleFit(ctx,'chartNote',note,left,bottom-5,Math.min(16,font),p.sub,'550','left',width);
  }

  namespace.chartHeatmap = Object.freeze({
    drawMobileResearchHeatmap, drawResearchHeatmap
  });
})(window);
