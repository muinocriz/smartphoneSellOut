/* Popular Models and Ranking Research: interactive research and publication snapshots. */
// === Section Map === (run `rg -n '=== ' research/controller.js` to jump)
// 1. Init, Guards & Product Filters (initResearch, matchesModel, onProductFilterChange)
// 2. Fusion & Cross-Market Panel (fusionForScope, aggregateExpandedBrands, crossMarketPanel)
// 3. Params, Preferences & Scope State (restoreScopeSettings, saveResearchPreferences, fillRangeControls)
// 4. Model Tracker & Main Refresh (trackerBrandColors, renderModelTrend, renderTracker, refreshTracker)
// 5. Topic Views, Groups & Pair Editors (setResearchView, renderGroupEditor, renderPairEditor)
// 6. Market Share, Coverage & Dual (ensureMarketData, renderDualMarket, renderCoverageMarket)
// 7. Attributes, Lifecycle & Dispatch (marketCentersByPeriod, renderAttributeStudy, renderLifecycleStudy, renderResearch)
// 8. Studio Export, Snapshot & Reset (syncResearchEditors, researchSnapshot, sendResearchToStudio)
(function (root) {
  'use strict';
  const namespace = root.SalesResearch || (root.SalesResearch = {});

  // === 1. Init, Guards & Product Filters ===
  function initResearch(archiveBridge) {
  const namespace = root.SalesResearch;
  if (!namespace.registry || Object.keys(namespace.registry.views).length !== 15) {
    throw new Error('研究专题注册表不完整，请检查 research/registry.js');
  }
  if (!namespace.modelTrend || !namespace.longTail || !namespace.boardFlow || !namespace.brandConcentration) {
    throw new Error('缺少机型趋势或榜单生态专题脚本');
  }
  if (!namespace.generationPairing || !namespace.groupSummary ||
      !namespace.generationReplacement || !namespace.productStructure || !namespace.tierComparison) {
    throw new Error('缺少代际配对或产品结构专题脚本');
  }
  if (!namespace.marketModel) throw new Error('缺少市场模型 research/shared/market-model.js');
  if (!namespace.marketCoverage || !namespace.marketCompetition) {
    throw new Error('缺少跨市场专题 research/topics/market-coverage.js 或 market-competition.js');
  }
  if (!namespace.productAggregation || !['price','position','chip','age','cross'].every(id => namespace.attributeTopics?.[id])) {
    throw new Error('缺少产品属性专题或 research/shared/product-aggregation.js');
  }
  if (!namespace.researchFilters || !namespace.researchPreferences) throw new Error('缺少研究筛选或配置模块');
  if (!namespace.researchUI) throw new Error('缺少研究输出模块 research/ui-common.js');
  if (!namespace.snapshot) throw new Error('缺少研究快照适配 research/snapshot.js');
  if (!namespace.lifecycle) throw new Error('缺少生命周期专题 research/topics/lifecycle-health.js');
  if (!namespace.researchContext) throw new Error('缺少研究上下文 research/context.js');
  const researchContext = namespace.researchContext.create(archiveBridge);
  const capabilities = id => namespace.registry.capabilities[id];
  const tracker = $('module3-tracker');
  const Series = root.SalesSeries;
  const { HEADER, col, salesPanelOptions, sorted } = Series;
  const normalize = root.BrandUtils.normalize;
  const { loadTracking, classifyBoardBrand, activateModuleTab, reportConsumerError, reportResearchError } = archiveBridge;
  let trackedSales = null;

  const canonicalName=name=>archiveBridge.masterCatalog?.resolve(name)?.model_name||name;
  function matchesModel(key,name,q){const m=archiveBridge.masterCatalog?.get(key);return !q||[key,name,m?.brand,m?.brand_group,window.BrandUtils.groupLabel(m?.brand_group),window.BrandUtils.isOsta(m?.brand)?'星芒':'',m?.series,m?.chip_vendor,m?.chip_model,...(m?.aliases||[])].some(v=>normalize(v).includes(q));}

  const parameterPanel=document.createElement('section');
  parameterPanel.style.cssText='border:1px solid var(--ui-border,#dbe2ea);border-radius:12px;padding:14px;margin:12px 0';
  parameterPanel.innerHTML='<h3 id="trackerParameterTitle" style="margin:0 0 4px">时间序列构建参数</h3>'+
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px">'+
    '<div><label class="lbl" for="trackerStart">统计起始周</label><select id="trackerStart" class="field ui-field"></select></div>'+
    '<div><label class="lbl" for="trackerEnd">统计结束周</label><select id="trackerEnd" class="field ui-field"></select></div>'+
    '<div><label class="lbl" for="trackerCoverage">最低观测覆盖率 (%)</label><input id="trackerCoverage" type="number" min="0" max="100" step="1" value="80" class="field ui-field"></div>'+
    '<div><label class="lbl" for="trackerCoverageBase">覆盖率分母</label><select id="trackerCoverageBase" class="field ui-field"><option value="first">首次观测起（限所选区间）</option><option value="all">所选完整自然周区间</option></select></div>'+
    '<div id="trackerSampleWrap"><label class="lbl" for="trackerSampleMode">销量样本口径</label><select id="trackerSampleMode" class="field ui-field"><option value="original">原始榜单</option><option value="expanded">扩展销量</option></select><small id="trackerSampleHint" class="mini" aria-live="polite"></small></div>'+
    '<div><label class="lbl" for="trackerDataMode">数据模式</label><select id="trackerDataMode" class="field ui-field"><option value="filled">原始观测 + 插补</option><option value="raw">仅原始观测</option></select></div>'+
    '<div><label class="lbl" for="trackerImputeRule">插补方法</label><select id="trackerImputeRule" class="field ui-field"><option value="bounded">线性插值 + 动态 TOP N 门槛</option><option value="linear">无门槛线性插值</option></select></div>'+
    '<div><label class="lbl" for="trackerMaxGap">最多连续缺失周数</label><input id="trackerMaxGap" class="field ui-field" type="number" min="0" max="12" step="1" value="3"></div></div>'+
    '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:12px 0"><label><input type="checkbox" id="trackerMissingBoard" checked> 允许整周榜单缺失的内部插补</label><label><input type="checkbox" id="trackerTrailing" checked> 最新历史末周允许门槛约束估算</label><button type="button" class="secondary" id="trackerResetParams">恢复默认参数</button></div>'+
    '<p class="mini" id="trackerInterpolationHint">覆盖率只计真实观测。首次观测口径排除历史首次观测前的周；0%仍要求区间内至少一次观测。插值仅使用区间内前后观测，不向首次观测前外推。末周估算仅限历史最新周、前一周有观测且完整 TOP N 门槛存在；门槛只是假设。</p><div id="trackerParameterStatus" class="msg" aria-live="polite"></div>';
  $('trackerScope').parentElement.parentElement.after(parameterPanel);
  const Pref=window.StudioPreferences,storedResearch=Pref.read('research'),Product=window.ProductResearch;
  const trackerAxes={sales:storedResearch.trackerAxes?.sales===true,rank:storedResearch.trackerAxes?.rank===true};
  const productPanel=document.createElement('section');productPanel.style.cssText=parameterPanel.style.cssText;
  productPanel.innerHTML='<h3 style="margin:0 0 8px">产品属性筛选</h3>'+
    '<h4 style="margin:10px 0 8px;font-size:14px">常规属性</h4>'+
    '<div id="productFilterGrid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:8px"></div>'+
    '<div style="border-top:1px solid var(--ui-border,#dbe2ea);margin:16px 0 12px"></div>'+
    '<h4 style="margin:0 0 8px;font-size:14px">首发价筛选</h4>'+
    '<div id="productPriceFilterGrid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px"></div>'+
    '<button type="button" class="secondary" id="productFilterReset" style="margin-top:12px">清空属性筛选</button><p class="mini" id="productFilterInfo" aria-live="polite"></p>';
  parameterPanel.after(productPanel);
  const productGrid=$('productFilterGrid'),priceGrid=$('productPriceFilterGrid'),productControls={};
  // Keep price controls in a dedicated row. Every slot retains its footprint when inactive.
  const priceFields=new Set(['price_mode','price_lower','price_upper']);
  const productFields=Product.FIELDS.flatMap(([field,label])=>field==='price_band'?
    [['price_mode','首发价条件'],['price_lower','价格下限（元）'],['price_upper','价格上限（元）']]:[[field,label]]);
  for(const [field,label] of [...productFields,['sale_from','开售日期自'],['sale_to','开售日期至']]){
    const wrap=document.createElement('div'),date=field.startsWith('sale_'),amount=field==='price_lower'||field==='price_upper',input=document.createElement(date||amount?'input':'select');
    input.id='productFilter_'+field;input.className='field ui-field';
    if(date)input.type='date';
    if(amount){input.type='number';input.min='1';input.max='1000000';input.step='1';input.placeholder='输入金额';input.inputMode='numeric';}
    if(field==='price_mode'){
      for(const [value,title] of [['','全部价格'],['below','XXXX元以下（含）'],['above','XXXX元以上（含）'],['between','XXXX–XXXX元（含两端）']]){
        const option=document.createElement('option');option.value=value;option.textContent=title;input.append(option);
      }
    }
    const lab=document.createElement('label');lab.className='lbl';lab.htmlFor=input.id;lab.textContent=label;
    wrap.append(lab,input);
    (priceFields.has(field)?priceGrid:productGrid).append(wrap);
    productControls[field]=input;
  }
  function syncPriceFilterInputs(){
    const mode=productControls.price_mode.value;
    for(const [field,active] of [['price_lower',mode==='above'||mode==='between'],['price_upper',mode==='below'||mode==='between']]){
      const input=productControls[field];
      input.parentElement.style.visibility=active?'visible':'hidden';
      input.disabled=!active;
    }
  }
  const filterIds=Object.values(productControls).map(n=>n.id);
  const filters=()=>{
    const result=Object.fromEntries(Object.entries(productControls).map(([k,n])=>[k,n.value]).filter(([,v])=>v));
    if(result.price_mode==='below')delete result.price_lower;
    else if(result.price_mode==='above')delete result.price_upper;
    else if(result.price_mode!=='between'){delete result.price_lower;delete result.price_upper;}
    return result;
  };
  const researchModel=key=>archiveBridge.masterCatalog?.get(key)||(activeExpanded?(currentScope()?.allModels||[]).find(m=>m.key===key)?.master:null);
  const matchesAttributes=key=>Product.matches(researchModel(key),filters());
  const observedGroups=key=>key==='structure'&&$('researchGroupMode').value==='observed';
  let productOptionsReady=false;
  function refreshProductFilters(scope){
    const vals=scope?[...knownModels(scope).keys()].map(k=>researchModel(k)||null):[];
    for(const [field] of Product.FIELDS){
      if(field==='price_band')continue;
      const sel=productControls[field],prior=Product.filterKey(field,sel.value||(!productOptionsReady?storedResearch.controls?.[sel.id]:'')||'');
      sel.replaceChildren();const all=document.createElement('option');all.value='';all.textContent='全部';sel.append(all);
      const opts=[...new Set(Product.options(vals,field).map(v=>Product.filterKey(field,v)))];
      if(scope&&field==='brand'&&!opts.includes('OSTA')){const unknown=opts.indexOf(Product.UNKNOWN);opts.splice(unknown<0?opts.length:unknown,0,'OSTA');}
      if(prior&&!opts.includes(prior))opts.push(prior);
      for(const value of opts){const o=document.createElement('option');o.value=value;o.textContent=Product.optionLabel(field,value);sel.append(o);}sel.value=prior;
    }
    if(scope)productOptionsReady=true;updateProductInfo(scope);
  }
  function updateProductInfo(scope){
    const known=scope?knownModels(scope):new Map(),n=[...known.keys()].filter(matchesAttributes).length,f=filters();
    const hint=scope?.expanded?'按扩展统计项一致属性筛选；合计条目不拆分，未知属性保留。':researchView==='model'?'只绘制符合条件的已选机型，保留原选择。':(researchView==='tail'||capabilities(researchView)?.usesAttributes)?'筛选限定原始观测机型；TOP K 仍按原始排名。':observedGroups(researchView)?'筛选限定当期实际入榜样本。':'筛选用于候选池和自动生成；已有固定组及配对不自动缩减。';
    $('productFilterInfo').textContent=(Product.priceFilterError(f)?Product.priceFilterError(f)+' ':'')+(f.sale_from&&f.sale_to&&f.sale_from>f.sale_to?'开售日期范围无效。':'')+n+' / '+known.size+' 个历史机型符合属性条件。'+hint+(!archiveBridge.masterCatalog?' 主数据不可用。':'');
  }
  function onProductFilterChange(){syncPriceFilterInputs();updateProductInfo(currentScope());trackerOptions();syncResearchEditors();renderTracker();renderResearch();}
  for(const n of Object.values(productControls))n.onchange=onProductFilterChange;
  $('productFilterReset').onclick=()=>{for(const n of Object.values(productControls))n.value='';onProductFilterChange();};
  const researchControlIds=['trackerCoverage','trackerCoverageBase','trackerDataMode','trackerImputeRule','trackerMaxGap','trackerMissingBoard','trackerTrailing','trackerMode','trackerTrendView','researchTailAge','researchTailCount','researchTailWindow','researchTailRecent','researchTailStatus','researchTailWhisker','lifecycleHorizon','lifecycleView','lifecycleCurveMetric','lifecycleShowP0','lifecycleRatioEnabled','lifecycleRatioMinWeek','lifecycleRatioMaxWidth','lifecycleSW4','lifecycleSW8','lifecycleAW4','lifecycleAW8','lifecycleBW4','lifecycleBW8','lifecycleCW4','lifecycleCW8','dualView','dualBase','dualCompare','coverageView','coverageSkuEnabled','coverageMissingSku','coverageTrendEnabled','coverageTrendTolerance','brandView','brandMetric','brandCon','researchGroupField','researchGroupMode','researchGenerationLevel','trackerAxis','researchTailView','researchNewWeeks','priceCuts','priceView','priceMetric','priceBrandLevel','positionView','positionAxis','positionBrandLevel','positionHigh','chipDimension','chipView','chipMetric','chipLimit','ageView','ageMetric','ageBrandLevel','crossRow','crossColumn','crossMetric','crossRange','crossLimit','crossPriceCuts',...filterIds];
  const intentControls=new Set([...researchControlIds,
    'trackerScope','trackerStart','trackerEnd','trackerSampleMode','trackerFilter',
    'researchGenerationPair','researchPairFocus','researchTopMode','researchTopK',
    'brandBase','brandCompare'
  ]);
  const intentButtons='#trackerResetParams,#productFilterReset,#researchGroupPreset,#researchAddGroup,'+
    '#researchPairPreset,#researchAddPair,#crossSwap,#priceResetCuts,#crossResetCuts,#lifecycleResetThresholds,#lifecycleSelectAll,#lifecycleClearAll';
  function recordControlIntent(event){
    if(intentControls.has(event.target.id)||event.target.matches('input,select')&&
      event.target.closest('#researchPairEditor,#trackerModels,#lifecycleModelList,[data-research-group-input]')){
      researchContext.advanceIntent();
    }
  }
  for(const event of ['input','change'])tracker.addEventListener(event,recordControlIntent,true);
  tracker.addEventListener('click',event=>{
    if(event.target.closest(intentButtons))researchContext.advanceIntent();
  },true);
  const safeEntries=value=>Array.isArray(value)?value.filter(v=>Array.isArray(v)&&v.length===2&&typeof v[0]==='string'):[];
  let catalog=[],activeScopeId='',restoringScope=false,activeExpanded=false,trackingLoading=false;
  let preferredSampleMode='original';
  const canExpand=()=>capabilities(researchView)?.supportsExpanded&&!(researchView==='model'&&['rank','matrix'].includes($('trackerTrendView')?.value));
  const wantsExpanded=()=>canExpand()&&preferredSampleMode==='expanded';
  let fusionCache=new Map(),fusionInputs=[];
  // === 2. Fusion & Cross-Market Panel ===
  function sourceTotals(scope){const sums={input_weekly:{count:0,wan:0},tracked_delta:{count:0,wan:0},rank_estimate:{count:0,wan:0}};for(const w of scope.weeks)for(const e of (w.salesMap?w.salesMap.values():w.fusion?.expanded||[])){const r=sums[e.source];if(r){r.count++;r.wan+=e.value_wan;}}for(const r of Object.values(sums))r.wan=Number(r.wan.toFixed(4));return sums;}
  const isCrossMarket=key=>!!capabilities(key)?.crossMarket;
  const scopeKey=id=>isCrossMarket(researchView)?(activeExpanded?'cross-market-expanded:':'cross-market:')+id:activeExpanded?'expanded:'+id:id;
  function fusionForScope(scopeId){
    if(!trackedSales||!archiveBridge.masterCatalog)return null;
    const inputs=[archiveBridge.history,trackedSales,archiveBridge.masterCatalog];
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
      fusionCache.set(scopeId,window.SalesFusion.fuse({tracking:trackedSales,master:cat,rankCSV:boardScopes,scopeId}));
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
    const markets=new Map((marketCache||[]).map(m=>[m.monday,m]));
    const weekMs=604800000;
    const scopes=raw.scopes.map(scope=>{
      const fusion=activeExpanded?fusionForScope(scope.id):null;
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
  function makePanel(p){if(isCrossMarket(researchView))return crossMarketPanel(p);if(!activeExpanded)return Series.buildSalesPanel(archiveBridge.history,p,archiveBridge.masterCatalog);const inputs=[archiveBridge.history,trackedSales,archiveBridge.masterCatalog];if(inputs.some((x,i)=>x!==fusionInputs[i])){fusionCache.clear();fusionInputs=inputs;}const raw=Series.buildSalesPanel(archiveBridge.history,{scopeId:p.scopeId,calendarOnly:true,coverage:0,dataMode:'raw'},archiveBridge.masterCatalog);return window.SalesFusion.buildPanel(raw,archiveBridge.history,trackedSales,archiveBridge.masterCatalog,p,fusionCache);}
  $('trackerSampleMode').onchange=async()=>{
    preferredSampleMode=$('trackerSampleMode').value;
    if(wantsExpanded()&&!archiveBridge.masterCatalog){preferredSampleMode='original';$('trackerSampleMode').value='original';$('trackerSampleHint').textContent='机型主数据未加载，请先重试主数据。';return;}
    if(wantsExpanded()&&!trackedSales){trackingLoading=true;$('trackerSampleMode').disabled=true;$('trackerSampleHint').textContent='正在读取销量长表…';try{trackedSales=await loadTracking();}catch(err){preferredSampleMode='original';$('trackerSampleMode').value='original';$('trackerSampleHint').textContent='扩展数据读取失败：'+err.message;return;}finally{trackingLoading=false;$('trackerSampleMode').disabled=!canExpand();}}
    $('trackerSampleHint').textContent='';refreshTracker();
  };
  const scopeSettings=new Map(safeEntries(storedResearch.scopes));
  const selectedByScope=new Map(safeEntries(storedResearch.selected).filter(([,v])=>Array.isArray(v)&&v.every(x=>typeof x==='string')).map(([k,v])=>[k,new Set(v)]));
  // === 3. Params, Preferences & Scope State ===
  function restoreScopeSettings(scope){
    if(!scope)return;
    const saved=scopeSettings.get(scopeKey(scope.id));if(!saved)return;
    Pref.setControl($('trackerStart'),saved.start);
    if(!saved.followLatest)Pref.setControl($('trackerEnd'),saved.end);
  }
  function saveResearchPreferences(){
    if(!archiveBridge.loaded||!archiveBridge.masterCatalog||!currentScope()||restoringScope)return;
    const scope=currentScope(),end=$('trackerEnd'),p=readTrackerParams();
    namespace.researchPreferences.save({
      $,scope,p,end,key:scopeKey(scope.id),researchView,controls:Pref.values(researchControlIds),trackerAxes,
      scopeSettings,selectedByScope,groupStates,pairStates,pairFocusStates
    });
  }
  function readTrackerParams(){return salesPanelOptions({scopeId:$('trackerScope').value,start:$('trackerStart').value,end:$('trackerEnd').value,coverage:$('trackerCoverage').value,coverageBase:$('trackerCoverageBase').value,maxGap:$('trackerMaxGap').value,method:$('trackerImputeRule').value,dataMode:$('trackerDataMode').value,missingBoard:$('trackerMissingBoard').checked,trailing:$('trackerTrailing').checked});}
  function updateParamControls(){
    const rawTopic=isRawResearch(researchView),expanded=activeExpanded,rawMode=$('trackerDataMode').value==='raw'||expanded,noGap=Number($('trackerMaxGap').value)===0;
    visible($('trackerSampleWrap'),true);
    $('trackerSampleMode').value=canExpand()?preferredSampleMode:'original';
    $('trackerSampleMode').disabled=trackingLoading||!canExpand();
    if(!canExpand())$('trackerSampleHint').textContent='本专题固定使用原始榜单；返回销量专题时恢复所选口径。';
    else if(!trackingLoading)$('trackerSampleHint').textContent=expanded?'共用扩展样本；不使用原始 TOP K 筛选或插补。':'';
    visible($('researchTopControls'),usesTopK(researchView));
    if($('researchGroupMode'))$('researchGroupMode').options[1].textContent=expanded?'当期扩展样本（自动属性分组）':'当期原始入榜样本（自动属性分组）';
    if($('brandMetric')){const b=$('brandMetric');b.querySelector('option[value="share"]').textContent=expanded?'品牌样本销量占比':'品牌榜单销量占比';b.querySelector('option[value="count"]').textContent=expanded?'品牌统计项数量占比':'品牌上榜数量占比';}
    if($('crossMetric'))$('crossMetric').querySelector('option[value="count"]').textContent=expanded?'扩展统计项次':'入榜统计项/机型周次';
    for(const id of ['trackerCoverage','trackerCoverageBase','trackerDataMode'])visible($(id).parentElement,!rawTopic&&!expanded);
    for(const id of ['trackerImputeRule','trackerMaxGap'])visible($(id).parentElement,!rawTopic&&!rawMode);
    visible($('trackerMissingBoard').parentElement,!rawTopic&&!rawMode&&!noGap);
    visible($('trackerTrailing').parentElement,!rawTopic&&!rawMode&&!noGap&&$('trackerImputeRule').value==='bounded');
    $('trackerImputeRule').disabled=rawTopic||rawMode;$('trackerMaxGap').disabled=rawTopic||rawMode;
    $('trackerMissingBoard').disabled=rawTopic||rawMode||noGap;$('trackerTrailing').disabled=rawTopic||rawMode||noGap||$('trackerImputeRule').value!=='bounded';
    visible($('trackerInterpolationHint'),!rawTopic&&!expanded);
    $('trackerParameterTitle').textContent=rawTopic?'统计区间':'时间序列构建参数';
    $('trackerResetParams').textContent=rawTopic?'恢复完整统计区间':'恢复默认参数';
    updateParameterStatus();
  }
  function updateParameterStatus(){
    const p=readTrackerParams(),scope=currentScope();if(!scope||p.start>p.end)return;
    if(isCrossMarket(researchView)){$('trackerParameterStatus').textContent=p.start+' — '+p.end+' · '+scope.weeks.length+' 自然周 · 榜单 '+scope.weeks.filter(w=>w.hasBoard).length+' 周 / 全市场份额 '+scope.weeks.filter(w=>w.hasMarket).length+' 周 · 缺失留空，不插补';return;}
    if(scope.expanded){const weeks=scope.weeks,entries=weeks.flatMap(w=>w.fusion?.expanded||[]),count=src=>entries.filter(e=>e.source===src).length,issues=scope.fusionIssues.filter(x=>!x.period||x.period>=p.start&&x.period<=p.end);$('trackerParameterStatus').textContent=p.start+' — '+p.end+' · 扩展样本（非全市场） · 直接周增量 '+count('input_weekly')+' / 累计差分 '+count('tracked_delta')+' / 榜单估算 '+count('rank_estimate')+' 条 · '+weeks.filter(w=>w.boardComplete).length+' 期完整 TOP30 · 待核查 '+issues.length+' 项；不插补、不按覆盖率剔除。';return;}
    $('trackerParameterStatus').textContent=p.start+' — '+p.end+' · '+scope.weeks.length+' 自然周 / '+scope.weeks.filter(w=>w.hasBoard).length+' 期实收榜单 · '+(isRawResearch(researchView)?'仅原始观测（不使用覆盖率及插补）':'覆盖率 ≥ '+p.coverage+'% · '+(p.dataMode==='raw'?'仅原始观测':p.maxGap===0?'未启用插补':p.method==='bounded'?'约束插补':'线性插值'));
  }
  function fillRangeControls(scope,preserve=false){
    const a=$('trackerStart'),b=$('trackerEnd'),oldA=a.value,oldB=b.value,oldLast=b.options[b.options.length-1]?.value;
    for(const sel of [a,b]){sel.replaceChildren();for(const w of scope?.fullWeeks||[]){const o=document.createElement('option');o.value=w.period;o.textContent=isCrossMarket(researchView)?marketWeekLabel(w):w.period+(w.hasBoard?'':'（无榜单）');sel.append(o);}sel.disabled=!scope;}
    if(scope){a.value=preserve&&scope.fullWeeks.some(w=>w.period===oldA)?oldA:scope.fullWeeks[0].period;b.value=preserve&&oldB!==oldLast&&scope.fullWeeks.some(w=>w.period===oldB)?oldB:scope.fullWeeks[scope.fullWeeks.length-1].period;}
  }
  function applyTrackerParams(resetSelection=false){
    const p=readTrackerParams();$('trackerCoverage').value=p.coverage;$('trackerMaxGap').value=p.maxGap;updateParamControls();
    if(!p.scopeId||!p.start||!p.end||p.start>p.end){trackerData={header:[],rows:[],scopes:[]};$('trackerParameterStatus').textContent=p.start>p.end?'起始周不能晚于结束周。':'暂无可选周榜。';trackerOptions();renderTracker();syncResearchEditors();renderResearch();return;}
    trackerData=makePanel(p);const scope=currentScope();
    if(isCrossMarket(researchView)){updateParameterStatus();renderResearch();return;}
    refreshProductFilters(scope);
    if(scope){const selectionKey=scopeKey(scope.id);if(resetSelection){if(selectedByScope.has(selectionKey)){const saved=selectedByScope.get(selectionKey),known=knownModels(scope);trackerSelected=new Set([...saved].filter(k=>known.has(k)));if(saved.size&&!trackerSelected.size)defaultTrackerSelection(scope);selectedByScope.set(selectionKey,new Set(trackerSelected));}else defaultTrackerSelection(scope);}if(!selectedByScope.has(selectionKey))selectedByScope.set(selectionKey,new Set(trackerSelected));updateParameterStatus();}
    trackerOptions();renderTracker();syncResearchEditors();renderResearch();
  }

  let trackerData = {header:[],rows:[],scopes:[]};
  let trackerSelected = new Set();
  const trackerPalette = ['#2563eb','#ea580c','#059669','#9333ea','#db2777','#0891b2','#92400e','#64748b'];
  // Keep parent-brand hues consistent with the shared brand charts. Assign shades
  // against the full known model catalog, not the currently checked subset.
  // === 4. Model Tracker & Main Refresh ===
  function trackerBrandColors(scope){
    const groups=new Map(),colors=new Map(),brandUtils=window.BrandUtils;
    const known=knownModels(scope);
    for(const m of scope.models){if(!known.has(m.key))known.set(m.key,m);}
    for(const [key,m] of known){
      const master=scope.expanded?researchModel(key):archiveBridge.masterCatalog?.get(key)||m.master;
      const brand=brandUtils.classify(master?.model_name||(typeof m==='string'?m:m.name),master?.brand_group)||'其他';
      if(!groups.has(brand))groups.set(brand,[]);
      groups.get(brand).push(key);
    }
    const shade=(hex,factor)=>{
      const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
      // Mix toward black for dark shades, or white for lighter shades.
      return '#'+rgb.map(v=>Math.round(factor<0?v*(1+factor):v+(255-v)*factor).toString(16).padStart(2,'0')).join('');
    };
    for(const [brand,keys] of groups){
      const base=brandUtils.color(brand)||'#64748b';
      keys.sort((a,b)=>String(a).localeCompare(String(b),'en'));
      keys.forEach((key,i)=>{
        const index=i%12,order=[0,-.28,.24,-.44,.38,-.15,.12,-.36,.49,-.21,.31,-.49];
        colors.set(key,shade(base,order[index]));
      });
    }
    return colors;
  }
  function currentScope(){return trackerData.scopes.find(s=>s.id===$('trackerScope').value);}
  function defaultTrackerSelection(scope){
    const last=scope.weeks.filter(w=>w.hasBoard).at(-1);
    const eligible=new Set(scope.models.map(m=>m.key));
    const ranked=last?[...last.map].filter(([k])=>eligible.has(k)).sort((a,b)=>Number(a[1][col.rank])-Number(b[1][col.rank])).map(([k])=>k):[];
    trackerSelected=new Set([...new Set([...ranked,...scope.models.map(m=>m.key)])].slice(0,5));
  }
  function trackerOptions(){
    const scope=currentScope(), q=normalize($('trackerFilter').value);
    const target=$('trackerModels'); target.replaceChildren();
    if(!scope)return;
    for(const m of scope.models.filter(m=>matchesAttributes(m.key)&&matchesModel(m.key,m.name,q))){
      const label=document.createElement('label'), cb=document.createElement('input');
      cb.type='checkbox';cb.checked=trackerSelected.has(m.key);
      cb.onchange=()=>{if(cb.checked)trackerSelected.add(m.key);else trackerSelected.delete(m.key);selectedByScope.set(scopeKey(scope.id),new Set(trackerSelected));renderTracker();renderResearch();};
      label.append(cb,document.createTextNode(' '+m.name));target.append(label);
    }
  }
  const lifeMode=()=> $('trackerAxis').value==='lifecycle';
  const lifeMetric=metric=>metric==='cumulative_wan'?'W1 起完整销售周累计（不含 P0）':'完整销售周销量';
  function curvePoints(rows,c,metric){
    let estimated=false;
    return rows.map(r=>{const flag=r?.[c.is_imputed]==='1';estimated=estimated||flag;return {value:!r||r[c[metric]]===''?null:Number(r[c[metric]]),imputed:metric==='cumulative_wan'?estimated:flag};});
  }
  function seriesRows(scope,c,key){
    const map=new Map(scope.rows.filter(r=>r[c.sequence_id]===key).map(r=>[r[c.period],r]));return scope.weeks.map(w=>map.get(w.period));
  }
  function lifeMaps(scope,curves,c,metric){return curves.map(o=>Product.aligned(researchModel(o.key),scope.weeks,curvePoints(o.rows,c,'weekly_wan'),metric==='cumulative_wan'));}
  function lifeChart(curves,maps,axis=Product.lifecycleAxis(maps)){
    return {axis:'lifecycle',periods:axis.map(n=>'W'+n),calendarPeriods:[...new Set(maps.flatMap(m=>axis.map(n=>m.get(n)).filter(v=>Number.isFinite(v?.value)).map(v=>v.period)))].sort(),unit:'万台',lines:curves.map((o,i)=>({name:o.name,color:o.color||trackerPalette[i%trackerPalette.length],values:axis.map(n=>maps[i].get(n)?.value??null),imputed:axis.map(n=>!!maps[i].get(n)?.imputed),sourcePeriods:axis.map(n=>maps[i].get(n)?.period||'')}))};
  }
  function modelExportRows(){
    return namespace.modelTrend.exportRows(trackerData,trackerSelected,{
      $, currentScope, matchesAttributes, lifeMode, researchModel, curvePoints, seriesRows, filters
    });
  }
  // Rank is always read from the original board, never inferred from estimated sales.
  const trackerView=document.createElement('select');
  trackerView.id='trackerTrendView';trackerView.className='field ui-field';
  trackerView.innerHTML='<option value="both">销量与排名走势</option><option value="sales">仅销量走势</option><option value="rank">仅排名走势</option><option value="matrix">历史排名矩阵</option>';
  const trackerViewBox=document.createElement('div');
  const trackerViewLabel=document.createElement('label');trackerViewLabel.className='lbl';trackerViewLabel.htmlFor=trackerView.id;trackerViewLabel.textContent='追踪图表';
  trackerViewBox.append(trackerViewLabel,trackerView);$('trackerChart').before(trackerViewBox);
  trackerView.onchange=()=>{if(activeExpanded!==!!(wantsExpanded()&&trackedSales&&archiveBridge.masterCatalog))refreshTracker();else{updateParamControls();renderTracker();}};
  const renderModelTrend = namespace.modelTrend.mount({
    $, e, col, trackerAxes, trackerView, renderTracker, currentScope, matchesAttributes,
    trackerBrandColors, lifeMode, lifeMetric, curvePoints, lifeMaps, lifeChart
  });
  let trackerPublicationChart=null,trackerPublicationRank=null;
  function renderTracker(){try{renderTrackerContent();}catch(err){trackerPublicationChart=null;trackerPublicationRank=null;$('trackerExport').disabled=true;reportResearchError(err);throw err;}finally{if(researchView==='model'){syncResearchPNGButton();saveResearchPreferences();}}}
  function renderTrackerContent(){
    trackerPublicationChart=null;trackerPublicationRank=null;
    const result = renderModelTrend(trackerData,trackerSelected);
    if(result){trackerPublicationChart=result.chart;trackerPublicationRank=result.rank;}
  }

  function refreshTracker(){
    // Wait for the independent market calendar before restoring saved ranges.
    if(isCrossMarket(researchView)&&!marketCache&&!marketError){
      $('researchNotice').textContent='正在读取全市场品牌份额数据…';
      $('researchChart').replaceChildren();$('researchLegend').replaceChildren();researchTable([],[]);
      result=namespace.researchUI.createResult(researchView);syncResearchPNGButton();
      if(!marketPending)ensureMarketData();
      return;
    }
    const previous=$('trackerScope').value||storedResearch.scopeId;
    try{
      activeExpanded=!!(wantsExpanded()&&trackedSales&&archiveBridge.masterCatalog);
      catalog=isCrossMarket(researchView)?crossMarketPanel({coverage:100,dataMode:'raw'}).scopes:
        activeExpanded?makePanel({calendarOnly:true,coverage:100,dataMode:'raw'}).scopes:
        Series.buildSalesPanel(archiveBridge.history,{calendarOnly:true},archiveBridge.masterCatalog).scopes;
      const sel=$('trackerScope');sel.replaceChildren();for(const s of catalog){const option=document.createElement('option');option.value=s.id;option.textContent=s.source+' / '+s.series;sel.append(option);}
      if(catalog.some(s=>s.id===previous))sel.value=previous;
      const scope=catalog.find(s=>s.id===sel.value),changed=activeScopeId!==scopeKey(sel.value);
      fillRangeControls(scope,!changed);restoringScope=changed;if(changed)restoreScopeSettings(scope);activeScopeId=scopeKey(sel.value);try{applyTrackerParams(changed||!selectedByScope.has(scopeKey(sel.value)));}finally{restoringScope=false;}saveResearchPreferences();
    }catch(err){trackerData={header:[],rows:[],scopes:[]};$('trackerScope').replaceChildren();fillRangeControls(null);trackerOptions();renderTracker();renderResearch();$('trackerParameterStatus').textContent=err.message;}
  }
  $('trackerScope').onchange=()=>{const s=catalog.find(q=>q.id===$('trackerScope').value);activeScopeId=scopeKey($('trackerScope').value);restoringScope=true;fillRangeControls(s);restoreScopeSettings(s);try{applyTrackerParams(true);}finally{restoringScope=false;}saveResearchPreferences();};
  for(const id of ['trackerStart','trackerEnd','trackerCoverage','trackerCoverageBase','trackerDataMode','trackerImputeRule','trackerMaxGap','trackerMissingBoard','trackerTrailing'])$(id).addEventListener('change',()=>applyTrackerParams());
  $('trackerResetParams').onclick=()=>{fillRangeControls(catalog.find(s=>s.id===$('trackerScope').value));if(isRawResearch(researchView)||activeExpanded){applyTrackerParams();return;}$('trackerCoverage').value='80';$('trackerCoverageBase').value='first';$('trackerDataMode').value='filled';$('trackerImputeRule').value='bounded';$('trackerMaxGap').value='3';$('trackerMissingBoard').checked=true;$('trackerTrailing').checked=true;applyTrackerParams();};
  $('trackerFilter').oninput=trackerOptions;
  $('trackerMode').onchange=()=>{renderTracker();renderResearch();};
  $('trackerAxis').onchange=()=>{renderTracker();renderResearch();};
  $('trackerExport').onclick=()=>exportCSVBlob(modelExportRows(),'weekly-sales-panel-'+$('trackerStart').value+'_'+$('trackerEnd').value+'.csv');

  // Research views share the selected source/series and never combine different observation scopes.
  const researchNav=document.createElement('div');
  researchNav.style.cssText='display:grid;gap:12px;margin:12px 0';
  const { views: researchViews, subtitles: researchSubtitles, categories: researchCategories } = namespace.registry;
  const isRawResearch=key=>!!capabilities(key)?.usesRawObservations||observedGroups(key);
  const usesTopK=key=>!(activeExpanded&&capabilities(key)?.supportsExpanded)&&!!capabilities(key)?.usesTopK;
  const researchButtons={};
  let researchView='model';
  const scopeControl=$('trackerScope');
  tracker.prepend(researchNav);
  const researchPanel=document.createElement('div');
  researchPanel.innerHTML='<h3 id="researchTitle"></h3><p id="researchDesc" class="mini"></p>'+
    '<div id="researchGroupControls"><p class="mini">固定成员可手动编辑；应用自动分组会替换现有分组。筛选不会自动减少已配置的固定成员。</p>'+
    '<div id="researchGroupModeWrap"><label class="lbl" for="researchGroupMode">成员统计口径</label><select id="researchGroupMode" class="field ui-field"><option value="fixed">固定机型组（覆盖率与可选插补）</option><option value="observed">当期原始入榜样本（自动属性分组）</option></select></div>'+
    '<div id="researchGroupFieldWrap"><label class="lbl" for="researchGroupField">自动分组维度</label><select id="researchGroupField" class="field ui-field">'+Product.FIELDS.map(([k,label])=>'<option value="'+k+'"'+(k==='variant'?' selected':'')+'>'+label+'</option>').join('')+'</select></div>'+
    '<div id="researchGenerationChoice"><label class="lbl" for="researchGenerationPair">明确的前代关系</label><select id="researchGenerationPair" class="field ui-field"></select><label class="lbl" for="researchGenerationLevel">比较对象</label><select id="researchGenerationLevel" class="field ui-field"><option value="model">配对机型</option><option value="series">对应系列历史已观测成员</option></select></div>'+
    '<div id="researchGroupButtons" style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0"><button type="button" class="secondary" id="researchGroupPreset">应用自动分组</button><button type="button" class="secondary" id="researchAddGroup">+ 添加分组</button></div>'+
    '<div id="researchGroupEditor"></div><p id="researchGroupInfo" class="mini" aria-live="polite"></p></div>'+
    '<div id="researchTierControls"><p class="mini">按明确代际关系或手动配对，支持自然周及完整销售周同期；缺少双边可比数据时不计算差值、倍数或贡献率。</p>'+
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0"><button type="button" class="secondary" id="researchPairPreset">按主数据生成代际配对</button><button type="button" class="secondary" id="researchAddPair">+ 添加档位</button></div>'+
    '<div id="researchPairEditor"></div><label class="lbl" for="researchPairFocus">图表展示档位</label><select id="researchPairFocus" class="field ui-field"></select><p id="researchPairInfo" class="mini"></p></div>'+
    '<div id="researchTopControls"><label class="lbl" for="researchTopMode">榜单样本口径</label><select id="researchTopMode" class="field ui-field"><option value="all">原始榜单全量</option><option value="10">固定 TOP10</option><option value="20">固定 TOP20</option><option value="30">固定 TOP30</option><option value="custom">自定义 TOP K</option></select>'+
    '<div id="researchTopCustom"><label class="lbl" for="researchTopK">K（正整数）</label><input id="researchTopK" class="field ui-field" type="number" min="1" max="10000" step="1" value="40"></div>'+
    '<p class="mini">固定 TOP K 只取原始排名 1–K；任何一个名次缺失，该周不可比较，不插补、不按零处理。不影响其他销量追踪专题及原始数据。</p><p id="researchTopInfo" class="mini"></p></div>'+
    '<div id="researchBrandControls"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px">'+
    '<div><label class="lbl" for="brandView">图表方式</label><select id="brandView" class="field ui-field"><option value="stack">多周堆叠柱状图</option><option value="ribbon">双周堆叠流向图</option><option value="concentration">集中度趋势</option><option value="line">品牌占比 / 销量折线图</option></select></div>'+
    '<div id="brandMetricControl"><label class="lbl" for="brandMetric">统计维度</label><select id="brandMetric" class="field ui-field"><option value="share">品牌榜单销量占比</option><option value="count">品牌上榜数量占比</option><option value="volume">品牌绝对销量（万台）</option></select></div>'+
    '<div id="brandBaseControl"><label class="lbl" for="brandBase">基准周</label><select id="brandBase" class="field ui-field"></select></div>'+
    '<div id="brandCompareControl"><label class="lbl" for="brandCompare">对比周</label><select id="brandCompare" class="field ui-field"></select></div>'+
    '<div id="brandConControl"><label class="lbl" for="brandCon">集中度指标（按销量）</label><select id="brandCon" class="field ui-field"><option value="cr">CR1 / CR3 / CR5（%）</option><option value="hhi">HHI（0–10000）</option></select></div></div>'+
    '<p class="mini">母品牌归并，沿用统一品牌配色。份额图按当周样本归一至100%；绝对销量图按共同纵轴绘制；不使用插补。色带仅连接同一品牌，不表示用户流向。</p></div>'+
    '<div id="researchDualControls"><p class="mini">双周对比展示榜内与榜外对全市场份额变化的贡献；多周堆叠仍展示TOP30及全市场。六大集团不重新归一化。</p>'+
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px"><div><label class="lbl" for="dualView">图表方式</label><select id="dualView" class="field ui-field"><option value="pair">双周品牌市场份额变化贡献</option><option value="multi">多周堆叠流向图</option></select></div><div id="dualBaseWrap"><label class="lbl" for="dualBase">基准周</label><select id="dualBase" class="field ui-field"></select></div><div id="dualCompareWrap"><label class="lbl" for="dualCompare">对比周</label><select id="dualCompare" class="field ui-field"></select></div></div>'+
    '<p class="mini" id="dualRangeHint">多周模式采用页面上方的统计起始周、结束周，不插补；仅连接相邻两期都有效的同一品牌。缺失周保留空位。</p>'+
    '<button type="button" class="secondary" id="dualReload" style="margin-top:8px">重新读取全市场 CSV</button><p id="dualDataInfo" class="mini" aria-live="polite"></p><div id="dualPairModelHome"></div></div>'+
    '<div id="researchCoverageControls"><p class="mini">以完整TOP30及同周苹果市场份额估算市场规模；苹果入榜率由模型推导。榜外SKU数量与市场趋势是两个独立可开关的约束，不自动修正原始数据。</p>'+
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px"><div><label class="lbl" for="coverageView">图表视图</label><select id="coverageView" class="field ui-field"><option value="sales">市场规模与销量分层（上下双图）</option><option value="coverage">TOP30市场覆盖率区间</option><option value="mom">市场环比规模指数对比</option><option value="gap">环比偏差绝对值</option></select></div>'+
    '</div><div id="coverageModelHome"><div id="coverageModelControls" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px"><div><label class="lbl"><input id="coverageSkuEnabled" type="checkbox" checked> 启用苹果榜外SKU数量约束</label><label class="lbl" for="coverageMissingSku">苹果榜外机型数量上限（款）</label><input id="coverageMissingSku" type="number" min="0" max="20" step="1" value="2" class="field ui-field"></div>'+
    '<div><label class="lbl"><input id="coverageTrendEnabled" type="checkbox" checked> 启用全市场量化环比趋势检查</label><label class="lbl" for="coverageTrendTolerance">趋势偏差容差（百分点）</label><input id="coverageTrendTolerance" type="number" min="0" max="100" step="0.5" value="5" class="field ui-field"></div></div></div>'+
    '<p class="mini">每周使用对应原始CSV第30名销量作为单款榜外机型的销量上限；这里只配置机型数量上限（默认2款）。有SKU约束时紫线为区间算术中点，无SKU约束时紫线仅表示市场规模下界。连续3个相邻可比周出现区间趋势冲突才标记连续异常。 注意：榜外苹果销量占TOP30全榜的比例，不等于全市场销量估算的误差率；应以苹果榜内销量和苹果份额计算规模区间。</p>'+
    '<button type="button" class="secondary" id="coverageReload" style="margin-top:8px">重新读取全市场 CSV</button><p id="coverageDataInfo" class="mini" aria-live="polite"></p><p id="coverageCheckSummary" class="mini" aria-live="polite"></p></div>'+
    '<div id="researchLifecycleControls"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px">'+
    '<div><label class="lbl" for="lifecycleHorizon">观察期模式</label><select id="lifecycleHorizon" class="field ui-field"><option value="8">W8 正式分析（需 W1–W8 全量有效）</option><option value="4">W4 初评观察（需 W1–W4 全量有效）</option></select></div>'+
    '<div><label class="lbl" for="lifecycleView">展示视图</label><select id="lifecycleView" class="field ui-field"><option value="quadrant">W4 × W8 分级象限图</option><option value="curve">W1–W8 完整销售周曲线</option><option value="table">生命周期指标表</option></select></div>'+
    '<div id="lifecycleCurveWrap"><label class="lbl" for="lifecycleCurveMetric">曲线纵轴</label><select id="lifecycleCurveMetric" class="field ui-field"><option value="index">标准化指数（W1 = 100%）</option><option value="sales_linear">周销量（万台 · 线性）</option><option value="sales_log">周销量（万台 · 对数）</option></select></div>'+
    '<div id="lifecycleP0Wrap" style="display:flex;align-items:end"><label class="lbl"><input type="checkbox" id="lifecycleShowP0"> 曲线叠加 P0 参考点</label></div></div>'+
    '<div id="lifecycleRatioWrap" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-top:8px;padding:8px 10px;border:1px dashed var(--border,#cbd5e1);border-radius:8px">'+
    '<div style="display:flex;align-items:center"><label class="lbl" style="margin:0"><input type="checkbox" id="lifecycleRatioEnabled"> 允许系列内约束比例估算（试行，仅扩展样本）</label></div>'+
    '<div id="lifecycleRatioMinWrap"><label class="lbl" for="lifecycleRatioMinWeek">最早允许估算周</label><select id="lifecycleRatioMinWeek" class="field ui-field"><option value="3">W3 起（禁估 P0/W1/W2，推荐）</option><option value="4">W4 起（严禁至 W3）</option></select></div>'+
    '<div id="lifecycleRatioMaxWrap"><label class="lbl" for="lifecycleRatioMaxWidth">最大允许区间宽（pp）</label><input id="lifecycleRatioMaxWidth" type="number" class="field ui-field" min="5" max="100" step="5" value="25"></div></div>'+
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:10px 0 6px"><span class="mini" id="lifecyclePickerInfo">合法可选机型</span><span style="display:flex;gap:8px"><button type="button" class="secondary" id="lifecycleSelectAll">全选合法机型</button><button type="button" class="secondary" id="lifecycleClearAll">清空</button></span></div>'+
    '<div id="lifecycleModelList" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px;margin-bottom:8px"></div>'+
    '<details style="margin:6px 0"><summary class="mini" style="cursor:pointer">查看未准入机型诊断（不可选）<span id="lifecycleExcludedCount"></span></summary><div id="lifecycleExcludedList" class="mini" style="display:grid;gap:4px;margin-top:6px"></div></details>'+
    '<details style="margin:6px 0"><summary class="mini" style="cursor:pointer">试行双门槛校准（S / A / B / C 可调）</summary><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-top:8px">'+
    '<div><span class="mini">S 级（W4≥ / W8≥ %）</span><div style="display:flex;gap:6px"><input id="lifecycleSW4" type="number" class="field ui-field" min="1" max="200" step="5" value="60"><input id="lifecycleSW8" type="number" class="field ui-field" min="1" max="200" step="5" value="40"></div></div>'+
    '<div><span class="mini">A 级（W4≥ / W8≥ %）</span><div style="display:flex;gap:6px"><input id="lifecycleAW4" type="number" class="field ui-field" min="1" max="200" step="5" value="45"><input id="lifecycleAW8" type="number" class="field ui-field" min="1" max="200" step="5" value="30"></div></div>'+
    '<div><span class="mini">B 级（W4≥ / W8≥ %）</span><div style="display:flex;gap:6px"><input id="lifecycleBW4" type="number" class="field ui-field" min="1" max="200" step="5" value="30"><input id="lifecycleBW8" type="number" class="field ui-field" min="1" max="200" step="5" value="20"></div></div>'+
    '<div><span class="mini">C 级（W4≥ / W8≥ %）</span><div style="display:flex;gap:6px"><input id="lifecycleCW4" type="number" class="field ui-field" min="1" max="200" step="5" value="15"><input id="lifecycleCW8" type="number" class="field ui-field" min="1" max="200" step="5" value="10"></div></div>'+
    '</div><button type="button" class="secondary" id="lifecycleResetThresholds" style="margin-top:8px">恢复默认试行门槛</button></details></div>'+
    '<div id="researchTailControls"><label class="lbl" for="researchTailAge">最低上市周龄</label><select id="researchTailAge" class="field ui-field"><option value="13">W13</option><option value="27">W27</option><option value="53">W53</option></select><label class="lbl" for="researchTailCount">最低累计上榜周数</label><input type="number" id="researchTailCount" class="field ui-field" min="1" step="1" value="4"><label class="lbl" for="researchTailWindow">近期观察窗口</label><select id="researchTailWindow" class="field ui-field"><option value="4">最近4周</option><option value="8">最近8周</option><option value="12">最近12周</option></select><label class="lbl" for="researchTailRecent">近期最少上榜次数</label><input type="number" id="researchTailRecent" class="field ui-field" min="1" max="4" step="1" value="1"><label class="lbl" for="researchTailStatus">末周在榜状态</label><select id="researchTailStatus" class="field ui-field"><option value="all">不限（含未知）</option><option value="in">仅末周仍在榜</option><option value="out">仅末周未上榜</option></select><label class="lbl" for="researchTailView">展示方式</label><select id="researchTailView" class="field ui-field"><option value="table">韧性指标表</option><option value="scatter">末周上市年龄 × 近期入榜周均销量（最多12款）</option></select><label class="lbl" style="margin-top:8px"><input type="checkbox" id="researchTailWhisker" checked> 散点显示窗口均销区间须线</label></div>'+
    '<div id="researchFlowControls"><label class="lbl" for="researchNewWeeks">新品门槛（完整销售周，含 P0）</label><input id="researchNewWeeks" type="number" class="field ui-field" min="0" max="52" step="1" value="4"></div>'+
    '<div id="researchPriceControls"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px">'+
    '<div><label class="lbl" for="priceCuts">价格分界线（元，升序逗号分隔）</label><input id="priceCuts" class="field ui-field" value="'+Product.DEFAULT_CUTS.join(',')+'"></div>'+
    '<div><label class="lbl" for="priceView">研究视图</label><select id="priceView" class="field ui-field"><option value="stack">价格带历史堆叠</option><option value="line">价格带趋势折线</option><option value="matrix">末周价格带 × 品牌</option></select></div>'+
    '<div><label class="lbl" for="priceMetric">统计指标</label><select id="priceMetric" class="field ui-field"><option value="share">销量占比</option><option value="marketShare">占估算全市场份额（%）</option><option value="volume">销量（万台）</option><option value="count">入榜数量</option></select></div>'+
    '<div id="priceBrandWrap"><label class="lbl" for="priceBrandLevel">品牌层级</label><select id="priceBrandLevel" class="field ui-field"><option value="brand_group">母品牌</option><option value="brand">子品牌/品牌</option></select></div></div><button id="priceResetCuts" type="button" class="secondary" style="margin-top:8px">恢复默认价格带</button><p class="mini">专题自定义价格带独立于通用筛选器的默认价格带。末周指所选统计结束周。</p></div>'+
    '<div id="researchPositionControls" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px">'+
    '<div><label class="lbl" for="positionView">研究视图</label><select id="positionView" class="field ui-field"><option value="weighted">加权首发价趋势</option><option value="high">高价位销量贡献趋势</option><option value="scatter">末周销量 × 加权首发价</option></select></div>'+
    '<div id="positionAxisWrap"><label class="lbl" for="positionAxis">纵轴</label><select id="positionAxis" class="field ui-field"><option value="linear">线性</option><option value="log">对数</option></select></div>'+
    '<div><label class="lbl" for="positionBrandLevel">品牌层级</label><select id="positionBrandLevel" class="field ui-field"><option value="brand_group">母品牌</option><option value="brand">子品牌/品牌</option></select></div>'+
    '<div><label class="lbl" for="positionHigh">高价位门槛（元）</label><input id="positionHigh" class="field ui-field" type="number" min="1" max="1000000" step="1" value="6000"></div></div>'+
    '<div id="researchChipControls" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px">'+
    '<div><label class="lbl" for="chipDimension">芯片粒度</label><select id="chipDimension" class="field ui-field"><option value="chip_vendor">供应商</option><option value="chip_model">具体平台</option></select></div>'+
    '<div><label class="lbl" for="chipView">研究视图</label><select id="chipView" class="field ui-field"><option value="stack">历史结构堆叠</option><option value="line">销量趋势折线</option><option value="rank">末周平台排名</option><option value="brand">末周芯片 × 品牌</option></select></div>'+
    '<div><label class="lbl" for="chipMetric">统计指标</label><select id="chipMetric" class="field ui-field"><option value="share">销量占比</option><option value="volume">销量（万台）</option><option value="count">入榜数量</option></select></div>'+
    '<div><label class="lbl" for="chipLimit">图表最多保留主要类别</label><input id="chipLimit" class="field ui-field" type="number" min="1" max="12" step="1" value="8"></div></div>'+
    '<div id="researchAgeControls" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px">'+
    '<div><label class="lbl" for="ageView">研究视图</label><select id="ageView" class="field ui-field"><option value="stack">代际年龄结构趋势</option><option value="line">代际年龄折线趋势</option><option value="brand">末周品牌 × 代际年龄</option><option value="new">品牌新代际销量贡献趋势</option></select></div>'+
    '<div id="ageMetricWrap"><label class="lbl" for="ageMetric">指标</label><select id="ageMetric" class="field ui-field"><option value="share">样本销量占比</option><option value="volume">销量（万台）</option><option value="count">入榜统计项数</option></select></div>'+
    '<div id="ageBrandWrap"><label class="lbl" for="ageBrandLevel">品牌层级</label><select id="ageBrandLevel" class="field ui-field"><option value="brand_group">母品牌</option><option value="brand">品牌</option></select></div></div>'+
    '<div id="researchCrossControls" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px">'+
    '<div><label class="lbl" for="crossRow">行属性</label><select id="crossRow" class="field ui-field">'+Product.AGE_FIELDS.map(([k,label])=>'<option value="'+k+'"'+(k==='brand_group'?' selected':'')+'>'+label+'</option>').join('')+'</select></div>'+
    '<div><label class="lbl" for="crossColumn">列属性</label><select id="crossColumn" class="field ui-field">'+Product.AGE_FIELDS.map(([k,label])=>'<option value="'+k+'"'+(k==='price_band'?' selected':'')+'>'+label+'</option>').join('')+'</select></div>'+
    '<div><label class="lbl" for="crossRange">统计范围</label><select id="crossRange" class="field ui-field"><option value="last">所选末周</option><option value="range">所选区间有效周汇总</option></select></div>'+
    '<div><label class="lbl" for="crossMetric">矩阵指标</label><select id="crossMetric" class="field ui-field"><option value="volume">累计样本销量（万台）</option><option value="count">入榜统计项/机型周次</option><option value="share">全样本销量占比</option><option value="row_share">行内销量占比</option><option value="col_share">列内销量占比</option></select></div>'+
    '<div><label class="lbl" for="crossLimit">每轴主要已知类别（1–8）</label><input id="crossLimit" class="field ui-field" type="number" min="1" max="8" step="1" value="6"></div><div style="align-self:end"><button id="crossSwap" type="button" class="secondary">交换行列</button></div></div>'+
    '<div id="crossPriceWrap" style="margin-top:10px"><label class="lbl" for="crossPriceCuts">价格分界线（元，升序逗号分隔）</label><div style="display:flex;gap:8px;flex-wrap:wrap"><input id="crossPriceCuts" class="field ui-field" style="flex:1;min-width:200px" value="'+Product.DEFAULT_CUTS.join(',')+'"><button id="crossResetCuts" type="button" class="secondary">恢复默认价格带</button></div><p class="mini">行或列选择「首发价格带」时生效；沿用价格带竞争分析的分界线规则。扩展合计项全部成员同属一价格带时归入该带；跨价格带或价格缺失归未知，不拆分销量。</p></div>'+
    '<div id="researchNotice" class="msg" aria-live="polite"></div><div id="researchChart" style="overflow:auto"></div><div id="researchLegend" style="display:flex;flex-wrap:wrap;gap:8px 16px"></div>'+
    '<div class="tablewrap"><table class="ranktable"><thead id="researchHead"></thead><tbody id="researchRows"></tbody></table></div>'+
    '<button type="button" class="secondary" id="researchExport" style="margin-top:10px" disabled>导出当前专题 CSV</button>';
  tracker.append(researchPanel);
  // Scope is always visible. The original chart/filter controls are retained for the model view.
  const commonGrid=scopeControl.parentElement.parentElement;
  const modelNodes=Array.from(tracker.children).filter(n=>n!==researchNav&&n!==researchPanel&&n!==parameterPanel&&n!==productPanel&&n!==$('modelMasterStatus')&&n!==$('modelMasterRetry')&&n!==commonGrid&&n!==$('trackerExport'));
  const metricNode=$('trackerMode').parentElement,axisNode=$('trackerAxis').parentElement;
  // === 5. Topic Views, Groups & Pair Editors ===
  function visible(node,show){if(!node)return;node.hidden=!show;node.style.display=show?(node.dataset.researchDisplay||''):'none';}
  for(const n of [...modelNodes,productPanel,metricNode,axisNode,researchPanel,$('researchGroupControls'),$('researchTierControls'),$('researchTopControls'),$('researchBrandControls'),$('researchCoverageControls'),$('researchDualControls'),$('researchLifecycleControls'),$('researchTailControls'),$('researchPriceControls'),$('researchPositionControls'),$('researchChipControls'),$('researchAgeControls'),$('researchCrossControls')])if(n)n.dataset.researchDisplay=n.style.display||'';
  function setResearchView(key,{userIntent=true}={}){
    const calendarChanged=isCrossMarket(researchView)!==isCrossMarket(key);
    if (researchView!==key) {
      if(userIntent)researchContext.advanceIntent();
      result=namespace.researchUI.createResult(key);
    }
    researchView=key;
    updateParamControls();
    for(const [id,b] of Object.entries(researchButtons))b.setAttribute('aria-pressed',String(id===key));
    for(const n of modelNodes)visible(n,key==='model');
    visible(productPanel,capabilities(key)?.usesAttributeFilters);updateProductInfo(currentScope());
    visible(metricNode,key==='model'||key==='tier');visible(axisNode,key==='model'||key==='tier');
    visible(researchPanel,key!=='model');visible($('trackerExport'),key==='model');
    for(const [id,owners] of Object.entries(namespace.registry.panels))visible($(id),owners.includes(key));
    visible($('researchTopControls'),usesTopK(key));
    syncMarketModelControls();
    $('researchTopCustom').hidden=$('researchTopMode').value!=='custom';
    if(archiveBridge.loaded&&!archiveBridge.masterLoading&&(calendarChanged||activeExpanded!==!!(wantsExpanded()&&trackedSales&&archiveBridge.masterCatalog))){refreshTracker();return;}
    if(key==='model'){trackerOptions();renderTopic(key);}else {syncResearchEditors();renderResearch();}
  }
  function topicSection(host,label,gridClass){
    const section=document.createElement('section'),heading=document.createElement('h4'),grid=document.createElement('div');
    heading.className='topic-category-title';heading.textContent=label;grid.className=gridClass;
    if(gridClass==='research-topic-grid')grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px';
    section.append(heading,grid);host.append(section);return grid;
  }
  for(const category of researchCategories){
    const grid=topicSection(researchNav,category.label,'research-topic-grid');
    for(const id of category.keys){
      const b=document.createElement('button');b.type='button';b.textContent=researchViews[id];b.className='research-topic-button';b.setAttribute('aria-pressed','false');b.onclick=()=>setResearchView(id);researchButtons[id]=b;grid.append(b);
    }
  }
  let result = namespace.researchUI.createResult(null);
  function researchTable(headers,rows){
    if(activeExpanded)headers=headers.map(h=>h.replace(/入榜统计项/g,'扩展统计项').replace(/筛选后入榜/g,'筛选后').replace(/上榜数量/g,'统计项数量'));
    result.table={headers:[...headers],rows:rows.map(r=>[...r])};
    result.csv=namespace.researchUI.statisticsRows(headers,rows,{
      key:researchView,p:readTrackerParams(),scope:currentScope(),masterRevision:archiveBridge.masterCatalog?.revision,
      fusionVersion:root.SalesFusion.VERSION,seriesVersion:Series.VERSION,lifecycleMethodologyVersion:Product.LIFECYCLE_METHODOLOGY_VERSION,
      $,isRawResearch,usesTopK,topKValue,activeGroups,capabilities,filters,observedGroups,
      lifeMode,tailSettings,lifecycleSettings,attributeSettings,sourceTotals
    });
    $('researchHead').innerHTML='<tr>'+headers.map(h=>'<th>'+e(h)+'</th>').join('')+'</tr>';
    $('researchRows').innerHTML=rows.length?rows.map(r=>'<tr>'+r.map(v=>'<td>'+e(v)+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="'+headers.length+'">暂无符合条件的数据</td></tr>';
    $('researchExport').disabled=!rows.length;
  }
  const numberText=(v,d=2)=>v==null?'':Number(v).toFixed(d);
  // Chart points are explicit nullable observations; no missing value is replaced with zero.
  function researchPlot(weeks,lines,unit,limit){
    result.chart={periods:weeks.map(w=>w.period),lines:lines.map((l,i)=>({name:l.name,color:l.color||trackerPalette[i%trackerPalette.length],values:[...l.values],imputed:l.imputed?[...l.imputed]:[]})),unit,limit};
    ResearchCharts.svgLine($('researchChart'),$('researchLegend'),result.chart,researchViews[researchView]);
  }
  // Session-local, per-source/series editors. No model registry or extra CSV input.
  // Restore only supported grouping topics; discard obsolete or malformed keys.
  const groupStates=new Map(safeEntries(storedResearch.groups).filter(([key,v])=>{
    let identity;try{identity=JSON.parse(key);}catch(_){return false;}
    return Array.isArray(identity)&&identity.length===2&&typeof identity[0]==='string'&&['generation','structure'].includes(identity[1])&&Array.isArray(v)&&v.every(g=>g&&typeof g.name==='string'&&Array.isArray(g.keys)&&g.keys.every(k=>typeof k==='string'));
  }));
  const pairStates=new Map(safeEntries(storedResearch.pairs).filter(([,v])=>Array.isArray(v)&&v.every(p=>p&&typeof p.name==='string'&&typeof p.old==='string'&&typeof p.next==='string')));
  const pairFocusStates=new Map(safeEntries(storedResearch.pairFocus).filter(([,v])=>Number.isInteger(v)&&v>=0));
  function knownModels(scope){
    if(scope.expanded)return new Map((scope.allModels||scope.models).map(m=>[m.key,m.name]));
    const known=new Map();for(const w of scope.fullWeeks)for(const [k,r] of w.map)known.set(k,canonicalName(r[col.model]));return known;
  }
  function entriesFor(scope,raw=false){
    if(scope.expanded)return scope.models.map(m=>({key:m.key,model:m.master||null}));
    return raw?[...knownModels(scope).keys()].map(key=>({key,model:archiveBridge.masterCatalog?.get(key)||null})):scope.models.map(m=>({key:m.key,model:m.master||null}));
  }
  const predecessorPreset = (scope, includeFiltered=false) => namespace.generationPairing.predecessorPreset(scope, { knownModels, catalog: archiveBridge.masterCatalog, researchView, matchesAttributes }, includeFiltered);
  function fillGenerationChoices(scope){
    const select=$('researchGenerationPair'),prior=select.value,key=groupStateKey(scope);
    const savedGroups=JSON.stringify(groupStates.get(key));
    const c=Object.fromEntries(trackerData.header.map((h,i)=>[h,i]));
    const rowsByModel=fixedRowsByModel(scope,c);
    let savedPair='',savedPairAvailable=false;
    select.replaceChildren();
    for(const pair of predecessorPreset(scope,true)){
      const groups=generationGroups(scope,pair);
      const isSaved=JSON.stringify(groups)===savedGroups;
      if(isSaved&&!savedPair)savedPair=pair.next;
      if(!matchesAttributes(pair.next)||!comparableGeneration(scope,c,groups,rowsByModel))continue;
      const o=document.createElement('option');
      o.value=pair.next;
      o.textContent=(archiveBridge.masterCatalog?.get(pair.old)?.model_name||pair.old)+' → '+(archiveBridge.masterCatalog?.get(pair.next)?.model_name||pair.next);
      select.append(o);
      if(isSaved){savedPair=pair.next;savedPairAvailable=true;}
    }
    if(savedPairAvailable)select.value=savedPair;
    else if([...select.options].some(o=>o.value===prior))select.value=prior;
    select.disabled=!select.options.length;
    if(savedPair&&!savedPairAvailable){
      if(select.value)groupStates.set(key,generationPreset(scope));
      else groupStates.delete(key);
    }
  }
  function generationPreset(scope){
    const selected=$('researchGenerationPair').value;
    const pair=predecessorPreset(scope).find(p=>p.next===selected);
    return pair?generationGroups(scope,pair):[];
  }
  const generationGroups = (scope, pair) => namespace.generationPairing.generationGroups(scope, pair, { catalog: archiveBridge.masterCatalog, level: $('researchGenerationLevel').value, knownModels });
  function groupPreset(scope){return researchView==='generation'?generationPreset(scope):Product.groups(entriesFor(scope,observedGroups(researchView)),$('researchGroupField').value,filters());}
  function groupStateKey(scope,view=researchView){return JSON.stringify([scopeKey(scope.id),view]);}
  function activeGroups(scope){
    const key=groupStateKey(scope);
    if(observedGroups(researchView))return groupPreset(scope);
    if(!groupStates.has(key)){
      if(researchView==='generation'&&!$('researchGenerationPair').value)return [];
      groupStates.set(key,groupPreset(scope));
    }
    return groupStates.get(key);
  }
  const tierPairPreset = scope => namespace.generationPairing.tierPairPreset(scope, predecessorPreset(scope));
  function activePairs(scope){
    if(!pairStates.has(scopeKey(scope.id)))pairStates.set(scopeKey(scope.id),tierPairPreset(scope));
    return pairStates.get(scopeKey(scope.id));
  }
  function labeledControl(label,control){const wrap=document.createElement('label');wrap.className='lbl';wrap.textContent=label;wrap.append(control);return wrap;}
  function smallButton(label,action){const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=label;b.onclick=()=>{researchContext.advanceIntent();action();};return b;}
  function inputField(value,placeholder){const input=document.createElement('input');input.className='field ui-field';input.value=value;input.placeholder=placeholder;return input;}
  function editorCard(){const d=document.createElement('div');d.style.cssText='border:1px solid var(--ui-border,#dbe2ea);border-radius:10px;padding:12px;margin:8px 0';return d;}
  function renderGroupEditor(scope){
    const host=$('researchGroupEditor'),groups=activeGroups(scope),known=knownModels(scope),eligible=new Set(scope.models.map(m=>m.key));
    host.replaceChildren();
    if(observedGroups(researchView))return;
    groups.forEach((g,index)=>{
      const box=editorCard(),head=document.createElement('div'),name=inputField(g.name,'分组名称');
      head.style.cssText='display:flex;gap:8px;align-items:center';name.setAttribute('aria-label','分组名称 '+(index+1));name.dataset.researchGroupInput='';
      name.onchange=()=>{g.name=name.value.trim();renderResearch();};
      head.append(name,smallButton('删除',()=>{groups.splice(index,1);renderGroupEditor(scope);renderResearch();}));box.append(head);
      const chosen=document.createElement('div');chosen.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin:8px 0';
      for(const key of g.keys){
        const label=(known.get(key)||archiveBridge.masterCatalog?.get(key)?.model_name||key)+(eligible.has(key)?'':'（当前不可用）');
        chosen.append(smallButton(label+' ×',()=>{g.keys=g.keys.filter(k=>k!==key);renderGroupEditor(scope);renderResearch();}));
      }
      if(!g.keys.length)chosen.textContent='尚未选择机型';box.append(chosen);
      const filter=inputField('','搜索标准名称 / 别名 / ID'),pool=document.createElement('div');
      filter.setAttribute('aria-label','搜索分组机型');pool.style.cssText='max-height:160px;overflow:auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:5px;padding:8px 0';
      const drawPool=()=>{
        pool.replaceChildren();const q=normalize(filter.value);
        const entries=[...known].filter(([k,name])=>matchesAttributes(k)&&matchesModel(k,name,q)).sort((a,b)=>a[1].localeCompare(b[1],'zh-CN'));
        for(const [k,display] of entries){
          const label=document.createElement('label'),cb=document.createElement('input');
          cb.type='checkbox';cb.checked=g.keys.includes(k);cb.dataset.researchGroupInput='';
          const other=groups.find(h=>h!==g&&h.keys.includes(k));
          cb.disabled=!cb.checked&&(!!other||!eligible.has(k));
          cb.onchange=()=>{if(cb.checked&&!groups.some(h=>h!==g&&h.keys.includes(k)))g.keys.push(k);else g.keys=g.keys.filter(v=>v!==k);renderGroupEditor(scope);renderResearch();};
          label.append(cb,document.createTextNode(' '+display+(other?'（已分配：'+other.name+'）':eligible.has(k)?'':'（覆盖率/区间不可用）')));pool.append(label);
        }
      };
      filter.oninput=drawPool;drawPool();box.append(filter,pool);host.append(box);
    });
  }
  function pairSelect(known,eligible,value,aria){
    const s=document.createElement('select');s.className='field ui-field';s.setAttribute('aria-label',aria);
    const empty=document.createElement('option');empty.value='';empty.textContent='选择机型';s.append(empty);
    const entries=[...known].filter(([k])=>k===value||matchesAttributes(k)).sort((a,b)=>a[1].localeCompare(b[1],'zh-CN'));
    if(value&&!entries.some(([k])=>k===value))entries.unshift([value,archiveBridge.masterCatalog?.get(value)?.model_name||value]);
    for(const [k,n] of entries){const o=document.createElement('option');o.value=k;o.textContent=n+(eligible.has(k)?'':'（当前无可用序列）');o.disabled=!eligible.has(k)&&k!==value;s.append(o);}
    s.value=value||'';return s;
  }
  function renderPairEditor(scope){
    const host=$('researchPairEditor'),pairs=activePairs(scope),known=knownModels(scope),eligible=new Set(scope.models.map(m=>m.key)),focus=$('researchPairFocus');
    host.replaceChildren();focus.replaceChildren();
    pairs.forEach((p,i)=>{
      const box=editorCard(),grid=document.createElement('div'),name=inputField(p.name,'档位名称'),old=pairSelect(known,eligible,p.old,'旧代机型'),next=pairSelect(known,eligible,p.next,'新代机型');
      grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px';
      const change=()=>{p.name=name.value.trim();p.old=old.value;p.next=next.value;renderPairEditor(scope);renderResearch();};
      name.onchange=change;old.onchange=change;next.onchange=change;
      grid.append(labeledControl('产品档位',name),labeledControl('旧代',old),labeledControl('新代',next));
      box.append(grid,smallButton('删除档位',()=>{pairs.splice(i,1);pairFocusStates.delete(scopeKey(scope.id));renderPairEditor(scope);renderResearch();}));host.append(box);
      const o=document.createElement('option');o.value=String(i);o.textContent=p.name||'档位 '+(i+1);focus.append(o);
    });
    const current=pairFocusStates.get(scopeKey(scope.id));
    const preferred=pairs.findIndex(p=>p.old&&p.next&&p.old!==p.next&&eligible.has(p.old)&&eligible.has(p.next));
    focus.value=String(Number.isInteger(current)&&current>=0&&current<pairs.length?current:Math.max(0,preferred));
    focus.disabled=!pairs.length;
  }
  function fixedRowsByModel(scope,c){
    const rowsByModel=new Map();
    if(!scope.expanded)for(const row of scope.rows){
      const key=row[c.sequence_id];
      if(!rowsByModel.has(key))rowsByModel.set(key,[]);
      rowsByModel.get(key).push(row);
    }
    return rowsByModel;
  }
  const { fixedGroupIds } = namespace.generationPairing;
  const { fixedGroupValues } = namespace.generationPairing;
  const { comparableGeneration } = namespace.generationPairing;
  function researchGroups(scope,c){
    const models=new Map(scope.models.map(m=>[m.key,m])),known=knownModels(scope),used=new Set(),groups=[],issues=[],names=new Set();
    const observed=observedGroups(researchView);
    const rowsByModel=observed?null:fixedRowsByModel(scope,c);
    for(const g of activeGroups(scope)){
      const name=g.name.trim(),keys=[...new Set(g.keys)];
      if(!name||!keys.length){issues.push('存在未命名或空分组，不参与统计');continue;}
      const fixedIds=observed?keys:fixedGroupIds(scope,keys);
      if(names.has(name)||fixedIds.some(k=>used.has(k))){issues.push(name+'：组名或覆盖成员重复，不参与统计');if(scope.expanded){$('researchGroupInfo').textContent=issues.join('；')+'；请调整分组，避免重复计入。';return [];}continue;}
      names.add(name);fixedIds.forEach(k=>used.add(k));
      if(scope.expanded){
        const values=observed
          ?scope.weeks.map(w=>w.salesMap.size?keys.reduce((sum,k)=>sum+(w.salesMap.get(k)?.value_wan||0),0):null)
          :fixedGroupValues(scope,c,fixedIds,rowsByModel);
        groups.push({name,keys,values,imputed:scope.weeks.map(()=>false)});continue;
      }
      if(observedGroups(researchView)){
        groups.push({name,keys,values:scope.weeks.map(w=>!w.hasBoard?null:keys.reduce((sum,k)=>sum+(w.map.has(k)?Number(w.map.get(k)[col.estimated_wan]):0),0)),imputed:scope.weeks.map(()=>false)});
        continue;
      }
      const missing=keys.filter(k=>!models.has(k));
      if(missing.length)issues.push(name+'：'+missing.map(k=>known.get(k)||k).join('、')+' 当前不可用；整组留空，不缩减样本');
      const per=keys.map(k=>rowsByModel.get(k)||[]);
      groups.push({name,keys,values:fixedGroupValues(scope,c,fixedIds,rowsByModel),imputed:scope.weeks.map((w,i)=>per.some(p=>p[i]?.[c.is_imputed]==='1'))});
    }
    $('researchGroupInfo').textContent=groups.map(g=>g.name+'：'+g.keys.map(k=>known.get(k)||k).join('、')).concat(issues).join('；');
    return groups;
  }
  function topKValue(){
    const mode=$('researchTopMode').value;if(mode==='all')return null;
    const n=Number(mode==='custom'?$('researchTopK').value:mode);
    return Number.isSafeInteger(n)&&n>=1&&n<=10000?n:NaN;
  }
  const fixedTopWeeks = (weeks,k) => namespace.researchFilters.fixedTopWeeks(weeks,k,col);
  function renderTierComparison(scope,c) {
    namespace.tierComparison.render(scope,c,{
      $, knownModels, activePairs, lifeMode, lifeMetric, archiveBridge, seriesRows, lifeMaps,
      lifeChart, researchModel, curvePoints, trackerPalette, numberText, researchTable,
      setChart: chart => { result.chart = chart; }
    });
  }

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
      finally{marketPending=null;if(isCrossMarket(researchView)&&archiveBridge.loaded&&!archiveBridge.masterLoading)refreshTracker();else if(researchView==='price'&&$('priceMetric')?.value==='marketShare'&&archiveBridge.loaded&&!archiveBridge.masterLoading)renderResearch();}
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
    setChart: chart => { result.chart = chart; },
    setPublication: publication => { result.publication = publication; }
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
    const pair=researchView==='dual'&&$('dualView').value==='pair',host=$(pair?'dualPairModelHome':'coverageModelHome'),controls=$('coverageModelControls');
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
    setChart: chart => { result.chart = chart; },
    setPublication: publication => { result.publication = publication; }
  });
  for(const id of ['coverageView','coverageSkuEnabled','coverageMissingSku','coverageTrendEnabled','coverageTrendTolerance'])
    $(id).onchange=()=>{syncCoverageControls();renderResearch();};

  $('coverageReload').onclick=()=>ensureMarketData(true);

  const boardBrandOrder=window.BrandUtils.groups.map(g=>g.key);
  const renderBoardBrand = namespace.brandConcentration.mount({
    $, Pref, scopeSettings, aggregateBoardBrands, boardBrandOrder, topKValue, scopeKey,
    visible, numberText, researchPlot, researchTable,
    setChart: chart => { result.chart = chart; },
    setPublication: publication => { result.publication = publication; }
  });
  for(const id of ['brandView','brandMetric','brandBase','brandCompare','brandCon'])$(id).onchange=renderResearch;

  // Shared attribute-study output. The same frozen chart/table is consumed by the studio.
  // === 7. Attributes, Lifecycle & Dispatch ===
  function marketCentersByPeriod(scopeId){
    if(!marketCache)return new Map();
    let cfg;
    try{cfg=coverageCheckOptions({skuOnly:true});}catch{cfg={skuEnabled:true,sku:2,trendEnabled:false,tolerance:5};}
    if(!cfg.skuEnabled)cfg={...cfg,skuEnabled:true,sku:2};
    const raw=Series.buildSalesPanel(archiveBridge.history,{scopeId,coverage:100,dataMode:'raw'},archiveBridge.masterCatalog).scopes[0];
    if(!raw)return new Map();
    return new Map(marketModelRecords({...raw,weeks:raw.fullWeeks,expanded:false},cfg).records.filter(r=>r.interval&&Number.isFinite(r.center)&&r.center>0).map(r=>[r.period,r]));
  }
  function attrPlot(chart,label){result.chart=chart;if(chart.kind)ResearchCharts.renderComposition($('researchChart'),chart,label);else ResearchCharts.svgLine($('researchChart'),$('researchLegend'),chart,label);}
  function setAttributeInfo(metricLabel,periods,note,detail){
    const adjacent=result.chart?.kind==='brandStack'&&result.chart.connectAdjacentBands;
    const ribbonNote=adjacent?'相邻有效周之间使用同类别半透明色带，缺失周断开；色带不是销量迁移。':'';
    result.publication={metricLabel,range:periods.length?periods[0]+'—'+periods.at(-1):'',effectivePeriods:periods,note:[note,ribbonNote].filter(Boolean).join('；'),detail};
  }
  const attributeAggregation = namespace.productAggregation.create({ numberText, isExpanded: () => activeExpanded });
  const attributeServices = Object.freeze({
    $, visible, numberText, researchTable, attrPlot, setAttributeInfo, market: marketData,
    marketCentersByPeriod, ensureMarketData, aggregation: attributeAggregation
  });
  function attributeSettings(key) {
    return namespace.attributeTopics[key].readSettings($);
  }
  function renderAttributeStudy(scope,weeks){
    const key=researchView,notice=$('researchNotice'),cfg=attributeSettings(key);
    const per=Product.observed(weeks,scope.expanded?{get:researchModel}:archiveBridge.masterCatalog,col,filters()),last=per.at(-1),valid=per.filter(attributeAggregation.nonempty);
    const sample=scope.expanded?'扩展销量样本':topKValue()===null?'原始榜单全量':'固定 TOP'+topKValue();
    const general=scope.expanded?'使用统一去重后的扩展销量，再应用属性筛选；合计项仅采用一致的属性，不拆分销量，未知或跨类别属性保留为未知。占比以筛选后全部扩展样本销量为分母；统计项数量不是SKU数。非全市场，不插补。':'先按原始排名确定有效榜单，再限定属性筛选；仅原始观测，不插补。占比以筛选后全部入榜样本销量为分母，未知属性仍计入分母；非全市场。历史堆叠图相邻有效周以半透明色带连接同一类别，缺失周断连；色带不代表用户或销量转移。';
    const suffix=' · '+sample+' · '+valid.length+'/'+weeks.length+' 周有筛选后样本';
    if(!archiveBridge.masterCatalog){notice.textContent='机型主数据未加载，产品属性专题暂不可用；其他销量研究不受影响。';return;}
    const ageOf = key === 'age' || key === 'cross' ? Product.generationAgeClassifier(archiveBridge.masterCatalog) : null;
    namespace.attributeTopics[key].render({
      scope, per, weeks, cfg, general, sample, ageOf, last, valid, suffix, notice, expanded: activeExpanded
    }, attributeServices);
  }
  for(const id of ['priceCuts','priceView','priceMetric','priceBrandLevel','positionView','positionAxis','positionBrandLevel','positionHigh','chipDimension','chipView','chipMetric','chipLimit','ageView','ageMetric','ageBrandLevel','crossRow','crossColumn','crossMetric','crossRange','crossLimit','crossPriceCuts'])$(id).onchange=renderResearch;
  $('crossSwap').onclick=()=>{const a=$('crossRow'),b=$('crossColumn'),v=a.value;a.value=b.value;b.value=v;renderResearch();};
  $('priceResetCuts').onclick=()=>{$('priceCuts').value=Product.DEFAULT_CUTS.join(',');renderResearch();};
  $('crossResetCuts').onclick=()=>{$('crossPriceCuts').value=Product.DEFAULT_CUTS.join(',');renderResearch();};

  const lifecycleTopic = namespace.lifecycle.mount({ $, e, visible, numberText, researchTable, renderResearch });
  const lifecycleSettings = lifecycleTopic.readSettings;
  function renderLifecycleStudy(scope) {
    const settings = lifecycleSettings();
    const evaluation = lifecycleTopic.compute(scope, archiveBridge.masterCatalog, filters(), settings);
    const output = lifecycleTopic.render(scope, evaluation, settings);
    if (output) {
      result.chart = output.chart;
      result.publication = output.publicationInfo;
    }
  }
  const tailSettings = () => namespace.longTail.readSettings($);
  function renderResearch(){try{renderResearchContent();if(researchView!=='model'&&(result.chart||result.table?.rows.length))result.status='ready';if(activeExpanded&&researchView!=='model'){const desc=$('researchDesc');desc.textContent=desc.textContent.replace(/有效榜单/g,'有效样本').replace(/每周入榜计一次/g,'每周按独立统计项计一次');if(capabilities(researchView)?.usesAttributes&&result.publication){result.publication.note=result.publication.note.replace(/仅原始榜单样本/g,'扩展样本');result.publication.metricLabel=result.publication.metricLabel.replace(/入榜统计项/g,'扩展统计项');}}}catch(err){result=namespace.researchUI.createResult(researchView,'error');$('researchExport').disabled=true;reportResearchError(err);throw err;}finally{syncResearchPNGButton();saveResearchPreferences();}}
  function renderGroupedStudy({scope,weeks,c,notice}, topic) {
    $('researchDesc').textContent=scope.expanded?(observedGroups(researchView)?'按属性汇总每周有效扩展样本，缺失整周留空；各统计项按当周实际覆盖范围去重。':'固定成员按覆盖范围完整匹配；可用合计替代同范围单机之和，不拆分交叉范围，缺少任一成员整组留空。组间不得共享覆盖成员。'):observedGroups(researchView)?'按属性汇总各周原始入榜样本，不使用覆盖率或插补；未入榜只表示对当周榜单的贡献为零，不表示真实销量为零；整周缺榜留空。':'仅统计固定机型样本，不代表完整系列；任何组员不满足当前覆盖率、区间或插补要求时，该周合计留空，不自动缩减组员。组间不允许重复机型。';
    const groups=researchGroups(scope,c);
    if(!groups.length){notice.textContent=researchView==='generation'&&$('researchGenerationPair').disabled?'当前条件下没有可分析的前代配对。':'请填写有效分组。';return;}
    if(researchView==='generation'&&groups.length!==2){notice.textContent='代际替代分析需要恰好两个不重叠分组（旧代、新代）。';return;}
    topic.render({ groups, weeks, notice },{
      $, numberText, researchTable, researchPlot,
      setChart: chart => { result.chart = chart; }
    });
  }
  function renderLongTail({weeks,notice}) {
    namespace.longTail.render(weeks,notice,{
      $, col, catalog: archiveBridge.masterCatalog, canonicalName, matchesAttributes, numberText, researchTable,
      setChart: chart => { result.chart = chart; }
    });
  }
  function renderBoardFlow({scope,weeks,notice}) {
    namespace.boardFlow.render(scope,weeks,notice,{
      $, col, catalog: archiveBridge.masterCatalog, canonicalName, fixedTopWeeks, topKValue, trackerPalette, numberText, researchTable,
      setChart: chart => { result.chart = chart; }
    });

  }
  const renderTopic = namespace.registry.bind({
    model: renderTracker,
    tier: ({scope,c}) => renderTierComparison(scope,c),
    lifecycle: ({scope}) => renderLifecycleStudy(scope),
    coverage: ({scope}) => renderCoverageMarket(scope),
    dual: ({scope}) => renderDualMarket(scope),
    generation: input => renderGroupedStudy(input,namespace.generationReplacement),
    structure: input => renderGroupedStudy(input,namespace.productStructure),
    tail: renderLongTail,
    flow: renderBoardFlow,
    brand: ({scope,weeks}) => renderBoardBrand(scope,weeks)
  }, ({scope,weeks}) => renderAttributeStudy(scope,weeks));
  function renderResearchContent(){
    if(researchView==='model')return;
    if(researchView==='position')visible($('positionAxisWrap'),$('positionView').value==='weighted');
    result=namespace.researchUI.createResult(researchView);
    const scope=currentScope(),notice=$('researchNotice');
    $('researchTitle').textContent=researchViews[researchView];$('researchDesc').textContent='';
    $('researchChart').replaceChildren();$('researchLegend').replaceChildren();researchTable([],[]);notice.textContent='';
    if(!scope){notice.textContent='暂无周榜数据';return;}
    if(capabilities(researchView)?.usesAttributeFilters&&Product.priceFilterError(filters())){notice.textContent=Product.priceFilterError(filters());return;}
    const c=Object.fromEntries(trackerData.header.map((h,i)=>[h,i]));
    let weeks=scope.weeks;
    if(capabilities(researchView).rendersBeforeSampleControls){renderTopic(researchView,{scope,weeks,c,notice});return;}
    if(scope.expanded&&!isCrossMarket(researchView)){weeks=weeks.map(w=>({...w,valid:w.salesMap.size>0,originalCount:w.count,comparisonStatus:w.salesMap.size?'有效扩展样本':'无有效扩展销量'}));$('researchTopInfo').textContent='扩展样本 · '+weeks.filter(w=>w.valid).length+' / '+weeks.length+' 周有有效销量';}
    else if(usesTopK(researchView)){
      const k=topKValue();$('researchTopCustom').hidden=$('researchTopMode').value!=='custom';
      if(Number.isNaN(k)){notice.textContent='请输入 1–10000 的整数 K。';$('researchTopInfo').textContent='';return;}
      weeks=fixedTopWeeks(weeks,k);$('researchTopInfo').textContent=(k===null?'原始全量':'固定 TOP'+k)+' · '+weeks.filter(w=>w.valid).length+' / '+weeks.length+' 周可比较';
    }
    renderTopic(researchView,{scope,weeks,c,notice});
  }

  // === 8. Studio Export, Snapshot & Reset ===
  function syncResearchEditors(){
    const scope=currentScope();
    if(!scope){$('researchGenerationPair').replaceChildren();$('researchGenerationPair').disabled=true;$('researchGroupEditor').replaceChildren();$('researchPairEditor').replaceChildren();$('researchPairFocus').replaceChildren();$('researchGroupInfo').textContent='';$('researchPairInfo').textContent='';$('researchTopInfo').textContent='';return;}
    if(['generation','structure'].includes(researchView)){
      const generation=researchView==='generation',raw=observedGroups(researchView);
      visible($('researchGroupModeWrap'),!generation);visible($('researchGroupFieldWrap'),researchView==='structure');
      visible($('researchGenerationChoice'),generation);visible($('researchGroupButtons'),!raw);
      if(generation)fillGenerationChoices(scope);renderGroupEditor(scope);
    }
    if(researchView==='tier')renderPairEditor(scope);
  }
  for(const id of ['researchGenerationPair','researchGenerationLevel'])$(id).onchange=()=>{
    const scope=currentScope();
    if(!scope||researchView!=='generation')return;
    if(id==='researchGenerationLevel')fillGenerationChoices(scope);
    const groups=generationPreset(scope),key=groupStateKey(scope);
    if(groups.length)groupStates.set(key,groups);
    else groupStates.delete(key);
    renderGroupEditor(scope);renderResearch();
  };
  $('researchGroupPreset').onclick=()=>{const s=currentScope();if(s){const key=groupStateKey(s),groups=groupPreset(s);if(researchView==='generation'&&!groups.length)groupStates.delete(key);else groupStates.set(key,groups);renderGroupEditor(s);renderResearch();}};
  $('researchGroupField').onchange=()=>{if(currentScope()){if(observedGroups(researchView))syncResearchEditors();renderResearch();}};
  $('researchGroupMode').onchange=()=>{updateParamControls();syncResearchEditors();updateProductInfo(currentScope());renderResearch();};
  $('researchAddGroup').onclick=()=>{const s=currentScope();if(s){const groups=activeGroups(s);groups.push({name:'',keys:[]});groupStates.set(groupStateKey(s),groups);renderGroupEditor(s);renderResearch();}};
  $('researchPairPreset').onclick=()=>{const s=currentScope();if(s){pairStates.set(scopeKey(s.id),tierPairPreset(s));pairFocusStates.delete(scopeKey(s.id));renderPairEditor(s);renderResearch();}};
  $('researchAddPair').onclick=()=>{const s=currentScope();if(s){activePairs(s).push({name:'',old:'',next:''});renderPairEditor(s);renderResearch();}};
  $('researchPairFocus').onchange=()=>{const s=currentScope();if(s){pairFocusStates.set(scopeKey(s.id),Number($('researchPairFocus').value));renderResearch();}};
  $('researchTopMode').onchange=renderResearch;$('researchTopK').onchange=renderResearch;
  for(const id of ['lifecycleHorizon','lifecycleView','lifecycleCurveMetric','lifecycleShowP0','lifecycleRatioEnabled','lifecycleRatioMinWeek','lifecycleRatioMaxWidth','lifecycleSW4','lifecycleSW8','lifecycleAW4','lifecycleAW8','lifecycleBW4','lifecycleBW8','lifecycleCW4','lifecycleCW8'])$(id).onchange=renderResearch;
  $('lifecycleResetThresholds').onclick=()=>{const defs={lifecycleSW4:60,lifecycleSW8:40,lifecycleAW4:45,lifecycleAW8:30,lifecycleBW4:30,lifecycleBW8:20,lifecycleCW4:15,lifecycleCW8:10};for(const [id,val] of Object.entries(defs))$(id).value=String(val);renderResearch();};
  for(const id of ['researchTailAge','researchTailCount','researchTailWindow','researchTailRecent','researchTailStatus','researchTailWhisker'])$(id).onchange=renderResearch;$('researchTailView').onchange=renderResearch;$('researchNewWeeks').onchange=renderResearch;
  $('researchExport').onclick=()=>{if(result.topicId===researchView&&result.status==='ready'&&result.table?.rows.length)exportCSVBlob(result.csv,'sales-research-'+researchView+'.csv');};

  const researchSend=document.createElement('button');researchSend.type='button';researchSend.className='primary';researchSend.textContent='用当前专题生成图卡';
  const researchPNG=document.createElement('button');researchPNG.id='researchDirectPNG';researchPNG.type='button';researchPNG.className='secondary';researchPNG.textContent='导出当前图表 PNG';researchPNG.disabled=true;
  const researchActions=document.createElement('div');researchActions.style.cssText='display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0';
  researchActions.append(researchPNG,researchSend);
  const researchPNGHint=document.createElement('p');researchPNGHint.className='mini';researchPNGHint.textContent='直接 PNG 使用图文工作台当前主题、水印和导出宽度，按图表内容排版，不应用安全区裁切；发布图卡请使用右侧生成入口。';
  researchNav.after(researchActions,researchPNGHint);
  researchSend.onclick=()=>sendResearchToStudio(researchView);
  let researchPNGBusy=false;
  function researchChartHasData(chart){
    if(!chart)return false;
    if(chart.kind==='scatter'||chart.kind==='lifecycleQuadrant')return !!chart.lines[0]?.values.some((v,i)=>Number.isFinite(v)&&Number.isFinite(chart.lines[1]?.values[i]));
    return chart.lines.some(l=>l.values.some(v=>Number.isFinite(v)&&(!chart.logY||v>0)))||!!chart.rankLines?.some(l=>l.values.some(Number.isFinite));
  }
  function syncResearchPNGButton(){
    const button=$('researchDirectPNG');if(!button)return;
    let available;
    if(researchView==='model'){
      const mode=trackerView.value,sales=researchChartHasData(trackerPublicationChart);
      const ranks=!!trackerPublicationRank?.lines.some(l=>l.points.some(p=>Number.isFinite(p?.value)));
      available=mode==='both'?sales||ranks:mode==='sales'?sales:ranks;
    }else available=researchChartHasData(result.chart)||(['tail','lifecycle'].includes(researchView)&&!result.chart&&!!result.table?.rows.length);
    button.disabled=researchPNGBusy||!available||!archiveBridge.loaded||archiveBridge.masterLoading;
  }
  researchPNG.onclick=async()=>{
    if(researchPNGBusy)return;
    const snapshot=researchSnapshot(researchView,{direct:true});
    if(!snapshot){notify('当前专题没有可导出的有效图表或表格，请检查统计区间及筛选条件。');return;}
    // Capture the exact current result and export options before any asynchronous font loading.
    const palette=socialPalettes[socialState.theme],watermark={...watermarkState},width=PosterExport.widthOf($('posterExportWidth').value);
    const typography=PosterTypography.clean(posterTypographyConfig);
    researchPNGBusy=true;syncResearchPNGButton();researchPNG.textContent='正在导出 PNG…';
    try{
      const result=await exportResearchChartPNG(snapshot,{palette,watermark,width,typography});
      const name=[snapshot.title,snapshot.displayMetric,snapshot.range].join('-').replace(/[\\/:*?"<>|\s]+/g,'_');
      PosterExport.downloadBlob(result.blob,name+'.png');
      notify((result.width<width?'图表 PNG 已生成（超长图按画布安全限制缩放至 '+result.width+'px）':'图表 PNG 已生成')+(result.warnings?.length?'；可读性提示：'+result.warnings.join('；') : ''));
    }catch(err){notify('图表导出失败：'+err.message);}
    finally{researchPNGBusy=false;researchPNG.textContent='导出当前图表 PNG';syncResearchPNGButton();}
  };
  function researchSnapshot(key,{direct=false}={}){
    if(!Object.prototype.hasOwnProperty.call(researchViews,key)||!researchContext.ready)return null;
    if(!direct||key!==researchView)setResearchView(key,{userIntent:false});
    const scope=currentScope();if(!scope||!scope.weeks.length)return null;
    return namespace.snapshot.compose({
      key,direct,scope,p:readTrackerParams(),result,trackerPublicationChart,trackerPublicationRank,trackerView,
      masterCatalog:archiveBridge.masterCatalog,seriesVersion:Series.VERSION,trackerSelected
    },{
      $, researchViews, researchSubtitles, isRawResearch, lifeMode, lifeMetric, researchChartHasData, notify, usesTopK, topKValue, capabilities, tailSettings, activePairs, filters, observedGroups, attributeSettings, modelExportRows, sourceTotals, activeGroups, matchesAttributes, coverageCheckOptions, lifecycleSettings
    });
  }
  let researchSendRequest=null;
  async function sendResearchToStudio(key=researchView){
    if(archiveBridge.masterLoading||!archiveBridge.loaded){notify('历史销量或机型主数据尚在加载，请读取完成后再生成专题。');return false;}
    const request={intent:researchContext.advanceIntent(),tab:archiveBridge.activeModuleTab};
    researchSendRequest=request;
    researchSend.disabled=true;researchSend.setAttribute('aria-busy','true');researchSend.textContent='正在生成图卡…';
    try{
      if(isCrossMarket(key)&&!marketCache){
        await ensureMarketData();
      }
      if(!researchContext.isCurrent(request.intent))return false;
      const s=researchSnapshot(key);
      if(!s){notify('当前专题没有可发布的研究结果；请检查区间、机型及分组。');return false;}
      if(!applyResearchTopicToStudio(s)){notify('当前专题无法导入图文工作台，请重新选择专题。');return false;}
      if(request.tab!=='social'){
        activateModuleTab('social');
        $('socialStudio').scrollIntoView({behavior:'smooth',block:'start'});
      }
      return true;
    }catch(err){
      if(!researchContext.isCurrent(request.intent))return false;
      reportConsumerError('专题图卡生成',err);
      const message='专题图卡生成失败：'+(err?.message||String(err));
      notify(message);
      const status=$('posterLayoutQuality');
      if(status){status.hidden=false;status.className='msg studio-layout-warning bad';status.textContent=message;}
      for(const id of ['downloadCard','copyCardToClipboard','downloadVersions','downloadAllCards']){const button=$(id);if(button)button.disabled=true;}
      return false;
    }finally{
      if(researchSendRequest===request){
        researchSendRequest=null;researchSend.disabled=false;
        researchSend.removeAttribute('aria-busy');researchSend.textContent='用当前专题生成图卡';
      }
    }
  }
  const researchChooser=$('researchTemplateChooser');
  for(const category of researchCategories){
    const grid=topicSection(researchChooser,category.label,'post-templates');
    for(const key of category.keys){
      const b=document.createElement('button');b.type='button';b.className='template-option';b.dataset.template='research:'+key;
      b.innerHTML='<span><b>'+e(researchViews[key])+'</b><small>'+e(researchSubtitles[key])+'</small></span>';grid.append(b);
    }
  }
  const prefReset=document.createElement('button');prefReset.type='button';prefReset.className='secondary';prefReset.textContent='清除本地研究配置';prefReset.onclick=()=>{if(confirm('清除本浏览器的研究参数、机型选择与分组配置？不会改变任何 CSV。')){Pref.remove('research');location.reload();}};parameterPanel.append(prefReset);
  const importCurrent=document.createElement('button');importCurrent.type='button';importCurrent.className='secondary';importCurrent.textContent='导入当前研究专题';importCurrent.style.margin='8px 0';
  importCurrent.onclick=()=>sendResearchToStudio(researchView);researchChooser.after(importCurrent);

  namespace.researchPreferences.restore($,storedResearch,researchControlIds);
  syncCoverageControls();syncPriceFilterInputs();
  setResearchView(Object.prototype.hasOwnProperty.call(researchViews,storedResearch.view)?storedResearch.view:'model');
  function resetIdentities(masterError){
    // Preserve current-version preferences at initial load; discard provisional state only after failure.
    if(masterError){for(const n of Object.values(productControls))n.value='';selectedByScope.clear();groupStates.clear();pairStates.clear();pairFocusStates.clear();trackerSelected.clear();}
  }
  return {refreshTracker,sendResearchToStudio,resetIdentities,advanceIntent:researchContext.advanceIntent};
  }

  namespace.controller = Object.freeze({ initResearch });
})(window);
