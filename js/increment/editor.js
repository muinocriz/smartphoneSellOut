'use strict';
let initial=[],initialPeriods=[];
const editGrid=byId('editGrid');
const editMetric=byId('editMetric');
const specialDialog=byId('specialEdit');
const specialValue=byId('specialValue');
const editHistory=[];
let activeEdit=null;

// === 6. Inline Table Editor ===
function recordLabel(record){
  return record?display({value:record[3],op:record[4]},String):'—';
}
function setEditRecord(slot,record){
  invalidateSeries(slot.key);
  const index=records.findIndex(r=>r[0]===slot.key&&r[1]===slot.week&&r[2]===slot.kind);
  if(index>=0){
    if(record)records[index]=record.slice();
    else records.splice(index,1);
  }else if(record){
    records.splice(slot.index??records.length,0,record.slice());
  }
}
function saveEdit(slot,next){
  const {key,week,kind,record}=slot;
  if(record?.[3]===next?.[3]&&record?.[4]===next?.[4])return true;
  if(next&&kind==='cumulative'){
    const exact=records.filter(r=>r[0]===key&&r[2]===kind&&r[4]==='=').sort((a,b)=>a[1].localeCompare(b[1]));
    const before=exact.filter(r=>r[1]<week).at(-1),after=exact.find(r=>r[1]>week);
    const [, , ,value,op]=next;
    const tooLow=before&&(op==='='?value<before[3]:op==='<'&&value<=before[3]);
    const tooHigh=after&&['=','>='].includes(op)&&value>after[3];
    if((tooLow||tooHigh)&&!confirm('该累计值与前后精确累计记录倒挂，仍然保存？'))return false;
  }
  editHistory.push({key,week,kind,record,index:records.indexOf(record)});
  setEditRecord(slot,next);
  slot.record=next;
  persistDraft();
  renderLists();
  draw();
  drawEditCell(slot);
  byId('undoEdit').disabled=false;
  return true;
}
function openSpecialEdit(slot){
  activeEdit=slot;
  byId('specialContext').textContent=nameOf(slot.key)+' · '+isoWeekLabel(slot.week)+' · '+editMetric.selectedOptions[0].textContent;
  byId('specialOriginal').textContent='原值：'+recordLabel(slot.original);
  byId('specialOp').value=slot.record?.[4]==='='||!slot.record?'≈':slot.record[4];
  specialValue.value=slot.record?.[3]??'';
  specialValue.setCustomValidity('');
  byId('restoreRecord').disabled=!slot.cell.classList.contains('changed');
  byId('deleteRecord').disabled=!slot.record;
  specialDialog.showModal();
  specialValue.focus();
}
function editButton(label,description,action){
  const button=document.createElement('button');
  button.type='button';
  button.textContent=label;
  button.setAttribute('aria-label',description);
  button.onclick=action;
  return button;
}
function drawEditCell(slot){
  const {cell,key,week,kind,record,original}=slot;
  const description=nameOf(key)+' '+week+' '+editMetric.selectedOptions[0].textContent;
  const changed=record?.[3]!==original?.[3]||record?.[4]!==original?.[4];
  cell.classList.toggle('changed',changed);
  cell.title=(changed?'临时修改 · ':'')+'原值：'+recordLabel(original);
  if(record&&record[4]!=='='){
    const button=editButton(recordLabel(record),description+' '+recordLabel(record)+'，编辑特殊数据',()=>openSpecialEdit(slot));
    button.className='special-value';
    cell.replaceChildren(button);
    return;
  }
  let input=cell.querySelector('input');
  if(!input){
    input=document.createElement('input');
    input.type='text';
    input.inputMode='decimal';
    input.placeholder='—';
    input.setAttribute('aria-label',description+'（万台）');
    input.onchange=()=>{
      let value;
      try{value=numberText(input.value)}
      catch(error){
        alert(error.message+' 特殊数据请使用弹窗录入。');
        input.value=slot.record?.[3]??'';
        return;
      }
      const next=value===null?slot.original:[key,week,kind,Number(value),'='];
      saveEdit(slot,next);
      input.value=slot.record?.[3]??'';
    };
    input.onkeydown=event=>{
      if(event.key==='Enter'){event.preventDefault();input.blur()}
      if(event.key==='Escape'){input.value=slot.record?.[3]??'';input.blur()}
    };
    const button=editButton('特殊',description+'，编辑特殊数据',()=>openSpecialEdit(slot));
    button.className='cell-action';
    cell.replaceChildren(input,button);
  }
  input.value=record?.[3]??'';
}
function drawEditor(){
  editGrid.replaceChildren();
  const keys=selectedSourceKeys();
  const expanded=[...selected].some(key=>collections.has(key));
  byId('editCount').textContent=expanded?'（合集已展开，编辑和导出均使用 '+keys.size+' 款原始机型）':'（已选 '+keys.size+' 款）';
  byId('undoEdit').disabled=!editHistory.length;
  const weeks=[...periods].reverse(),kind=editMetric.value;
  const header=editGrid.createTHead().insertRow();
  for(const label of ['机型',...weeks.map(week=>isoWeekLabel(week))]){
    const th=document.createElement('th');
    th.scope='col';
    th.textContent=label;
    header.append(th);
  }
  const body=editGrid.createTBody();
  if(!selected.size){
    body.insertRow().insertCell().textContent='请选择对比机型';
    return;
  }
  for(const key of keys){
    const row=body.insertRow();
    const name=document.createElement('th');
    name.scope='row';
    name.textContent=nameOf(key);
    row.append(name);
    const match=r=>r[0]===key&&r[2]===kind;
    const baseline=new Map(initial.filter(match).map(r=>[r[1],r]));
    const live=new Map(records.filter(match).map(r=>[r[1],r]));
    for(const week of weeks){
      drawEditCell({cell:row.insertCell(),key,week,kind,record:live.get(week),original:baseline.get(week)});
    }
  }
}
editMetric.onchange=drawEditor;
specialDialog.onclose=()=>{if(!specialDialog.open)activeEdit=null};
specialValue.oninput=()=>specialValue.setCustomValidity('');
byId('specialForm').onsubmit=event=>{
  event.preventDefault();
  if(!activeEdit)return;
  let value;
  try{value=numberText(specialValue.value);if(value===null)throw Error('请输入销量数值。')}
  catch(error){
    specialValue.setCustomValidity(error.message);
    specialValue.reportValidity();
    return;
  }
  const {key,week,kind}=activeEdit;
  if(saveEdit(activeEdit,[key,week,kind,Number(value),byId('specialOp').value]))specialDialog.close();
};
byId('cancelSpecial').onclick=()=>specialDialog.close();
byId('restoreRecord').onclick=()=>{
  if(activeEdit&&saveEdit(activeEdit,activeEdit.original))specialDialog.close();
};
byId('deleteRecord').onclick=()=>{
  if(activeEdit&&confirm('删除这一条销量记录？')&&saveEdit(activeEdit,null))specialDialog.close();
};
function refresh(drawOptions){renderLists();draw(drawOptions);drawEditor()}
byId('addWeek').onclick=()=>{
  if(periods.length-initialPeriods.length>=52)return alert('最多临时新增52周');
  editHistory.push({addedWeek:true});
  invalidateSeries();
  periods.push(iso(monday(periods.at(-1))+weekMs));
  persistDraft();refresh();
};
byId('undoEdit').onclick=()=>{
  const prior=editHistory.pop();
  if(!prior)return;
  invalidateSeries();
  if(prior.addedWeek)periods.pop();
  else setEditRecord(prior,prior.record);
  persistDraft();refresh();
};
byId('reset').onclick=()=>{
  if(!confirm('清除临时修改，恢复项目长表？'))return;
  editHistory.length=0;
  invalidateSeries();
  records.splice(0,records.length,...structuredClone(initial));
  periods.splice(0,periods.length,...initialPeriods);
  persistDraft();refresh();
};
