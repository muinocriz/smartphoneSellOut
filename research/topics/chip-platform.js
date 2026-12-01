(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const Product = root.ProductResearch;

  function readSettings($) {
    return {dimension:$('chipDimension').value,view:$('chipView').value,metric:$('chipMetric').value,limit:$('chipLimit').value};
  }

  function render(context, services) {
    const { cfg, general, last, notice, per, suffix, valid } = context;
    const { $, attrPlot, researchTable, setAttributeInfo } = services;
    const { attrBrand, attrHeaders, attrMatrix, attrMetricLabel, attrRows, attrTrend, attrUnit, attrValue, nonempty, pct } = services.aggregation;
    $('researchDesc').textContent=general+' 芯片供应商、平台遵循主数据人工归类，不恢复移除的变体后缀；平台标识含供应商。';
    const limit=Number(cfg.limit);if(!Number.isSafeInteger(limit)||limit<1||limit>12){notice.textContent='主要类别数量应为1–12之间的整数。';return;}
    const classify=x=>Product.value(x.model,cfg.dimension),metric=cfg.metric,one=cfg.view==='rank'||cfg.view==='brand',selected=one?[last]:per;
    const all=Product.rankGroups(selected,classify),known=all.filter(k=>k!==Product.UNKNOWN),major=known.slice(0,limit),other='其他已知类别';
    const shown=[...major,...(known.length>major.length?[other]:[]),...(all.includes(Product.UNKNOWN)?[Product.UNKNOWN]:[])],classForChart=x=>{const k=classify(x);return k===Product.UNKNOWN||major.includes(k)?k:other;};
    const metricLabel=(cfg.dimension==='chip_vendor'?'芯片供应商':'芯片平台')+attrMetricLabel(metric),note='芯片人工归类；仅原始榜单样本；完整类别见 CSV';
    let effective=[];
    if(cfg.view==='brand'){
      if(nonempty(last)){
        const colOf=x=>attrBrand(x,'brand_group'),columns=Product.rankGroups([last],colOf),full=attrMatrix(last,all,columns,classify,colOf,metric);
        researchTable(['周期','样本状态','芯片类别','母品牌','入榜统计项数','销量/万台','占末周筛选样本销量/%'],full.records);
        const display=attrMatrix(last,shown,columns,classForChart,colOf,metric);effective=[last.period];attrPlot(display.chart,'末周芯片与母品牌');
      }
    }else{
      researchTable(attrHeaders,attrRows(selected,all,classify,classify));
      if(cfg.view==='rank'&&nonempty(last)){
        const map=Product.aggregate(last.entries,classForChart);effective=[last.period];
        attrPlot({kind:'bars',periods:shown,calendarPeriods:effective,unit:attrUnit(metric),lines:[{name:metricLabel,color:'#2563eb',values:shown.map(k=>attrValue(map.get(k),metric,last.total))}]},metricLabel);
      }else if(!one&&valid.length){const chart=attrTrend(per,shown,classForChart,metric,cfg.view);effective=chart.calendarPeriods;attrPlot(chart,metricLabel);}
    }
    setAttributeInfo(metricLabel,effective,note,'显示主要已知类别 '+major.length+' 个，其余已知归为其他；未知独立；排名按所选展示区间销量；矩阵百分比以全部末周样本为分母。');
    const unknown=last?.entries.filter(x=>classify(x)===Product.UNKNOWN).reduce((s,x)=>s+x.units,0)||0;
    notice.textContent=metricLabel+suffix+' · 末周属性覆盖率 '+(last?.total>0?pct(last.total-unknown,last.total).toFixed(2)+'%':'—')+(one&&!nonempty(last)?' · 末周无有效样本':'')+' · 全部类别 '+all.length+' 个，图表保留 '+shown.length+' 组';
  }

  namespace.attributeTopics ||= {};
  namespace.attributeTopics.chip = Object.freeze({ readSettings, render });
})(window);
