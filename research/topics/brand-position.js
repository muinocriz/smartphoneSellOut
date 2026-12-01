(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const Product = root.ProductResearch;

  function readSettings($) {
    const view=$('positionView').value;
    return {view,brandLevel:$('positionBrandLevel').value,high:$('positionHigh').value,...(view==='weighted'?{axis:$('positionAxis').value==='log'?'log':'linear'}:{})};
  }

  function render(context, services) {
    const { cfg, general, last, notice, per, suffix } = context;
    const { $, attrPlot, numberText, researchTable, setAttributeInfo } = services;
    const { attrBrand, attrColor, nonempty, pct } = services.aggregation;
    const threshold=Number(cfg.high);$('researchDesc').textContent=general+' 加权首发价以价格有效的销量为分母，仅未知或无效价格不参与加权；含其他版本的统计项使用主数据代表性首发价；高价位贡献以筛选样本（含未知价格）为分母，不是成交 ASP。';
    if(!Number.isSafeInteger(threshold)||threshold<=0||threshold>1000000){notice.textContent='请输入1–1000000元的整数高价门槛。';return;}
    const classify=x=>attrBrand(x,cfg.brandLevel),labels=Product.rankGroups(per,classify),selected=cfg.view==='scatter'?[last]:per;
    const byWeek=selected.map(w=>new Map(labels.map(k=>[k,Product.priceStats(w.entries.filter(x=>classify(x)===k),threshold)])));
    const rows=selected.flatMap((w,i)=>labels.map(k=>{const a=byWeek[i].get(k);return [w.period,w.status,k,w.valid?numberText(a.sales,4):'',w.valid?numberText(a.known,4):'',w.valid?numberText(a.unknown,4):'',w.valid?numberText(a.coverage):'',w.valid?numberText(a.weightedPrice,2):'',w.valid?numberText(a.high,4):'',w.valid?numberText(a.highShare):'',w.valid?numberText(pct(a.high,w.total)):''];}));
    researchTable(['周期','样本状态','品牌','品牌样本销量/万台','价格有效销量/万台','未知价格销量/万台','价格覆盖率/%','销量加权首发价/元','高价位销量/万台','高价位占品牌样本/%','高价位占全部筛选样本/%'],rows);
    const note='代表性首发价加权，非 ASP；价格覆盖率见 CSV';
    let chart,metricLabel,effective;
    if(cfg.view==='scatter'){
      const points=labels.map(k=>({k,...byWeek[0].get(k)})).filter(a=>nonempty(last)&&a.weightedPrice!==null&&a.sales>0).slice(0,12);
      metricLabel='品牌样本销量 × 加权首发价';effective=points.length?[last.period]:[];
      if(points.length)chart={kind:'scatter',xLabel:'品牌样本销量（万台）',yLabel:'销量加权首发价（元）',periods:points.map(a=>a.k),calendarPeriods:effective,lines:[{name:'样本销量',values:points.map(a=>a.sales)},{name:'加权首发价',values:points.map(a=>a.weightedPrice)}]};
    }else{
      const high=cfg.view==='high';metricLabel=high?'品牌高价位销量贡献率（≥'+threshold+'元）':'销量加权首发价（元）';
      const lines=labels.map((k,i)=>({name:k,color:attrColor(k,i),values:per.map((w,j)=>nonempty(w)?(high?byWeek[j].get(k).highShare:byWeek[j].get(k).weightedPrice):null)}));
      const logY=cfg.axis==='log';
      effective=per.filter((w,j)=>lines.some(l=>Number.isFinite(l.values[j])&&(!logY||l.values[j]>0))).map(w=>w.period);
      if(effective.length)chart={periods:per.map(w=>w.period),calendarPeriods:effective,unit:high?'%':'元',limit:high?100:undefined,logY,lines};
    }
    if(chart)attrPlot(chart,metricLabel);
    setAttributeInfo(metricLabel,effective,note,'高价门槛 '+threshold+' 元；高价贡献率以品牌全部样本销量为分母；散点最多12组，表格保留全部。');
    notice.textContent=metricLabel+suffix+' · 末周全样本价格覆盖率 '+(last?.total>0?pct(last.knownPrice,last.total).toFixed(2)+'%':'—')+(effective.length?'':' · 无有效图表数据');return;
  }

  namespace.attributeTopics ||= {};
  namespace.attributeTopics.position = Object.freeze({ readSettings, render });
})(window);
