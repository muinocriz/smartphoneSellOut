'use strict';
// === 7. Draft Persistence & Data Loading ===
function longCSV({bom=false,source=records}={}){
 const rows=source.map(([name,week,kind,v,op])=>{
   const [brand,model,category,date]=metadata[name];
   return [brand,model,SalesLongData.normalizeCategory(category),date,week,kind,v,op].map(String);
 });
 return CsvUtils.stringifyCSV([FIELDS,...rows],{bom});
}
function hasDraft(){return periods.length!==initialPeriods.length||JSON.stringify(records)!==JSON.stringify(initial)}
function draftChanges(){
 const key=([model,week,kind])=>JSON.stringify([model,week,kind]);
 const baseline=new Map(initial.map(row=>[key(row),row]));
 const updates=records.filter(row=>{
   const slot=key(row),original=baseline.get(slot);
   baseline.delete(slot);
   return !original||original[3]!==row[3]||original[4]!==row[4];
 });
 return {updates,deleted:baseline.size};
}
function downloadLongTable(source,filename){
 const url=URL.createObjectURL(new Blob([longCSV({bom:true,source})],{type:'text/csv;charset=utf-8'}));
 const link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
byId('downloadSelected').onclick=()=>{
 if(activeEdit)return alert('请先保存或取消当前编辑');
 if(!selected.size)return alert('请先选择机型');
 const keys=selectedSourceKeys();
 const rows=records.filter(row=>keys.has(row[0]));
 if(!rows.length)return alert('所选机型暂无可导出的销量记录');
 downloadLongTable(rows,'sales-long-selected.csv');
};
byId('downloadUpdates').onclick=()=>{
 if(activeEdit)return alert('请先保存或取消当前编辑');
 const {updates,deleted}=draftChanges();
 const notice=deleted?'有 '+deleted+' 条临时删除的记录，长表 CSV 无法表示删除操作。':'';
 if(!updates.length)return alert(notice+'暂无新增或修改的销量记录可导出。');
 if(deleted&&!confirm(notice+'继续导出其余 '+updates.length+' 条更新？'))return;
 downloadLongTable(updates,'sales-long-updates.csv');
};



let sourceText='',sourceKey='',loadSequence=0,currentSourcePeriods=[];
const trackingUpdateKey='phoneSales.trackingUpdates.v1';
let trackingSourceLabel='',trackingSession='',draftUnsafe=false;
function publishTrackingUpdates(restoring=false){
  try{
    if(!trackingSession){
      const reload=performance.getEntriesByType('navigation')[0]?.type==='reload';
      trackingSession=(reload&&sessionStorage.getItem(trackingUpdateKey+'.session'))||crypto.randomUUID();
      sessionStorage.setItem(trackingUpdateKey+'.session',trackingSession);
    }
    const key=trackingUpdateKey+'.'+trackingSession;
    const {updates,deleted}=draftChanges();
    if(!updates.length&&!deleted){
      if(!restoring)localStorage.removeItem(key);
      return;
    }
    if(restoring&&localStorage.getItem(key))return;
    const snapshot={id:trackingSession,source:trackingSourceLabel,time:Date.now(),count:updates.length,deleted,csv:updates.length?longCSV({source:updates}):''};
    localStorage.setItem(key,JSON.stringify(snapshot));
  }catch{
    alert('临时更新同步失败，其他页面可能仍显示旧记录。请使用「导出更新」保存 CSV。');
  }
}
function showDraftState(){
  let warning=byId('incrementDraftWarning');
  if(!warning){
    warning=document.createElement('div');
    warning.id='incrementDraftWarning';
    warning.setAttribute('role','alert');
    document.body.prepend(warning);
    warning.append('草稿未保存，离开页面可能丢失修改。CSV 不包含删除操作。');
    const button=document.createElement('button');
    button.type='button';
    button.textContent='导出更新';
    button.onclick=()=>byId('downloadUpdates').click();
    warning.append(button);
  }
  warning.hidden=!draftUnsafe;
}
window.addEventListener('beforeunload',event=>{
  if(draftUnsafe){event.preventDefault();event.returnValue='';}
});
function persistDraft(){
  publishTrackingUpdates();
  try{
    if(hasDraft())sessionStorage.setItem(sourceKey,JSON.stringify({sourceText,records,periods,sourcePeriods:currentSourcePeriods}));
    else sessionStorage.removeItem(sourceKey);
    draftUnsafe=false;
  }catch{draftUnsafe=true}
  showDraftState();
}
const incrementViewKey='phoneSales.incrementView';
const localSourceKey='phoneSales.incrementLocalSource';
const viewFilters=['metric','axis','brand','gap'];
window.addEventListener('pagehide',()=>{
  if(!sourceText)return;
  SalesSite.sessionWrite(incrementViewKey,{sourceKey,selected:[...selected],presetCount,activeLists:[...activeLists],collectionKeys:[...activeCollections],filters:Object.fromEntries(
    viewFilters.filter(id=>byId(id)).map(id=>[id,byId(id).dataset.value])
  )});
});
function loadSource(text,key,sourcePeriods=[],{fresh=false,liveView=null}={}){
  const [header,...rows]=CsvUtils.parseCSV(text,{mode:'editor'});
  const columns=FIELDS.map(f=>header?.indexOf(f)??-1);
  if(header?.length!==FIELDS.length||columns.includes(-1))throw Error('长表字段不匹配');
  const nextMetadata=new Map(),nextRecords=new Map();
  let first=Infinity,last=-Infinity;
  for(const [i,row] of rows.entries()){
    const [brand,name,rawCategory,date,week,kind,raw,op]=columns.map(c=>(row[c]??'').trim());
    const category=SalesLongData.normalizeCategory(rawCategory);
    const id=SalesLongData.modelKey(brand,name),slot=SalesLongData.recordKey(brand,name,week,kind),time=monday(week);
    let value;try{value=numberText(raw)}catch{value=null}
    if(row.length!==header.length||!SalesLongData.hasModelIdentity(brand,name)||time==null||
       value===null||!SalesLongData.isRecordType(kind,op)||
       !SalesLongData.addUniqueRecord(nextRecords,slot,[id,week,kind,Number(value),op]))
      throw Error('第 '+(i+2)+' 行无效或与已有记录重复');
    const prior=nextMetadata.get(id);
    if(prior&&!SalesLongData.sameModelMetadata(prior.slice(2),[category,date]))throw Error('第 '+(i+2)+' 行的机型类别或日期不一致');
    nextMetadata.set(id,[brand,name,category,date]);
    first=Math.min(first,time);last=Math.max(last,time);
  }
  if(!nextRecords.size)throw Error('长表暂无记录');
  initial=[...nextRecords.values()];initialPeriods=[];
  for(let t=first;t<=last;t+=weekMs)initialPeriods.push(iso(t));
  initialPeriods=[...new Set([...initialPeriods,...sourcePeriods.filter(period=>monday(period)!=null)])].sort();
  currentSourcePeriods=sourcePeriods;
  // Preserve exact legacy session identity without parsing CSV a second time.
  if(Array.isArray(text))text=CsvUtils.stringifyCSV(text);
  sourceText=text;sourceKey='increments.draft.'+key;
  let draft;
  if(!fresh){
    try{const saved=JSON.parse(sessionStorage.getItem(sourceKey));if(saved?.sourceText===text&&JSON.stringify(saved.sourcePeriods??[])===JSON.stringify(sourcePeriods))draft=saved}catch{}
  }
  invalidateSeries();
  records.length=0;for(const r of draft?.records??initial)records.push([...r]);
  periods.length=0;for(const w of draft?.periods??initialPeriods)periods.push(w);
  for(const k of Object.keys(metadata))delete metadata[k];
  editHistory.length=0;
  if(activeEdit){activeEdit=null;specialDialog.close()}
  byId('brand').replaceChildren();
  const brands=new Set();
  for(const [id,meta] of nextMetadata){
    metadata[id]=meta;brands.add(incrementBrandKey(meta[0]));
  }
  styles.clear();
  const styleRows=[...nextMetadata].map(([id,meta])=>({id,brand:meta[0]}));
  assignColors(styleRows);for(const r of styleRows)styles.set(r.id,r);
  rebuildCollections();
  focused=null;
  for(const brand of ['',...brands]){
    const button=document.createElement('button');
    button.type='button';button.dataset.value=brand;button.textContent=brand?brandDisplayName(brand):'全部品牌';
    byId('brand').append(button);
  }
  byId('choiceSearch').value='';
  renderCategoryFilters();
  selectFilter('brand','');
  selected.clear();
  activeLists.clear();
  activeCollections.clear();
  for(const key of brandTopKeys())selected.add(key);
  const view=liveView??SalesSite.sessionRead(incrementViewKey);
  if(view?.sourceKey===sourceKey&&Array.isArray(view.selected)){
    const restored=view.selected.filter(id=>Object.hasOwn(metadata,id));
    const knownKeys=new Set(savedCollections.map(collectionKey));
    const splitView=Array.isArray(view.collectionKeys);
    for(const key of splitView?view.collectionKeys:view.selected){
      if(knownKeys.has(key))activeCollections.add(key);
    }
    if(restored.length||activeCollections.size||!view.selected.length){
      selected.clear();
      const restoredLists=Array.isArray(view.activeLists)?view.activeLists:[];
      const maxLists=presetCount+savedLists.length;
      for(let index of restoredLists){
        if(!Number.isInteger(index)||index<0)continue;
        // Older sessions had a second built-in list before the saved lists.
        if(view.presetCount==null&&index>0){
          if(index===1)continue;
          index--;
        }
        if(!splitView&&index>=presetCount){
          const entry=previousListOrder[index-presetCount];
          const current=entry?.keys?savedLists.findIndex(l=>l.name===entry.name):-1;
          if(current>=0)activeLists.add(presetCount+current);
        }else if(index<maxLists)activeLists.add(index);
      }
      // Rebuild legacy preset selections without restoring obsolete members.
      const legacyPreset=view.presetCount==null&&restoredLists.some(i=>i===0||i===1);
      for(const id of legacyPreset?activeListKeys():restored)selected.add(id);
      for(const key of activeCollections)if(collections.has(key))selected.add(key);
    }
    for(const id of viewFilters){
      const value=id==='brand'?incrementBrandKey(view.filters?.[id]):view.filters?.[id];
      if(byId(id)&&[...byId(id).querySelectorAll('button')].some(button=>button.dataset.value===value))selectFilter(id,value);
    }
  }
  choices();refresh({resetRange:!liveView});
  byId('chartControls').hidden=false;
  byId('content').hidden=false;byId('loadState').hidden=true;
}
function applySource(source,options){
  const {text,name,kind,periods:sourcePeriods}=source;
  const key=kind==='local'?(source.draftKey||'local.'+name):'project';
  loadSource(text,key,sourcePeriods,options);
  const label=kind==='local'?'本地 · '+name:SalesSite.projectUsesDatabase?'数据库 · 销量长表':'项目 · sales-long.csv';
  trackingSourceLabel=label;
  draftUnsafe=false;
  if(byId('incrementDraftWarning'))showDraftState();
  publishTrackingUpdates(options?.restoring);
  byId('currentSource').textContent='当前来源：'+label;
  byId('currentSource').hidden=false;
}
async function start(kind,file){
  const databaseUpdate=kind==='database';
  if(databaseUpdate&&!SalesSite.projectUsesDatabase)return;
  const sequence=++loadSequence;
  if(databaseUpdate){
    byId('loadState').hidden=false;
    byId('loadState').textContent='正在从数据库更新销量数据…';
  }
  try{
    let source;
    if(kind==='restore'){
      const saved=SalesSite.sessionRead(localSourceKey);
      if(typeof saved?.text==='string'&&typeof saved?.name==='string'){
        // Keep already imported historical data as a local snapshot, including its own draft.
        source=saved.kind==='editor'
          ? {...saved,kind:'local',draftKey:'editor'}
          : {...saved,kind:'local'};
      }
    }else if(kind==='local'){
      const text=CsvUtils.decodeCSV(await file.arrayBuffer());
      source={kind,name:file.name,text};
    }
    if(!source){
      source={kind:'project',text:await (SalesSite.readRows??SalesSite.readProject)('sales-long.csv',undefined,databaseUpdate)};
    }
    if(sequence!==loadSequence)return;
    if(kind!=='restore'&&activeEdit){
      if(databaseUpdate)byId('loadState').hidden=true;
      return alert('请先保存或取消当前编辑。');
    }
    if(databaseUpdate){
      const databaseDraftKey='increments.draft.project';
      let savedDatabaseDraft=false;
      try{savedDatabaseDraft=sessionStorage.getItem(databaseDraftKey)!==null}catch{}
      if(((sourceText&&hasDraft())||savedDatabaseDraft)&&!confirm('从数据库更新将使用最新正式数据，不再恢复旧的数据库临时修改。当前本地修改如需保留，请先导出 CSV。继续更新？')){
        byId('loadState').hidden=true;
        return;
      }
      const liveView=sourceText?{sourceKey:databaseDraftKey,selected:[...selected],presetCount,activeLists:[...activeLists],collectionKeys:[...activeCollections],filters:Object.fromEntries(viewFilters.map(id=>[id,byId(id).dataset.value]))}:null;
      applySource(source,{fresh:true,liveView});
      // Only remove the old database draft after the new data has loaded successfully.
      try{sessionStorage.removeItem(databaseDraftKey)}catch{}
      byId('loadState').textContent='已从数据库更新销量数据。';
      byId('loadState').hidden=false;
    }else{
      if(kind!=='restore'&&sourceText&&hasDraft()&&!confirm('切换数据来源将替换当前显示的临时修改。继续导入？'))return;
      applySource(source,{restoring:kind==='restore'});
    }
    if(kind!=='restore'){
      const saved=SalesSite.sessionWrite(localSourceKey,source.kind==='project'?null:source);
      if(!saved)alert('浏览器无法记住本次导入。切换模块前请先导出 CSV。');
    }
  }catch(error){
    if(sequence===loadSequence){byId('loadState').hidden=false;byId('loadState').textContent=error.message}
  }
}
byId('reloadProject').onclick=()=>start('project');
const refreshDatabase=byId('refreshDatabase');
refreshDatabase.hidden=!SalesSite.projectUsesDatabase;
refreshDatabase.onclick=async()=>{
  refreshDatabase.disabled=true;
  try{await start('database')}finally{refreshDatabase.disabled=false}
};
byId('openLocalFile').onclick=()=>byId('localFile').click();
byId('localFile').onchange=event=>{const file=event.target.files[0];if(file)start('local',file);event.target.value=''};
start('restore');
document.fonts?.addEventListener('loadingdone',()=>{if(current&&!activeEdit)draw()});
ImageFonts.ready.then(ok=>{if(ok&&current&&!activeEdit)draw()});
