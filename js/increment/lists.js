'use strict';
// === 3. Milestones, Filters & Model Lists ===
function nameOf(key){return collections.get(key)?.name??metadata[key].slice(0,2).join(' ')}
let milestoneStep=50;
function milestoneLists(){
  const latest=new Map(),byModel=new Map();
  for(const [key,week,kind,value,op] of records){
    const brand=metadata[key][0];
    if(!latest.has(brand)||latest.get(brand)<week)latest.set(brand,week);
    let weeks=byModel.get(key);
    if(!weeks){weeks=new Map();byModel.set(key,weeks)}
    let slot=weeks.get(week);
    if(!slot){slot={};weeks.set(week,slot)}
    slot[kind]={value,op};
  }
  const weekly=[],cross=[];
  for(const [key,weeks] of byModel){
    const ordered=[...weeks.entries()].sort((a,b)=>a[0].localeCompare(b[0]));
    let base=null;
    const items=[];
    for(const [week,slot] of ordered){
      const c=slot.cumulative,w=slot.weekly;
      if(c&&['=','>=','≈'].includes(c.op)){
        base=c.op==='>='&&base!=null?Math.max(base,c.value):c.value;
        items.push({week,value:base,op:c.op,derived:false});
      }else if(base!=null&&w&&['=','>=','≈'].includes(w.op)&&w.value>=0){
        base+=w.value;
        items.push({week,value:base,op:'≈',derived:true});
      }
    }
    const end=items.at(-1),prev=items.at(-2);
    if(!end||end.week!==latest.get(metadata[key][0]))continue;
    if(!end.derived&&!['=','>='].includes(end.op))continue;
    if(!prev&&!end.derived&&end.op==='=')continue;
    const peak=items.slice(0,-1).reduce((p,r)=>Math.max(p,r.value),0);
    if(Math.floor((end.value+1e-9)/milestoneStep)<=Math.floor((peak+1e-9)/milestoneStep))continue;
    const adjacent=!end.derived&&end.op==='='&&!prev?.derived&&prev?.op==='='&&monday(end.week)-monday(prev.week)===weekMs;
    (adjacent?weekly:cross).push(key);
  }
  return [weekly,cross];
}
function presets(){
  const [weekly,cross]=milestoneLists();
  return [{name:'本周里程碑',keys:weekly},{name:'跨期里程碑',keys:cross},...savedLists.map(list=>
    list.members?{...list,keys:[collectionKey(list)]}:list)];
}
const incrementBrandKey=v=>['OSTA','星芒','OSTA星芒','星芒OSTA'].includes(String(v??'').normalize('NFKC').toUpperCase().replace(/\s+/g,''))?'OSTA':v;
const brandDisplayName=brand=>brand==='OSTA'?'OSTA 星芒':brand;
const CATEGORY_ORDER=['旗舰','折叠','中端','子系'];
function categoryGroup(raw){
  const text=String(raw??'').trim();
  if(!text)return '';
  for(const prefix of CATEGORY_ORDER)if(text.startsWith(prefix))return prefix;
  return text;
}
function modelDateScore(key){
  const parts=String(metadata[key]?.[3]??'').split(/[/.\-]/).map(Number);
  if(parts.length<3||parts.some(n=>!Number.isFinite(n)))return -Infinity;
  return parts[0]*10000+parts[1]*100+parts[2];
}
function renderCategoryFilters(){
  const group=byId('choiceCategory');
  const found=new Set();
  for(const key of Object.keys(metadata)){
    const cat=categoryGroup(metadata[key][2]);
    if(cat)found.add(cat);
  }
  const ordered=[...CATEGORY_ORDER.filter(c=>found.has(c)),...[...found].filter(c=>!CATEGORY_ORDER.includes(c))];
  group.replaceChildren();
  group.dataset.value='';
  if(!ordered.length){group.hidden=true;return}
  group.hidden=false;
  const label=document.createElement('span');
  label.textContent='类别';
  group.append(label);
  for(const cat of ['', ...ordered]){
    const button=document.createElement('button');
    button.type='button';
    button.dataset.value=cat;
    button.textContent=cat||'全部';
    button.setAttribute('aria-pressed',String(cat===''));
    group.append(button);
  }
}
function choiceKeys(){
  const brand=byId('brand').dataset.value;
  return Object.keys(metadata).filter(key=>!brand||incrementBrandKey(metadata[key][0])===brand);
}
function visibleChoiceKeys(){
  const cat=byId('choiceCategory').dataset.value;
  const query=byId('choiceSearch').value.trim().toLowerCase();
  const base=choiceKeys();
  const filtered=base.filter(key=>{
    if(cat&&categoryGroup(metadata[key][2])!==cat)return false;
    if(query&&!nameOf(key).toLowerCase().includes(query)&&!brandDisplayName(incrementBrandKey(metadata[key][0])).toLowerCase().includes(query))return false;
    return true;
  });
  if(byId('choiceSort').value==='newest'){
    const order=new Map(base.map((k,i)=>[k,i]));
    filtered.sort((a,b)=>modelDateScore(b)-modelDateScore(a)||order.get(a)-order.get(b));
  }
  return filtered;
}
function renderSelectedSummary(){
  const dark=document.documentElement.dataset.theme==='dark';
  byId('selectedCount').textContent='已选 '+selected.size+' 款';
  const chips=byId('selectedChips');
  chips.replaceChildren();
  if(!selected.size){
    const hint=document.createElement('span');
    hint.className='selected-count';
    hint.textContent='勾选下方机型开始对比';
    chips.append(hint);
    return;
  }
  for(const key of selected){
    if(!metadata[key]&&!collections.has(key))continue;
    const chip=document.createElement('button');
    chip.type='button';
    chip.className='selected-chip';
    chip.title='点击移除 '+nameOf(key);
    const dot=document.createElement('span');
    dot.className='choice-dot';
    dot.style.background=styles.get(key)?.[dark?'cd':'cl']||brandDotColor(metadata[key][0],dark);
    const text=document.createElement('span');
    text.textContent=nameOf(key);
    const remove=document.createElement('span');
    remove.className='chip-remove';
    remove.textContent='×';
    chip.append(dot,text,remove);
    chip.onclick=()=>{
      if(activeEdit)return;
      selected.delete(key);
      if(collections.has(key)){
        activeLists.delete(presetCount+savedLists.findIndex(l=>l.members&&collectionKey(l)===key));
        syncListButtons();
      }
      choices();draw({resetRange:true});drawEditor();
    };
    chips.append(chip);
  }
}
function createChoiceItem(key,text){
  const checked=selected.has(key);
  const label=document.createElement('label');
  label.className='choice-item'+(checked?' is-selected':'');
  const input=document.createElement('input');
  input.type='checkbox';
  input.checked=checked;
  input.onchange=()=>{
    if(activeEdit){input.checked=selected.has(key);return}
    if(input.checked)selected.add(key);else selected.delete(key);
    choices();draw({resetRange:true});drawEditor();
  };
  label.append(input,text);
  return label;
}
function choices(){
  byId('launchPeers').disabled=!selected.size;
  renderSelectedSummary();
  const box=byId('choices');
  const scrollTop=box.scrollTop;
  box.replaceChildren();
  const baseKeys=choiceKeys();
  const keys=visibleChoiceKeys();
  if(!keys.length){
    const empty=document.createElement('div');
    empty.className='choices-empty';
    const note=document.createElement('span');
    note.textContent='没有匹配的机型（当前筛选隐藏了 '+baseKeys.length+' 款）';
    const reset=document.createElement('button');
    reset.type='button';
    reset.textContent='重置筛选';
    reset.onclick=()=>{
      byId('choiceSearch').value='';
      selectFilter('choiceCategory','');
      choices();
    };
    empty.append(note,reset);
    box.append(empty);
    return;
  }
  const activeBrand=byId('brand').dataset.value;
  if(activeBrand){
    const flat=document.createElement('div');
    flat.className='choice-flat-list';
    for(const key of keys)flat.append(createChoiceItem(key,metadata[key][1]));
    box.append(flat);
    box.scrollTop=scrollTop;
    return;
  }
  const dark=document.documentElement.dataset.theme==='dark';
  const brandOrder=[...byId('brand').querySelectorAll('button[data-value]')].map(b=>b.dataset.value).filter(Boolean);
  const grouped=new Map(brandOrder.map(b=>[b,[]]));
  for(const key of keys){
    const b=incrementBrandKey(metadata[key][0]);
    if(!grouped.has(b))grouped.set(b,[]);
    grouped.get(b).push(key);
  }
  const list=document.createElement('div');
  list.className='choice-brand-list';
  for(const [brand,bKeys] of grouped){
    if(!bKeys.length)continue;
    const selCount=bKeys.filter(k=>selected.has(k)).length;
    const allSelected=selCount===bKeys.length;
    const row=document.createElement('div');
    row.className='choice-brand-row';
    const toggle=document.createElement('button');
    toggle.type='button';
    toggle.className='choice-brand-toggle';
    toggle.title=(allSelected?'取消全选 ':'全选当前可见的 ')+brandDisplayName(brand)+' 机型';
    const nameWrap=document.createElement('span');
    nameWrap.className='choice-brand-name';
    const dot=document.createElement('span');
    dot.className='choice-dot';
    dot.style.background=brandDotColor(brand,dark);
    nameWrap.append(dot,brandDisplayName(brand));
    const count=document.createElement('span');
    count.className='choice-brand-count';
    count.textContent=selCount+'/'+bKeys.length;
    toggle.append(nameWrap,count);
    toggle.onclick=()=>{
      if(activeEdit)return;
      for(const k of bKeys){if(allSelected)selected.delete(k);else selected.add(k)}
      choices();draw({resetRange:true});drawEditor();
    };
    const items=document.createElement('div');
    items.className='choice-brand-items';
    for(const key of bKeys)items.append(createChoiceItem(key,metadata[key][1]));
    row.append(toggle,items);
    list.append(row);
  }
  box.append(list);
  box.scrollTop=scrollTop;
}
byId('choiceCategory').onclick=event=>{
  const button=event.target.closest('button[data-value]');
  if(!button)return;
  if(byId('choiceCategory').dataset.value===button.dataset.value)return;
  selectFilter('choiceCategory',button.dataset.value);
  choices();
};
byId('choiceSearch').oninput=()=>choices();
byId('choiceSort').onchange=()=>choices();
function applyKeys(keys,{resetRange=true}={}){
  if(activeEdit)return;
  if(keys.some(k=>metadata[k]&&byId('brand').dataset.value&&incrementBrandKey(metadata[k][0])!==byId('brand').dataset.value)){
    selectFilter('brand','');
  }
  selected.clear();keys.filter(key=>metadata[key]||collections.has(key)).forEach(key=>selected.add(key));
  drawEditor();
  choices();draw({resetRange});
}
const presetCount=2;
const activeLists=new Set();
function syncListButtons(entries=presets()){
  for(const index of [...activeLists]){
    if(!Number.isInteger(index)||index<0||index>=entries.length)activeLists.delete(index);
    else if(index<presetCount&&!entries[index].keys.some(key=>metadata[key]))activeLists.delete(index);
  }
  for(const id of ['lists','milestoneFilters']){
    for(const button of byId(id).children){
      button.setAttribute('aria-pressed',String(activeLists.has(Number(button.dataset.index))));
    }
  }
  byId('editCollection').disabled=activeLists.size!==1||!entries[[...activeLists][0]]?.members;
  byId('deleteList').disabled=![...activeLists].some(index=>index>=presetCount);
}
function clearActiveLists(){
  activeLists.clear();
  syncListButtons();
}
function activeListKeys(entries=presets()){
  const union=[],seen=new Set();
  for(const index of [...activeLists].sort((a,b)=>a-b)){
    const list=entries[index];
    if(!list)continue;
    for(const key of list.keys){
      if((metadata[key]||collections.has(key))&&!seen.has(key)){seen.add(key);union.push(key)}
    }
  }
  return union;
}
function renderLists(){
  const entries=presets();
  byId('lists').replaceChildren();
  byId('milestoneFilters').replaceChildren();
  entries.forEach((list,index)=>{
    const lists=byId(index<presetCount?'milestoneFilters':'lists');
    const keys=list.keys.filter(key=>metadata[key]||collections.has(key));
    const button=document.createElement('button');
    button.type='button';
    button.dataset.index=index;
    button.textContent=list.members?list.name+(keys.length?' · 合集':' · 缺成员'):list.name+'（'+keys.length+'）';
    if(list.members)button.title=list.members.map(({key,sign},i)=>
      (i?(sign===1?' + ':' − '):'')+JSON.parse(key).join(' ')).join('');
    button.disabled=keys.length===0&&index<presetCount;
    button.onclick=()=>{
      if(activeEdit)return;
      if(activeLists.has(index))activeLists.delete(index);
      else activeLists.add(index);
      const currentEntries=presets();
      syncListButtons(currentEntries);
      applyKeys(activeListKeys(currentEntries),{resetRange:true});
    };
    lists.append(button);
  });
  syncListButtons(entries);
}
function recentBrandKeys(){
  const keys=choiceKeys();
  const recentWeeks=new Set(periods.slice(-4));
  if(!recentWeeks.size)return [];
  const active=new Set(records.filter(r=>recentWeeks.has(r[1])).map(r=>r[0]));
  return keys.filter(key=>active.has(key));
}
function brandTopKeys(){
  const best=new Map(),grouped=groupRecordsByKey();
  for(const key of Object.keys(metadata)){
    const row=seriesRows(key,grouped).findLast(r=>r.weekly?.op==='=');
    if(!row)continue;
    const brand=metadata[key][0],prior=best.get(brand);
    if(!prior||row.period>prior.row.period||(row.period===prior.row.period&&row.weekly.value>prior.row.weekly.value))best.set(brand,{key,row});
  }
  return [...best.values()].map(item=>item.key);
}
function syncBrand(){
  clearActiveLists();
  const brand=byId('brand').dataset.value;
  applyKeys(brand?recentBrandKeys():brandTopKeys(),{resetRange:true});
}

