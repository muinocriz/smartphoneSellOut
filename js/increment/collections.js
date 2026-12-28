'use strict';
// === Sales collections: local definitions only, never raw sales records ===
const collections=new Map(),activeCollections=new Set();
let savedCollections=[];
function splitLists(entries){
  savedLists=entries.filter(entry=>entry.keys);
  savedCollections=entries.filter(entry=>entry.members);
}
const collectionKey=list=>'collection:'+list.id;
const listStorage='increments.lists';
function normalizeLists(input){
  if(!Array.isArray(input))throw Error('请选择列表 JSON 数组');
  const names=new Set(),ids=new Set();
  function checkKey(key){
    if(typeof key!=='string')throw Error('机型标识无效');
    const pair=JSON.parse(key);
    if(!Array.isArray(pair)||pair.length!==2||!pair.every(v=>typeof v==='string'&&v.trim())||
      SalesLongData.modelKey(...pair)!==key)throw Error('请使用原始机型标识');
    return key;
  }
  return input.map(list=>{
    const name=typeof list?.name==='string'?list.name.trim():'';
    const isCollection=Array.isArray(list?.members);
    const identity=(isCollection?'collection:':'list:')+name;
    if(!name||names.has(identity))throw Error('名称为空或重复，请检查列表名称');
    names.add(identity);
    if(isCollection){
      if((list.type!=null&&list.type!=='collection')||list.keys!=null||list.models!=null)throw Error('合集格式冲突');
      const {id,members}=list;
      if(typeof id!=='string'||!id.trim()||ids.has(id))throw Error('合集 ID 为空或重复');
      ids.add(id);
      if(members.length<2)throw Error('合集至少需要两款机型');
      const seen=new Set();
      return {id,type:'collection',name,members:members.map(({key,sign},i)=>{
        if(seen.has(key)||!(sign===1||(i>0&&sign===-1)))throw Error('机型重复或加减号无效');
        seen.add(key);
        return {key:checkKey(key),sign};
      })};
    }
    // Legacy exports used brand|model strings in models.
    const keys=list.keys??list.models?.map(value=>{
      const separator=value.indexOf('|');
      if(separator<1)throw Error('旧版机型标识无效');
      return SalesLongData.modelKey(value.slice(0,separator),value.slice(separator+1));
    });
    if((list.type!=null&&list.type!=='list')||!Array.isArray(keys)||!keys.length)throw Error('普通列表格式无效');
    return {name,keys:[...new Set(keys.map(checkKey))]};
  });
}
let previousListOrder=[];
try{
  previousListOrder=normalizeLists(JSON.parse(localStorage.getItem(listStorage)||'[]'));
  splitLists(previousListOrder);
}
catch{byId('listFeedback').textContent='本地列表读取失败，请重新导入列表 JSON。'}

function rebuildCollections(){
  for(const key of collections.keys())styles.delete(key);
  collections.clear();
  const used=new Set();
  for(const list of savedCollections){
    if(list.members.some(m=>!metadata[m.key]))continue;
    const key=collectionKey(list);
    const brands=new Set(list.members.map(m=>incrementBrandKey(metadata[m.key][0])));
    const brand=brands.size===1?[...brands][0]:'';
    const prefix=brand&&list.name.toLowerCase().startsWith(brand.toLowerCase());
    const shortName=(prefix&&list.name.slice(brand.length).trim())||list.name;
    const positive=list.members.filter(m=>m.sign===1).map(m=>m.key);
    const first=positive.sort((a,b)=>modelDateScore(a)-modelDateScore(b))[0];
    collections.set(key,{...list,first,brand,shortName});
    const fallback=PAL[(collections.size-1)%PAL.length];
    let color={cl:fallback,cd:fallback};
    if(brand&&Object.hasOwn(BRAND_HUE,brand.toLowerCase())){
      const shades=SHADE.map(()=>({brand}));
      assignColors(shades);
      const memberColors=new Set(list.members.map(m=>styles.get(m.key)?.cl));
      color=shades.find(c=>!used.has(c.cl)&&!memberColors.has(c.cl))
        ??shades.find(c=>!used.has(c.cl))??shades[0];
    }
    used.add(color.cl);
    styles.set(key,{...color,id:key});
  }
}
function selectedSourceKeys(){
  const keys=new Set();
  for(const key of selected){
    const list=collections.get(key);
    if(list)for(const member of list.members)keys.add(member.key);
    else keys.add(key);
  }
  return keys;
}

// Compute on the common calendar, before projecting to the first positive model's lifecycle.
function collectionRows(list,grouped){
  const sources=list.members.map(({key,sign})=>({
    key,sign,launch:launchMonday(key),rows:seriesRows(key,grouped)
  }));
  const first=sources.find(s=>s.key===list.first);
  const result=[];
  for(const [i,period] of periods.entries()){
    const time=monday(period),row={period,life:first.rows[i].life};
    result.push(row);
    if(Number.isFinite(first.launch)&&time<first.launch)continue;
    function combine(metric){
      let value=0,error=0,approx=false,estimated=false,lowerBound=false;
      for(const source of sources){
        const point=source.rows[i][metric];
        if(!point&&Number.isFinite(source.launch)&&time<source.launch)continue;
        // A bound is not a measured value. Do not subtract thresholds as equalities.
        if(!point||!['=','≈'].includes(point.op))return;
        value+=source.sign*point.value;
        approx||=point.op==='≈';
        estimated||=!!point.estimated;
        lowerBound||=!!point.lowerBound;
        error+=point.error||0;
      }
      return {value,op:approx||estimated?'≈':'=',estimated,lowerBound,error};
    }
    function accept(metric,point){
      if(!point)return;
      point.value=Number(point.value.toFixed(10));
      if(point.value<0)row[metric+'Negative']=true;
      else row[metric]=point;
    }
    accept('cumulative',combine('cumulative'));
    const previous=result[i-1]?.cumulative;
    const exact=previous?.op==='='&&row.cumulative?.op==='='&&time-monday(periods[i-1])===weekMs;
    accept('weekly',exact?{value:row.cumulative.value-previous.value,op:'='}:combine('weekly'));
  }
  return result;
}

