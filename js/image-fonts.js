/* Shared PNG-only font whitelist. Browser-local fonts are never selected for exported text. */
(function(root){
  'use strict';
  const sans='SalesImageSans',mono='SalesImageMono,SalesImageSans',serif='SalesImageSerif,SalesImageSans';
  const approved=new Set(['SalesImageSans','SalesImageMono','SalesImageSerif']);
  const base=new URL('../image-fonts/',document.currentScript.src);
  const cacheName='sales-image-fonts-v1';
  let setup,manifest,faces=[];
  async function openCache(){
    try{return root.caches?await root.caches.open(cacheName):null;}catch{return null;}
  }
  function pruneCache(entries){
    const keep=new Set(entries.map(e=>e.url));
    openCache().then(async cache=>{
      if(!cache)return;
      const keys=await cache.keys();
      await Promise.all(keys.filter(req=>!keep.has(req.url)).map(req=>cache.delete(req)));
    }).catch(()=>{});
  }
  function init(){
    if(!setup)setup=(async()=>{
      if(!document.fonts||!root.FontFace)throw Error('当前浏览器不支持出图字体加载');
      const res=await fetch(new URL('manifest.json',base));
      if(!res.ok)throw Error('出图字体清单加载失败（HTTP '+res.status+'）');
      const data=await res.json();
      if(!Array.isArray(data.faces)||!data.coverage||[...approved].some(f=>!Array.isArray(data.coverage[f])))throw Error('出图字体清单无效');
      const chineseBase=data.fontOrigin ? new URL('/image-fonts/',data.fontOrigin) : base;
      const entries=data.faces.map(entry=>{
        if(!approved.has(entry.family)||!/^[A-Za-z0-9.-]+\.(?:woff2|ttf)$/.test(entry.file))throw Error('出图字体清单无效');
        return {family:entry.family,weight:entry.weight,url:new URL(entry.file,entry.family==='SalesImageMono'?base:chineseBase).href,face:null,loading:null};
      });
      if([...approved].some(f=>!entries.some(e=>e.family===f)))throw Error('出图字体清单不完整');
      faces=entries;manifest=data;
      pruneCache(entries);
    })().catch(err=>{setup=null;throw err;});
    return setup;
  }
  async function activateFace(entry,source){
    const face=new FontFace(entry.family,source,{weight:entry.weight,style:'normal'});
    await face.load();
    document.fonts.add(face);
    entry.face=face;
  }
  async function loadEntryFromCache(entry){
    if(entry.face?.status==='loaded')return true;
    const cache=await openCache();
    if(!cache)return false;
    const cached=await cache.match(entry.url);
    if(entry.loading)return entry.loading;
    if(!cached)return false;
    entry.loading=cached.arrayBuffer().then(buffer=>activateFace(entry,buffer)).catch(error=>{
      entry.loading=null;throw error;
    });
    await entry.loading;
    return true;
  }
  function loadEntry(entry){
    if(entry.face?.status==='loaded')return Promise.resolve();
    if(!entry.loading)entry.loading=(async()=>{
      const cache=await openCache();
      if(cache){
        let res=await cache.match(entry.url);
        if(!res){
          res=await fetch(entry.url);
          if(!res.ok)throw Error('字体文件加载失败（HTTP '+res.status+'）');
          await cache.put(entry.url,res.clone()).catch(()=>{});
        }
        try{await activateFace(entry,await res.arrayBuffer())}
        catch(error){
          // Retry must not read the same undecodable response from Cache Storage.
          await cache.delete(entry.url).catch(()=>{});
          throw error;
        }
      }else{
        await activateFace(entry,'url("'+entry.url+'")');
      }
    })().catch(err=>{entry.loading=null;throw err;});
    return entry.loading;
  }
  async function prepare({serif:includeSerif=false}={}){
    try{
      await init();
      await Promise.all(faces.filter(e=>includeSerif||e.family!=='SalesImageSerif').map(loadEntry));
    }catch(err){throw Object.assign(Error('开源出图字体未加载成功，请检查网络后重试（'+err.message+'）'),{fontLoadFailed:true});}
  }
  async function warmPreview(){
    try{
      await init();
      const monoEntries=faces.filter(e=>e.family==='SalesImageMono');
      const sansEntries=faces.filter(e=>e.family==='SalesImageSans');
      await Promise.all([
        ...monoEntries.map(loadEntry),
        ...sansEntries.map(e=>loadEntryFromCache(e).catch(()=>false))
      ]);
      return monoEntries.every(e=>e.face?.status==='loaded');
    }catch{return false;}
  }
  function covered(family,cp){
    const ranges=manifest?.coverage[family]||[];
    let lo=0,hi=ranges.length-1;
    while(lo<=hi){const i=(lo+hi)>>1,[a,b]=ranges[i];if(cp<a)hi=i-1;else if(cp>b)lo=i+1;else return true;}
    return false;
  }
  function parseFont(value){
    const match=/^(.*?\b(?:\d*\.?\d+)px\s+)(.+)$/.exec(value);
    if(!match)throw Error('无法核对图片文字字体：'+value);
    const families=match[2].split(',').map(v=>v.trim().replace(/^["']|["']$/g,'')).filter(v=>approved.has(v));
    if(!families.length)families.push(sans);
    return {families,font:match[1]+families.join(',')};
  }
  function assertLoaded(families){
    for(const family of families){
      const selected=faces.filter(e=>e.family===family);
      if(!selected.length||selected.some(e=>e.face?.status!=='loaded'))throw Error('开源出图字体未加载：'+family);
    }
  }
  function assertText(text,families){
    for(const char of String(text)){
      const cp=char.codePointAt(0);
      if(cp===9||cp===10||cp===13)continue; // Canvas treats these as whitespace.
      // Reject variation sequences and emoji presentation rather than allowing platform emoji fallback.
      const unsafe=cp===0x200d||cp===0x200c||(cp>=0xfe00&&cp<=0xfe0f)||(cp>=0xe0100&&cp<=0xe01ef)||/\p{Emoji_Presentation}/u.test(char);
      if(unsafe||!families.some(f=>covered(f,cp)))throw Error('出图字体不支持字符「'+char+'」(U+'+cp.toString(16).toUpperCase()+')，请替换后再导出');
    }
  }
  // Scope the Canvas check to synchronous export drawing only. Includes ECharts' own
  // measurement/render contexts; previews, UI and OCR remain unaffected.
  function guard(draw){
    if(!manifest)throw Error('开源出图字体尚未加载');
    const proto=CanvasRenderingContext2D.prototype,methods=['measureText','fillText','strokeText'];
    const originals=Object.fromEntries(methods.map(name=>[name,proto[name]]));
    let failure;
    try{
      for(const name of methods)proto[name]=function(...args){
        const previous=this.font;
        try{
          const {families,font}=parseFont(previous);
          assertLoaded(families);
          if(name!=='measureText')assertText(args[0],families);
          if(font!==previous)this.font=font;
          return originals[name].apply(this,args);
        }catch(err){failure??=err;throw err;}
        finally{if(this.font!==previous)this.font=previous;}
      };
      const value=draw();
      if(value&&typeof value.then==='function')throw Error('图片字体校验仅支持同步绘制');
      if(failure)throw failure;
      return value;
    }finally{for(const name of methods)proto[name]=originals[name];}
  }
  // Warm lightweight mono font for previews immediately; page-specific idle jobs prepare the required CJK fonts.
  const ready=warmPreview();
  root.ImageFonts=Object.freeze({sans,mono,serif,ready,prepare,guard});
})(window);
