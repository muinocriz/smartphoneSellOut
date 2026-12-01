(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const { drawDataCard, posterRule } = namespace.posterFrame;
  const salesPosterLayout = namespace.posterLayout;

  function posterHeading(type){const titles={top:'热销机型 TOP10',versus:'同榜机型 销量 PK',brands:'品牌上榜实力',leader:'榜首究竟有多强？'};const subs={top:'本榜单前十名 · 销量估算',versus:'同一榜单 · 销量差距',brands:'各品牌入榜销量与占比',leader:'榜首差距与样本销量占比'};return {title:titles[type],sub:subs[type]}}

  function paintBar(ctx,x,y,w,h,ratio,p,highlight=false,brandColor=null){
   if(w<=0||h<=0)return;
   salesPosterLayout.rounded(ctx,x,y,w,h,h/2,p.track);
   salesPosterLayout.rounded(ctx,x,y,Math.max(ratio>0?2:0,w*Math.min(1,Math.max(0,Number(ratio)||0))),h,h/2,brandColor||(highlight?p.bar2:p.bar));
  }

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

  namespace.rankingPoster = Object.freeze({
    posterHeading, paintBar, TOP10_DESIGN, drawTop, chooseDuelModelLabel, drawDuel, drawBrands,
    drawLeader

  });
})(window);
