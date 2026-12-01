/* Poster geometry, safety zones, watermark and template renderers. */
const salesPosterLayout = window.SalesResearch.posterLayout;
const salesPosterChartLayout = window.SalesResearch.posterChartLayout;

function posterHeading(...args){return window.SalesResearch.rankingPoster.posterHeading(...args);}
// 与市场份额模块统一为浅灰蓝画布 + 白色圆角海报卡片。
// Theme-colored exterior + white editorial content card.
function drawPosterBackdrop(...args){return window.SalesResearch.posterFrame.drawPosterBackdrop(...args);}
// Inner cards use the same white surface and themed border as the retired Market Share page.
function drawDataCard(...args){return window.SalesResearch.posterFrame.drawDataCard(...args);}

/* Independent-axis poster layout. All geometry remains in original 1080px
 * design coordinates; only output pixel density changes the Canvas transform.
 * Right reserve sets width, bottom reserve sets height independently. */
const BRAND_FOOTER_NOTE='品牌合并：华为/OSTA · 小米/REDMI · OPPO/一加/realme · vivo/iQOO';
function auditPosterGeometry(ctx,L,type,research){
 if(!salesPosterLayout.auditPlot(ctx,L.cardWidth,L.bodyHeight,'主体内容区',420,360))return false;
 if(L.footerY<0||L.bodyBottom<=L.bodyTop){salesPosterLayout.auditIssue(ctx,'附注占用过多空间，主体或页脚无法完整排布',true);return false;}
 if(L.footerLines.length>5)salesPosterLayout.auditIssue(ctx,'免责附注超过5行，建议精简');
 if(L.footerLines.length&&L.footSize<16)salesPosterLayout.auditIssue(ctx,'附注字号偏小');
 if(type==='top'&&(L.bodyHeight-28)/10<75)salesPosterLayout.auditIssue(ctx,'TOP10 行高偏小');
 if(research?.chart?.lines?.length>8&&!['brandStack','brandRibbon','bars','scatter','heatmap','brandGrowth','dualBrandShareComparison','brandContributionPair'].includes(research.chart.kind))salesPosterLayout.auditIssue(ctx,'曲线较多，建议减少机型或分组');
 if(research?.chart?.kind==='heatmap'&&(research.chart.periods.length>8||research.chart.lines.length>8))salesPosterLayout.auditIssue(ctx,'热力矩阵类别较多，建议降低每轴类别上限或使用9:16');
 return true;
}
function showPosterAudit(a){
 const node=$('posterLayoutQuality');if(!node)return;
 const errors=[...a.errors],warnings=[...a.warnings],issues=errors.length?errors:warnings;
 node.hidden=issues.length===0;
 const message=errors.length?'海报布局不可导出：'+issues.join('；')+'。请缩短附注、减少留白或切换比例。':warnings.length?'海报可读性提示：'+issues.join('；')+'。仍可导出，请核对预览。':'';
 const cls='msg studio-layout-warning '+(errors.length?'bad':'warn');
 if(node.className!==cls)node.className=cls;if(node.textContent!==message)node.textContent=message;
}
function posterRule(...args){return window.SalesResearch.posterFrame.posterRule(...args);}
function getPosterLayout(ctx,W,H,type,o,right,bottom,copy=getPosterCopy(type,o)){
 const safeRight=W-Math.round(W*right),safeBottom=H-Math.round(H*bottom),S=salesPosterLayout.POSTER_SPACE,T=salesPosterLayout.MOBILE_POSTER_TYPE;
 const outer=PosterThemes.geometry(W,H).card;
 const left=outer.x+S.md,rightEdge=Math.min(outer.x+outer.width-S.md,safeRight-S.sm),width=rightEdge-left;
 const cardX=left,cardRight=rightEdge;
 const footSize=salesPosterLayout.posterTypeSize('footer',salesPosterLayout.posterDp(salesPosterLayout.POSTER_DESIGN.type.caption));
 const disclaimer=String(copy.disclaimer??'').trim();
 const footerCopy=['top','versus','brands','leader'].includes(type)&&!disclaimer.includes('万台')?'销量单位：万台'+(disclaimer?' · '+disclaimer:''):disclaimer;
 const footerLines=salesPosterLayout.posterRoleWrap(ctx,'footer',footerCopy,width,footSize,'400');
 const brandNote=type==='brands'&&o.brands.length>0;
 const brandLines=brandNote?salesPosterLayout.posterRoleWrap(ctx,'footer',BRAND_FOOTER_NOTE,width,footSize,salesPosterLayout.POSTER_DESIGN.weight.caption):[];
 const footerBlock=salesPosterLayout.posterRoleBlock(ctx,'footer',[...brandLines,...footerLines],footSize,'400',0);
 const footerEnd=Math.min(outer.y+outer.height-S.md,safeBottom-S.sm);
 const footerY=footerEnd-footerBlock.height-(footerBlock.height?S.xs:0);
 const markLeft=String(copy.markLeft??'').trim(),markRight=String(copy.markRight??'').trim();
 let cursor=outer.y+S.md;
 const markLeftBlock=salesPosterLayout.posterRoleBlock(ctx,'markLeft',markLeft?[markLeft]:[],T.note,'600',cursor),markRightBlock=salesPosterLayout.posterRoleBlock(ctx,'markRight',markRight?[markRight]:[],T.note,'600',cursor);
 const markBlock={y:Math.max(markLeft?markLeftBlock.y:cursor,markRight?markRightBlock.y:cursor)};
 if(markLeft||markRight)cursor+=(PosterTypography.has('markLeft')||PosterTypography.has('markRight')?Math.max(markLeft?markLeftBlock.height:0,markRight?markRightBlock.height:0):T.note)+S.xs;
 const titleLines=salesPosterLayout.posterRoleWrap(ctx,'title',copy.title,width,T.title,'750'),subtitleLines=salesPosterLayout.posterRoleWrap(ctx,'subtitle',copy.subtitle,width,T.subtitle,'500');
 const tagLines=salesPosterLayout.posterRoleWrap(ctx,'tag',copy.tagLabel,width-S.md,T.note,'650');
 const titleBlock=salesPosterLayout.posterRoleBlock(ctx,'title',titleLines,T.title,'750',cursor);cursor+=titleBlock.height+(titleLines.length?S.sm:0);
 const subtitleBlock=salesPosterLayout.posterRoleBlock(ctx,'subtitle',subtitleLines,T.subtitle,'500',cursor);cursor+=subtitleBlock.height+(subtitleLines.length?S.xs:0);
 const tagTop=cursor,tagBlock=salesPosterLayout.posterRoleBlock(ctx,'tag',tagLines,T.note,'650',tagTop+S.xs);
 if(tagLines.length)cursor+=tagBlock.height+2*S.xs;
 const ruleY=cursor+S.xs,bodyTop=ruleY+S.sm,bodyBottom=footerY-S.sm;
 return {W,H,safeRight,safeBottom,left,right:rightEdge,width,cardX,cardRight,cardWidth:cardRight-cardX,bodyTop,bodyBottom,bodyHeight:bodyBottom-bodyTop,footerY,footerLines,brandNote,brandLines,footSize,copy,markLeft,markRight,markBlock,titleLines,subtitleLines,tagLines,titleBlock,subtitleBlock,tagBlock,tagTop,ruleY,footerBlock};
}
function posterFrame(ctx,L,o,p){
 const {left,right,width,markLeft,markRight,titleLines,subtitleLines,tagLines,markBlock,titleBlock,subtitleBlock,tagBlock,tagTop,ruleY}=L,T=salesPosterLayout.MOBILE_POSTER_TYPE,S=salesPosterLayout.POSTER_SPACE;
 if(markLeft)salesPosterLayout.posterRoleFit(ctx,'markLeft',markLeft,left,markBlock.y,T.note,p.accent,'600','left',width*.47);
 if(markRight)salesPosterLayout.posterRoleFit(ctx,'markRight',markRight,right,markBlock.y,T.note,p.sub,'600','right',width*.47);
 titleLines.forEach((v,i)=>salesPosterLayout.posterRoleFit(ctx,'title',v,left,titleBlock.y+i*titleBlock.step,T.title,p.ink,'750','left',width));
 subtitleLines.forEach((v,i)=>salesPosterLayout.posterRoleFit(ctx,'subtitle',v,left,subtitleBlock.y+i*subtitleBlock.step,T.subtitle,p.sub,'500','left',width));
 if(tagLines.length){
  const tagW=Math.min(width,Math.max(...tagLines.map(v=>salesPosterLayout.posterRoleMeasure(ctx,'tag',v,T.note,'650').width))+S.md);
  salesPosterLayout.rounded(ctx,left,tagTop,tagW,tagBlock.height+2*S.xs,salesPosterLayout.posterDp(6),p.panel2);
  tagLines.forEach((v,i)=>salesPosterLayout.posterRoleFit(ctx,'tag',v,left+S.md/2,tagBlock.y+i*tagBlock.step,T.note,p.accent,'650','left',tagW-S.md));
 }
 posterRule(ctx,left,right,ruleY,p);
}
function drawPosterFooter(ctx,L,p){
 const {left,right,width,footerY,footerLines,brandLines,footSize,footerBlock}=L;
 if(!footerLines.length&&!brandLines.length)return;
 posterRule(ctx,left,right,footerY,p);
 const audit=salesPosterLayout.posterAudits.get(ctx),previous=audit?.minTextSize;
 if(audit)audit.minTextSize=footSize;
 try{[...brandLines,...footerLines].forEach((line,i)=>salesPosterLayout.posterRoleFit(ctx,'footer',line,left,footerY+salesPosterLayout.POSTER_SPACE.xs+footerBlock.y+i*footerBlock.step,footSize,p.sub,'400','left',width));}
 finally{if(audit){if(previous===undefined)delete audit.minTextSize;else audit.minTextSize=previous;}}
}
function paintBar(...args){return window.SalesResearch.rankingPoster.paintBar(...args);}
// TOP10 approved design, in 360 logical units. At zero safety reserve,
// the rank and name columns start at approximately x=36 and x=66.

