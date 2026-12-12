// Per-page PNG cache. Keys are exact rendering inputs, never user filenames or timestamps.
(function(root){
  'use strict';
  const history=[];
  const now=()=>performance.now();
  function trace(action){
    const start=now(),stats={action};
    function add(name,ms){ stats[name]=(stats[name]||0)+ms; }
    function measure(name,work){
      const t=now();
      try{
        const result=work();
        if(result?.then)return Promise.resolve(result).finally(()=>add(name,now()-t));
        add(name,now()-t);
        return result;
      }catch(error){add(name,now()-t);throw error}
    }
    function finish(ok=true){
      const row={...stats,ok,total:now()-start};
      // ECharts encodes inside its synchronous render callback.
      if(action.startsWith('mobile.')&&row.encode&&row.draw)row.draw=Math.max(0,row.draw-row.encode);
      for(const k of Object.keys(row))if(typeof row[k]==='number')row[k]=Math.round(row[k]*10)/10;
      history.push(Object.freeze(row));
      if(history.length>50)history.shift();
      if(api.debug)console.table([row]);
      return row;
    }
    return {measure,add,finish,stats};
  }
  // Clipboard.write must start in the click handler even when the PNG is still pending.
  async function copy(promise,write,t){
    let ready;
    const data=promise.then(blob=>{ready=now();return blob});
    data.catch(()=>{});
    try{await write(data)}
    finally{if(ready!=null)t.add('clipboard',now()-ready)}
  }
  // An older render may finish after the user has changed data or typography.
  function progress(id,retry){
    let current;
    function show(phase,text,error){
      const el=document.getElementById(id);
      if(!el)return;
      el.dataset.phase=phase;
      el.querySelector('[role=status] span').textContent=text;
      el.title=error?.message||'';
      const button=el.querySelector('button');
      button.hidden=phase!=='error';
      button.onclick=retry;
    }
    function reset(){
      current=null;
      show('waiting',navigator.connection?.saveData?'省流量模式，导出时加载':'等待加载');
    }
    function watch(item){
      current=item;
      if(item.done)return show('ready','图片已就绪，可直接导出');
      const update=()=>{
        if(current!==item)return;
        if(item.fontsReady)show('drawing','字体已就绪，正在生成图片…');
        else show('loading','正在加载字体…');
      };
      item.update=update;
      update();
      item.promise.then(()=>{
        if(current===item)show('ready','图片已就绪，可直接导出');
      },error=>{
        if(current===item)show('error',error?.fontLoadFailed?'字体加载失败':'图片生成失败',error);
      });
    }
    function warm(promise){
      if(!promise||current)return;
      current=promise;
      show('loading','正在加载字体…');
      promise.then(()=>{
        if(current===promise)show('waiting','字体已就绪，等待生成');
      },error=>{
        if(current===promise)show('error','字体加载失败',error);
      });
    }
    return {reset,watch,warm};
  }
  function cache(limit){
    const entries=new Map();
    function get(inputs,render,t,indicator){
      const key=t.measure('key',()=>JSON.stringify(inputs));
      function record(result){
        t.stats.cache=t.stats.cache&&t.stats.cache!==result?'mixed':result;
        t.stats[result]=(t.stats[result]||0)+1;
      }
      const entry=entries.get(key);
      if(entry){
        entries.delete(key);entries.set(key,entry);
        indicator?.watch(entry);
        record(entry.done?'hit':'joined');
        return t.measure('wait',()=>entry.promise);
      }
      record('miss');
      const item={done:false};
      const fontsReady=()=>{item.fontsReady=true;item.update?.()};
      item.promise=Promise.resolve().then(()=>render(fontsReady)).then(blob=>{
        item.done=true;
        return blob;
      }).catch(error=>{
        item.update=null;
        if(entries.get(key)===item)entries.delete(key);
        throw error;
      });
      indicator?.watch(item);
      entries.set(key,item);
      while(entries.size>limit)entries.delete(entries.keys().next().value);
      return item.promise;
    }
    return {get,clear:()=>entries.clear()};
  }
  function idle(work,delay=550){
    let timer,handle,revision=0;
    function cancel(){
      revision++;
      clearTimeout(timer);
      if(handle!=null)root.cancelIdleCallback?.(handle);
      handle=null;
    }
    function schedule(force=false){
      cancel();
      const id=revision;
      const valid=()=>id===revision&&!document.hidden;
      if(!valid()||(!force&&navigator.connection?.saveData))return;
      const run=()=>{
        handle=null;
        if(valid())Promise.resolve().then(()=>work(valid)).catch(error=>{
          if(api.debug)console.debug('PNG background preparation failed',error.name);
        });
      };
      if(force)return run();
      timer=setTimeout(()=>{
        if(root.requestIdleCallback)handle=root.requestIdleCallback(run,{timeout:1200});
        else run();
      },delay);
    }
    document.addEventListener('visibilitychange',()=>document.hidden?cancel():schedule());
    return {schedule,cancel};
  }
  const warmed=new Set();
  function warmFonts(serif=false){
    if(warmed.has(true)||warmed.has(serif))return;

    const t=trace('fonts.warm');
    return t.measure('fonts',()=>root.ImageFonts.prepare({serif})).then(()=>{warmed.add(serif);t.finish()},error=>{
      t.finish(false);throw error;
    });
  }
  const api={progress,cache,idle,trace,copy,warmFonts,debug:false,history:()=>history.slice()};
  root.PngRuntime=api;
})(window);
