(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  namespace.mountMarketViews = function ({
      isCrossMarket, archiveBridge, refreshTracker, renderResearch, sorted,
      researchModel, classifyBoardBrand, col, marketWeekLabel, scopeSettings,
      scopeKey, aggregateExpandedBrands, fixedTopWeeks, numberText, researchTable,
      visible, researchPlot, Pref, topKValue, state
  }) {
    // Cross-market analysis uses the shared, validated parent-brand parser.
    let marketCache=null,marketError='',marketPending=null;
    const marketData = Object.freeze({
      get cache() { return marketCache; },
      get error() { return marketError; },
      get pending() { return marketPending; }
    });
    // === 6. Market Share, Coverage & Dual ===
    function ensureMarketData(force=false){
      if(marketPending)return marketPending;
      if(marketCache&&!force)return Promise.resolve(marketCache);
      marketCache=null;marketError='';
      marketPending=(async()=>{
        try{
          const content=await window.SalesSite.readRows('market-share.csv', async response =>
            window.MarketShareData.decodeCSV(await response.arrayBuffer()));
          marketCache=window.MarketShareData.parseMarketShareCSV(content,window.IsoSalesWeek.isoWeekMonday);
          return marketCache;
        }catch(err){marketError='全市场 CSV 读取或口径校验失败：'+err.message;return null;}
        finally{marketPending=null;if(isCrossMarket(state.researchView)&&archiveBridge.loaded&&!archiveBridge.masterLoading)refreshTracker();else if(state.researchView==='price'&&$('priceMetric')?.value==='marketShare'&&archiveBridge.loaded&&!archiveBridge.masterLoading)renderResearch();}
      })();
      return marketPending;
    }
    function brandConcentration(shares){
      if(!shares)return {cr1:null,cr3:null,cr5:null,hhi:null};
      const sorted=[...shares].sort((a,b)=>b-a),cr=n=>sorted.slice(0,n).reduce((a,b)=>a+b,0);
      return {cr1:cr(1),cr3:cr(3),cr5:cr(5),hhi:shares.reduce((a,b)=>a+b*b,0)};
    }
    // Accept fixedTopWeeks output; neither imputation nor coverage filtering is involved.
    function aggregateBoardBrands(weeks){
      return weeks.map(w=>{
        const sales=Object.fromEntries(boardBrandOrder.map(k=>[k,0])),counts={...sales};
        const unknown=[];let badSales=false;
        if(w.valid&&w.salesMap){for(const [key,item] of w.salesMap){const brand=researchModel(key)?.brand_group||item.brand_group||'其他',k=Object.prototype.hasOwnProperty.call(sales,brand)?brand:'其他';if(!Number.isFinite(item.value_wan)||item.value_wan<0){badSales=true;continue;}sales[k]+=item.value_wan;counts[k]++;}}
        else if(w.valid)for(const r of w.map.values()){
          const brand=classifyBoardBrand(r),raw=r[col.estimated_wan],v=Number(raw);
          if(!brand||!Object.prototype.hasOwnProperty.call(sales,brand)){unknown.push(r[col.model]);continue;}
          if(raw==null||String(raw).trim()===''||!Number.isFinite(v)||v<0){badSales=true;continue;}
          sales[brand]+=v;counts[brand]++;
        }
        const total=Object.values(sales).reduce((a,b)=>a+b,0),count=Object.values(counts).reduce((a,b)=>a+b,0);
        const valid=!!w.valid&&!unknown.length&&!badSales&&count>0;
        const shares=valid&&total>0?boardBrandOrder.map(k=>100*sales[k]/total):null;
        const countShares=valid?boardBrandOrder.map(k=>100*counts[k]/count):null;
        const status=!w.valid?w.comparisonStatus:unknown.length?'未识别品牌：'+unknown.join('、'):badSales?'榜单销量无效':!count?'无有效记录':total===0?'销量总和为零，销量占比不可算':w.comparisonStatus;
        return {...w,valid,sales,counts,count:valid?count:null,total:valid?total:null,shares,countShares,...brandConcentration(shares),status};
      });
    }
    // Fixed TOP30 and whole-market shares are never mixed in the denominator.
    let dualWeekScope='';
    function fillDualWeeks(scope){
      const periods=scope.weeks.map(w=>w.period),identity=scope.id+'|'+scope.weeks.map(marketWeekLabel).join(',');
      if(dualWeekScope===identity)return;
      const prevScope=dualWeekScope.split('|')[0],same=prevScope===scope.id,
            previousBase=$('dualBase').value,previousCompare=$('dualCompare').value;
      const previousOptions=$('dualBase').options;
      const followedLatest=same&&previousBase===previousOptions[previousOptions.length-2]?.value&&previousCompare===previousOptions[previousOptions.length-1]?.value;
      dualWeekScope=identity;
      const defaults=periods.slice(-2),saved=scopeSettings.get(scopeKey(scope.id))||{};
      const followLatest=same?followedLatest:saved.dualFollowLatest!==false;
      for(const id of ['dualBase','dualCompare']){
        const select=$(id);select.replaceChildren();
        scope.weeks.forEach(w=>{
          const option=document.createElement('option');option.value=w.period;option.textContent=marketWeekLabel(w);select.append(option);
        });
      }
      const base=followLatest?defaults[0]:same&&periods.includes(previousBase)?previousBase:periods.includes(saved.dualBase)?saved.dualBase:defaults[0],
            compare=followLatest?defaults[1]:same&&periods.includes(previousCompare)?previousCompare:periods.includes(saved.dualCompare)?saved.dualCompare:defaults[1];
      $('dualBase').value=base||periods[0]||'';
      $('dualCompare').value=compare||periods.at(-1)||'';
    }

    const renderDualMarket = namespace.marketCompetition.mount({
      $, aggregateBoardBrands, aggregateExpandedBrands, coverageCheckOptions, ensureMarketData, fillDualWeeks, fixedTopWeeks, marketModelRecords, numberText, researchTable, syncMarketModelControls, visible,
      market: marketData,
      setChart: chart => { state.result.chart = chart; },
      setPublication: publication => { state.result.publication = publication; }
    });
    for(const id of ['dualView','dualBase','dualCompare'])$(id).onchange=renderResearch;
    $('dualReload').onclick=()=>ensureMarketData(true);

    function coverageCheckOptions({skuOnly=false}={}){
      const skuEnabled=$('coverageSkuEnabled').checked,trendEnabled=!skuOnly&&$('coverageTrendEnabled').checked;
      const rawSku=$('coverageMissingSku').value.trim(),rawTol=$('coverageTrendTolerance').value.trim();
      const sku=skuEnabled?Number(rawSku):null,tolerance=trendEnabled?Number(rawTol):null;
      if(skuEnabled&&(!rawSku||!Number.isInteger(sku)||sku<0||sku>20))throw Error('榜外SKU数量上限需是0—20之间的整数。');
      if(trendEnabled&&(!rawTol||!Number.isFinite(tolerance)||tolerance<0||tolerance>100))throw Error('趋势偏差容差需为0—100个百分点。');
      return {skuEnabled,sku,trendEnabled,tolerance};
    }
    function syncMarketModelControls(){
      const pair=state.researchView==='dual'&&$('dualView').value==='pair',host=$(pair?'dualPairModelHome':'coverageModelHome'),controls=$('coverageModelControls');
      if(controls.parentElement!==host)host.append(controls);
      visible($('coverageTrendEnabled').parentElement.parentElement,!pair);
      syncCoverageControls();
    }
    function syncCoverageControls(){
      $('coverageMissingSku').disabled=!$('coverageSkuEnabled').checked;
      $('coverageTrendTolerance').disabled=!$('coverageTrendEnabled').checked;
    }
    function marketModelRecords(scope,cfg){
      const boards=aggregateBoardBrands(fixedTopWeeks(scope.weeks,30));
      const scopeWeeksByPeriod=new Map((scope.weeks||[]).map(w=>[w.period,w]));
      const expandedByPeriod=new Map();
      for(const board of boards){
        const fusion=scopeWeeksByPeriod.get(board.period)?.fusion;
        if(scope.expanded&&fusion)expandedByPeriod.set(board.period,aggregateExpandedBrands(fusion));
      }
      const sixGroups=root.BrandUtils.groups.filter(g=>g.id!=='other');
      const records=namespace.marketModel.marketModelRecords({
        boards,marketRows:marketCache,expandedByPeriod,sixGroups,col
      },cfg);
      return {records,boards};
    }
    const renderCoverageMarket = namespace.marketCoverage.mount({
      $, coverageCheckOptions, ensureMarketData, marketModelRecords, numberText, researchPlot, researchTable, syncCoverageControls,
      market: marketData,
      setChart: chart => { state.result.chart = chart; },
      setPublication: publication => { state.result.publication = publication; }
    });
    for(const id of ['coverageView','coverageSkuEnabled','coverageMissingSku','coverageTrendEnabled','coverageTrendTolerance'])
      $(id).onchange=()=>{syncCoverageControls();renderResearch();};

    $('coverageReload').onclick=()=>ensureMarketData(true);

    const boardBrandOrder=window.BrandUtils.groups.map(g=>g.key);
    const renderBoardBrand = namespace.brandConcentration.mount({
      $, Pref, scopeSettings, aggregateBoardBrands, boardBrandOrder, topKValue, scopeKey,
      visible, numberText, researchPlot, researchTable,
      setChart: chart => { state.result.chart = chart; },
      setPublication: publication => { state.result.publication = publication; }
    });
    for(const id of ['brandView','brandMetric','brandBase','brandCompare','brandCon'])$(id).onchange=renderResearch;

    return {
      ensureMarketData, syncMarketModelControls, coverageCheckOptions, marketModelRecords, marketData,
      renderCoverageMarket, renderDualMarket, renderBoardBrand, syncCoverageControls
  };
  };
})(window);