function drawTop(...args){return window.SalesResearch.rankingPoster.drawTop(...args);}
function chooseDuelModelLabel(...args){return window.SalesResearch.rankingPoster.chooseDuelModelLabel(...args);}
function drawDuel(...args){return window.SalesResearch.rankingPoster.drawDuel(...args);}
function drawBrands(...args){return window.SalesResearch.rankingPoster.drawBrands(...args);}
function drawLeader(...args){return window.SalesResearch.rankingPoster.drawLeader(...args);}

function drawSafeGuides(ctx,W,H,p){if(!socialState.safeEnabled||!socialState.safeGuides)return;const right=Math.max(0,Math.min(.35,socialState.safeRight/100)),bottom=Math.max(0,Math.min(.35,socialState.safeBottom/100));const rw=W*right,bh=H*bottom;ctx.save();ctx.fillStyle='rgba(255,80,110,0.12)';if(rw>0)ctx.fillRect(W-rw,0,rw,H);ctx.fillStyle='rgba(255,179,37,0.13)';if(bh>0)ctx.fillRect(0,H-bh,W,bh);ctx.setLineDash([12,10]);ctx.lineWidth=3;if(rw>0){ctx.strokeStyle='rgba(255,88,124,0.92)';ctx.beginPath();ctx.moveTo(W-rw,0);ctx.lineTo(W-rw,H);ctx.stroke();}if(bh>0){ctx.strokeStyle='rgba(255,176,31,0.95)';ctx.beginPath();ctx.moveTo(0,H-bh);ctx.lineTo(W,H-bh);ctx.stroke();}ctx.setLineDash([]);if(rw>0){salesPosterLayout.rounded(ctx,W-rw-248,32,220,42,14,'rgba(255,88,124,0.92)');salesPosterLayout.canvasText(ctx,'右侧交互安全区 '+Math.round(right*100)+'%',W-rw-138,60,20,'#ffffff','800','center',200)}if(bh>0){salesPosterLayout.rounded(ctx,34,H-bh-56,236,42,14,'rgba(255,176,31,0.96)');salesPosterLayout.canvasText(ctx,'底部文案安全区 '+Math.round(bottom*100)+'%',152,H-bh-28,20,'#12202f','900','center',220)}ctx.restore()}

