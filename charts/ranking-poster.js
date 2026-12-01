(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const { posterRule } = namespace.posterFrame;
  const salesPosterLayout = namespace.posterLayout;

  function posterHeading(type){const titles={top:'热销机型 TOP10',versus:'同榜机型 销量 PK',brands:'品牌上榜实力',leader:'榜首究竟有多强？'};const subs={top:'本榜单前十名 · 销量估算',versus:'同一榜单 · 销量差距',brands:'各品牌入榜销量与占比',leader:'榜首差距与样本销量占比'};return {title:titles[type],sub:subs[type]}}

  function paintBar(ctx,x,y,w,h,ratio,p,highlight=false,brandColor=null){
   if(w<=0||h<=0)return;
   const valueWidth=Math.max(ratio>0?2:0,w*Math.min(1,Math.max(0,Number(ratio)||0)));
   ctx.fillStyle=p.track;
   ctx.fillRect(x,y,w,h);
   ctx.fillStyle=brandColor||(highlight?p.bar2:p.bar);
   ctx.fillRect(x,y,valueWidth,h);
  }

  const TOP10_DESIGN=Object.freeze({rank:salesPosterLayout.POSTER_DESIGN.type.rank,name:salesPosterLayout.POSTER_DESIGN.type.label,value:salesPosterLayout.POSTER_DESIGN.type.value,weight:salesPosterLayout.POSTER_DESIGN.weight.body,inset:16,rankColumn:30,valueGap:8,bar:4});

  function drawTop(ctx,L,o,p){
   const entries=o.models.slice(0,10);if(!entries.length)return;
   const {left:bodyLeft,right:bodyRight,bodyTop,bodyBottom}=L,D=TOP10_DESIGN,S=salesPosterLayout.POSTER_SPACE;
   const rankSize=salesPosterLayout.posterTypeSize('rank',salesPosterLayout.posterDp(D.rank)),nameSize=salesPosterLayout.posterTypeSize('model',salesPosterLayout.posterDp(D.name)),valueSize=salesPosterLayout.posterTypeSize('sale',salesPosterLayout.posterDp(D.value)),weight=D.weight;
   const left=bodyLeft+salesPosterLayout.posterDp(D.inset),right=bodyRight-salesPosterLayout.posterDp(D.inset),rankW=salesPosterLayout.posterDp(D.rankColumn),nameX=left+rankW;
   const values=entries.map(m=>o.fit.k===null?'待标定':displayWan(m.sale));
   const saleW=Math.max(...values.map(v=>salesPosterLayout.posterRoleMeasure(ctx,'sale',v,valueSize,weight).width))+salesPosterLayout.posterDp(1);
   const nameW=right-nameX-saleW-salesPosterLayout.posterDp(D.valueGap);
   const step=(bodyBottom-bodyTop-2*S.sm)/entries.length,max=entries[0].pixels||1;
   if(!salesPosterLayout.auditPlot(ctx,nameW,step,'榜单行',salesPosterLayout.posterDp(70),salesPosterLayout.posterDp(24)))return;
   if(step<Math.max(salesPosterLayout.posterDp(22),Math.max(rankSize,nameSize,valueSize)*1.6)){salesPosterLayout.auditIssue(ctx,'TOP10 行高不足以容纳文字及进度条，请精简文案或调整安全区',true);return;}
   entries.forEach((m,i)=>{
    const y=bodyTop+S.sm+i*step,base=y+step*.55,barH=salesPosterLayout.posterDp(D.bar);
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
   const {left:bodyLeft,right:bodyRight,bodyTop,bodyBottom}=L,T=salesPosterLayout.MOBILE_POSTER_TYPE,S=salesPosterLayout.POSTER_SPACE;
   const left=bodyLeft+S.md,right=bodyRight-S.md,width=right-left,n=brands.length,first=brands[0].pixels||1;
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

  function leaderCumulativeProfile(models,total){
   const n=models.length;
   const sum=total>0?total:models.reduce((acc,m)=>acc+(Number(m.pixels)||0),0);
   if(n<2||!(sum>0))return null;
   const shares=[0];let cum=0;
   for(let i=0;i<n;i++){cum+=Math.max(0,Number(models[i].pixels)||0);shares.push(Math.min(1,cum/sum));}
   shares[n]=1;
   const d=Array.from({length:n},(_,i)=>shares[i+1]-shares[i]);
   const m=new Array(n+1).fill(0);
   m[0]=d[0];m[n]=d[n-1];
   for(let i=1;i<n;i++)m[i]=d[i-1]>0&&d[i]>0?(d[i-1]+d[i])/2:0;
   for(let i=0;i<n;i++){
    if(!(d[i]>0)){m[i]=0;m[i+1]=0;continue;}
    const a=m[i]/d[i],b=m[i+1]/d[i],s=a*a+b*b;
    if(s>9){const tau=3/Math.sqrt(s);m[i]=tau*a*d[i];m[i+1]=tau*b*d[i];}
   }
   const segments=Array.from({length:n},(_,i)=>({
    i,y0:shares[i],c1:shares[i]+m[i]/3,c2:shares[i+1]-m[i+1]/3,y1:shares[i+1]
   }));
   const evalY=(seg,u)=>{
    const t=1-u;
    return t*t*t*seg.y0+3*t*t*u*seg.c1+3*t*u*u*seg.c2+u*u*u*seg.y1;
   };
   const crossing=target=>{
    for(const seg of segments){
     if(seg.y1>=target){
      let lo=0,hi=1;
      for(let k=0;k<24;k++){const mid=(lo+hi)/2;if(evalY(seg,mid)<target)lo=mid;else hi=mid;}
      return {rank:seg.i+1,exactRank:seg.i+(lo+hi)/2,share:target};
     }
    }
    return null;
   };
   return {n,shares,segments,m50:crossing(.5),m80:crossing(.8)};
  }

  function drawLeader(ctx,L,o,p){
   const a=o.models[0],last=o.models[o.models.length-1];if(!a||o.models.length<2)return;
   const {left,right,width,bodyTop:y,bodyHeight:h}=L,S=salesPosterLayout.POSTER_SPACE;
   const scaleW=Math.min(1,width/920);
   // 1. 本榜第一名：左侧标识 + 机型名，右侧主销量与机型名共享基线
   const rankY=y+h*.074,heroBaseY=y+h*.168;
   const rankSize=salesPosterLayout.posterDp(12);
   salesPosterLayout.posterRoleFit(ctx,'rank','本榜第一名',left,rankY,rankSize,p.accent,'600','left',width*.55);
   const saleText=o.fit.k===null?'待标定':displayWan(a.sale);
   const saleBaseSize=o.fit.k===null?Math.min(54,h*.062):Math.min(114*scaleW,h*.125);
   const saleMaxW=width*.42;
   const saleMeasuredW=Math.min(saleMaxW,salesPosterLayout.posterRoleMeasure(ctx,'sale',saleText,saleBaseSize,'700').width);
   const nameMaxW=Math.max(120,width-saleMeasuredW-S.md);
   const nameSize=Math.min(64*scaleW,h*.072);
   salesPosterLayout.posterRoleFit(ctx,'model',a.name,left,heroBaseY,nameSize,p.ink,'700','left',nameMaxW);
   salesPosterLayout.posterRoleFit(ctx,'sale',saleText,right,heroBaseY,saleBaseSize,p.accent,'700','right',saleMaxW);

   // 2. 双栏核心指标（纯扁平无框线）
   const colRightX=left+width*.54,colLeftW=width*.50,colRightW=right-colRightX;
   const metricTitleY=y+h*.322,metricValY=y+h*.428;
   const metricTitleSize=salesPosterLayout.posterDp(12);
   const metricValSize=Math.min(76*scaleW,h*.084);
   salesPosterLayout.posterRoleFit(ctx,'metric','榜单末名对比',left,metricTitleY,metricTitleSize,p.ink,'700','left',colLeftW);
   salesPosterLayout.posterRoleFit(ctx,'metric','前三名集中度',colRightX,metricTitleY,metricTitleSize,p.ink,'700','left',colRightW);
   const tailRatio=last&&last.pixels>0?a.pixels/last.pixels:null;
   if(tailRatio!==null&&Number.isFinite(tailRatio)){
    const numText=fmt(tailRatio,2);
    const ratioSize=salesPosterLayout.posterTypeSize('ratio',metricValSize);
    const xSize=ratioSize*.75,dx=Math.max(2,ratioSize*.035);
    const numW=salesPosterLayout.posterRoleMeasure(ctx,'ratio',numText,metricValSize,'700').width;
    const xW=PosterTypography.withRole('ratio',()=>salesPosterLayout.measureMixedCanvas(ctx,'x',xSize,'600').width);
    const fitScale=numW+dx+xW>colLeftW?colLeftW/(numW+dx+xW):1;
    salesPosterLayout.posterRoleFitBounded(ctx,'ratio',numText,left,metricValY,ratioSize*fitScale,p.ink,'700','left',colLeftW);
    salesPosterLayout.posterRoleFitBounded(ctx,'ratio','x',left+(numW+dx)*fitScale,metricValY,xSize*fitScale,p.ink,'600','left',colLeftW);
   }else{
    salesPosterLayout.posterRoleFit(ctx,'ratio','—',left,metricValY,metricValSize,p.ink,'700','left',colLeftW);
   }
   salesPosterLayout.posterRoleFit(ctx,'share',displayPct(o.top3),colRightX,metricValY,metricValSize,p.ink,'700','left',colRightW);

   // 3. 累计销量占比折线图
   const chartTitleY=y+h*.568;
   salesPosterLayout.posterRoleFit(ctx,'metric','累计销量占比',left,chartTitleY,metricTitleSize,p.ink,'700','left',width);
   const profile=leaderCumulativeProfile(o.models,o.total);
   if(!profile)return;
   const axisSize=salesPosterLayout.posterTypeSize('axis',salesPosterLayout.posterDp(8));
   const yLabelW=Math.max(
    salesPosterLayout.posterRoleMeasure(ctx,'axis','80%',axisSize,'400').width,
    salesPosterLayout.posterRoleMeasure(ctx,'axis','50%',axisSize,'400').width
   );
   const plotLeft=left+yLabelW+salesPosterLayout.posterDp(6),plotRight=right,plotW=plotRight-plotLeft;
   const plotTop=y+h*.642,plotBottom=y+h*.896,plotH=plotBottom-plotTop;
   if(!salesPosterLayout.auditPlot(ctx,plotW,plotH,'累计销量占比图',160,80))return;
   const xAt=r=>plotLeft+(r/profile.n)*plotW;
   const yAt=s=>plotBottom-s*plotH;

   // 坐标轴基础线
   ctx.save();
   ctx.strokeStyle=p.muted;ctx.globalAlpha=.6;ctx.lineWidth=2;
   ctx.beginPath();ctx.moveTo(plotLeft,plotTop);ctx.lineTo(plotLeft,plotBottom);ctx.lineTo(plotRight,plotBottom);ctx.stroke();
   ctx.restore();

   // Y 轴刻度标签（左边缘对齐主基准线 left）
   for(const [label,val] of [['80%',.8],['50%',.5]]){
    salesPosterLayout.posterRoleFitBounded(ctx,'axis',label,left,yAt(val)+axisSize*.34,axisSize,p.sub,'400','left',yLabelW+4);
   }

   // 辅助虚线（水平 + 垂直）
   const milestones=[profile.m50,profile.m80].filter(Boolean);
   ctx.save();
   ctx.strokeStyle=p.muted;ctx.globalAlpha=.55;ctx.lineWidth=1.8;ctx.setLineDash([6,6]);
   for(const ms of milestones){
    const mx=xAt(ms.exactRank),my=yAt(ms.share);
    ctx.beginPath();ctx.moveTo(plotLeft,my);ctx.lineTo(mx,my);ctx.lineTo(mx,plotBottom);ctx.stroke();
   }
   ctx.restore();

   const traceCurve=()=>{
    ctx.beginPath();
    ctx.moveTo(xAt(0),yAt(0));
    for(const seg of profile.segments){
     ctx.bezierCurveTo(
      xAt(seg.i+1/3),yAt(seg.c1),
      xAt(seg.i+2/3),yAt(seg.c2),
      xAt(seg.i+1),yAt(seg.y1)
     );
    }
   };

   // 曲线下方极淡平涂面积
   ctx.save();
   traceCurve();
   ctx.lineTo(plotRight,plotBottom);ctx.closePath();
   ctx.fillStyle=p.bar;ctx.globalAlpha=.07;ctx.fill();
   ctx.restore();

   // 累计占比主曲线
   ctx.save();
   traceCurve();
   ctx.strokeStyle=p.bar;ctx.lineWidth=4.2;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();
   ctx.restore();

   // 关键节点圆点
   const dotR=7.2;
   for(const ms of milestones){
    const mx=xAt(ms.exactRank),my=yAt(ms.share);
    ctx.save();
    ctx.beginPath();ctx.arc(mx,my,dotR,0,Math.PI*2);
    ctx.fillStyle=p.bar;ctx.fill();
    ctx.strokeStyle=p.bgBottom;ctx.lineWidth=3;ctx.stroke();
    ctx.restore();
   }

   // X 轴节点标签（防重叠）
   const xLabelY=Math.min(y+h-4,plotBottom+Math.max(axisSize*1.55,h*.045));
   const xLabels=[];
   if(profile.m50&&profile.m80&&profile.m50.rank===profile.m80.rank){
    xLabels.push({text:`第 ${profile.m50.rank} 名`,x:(xAt(profile.m50.exactRank)+xAt(profile.m80.exactRank))/2});
   }else{
    if(profile.m50)xLabels.push({text:`第 ${profile.m50.rank} 名`,x:xAt(profile.m50.exactRank)});
    if(profile.m80)xLabels.push({text:`第 ${profile.m80.rank} 名`,x:xAt(profile.m80.exactRank)});
   }
   const measuredX=xLabels.map(item=>({
    ...item,w:salesPosterLayout.posterRoleMeasure(ctx,'axis',item.text,axisSize,'400').width
   }));
   measuredX.forEach(item=>{
    item.x=Math.max(plotLeft+item.w/2,Math.min(plotRight-item.w/2,item.x));
   });
   if(measuredX.length===2){
    const gap=salesPosterLayout.posterDp(4);
    const overlap=measuredX[0].x+measuredX[0].w/2+gap-(measuredX[1].x-measuredX[1].w/2);
    if(overlap>0){
     measuredX[0].x=Math.max(plotLeft+measuredX[0].w/2,measuredX[0].x-overlap/2);
     measuredX[1].x=Math.min(plotRight-measuredX[1].w/2,measuredX[1].x+overlap/2);
    }
   }
   for(const item of measuredX){
    salesPosterLayout.posterRoleFitBounded(ctx,'axis',item.text,item.x,xLabelY,axisSize,p.sub,'400','center',plotW);
   }
  }

  namespace.rankingPoster = Object.freeze({
    posterHeading, TOP10_DESIGN, drawTop, chooseDuelModelLabel, drawDuel, drawBrands,
    leaderCumulativeProfile, drawLeader

  });
})(window);
