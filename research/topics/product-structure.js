(function (root) {
  'use strict';
  const namespace = root.SalesResearch;

  function render({ groups, weeks, notice }, services){
    const { numberText, researchTable, researchPlot } = services;
    const { shares } = namespace.groupSummary.summarize(groups,weeks);
    researchPlot(weeks,shares,'样本销量占比 / %',100);
    researchTable(['周期',...groups.flatMap(g=>[g.name+' (万台)',g.name+' 占比 (%)']),'含插补'],weeks.map((w,i)=>[w.period,...groups.flatMap((g,j)=>[numberText(g.values[i],4),numberText(shares[j].values[i])]),groups.some(g=>g.imputed[i])?'是':'否']));
    notice.textContent='各组占所选样本总销量的贡献比例，并非整体市场份额。';
    return;
  }

  namespace.productStructure = Object.freeze({ render });
})(window);