function drawImageWatermark(...args){return window.SalesResearch.posterFrame.drawImageWatermark(...args);}

function drawPoster(type,canvas,o=socialData(),showGuides=false,pixelRatio=1,publication=null){
 return PosterTypography.withProfile(publication?publication.typography:posterTypographyConfig,type,()=>drawPosterWithTypography(type,canvas,o,showGuides,pixelRatio,publication));
}
function drawPosterWithTypography(type,canvas,o,showGuides,pixelRatio,publication){
 const state=publication?.state||socialState,research=publication?publication.research:socialResearchSnapshot;
 const H=state.ratio==='9:16'?1920:1440,W=1080;
 canvas.width=Math.round(W*pixelRatio);canvas.height=Math.round(H*pixelRatio);
 const ctx=canvas.getContext('2d',{alpha:false});
 ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
 const p=publication?.palette||socialPalettes[state.theme];
 const right=state.safeEnabled?Math.max(0,Math.min(.35,state.safeRight/100)):0;
 const bottom=state.safeEnabled?Math.max(0,Math.min(.35,state.safeBottom/100)):0;
 const audit={errors:new Set(),warnings:new Set()};salesPosterLayout.posterAudits.set(ctx,audit);
 const L=getPosterLayout(ctx,W,H,type,o,right,bottom,publication?.copy||getPosterCopy(type,o));
 audit.safeRight=L.safeRight;audit.safeBottom=L.safeBottom;
 const layoutOK=auditPosterGeometry(ctx,L,type,isResearchTemplate(type)?research:null);
 drawPosterBackdrop(ctx,W,H,p);
 ctx.save();
 // Clip content (not background) to independently computed safe boundaries.
 ctx.beginPath();ctx.rect(0,0,L.safeRight,L.safeBottom);ctx.clip();
 posterFrame(ctx,L,o,p);
 if(layoutOK){
 salesPosterLayout.withPosterBody(ctx,()=>{
 if(type==='top')drawTop(ctx,L,o,p);
 else if(type==='versus')drawDuel(ctx,L,o,p,state);
 else if(type==='brands')drawBrands(ctx,L,o,p);
 else if(isResearchTemplate(type)){const copy=publication?.copy||getPosterCopy(type,o);drawResearchPosterContent(ctx,L,p,{...research,chartNote:copy.chartNote??research?.chartNote??''});}
 else drawLeader(ctx,L,o,p);
 });
 drawPosterFooter(ctx,L,p);
 }
 if(!layoutOK){salesPosterLayout.posterFitText(ctx,'布局空间不足，请调整留白或附注',L.left,Math.min(L.safeBottom-20,360),32,p.warn,'800','left',L.width);}
 if(layoutOK&&!(publication?publication.ready:canDownloadSocial(o,type))){
  ctx.save();ctx.translate(L.left+L.width/2,L.bodyTop+L.bodyHeight/2);ctx.rotate(-.18);
  salesPosterLayout.rounded(ctx,-L.width*.46,-58,L.width*.92,120,15,'#dfe7ef');ctx.globalAlpha=.96;
  salesPosterLayout.posterFitText(ctx,isResearchTemplate(type)?'当前专题无可发布数据':o.canPublish?'名称待补全 · 暂勿发布':o.fit.k?'标定冲突 · 请核对':'待标定 · 不可发布',0,19,59,p.warn,'900','center',L.width*.85);
  ctx.restore();
 }
 ctx.restore();
 drawImageWatermark(ctx,W,H,right,bottom,publication?.watermark||watermarkState,state,p);
 salesPosterLayout.posterAudits.delete(ctx);
 if(showGuides)drawSafeGuides(ctx,W,H,p);
 if(showGuides&&!publication){
  showPosterAudit(audit);
  const unavailable=publicationJob.busy||audit.errors.size>0;
  const singleDisabled=unavailable||!canDownloadSocial(o,type);
  $('downloadCard').disabled=singleDisabled;
  $('downloadVersions').disabled=singleDisabled||!socialState.safeEnabled;
  $('downloadAllCards').disabled=unavailable||!canDownloadSocial(o,isResearchTemplate(type)?type:'bundle');
 }
 return {errors:[...audit.errors],warnings:[...audit.warnings]};
}

