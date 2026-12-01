/* Shared chart rendering and typography. SVG line previews retain point tooltips; Canvas exports use identical point geometry. */
const researchPosterLayout = window.SalesResearch.posterLayout;

// Tail-only scatter: the same renderer serves preview and every PNG route.
function drawTailScatter(...args){return window.SalesResearch.chartLifecycle.drawTailScatter(...args);}
function drawLifecycleQuadrant(...args){return window.SalesResearch.chartLifecycle.drawLifecycleQuadrant(...args);}
function drawHeadStaticPoster(...args){return window.SalesResearch.chartLifecycle.drawHeadStaticPoster(...args);}

/* Shared ribbon geometry for every chronological multiweek stacked chart.
 * Each column supplies a left/right edge plus stable category keys; null columns
 * break the connection. This paints behind the bars without changing any values. */
function drawAdjacentStackRibbons(...args){return window.SalesResearch.chartComposition.drawAdjacentStackRibbons(...args);}

/* Stacked bands based on the retired Market Share page; shared by live research canvas and PNG poster.
 * Geometry derives from the independently reserved horizontal and vertical bounds. */
function drawBrandComposition(...args){return window.SalesResearch.chartComposition.drawBrandComposition(...args);}

/* Multiweek TOP30 / market stacked columns with ribbons BETWEEN adjacent valid weeks.
 * Missing observations stay blank and sever ribbons; no pp column or extreme highlights. */
function drawDualBrandFlowMulti(...args){return window.SalesResearch.chartMarket.drawDualBrandFlowMulti(...args);}

/* Dual TOP30 / whole-market flow, sharing identical geometry in the preview and poster.
 * Only the far-right delta cells receive extreme-value backgrounds; ties use displayed 0.1pp. */
// A three-panel dumbbell chart. The outside panel uses hollow scenario
// markers, dashed connections and endpoint ranges; all panels share one scale.
// Pair contribution view: one zero axis; signed components stack only on the same side.
function drawBrandContributionPair(...args){return window.SalesResearch.chartMarket.drawBrandContributionPair(...args);}

function drawDualBrandShareComparison(...args){return window.SalesResearch.chartMarket.drawDualBrandShareComparison(...args);}

function drawDualBrandFlow(...args){return window.SalesResearch.chartMarket.drawDualBrandFlow(...args);}

// Shared heatmap rendering for live canvas and poster. Cell values are already normalized by the research engine.
// Exported matrices use the shared mobile typography and content-driven label widths.
// Keep the original compact renderer for the research-page preview.
function drawMobileResearchHeatmap(...args){return window.SalesResearch.chartHeatmap.drawMobileResearchHeatmap(...args);}
function drawResearchHeatmap(...args){return window.SalesResearch.chartHeatmap.drawResearchHeatmap(...args);}
// Shared research-poster axis typography (the live preview uses its own UI scale).
// Getter avoids reading sales-poster.js design constants before its script is loaded.

// Shared poster typography; dense panels may cap the nominal font size.
function researchPosterAxisText(...args){return window.SalesResearch.chartCore.researchPosterAxisText(...args);}
/* Dual-axis generation study. Bars and line share week centers; reference
 * guides use the percentage axis, not the dynamically scaled volume axis. */
function drawGenerationDualAxis(...args){return window.SalesResearch.chartLines.drawGenerationDualAxis(...args);}

// Cross-module composition views share the poster palette and line/band geometry.
// Live UI labels use the system font; exported axes use researchPosterAxisText.
function crossAxisText(...args){return window.SalesResearch.chartMarket.crossAxisText(...args);}
function crossRule(...args){return window.SalesResearch.chartMarket.crossRule(...args);}
function crossPeriodTicks(...args){return window.SalesResearch.chartMarket.crossPeriodTicks(...args);}
function drawMobileCoverageLayers(...args){return window.SalesResearch.chartMarket.drawMobileCoverageLayers(...args);}
function drawCoverageLayers(...args){return window.SalesResearch.chartMarket.drawCoverageLayers(...args);}
// Weekly market-share changes: brands are rows, calendar weeks are columns.
function drawBrandCompetitionHeatmap(...args){return window.SalesResearch.chartMarket.drawBrandCompetitionHeatmap(...args);}

function drawBrandGrowth(...args){return window.SalesResearch.chartMarket.drawBrandGrowth(...args);}

