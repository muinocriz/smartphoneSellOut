(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const { drawImageWatermark, posterRule } = namespace.posterFrame;
  const { drawResearchChartContent } = namespace.researchPoster;
  const salesPosterLayout = namespace.posterLayout;

  function researchDirectGeometry(s){
   const c=s.chart,n=c?.periods?.length||0,count=c?.lines?.length||0,kind=c?.kind||'line';
   let width=1080,height=690+Math.ceil((count+(c?.bands?.length||0))/2)*100;
   if(kind==='trackerBoth')height=1250+Math.ceil(count/2)*100;
   if(kind==='boardFlow')height=570;
   if(kind==='trackerMatrix'){width=Math.max(1080,n*56+280);height=Math.max(420,count*44+70);}
   if(kind==='trackerRank')height=690+Math.ceil(count/2)*100;
   if(kind==='generationDualAxis')height=900;
   if(kind==='coverageLayers')height=1000;
   if(kind==='brandContributionPair'){width=960;height=690;}
   if(kind==='dualBrandShareComparison'){width=1200;height=740;}
   if(kind==='brandCompetitionHeatmap'){width=Math.max(1080,n*90+160);height=600;}
   if(kind==='brandGrowth'){width=Math.max(1080,n*106+160);height=1120;}
   if(kind==='dualBrandFlowMulti'){width=Math.max(1150,n*125+140);height=1080;}
   if(kind==='dualBrandFlow'){width=1080;height=1070;}
   if(kind==='brandStack'){width=Math.max(1080,n*78+160);height=Math.max(650,480+Math.ceil(count/3)*36);}
   if(kind==='brandRibbon'){width=1080;height=Math.max(820,108+count*salesPosterLayout.posterDp(16)+salesPosterLayout.posterDp(24));}
   if(kind==='heatmap'){width=Math.max(1080,count*salesPosterLayout.posterDp(38)+220);height=Math.max(560,n*salesPosterLayout.posterDp(20)+220);}
   if(kind==='scatter'||kind==='lifecycleQuadrant'){width=1080;height=Math.max(660,420+Math.ceil(n/2)*29);}
   if(kind==='bars'){width=1080;height=Math.max(560,n*65+100);}
   if(!c&&s.table){
    const cols=s.table.headers.length;
    width=Math.max(1080,260+Math.max(0,cols-1)*150);
    height=Math.max(300,86+s.table.rows.length*60);
   }
   return {width,height};
  }

  function wrapDirectResearchText(ctx,value,width,size=19){
   const result=[];
   for(const raw of String(value??'').split(/\r?\n/)){
    let line='';
    for(const ch of raw){if(line&&salesPosterLayout.measureMixedCanvas(ctx,line+ch,size,'400').width>width){result.push(line);line=ch;}else line+=ch;}
    if(line.trim())result.push(line);
   }
   return result;
  }

  function drawDirectResearchTable(ctx,p,table,box){
   const {left,top,width}=box,headers=table.headers,rows=table.rows;
   if(!headers.length||!rows.length)return;
   const first=Math.min(240,width*.26),cell=(width-first)/Math.max(1,headers.length-1),widths=headers.map((_,i)=>i===0?first:cell);
   const rowH=60;
   let x=left;
   headers.forEach((label,i)=>{salesPosterLayout.posterFitText(ctx,label,x+9,top+36,salesPosterLayout.MOBILE_POSTER_TYPE.note,p.sub,'600','left',widths[i]-18);x+=widths[i];});
   posterRule(ctx,left,left+width,top+54,p);
   rows.forEach((row,j)=>{
    const y=top+54+j*rowH;let x=left;
    if(j%2){ctx.save();ctx.fillStyle=p.hair;ctx.globalAlpha=.18;ctx.fillRect(left,y,width,rowH);ctx.restore();}
    row.forEach((value,i)=>{if(i>=widths.length)return;salesPosterLayout.posterFitText(ctx,value??'',x+9,y+40,salesPosterLayout.MOBILE_POSTER_TYPE.note,p.ink,'400','left',widths[i]-18);x+=widths[i];});
    posterRule(ctx,left,left+width,y+rowH,p);
   });
  }

  async function exportResearchChartPNG(snapshot,{palette,watermark,width,typography}){
   const title=researchPosterTitleLimit(snapshot.key)===null?snapshot.title:publicResearchCopy(snapshot).title;
   await PosterExport.waitForFonts();
   let outputWidth=0,warnings=[];
   const blob=await PosterExport.canvasPNG(canvas=>{
    const p=palette,geometry=researchDirectGeometry(snapshot),padding=34,logicalW=geometry.width+padding*2;
    const measure=canvas.getContext('2d');
    const T=salesPosterLayout.MOBILE_POSTER_TYPE,notes=[...new Set([snapshot.chartNote,snapshot.note].filter(Boolean))].flatMap(t=>salesPosterLayout.posterWrap(measure,t,geometry.width,T.caption,'400'));
     const noteBlock=salesPosterLayout.posterBlock(measure,notes,T.caption,'400',0);
     const headings=[...salesPosterLayout.posterWrap(measure,title,geometry.width,T.title,'700').map(v=>({v,size:T.title,weight:'700'})),...salesPosterLayout.posterWrap(measure,snapshot.displayMetric+' · '+snapshot.range,geometry.width,T.subtitle,'500').map(v=>({v,size:T.subtitle,weight:'500'})),...salesPosterLayout.posterWrap(measure,'来源：'+snapshot.source,geometry.width,T.caption,'400').map(v=>({v,size:T.caption,weight:'400'}))];
    const headerH=32+headings.reduce((h,v)=>h+v.size*1.3,0),footerH=noteBlock.height+40,logicalH=headerH+geometry.height+footerH;
    const scale=Math.min(width/logicalW,16000/logicalH,Math.sqrt(40000000/(logicalW*logicalH)));
    if(!Number.isFinite(scale)||scale<=0)throw Error('图表尺寸无效');
    canvas.width=Math.max(1,Math.floor(logicalW*scale));canvas.height=Math.max(1,Math.floor(logicalH*scale));outputWidth=canvas.width;
    const ctx=canvas.getContext('2d'),audit={warnings:new Set(),errors:new Set(),referenceWidth:logicalW};salesPosterLayout.posterAudits.set(ctx,audit);
    ctx.scale(scale,scale);ctx.fillStyle=p.panel||'#ffffff';ctx.fillRect(0,0,logicalW,logicalH);
    let yy=15;headings.forEach(h=>{yy+=h.size;if(h.size===T.caption)salesPosterLayout.posterCaption(ctx,h.v,padding,yy,p.sub,'left',geometry.width);else salesPosterLayout.posterFitText(ctx,h.v,padding,yy,h.size,h.weight==='700'?p.ink:p.sub,h.weight,'left',geometry.width);yy+=h.size*.3;});
     const box={left:padding,right:logicalW-padding,top:headerH,bottom:headerH+geometry.height,width:geometry.width,height:geometry.height};
    salesPosterLayout.withPosterBody(ctx,()=>{if(snapshot.chart){
     const kind=snapshot.chart.kind;
     const lineChart=!kind||['line','trackerBoth','trackerRank','boardFlow','generationDualAxis','coverageTrend','coverageLayers','brandGrowth'].includes(kind);
     const draw=()=>drawResearchChartContent(ctx,p,{...snapshot,chartNote:''},box);
     if(lineChart)PosterTypography.withProfile(typography,'research:'+snapshot.key,draw);
     else draw();
    }
    else if(snapshot.table)drawDirectResearchTable(ctx,p,snapshot.table,box);});
    notes.forEach((line,i)=>salesPosterLayout.posterCaption(ctx,line,padding,box.bottom+salesPosterLayout.POSTER_SPACE.sm+noteBlock.y+i*noteBlock.step,p.sub,'left',geometry.width));
    drawImageWatermark(ctx,logicalW,logicalH,0,0,watermark,{safeEnabled:false},p);
    warnings=[...audit.warnings];salesPosterLayout.posterAudits.delete(ctx);
     if(audit.errors.size)throw Error([...audit.errors].join('；')+'，请缩短区间或减少展示项目');
   });
   return {blob,width:outputWidth,warnings};
  }

  namespace.posterPNG = Object.freeze({
    researchDirectGeometry, wrapDirectResearchText, drawDirectResearchTable, exportResearchChartPNG
  });
})(window);
