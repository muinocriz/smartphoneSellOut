(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const Product = root.ProductResearch;

  function readSettings($) {
    return {cuts:$('priceCuts').value,view:$('priceView').value,metric:$('priceMetric').value,brandLevel:$('priceBrandLevel').value};
  }

  function render(context, services) {
    const { cfg, general, last, notice, per, scope, suffix, valid } = context;
    const { $, attrPlot, ensureMarketData, market, marketCentersByPeriod, numberText, researchTable, setAttributeInfo, visible } = services;
    const { attrBrand, attrHeaders, attrMatrix, attrMetricLabel, attrRows, attrTrend, nonempty, pct } = services.aggregation;
    const cuts=Product.parseCuts(cfg.cuts);visible($('priceBrandWrap'),cfg.view==='matrix');
    const useMarket=cfg.metric==='marketShare';
    $('researchDesc').textContent=general+' 首发价为起售价，不是成交价；含其他版本的统计项按主数据代表性首发价归类，不拆分销量。'+(scope.expanded?' 扩展合计项全部成员同属当前价格带时归入该带，跨带或价格缺失归未知。':'')+(useMarket?' 占估算全市场份额以同周市场规模情景中点（SKU约束推导）为分母，无同周全市场份额或无可行区间时留空；顶部留白对应未追踪榜外销量。':'');
    if(!cuts){notice.textContent='请输入1–8个严格递增的正整数价格分界线（不超过1000000元）。';return;}
    if(useMarket&&!market.cache&&!market.error){
      notice.textContent='正在读取全市场品牌份额数据以计算估算全市场规模…';
      if(!market.pending)ensureMarketData();
      return;
    }
    const marketCenters=useMarket?marketCentersByPeriod(scope.id):null;
    const denoms=useMarket?per.map(w=>marketCenters.get(w.period)?.center??null):null;
    const classify=x=>Product.priceBand(x.model,cuts),labels=[...Product.bandLabels(cuts),Product.UNKNOWN],metric=cfg.metric;
    const metricLabel='首发价格带'+attrMetricLabel(metric),note='首发起售价分组（含版本项用代表价）；'+(scope.expanded?'扩展合计项同带归类，跨带或缺失归未知；':'')+(useMarket?'以同周估算全市场规模中点为分母（条件性估算）；':'未知计入分母；非全市场');
    if(cfg.view==='matrix'){
      if(!nonempty(last)){notice.textContent='所选末周无有效样本，不自动改用较早周。';return;}
      const lastCenter=useMarket?(marketCenters.get(last.period)?.center??null):null;
      if(useMarket&&!(lastCenter>0)){notice.textContent='所选末周（'+last.period+'）缺少同周全市场份额或可行市场规模区间，无法折算全市场份额。'+(market.error?' '+market.error:'');return;}
      const colOf=x=>attrBrand(x,cfg.brandLevel),columns=Product.rankGroups([last],colOf);
      const {records,chart}=attrMatrix(last,labels,columns,classify,colOf,metric,useMarket?lastCenter:null);
      researchTable(['周期','样本状态','首发价格带','品牌',scope.expanded?'扩展统计项数':'入榜统计项数','销量/万台',useMarket?'占估算全市场份额/%':'占末周筛选样本销量/%'],records);
      attrPlot(chart,'末周价格带与品牌');setAttributeInfo(metricLabel+' · 品牌矩阵',[last.period],note,useMarket?'矩阵百分比以末周估算全市场规模中点（'+numberText(lastCenter,2)+'万台）为分母。':'矩阵百分比以整个末周筛选样本为分母，而非各价格带内部。');
    }else{
      if(useMarket){
        const mRows=[];
        per.forEach((w,j)=>{
          const stats=Product.aggregate(w.entries,classify),unknown=w.entries.filter(x=>classify(x)===Product.UNKNOWN).reduce((s,x)=>s+x.units,0),mc=denoms[j];
          for(const name of labels){const a=stats.get(name);mRows.push([w.period,w.status,w.count??'',numberText(w.total,4),numberText(mc,4),name,w.valid?(a?.count||0):'',w.valid?numberText(a?.sales||0,4):'',w.valid&&mc>0?numberText(pct(a?.sales||0,mc)):'',w.valid?numberText(pct(a?.sales||0,w.total)):'',w.valid?numberText(unknown,4):'',w.valid?numberText(pct(w.total-unknown,w.total)):'']);}
        });
        researchTable(['周期','样本状态',scope.expanded?'筛选后扩展项数':'筛选后入榜统计项数','样本销量/万台','估算全市场规模中点/万台','类别',scope.expanded?'类别扩展项数':'类别入榜统计项数','类别销量/万台','占估算全市场份额/%','占样本销量/%','未知属性销量/万台','已知属性销量覆盖率/%'],mRows);
      }else researchTable(attrHeaders,attrRows(per,labels,classify,classify));
      const chart=valid.length?attrTrend(per,labels,classify,metric,cfg.view,denoms):null;
      if(chart&&chart.calendarPeriods.length)attrPlot(chart,'价格带竞争');
      setAttributeInfo(metricLabel,chart?chart.calendarPeriods:[],note,'价格分界线：'+cuts.join(' / ')+' 元；'+general);
    }
    const cov=last?.total>0?pct(last.entries.reduce((sum,x)=>sum+(classify(x)!==Product.UNKNOWN?x.units:0),0),last.total):null;
    const mHint=useMarket?' · 同周可折算全市场 '+denoms.filter(v=>v>0).length+'/'+per.length+' 周'+(!scope.expanded?'（建议切换至“扩展销量”以覆盖榜外高端机型）':'')+(market.error?' · '+market.error:''):'';
    notice.textContent=metricLabel+suffix+' · 末周价格带销量覆盖率 '+(cov===null?'—':cov.toFixed(2)+'%')+mHint;return;
  }

  namespace.attributeTopics ||= {};
  namespace.attributeTopics.price = Object.freeze({ readSettings, render });
})(window);
