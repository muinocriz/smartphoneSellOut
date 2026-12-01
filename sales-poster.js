/* Poster geometry, safety zones, watermark and template renderers. */
const salesPosterLayout = window.SalesResearch.posterLayout;
const salesPosterChartLayout = window.SalesResearch.posterChartLayout;

function posterHeading(type){const titles={top:'热销机型 TOP10',versus:'同榜机型 销量 PK',brands:'品牌上榜实力',leader:'榜首究竟有多强？'};const subs={top:'本榜单前十名 · 销量估算',versus:'同一榜单 · 销量差距',brands:'各品牌入榜销量与占比',leader:'榜首差距与样本销量占比'};return {title:titles[type],sub:subs[type]}}
// 与市场份额模块统一为浅灰蓝画布 + 白色圆角海报卡片。
// Theme-colored exterior + white editorial content card.
function drawPosterBackdrop(ctx,W,H,p){
 const {card:{x,y,width:w,height:h,rx:r},dotStep:step,dotOpacity}=PosterThemes.geometry(W,H);
 ctx.save();
 const gradient=ctx.createLinearGradient(0,0,0,H);
 gradient.addColorStop(0,p.bgTop);gradient.addColorStop(1,p.bgBottom);
 ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H);
 ctx.shadowColor='rgba(34,60,96,0.11)';
 // Canvas 阴影参数不随坐标矩阵缩放，单独补偿像素倍率。
 const pixelRatio=ctx.getTransform().a;
 ctx.shadowBlur=21*pixelRatio;ctx.shadowOffsetY=7*pixelRatio;
 salesPosterLayout.rounded(ctx,x,y,w,h,r,'#ffffff');
 ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;
 ctx.strokeStyle=p.hair;ctx.lineWidth=1.6;
 ctx.beginPath();ctx.roundRect(x+.8,y+.8,w-1.6,h-1.6,r);ctx.stroke();
 ctx.save();ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.clip();
 ctx.fillStyle=p.ink;ctx.globalAlpha=dotOpacity;
 for(let gy=y+2;gy<y+h;gy+=step){
  for(let gx=x+2;gx<x+w;gx+=step)ctx.fillRect(gx,gy,2,2);
 }
 ctx.restore();ctx.restore();
}
// Inner cards use the same white surface and themed border as the retired Market Share page.
function drawDataCard(ctx,x,y,w,h,p,r=Math.round(1080*window.PosterThemes.layout.innerRadiusRatio)){
 ctx.save();
 const pixelRatio=ctx.getTransform().a;
 ctx.shadowColor='rgba(34,60,96,0.065)';ctx.shadowBlur=13*pixelRatio;ctx.shadowOffsetY=5*pixelRatio;
 salesPosterLayout.rounded(ctx,x,y,w,h,r,'#ffffff');
 ctx.restore();
 ctx.strokeStyle=p.hair;ctx.lineWidth=1.6;
 ctx.beginPath();ctx.roundRect(x+.8,y+.8,w-1.6,h-1.6,r);ctx.stroke();
}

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
function posterRule(ctx,x1,x2,y,p){
 ctx.strokeStyle=p.hair;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x1,y);ctx.lineTo(x2,y);ctx.stroke();
}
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
function paintBar(ctx,x,y,w,h,ratio,p,highlight=false,brandColor=null){
 if(w<=0||h<=0)return;
 salesPosterLayout.rounded(ctx,x,y,w,h,h/2,p.track);
 salesPosterLayout.rounded(ctx,x,y,Math.max(ratio>0?2:0,w*Math.min(1,Math.max(0,Number(ratio)||0))),h,h/2,brandColor||(highlight?p.bar2:p.bar));
}
// TOP10 approved design, in 360 logical units. At zero safety reserve,
// the rank and name columns start at approximately x=36 and x=66.
const TOP10_DESIGN=Object.freeze({rank:salesPosterLayout.POSTER_DESIGN.type.rank,name:salesPosterLayout.POSTER_DESIGN.type.label,value:salesPosterLayout.POSTER_DESIGN.type.value,weight:salesPosterLayout.POSTER_DESIGN.weight.body,inset:16,rankColumn:30,valueGap:8,bar:4});
function drawTop(ctx,L,o,p){
 const entries=o.models.slice(0,10);if(!entries.length)return;
 const {cardX,cardRight,cardWidth,bodyTop,bodyBottom}=L,D=TOP10_DESIGN,S=salesPosterLayout.POSTER_SPACE;
 const rankSize=salesPosterLayout.posterTypeSize('rank',salesPosterLayout.posterDp(D.rank)),nameSize=salesPosterLayout.posterTypeSize('model',salesPosterLayout.posterDp(D.name)),valueSize=salesPosterLayout.posterTypeSize('sale',salesPosterLayout.posterDp(D.value)),weight=D.weight;
 const left=cardX+salesPosterLayout.posterDp(D.inset),right=cardRight-salesPosterLayout.posterDp(D.inset),rankW=salesPosterLayout.posterDp(D.rankColumn),nameX=left+rankW;
 const values=entries.map(m=>o.fit.k===null?'待标定':displayWan(m.sale));
 const saleW=Math.max(...values.map(v=>salesPosterLayout.posterRoleMeasure(ctx,'sale',v,valueSize,weight).width))+salesPosterLayout.posterDp(1);
 const nameW=right-nameX-saleW-salesPosterLayout.posterDp(D.valueGap);
 const step=(bodyBottom-bodyTop-2*S.sm)/entries.length,max=entries[0].pixels||1;
 if(!salesPosterLayout.auditPlot(ctx,nameW,step,'榜单行',salesPosterLayout.posterDp(70),salesPosterLayout.posterDp(24)))return;
 if(step<Math.max(salesPosterLayout.posterDp(22),Math.max(rankSize,nameSize,valueSize)*1.6)){salesPosterLayout.auditIssue(ctx,'TOP10 行高不足以容纳文字及进度条，请精简文案或调整安全区',true);return;}
 drawDataCard(ctx,cardX,bodyTop,cardWidth,bodyBottom-bodyTop,p);
 entries.forEach((m,i)=>{
  const y=bodyTop+S.sm+i*step,base=y+step*.55,barH=salesPosterLayout.posterDp(D.bar);
  if(i===0)salesPosterLayout.rounded(ctx,cardX+S.xs,y,cardWidth-2*S.xs,step-salesPosterLayout.posterDp(1),salesPosterLayout.posterDp(4),p.panel2);
  const ink=i===0?p.bar2:p.ink;
  salesPosterLayout.posterRoleFit(ctx,'rank',String(m.rank).padStart(2,'0'),left,base,rankSize,p.accent,weight,'left',rankW-S.xs);
  salesPosterLayout.posterRoleFit(ctx,'model',m.name,nameX,base,nameSize,ink,weight,'left',nameW);
  salesPosterLayout.posterRoleFit(ctx,'sale',values[i],right,base,valueSize,ink,weight,'right',saleW);
  paintBar(ctx,nameX,y+step*.77,right-nameX,barH,m.pixels/max,p,i===0);
 });
}
function chooseDuelModelLabel(ctx,original,maxWidth,baseSize=43){
 const full=String(original||'').trim().replace(/\s+/g,' ');
 const short=full.replace(/^(?:OSTA\s*星芒|星芒\s*OSTA|OSTA|星芒|华为|荣耀|小米|REDMI|OPPO|vivo|iQOO|一加|苹果|Apple)\s*(?:[·・:：—-]\s*)?/i,'').trim();
 baseSize=salesPosterLayout.posterTypeSize('model',baseSize);
 const label=salesPosterLayout.posterRoleMeasure(ctx,'model',full,baseSize,'800').width<=maxWidth?full:(short||full);
 let size=baseSize;while(size>20&&PosterTypography.withRole('model',()=>salesPosterLayout.measureMixedCanvas(ctx,label,size,'800')).width>maxWidth)size--;
 return {text:label,size};
}
function drawDuel(ctx,L,o,p,state=socialState){
 const a=o.models[state.duelA]||o.models[0],b=o.models[state.duelB]||o.models[1];if(!a||!b)return;
 const {left,right,width,bodyTop,bodyHeight}=L;
 const ratio=Math.max(.00001,a.pixels)/Math.max(.00001,b.pixels);
 const gap=salesPosterLayout.POSTER_SPACE.sm,w=(width-gap)/2,panelH=bodyHeight*.56,y=bodyTop,T=salesPosterLayout.MOBILE_POSTER_TYPE;
 [[a,0],[b,1]].forEach(([m,i])=>{
  const x=left+i*(w+gap),ix=x+salesPosterLayout.POSTER_SPACE.sm,iw=w-2*salesPosterLayout.POSTER_SPACE.sm,seriesColor=i===0?p.bar2:p.bar;
  drawDataCard(ctx,x,y,w,panelH,p);
  salesPosterLayout.posterRoleFit(ctx,'rank',(i?'对比机型':'参考机型')+' · 第 '+m.rank+' 名',ix,y+panelH*.13,Math.min(T.value,panelH*.105),seriesColor,'500','left',iw);
  const model=chooseDuelModelLabel(ctx,m.name,iw,Math.min(T.label,panelH*.12));
  salesPosterLayout.posterRoleFitBounded(ctx,'model',model.text,ix,y+panelH*.32,model.size,p.ink,'500','left',iw);
  posterRule(ctx,ix,ix+iw,y+panelH*.40,p);
  salesPosterLayout.posterRoleFit(ctx,'metric','估算销量',ix,y+panelH*.54,Math.min(T.value,panelH*.105),p.sub,'500','left',iw);
  salesPosterLayout.posterRoleFit(ctx,'sale',o.fit.k!==null?displayWan(m.sale):'待标定',ix,y+panelH*.74,Math.min(68,panelH*.17),p.ink,'830','left',iw);
  paintBar(ctx,ix,y+panelH*.91,iw,Math.min(15,panelH*.04),m.pixels/Math.max(1,a.pixels,b.pixels),p,i===0,seriesColor);
 });
 const y2=y+panelH+18,h=bodyHeight-panelH-18,high=a.pixels>=b.pixels?a:b;
 // Bottom summaries are laid out in their own vertical band, not a scaled image.
 salesPosterLayout.posterRoleFit(ctx,'metric','销量比例',left,y2+h*.13,Math.min(29,h*.115),p.sub,'720','left',width);
 salesPosterLayout.posterRoleFit(ctx,'model','销量较高：'+high.name,left,y2+h*.28,Math.min(27,h*.105),p.sub,'620','left',width);
 salesPosterLayout.posterRoleFit(ctx,'ratio',displayTimes(Math.max(ratio,1/ratio)),left,y2+h*.58,Math.min(103,h*.26),p.accent,'900','left',width);
 salesPosterLayout.posterRoleFit(ctx,'metric','两款估算销量差值',left,y2+h*.75,Math.min(28,h*.10),p.sub,'700','left',width);
 salesPosterLayout.posterRoleFit(ctx,'difference',o.fit.k===null?'待标定':displayWan(Math.abs(a.sale-b.sale)),left,y2+h*.96,Math.min(60,h*.19),p.ink,'830','left',width);
}
function drawBrands(ctx,L,o,p){
 const brands=o.brands.slice(0,7);if(!brands.length)return;
 const {cardX,cardRight,cardWidth,bodyTop,bodyBottom}=L,T=salesPosterLayout.MOBILE_POSTER_TYPE,S=salesPosterLayout.POSTER_SPACE;
 const left=cardX+S.md,right=cardRight-S.md,width=right-left,n=brands.length,first=brands[0].pixels||1;
 const heading=salesPosterLayout.posterRoleWrap(ctx,'metric',`品牌系列榜 · ${n} 组｜上榜合计 ${o.models.length} 条`,width,T.note,'500');
 const head=salesPosterLayout.posterRoleBlock(ctx,'metric',heading,T.note,'500',bodyTop+S.md);
 const top=bodyTop+S.md+head.height+S.xs;
 const rows=brands.map((b,i)=>{
  const name=`${i+1}. ${window.BrandUtils.groupLabel(b.brand)}（${b.count}款）`,sale=`${displayWan(b.sale)} · ${fmt(b.share*100,1)}%`;
  const labelWidth=salesPosterLayout.posterRoleMeasure(ctx,'brand',name,T.label,'600').width,saleWidth=salesPosterLayout.posterRoleMeasure(ctx,'sale',sale,T.value,'500').width;
  const stacked=labelWidth+saleWidth+S.xs>width;
  const hero=salesPosterLayout.posterRoleWrap(ctx,'model','主力爆款：'+b.hero,width,T.value,'500');
  const customized=PosterTypography.has('brand')||PosterTypography.has('sale'),main=customized?salesPosterLayout.posterRoleBlock(ctx,'brand',[name],T.label,'600',0):salesPosterLayout.posterBlock(ctx,[name,sale],T.label,'600',0),extra=stacked?salesPosterLayout.posterTypeSize('sale',T.note)+S.xs:0;
  const heroBlock=salesPosterLayout.posterRoleBlock(ctx,'model',hero,T.value,'500',0);
  return {b,name,sale,stacked,hero,heroBlock,needed:(customized?Math.max(salesPosterLayout.posterTypeSize('brand',T.label),salesPosterLayout.posterTypeSize('sale',T.value),main.height):Math.max(T.label,main.y+T.label*.15))+extra+salesPosterLayout.posterDp(2+3+2)+heroBlock.height+salesPosterLayout.posterDp(4)};
 });
 const totalNeeded=rows.reduce((sum,r)=>sum+r.needed,0),available=bodyBottom-S.md-top;
 if(available<totalNeeded){salesPosterLayout.auditIssue(ctx,'品牌榜当前文案、安全区及行数无法同时满足手机字号与留白，请精简重复说明或减少安全区；必要时使用9:16',true);return;}
 drawDataCard(ctx,cardX,bodyTop,cardWidth,bodyBottom-bodyTop,p);
 heading.forEach((v,i)=>salesPosterLayout.posterRoleFit(ctx,'metric',v,left,head.y+i*head.step,T.note,p.sub,'500','left',width));
 let rowTop=top;const extraGap=(available-totalNeeded)/n;
 rows.forEach(({b,name,sale,stacked,hero,heroBlock,needed},i)=>{
  const y=rowTop+extraGap/2,hot=i===0;rowTop+=needed+extraGap;
  salesPosterLayout.posterRoleFit(ctx,'brand',name,left,y+salesPosterLayout.posterTypeSize('brand',T.label)*.85,T.label,p.ink,'600','left',width);
  let baseline=y+Math.max(salesPosterLayout.posterTypeSize('brand',T.label),salesPosterLayout.posterTypeSize('sale',T.value))*.85;
  if(stacked)baseline+=salesPosterLayout.posterTypeSize('sale',T.note)+S.xs;
  salesPosterLayout.posterRoleFit(ctx,'sale',sale,right,baseline,T.value,hot?p.bar2:p.ink,'500','right',width);
  const barY=baseline+salesPosterLayout.posterDp(4);paintBar(ctx,left,barY,width,salesPosterLayout.posterDp(3),b.pixels/first,p,hot,window.BrandUtils.color(b.brand));
  hero.forEach((v,j)=>salesPosterLayout.posterRoleFit(ctx,'model',v,left,barY+salesPosterLayout.posterDp(5)+heroBlock.y+j*heroBlock.step,T.value,p.sub,'500','left',width));
 });
}
function drawLeader(ctx,L,o,p){
 const a=o.models[0],b=o.models[1];if(!a||!b)return;
 const {left,right,width,bodyTop:y,bodyHeight:h}=L;
 const heroH=h*.32,innerX=left+28,innerW=width-56;
 drawDataCard(ctx,left,y,width,heroH,p);
 salesPosterLayout.posterRoleFit(ctx,'rank','本榜第一名',innerX,y+heroH*.22,Math.min(28,heroH*.14),p.accent,'750','left',innerW);
 salesPosterLayout.posterRoleFit(ctx,'model',a.name,innerX,y+heroH*.51,Math.min(salesPosterLayout.MOBILE_POSTER_TYPE.label,heroH*.24),p.ink,'500','left',innerW);
 salesPosterLayout.posterRoleFit(ctx,'sale',o.fit.k===null?'待标定':displayWan(a.sale),innerX,y+heroH*.87,Math.min(83,heroH*.32),p.ink,'850','left',innerW);
 const midY=y+heroH+18,midH=h*.33-18;
 salesPosterLayout.posterRoleFit(ctx,'metric','第一名对比第二名',left,midY+midH*.13,Math.min(30,midH*.13),p.sub,'650','left',width);
 salesPosterLayout.posterRoleFit(ctx,'ratio','约 '+displayTimes(o.ratio),left,midY+midH*.48,Math.min(76,midH*.32),p.accent,'900','left',width);
 salesPosterLayout.posterRoleFit(ctx,'metric','领先估算销量',left,midY+midH*.67,Math.min(28,midH*.13),p.sub,'650','left',width);
 salesPosterLayout.posterRoleFit(ctx,'difference',o.fit.k===null?'待标定':displayWan(a.sale-b.sale),left,midY+midH*.95,Math.min(51,midH*.25),p.ink,'780','left',width);
 const lowY=y+h*.65+8,lowH=h*.35-8;
 posterRule(ctx,left,right,lowY,p);
 salesPosterLayout.posterRoleFit(ctx,'metric','样本内销量集中度',left,lowY+lowH*.19,Math.min(32,lowH*.16),p.ink,'760','left',width);
 [['TOP3占比',o.top3],['TOP5占比',o.top5]].forEach(([label,val],i)=>{
  const yy=lowY+lowH*(.40+i*.33);
  salesPosterLayout.posterRoleFit(ctx,'metric',label,left,yy,Math.min(29,lowH*.13),p.sub,'650','left',width*.5);
  salesPosterLayout.posterRoleFit(ctx,'share',displayPct(val),right,yy,Math.min(38,lowH*.17),p.ink,'830','right',width*.45);
  paintBar(ctx,left,yy+lowH*.06,width,Math.min(16,lowH*.065),val,p,i===0);
 });
}

