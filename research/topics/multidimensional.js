(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const Product = root.ProductResearch;

  function readSettings($) {
    return {row:$('crossRow').value,column:$('crossColumn').value,metric:$('crossMetric').value,range:$('crossRange').value,limit:$('crossLimit').value,ageCuts:Product.AGE_CUTS,priceCuts:$('crossPriceCuts').value};
  }

  function render(context, services) {
    const { ageOf, cfg, expanded, general, per, sample } = context;
    const { $, attrPlot, researchTable, setAttributeInfo, visible } = services;
    const { crossHeaders, crossHeatmap, crossRecords, nonempty, pct } = services.aggregation;
    const notice=$('researchNotice'),fields=new Map(Product.AGE_FIELDS),limit=Number(cfg.limit);
    const hasPrice=cfg.row==='price_band'||cfg.column==='price_band';
    visible($('crossPriceWrap'),hasPrice);
    $('researchDesc').textContent=general+' 可交叉两个不同属性；区间汇总是有效榜单的样本销量之和，不是完整市场累计。同一机型每周入榜计一次；代际年龄以完整主数据中同品牌、同系列、同代际的最早有效正式开售日为起点，按当周计算，后续成员上市不重置。行内/列内占比的分母包含该行/列未知类别。'+(hasPrice&&expanded?' 扩展合计项按全部成员的首发价与当前分界线判断；同带归类，跨带或缺失归未知，不拆分。':'');
    if(cfg.row===cfg.column||!fields.has(cfg.row)||!fields.has(cfg.column)){notice.textContent='请选择两个不同的有效属性。';return;}
    if(!Number.isSafeInteger(limit)||limit<1||limit>8){notice.textContent='每轴主要已知类别须为1–8之间的整数。';return;}
    const cuts=hasPrice?Product.parseCuts(cfg.priceCuts):Product.DEFAULT_CUTS;
    if(hasPrice&&!cuts){notice.textContent='请输入1–8个严格递增的正整数价格分界线（不超过1000000元）。';return;}
    const selected=cfg.range==='last'?[per.at(-1)]:per,usable=selected.filter(nonempty),periods=usable.map(w=>w.period);
    if(!usable.length){notice.textContent=cfg.range==='last'?'所选末周无有效样本，不自动换周。':'所选区间无有效筛选后样本。';return;}
    const dimension=(entry,field)=>field==='price_band'?Product.priceBand(entry.model,cuts):Product.dimension(entry,field,ageOf);
    const entries=usable.flatMap(w=>w.entries),rowOf=x=>dimension(x,cfg.row),colOf=x=>dimension(x,cfg.column),matrix=Product.cross(entries,rowOf,colOf);
    // Keep price bands in numeric order even though non-price attributes are ranked by sales.
    const priceLabels=Product.bandLabels(cuts),priceIndex=new Map(priceLabels.map((label,i)=>[label,i]));
    priceIndex.set('其他已知类别（合并）',priceLabels.length);
    priceIndex.set(Product.UNKNOWN,priceLabels.length+1);
    const ordered=(keys,field)=>field==='price_band'?[...keys].sort((a,b)=>(priceIndex.get(a)??Infinity)-(priceIndex.get(b)??Infinity)):keys;
    const rows=ordered(Product.rankedKeys(matrix.rows),cfg.row),cols=ordered(Product.rankedKeys(matrix.cols),cfg.column);
    const r=Product.displayDimension(matrix.rows,limit),c=Product.displayDimension(matrix.cols,limit);
    r.labels=ordered(r.labels,cfg.row);c.labels=ordered(c.labels,cfg.column);
    const collapsed=Product.cross(entries,x=>r.collapse(rowOf(x)),x=>c.collapse(colOf(x))),rowLabel=fields.get(cfg.row),colLabel=fields.get(cfg.column);
    const range=selected[0].period+'—'+selected.at(-1).period,metricLabel=({volume:'样本销量（万台）',count:expanded?'扩展统计项次':'入榜统计项次',share:'全样本销量占比',row_share:'行内销量占比',col_share:'列内销量占比'})[cfg.metric];
    researchTable(crossHeaders.map((h,i)=>i===3?rowLabel:i===4?colLabel:h),crossRecords(matrix,rows,cols,range,periods));
    const chart=crossHeatmap(collapsed,r.labels,c.labels,cfg.metric,periods,rowLabel,colLabel);
    if(chart.lines.some(l=>l.values.some(Number.isFinite)))attrPlot(chart,rowLabel+' × '+colLabel);
    const ageDetail=cfg.row==='age_band'||cfg.column==='age_band'?'代际年龄按同品牌、同系列、同代际最早有效正式开售日计算；后发成员不重置；合并项跨年龄区间或无法判断归未知；':'';
    const coverage=pct(matrix.knownBoth,matrix.total),priceDetail=hasPrice?'价格分界线 '+cuts.join(' / ')+' 元；'+(expanded?'扩展合计项同带归类，跨带或缺失归未知；':''):'';
    setAttributeInfo(rowLabel+' × '+colLabel+' · '+metricLabel,periods,'未知独立；次要类别合并；颜色按数值统一标尺；非全市场',priceDetail+ageDetail+'所选区间 '+range+'；实际有效 '+periods.length+'/'+selected.length+' 周；完整 '+rows.length+'×'+cols.length+' 矩阵见 CSV；合并后图表 '+r.labels.length+'×'+c.labels.length+'；双属性销量覆盖率 '+(coverage===null?'—':coverage.toFixed(2)+'%')+'；'+general);
    notice.textContent=sample+' · '+metricLabel+' · '+periods.length+'/'+selected.length+' 周有样本 · 完整 '+rows.length+'×'+cols.length+'，图表 '+r.labels.length+'×'+c.labels.length+' · 双属性覆盖率 '+(coverage===null?'—':coverage.toFixed(2)+'%');
  }

  namespace.attributeTopics ||= {};
  namespace.attributeTopics.cross = Object.freeze({ readSettings, render });
})(window);
