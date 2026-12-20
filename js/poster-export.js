/* Shared export infrastructure; poster rendering and publication data remain module-specific. */
(function(root){
  'use strict';
  const presets=Object.freeze([
    Object.freeze({width:1080,label:'标准'}),
    Object.freeze({width:1620,label:'高清'}),
    Object.freeze({width:2160,label:'超清'}),
    Object.freeze({width:3240,label:'极清'})
  ]);
  const defaultWidth=2160;
  function widthOf(value){
    const w=Number(value);
    return presets.some(p=>p.width===w)?w:defaultWidth;
  }
  function dimensions(value,ratio='3:4'){
    const width=widthOf(value);
    return {width,height:Math.round(width*(ratio==='9:16'?16/9:4/3))};
  }
  function updateOptions(select,ratio='3:4'){
    const selected=widthOf(select.value);
    select.replaceChildren(...presets.map(p=>{
      const option=document.createElement('option'),{width,height}=dimensions(p.width,ratio);
      option.value=String(width);
      option.textContent=p.label+' · '+width+' × '+height+(width===defaultWidth?'（推荐）':'');
      return option;
    }));
    select.value=String(selected);
    return dimensions(selected,ratio);
  }
  function createJob({buttons,status,onIdle=()=>{}}){
    let busy=false,stoppable=false,stopped=false;
    function checkpoint(){
      if(stopped)throw new DOMException('已停止','AbortError');
    }
    function report(message,kind='working'){
      const el=status();
      if(!el)return;
      el.textContent=message;el.dataset.state=kind;el.hidden=!message;
      if(busy&&stoppable&&kind==='working'){
        const stop=document.createElement('button');
        stop.type='button';stop.textContent='停止';
        stop.onclick=()=>{
          stopped=true;
          el.textContent='正在停止，等待当前步骤结束…';
        };
        el.append(stop);
      }
    }
    function begin(message='正在生成高清 PNG…',canStop=false){
      if(busy)return false;
      busy=true;stoppable=canStop;stopped=false;
      for(const button of buttons()){
        button.disabled=true;
        button.setAttribute('aria-busy','true');
      }
      report(message);
      return true;
    }
    function end(){
      if(!busy)return;
      busy=false;stoppable=false;stopped=false;
      for(const button of buttons())button.removeAttribute('aria-busy');
      onIdle();
    }
    function offerDownloads(files,message,retry=null){
      report(message,retry?'error':'success');
      const el=status();
      if(!el)return;
      const actions=document.createElement('span');
      actions.className='ui-export-downloads';
      for(const file of files){
        const button=document.createElement('button');
        button.type='button';
        button.className='ui-export-retry';
        button.textContent='下载'+file.label;
        button.addEventListener('click',()=>downloadBlob(file.blob,file.name));
        actions.appendChild(button);
      }
      if(retry){
        const button=document.createElement('button');
        button.type='button';button.textContent='重试未完成版本';
        button.onclick=retry;
        actions.append(button);
      }
      el.appendChild(actions);
    }
    return Object.freeze({get busy(){return busy},begin,report,end,offerDownloads,checkpoint,get stopped(){return stopped}});
  }
  async function waitForFonts(options){await ImageFonts.prepare(options)}
  async function canvasPNG(draw,timing){
    const canvas=document.createElement('canvas');
    try{
      const paint=()=>ImageFonts.guard(()=>draw(canvas));
      if(timing)timing.measure('draw',paint);else paint();
      const encode=()=>new Promise((resolve,reject)=>{
        canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('图像导出失败，请尝试降低导出分辨率')),'image/png');
      });
      return await (timing?timing.measure('encode',encode):encode());
    }finally{canvas.width=0;canvas.height=0}
  }
  function downloadBlob(blob,name){
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    try{a.href=url;a.download=name;document.body.appendChild(a);a.click()}
    finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000)}
  }
  async function copyImageBlob(blobPromise){
    if(typeof ClipboardItem!=='function'||!navigator.clipboard||typeof navigator.clipboard.write!=='function'){
      Promise.resolve(blobPromise).catch(()=>{});
      throw new Error('当前浏览器或环境不支持复制图片到剪贴板');
    }
    let renderError=null;
    const safePromise=Promise.resolve(blobPromise).catch(err=>{renderError=err;throw err});
    safePromise.catch(()=>{});
    try{
      await navigator.clipboard.write([new ClipboardItem({'image/png':safePromise})]);
    }catch(err){
      if(renderError)throw renderError;
      if(err?.name==='NotAllowedError')throw new Error('剪贴板写入权限被拒绝，请确认在 HTTPS 环境下并允许剪贴板访问');
      const blob=await safePromise;
      try{
        await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);
      }catch(fallbackErr){
        if(fallbackErr?.name==='NotAllowedError')throw new Error('剪贴板写入权限被拒绝，请确认在 HTTPS 环境下并允许剪贴板访问');
        throw fallbackErr;
      }
    }
  }
  // Capture both versions synchronously, then render serially to bound canvas memory.
  async function exportSafeVersions(job,filename,capture,render,timing){
    const stem=filename.replace(/\.png$/i,'');
    const versions=[
      {enabled:true,label:'规避版'},
      {enabled:false,label:'完整版'}
    ].map(v=>({...v,name:stem+'_'+v.label+'.png',publication:capture(v.enabled)}));
    const files=[];
    async function generate(retry=false){
      if(retry&&!job.begin('正在重试未完成版本…',true))return false;
      try{
        for(const [index,version] of versions.entries()){
          if(files.some(file=>file.name===version.name))continue;
          job.checkpoint();
          job.report('正在生成'+version.label+'（'+(index+1)+' / '+versions.length+'）…');
          const blob=await render(version.publication);
          files.push({label:version.label,name:version.name,blob});
          job.checkpoint();
        }
        if(retry)job.offerDownloads(files,'两张 PNG 已生成，请分别下载');
        return true;
      }catch(error){
        const done=files.map(file=>file.label);
        const missing=versions.filter(v=>!done.includes(v.label)).map(v=>v.label);
        const message=(job.stopped?'已停止':'生成失败：'+error.message)
          +(done.length?'。已生成：'+done.join('、'):'')
          +(missing.length?'。未完成：'+missing.join('、'):'');
        job.offerDownloads(files,message,missing.length?()=>generate(true):null);
        return false;
      }finally{if(retry)job.end()}
    }
    if(!await generate())return false;
    let initiated=0;
    for(const file of files){
      try{const deliver=()=>downloadBlob(file.blob,file.name);if(timing)timing.measure('download',deliver);else deliver();initiated++}
      catch(err){console.warn('自动下载未能启动：',err)}
    }
    job.offerDownloads(files,initiated===files.length?'两张 PNG 已生成':'两张 PNG 已生成，请分别下载');
    return true;
  }
  root.PosterExport=Object.freeze({presets,defaultWidth,widthOf,dimensions,updateOptions,createJob,waitForFonts,canvasPNG,downloadBlob,copyImageBlob,exportSafeVersions});
})(window);
