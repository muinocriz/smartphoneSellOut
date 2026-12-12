(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  namespace.createFusionPanels = function ({
      capabilities, archiveBridge, col, Series, state
  }) {
    let fusionCache=new Map(),fusionInputs=[];
    // === 2. Fusion & Cross-Market Panel ===
    function sourceTotals(scope){const sums={input_weekly:{count:0,wan:0},tracked_delta:{count:0,wan:0},rank_estimate:{count:0,wan:0}};for(const w of scope.weeks)for(const e of (w.salesMap?w.salesMap.values():w.fusion?.expanded||[])){const r=sums[e.source];if(r){r.count++;r.wan+=e.value_wan;}}for(const r of Object.values(sums))r.wan=Number(r.wan.toFixed(4));return sums;}
    const isCrossMarket=key=>!!capabilities(key)?.crossMarket;
    const scopeKey=id=>isCrossMarket(state.researchView)?(state.activeExpanded?'cross-market-expanded:':'cross-market:')+id:state.activeExpanded?'expanded:'+id:id;
    function fusionForScope(scopeId){
      if(!state.trackedSales||!archiveBridge.masterCatalog)return null;
      const inputs=[archiveBridge.history,state.trackedSales,archiveBridge.masterCatalog];
      if(inputs.some((x,i)=>x!==fusionInputs[i])){fusionCache.clear();fusionInputs=inputs;}
      if(!fusionCache.has(scopeId)){
        const cat={models:archiveBridge.masterCatalog.models,byId:new Map(archiveBridge.masterCatalog.models.map(m=>[m.model_id,m]))};
        const boardScopes=new Map();
        for(const r of archiveBridge.history){
          if(r[col.period_type]!=='weekly')continue;
          const id=JSON.stringify([r[col.source],r[col.series]]);
          if(!boardScopes.has(id))boardScopes.set(id,new Map());
          const weeks=boardScopes.get(id),t=window.SalesTracking.weekTime(r[col.period]);
          if(!weeks.has(t))weeks.set(t,[]);
          weeks.get(t).push(Object.fromEntries(Series.HEADER.map((k,i)=>[k,r[i]])));
        }
        if(!boardScopes.has(scopeId))return null;
        fusionCache.set(scopeId,window.SalesFusion.fuse({tracking:state.trackedSales,master:cat,rankCSV:boardScopes,scopeId}));
      }
      return fusionCache.get(scopeId)||null;
    }
    function aggregateExpandedBrands(fusionWeek){
      const sales=Object.fromEntries(window.BrandUtils.groups.map(g=>[g.key,0]));
      if(!fusionWeek?.expanded?.length)return {sales,total:null,trackedCount:0};
      let total=0;
      for(const e of fusionWeek.expanded){
        if(!Number.isFinite(e.value_wan))continue;
        let bg=e.brand_group?window.BrandUtils.classify(e.label,e.brand_group):null;
        if(!bg&&archiveBridge.masterCatalog){
          const gs=[...new Set((e.member_ids||[]).map(id=>archiveBridge.masterCatalog.get(id)?.brand_group).filter(Boolean))];
          if(gs.length===1)bg=window.BrandUtils.classify('',gs[0]);
        }
        const key=bg&&Object.hasOwn(sales,bg)?bg:'其他';
        sales[key]+=e.value_wan;total+=e.value_wan;
      }
      return {sales,total,trackedCount:(fusionWeek.tracked||[]).length};
    }
    // Cross-market studies need a calendar independent of the last observed board.
    // Only the raw board map is used here; never extend the model/imputation panel.
    function crossMarketPanel(p){
      const raw=Series.buildSalesPanel(archiveBridge.history,{scopeId:p.scopeId,calendarOnly:true,coverage:100,dataMode:'raw'},archiveBridge.masterCatalog);
      const markets=new Map((state.marketCache||[]).map(m=>[m.monday,m]));
      const weekMs=604800000;
      const scopes=raw.scopes.map(scope=>{
        const fusion=state.activeExpanded?fusionForScope(scope.id):null;
        const fusionByPeriod=fusion?new Map(fusion.weeks.map(w=>[w.period,w])):null;
        const boards=new Map(scope.fullWeeks.map(w=>[Date.parse(w.start+'T00:00:00Z'),w]));
        const dates=[...boards.keys(),...markets.keys()];
        const fullWeeks=[];
        for(let t=Math.min(...dates);t<=Math.max(...dates);t+=weekMs){
          const market=markets.get(t),board=boards.get(t);
          if(board){fullWeeks.push({...board,hasMarket:!!market,fusion:fusionByPeriod?.get(board.period)||null});continue;}
          const y=new Date(t+3*86400000).getUTCFullYear();
          const period=y+'-W'+String(1+Math.round((t-window.IsoSalesWeek.isoWeek1Monday(y))/weekMs)).padStart(2,'0');
          fullWeeks.push({period,start:new Date(t).toISOString().slice(0,10),end:new Date(t+6*86400000).toISOString().slice(0,10),cutoff:null,map:new Map(),hasBoard:false,hasMarket:!!market,top:'',count:0,fusion:fusionByPeriod?.get(period)||null});
        }
        const weeks=fullWeeks.filter(w=>(!p.start||w.period>=p.start)&&(!p.end||w.period<=p.end));
        return {...scope,fullWeeks,weeks,models:[],rows:[],options:p,expanded:!!fusion,fusionIssues:fusion?.issues||[]};
      }).filter(scope=>scope.weeks.length);
      return {...raw,scopes,rows:[]};
    }
    function marketWeekLabel(w){return w.period+(!w.hasBoard&&!w.hasMarket?'（两源缺失）':!w.hasBoard?'（无榜单）':!w.hasMarket?'（无市场份额）':'');}
    function makePanel(p){if(isCrossMarket(state.researchView))return crossMarketPanel(p);if(!state.activeExpanded)return Series.buildSalesPanel(archiveBridge.history,p,archiveBridge.masterCatalog);const inputs=[archiveBridge.history,state.trackedSales,archiveBridge.masterCatalog];if(inputs.some((x,i)=>x!==fusionInputs[i])){fusionCache.clear();fusionInputs=inputs;}const raw=Series.buildSalesPanel(archiveBridge.history,{scopeId:p.scopeId,calendarOnly:true,coverage:0,dataMode:'raw'},archiveBridge.masterCatalog);return window.SalesFusion.buildPanel(raw,archiveBridge.history,state.trackedSales,archiveBridge.masterCatalog,p,fusionCache);}
    return {
      scopeKey, isCrossMarket, marketWeekLabel, makePanel, crossMarketPanel,
      sourceTotals, aggregateExpandedBrands
  };
  };
})(window);
