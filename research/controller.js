/* Popular Models and Ranking Research: interactive research and publication snapshots. */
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

  const parameterPanel = namespace.createParameterPanel();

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
  const {
    scopeKey, isCrossMarket, marketWeekLabel, makePanel, crossMarketPanel,
    sourceTotals, aggregateExpandedBrands
  } = namespace.createFusionPanels({
    capabilities, archiveBridge, col, Series,
    state: {
      get researchView() { return researchView; },
      get activeExpanded() { return activeExpanded; },
      get trackedSales() { return trackedSales; },
      get marketCache() { return marketData.cache; }
    }
  });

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
    if(isCrossMarket(researchView)&&!marketData.cache&&!marketData.error){
      $('researchNotice').textContent='正在读取全市场品牌份额数据…';
      $('researchChart').replaceChildren();$('researchLegend').replaceChildren();researchTable([],[]);
      result=namespace.researchUI.createResult(researchView);syncResearchPNGButton();
      if(!marketData.pending)ensureMarketData();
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
  const researchPanel = namespace.createResearchPanel(tracker, Product);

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
  const {
    knownModels, topKValue, activeGroups, fixedTopWeeks, researchGroups,
    renderTierComparison, fillGenerationChoices, renderGroupEditor, renderPairEditor, generationPreset,
    groupStateKey, groupPreset, tierPairPreset, activePairs
  } = namespace.createGroupEditors({
    canonicalName, col, archiveBridge, matchesAttributes, groupStates,
    Product, observedGroups, filters, scopeKey, pairStates,
    researchContext, renderResearch, normalize, matchesModel, pairFocusStates,
    lifeMode, lifeMetric, seriesRows, lifeMaps, lifeChart,
    researchModel, curvePoints, trackerPalette, numberText, researchTable,
    state: {
      get researchView() { return researchView; },
      get trackerData() { return trackerData; },
      get result() { return result; }
    }
  });

  const {
    ensureMarketData, syncMarketModelControls, coverageCheckOptions, marketModelRecords, marketData,
    renderCoverageMarket, renderDualMarket, renderBoardBrand, syncCoverageControls
  } = namespace.mountMarketViews({
    isCrossMarket, archiveBridge, refreshTracker, renderResearch, sorted,
    researchModel, classifyBoardBrand, col, marketWeekLabel, scopeSettings,
    scopeKey, aggregateExpandedBrands, fixedTopWeeks, numberText, researchTable,
    visible, researchPlot, Pref, topKValue,
    state: {
      get researchView() { return researchView; },
      get result() { return result; }
    }
  });

  // Shared attribute-study output. The same frozen chart/table is consumed by the studio.
  // === 7. Attributes, Lifecycle & Dispatch ===
  function marketCentersByPeriod(scopeId){
    if(!marketData.cache)return new Map();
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

  const {
    syncResearchPNGButton, sendResearchToStudio
  } = namespace.mountPublication({
    researchNav, trackerView, archiveBridge, researchViews, researchContext,
    setResearchView, currentScope, readTrackerParams, Series, researchSubtitles,
    isRawResearch, lifeMode, lifeMetric, usesTopK, topKValue,
    capabilities, tailSettings, activePairs, filters, observedGroups,
    attributeSettings, modelExportRows, sourceTotals, activeGroups, matchesAttributes,
    coverageCheckOptions, lifecycleSettings, isCrossMarket, ensureMarketData, activateModuleTab,
    reportConsumerError,
    state: {
      get researchView() { return researchView; },
      get trackerPublicationChart() { return trackerPublicationChart; },
      get trackerPublicationRank() { return trackerPublicationRank; },
      get result() { return result; },
      get trackerSelected() { return trackerSelected; },
      get marketCache() { return marketData.cache; }
    }
  });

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
