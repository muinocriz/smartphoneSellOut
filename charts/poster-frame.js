(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const salesPosterLayout = namespace.posterLayout;

  function drawPosterBackdrop(ctx,W,H,p){
   ctx.save();
   const gradient=ctx.createLinearGradient(0,0,0,H);
   gradient.addColorStop(0,p.bgTop);gradient.addColorStop(1,p.bgBottom);
   ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H);
   if(p.isDark){
    const inset=Math.round(W*PosterThemes.layout.outerInsetRatio);
    ctx.fillStyle=p.panel;ctx.fillRect(inset,inset,W-2*inset,H-2*inset);
    ctx.strokeStyle=p.hair;ctx.lineWidth=2;ctx.strokeRect(inset,inset,W-2*inset,H-2*inset);
   }
   ctx.restore();
  }

  function posterRule(ctx,x1,x2,y,p){
   ctx.strokeStyle=p.hair;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x1,y);ctx.lineTo(x2,y);ctx.stroke();
  }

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

  namespace.posterFrame = Object.freeze({
    drawPosterBackdrop, posterRule, drawImageWatermark
  });
})(window);