function launchMonday(key){
  const parts=String(metadata[collections.get(key)?.first??key]?.[3]??'').trim().split(/[/.-]/).map(Number);
  return IsoSalesWeek.isoMonday(parts);
}
byId('launchPeers').onclick=()=>{
  if(activeEdit||!selected.size)return;
  const weeks=Array.from(selected,launchMonday).filter(Number.isFinite);
  if(!weeks.length)return alert('已选机型缺少有效开售日期，无法选择同期机型。');
  const start=Math.min(...weeks)-3*weekMs;
  const end=Math.max(...weeks)+3*weekMs;
  clearActiveLists();
  selectFilter('brand','');
  selectFilter('choiceCategory','');
  byId('choiceSearch').value='';
  for(const key of Object.keys(metadata)){
    const week=launchMonday(key);
    if(week!=null&&week>=start&&week<=end)selected.add(key);
  }
  choices();draw({resetRange:true});drawEditor();
};
byId('all').onclick=()=>{
  if(activeEdit)return;
  for(const key of visibleChoiceKeys())selected.add(key);
  choices();draw({resetRange:true});drawEditor();
};
byId('brandTops').onclick=()=>{
  clearActiveLists();
  applyKeys(brandTopKeys(),{resetRange:true});
};
byId('none').onclick=()=>{clearActiveLists();applyKeys([],{resetRange:true})};
byId('milestoneStep').onchange=event=>{
  const input=event.target,value=input.valueAsNumber;
  if(!Number.isSafeInteger(value)||value<1){
    alert('请输入大于 0 的整数，单位为万台。');
    input.value=milestoneStep;
    return;
  }
  milestoneStep=value;
  const hadAuto=[...activeLists].some(index=>index<presetCount);
  renderLists();
  if(hadAuto)applyKeys(activeListKeys(),{resetRange:true});
};
function saveLists(next){
  try{
    const valid=normalizeLists(next);
    localStorage.setItem(listStorage,JSON.stringify(valid));
    savedLists=valid;
  }catch(error){alert('保存失败：'+error.message);return false}
  rebuildCollections();
  renderLists();
  byId('listFeedback').textContent='已保存到此浏览器，共 '+savedLists.length+' 个列表和合集。';
  return true;
}
byId('saveList').onclick=()=>{
  const name=byId('listName').value.trim();if(!name||!selected.size)return alert('请填写列表名称并选择机型');
  if([...selected].some(k=>collections.has(k)))return alert('普通列表仅保存原始机型，请先移除合集。');
  const next=savedLists.slice(),index=next.findIndex(l=>l.name===name);
  if(next[index]?.members)return alert('已存在同名合集，请更换名称。');
  if(index>=0&&!confirm('更新同名列表？'))return;
  const target=index>=0?index:next.length;
  next[target]={name,keys:[...selected]};
  if(!saveLists(next))return;
  activeLists.clear();
  activeLists.add(presetCount+target);
  syncListButtons();
  choices();draw();
};
byId('deleteList').onclick=()=>{
  if(activeEdit)return;
  const remove=[...activeLists].filter(index=>index>=presetCount);
  if(!remove.length||!confirm('删除选中的 '+remove.length+' 个自建列表或合集？'))return;
  if(!saveLists(savedLists.filter((_,i)=>!remove.includes(i+presetCount))))return;
  for(const index of remove)activeLists.delete(index);
  syncListButtons();
  applyKeys(activeListKeys(),{resetRange:true});
};

const svgNS='http://www.w3.org/2000/svg';