function drawSafeGuides(ctx,W,H,p){if(!socialState.safeEnabled||!socialState.safeGuides)return;const right=Math.max(0,Math.min(.35,socialState.safeRight/100)),bottom=Math.max(0,Math.min(.35,socialState.safeBottom/100));const rw=W*right,bh=H*bottom;ctx.save();ctx.fillStyle='rgba(255,80,110,0.12)';if(rw>0)ctx.fillRect(W-rw,0,rw,H);ctx.fillStyle='rgba(255,179,37,0.13)';if(bh>0)ctx.fillRect(0,H-bh,W,bh);ctx.setLineDash([12,10]);ctx.lineWidth=3;if(rw>0){ctx.strokeStyle='rgba(255,88,124,0.92)';ctx.beginPath();ctx.moveTo(W-rw,0);ctx.lineTo(W-rw,H);ctx.stroke();}if(bh>0){ctx.strokeStyle='rgba(255,176,31,0.95)';ctx.beginPath();ctx.moveTo(0,H-bh);ctx.lineTo(W,H-bh);ctx.stroke();}ctx.setLineDash([]);if(rw>0){salesPosterLayout.rounded(ctx,W-rw-248,32,220,42,14,'rgba(255,88,124,0.92)');salesPosterLayout.canvasText(ctx,'右侧交互安全区 '+Math.round(right*100)+'%',W-rw-138,60,20,'#ffffff','800','center',200)}if(bh>0){salesPosterLayout.rounded(ctx,34,H-bh-56,236,42,14,'rgba(255,176,31,0.96)');salesPosterLayout.canvasText(ctx,'底部文案安全区 '+Math.round(bottom*100)+'%',152,H-bh-28,20,'#12202f','900','center',220)}ctx.restore()}

