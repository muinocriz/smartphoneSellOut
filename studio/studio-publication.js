(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const { getPosterCopy } = namespace.studioPosterCopy;
  const StudioPref = root.StudioPreferences;
  // Publication data is captured by the caller just before an export starts.

  function freezePublication(value){
   if(value&&typeof value==='object'&&!Object.isFrozen(value)){Object.values(value).forEach(freezePublication);Object.freeze(value);}
   return value;
  }

  function researchChartRows(s){
   const meta=['专题','图表类型','指标','单位','显示横轴/行','序列/列','图表数值','数据状态','对应自然周','所选区间','有效自然周','主数据版本'];
   const chart=s.chart,rows=[meta],base=[s.title,chart?.kind||(chart?'line':'table'),s.displayMetric];
   const tail=[s.config?.selectedRange||'',s.effectivePeriods.join(' / '),s.config?.masterRevision||''];
   if(!chart){
    const t=s.table;if(!t)return rows;
    const indices=[0,1,2,3,7],labels=['机型','观测周','最长连续','末周连续','上榜合计/万台'];
    return [['专题','图表类型','显示顺序',...labels,'所选区间','有效自然周','主数据版本'],...t.rows.slice(0,10).map((r,i)=>[s.title,'table',i+1,...indices.map(k=>r[k]??''),...tail])];
   }
   const trackerRank=['trackerRank','trackerMatrix'].includes(chart.kind),combined=chart.kind==='trackerBoth';
   if(trackerRank||combined)meta.push('原始榜单规模');
   if(chart.tail)meta.push('近期自然周窗口','近期上榜次数','近期可判定周数','近期在榜率/%','近期有效销量周数','窗口周均下界/万台','窗口周均上界/万台','末周在榜状态','年龄层','入选理由','近期逐周观测');
   if(chart.kind==='lifecycleQuadrant')meta.push('开售日','W1/万台','W4/万台','W8/万台','W1-W8累计/万台','W4/W1/%','W8/W1/%','W8/W4/%','3周平滑/%','试行等级','后期走势','峰值周');
   if(chart.kind==='dualBrandShareComparison')meta.push('口径','品牌','数据状态','份额下界/%','份额上界/%','两周变化/pp','变化下界/pp','变化上界/pp','变化状态');
   if(chart.kind==='brandCompetitionHeatmap')meta.push('前周','本周全市场份额/%','前周全市场份额/%','环比数据状态');
   if(chart.kind==='brandGrowth')meta.push('品牌','环比数据状态','榜外变化下界/万台','榜外变化上界/万台');
   if(['coverageTrend','coverageLayers'].includes(chart.kind))meta.push('SKU约束启用','全市场趋势检查启用','市场总销量下界/万台','下界触发锚点','SKU总销量上界/万台','苹果推导入榜率下限/%','苹果推导入榜率上限/%','自动检查状态');
   const sets=combined?[{lines:chart.lines,metric:chart.salesLabel||'销量',unit:'万台',rank:false},{lines:chart.rankLines,metric:'原始榜单排名',unit:'名',rank:true}]:[{lines:chart.lines,metric:s.displayMetric,unit:chart.unit||'',rank:trackerRank}];
   for(const set of sets)for(let i=0;i<chart.periods.length;i++)for(const line of set.lines){
    const v=line.values[i],valid=Number.isFinite(v),sourcePeriod=line.sourcePeriods?.[i]||(/^\d{4}-W\d{2}$/.test(chart.periods[i])?chart.periods[i]:(chart.calendarPeriods?.length===1?chart.calendarPeriods[0]:''));
    const unit=['generationDualAxis','coverageLayers','brandGrowth'].includes(chart.kind)?line.unit:chart.kind==='scatter'?(line.name||''):set.unit;
    const row=[base[0],base[1],['generationDualAxis','brandGrowth'].includes(chart.kind)?line.metric:chart.kind==='coverageLayers'?(line.panel==='layers'?'销量分层':'市场规模'):set.metric,unit,chart.periods[i],line.name,valid?v:'',set.rank?(line.statuses?.[i]||(valid?'原始榜单观测':'无排名记录')):!valid?'缺失或不适用':line.imputed?.[i]?'含插补':'有效显示值',sourcePeriod,...tail];
    if(trackerRank||combined)row.push(set.rank?line.boardSizes?.[i]||'':'');
    if(chart.tail){const point=chart.tailPoints[i];row.push(chart.tailWindow.join(' / '),point.recentCount,point.recentKnown,Number.isFinite(point.recentRate)?point.recentRate:'',point.meanCount,Number.isFinite(point.windowMeanLower)?point.windowMeanLower:'',Number.isFinite(point.windowMeanUpper)?point.windowMeanUpper:'',point.lastStatus,point.band,point.reason,JSON.stringify(point.observations));}
    if(chart.kind==='lifecycleQuadrant'){const pt=chart.lifecyclePoints?.[i];if(pt)row.push(pt.saleDate,pt.w1,pt.w4,pt.w8,pt.sum8,pt.r4,pt.r8,pt.late??'',pt.smooth??'',pt.grade,pt.trend||'','W'+pt.peakWeek);}
    if(chart.kind==='dualBrandShareComparison')row.push(line.panel,line.brand,line.statuses?.[i]||'',line.lower?.[i]??'',line.upper?.[i]??'',line.delta??'',line.deltaLow??'',line.deltaHigh??'',line.deltaStatus||'');
    if(chart.kind==='brandCompetitionHeatmap')row.push(line.previousPeriods?.[i]||'',line.currentShares?.[i]??'',line.previousShares?.[i]??'',line.statuses?.[i]||'');
    if(chart.kind==='brandGrowth')row.push(line.brand,line.statuses?.[i]||'',line.lower?.[i]??'',line.upper?.[i]??'');
    if(['coverageTrend','coverageLayers'].includes(chart.kind)){
     const scenario=!!line.scenario;
     row.push(String(!!chart.skuEnabled),String(!!chart.trendEnabled),
      scenario&&Number.isFinite(chart.marketLower?.[i])?chart.marketLower[i]:'',
      scenario?chart.bindingAnchors?.[i]||'':'',
      scenario&&Number.isFinite(chart.marketUpper?.[i])?chart.marketUpper[i]:'',
      scenario&&Number.isFinite(chart.derivedCaptureLow?.[i])?chart.derivedCaptureLow[i]:'',
      scenario&&Number.isFinite(chart.derivedCaptureHigh?.[i])?chart.derivedCaptureHigh[i]:'',
      scenario?chart.alertReasons?.[i]||'':'');
    }
    rows.push(row);
   }
   return rows;
  }

  function researchManifest(s,pub){
   return {schema_version:1,snapshot_schema:s.schemaVersion,topic:s.key,title:s.title,subtitle:s.subtitle,display_metric:s.displayMetric,source:s.source,range:s.range,effective_periods:s.effectivePeriods,configuration:s.config,chart:s.chart?{kind:s.chart.kind||'line',axis:s.chart.axis||null,unit:s.chart.unit||null,periods:s.chart.periods,series:s.chart.lines.map(l=>l.name),...(s.chart.kind==='lifecycleQuadrant'?{lifecycle_points:s.chart.lifecyclePoints,thresholds:s.chart.thresholds,eligibility:'all_required_weeks_valid_no_imputation'}:{}),...(s.chart.tail?{tail_window:s.chart.tailWindow,tail_points:s.chart.tailPoints,mean_definition:'observed_ranked_weeks_only',marker_area:'recent_count',marker_fill:'end_week_status',marker_ring:'recent_in_board_rate',whisker_enabled:!!s.chart.showWhisker,whisker_definition:'window_mean_bounds_using_rank30_cutoff'}:{}),...(['coverageTrend','coverageLayers'].includes(s.chart.kind)?{apple_anchor_scenario:{multi_brand_lower_bound:true,binding_anchors:s.chart.bindingAnchors,sku_enabled:s.chart.skuEnabled,trend_enabled:s.chart.trendEnabled,max_missing_apple_skus:s.chart.maxMissingAppleSkus,weekly_cutoff:'original-rank-30',market_trend_tolerance_pp:s.chart.trendTolerancePp,derived_capture_rate_min:s.chart.derivedCaptureLow,derived_capture_rate_max:s.chart.derivedCaptureHigh,market_lower:s.chart.marketLower,market_upper:s.chart.marketUpper,bands:s.chart.bands,alerts:s.chart.alerts,alert_reasons:s.chart.alertReasons,center:'arithmetic_midpoint_of_feasible_range_only',automatic_correction:false,confidence_interval:false}}:{}),...(s.chart.kind==='coverageLayers'?{panels:[{id:'scale',unit:'万台'},{id:'layers',unit:'%',denominator:'market-scenario-midpoint',missing_without_feasible_interval:true}],series_units:s.chart.lines.map(l=>({name:l.name,unit:l.unit,panel:l.panel}))}:{}),...(s.chart.kind==='dualBrandShareComparison'?{layout:'three-panel-dumbbell',scale_max:s.chart.scaleMax,market_model:s.chart.marketModel,model_error:s.chart.modelError,scenarios:s.chart.scenarios,denominators:['TOP30','market-minus-TOP30','market'],panels:s.chart.panels,confidence_interval:false}:{}),...(s.chart.kind==='brandCompetitionHeatmap'?{layout:'brands-by-weeks',metric:'market-share-delta-pp',source:'market-share.csv',delta:'adjacent-iso-week-within-range',missing:'null',normalization:'none',scale:'symmetric-zero-centered',series_details:s.chart.lines.map(l=>({name:l.name,statuses:l.statuses,current_shares:l.currentShares,previous_shares:l.previousShares,previous_periods:l.previousPeriods}))}:{}),...(s.chart.kind==='brandGrowth'?{layout:'3-rows-2-columns',scale:'shared-signed',series_units:s.chart.lines.map(l=>({name:l.name,brand:l.brand,metric:l.metric,unit:l.unit,role:l.role,...(l.role==='tail'?{lower:l.lower,upper:l.upper}:{}),statuses:l.statuses}))}:{}),...(s.chart.kind==='generationDualAxis'?{metrics:s.chart.lines.map(l=>({label:l.metric,unit:l.unit})),right_axis:{min:0,max:100,references:[50,80],definition:'new_generation_weekly_volume / combined_weekly_volume * 100'}}:{}),...(s.chart.kind==='trackerBoth'?{metrics:[{label:s.chart.salesLabel,unit:'万台'},{label:'原始榜单排名',unit:'名'}]}:{})}:{kind:'table',rows_displayed:Math.min(10,s.table?.rows.length||0)},poster:{ratio:pub.state.ratio,width:pub.width,height:pub.height,theme:pub.state.theme,safe_enabled:pub.state.safeEnabled,safe_right:pub.state.safeRight,safe_bottom:pub.state.safeBottom,typography:PosterTypography.exportConfig(pub.typography)},limitations:[s.note,s.chartNote],fingerprint:StudioPref.fingerprint([s.config,s.chart,s.csv])};
  }

  function insightRows(o=namespace.studioContext.socialData()){const a=[['榜单','名次','品牌系列','机型','柱长像素','相对榜首柱长(%)','估算销量(台)','估算销量(万台)','入榜样本估算销量占比(%)','本机销量/榜首(%)','榜首/本机(倍)','领先下一名(台)','落后上一名(台)','标定状态']];o.models.forEach((m,i)=>{const next=o.models[i+1],prev=o.models[i-1];a.push([o.d.label,m.rank,window.BrandUtils.groupLabel(m.brand),m.name,m.pixels,(m.rel*100).toFixed(3),m.sale===null?'':m.sale.toFixed(0),m.sale===null?'':(m.sale/10000).toFixed(4),(m.share*100).toFixed(3),(m.rel*100).toFixed(3),(1/m.rel).toFixed(3),m.sale===null||!next?'':(m.sale-next.sale).toFixed(0),m.sale===null||!prev?'':(prev.sale-m.sale).toFixed(0),o.fit.fitMode])});a.push([]);a.push(['注意','样本仅覆盖原榜上榜条目，不代表全市场销量或市场份额。未标定时绝对销量列留空。']);return a}

  function brandRows(o=namespace.studioContext.socialData()){const r=[['榜单','品牌系列','上榜条目数','入榜柱长像素合计','入榜样本估算销量(台)','入榜样本估算销量(万台)','入榜样本占比(%)','系列主力机型','统计范围']];o.brands.forEach(b=>r.push([o.d.label,window.BrandUtils.groupLabel(b.brand),b.count,b.pixels,b.sale===null?'':b.sale.toFixed(0),b.sale===null?'':(b.sale/10000).toFixed(4),(b.share*100).toFixed(3),b.hero,'仅当前截图上榜样本，品牌系列合并统计']));r.push([]);r.push(['注意','形如“华为 畅享 100/100m”的合并条目视为一条记录，无法拆分机型销量。']);return r}

  function slugName(s){return String(s).replace(/[\\/:*?"<>|\s]+/g,'_').slice(0,75)}

  function getPosterExportWidth(){return PosterExport.widthOf($('posterExportWidth').value)}

  function getPosterExportHeight(width,ratio=namespace.studioContext.socialState.ratio){return PosterExport.dimensions(width,ratio).height}

  function cardName(type){if(namespace.studioContext.isResearchTemplate(type))return slugName(namespace.studioContext.socialResearchSnapshot?.title||'研究专题');return {top:'01_TOP10榜单',versus:'02_双机对比',brands:'03_品牌样本',leader:'04_榜首领先'}[type]}

  function capturePublication(types,o){
   const state=Object.fromEntries(['template','ratio','theme','duelA','duelB','safeEnabled','safeRight','safeBottom'].map(k=>[k,namespace.studioContext.socialState[k]]));
   const research=namespace.studioContext.researchStudioActive()?namespace.studioContext.socialResearchSnapshot:null,width=getPosterExportWidth();
   const folder=slugName(research?research.range+'_'+research.title:o.d.label);
   const cards=types.map(type=>({type,ready:namespace.studioContext.canDownloadSocial(o,type),copy:getPosterCopy(type,o),name:cardName(type)}));
   const original=research?null:{insight:insightRows(o),brands:brandRows(o),calibrations:namespace.studioContext.calibrationCount(o),source:namespace.studioContext.socialSourceName(o)};
   const snapshot={state,typography:PosterTypography.clean(namespace.studioContext.posterTypographyConfig),width,height:getPosterExportHeight(width,state.ratio),folder,label:namespace.studioContext.studioExportLabel(o),research,original,cards,data:o,palette:namespace.studioContext.socialPalettes[state.theme],watermark:{...namespace.studioContext.watermarkState}};
   return freezePublication(JSON.parse(JSON.stringify(snapshot)));
  }

  namespace.studioPublication = Object.freeze({
    freezePublication, researchChartRows, researchManifest, insightRows, brandRows,
    slugName, getPosterExportWidth, getPosterExportHeight, cardName, capturePublication
  });
})(window);
