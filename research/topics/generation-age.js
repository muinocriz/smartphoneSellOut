(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const Product = root.ProductResearch;

  function readSettings($) {
    return {view:$('ageView').value,metric:$('ageMetric').value,brandLevel:$('ageBrandLevel').value,ageCuts:Product.AGE_CUTS};
  }

  function render(context, services) {
    const { ageOf, cfg, general, per, sample, weeks } = context;
    const { $, attrPlot, numberText, researchTable, setAttributeInfo, visible } = services;
    const { attrColor, attrHeaders, attrMetricLabel, attrRows, attrTrend, crossHeaders, crossHeatmap, crossRecords, nonempty, pct } = services.aggregation;
    const notice=$('researchNotice'),last=per.at(-1),valid=per.filter(nonempty),classify=ageOf,labels=[...Product.ageLabels(),Product.UNKNOWN],metric=cfg.metric;
    const brandView=cfg.view==='brand'||cfg.view==='new';
    visible($('ageBrandWrap'),brandView);visible($('ageMetricWrap'),cfg.view!=='new');
    $('researchDesc').textContent=general+' 代际年龄以完整主数据中同品牌、同系列、同代际的最早有效正式开售日为起点，按观测自然周计算；后发成员不重置周龄，P0 为不完整首销周。默认 P0–W4、W5–W12、W13–W26、W27–W52、W53及以上；跨代合并项仅在全部成员代际年龄区间一致时归类；其余无法判断的统计项计入未知。新代际为 P0–W4，不以首次上榜代替上市。';
    const note='按同代最早有效正式开售日计算代际周龄；后发成员不重置；未知计入分母；非全市场';
    let effective=[],metricLabel='代际年龄'+attrMetricLabel(metric);
    if(cfg.view==='brand'){
      if(!nonempty(last)){notice.textContent='所选末周无有效样本，不自动换周。';return;}
      const brand=x=>Product.value(x.model,cfg.brandLevel),matrix=Product.cross(last.entries,brand,classify),rows=Product.rankedKeys(matrix.rows),r=Product.displayDimension(matrix.rows,8);
      const collapsed=Product.cross(last.entries,x=>r.collapse(brand(x)),classify);effective=[last.period];
      researchTable(crossHeaders.map((h,i)=>i===3?'品牌':i===4?'代际年龄':h),crossRecords(matrix,rows,labels,last.period,effective));
      attrPlot(crossHeatmap(collapsed,r.labels,labels,metric,effective,'品牌','代际年龄'),'品牌 × 代际年龄');
    }else if(cfg.view==='new'){
      const brand=x=>Product.value(x.model,cfg.brandLevel),ranked=Product.rankGroups(per,brand),known=ranked.filter(k=>k!==Product.UNKNOWN),major=known.slice(0,8),other='其他已知类别';
      const shown=[...major,...(known.length>major.length?[other]:[]),...(ranked.includes(Product.UNKNOWN)?[Product.UNKNOWN]:[])],chartBrand=x=>{const k=brand(x);return k===Product.UNKNOWN||major.includes(k)?k:other;};
      function stats(entries){const total=entries.reduce((s,x)=>s+x.units,0),newSales=entries.filter(x=>classify(x)===labels[0]).reduce((s,x)=>s+x.units,0),unknown=entries.filter(x=>classify(x)===Product.UNKNOWN).reduce((s,x)=>s+x.units,0);return {total,newSales,unknown,share:pct(newSales,total),coverage:pct(total-unknown,total)};}
      const rows=per.flatMap(w=>ranked.map(k=>{const a=stats(w.entries.filter(x=>brand(x)===k));return [w.period,w.status,k,w.valid?numberText(a.total,4):'',w.valid?numberText(a.newSales,4):'',w.valid?numberText(a.unknown,4):'',w.valid?numberText(a.coverage):'',w.valid?numberText(a.share):''];}));
      researchTable(['周期','样本状态','品牌','品牌样本销量/万台','新代际销量/万台','未知代际年龄销量/万台','代际年龄覆盖率/%','新代际占品牌样本/%'],rows);
      const lines=shown.map((name,i)=>({name,color:attrColor(name,i),values:per.map(w=>nonempty(w)?stats(w.entries.filter(x=>chartBrand(x)===name)).share:null)}));
      effective=per.filter((w,i)=>lines.some(l=>Number.isFinite(l.values[i]))).map(w=>w.period);metricLabel='品牌新代际销量贡献率（P0–W4）';
      if(effective.length)attrPlot({periods:per.map(w=>w.period),calendarPeriods:effective,unit:'%',limit:100,lines},metricLabel);
    }else{
      researchTable(attrHeaders.map((h,i)=>i===4?'代际年龄':i===8?'未知代际年龄销量/万台':i===9?'代际年龄覆盖率/%':h),attrRows(per,labels,classify,classify));
      const chart=attrTrend(per,labels,classify,metric,cfg.view);effective=chart.calendarPeriods;if(effective.length)attrPlot(chart,metricLabel);
    }
    const unknown=last?.entries.filter(x=>classify(x)===Product.UNKNOWN).reduce((s,x)=>s+x.units,0)||0,coverage=last?.total>0?pct(last.total-unknown,last.total):null;
    setAttributeInfo(metricLabel,effective,note,'代际年龄分组 '+labels.join(' / ')+'；新代际贡献以品牌全部筛选样本为分母；未知年龄计入分母；完整分类见 CSV。');
    notice.textContent=metricLabel+' · '+sample+' · '+valid.length+'/'+weeks.length+' 周有样本 · 末周代际年龄覆盖率 '+(coverage===null?'—':coverage.toFixed(2)+'%');
  }

  namespace.attributeTopics ||= {};
  namespace.attributeTopics.age = Object.freeze({ readSettings, render });
})(window);
