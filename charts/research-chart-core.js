(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const researchPosterLayout = namespace.posterLayout;
  const researchPosterChartLayout = namespace.posterChartLayout;

  const COLORS=['#2563eb','#ea580c','#059669','#9333ea','#db2777','#0891b2','#92400e','#64748b','#be123c','#4d7c0f','#0369a1','#7c3aed'];

  const MARKERS=['○','▲','■','◆','▽','⬟','●','△','□','◇','▼','⬠','⬢','⬡','◀','▷','▶','◁'];

  function markerAt(i){return MARKERS[i%MARKERS.length];}

  function svgMarker(marker,x,y,r,color,estimated=false,title=''){
    const {hollow,vertices}=researchPosterLayout.markerGeometry(marker,x,y,r);
    const tag=vertices?'polygon':'circle',geometry=vertices?'points="'+vertices.map(v=>v.join(',')).join(' ')+'"':'cx="'+x+'" cy="'+y+'" r="'+r+'"';
    return '<'+tag+' '+geometry+' stroke="'+color+'" stroke-width="1.8" fill="'+(estimated||hollow?'white':color)+'">'+title+'</'+tag+'>';
   }

  function lineAxis(chart){
    const values=chart.lines.flatMap(l=>l.values);
    if(chart.logY)return SalesChartLayout.logAxis(values);
    if(chart.limit)return SalesChartLayout.integerAxis(0,chart.limit);
    const highValues=values.concat((chart.bands||[]).flatMap(b=>b.upper||[])).filter(Number.isFinite);
    const lowValues=values.concat((chart.bands||[]).flatMap(b=>b.lower||[])).filter(Number.isFinite);
    return SalesChartLayout.integerAxis(Math.min(0,...lowValues),Math.max(0,...highValues));
   }

  function rankAxis(min,max){
    const low=Math.max(1,min),high=Math.max(low,max);
    const {step}=SalesChartLayout.integerAxis(low,high);
    const ticks=Array.from({length:Math.floor((high-low)/step)+1},(_,i)=>low+i*step);
    if(ticks.at(-1)!==high)ticks.push(high);
    return {ticks,ratio:v=>high===low?0.5:(v-low)/(high-low)};
   }

  function lineScale(chart,box,axis=lineAxis(chart)){
    const n=chart.periods.length;
    const x=i=>n===1?(box.left+box.right)/2:box.left+i*(box.right-box.left)/Math.max(1,n-1);
    const ratio=axis.ratio??(v=>(v-axis.low)/(axis.high-axis.low));
    const y=v=>box.bottom-ratio(v)*(box.bottom-box.top);
    return {x,y,axis};
   }

  function points(chart,scale,visit){
    chart.lines.forEach((l,j)=>{const color=l.color||COLORS[j%COLORS.length];l.values.forEach((v,i)=>{
     if(!Number.isFinite(v))return;
     const y=scale.y(v);if(!Number.isFinite(y))return;
     const prevY=i>0&&Number.isFinite(l.values[i-1])?scale.y(l.values[i-1]):NaN,estimated=!!l.imputed?.[i];
     visit({name:l.name,period:chart.periods[i],value:v,color,marker:l.marker,x:scale.x(i),y,estimated,previous:Number.isFinite(prevY)?{x:scale.x(i-1),y:prevY,dashed:estimated||!!l.imputed?.[i-1]}:null});
    });});
   }

  function bandRuns(chart,band){
    const runs=[];let run=[];
    chart.periods.forEach((_,i)=>{
     const lo=band.lower?.[i],hi=band.upper?.[i];
     if(Number.isFinite(lo)&&Number.isFinite(hi)&&hi>=lo)run.push(i);
     else if(run.length){runs.push(run);run=[];}
    });
    if(run.length)runs.push(run);
    return runs;
   }

  const RESEARCH_POSTER_AXIS=Object.freeze({get title(){return researchPosterLayout.MOBILE_POSTER_TYPE.axisTitle;},get tick(){return researchPosterLayout.MOBILE_POSTER_TYPE.axis;},get period(){return researchPosterLayout.MOBILE_POSTER_TYPE.axis;},get titleWeight(){return researchPosterLayout.POSTER_DESIGN.weight.axisTitle;},get tickWeight(){return researchPosterLayout.POSTER_DESIGN.weight.axis;}});

  function researchPosterAxisText(ctx,value,x,y,role,color,align='left',maxWidth=Infinity,sizeLimit=Infinity){
   const axis=RESEARCH_POSTER_AXIS;
   const size=Math.min(axis[role],sizeLimit);
   if(role==='title')researchPosterLayout.posterRoleFitBounded(ctx,'axisTitle',value,x,y,size,color,axis.titleWeight,align,maxWidth);
   else researchPosterChartLayout.posterAxisText(ctx,value,x,y,color,align,maxWidth,size);
  }

  namespace.chartCore = Object.freeze({
    COLORS, MARKERS, markerAt, svgMarker, lineAxis, rankAxis, lineScale, points, bandRuns,
    RESEARCH_POSTER_AXIS, researchPosterAxisText

  });
})(window);