function drawImageWatermark(ctx,W,H,right,bottom,wm=watermarkState,state=socialState,p=socialPalettes[state.theme]){
 const params=PosterWatermark.parameters(wm);
 if(!params)return;
 const {diagonal,text,opacity,size,gap}=params;
 const safeRight=state.safeEnabled?W*(1-right):W-22;
 const safeBottom=state.safeEnabled?H*(1-bottom):H-22;
 const left=25,top=25,usableWidth=Math.max(1,safeRight-left-8),usableHeight=Math.max(1,safeBottom-top-8);
 const cx=left+usableWidth/2,cy=top+usableHeight/2;
 ctx.save();ctx.beginPath();ctx.rect(left,top,usableWidth,usableHeight);ctx.clip();
 ctx.fillStyle=(p?.muted||'#425772');ctx.globalAlpha=opacity;ctx.font=salesPosterLayout.posterFont(ctx,salesPosterLayout.posterTypeSize('watermark',size),'700',salesPosterLayout.CJK_FONT,'watermark');
 ctx.textAlign='center';ctx.textBaseline='middle';
 if(diagonal){
  ctx.translate(cx,cy);ctx.rotate(-28*Math.PI/180);
  const span=Math.hypot(W,H)+gap*2;let row=0;
  for(let y=-span/2;y<span/2;y+=gap){
   for(let x=-span/2+(row%2?gap/2:0);x<span/2;x+=gap)ctx.fillText(text,x,y);
   row++;
  }
 }else{
  ctx.fillText(text,cx,cy,usableWidth*.86);
 }
 ctx.restore();
}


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

