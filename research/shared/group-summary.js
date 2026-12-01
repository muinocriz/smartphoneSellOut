(function (root) {
  'use strict';
  const namespace = root.SalesResearch;

  function summarize(groups,weeks){
    const totals=weeks.map((w,i)=>groups.some(g=>g.values[i]===null)?null:groups.reduce((s,g)=>s+g.values[i],0));
    const shares=groups.map(g=>({name:g.name,values:g.values.map((v,i)=>v===null||!totals[i]?null:100*v/totals[i]),imputed:weeks.map((w,i)=>groups.some(g=>g.imputed[i]))}));
    return { totals, shares };
  }

  namespace.groupSummary = Object.freeze({ summarize });
})(window);
