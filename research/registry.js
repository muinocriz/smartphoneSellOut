(function (root) {
  'use strict';
  const namespace = root.SalesResearch || (root.SalesResearch = {});
  const researchViews=Object.freeze({model:'机型销量趋势',generation:'代际替代分析',structure:'产品结构分析',tier:'同档代际对比',lifecycle:'W1–W4–W8 生命周期健康度',tail:'长尾韧性分析',flow:'榜单流动分析',brand:'榜单品牌结构与集中度',dual:'榜内与全市场品牌竞争分析',coverage:'TOP30市场覆盖率与销量分层',price:'价格带竞争分析',position:'品牌产品定位分析',chip:'芯片平台竞争分析',age:'新老代际结构分析',cross:'多维产品竞争分析'});
  const researchCategories=[
    {label:'产品销量研究',keys:['model','generation','tier']},
    {label:'产品属性与竞争研究',keys:['structure','price','position','chip','cross']},
    {label:'生命周期研究',keys:['lifecycle','tail','age']},
    {label:'榜单生态研究',keys:['flow','brand']},
    {label:'跨模块研究',keys:['coverage','dual']}
  ];
  const researchSubtitles=Object.freeze({model:'重点机型销量走势与排名',generation:'两代合计周增量与新代替代率',structure:'不同产品类型的销量表现',tier:'同价位新旧机型销量对比',lifecycle:'W1 / W4 / W8 销量保持率与双维度试行评级',tail:'哪些老机型仍保持榜单活跃？',flow:'哪些机型进入或退出榜单？',brand:'各品牌上榜表现与集中度',dual:'品牌份额与增长来源',coverage:'市场规模与销量分层',price:'各首发价位的销量表现',position:'品牌首发价位与销量分布',chip:'各芯片平台的上榜表现',age:'新旧代际销量占比',cross:'不同产品属性的销量分布'});
  const attributeTopics = new Set(['price', 'position', 'chip', 'age', 'cross']);
  const filterTopics = new Set(['model', 'structure', 'generation', 'tier', 'tail', 'lifecycle', ...attributeTopics]);
  const expandedTopics = new Set(['model', 'generation', 'structure', 'tier', 'lifecycle', 'price', 'position', 'chip', 'age', 'cross', 'brand', 'coverage', 'dual']);
  const rawTopics = new Set(['lifecycle', 'tail', 'flow', 'brand', 'coverage', 'dual', ...attributeTopics]);
  const topKTopics = new Set(['flow', 'brand', ...attributeTopics]);
  const marketTopics = new Set(['coverage', 'dual']);
  const capabilities = Object.freeze(Object.fromEntries(Object.keys(researchViews).map(id => [id, Object.freeze({
    usesAttributes: attributeTopics.has(id),
    usesAttributeFilters: filterTopics.has(id),
    supportsExpanded: expandedTopics.has(id),
    usesRawObservations: rawTopics.has(id),
    usesTopK: topKTopics.has(id),
    crossMarket: marketTopics.has(id),
    rendersBeforeSampleControls: id==='tier'
  })])));
  const panels = Object.freeze(Object.fromEntries(Object.entries({
    researchGroupControls:['generation','structure'], researchTierControls:['tier'],
    researchCoverageControls:['coverage'], researchDualControls:['dual'], researchBrandControls:['brand'],
    researchLifecycleControls:['lifecycle'], researchTailControls:['tail'], researchFlowControls:['flow'],
    researchPriceControls:['price'], researchPositionControls:['position'], researchChipControls:['chip'],
    researchAgeControls:['age'], researchCrossControls:['cross'], crossPriceWrap:['cross']
  }).map(([id, owners]) => [id,Object.freeze(owners)])));
  function bind(handlers, renderAttributes) {
    const renderers = Object.fromEntries(Object.keys(researchViews).map(id => [
      id, capabilities[id].usesAttributes ? renderAttributes : handlers[id]
    ]));
    for(const [id, render] of Object.entries(renderers)){
      if(typeof render!=='function')throw new Error('研究专题缺少渲染入口：'+id);
    }
    return (id,context) => renderers[id](context);
  }

  namespace.registry = Object.freeze({
    capabilities,
    bind,
    panels,
    views: researchViews,
    subtitles: researchSubtitles,
    categories: Object.freeze(researchCategories.map(({label, keys}) =>
      Object.freeze({label, keys: Object.freeze(keys)})))
  });
})(window);