const ResearchCharts=(()=>{

 const markerAt = window.SalesResearch.chartCore.markerAt;
 const svgMarker = window.SalesResearch.chartCore.svgMarker;
 const lineAxis = window.SalesResearch.chartCore.lineAxis;
 const rankAxis = window.SalesResearch.chartCore.rankAxis;
 const lineScale = window.SalesResearch.chartCore.lineScale;

 // Segment only adjacent valid weeks. A missing point never contributes to a band.

 const svgLine = window.SalesResearch.chartLines.svgLine;
 // Board flow: the retained count and movement counts share the same week
 // coordinates, but not the same vertical scale. Keep nullable observations.

 const svgBoardFlow = window.SalesResearch.chartBoardFlow.svgBoardFlow;

 const canvasBoardFlow = window.SalesResearch.chartBoardFlow.canvasBoardFlow;
 const canvasLine = window.SalesResearch.chartLines.canvasLine;
 function renderComposition(host,chart,label){
  const W=chart.kind==='brandContributionPair'?820:chart.kind==='dualBrandShareComparison'?1120:chart.kind==='brandCompetitionHeatmap'?Math.max(850,chart.periods.length*78+120):['coverageLayers','brandGrowth'].includes(chart.kind)?Math.max(chart.kind==='brandGrowth'?1080:900,chart.periods.length*(chart.kind==='brandGrowth'?52:48)+130):chart.kind==='generationDualAxis'?Math.max(780,chart.periods.length*56+120):chart.kind==='dualBrandFlowMulti'?Math.max(1150,chart.periods.length*125+140):chart.kind==='dualBrandFlow'?1080:chart.kind==='heatmap'?Math.max(850,chart.lines.length*94+210):chart.kind==='brandStack'?Math.max(780,chart.periods.length*78+120):850,H=chart.kind==='brandContributionPair'?590:chart.kind==='dualBrandShareComparison'?690:chart.kind==='brandCompetitionHeatmap'?490:chart.kind==='brandGrowth'?1120:chart.kind==='coverageLayers'?920:chart.kind==='dualBrandFlowMulti'?1080:chart.kind==='dualBrandFlow'?1070:chart.kind==='heatmap'?Math.max(510,chart.periods.length*42+135):['scatter','lifecycleQuadrant'].includes(chart.kind)?560:510;
  const canvas=document.createElement('canvas'),density=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(W*density);canvas.height=Math.round(H*density);canvas.style.cssText='display:block;width:100%;min-width:620px;background:#fff;border-radius:10px';
  if(chart.kind==='brandContributionPair')canvas.style.minWidth='0';
  if(chart.kind==='dualBrandShareComparison')canvas.style.minWidth='820px';
  if(chart.kind==='brandCompetitionHeatmap')canvas.style.minWidth=Math.max(620,W*.7)+'px';
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',label+'；完整数值见数据表');
  const ctx=canvas.getContext('2d');ctx.setTransform(density,0,0,density,0,0);ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
  const box={left:16,right:W-16,top:16,bottom:H-16,width:W-32,height:H-32},p={ink:'#17263c',sub:'#64748b',hair:'#e4e9f0',accent:'#c93630',bar:'#265a87'};
  if(chart.kind==='brandContributionPair')drawBrandContributionPair(ctx,chart,box,p,true);else if(chart.kind==='dualBrandShareComparison')drawDualBrandShareComparison(ctx,chart,box,p);else if(chart.kind==='brandCompetitionHeatmap')drawBrandCompetitionHeatmap(ctx,chart,box,p,true);else if(chart.kind==='coverageLayers')drawCoverageLayers(ctx,chart,box,p,true);else if(chart.kind==='brandGrowth')drawBrandGrowth(ctx,chart,box,p,true);else if(chart.kind==='generationDualAxis')drawGenerationDualAxis(ctx,chart,box,p,true);else if(chart.kind==='dualBrandFlowMulti')drawDualBrandFlowMulti(ctx,chart,box,p,chart.expanded?'上图为扩展样本，下图为全市场份额 · 色带只表示同品牌变化':'上图为TOP30样本，下图为全市场份额 · 色带只表示同品牌变化');else if(chart.kind==='dualBrandFlow')drawDualBrandFlow(ctx,chart,box,p,'上下图统计范围不同 · 色带只表示同品牌变化');else if(chart.kind==='heatmap')drawResearchHeatmap(ctx,chart,box,p);else if(chart.kind==='scatter'||chart.kind==='bars'||chart.kind==='lifecycleQuadrant')drawHeadStaticPoster(ctx,p,{chart,chartNote:''},box);else drawBrandComposition(ctx,chart,box,p,'');
  host.append(canvas);
  // Canvas is not automatically repainted when web fonts finish loading.
  if(chart.kind==='generationDualAxis'&&document.fonts){
   document.fonts.ready.then(()=>{
    if(!canvas.isConnected)return;
    ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
    drawGenerationDualAxis(ctx,chart,box,p,true);
   }).catch(()=>{});
  }
 }
 return Object.freeze({rankAxis,lineAxis,lineScale,svgLine,canvasLine,renderComposition,markerAt,svgMarker,canvasMarker:researchPosterLayout.canvasMarker,svgBoardFlow,canvasBoardFlow});
})();
