(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const Product = root.ProductResearch;
  function predecessorPreset(scope,{knownModels,catalog,researchView,matchesAttributes},includeFiltered=false){
    const known=knownModels(scope),covered=scope.expanded?new Set((scope.allModels||scope.models).flatMap(m=>m.member_ids)):null;
    return (catalog?.models||[]).filter(m=>m.predecessor_id&&(known.has(m.model_id)||(researchView==='generation'&&covered?.has(m.model_id)))&&m.predecessor_id!==m.model_id&&(includeFiltered||matchesAttributes(m.model_id))).map(m=>({name:m.model_name+' / 上一代',old:m.predecessor_id,next:m.model_id}));
  }

  function generationGroups(scope,pair,{catalog,level,knownModels}){
    const a=catalog?.get(pair.old),b=catalog?.get(pair.next);
    if(scope.expanded&&level==='series'&&a&&b&&a.brand===b.brand&&a.series&&b.series&&(a.series!==b.series||a.generation!==b.generation)){const observed=new Set((scope.allModels||scope.models).flatMap(m=>m.member_ids));return [a,b].map(m=>({name:Product.value(m,'series')+(a.series===b.series?' · 第'+m.generation+'代':''),keys:catalog.getSeries(m.brand,m.series).filter(v=>v.generation===m.generation&&(observed.has(v.model_id)||v.model_id===m.model_id)).map(v=>v.model_id)}));}
    if(level==='series'&&a&&b&&a.brand===b.brand&&a.series&&b.series&&a.series!==b.series){
      const known=knownModels(scope);
      return [a,b].map(m=>({name:Product.value(m,'series'),keys:catalog.getSeries(m.brand,m.series).filter(v=>known.has(v.model_id)||v.model_id===m.model_id).map(v=>v.model_id)}));
    }
    return [{name:a?.model_name||pair.old,keys:[pair.old]},{name:b?.model_name||pair.next,keys:[pair.next]}];
  }

  function tierPairPreset(scope,predecessors){
    const eligible=new Set(scope.models.map(m=>m.key));
    return predecessors.filter(({old,next})=>eligible.has(old)&&eligible.has(next));
  }

  function fixedGroupIds(scope,keys){
    return scope.expanded?[...new Set(keys.flatMap(k=>window.SalesFusion.memberIds(scope,k)))]:keys;
  }

  function fixedGroupValues(scope,c,ids,rowsByModel){
    if(scope.expanded)return scope.weeks.map(w=>window.SalesFusion.coverageSum(w,ids,true));
    const series=ids.map(id=>rowsByModel.get(id)||[]);
    return scope.weeks.map((w,i)=>series.some(rows=>!rows[i]||rows[i][c.weekly_wan]==='')?null:series.reduce((sum,rows)=>sum+Number(rows[i][c.weekly_wan]),0));
  }

  function comparableGeneration(scope,c,[old,next],rowsByModel){
    const oldIds=fixedGroupIds(scope,old.keys),nextIds=fixedGroupIds(scope,next.keys);
    if(old.name===next.name||!oldIds.length||!nextIds.length||oldIds.some(id=>nextIds.includes(id)))return false;
    const oldValues=fixedGroupValues(scope,c,oldIds,rowsByModel);
    const nextValues=fixedGroupValues(scope,c,nextIds,rowsByModel);
    return oldValues.some((value,i)=>Number.isFinite(value)&&Number.isFinite(nextValues[i])&&value+nextValues[i]>0);
  }

  namespace.generationPairing = Object.freeze({ predecessorPreset, generationGroups, tierPairPreset, fixedGroupIds, fixedGroupValues, comparableGeneration });
})(window);
