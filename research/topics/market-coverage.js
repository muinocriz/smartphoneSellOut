(function (root) {
  'use strict';
  const namespace = root.SalesResearch;

  function mount({
    $, coverageCheckOptions, ensureMarketData, marketModelRecords, numberText,
    researchPlot, researchTable, syncCoverageControls,
    market, setChart, setPublication
  }) {
    function renderCoverageMarket(scope){
      setPublication(null);
      const notice=$('researchNotice'),info=$('coverageDataInfo'),summary=$('coverageCheckSummary'),mode=$('coverageView').value;
      summary.textContent='';syncCoverageControls();
      $('researchDesc').textContent='市场规模必要下界联合约束完整TOP30样本销量与六大集团各自榜内/份额及非该品牌补集下界（取最大者）。榜外SKU启用时，以每周第30名销量L乘假设榜外苹果数量n，计算市场规模上界(A+nL)/p；上下界算术中点仅供情景展示，并非统计点估计。趋势约束仅做一致性检查。';
      let cfg;
      try{cfg=coverageCheckOptions();}catch(err){info.textContent=err.message;notice.textContent='请修正已启用约束的参数。';return;}
      if(!market.cache&&!market.error){
        info.textContent='正在读取全市场品牌份额数据…';
        notice.textContent='等待全市场 CSV';
        if(!market.pending)ensureMarketData();
        return;
      }
      const {records,boards}=marketModelRecords(scope,cfg);
      const expanded=!!scope.expanded;
      const fmt=numberText;
      const layerHeaderNames=expanded?['TOP3','TOP4–10','TOP11–30','榜外已追踪','纯未知榜外']:['TOP3','TOP4–10','TOP11–30','榜外'];
      const headers=['周期','原始实收条数','使用条数','数据状态','TOP30样本销量/万台',...(expanded?['扩展样本销量/万台','榜外已追踪增量/万台']:[]),'苹果榜内销量/万台',
        '该周第30名销量/万台','苹果全市场份额/%','苹果锚点总销量下界/万台','必要市场下界/万台','下界触发锚点','多品牌收紧增量/万台',
        'SKU假设市场上界/万台','情景区间中点/万台','推导苹果入榜率下限/%','推导苹果入榜率上限/%',
        '中点隐含苹果入榜率/%','TOP30市场覆盖率下限/%','TOP30市场覆盖率上限/%',...(expanded?['扩展样本覆盖率下限/%','扩展样本覆盖率上限/%']:[]),
        '全市场趋势原文','全市场量化环比/%','中点或下界参考环比/%','参考环比偏差/pp',
        '区间可行环比下限/%','区间可行环比上限/%','自动一致性检查','连续区间冲突周次',...layerHeaderNames.flatMap(label=>[label+'销量/万台',label+'占全市场/%'])];
      researchTable(headers,records.map(r=>{
        const unknownOut=r.interval?(expanded&&r.expandedTotal!==null?Math.max(0,r.center-Math.max(r.total,r.expandedTotal)):r.center-r.total):null;
        const layerVals=expanded?[...(r.rankLayers||[null,null,null]),r.interval?r.expandedDelta:null,unknownOut]:[...(r.rankLayers||[null,null,null]),unknownOut];
        return [
          r.period,r.originalCount??'',r.count??'',r.status,fmt(r.total,4),...(expanded?[fmt(r.expandedTotal,4),fmt(r.expandedDelta,4)]:[]),fmt(r.A,4),
          fmt(r.cutoff,4),fmt(r.p),fmt(r.anchor,4),fmt(r.low,4),r.bindingAnchor,fmt(r.brandTightening,4),fmt(r.high,4),fmt(r.center,4),
          fmt(r.captureMin),fmt(r.captureMax),fmt(r.captureMid),fmt(r.coverageMin),fmt(r.coverageMax),...(expanded?[fmt(r.expandedCoverageMin),fmt(r.expandedCoverageMax)]:[]),
          r.reported,fmt(cfg.trendEnabled?r.reportedGrowth:null),fmt(r.modelGrowth),fmt(r.gap),
          fmt(r.growthLow),fmt(r.growthHigh),r.check,r.streak||'',...layerVals.flatMap(v=>[fmt(v,4),r.interval&&Number.isFinite(v)?fmt(100*v/r.center):''])
        ];
      }));
      const valid=records.filter(r=>r.valid),intervals=records.filter(r=>r.interval),
        compared=records.filter(r=>r.gap!==null),flagged=records.filter(r=>r.alert),
        persistent=records.filter(r=>r.alert==='persistent'),
        tightened=records.filter(r=>r.valid&&r.brandTightening>1e-6);
      const range=records.length?records[0].period+'—'+records.at(-1).period:'';
      info.textContent='同周市场份额 '+records.filter(r=>r.market).length+' 期 · 完整TOP30 '+boards.filter(w=>w.valid).length+'/'+records.length+
        ' 周 · 多品牌联合下界有效 '+valid.length+' 周 · SKU可行区间 '+(cfg.skuEnabled?intervals.length+' 周':'未启用')+(expanded?' · 扩展样本含周差分 '+records.filter(r=>r.trackedCount>0).length+' 周':'');
      summary.textContent='约束检查：SKU '+(cfg.skuEnabled?'开启（最多'+cfg.sku+'款，单款按当周末位销量）':'关闭')+
        '；趋势 '+(cfg.trendEnabled?'开启（±'+cfg.tolerance+'pp，量化参考'+compared.length+'周）':'关闭')+
        (tightened.length?'；非苹果锚点收紧下界 '+tightened.length+' 周（'+tightened.map(r=>r.period+':'+r.bindingAnchor).join('、')+'）':'')+
        (cfg.skuEnabled?'；SKU假设冲突'+records.filter(r=>r.skuConflict).length+'周':'')+
        (cfg.skuEnabled&&cfg.trendEnabled?'；趋势区间冲突'+flagged.length+'周'+
          (persistent.length?'、连续异常 '+persistent.map(r=>r.period).join('、'):''):'')+
        '。SKU冲突在表格单独记录；中心偏差本身不画异常圈。';
      notice.textContent='紫线在SKU开启时是可行区间中点，关闭时仅代表多品牌联合市场下界；趋势与区间冲突才提示异常，不自动修正数据。'+(market.error?'；'+market.error:'');
      const salesPeriods=records.filter(r=>Number.isFinite(r.total)||r.valid).map(r=>r.period);
      if(!valid.length&&!(mode==='sales'&&salesPeriods.length))return;
      const x=records.map(r=>({period:r.period}));
      if(mode==='sales'){
        const chart={kind:'coverageLayers',periods:records.map(r=>r.period),unit:'万台',expanded,
          calendarPeriods:salesPeriods,skuEnabled:cfg.skuEnabled,trendEnabled:cfg.trendEnabled,
          maxMissingAppleSkus:cfg.sku,trendTolerancePp:cfg.tolerance,
          derivedCaptureLow:records.map(r=>r.captureMin),derivedCaptureHigh:records.map(r=>r.captureMax),
          marketLower:records.map(r=>r.low),marketUpper:records.map(r=>r.high),
          bindingAnchors:records.map(r=>r.bindingAnchor),
          alerts:records.map(r=>r.alert),alertReasons:records.map(r=>r.check),
          lines:[
            {name:'TOP30样本销量',color:'#2563eb',values:records.map(r=>r.total),imputed:[]},
            ...(expanded?[{name:'扩展样本销量',color:'#10b981',values:records.map(r=>r.expandedTotal),imputed:[]}]:[]),
            {name:cfg.skuEnabled?'市场总销量·区间中点（情景）':'多品牌联合市场总销量下界',
              color:'#7c3aed',scenario:true,values:records.map(r=>cfg.skuEnabled?r.center:r.low),imputed:[]}
          ],
          bands:cfg.skuEnabled?[{name:'当周末位销量与SKU数量推导的情景区间',color:'#a78bfa',opacity:.23,
            lower:records.map(r=>r.interval?r.low:null),upper:records.map(r=>r.high)}]:[]};
        const layerNames=expanded?['TOP3','TOP4–10','TOP11–30','榜外已追踪','纯未知榜外（情景）']:['TOP3','TOP4–10','TOP11–30','榜外（情景）'];
        const colors=expanded?['#1d4ed8','#3b82f6','#93c5fd','#10b981','#c4b5fd']:['#1d4ed8','#3b82f6','#93c5fd','#c4b5fd'];
        chart.lines=chart.lines.map(l=>({...l,unit:'万台',panel:'scale'}));
        chart.lines.push(...layerNames.map((name,j)=>({name,color:colors[j],unit:'%',panel:'layers',values:records.map(r=>{
          if(!r.interval)return null;
          if(!expanded)return 100*(j===3?r.center-r.total:r.rankLayers[j])/r.center;
          if(j<3)return 100*r.rankLayers[j]/r.center;
          if(j===3)return r.expandedDelta!==null?100*r.expandedDelta/r.center:0;
          const known=r.expandedTotal!==null?Math.max(r.total,r.expandedTotal):r.total;
          return 100*Math.max(0,r.center-known)/r.center;
        })})));
        setChart(chart);
        ResearchCharts.renderComposition($('researchChart'),chart,namespace.registry.views.coverage);
      }else if(mode==='coverage'){
        const chart={periods:records.map(r=>r.period),unit:'%',limit:100,
          lines:[
            ...(expanded?[
              {name:'扩展样本覆盖率上界',color:'#059669',values:records.map(r=>r.expandedCoverageMax),imputed:[]},
              ...(cfg.skuEnabled?[{name:'扩展样本情景覆盖率下界',color:'#10b981',values:records.map(r=>r.expandedCoverageMin),imputed:[]}]:[])
            ]:[]),
            {name:'TOP30市场覆盖率上界',color:'#2563eb',values:records.map(r=>r.coverageMax),imputed:[]},
            ...(cfg.skuEnabled?[{name:'TOP30情景覆盖率下界',color:'#7c3aed',values:records.map(r=>r.coverageMin),imputed:[]}]:[])
          ],
          bands:cfg.skuEnabled?[
            ...(expanded?[{name:'扩展样本市场覆盖率可行区间',color:'#10b981',opacity:.2,
              lower:records.map(r=>r.expandedCoverageMin),upper:records.map(r=>r.expandedCoverageMax)}]:[]),
            {name:'TOP30市场覆盖率可行区间',color:'#a78bfa',opacity:.2,
              lower:records.map(r=>r.coverageMin),upper:records.map(r=>r.coverageMax)}
          ]:[]};
        setChart(chart);
        ResearchCharts.svgLine($('researchChart'),$('researchLegend'),chart,namespace.registry.views.coverage);
      }else if(mode==='mom'){
        researchPlot(x,[
          {name:cfg.skuEnabled?'市场中点环比指数':'市场下界环比参考指数',color:'#2563eb',
            values:records.map(r=>r.gap===null?null:100+r.modelGrowth)},
          {name:'全市场量化趋势指数',color:'#ea580c',
            values:records.map(r=>r.gap===null?null:100+r.reportedGrowth)}
        ],'前周=100的环比规模指数');
      }else{
        researchPlot(x,[{name:cfg.skuEnabled?'中点环比偏差绝对值':'下界环比参考偏差绝对值',
          color:'#9333ea',values:records.map(r=>r.gap===null?null:Math.abs(r.gap))}],'环比偏差绝对值 / pp');
      }
      const metricLabel=mode==='sales'?(expanded?'市场规模与五层销量分层（含扩展样本）':'市场规模与销量分层'):
        mode==='coverage'?(expanded?'TOP30与扩展样本市场覆盖率区间':'TOP30市场覆盖率推导区间'):
        mode==='mom'?'市场环比指数对比':'参考环比偏差绝对值';
      const note=mode==='sales'?
        '蓝线：TOP30样本销量。'+(expanded?'绿线：扩展样本销量（TOP30+榜外追踪去重）。':'')+'紫线：'+(cfg.skuEnabled?'市场总销量区间中点（非统计点估计）':'苹果锚点市场总销量下界')+'。'+
        (cfg.skuEnabled?'\n浅紫带：榜外最多'+cfg.sku+'款苹果机型，单款按当周第30名销量上界。':'\n未启用SKU约束，不估计市场总销量上界。')+
        (expanded?'\n下图按市场中点分5层（青绿为榜外已追踪，浅紫为纯未知榜外）；无可行区间不绘制分层。':'\n下图按市场中点分层，榜外为推导值；无可行区间不绘制分层。')+'量化趋势冲突仅提示。':
        (expanded?'固定完整TOP30与去重扩展样本同框对比；':'固定完整TOP30；')+'苹果入榜率由数据和SKU假设推导。关闭SKU时只有覆盖率上界；趋势检查不自动修正。';
      setPublication({range,effectivePeriods:mode==='sales'?salesPeriods:(mode==='coverage'?valid:compared).map(r=>r.period),
        metricLabel,note,detail:info.textContent+'；'+summary.textContent+'；'+note});
      $('researchDesc').textContent+=' '+note+' 第30名销量、入榜率区间和跨周状态见下方表格/CSV。';
    }
    return renderCoverageMarket;
  }

  namespace.marketCoverage = Object.freeze({ mount });
})(window);