function drawTrackerTrendPoster(...args){return window.SalesResearch.researchPoster.drawTrackerTrendPoster(...args);}

function drawResearchPosterContent(...args){return window.SalesResearch.researchPoster.drawResearchPosterContent(...args);}

// Shared content renderer: the studio supplies its poster body, while direct PNG
// supplies a flexible chart-sized canvas with no social safe area or frame.
// Mobile two-period ribbons: measured columns, fixed readable fonts and collision-aware labels.
// Stack values are numeric labels, including the percent sign, not body copy.
function drawPosterRibbon(...args){return window.SalesResearch.researchPoster.drawPosterRibbon(...args);}
function drawResearchChartContent(...args){return window.SalesResearch.researchPoster.drawResearchChartContent(...args);}

// Direct research PNG: vector-style Canvas re-render from a frozen data snapshot,
// not a bitmap copy of the visible SVG/Canvas and not a social poster.
function researchDirectGeometry(...args){return window.SalesResearch.posterPNG.researchDirectGeometry(...args);}
function wrapDirectResearchText(...args){return window.SalesResearch.posterPNG.wrapDirectResearchText(...args);}
function drawDirectResearchTable(...args){return window.SalesResearch.posterPNG.drawDirectResearchTable(...args);}
async function exportResearchChartPNG(...args){return window.SalesResearch.posterPNG.exportResearchChartPNG(...args);}