// Collection toggles never apply a model-list selection.
function syncCollectionButtons(){
  for(const button of byId('collectionChoices').children){
    button.setAttribute('aria-pressed',String(activeCollections.has(button.dataset.key)));
  }
  byId('editCollection').disabled=activeCollections.size!==1;
  byId('deleteCollections').disabled=!activeCollections.size;
}
function updateCollectionSelection(){
  for(const key of selected)if(!metadata[key])selected.delete(key);
  for(const key of activeCollections)if(collections.has(key))selected.add(key);
  syncCollectionButtons();
  choices();draw({resetRange:true});drawEditor();
}
function renderCollections(){
  const box=byId('collectionChoices');
  box.replaceChildren();
  for(const list of savedCollections){
    const key=collectionKey(list),button=document.createElement('button');
    button.type='button';
    button.dataset.key=key;
    button.textContent=list.name+(collections.has(key)?'':' · 缺成员');
    button.title=list.members.map(({key,sign},i)=>
      (i?(sign===1?' + ':' − '):'')+JSON.parse(key).join(' ')).join('');
    button.onclick=()=>{
      if(activeEdit)return;
      if(!activeCollections.delete(key))activeCollections.add(key);
      updateCollectionSelection();
    };
    box.append(button);
  }
  syncCollectionButtons();
}
byId('deleteCollections').onclick=()=>{
  if(activeEdit||!activeCollections.size||!confirm('删除选中的 '+activeCollections.size+' 个合集？'))return;
  if(!saveLists(savedLists,savedCollections.filter(list=>!activeCollections.has(collectionKey(list)))))return;
  activeCollections.clear();
  updateCollectionSelection();
};

// === Collection editor ===
const collectionDialog=byId('collectionDialog');
let editingCollection=null;
function openCollection(list){
  if(activeEdit)return;
  editingCollection=list;
  byId('collectionTitle').textContent=list?'编辑合集':'新建合集';
  byId('collectionName').value=list?.name??'';
  byId('useSelectedMembers').hidden=!!list||![...selected].some(key=>metadata[key]);
  setCollectionMembers(list?.members??[]);
  collectionDialog.showModal();
}
byId('useSelectedMembers').onclick=()=>{
  setCollectionMembers([...selected].filter(key=>metadata[key]).map(key=>({key,sign:1})));
};
function setCollectionMembers(initial){
  const box=byId('collectionMembers');
  box.replaceChildren();
  for(const member of initial)addCollectionMember(member);
  while(box.children.length<2)addCollectionMember();
}
function addCollectionMember({key='',sign=1}={}){
  const box=byId('collectionMembers'),row=document.createElement('div');
  row.className='member-row';
  const operator=document.createElement('button'),model=document.createElement('select'),remove=document.createElement('button');
  operator.type=remove.type='button';
  operator.textContent=sign===1?'＋':'−';
  operator.setAttribute('aria-label','切换加减号');
  operator.onclick=()=>{operator.textContent=operator.textContent==='＋'?'−':'＋'};
  model.required=true;
  model.setAttribute('aria-label','合集成员');
  model.add(new Option('选择机型',''));
  for(const id of Object.keys(metadata))model.add(new Option(nameOf(id),id));
  model.value=key;
  remove.textContent='移除';
  remove.onclick=()=>{row.remove();syncMemberControls()};
  row.append(operator,model,remove);
  box.append(row);
  syncMemberControls();
}
function syncMemberControls(){
  const rows=byId('collectionMembers').children;
  for(const [i,row] of Array.from(rows).entries()){
    row.firstChild.disabled=i===0;
    if(!i)row.firstChild.textContent='＋';
    row.lastChild.disabled=rows.length<=2;
  }
}
byId('newCollection').onclick=()=>openCollection(null);
byId('editCollection').onclick=()=>openCollection(savedCollections.find(list=>activeCollections.has(collectionKey(list))));
byId('addMember').onclick=()=>addCollectionMember();
byId('cancelCollection').onclick=()=>collectionDialog.close();
byId('collectionForm').onsubmit=event=>{
  event.preventDefault();
  const name=byId('collectionName').value.trim();
  const members=Array.from(byId('collectionMembers').children,row=>({
    key:row.querySelector('select').value,sign:row.firstChild.textContent==='＋'?1:-1
  }));
  if(!name)return alert('请填写合集名称');
  if(members.some(m=>!metadata[m.key]))return alert('当前数据源缺少成员，请重新选择机型');
  const list={type:'collection',id:editingCollection?.id??(crypto.randomUUID?.()??Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')),name,members};
  const next=savedCollections.slice(),index=editingCollection?next.findIndex(l=>l.id===editingCollection.id):next.length;
  if(index<0)return alert('列表已改变，请重新打开合集');
  next[index]=list;
  if(!saveLists(savedLists,next))return;
  collectionDialog.close();
  activeCollections.add(collectionKey(list));
  updateCollectionSelection();
};