// Shared content renderer: the studio supplies its poster body, while direct PNG
// supplies a flexible chart-sized canvas with no social safe area or frame.
// Mobile two-period ribbons: measured columns, fixed readable fonts and collision-aware labels.
// Stack values are numeric labels, including the percent sign, not body copy.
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




// Direct research PNG: vector-style Canvas re-render from a frozen data snapshot,
// not a bitmap copy of the visible SVG/Canvas and not a social poster.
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
async function exportResearchChartPNG(snapshot,{palette,watermark,width}){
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
  salesPosterLayout.withPosterBody(ctx,()=>{if(snapshot.chart)drawResearchChartContent(ctx,p,{...snapshot,chartNote:''},box);
  else if(snapshot.table)drawDirectResearchTable(ctx,p,snapshot.table,box);});
  notes.forEach((line,i)=>salesPosterLayout.posterCaption(ctx,line,padding,box.bottom+salesPosterLayout.POSTER_SPACE.sm+noteBlock.y+i*noteBlock.step,p.sub,'left',geometry.width));
  drawImageWatermark(ctx,logicalW,logicalH,0,0,watermark,{safeEnabled:false},p);
  warnings=[...audit.warnings];salesPosterLayout.posterAudits.delete(ctx);
   if(audit.errors.size)throw Error([...audit.errors].join('；')+'，请缩短区间或减少展示项目');
 });
 return {blob,width:outputWidth,warnings};
}
