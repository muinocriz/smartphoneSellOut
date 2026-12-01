(function (root) {
  'use strict';
  const namespace = root.SalesResearch;

  function render({ groups, weeks, notice }, services){
    const { $, numberText, researchTable, setChart } = services;
    const { totals, shares } = namespace.groupSummary.summarize(groups,weeks);
    const [old,next]=groups,imputed=shares[1].imputed;
    const chart={kind:'generationDualAxis',axis:'calendar',periods:weeks.map(w=>w.period),unit:'万台',rightUnit:'%',lines:[
      {name:'合计：'+old.name+' + '+next.name,metric:'两代合计周增量',unit:'万台',color:'#2563eb',values:totals,imputed},
      {name:'替代率：'+next.name,metric:'替代率',unit:'%',color:'#7c3aed',values:shares[1].values,imputed}
    ]};
    setChart(chart);
    ResearchCharts.renderComposition($('researchChart'),chart,namespace.registry.views.generation);
    researchTable(['周期',...groups.flatMap((g,j)=>[g.name+' (万台)',g.name+(j===1?' 替代率 (%)':' 占比 (%)')]),'两代合计周增量 (万台)','含插补'],weeks.map((w,i)=>[w.period,...groups.flatMap((g,j)=>[numberText(g.values[i],4),numberText(shares[j].values[i])]),numberText(totals[i],4),imputed[i]?'是':'否']));
    $('researchDesc').textContent+=' 左轴为旧代与新代合计周增量，右轴为新代占两代合计的比例；合计为零时替代率留空。浅色柱及折线虚线段表示含插补。';
    notice.textContent='两代合计周增量与新代替代率（周销量占比）；占比变化不证明用户实际换机。';return;
  }

  namespace.generationReplacement = Object.freeze({ render });
})(window);
