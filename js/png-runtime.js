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
  function cache(limit){
    const entries=new Map();
    function get(inputs,render,t){
      const key=t.measure('key',()=>JSON.stringify(inputs));
      function record(result){
        t.stats.cache=t.stats.cache&&t.stats.cache!==result?'mixed':result;
        t.stats[result]=(t.stats[result]||0)+1;
      }
      const entry=entries.get(key);
      if(entry){
        entries.delete(key);entries.set(key,entry);
        record(entry.done?'hit':'joined');
        return t.measure('wait',()=>entry.promise);
      }
      record('miss');
      const item={done:false};
      item.promise=Promise.resolve().then(render).then(blob=>{
        item.done=true;
        return blob;
      }).catch(error=>{
        if(entries.get(key)===item)entries.delete(key);
        throw error;
      });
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
    function schedule(){
      cancel();
      const id=revision;
      const valid=()=>id===revision&&!document.hidden;
      if(!valid()||navigator.connection?.saveData)return;
      const run=()=>{
        handle=null;
        if(valid())Promise.resolve().then(()=>work(valid)).catch(error=>{
          if(api.debug)console.debug('PNG background preparation failed',error.name);
        });
      };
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
  const api={cache,idle,trace,copy,warmFonts,debug:false,history:()=>history.slice()};
  root.PngRuntime=api;
})(window);
