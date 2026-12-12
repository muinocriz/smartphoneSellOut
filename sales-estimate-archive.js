/* Popular Models and Ranking Research: normalized historical estimates.
 * The site loader selects the official data source. Local CSV import and export remain available.
 * History retains enough information to reopen the original ranked bar lengths.
 */
(function () {
  'use strict';
  const FILE = 'sales-estimates.csv';
  const Series=window.SalesSeries;
  const HEADER=Series.HEADER,col=Series.col,allowedFit=new Set(Series.allowedFit);
  const metaByDataset = new WeakMap();
  let history = [];
  let loaded = false;
  const historyRead = {phase:'idle', operationId:0, draftRevision:0};
  function beginHistoryRead() {
    historyRead.phase = 'loading';
    return {id:++historyRead.operationId, revision:historyRead.draftRevision};
  }
  function finishHistoryRead(read, phase, message, selectedId) {
    if (read.id !== historyRead.operationId) return;
    historyRead.phase = phase;
    showHistory(message, selectedId);
  }
  const historyLoading = () => historyRead.phase === 'loading';
  let origin = '';
  let pending = false;
  let publishing = false, reviewedRanking = null;

  const {sequenceIdentity}=Series;
  let masterCatalog=null,masterLoading=true,masterError='';
  let trackingRequest;
  function loadTracking() {
    trackingRequest ??= window.SalesSite.readRows('sales-long.csv').then(window.SalesTracking.calculate)
      .catch(error => { trackingRequest = null; throw error; });
    return trackingRequest;
  }

  const trackingCalibrationTargets = [
    { brand: 'Apple', catalogSeries: 'iPhone 18', model: 'iPhone 18 Pro系列',
      ids: ['apple-iphone-18-pro', 'apple-iphone-18-pro-max'] },
    { brand: 'Apple', catalogSeries: 'iPhone 17', model: 'iPhone 17系列',
      ids: ['apple-iphone-17', 'apple-iphone-17-pro', 'apple-iphone-17-pro-max'] },
    { brand: 'Apple', model: 'iPhone Duo', ids: ['apple-iphone-duo'] },
    { brand: 'REDMI', model: 'K100', ids: ['redmi-k100'] },
    { brand: 'REDMI', model: 'K100 Pro Max', ids: ['redmi-k100-pro-max'] }
  ];
  const trackingCalibrationState = new WeakMap();

  function syncTrackingCalibrations() {
    const dataset = ds();
    if (dataset.sourceRows) return;
    const meta = datasetMeta(dataset);
    let week = null;
    if (meta.type === 'weekly' && dataset.bars.length === 30 && (!meta.top || Number(meta.top) === 30)) {
      const period = meta.period.trim().toUpperCase().match(/^([1-9]\d{3})-?W(\d{1,2})$/);
      if (period) week = window.IsoSalesWeek.isoWeekMonday(Number(period[1]), Number(period[2]));
    }
    const key = JSON.stringify([week, masterCatalog?.revision, dataset.bars.map(bar => bar.name)]);
    if (trackingCalibrationState.get(dataset)?.key === key) return;
    const state = { key, cleared: false };
    trackingCalibrationState.set(dataset, state);
    dataset.calibrations = dataset.calibrations.filter(entry => !entry.trackingModel);
    if (week === null || !masterCatalog) return;

    const names = dataset.bars.map(bar => masterCatalog.resolve(bar.name)?.model_id);
    const candidates = trackingCalibrationTargets.flatMap(target => {
      if (target.catalogSeries) {
        const members = masterCatalog.getSeries(target.brand, target.catalogSeries)
          .filter(model => target.catalogSeries !== 'iPhone 18' || /^Pro\b/i.test(model.variant));
        if (members.length !== target.ids.length || members.some(model => !target.ids.includes(model.model_id))) return [];
      }
      const ids = target.ids.map(id => names.indexOf(id));
      if (ids.includes(-1) || ids.some(index => names.lastIndexOf(names[index]) !== index)) return [];
      return [{ ...target, ids: ids.sort((a, b) => a - b) }];
    });
    if (!candidates.length) return;

    loadTracking().then(tracking => {
      if (dataset !== currentDataset || trackingCalibrationState.get(dataset) !== state || state.cleared) return;
      const { WEEK, key: trackingKey, period } = window.SalesTracking;
      const prior = week - WEEK;
      const relevantWeeks = new Set([period(week), period(prior)]);
      for (const target of candidates) {
        if (dataset.calibrations.length >= 50 || dataset.calibrations.some(entry => entry.ids.join(',') === target.ids.join(','))) continue;
        const row = tracking.find(item => item.id === trackingKey(target.brand, target.model));
        const current = row?.cumulative.get(week);
        const previous = row?.cumulative.get(prior);
        if ([current, previous].some(value => value?.operator !== '=' || value.source !== 'input_cumulative')) continue;
        if (row.issues.some(issue => relevantWeeks.has(issue.period))) continue;
        const rawInput = current.value + '-' + previous.value;
        const value = parseAmount(rawInput)?.value * 10000;
        if (!Number.isFinite(value) || value <= 0) continue;
        dataset.calibrations.push({
          ids: target.ids,
          pixels: target.ids.reduce((sum, index) => sum + dataset.bars[index].pixels, 0),
          value, rawInput, unit: '万台',
          isDifference: true, trackingModel: target.model
        });
      }
      if (ds() === dataset) renderAll(false);
    }).catch(() => {
      if (ds() === dataset && trackingCalibrationState.get(dataset) === state && !state.cleared) {
        setInfo('销量长表暂不可用，可手动添加标定。', 'warn');
      }
    });
  }
  function clearTrackingCalibrations() {
    const state = trackingCalibrationState.get(ds());
    if (state) state.cleared = true;
  }
  function fail(message){throw new Error(message);}
  function defaults() {
    return {source:'RD观测', series:'手机销量榜', type:'weekly', period:'', start:'', end:'', top:''};
  }
  function datasetMeta(d) {
    if (!metaByDataset.has(d)) metaByDataset.set(d, defaults());
    return metaByDataset.get(d);
  }
  const normalizeMeta=Series.normalizeMeta;
  function buildRows(o = derivedData()) {
    const d = o.d, f = o.fit;
    // A historical studio export must reuse the original normalized archive rows and metadata.
    if (d.archiveRows) return d.archiveRows.map(r => r.slice());
    if (!allowedFit.has(f.fitMode) || !Number.isFinite(f.k) || f.k <= 0 || !o.canPublish) fail('请先完成有效标定；未标定、冲突或临时中位数结果不能进入正式销量 CSV。');
    if (o.models.some(m => !String(m.name).trim() || /^第\d+名$|^未命名/.test(String(m.name).trim()))) fail('请先补全所有机型名称。');
    if (o.models.some(m => !Number.isSafeInteger(m.rank) || m.rank < 1 || !Number.isSafeInteger(m.pixels) || m.pixels <= 0 || !Number.isFinite(m.sale) || !Number.isSafeInteger(Math.round(m.sale)) || m.sale < 0) || new Set(o.models.map(m => m.rank)).size !== o.models.length) fail('榜单排名、柱长或销量存在无效数据。');
    const keys = o.models.map(m => sequenceIdentity(m.name,masterCatalog));
    if (keys.some(k => !k) || new Set(keys).size !== keys.length) fail('同一期榜单存在空白或重复机型标识，请核对机型名称。');
    // A fresh value is captured once for the entire snapshot.
    const m = normalizeMeta(datasetMeta(d), o.models.length);
    const at = new Date().toISOString();
    return o.models.map((b, i) => {
      const source = d.sourceRows?.[i];
      const name = String(b.name).trim();
      const brand = source && name === source[col.model] ? source[col.brand_group] : b.brand;
      if (f.preserved) {
        const row = source.slice();
        row[col.model] = name;
        row[col.brand_group] = brand;
        row[col.saved_at] = at;
        return row;
      }
      const units = Math.round(b.sale);
      const metadata = source ? source.slice(0, col.rank) :
        [m.id,m.source,m.series,m.type,m.period,m.start,m.end,m.top,String(o.models.length)];
      return [...metadata, String(b.rank),name,brand,String(b.pixels),
        String(units),(units / 10000).toFixed(4),String(f.k),f.fitMode,
        String(d.calibrations.length),String(f.accepted.length),String($('outlier').value),'1',at];
    });
  }
  function labelOf(r) {
    return r[col.period] + ' · ' + (r[col.top_n] ? 'TOP' + r[col.top_n] : '自定义榜单') +
      ' · ' + r[col.source] + ' / ' + r[col.series] + '（' + r[col.actual_count] + '条）';
  }
  function studioDataset(list) {
    const r = list[0];
    const count = Number(r[col.calibration_count]), accepted = Number(r[col.accepted_count]);
    return {
      id: r[col.dataset_id],
      label: r[col.period] + ' · ' + (r[col.top_n] ? 'TOP' + r[col.top_n] : list.length + '条榜单') +
        (r[col.top_n] && Number(r[col.top_n]) !== list.length ? '（实收' + list.length + '条）' : ''),
      archiveDisplayLabel: labelOf(r),
      archiveSource: r[col.source],
      archiveRows: list.map(row => row.slice()),
      archiveCalibrationCount: count,
      archiveAcceptedCount: accepted,
      archiveFit: {k:Number(r[col.fit_k]),fitMode:r[col.fit_mode],statuses:[],accepted:[]},
      bars: list.map(row => ({rank:Number(row[col.rank]),name:row[col.model],pixels:Number(row[col.pixels]),
        archiveBrand:row[col.brand_group],archiveSale:Number(row[col.estimated_units])}))
    };
  }
  const {groups,sorted,parseCSV}=Series;
  function equalGroup(a,b) {
    return a.length === b.length && a.every((r,i) => r.every((value,j) => j === col.saved_at || value === b[i][j]));
  }
  function mergeRows(base, incoming) {
    const map = groups(base);
    let changed = false;
    for (const [id,list] of groups(incoming)) {
      const old = map.get(id);
      if (old && equalGroup(old,list)) continue;
      if (old && !window.confirm('历史中已存在同一来源、系列和周期的榜单：\n' + labelOf(old[0]) +
        '\n现有 ' + old.length + ' 条，新数据 ' + list.length + ' 条。\n确认整期替换？取消将保留原历史数据，不执行此次操作。')) return null;
      map.set(id,list); changed = true;
    }
    return {rows:sorted([...map.values()].flat()),changed};
  }

  // The HTML owns the final tab layout; switching tabs preserves live input and state.
  const tracker=$('module3-tracker');
  const modulePanes={estimate:$('module3-estimate'),history:$('module3-history'),tracker,social:$('socialStudio')};
  const moduleButtons=Object.fromEntries(Object.keys(modulePanes).map(id=>[id,$('module3-tab-'+id)]));
  const moduleTabKey='phoneSales.studioTab';
  const historyChoiceKey='phoneSales.studioHistoryChoice';
  let activeModuleTab, research=null,researchLoad;
  async function ensureResearch(){
    if(research)return research;
    if(!researchLoad)researchLoad=(async()=>{
      await window.loadResearchScripts?.();
      const controller=window.SalesResearch?.controller;
      if(!controller)throw Error('缺少研究控制器 research/controller.js');
      research=controller.initResearch(archiveBridge);
      if(loaded&&!masterLoading)refreshResearch();
      return research;
    })().catch(error=>{researchLoad=null;reportResearchError(error);return null});
    return researchLoad;
  }
  function activateModuleTab(key){
    if(!Object.hasOwn(modulePanes,key))return;
    if(activeModuleTab!==key)research?.advanceIntent();
    activeModuleTab=key;
    if(key==='tracker')queueMicrotask(ensureResearch);
    if(key==='social')queueMicrotask(updateSocial);
    SalesSite.sessionWrite(moduleTabKey,key);
    for(const [id,pane] of Object.entries(modulePanes)){
      const active=id===key;pane.hidden=!active;pane.style.display=active?'':'none';
      moduleButtons[id].setAttribute('aria-selected',String(active));
    }
  }
  for(const [id,button] of Object.entries(moduleButtons))button.onclick=()=>activateModuleTab(id);
  const savedTab=SalesSite.sessionRead(moduleTabKey);
  activateModuleTab(Object.hasOwn(modulePanes,savedTab)?savedTab:'estimate');
  window.addEventListener('pagehide',()=>{
    if(activeModuleTab)SalesSite.sessionWrite(moduleTabKey,activeModuleTab);
    if($('archiveSelect').value)SalesSite.sessionWrite(historyChoiceKey,$('archiveSelect').value);
  });
  window.addEventListener('beforeunload',event=>{
    if(pending || historicalDraftChanged()){
      event.preventDefault();
      event.returnValue='';
    }
  });

  // Shared history presentation helpers must not depend on research initialization.
  function classifyBoardBrand(row){const m=masterCatalog?.resolve(row[col.model]);return window.BrandUtils.classify(m?.model_name||row[col.model],m?.brand_group||row[col.brand_group]);}
  function historyDisplayWan(value){return Number.isFinite(value)?value.toLocaleString('zh-CN',{minimumFractionDigits:1,maximumFractionDigits:1, style:'decimal'}):'待标定';}
  function reportConsumerError(area, err) {
    console.error('[Module 3] ' + area, err);
  }
  function reportResearchError(err) {
    reportConsumerError('专题研究', err);
    const status = $('trackerStatus');
    if (status) status.textContent = '专题研究暂不可用：' + (err?.message || String(err)) + '。历史榜单数据不受影响。';
  }
  function updateMasterStatus(){
    const status=$('modelMasterStatus'),retry=$('modelMasterRetry');
    if(!status||!retry)return;
    retry.disabled=masterLoading;retry.hidden=masterLoading||!!masterCatalog;
    status.className='msg'+(masterLoading?'':masterCatalog?' good':' warn');
    if(masterLoading){status.textContent='正在读取机型主数据…';return;}
    if(!masterCatalog){status.textContent='机型主数据不可用：'+masterError+'。销量序列暂用独立未匹配标识，不保存临时研究配置。';return;}
    const a=masterCatalog.audit(history);
    const warnings=[a.unmatched.length?'未匹配 '+a.unmatched.join('、'):'',a.conflicts.length?'同榜单身份冲突 '+a.conflicts.map(x=>x.dataset_id+' / '+x.name).join('、'):'',a.issues.length?'无效属性 '+a.issues.map(x=>x.id+' / '+x.field).join('、'):''].filter(Boolean);
    status.className='msg '+(warnings.length?'warn':'good');
    status.textContent=a.models+' 个机型资料 · '+a.matched+'/'+a.total+' 条销量记录匹配'+(a.total?'（'+(100*a.matched/a.total).toFixed(1)+'%）':'')+' · '+a.predecessors+' 个代际引用（'+a.unresolvedPredecessors+' 个待补资料）'+(warnings.length?' · '+warnings.join('；'):'');
  }
  function refreshResearch(){
    updateMasterStatus();
    if(!research||masterLoading)return;
    try{research.refreshTracker();}
    catch(err){reportResearchError(err);}
  }
  async function loadMaster(){
    masterLoading=true;updateMasterStatus();
    try{
      masterCatalog=await window.ModelMaster.load();
      // A retry after provisional research must not persist or reuse provisional identities.
      research?.resetIdentities(masterError);masterError='';
    }catch(err){masterCatalog=null;masterError=err?.message||String(err);reportConsumerError('机型主数据',err);}
    finally{masterLoading=false;updateMasterStatus();if(!historyLoading())refreshResearch();if(ds().bars.length)renderAll(false);}
  }
  async function sendResearchToStudio(key) {
    await ensureResearch();
    if (!research) { notify('专题研究暂不可用，请刷新页面后重试。'); return false; }
    try { return await research.sendResearchToStudio(key); }
    catch (err) { reportResearchError(err); notify('专题研究出图失败：' + (err?.message || String(err))); return false; }
  }

  // Keep live archive data available across history imports and master-data refreshes.
  const archiveBridge = Object.freeze({
    get activeModuleTab() { return activeModuleTab; },
    get history() { return history; },
    get loaded() { return loaded; },
    get masterCatalog() { return masterCatalog; },
    get masterLoading() { return masterLoading; },
    loadTracking, classifyBoardBrand, activateModuleTab, reportConsumerError, reportResearchError
  });

  const controls = {source:'archiveSource',series:'archiveSeries',type:'archiveType',period:'archivePeriod',
    start:'archiveStart',end:'archiveEnd',top:'archiveTop'};
  function initEstimateArchive() {
  $('exportCsv').textContent = '导出本期销量 CSV';
  const report = document.createElement('button');
  report.type = 'button'; report.className = 'secondary'; report.textContent = '导出标定报告 CSV';
  $('exportCsv').after(report);
  report.onclick = exportCSV;

  for (const [key,id] of Object.entries(controls)) {
    $(id).addEventListener('input', () => {
      const m = datasetMeta(ds());
      const oldType = m.type;
      readControls();
      if (key === 'type' && oldType !== m.type) {
        m.period = ''; $('archivePeriod').value = '';
      }
      if (['type', 'period', 'top'].includes(key) && ds().bars.length) renderAll(false);
      else updateControls();
    });
  }
  $('exportCsv').onclick = () => {
    try { const rows = buildRows(); exportCSVBlob([HEADER,...rows],singleName(rows)); notify('本期标准销量 CSV 已导出'); }
    catch (err) { notify(err.message); }
  };
  updateControls(true);
  }
  function readControls() {
    const m = datasetMeta(ds());
    for (const [key,id] of Object.entries(controls)) m[key] = $(id).value;
    return m;
  }
  function updateControls(reset = false) {
    const m = datasetMeta(ds());
    if (reset) {
      for (const [key,id] of Object.entries(controls)) {
        $(id).value = m[key];
        $(id).disabled = Boolean(ds().sourceRows);
      }
      $('archivePublish').textContent = ds().sourceRows ? '核对并保存到数据库' : '保存本期榜单到数据库';
    }
    $('archivePeriodWrap').hidden = m.type === 'custom';
    $('archiveDatesWrap').hidden = m.type !== 'custom';
    $('archivePeriod').placeholder = m.type === 'monthly' ? '2026-M11' : '2026-W46';
    const count = ds().bars.length;
    try {
      const normalized = normalizeMeta(m,count);
      const partial = normalized.top && Number(normalized.top) > count;
      $('archiveMetaStatus').className = 'msg' + (partial ? ' warn' : '');
      $('archiveMetaStatus').textContent = normalized.period + ' · ' + (normalized.top ? 'TOP' + normalized.top : '自定义榜单') +
        ' · 实际 ' + count + ' 条' + (partial ? '（少于标称规模，按不完整榜单保存）' : '') + ' · ' + normalized.start + ' 至 ' + normalized.end;
    } catch (err) {
      $('archiveMetaStatus').className = 'msg warn';
      $('archiveMetaStatus').textContent = '实际识别 ' + count + ' 条。' + err.message;
    }
    const o = derivedData();
    let ready = false;
    try { buildRows(o); ready = true; } catch (_) {}
    $('archiveMerge').disabled = !loaded || historyLoading() || !ready;
    $('archivePublish').disabled = !ready || historyLoading() || publishing;
    $('exportCsv').disabled = !ready;
  }
  function showHistory(message, selectedId) {
    const map = groups(history);
    const select = $('archiveSelect'), old = selectedId || select.value || SalesSite.sessionRead(historyChoiceKey) || socialArchiveDataset?.id;
    select.replaceChildren();
    for (const [id,list] of [...map.entries()].sort((a,b) => b[1][0][col.period_end].localeCompare(a[1][0][col.period_end]) || a[0].localeCompare(b[0]))) {
      const option = document.createElement('option'); option.value = id; option.textContent = labelOf(list[0]); select.append(option);
    }
    if (map.has(old)) select.value = old;
    if (!map.size) {
      const option = document.createElement('option'); option.value = ''; option.textContent = historyLoading() ? '正在加载历史榜单…' : loaded ? '仓库暂无历史榜单' : '历史加载失败，请查看上方提示'; select.append(option);
    }
    select.disabled = !map.size;
    $('archiveUseStudio').disabled = !map.size;
    $('archiveReestimate').disabled = !map.size || historyLoading() || publishing;
    $('archiveReload').disabled = historyLoading();
    $('archiveHistoryStatus').className = 'msg' + (!loaded || pending ? ' warn' : ' good');
    $('archiveHistoryStatus').textContent = message || (loaded ?
      origin + ' · ' + map.size + ' 期榜单 / ' + history.length + ' 条记录' + (pending ? ' · 含本会话尚待提交的数据' : '') :
      '尚未加载历史 CSV；为防止覆盖历史，请先导入完整历史文件。');
    showHistoryRows();
    // Optional downstream consumers cannot prevent the history UI or other consumers updating.
    if (!historyLoading()) {
      try {
        if (socialArchiveDataset) {
          const selected = map.get(select.value);
          if (!selected) setSocialArchiveDataset(null);
          else if (socialArchiveDataset.id !== select.value ||
              JSON.stringify(socialArchiveDataset.archiveRows) !== JSON.stringify(selected)) setSocialArchiveDataset(studioDataset(selected));
        }
      } catch (err) { reportConsumerError('图文工作台', err); }
    }
    try { updateControls(); }
    catch (err) { reportConsumerError('榜单估算', err); }
    if (!historyLoading()) refreshResearch();
  }
  function showHistoryRows() {
    const list = groups(history).get($('archiveSelect').value) || [];
    $('archiveRows').innerHTML = list.length ? list.map(r => '<tr><td>'+e(r[col.rank])+'</td><td>'+e(r[col.model])+'</td><td>'+e(window.BrandUtils.groupLabel(classifyBoardBrand(r))||'未识别品牌')+'</td><td class="num">'+e(historyDisplayWan(Number(r[col.estimated_units])/10000))+'</td></tr>').join('') : '<tr><td colspan="4" class="empty">'+(historyLoading() ? '正在加载历史销量…' : loaded ? '尚无历史销量记录' : '历史加载失败，请查看上方提示')+'</td></tr>';
  }
  function bindSelectedHistory(scroll = false) {
    const list = groups(history).get($('archiveSelect').value);
    if (!list || !list.length) return;
    if (!socialArchiveDataset || socialArchiveDataset.id !== list[0][col.dataset_id] ||
        JSON.stringify(socialArchiveDataset.archiveRows) !== JSON.stringify(list)) setSocialArchiveDataset(studioDataset(list));
    if (scroll) { if(researchStudioActive()){leaveResearchStudio('top');updateSocial();} activateModuleTab('social'); $('socialStudio').scrollIntoView({behavior:'smooth',block:'start'}); }
  }
  $('archiveSelect').onchange = () => { research?.advanceIntent(); showHistoryRows(); bindSelectedHistory(); };
  $('archiveUseStudio').onclick = () => bindSelectedHistory(true);

  function historicalDraftChanged() {
    const draft = historyEstimateDraft;
    return draft && (draft.calibrations.length ||
      draft.bars.some(bar => bar.name !== bar.originalName));
  }

  function returnToRankingHistory() {
    activateModuleTab('history');
    $('archiveReestimate').focus();
  }

  function openHistoryEstimateDraft() {
    const list = groups(history).get($('archiveSelect').value);
    if (historyLoading() || publishing || !list?.length) return;
    const existing = historyEstimateDraft;
    if (!existing || existing.sourceRows[0][col.saved_at] !== list[0][col.saved_at] ||
        !equalGroup(existing.sourceRows, list)) {
      if (historicalDraftChanged() && !window.confirm('当前有未保存的历史榜单编辑。确认打开所选榜单并放弃该草稿？')) return;
      const first = list[0];
      const sourceRows = list.map(row => row.slice());
      const threshold = Array.from($('outlier').options).find(option =>
        Number(option.value) === Number(first[col.outlier_threshold]));
      const draft = {
        id: first[col.dataset_id],
        label: labelOf(first),
        archiveSource: first[col.source],
        sourceRows,
        outlier: threshold?.value ?? '0.15',
        originalFit: {
          k: Number(first[col.fit_k]),
          fitMode: first[col.fit_mode],
          count: Number(first[col.calibration_count]),
          acceptedCount: Number(first[col.accepted_count])
        },
        bars: sourceRows.map(row => ({
          rank: Number(row[col.rank]),
          pixels: Number(row[col.pixels]),
          name: row[col.model],
          originalName: row[col.model],
          originalBrand: row[col.brand_group],
          originalSale: Number(row[col.estimated_units])
        })),
        calibrations: []
      };
      metaByDataset.set(draft, {
        source: first[col.source], series: first[col.series], type: first[col.period_type],
        period: first[col.period], start: first[col.period_start], end: first[col.period_end], top: first[col.top_n]
      });
      showHistoryEstimateDraft(draft);
    }
    activateModuleTab('estimate');
    $('historyEstimateTitle').focus();
  }
  $('archiveReestimate').onclick = openHistoryEstimateDraft;
  $('historyEstimateBack').onclick = returnToRankingHistory;
  $('historyEstimateExit').onclick = () => {
    if (historicalDraftChanged() && !window.confirm('退出历史榜单编辑并放弃未保存的改动？')) return;
    showHistoryEstimateDraft(null);
    $('module3-tab-estimate').focus();
  };
  $('archiveImport').onclick = () => $('archiveFile').click();
  $('archiveFile').onchange = async ev => {
    const file = ev.target.files[0]; ev.target.value = ''; if (!file) return;
    const read = beginHistoryRead();
    let message;
    let phase = 'idle';
    showHistory('正在读取本地历史 CSV…');
    try {
      const incoming = parseCSV(await file.text());
      if (read.id !== historyRead.operationId) return;
      if (read.revision !== historyRead.draftRevision) {
        message = '读取期间历史已修改，已保留当前数据，请重新选择文件。';
        return;
      }
      if (!loaded && !window.confirm('仓库历史未能加载。确定此文件包含需要保留的完整历史数据？')) return;
      const merged = mergeRows(history,incoming); if (!merged) return;
      history = merged.rows; pending = pending || merged.changed || !loaded;
      historyRead.draftRevision++;
      loaded = true; origin = '已读取本地 CSV 并合并';
      notify('历史数据已导入');
    } catch (err) {
      phase = 'error';
      message = '导入失败：' + err.message;
    } finally {
      finishHistoryRead(read, phase, message);
    }
  };
  function singleName(rows) {
    const r = rows[0];
    return 'sales-estimates_' + slugName(r[col.period]) + (r[col.top_n] ? '_TOP' + r[col.top_n] : '_sample' + r[col.actual_count]) + '.csv';
  }
  $('archiveMerge').onclick = () => {
    try {
      if (!loaded || historyLoading()) fail('请先加载完整历史 CSV。');
      const rows = buildRows(), source = ds().sourceRows;
      if (source) {
        const current = groups(history).get(source[0][col.dataset_id]) || [];
        if (current[0]?.[col.saved_at] !== source[0][col.saved_at] || !equalGroup(source, current)) {
          fail('历史榜单已有变化，请重新打开所选榜单再编辑。');
        }
      }
      const merged = mergeRows(history,rows);
      if (!merged) return;
      exportCSVBlob([HEADER,...merged.rows],FILE);
      history = merged.rows; pending = pending || merged.changed;
      if (merged.changed) historyRead.draftRevision++;
      showHistory();
      if (source) {
        showHistoryEstimateDraft(null);
        returnToRankingHistory();
      }
      notify('完整历史 CSV 已导出，请提交到 GitHub');
    } catch (err) { notify('导出失败：' + err.message); }
  };

  function returnToStudioSource(){
    const key=researchStudioActive()?'tracker':socialArchiveDataset?'history':null;
    if(!key)return;
    // Navigation only: preserve the frozen publication and the live source controls.
    activateModuleTab(key);
    modulePanes[key].scrollIntoView({behavior:'smooth',block:'start'});
  }
  window.SalesEstimateArchive = Object.freeze({buildRows,sendResearchToStudio,advanceResearchIntent:()=>research?.advanceIntent(),returnToStudioSource,updateControls,syncTrackingCalibrations,clearTrackingCalibrations,header:HEADER.slice()});
  async function loadRepository(selectedId) {
    const read = beginHistoryRead();
    let message;
    let phase = 'idle';
    showHistory('正在读取仓库历史数据…');
    try {
      const rows = parseCSV(await window.SalesSite.readRows(FILE));
      if (read.id !== historyRead.operationId) return 'superseded';
      if (read.revision !== historyRead.draftRevision) {
        message = '读取期间历史已有本地改动，已保留当前数据。';
        return 'preserved';
      }
      history = rows;
      historyRead.draftRevision++;
      loaded = true; pending = false;
      origin = (window.SalesSite.projectUsesDatabase ? '数据库' : '仓库') + '历史数据已加载';
      return 'updated';
    } catch (err) {
      if (read.id !== historyRead.operationId) return 'superseded';
      phase = 'error';
      message = '读取仓库历史失败（' + err.message + '）。请重试或导入完整历史 CSV。';
      return 'failed';
    } finally {
      finishHistoryRead(read, phase, message, selectedId);
    }
  }
  $('archiveReload').onclick = () => {
    if (historyLoading()) return;
    if (pending && !window.confirm('刷新仓库历史将替换当前会话的未提交数据。请确认已导出备份，是否继续？')) return;
    loadRepository();
  };
  const publishDialog = $('archivePublishDialog');

  async function requestRanking(input) {
    let response;
    try {
      response = await fetch('/admin/api/rankings', {
        method:'POST', credentials:'same-origin', redirect:'manual',
        headers:{'Content-Type':'application/json'}, body:JSON.stringify(input)
      });
    } catch (cause) {
      throw Object.assign(new Error('数据库连接中断。',{cause}),{status:0,network:true});
    }
    const result = await response.json().catch(() => null);
    if (response.type === 'opaqueredirect' || [401,403].includes(response.status)) {
      const error = new Error('请先通过 Cloudflare Access 登录，再回到此页继续。');
      error.status = response.status;
      error.loginRequired = true;
      throw error;
    }
    if (!response.ok || !result) {
      const error = new Error(result?.message || '无法访问榜单保存接口（HTTP ' + response.status + '）。');
      error.status = response.status;
      error.unknown = response.status >= 500 || response.ok;
      throw error;
    }
    return result;
  }

  function publishBusy(busy) {
    publishing = busy;
    $('archivePublishCancel').disabled = busy;
    updateControls();
    $('archiveReestimate').disabled = busy || historyLoading() || !$('archiveSelect').value;
  }

  function publishError(error) {
    $('archivePublishError').textContent = error.message;
    $('archivePublishLogin').hidden = !error.loginRequired;
  }

  $('archivePublish').hidden = !SalesSite.projectSupportsAdmin;
  if (SalesSite.projectUsesDatabase) {
    $('archiveSaveHint').textContent = SalesSite.projectSupportsAdmin ? '管理员可以直接保存本期榜单。合并并导出完整历史 CSV 可用于备份。' : '正式历史来自数据库。可合并并导出完整历史 CSV；正式发布请使用 Cloudflare 主站。';
    $('archiveReload').textContent = '刷新数据库历史';
  }
  $('archivePublish').onclick = async () => {
    if (publishing || historyLoading()) return;
    let rows;
    const sourceRows = ds().sourceRows;
    try { rows = buildRows(); }
    catch (error) { notify(error.message); return; }

    reviewedRanking = null;
    $('archivePublishStatus').textContent = '';
    $('archivePublishTitle').textContent = '核对本期榜单';
    $('archivePublishSummary').textContent = '正在核对数据库中的同口径榜单…';
    $('archivePublishError').textContent = '';
    $('archivePublishLogin').hidden = true;
    $('archivePublishConfirm').disabled = true;
    publishDialog.showModal();
    publishBusy(true);
    try {
      const review = await requestRanking({action:'review', rows, sourceRows});
      const existing = review.existingCount > 0;
      $('archivePublishTitle').textContent = existing ? '替换已有榜单' : '保存新榜单';
      $('archivePublishSummary').textContent = labelOf(rows[0]);
      if (review.unchanged) {
        $('archivePublishTitle').textContent = '榜单已保存';
        $('archivePublishSummary').textContent += '。数据库已保存相同结果。';
        return;
      }
      if (sourceRows) {
        const renamed = rows.filter((row, i) => row[col.model] !== sourceRows[i][col.model]).length;
        const salesChanged = rows.filter((row, i) => row[col.estimated_units] !== sourceRows[i][col.estimated_units]).length;
        $('archivePublishSummary').textContent += '。更名 ' + renamed + ' 条，销量变更 ' + salesChanged +
          ' 条。确认后替换本期榜单，沿用全部 ' + rows.length + ' 条排名与柱长。';
      } else if (existing) {
        $('archivePublishSummary').textContent += '。同一来源、系列和周期已有 ' +
          review.existingCount + ' 条，确认后整期替换为 ' + rows.length + ' 条。';
      }
      reviewedRanking = {rows, sourceRows, revision:review.revision, phase:'ready', confirmation:existing ? '确认替换整期' : '确认保存'};
      $('archivePublishConfirm').textContent = existing ? '确认替换整期' : '确认保存';
      $('archivePublishConfirm').disabled = false;
    } catch (error) {
      publishError(error);
    } finally {
      publishBusy(false);
    }
  };

  $('archivePublishLogin').onclick = () => publishDialog.close();
  $('archivePublishCancel').onclick = () => publishDialog.close();
  publishDialog.addEventListener('cancel', event => { if (publishing) event.preventDefault(); });
  $('archivePublishForm').onsubmit = async event => {
    event.preventDefault();
    const review = reviewedRanking;
    if (!review || publishing || !['ready','verify_needed'].includes(review.phase)) return;
    const {rows, sourceRows, revision} = review;
    const verifying = review.phase === 'verify_needed';
    review.phase = verifying ? 'reviewing' : 'saving';
    const historyRevision = historyRead.draftRevision;
    const confirm = $('archivePublishConfirm');
    confirm.disabled = true;
    $('archivePublishError').textContent = '';
    publishBusy(true);
    try {
      const result = await requestRanking({action:verifying?'review':'save', rows, sourceRows, revision});
      if (verifying && !result.unchanged) {
        if (result.revision !== revision) {
          review.phase = 'conflict';
          publishError(new Error('数据库已有新版本，请关闭后重新核对这期榜单。'));
        } else {
          review.phase = 'ready';
          confirm.textContent = review.confirmation;
          confirm.disabled = false;
          publishError(new Error('数据库尚未包含本次改动，可以确认保存。'));
        }
        return;
      }
      review.phase = 'saved_reloading';
      publishDialog.close();
      let message = labelOf(rows[0]) + ' 已保存到数据库。';
      if (pending || historyLoading() || historyRevision !== historyRead.draftRevision) {
        message += '当前历史包含尚未提交的 CSV 改动，已保留。导出备份后可刷新数据库历史。';
      } else {
        const refreshed = await loadRepository(rows[0][col.dataset_id]);
        if (refreshed === 'updated') message += '历史榜单已更新。';
        else if (refreshed === 'failed') message += '历史读取失败，请稍后刷新数据库历史。';
        else message += '已保留当前历史操作，请按需刷新数据库历史。';
      }
      $('archivePublishStatus').textContent = message;
      if (sourceRows && ds().sourceRows === sourceRows) {
        showHistoryEstimateDraft(null);
        returnToRankingHistory();
        notify(message);
      }
    } catch (error) {
      publishError(error);
      if (error.loginRequired || error.status === 409) {
        review.phase = error.loginRequired ? 'auth_required' : 'conflict';
      } else if (verifying || error.network || error.unknown) {
        review.phase = 'verify_needed';
        $('archivePublishError').textContent = '保存结果待核实。' + error.message;
        confirm.textContent = '核实保存结果';
        confirm.disabled = false;
      } else {
        review.phase = 'ready';
        confirm.textContent = review.confirmation;
        confirm.disabled = false;
      }
    } finally {
      publishBusy(false);
    }
  };

  // Start the history request before initializing optional UI consumers.
  loadRepository();
  try { initEstimateArchive(); }
  catch (err) {
    reportConsumerError('榜单估算初始化', err);
    const status = $('archiveMetaStatus');
    if (status) status.textContent = '榜单估算存档初始化失败：' + (err?.message || String(err));
  }
  $('modelMasterRetry').onclick=()=>{if(!masterLoading)loadMaster();};
  loadMaster();
})();
