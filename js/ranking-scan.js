// Scan at native resolution. Only the current strip needs a readback buffer.
export function scan(image,canvas,w,h){
 canvas.width=w;canvas.height=256;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const y0=Math.floor(h*.07),y1=Math.floor(h*.97),x0=Math.floor(w*.08),x1=Math.floor(w*.96),minCount=Math.max(35,Math.floor(w*.025));let lines=[];
 try{
 for(let top=y0;top<y1;top+=256){
  const height=Math.min(256,y1-top);
  ctx.clearRect(0,0,w,height);
  ctx.drawImage(image,0,top,w,height,0,0,w,height);
  const data=ctx.getImageData(0,0,w,height).data;
  for(let y=top;y<top+height;y++){let count=0,first=-1,last=-1;for(let x=x0;x<x1;x++){let p=((y-top)*w+x)*4,r=data[p],g=data[p+1],b=data[p+2];if(b-r>23&&b-g>8&&r<175){count++;if(first<0)first=x;last=x}}if(count>=minCount)lines.push({y,first,last,count})}
 }
 }finally{canvas.width=canvas.height=0;}
 let groups=[];for(let line of lines){const last=groups.at(-1);if(!last||line.y>last.at(-1).y+1)groups.push([line]);else last.push(line)}groups=groups.filter(g=>g.length>=3&&g.length<=Math.max(22,Math.ceil(h*.025)));
 if(groups.length<2||groups.length>100)throw Error(`识别 ${groups.length} 条柱条，不符合常见排行榜格式。请确认蓝柱和白底样式。`);
 let starts=groups.map(g=>g[Math.floor(g.length/2)].first).sort((a,b)=>a-b),base=starts[Math.max(0,Math.floor(starts.length*.1))],bars=groups.map((g,i)=>{const m=g[Math.floor(g.length/2)];return {rank:i+1,name:`第${i+1}名`,pixels:m.last-base+1,left:m.first,right:m.last,centerY:m.y}});
 if(bars.some(a=>a.pixels<=0))throw Error('检测到异常柱长，截图可能包含其他蓝色装饰或颜色不符合预期。');return {base,bars,width:w,height:h};}

if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope)self.onmessage=({data:image})=>{
 try{self.postMessage({result:scan(image,new OffscreenCanvas(1,1),image.width,image.height)})}
 catch(error){self.postMessage({error:error.message})}
 finally{image.close()}
};
