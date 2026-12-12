(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  namespace.createGroupEditors = function ({
      canonicalName, col, archiveBridge, matchesAttributes, groupStates,
      Product, observedGroups, filters, scopeKey, pairStates,
      researchContext, renderResearch, normalize, matchesModel, pairFocusStates,
      lifeMode, lifeMetric, seriesRows, lifeMaps, lifeChart,
      researchModel, curvePoints, trackerPalette, numberText, researchTable, state
  }) {
    function knownModels(scope){
      if(scope.expanded)return new Map((scope.allModels||scope.models).map(m=>[m.key,m.name]));
      const known=new Map();for(const w of scope.fullWeeks)for(const [k,r] of w.map)known.set(k,canonicalName(r[col.model]));return known;
    }
    function entriesFor(scope,raw=false){
      if(scope.expanded)return scope.models.map(m=>({key:m.key,model:m.master||null}));
      return raw?[...knownModels(scope).keys()].map(key=>({key,model:archiveBridge.masterCatalog?.get(key)||null})):scope.models.map(m=>({key:m.key,model:m.master||null}));
    }
    const predecessorPreset = (scope, includeFiltered=false) => namespace.generationPairing.predecessorPreset(scope, { knownModels, catalog: archiveBridge.masterCatalog, researchView: state.researchView, matchesAttributes }, includeFiltered);
    function fillGenerationChoices(scope){
      const select=$('researchGenerationPair'),prior=select.value,key=groupStateKey(scope);
      const savedGroups=JSON.stringify(groupStates.get(key));
      const c=Object.fromEntries(state.trackerData.header.map((h,i)=>[h,i]));
      const rowsByModel=fixedRowsByModel(scope,c);
      let savedPair='',savedPairAvailable=false;
      select.replaceChildren();
      for(const pair of predecessorPreset(scope,true)){
        const groups=generationGroups(scope,pair);
        const isSaved=JSON.stringify(groups)===savedGroups;
        if(isSaved&&!savedPair)savedPair=pair.next;
        if(!matchesAttributes(pair.next)||!comparableGeneration(scope,c,groups,rowsByModel))continue;
        const o=document.createElement('option');
        o.value=pair.next;
        o.textContent=(archiveBridge.masterCatalog?.get(pair.old)?.model_name||pair.old)+' → '+(archiveBridge.masterCatalog?.get(pair.next)?.model_name||pair.next);
        select.append(o);
        if(isSaved){savedPair=pair.next;savedPairAvailable=true;}
      }
      if(savedPairAvailable)select.value=savedPair;
      else if([...select.options].some(o=>o.value===prior))select.value=prior;
      select.disabled=!select.options.length;
      if(savedPair&&!savedPairAvailable){
        if(select.value)groupStates.set(key,generationPreset(scope));
        else groupStates.delete(key);
      }
    }
    function generationPreset(scope){
      const selected=$('researchGenerationPair').value;
      const pair=predecessorPreset(scope).find(p=>p.next===selected);
      return pair?generationGroups(scope,pair):[];
    }
    const generationGroups = (scope, pair) => namespace.generationPairing.generationGroups(scope, pair, { catalog: archiveBridge.masterCatalog, level: $('researchGenerationLevel').value, knownModels });
    function groupPreset(scope){return state.researchView==='generation'?generationPreset(scope):Product.groups(entriesFor(scope,observedGroups(state.researchView)),$('researchGroupField').value,filters());}
    function groupStateKey(scope,view=state.researchView){return JSON.stringify([scopeKey(scope.id),view]);}
    function activeGroups(scope){
      const key=groupStateKey(scope);
      if(observedGroups(state.researchView))return groupPreset(scope);
      if(!groupStates.has(key)){
        if(state.researchView==='generation'&&!$('researchGenerationPair').value)return [];
        groupStates.set(key,groupPreset(scope));
      }
      return groupStates.get(key);
    }
    const tierPairPreset = scope => namespace.generationPairing.tierPairPreset(scope, predecessorPreset(scope));
    function activePairs(scope){
      if(!pairStates.has(scopeKey(scope.id)))pairStates.set(scopeKey(scope.id),tierPairPreset(scope));
      return pairStates.get(scopeKey(scope.id));
    }
    function labeledControl(label,control){const wrap=document.createElement('label');wrap.className='lbl';wrap.textContent=label;wrap.append(control);return wrap;}
    function smallButton(label,action){const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=label;b.onclick=()=>{researchContext.advanceIntent();action();};return b;}
    function inputField(value,placeholder){const input=document.createElement('input');input.className='field ui-field';input.value=value;input.placeholder=placeholder;return input;}
    function editorCard(){const d=document.createElement('div');d.style.cssText='border:1px solid var(--ui-border,#dbe2ea);border-radius:10px;padding:12px;margin:8px 0';return d;}
    function renderGroupEditor(scope){
      const host=$('researchGroupEditor'),groups=activeGroups(scope),known=knownModels(scope),eligible=new Set(scope.models.map(m=>m.key));
      host.replaceChildren();
      if(observedGroups(state.researchView))return;
      groups.forEach((g,index)=>{
        const box=editorCard(),head=document.createElement('div'),name=inputField(g.name,'分组名称');
        head.style.cssText='display:flex;gap:8px;align-items:center';name.setAttribute('aria-label','分组名称 '+(index+1));name.dataset.researchGroupInput='';
        name.onchange=()=>{g.name=name.value.trim();renderResearch();};
        head.append(name,smallButton('删除',()=>{groups.splice(index,1);renderGroupEditor(scope);renderResearch();}));box.append(head);
        const chosen=document.createElement('div');chosen.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin:8px 0';
        for(const key of g.keys){
          const label=(known.get(key)||archiveBridge.masterCatalog?.get(key)?.model_name||key)+(eligible.has(key)?'':'（当前不可用）');
          chosen.append(smallButton(label+' ×',()=>{g.keys=g.keys.filter(k=>k!==key);renderGroupEditor(scope);renderResearch();}));
        }
        if(!g.keys.length)chosen.textContent='尚未选择机型';box.append(chosen);
        const filter=inputField('','搜索标准名称 / 别名 / ID'),pool=document.createElement('div');
        filter.setAttribute('aria-label','搜索分组机型');pool.style.cssText='max-height:160px;overflow:auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:5px;padding:8px 0';
        const drawPool=()=>{
          pool.replaceChildren();const q=normalize(filter.value);
          const entries=[...known].filter(([k,name])=>matchesAttributes(k)&&matchesModel(k,name,q)).sort((a,b)=>a[1].localeCompare(b[1],'zh-CN'));
          for(const [k,display] of entries){
            const label=document.createElement('label'),cb=document.createElement('input');
            cb.type='checkbox';cb.checked=g.keys.includes(k);cb.dataset.researchGroupInput='';
            const other=groups.find(h=>h!==g&&h.keys.includes(k));
            cb.disabled=!cb.checked&&(!!other||!eligible.has(k));
            cb.onchange=()=>{if(cb.checked&&!groups.some(h=>h!==g&&h.keys.includes(k)))g.keys.push(k);else g.keys=g.keys.filter(v=>v!==k);renderGroupEditor(scope);renderResearch();};
            label.append(cb,document.createTextNode(' '+display+(other?'（已分配：'+other.name+'）':eligible.has(k)?'':'（覆盖率/区间不可用）')));pool.append(label);
          }
        };
        filter.oninput=drawPool;drawPool();box.append(filter,pool);host.append(box);
      });
    }
    function pairSelect(known,eligible,value,aria){
      const s=document.createElement('select');s.className='field ui-field';s.setAttribute('aria-label',aria);
      const empty=document.createElement('option');empty.value='';empty.textContent='选择机型';s.append(empty);
      const entries=[...known].filter(([k])=>k===value||matchesAttributes(k)).sort((a,b)=>a[1].localeCompare(b[1],'zh-CN'));
      if(value&&!entries.some(([k])=>k===value))entries.unshift([value,archiveBridge.masterCatalog?.get(value)?.model_name||value]);
      for(const [k,n] of entries){const o=document.createElement('option');o.value=k;o.textContent=n+(eligible.has(k)?'':'（当前无可用序列）');o.disabled=!eligible.has(k)&&k!==value;s.append(o);}
      s.value=value||'';return s;
    }
    function renderPairEditor(scope){
      const host=$('researchPairEditor'),pairs=activePairs(scope),known=knownModels(scope),eligible=new Set(scope.models.map(m=>m.key)),focus=$('researchPairFocus');
      host.replaceChildren();focus.replaceChildren();
      pairs.forEach((p,i)=>{
        const box=editorCard(),grid=document.createElement('div'),name=inputField(p.name,'档位名称'),old=pairSelect(known,eligible,p.old,'旧代机型'),next=pairSelect(known,eligible,p.next,'新代机型');
        grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px';
        const change=()=>{p.name=name.value.trim();p.old=old.value;p.next=next.value;renderPairEditor(scope);renderResearch();};
        name.onchange=change;old.onchange=change;next.onchange=change;
        grid.append(labeledControl('产品档位',name),labeledControl('旧代',old),labeledControl('新代',next));
        box.append(grid,smallButton('删除档位',()=>{pairs.splice(i,1);pairFocusStates.delete(scopeKey(scope.id));renderPairEditor(scope);renderResearch();}));host.append(box);
        const o=document.createElement('option');o.value=String(i);o.textContent=p.name||'档位 '+(i+1);focus.append(o);
      });
      const current=pairFocusStates.get(scopeKey(scope.id));
      const preferred=pairs.findIndex(p=>p.old&&p.next&&p.old!==p.next&&eligible.has(p.old)&&eligible.has(p.next));
      focus.value=String(Number.isInteger(current)&&current>=0&&current<pairs.length?current:Math.max(0,preferred));
      focus.disabled=!pairs.length;
    }
    function fixedRowsByModel(scope,c){
      const rowsByModel=new Map();
      if(!scope.expanded)for(const row of scope.rows){
        const key=row[c.sequence_id];
        if(!rowsByModel.has(key))rowsByModel.set(key,[]);
        rowsByModel.get(key).push(row);
      }
      return rowsByModel;
    }
    const { fixedGroupIds } = namespace.generationPairing;
    const { fixedGroupValues } = namespace.generationPairing;
    const { comparableGeneration } = namespace.generationPairing;
    function researchGroups(scope,c){
      const models=new Map(scope.models.map(m=>[m.key,m])),known=knownModels(scope),used=new Set(),groups=[],issues=[],names=new Set();
      const observed=observedGroups(state.researchView);
      const rowsByModel=observed?null:fixedRowsByModel(scope,c);
      for(const g of activeGroups(scope)){
        const name=g.name.trim(),keys=[...new Set(g.keys)];
        if(!name||!keys.length){issues.push('存在未命名或空分组，不参与统计');continue;}
        const fixedIds=observed?keys:fixedGroupIds(scope,keys);
        if(names.has(name)||fixedIds.some(k=>used.has(k))){issues.push(name+'：组名或覆盖成员重复，不参与统计');if(scope.expanded){$('researchGroupInfo').textContent=issues.join('；')+'；请调整分组，避免重复计入。';return [];}continue;}
        names.add(name);fixedIds.forEach(k=>used.add(k));
        if(scope.expanded){
          const values=observed
            ?scope.weeks.map(w=>w.salesMap.size?keys.reduce((sum,k)=>sum+(w.salesMap.get(k)?.value_wan||0),0):null)
            :fixedGroupValues(scope,c,fixedIds,rowsByModel);
          groups.push({name,keys,values,imputed:scope.weeks.map(()=>false)});continue;
        }
        if(observedGroups(state.researchView)){
          groups.push({name,keys,values:scope.weeks.map(w=>!w.hasBoard?null:keys.reduce((sum,k)=>sum+(w.map.has(k)?Number(w.map.get(k)[col.estimated_wan]):0),0)),imputed:scope.weeks.map(()=>false)});
          continue;
        }
        const missing=keys.filter(k=>!models.has(k));
        if(missing.length)issues.push(name+'：'+missing.map(k=>known.get(k)||k).join('、')+' 当前不可用；整组留空，不缩减样本');
        const per=keys.map(k=>rowsByModel.get(k)||[]);
        groups.push({name,keys,values:fixedGroupValues(scope,c,fixedIds,rowsByModel),imputed:scope.weeks.map((w,i)=>per.some(p=>p[i]?.[c.is_imputed]==='1'))});
      }
      $('researchGroupInfo').textContent=groups.map(g=>g.name+'：'+g.keys.map(k=>known.get(k)||k).join('、')).concat(issues).join('；');
      return groups;
    }
    function topKValue(){
      const mode=$('researchTopMode').value;if(mode==='all')return null;
      const n=Number(mode==='custom'?$('researchTopK').value:mode);
      return Number.isSafeInteger(n)&&n>=1&&n<=10000?n:NaN;
    }
    const fixedTopWeeks = (weeks,k) => namespace.researchFilters.fixedTopWeeks(weeks,k,col);
    function renderTierComparison(scope,c) {
      namespace.tierComparison.render(scope,c,{
        $, knownModels, activePairs, lifeMode, lifeMetric, archiveBridge, seriesRows, lifeMaps,
        lifeChart, researchModel, curvePoints, trackerPalette, numberText, researchTable,
        setChart: chart => { state.result.chart = chart; }
      });
    }

    return {
      knownModels, topKValue, activeGroups, fixedTopWeeks, researchGroups,
      renderTierComparison, fillGenerationChoices, renderGroupEditor, renderPairEditor, generationPreset,
      groupStateKey, groupPreset, tierPairPreset, activePairs
  };
  };
})(window);
