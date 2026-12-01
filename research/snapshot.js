(function (root) {
  'use strict';
  const namespace = root.SalesResearch;

  function create(fields, rows) {
    const { config, ...publication } = fields;
    const effective = publication.effectivePeriods.join(' / ');
    const csv = [
      [...rows[0], '发布所选区间', '发布图表区间', '发布有效周次'],
      ...rows.slice(1).map(row => [...row, config.selectedRange, config.chartRange, effective])
    ];
    // Match the publication protocol and detach the payload from topic state.
    return JSON.parse(JSON.stringify({schemaVersion: 2, config, ready: true, ...publication, csv}));
  }

  function compose(input, services) {
    const { key, direct, scope, p, result, trackerPublicationChart, trackerPublicationRank, trackerView, masterCatalog, seriesVersion, trackerSelected } = input;
    const { $, researchViews, researchSubtitles, isRawResearch, lifeMode, lifeMetric, researchChartHasData, notify, usesTopK, topKValue, capabilities, tailSettings, activePairs, filters, observedGroups, attributeSettings, modelExportRows, sourceTotals, activeGroups, matchesAttributes, coverageCheckOptions, lifecycleSettings } = services;
    const rawView=isRawResearch(key),metric=$('trackerMode').value;
    const selectedRange=scope.weeks[0].period+'—'+scope.weeks[scope.weeks.length-1].period;
    if(key!=='model'&&(result.topicId!==key||result.status!=='ready'))return null;
    let chart=key==='model'?trackerPublicationChart:result.chart,table=key==='model'?null:result.table;
    const trendMode=key==='model'?trackerView.value:'sales';
    const rankOnly=key==='model'&&['rank','matrix'].includes(trendMode),combined=key==='model'&&trendMode==='both';
    if(chart&&trackerPublicationRank&&(rankOnly||combined)){
      const rankLines=trackerPublicationRank.lines.map(l=>({name:l.name,color:l.color,marker:l.marker,values:l.points.map(p=>p?.value??null),imputed:l.points.map(()=>false),sourcePeriods:l.points.map(p=>p?.period||''),statuses:l.points.map(p=>p?.status||'无对应记录'),boardSizes:l.points.map(p=>p?.top||'')}));
      const effective=new Set(combined?(chart.calendarPeriods||chart.periods.filter((_,i)=>chart.lines.some(l=>Number.isFinite(l.values[i])))):[]);
      rankLines.forEach(l=>l.values.forEach((v,i)=>{if(Number.isFinite(v)&&l.sourcePeriods[i])effective.add(l.sourcePeriods[i]);}));
      chart={...chart,kind:combined?'trackerBoth':trendMode==='matrix'?'trackerMatrix':'trackerRank',unit:rankOnly?'名':'万台',logY:combined&&chart.logY,rankLogY:trendMode!=='matrix'&&trackerPublicationRank.logY,lines:rankOnly?rankLines:chart.lines,rankLines:combined?rankLines:undefined,calendarPeriods:[...effective].sort(),salesLabel:lifeMode()?lifeMetric(metric):metric==='cumulative_wan'?'区间累计增量':'周销量'};
    }
    if(chart){
      // Keep original line colors, precisely preserve missing points and estimate flags.
      chart={...chart,lines:chart.lines.map(l=>({...l,values:l.values.map(v=>Number.isFinite(v)?v:null),imputed:[...(l.imputed||[])]}))};
      chart.imputed=chart.lines.some(l=>l.values.some((v,i)=>v!==null&&l.imputed[i]));
    }
    const hasData=chart?researchChartHasData(chart):['tail','lifecycle'].includes(key)&&!!table?.rows.length;
    if(!hasData)return null;
    const timeAxis=chart?.periods?.length&&chart.periods.every(v=>/^\d{4}-W\d{2}$/.test(v));
    const chartRange=key==='lifecycle'&&result.publication?result.publication.range:chart?.tailWindow?.length?chart.tailWindow[0]+'—'+chart.tailWindow.at(-1):key==='dual'&&result.publication?result.publication.range:key==='coverage'&&result.publication?result.publication.range:capabilities(key)?.usesAttributes&&result.publication?result.publication.range:chart?.axis==='lifecycle'&&chart.periods.length?chart.periods[0]+'—'+chart.periods.at(-1)+'（完整销售周）':key==='brand'&&result.publication?result.publication.range:timeAxis?chart.periods[0]+'—'+chart.periods[chart.periods.length-1]:selectedRange;
    const effectivePeriods=chart?.calendarPeriods|| (key==='lifecycle'?result.publication?.effectivePeriods||[]:key==='dual'?result.publication?.effectivePeriods||[]:key==='coverage'?result.publication?.effectivePeriods||[]:key==='brand'?result.publication?.effectivePeriods||[]:timeAxis?chart.periods.filter((_,i)=>chart.lines.some(l=>Number.isFinite(l.values[i]))):scope.weeks.filter(w=>w.hasBoard).map(w=>w.period));
    const range=chartRange;
    const chartKind=chart?.kind|| (chart?'line':'table');
    if(!direct&&chart&&chart.lines.length>24){notify('单张图卡最多展示24条曲线，请减少研究机型或分组。');return null;}
    const sharePair=chartKind==='brandContributionPair';
    const top=['coverage','dual'].includes(key)?30:usesTopK(key)?topKValue():null;
    const expanded=!!scope.expanded&&!rankOnly;
    const modeLabel=rankOnly?'仅原始排名':expanded?'扩展销量样本（不插补）':rawView?'仅原始观测':p.dataMode==='raw'?'仅原始观测':p.maxGap===0?'不插补':p.method==='bounded'?'门槛约束插补':'线性插值';
    const displayMetric=rankOnly?(trendMode==='matrix'?'历史原始排名矩阵':'原始榜单排名走势'):combined?(chart.salesLabel+'与原始排名'):key==='lifecycle'?(result.publication?.metricLabel||researchViews.lifecycle):capabilities(key)?.usesAttributes?result.publication?.metricLabel||researchViews[key]:chart?.axis==='lifecycle'?lifeMetric(metric):chart?.tail?'末周上市年龄与近期入榜周均销量':chart?.axis==='age'?'末周上市年龄与销量':key==='dual'?(result.publication?.metricLabel||'TOP30与全市场双流向图'):key==='coverage'?(result.publication?.metricLabel||'TOP30市场覆盖率情景'):key==='generation'?'两代合计周增量与替代率':key==='structure'?'样本销量占比':key==='brand'?(result.publication?.metricLabel||'榜单品牌结构'):key==='flow'?'榜单流动 · '+(top===null?'原始全量':'固定 TOP'+top):key==='tail'?'累计上榜 · ≥ '+tailSettings().minCount+' 周':metric==='cumulative_wan'?'区间累计增量':'周销量增量';
    let detail='';
    if(['generation','structure'].includes(key))detail=$('researchGroupInfo').textContent;
    if(key==='tier')detail=activePairs(scope).map(q=>q.name+'：'+q.old+' / '+q.next).join('；')+'；'+$('researchPairInfo').textContent;
    if(capabilities(key)?.usesAttributeFilters&&Object.keys(filters()).length)detail+=(detail?'；':'')+'属性筛选：'+JSON.stringify(filters())+(['structure','generation','tier'].includes(key)&&!observedGroups(key)?'（固定成员未自动缩减）':'');
    if(usesTopK(key))detail=$('researchTopInfo').textContent+(key==='flow'?'；'+$('researchNotice').textContent:'');
    if(key==='tail')detail=[detail,$('researchNotice').textContent,'近期自然周：'+(chart?.tailWindow||scope.weeks.slice(-tailSettings().window).map(w=>w.period)).join(' / ')].filter(Boolean).join('；');
    if(key==='lifecycle')detail=[detail,result.publication?.detail].filter(Boolean).join('；');
    if(key==='coverage')detail=result.publication?.detail||detail;
    if(key==='dual')detail=result.publication?.detail||detail;
    if(key==='brand')detail=result.publication?.detail||detail;
    if(capabilities(key)?.usesAttributes)detail=[result.publication?.detail, $('researchTopInfo').textContent,'属性筛选：'+JSON.stringify(filters()),'专题配置：'+JSON.stringify(attributeSettings(key))].filter(Boolean).join('；');
    const note=(expanded?'扩展样本采用精确周增量、累计差分及原始TOP30估算补充，同范围去重；未匹配或交叉范围保留核查，不代表全市场销量。缺失不等于零。':key==='dual'?(sharePair?'榜内与榜外贡献均以全市场为分母，按SKU可行规模区间中点估算；总变化取原始市场份额，缺失不补零。':'两图分别使用TOP30榜单样本与全市场品牌份额；仅为结构对比，不推断品牌间销量流向。'):key==='coverage'?'苹果入榜率按榜内苹果销量、同周全市场份额和可选SKU上界推导；末位销量取每周原始CSV第30名；情景带不是统计置信区间，缺失不补零。':'数据为历史榜单估算样本，不代表全市场销量或份额；缺失不等于零。')+(chart?.imputed?'图中含插补值。':'');
    const chartNote=rankOnly?'原始排名，不插补；各期榜单规模可能不同。':key==='lifecycle'?(result.publication?.note||'W1–W8 全量有效观测；S–D 为试行保持力门槛'):expanded?'扩展样本销量 · 未拆分合计条目；排名仍为原始榜单（如展示）。':combined?'销量按当前统计口径；排名只取原始榜单，不插补。':capabilities(key)?.usesAttributes?result.publication?.note||'仅原始榜单样本':chart?.axis==='lifecycle'?'完整销售周 W1 起；不含 P0；累计缺 W1 或中断留空':chart?.tail?'按年龄分层，最多12款；均值仅计近期实际入榜销量，不代表全部周均销量。':chart?.axis==='age'?'末周实收样本；按销量最多12款，完整记录见 CSV':key==='dual'?(result.publication?.note||'双周样本与市场份额对比'):key==='coverage'?(result.publication?.note||'完整TOP30、SKU数量情景与量化趋势检查'):key==='brand'?(result.publication?.note||'仅榜单样本'):key==='flow'?'相邻可比较周 · 进入/退出不代表上市/停销':key==='tail'?'累计上榜只计原始观测 · 未入榜不等于零销量':key==='generation'?'替代率为新代周销量占两代合计比例；不代表实际换机':key==='structure'?'仅分组样本占比 · 不代表市场份额':'估算销量 · 仅所选样本，非上市以来累计';
    const summary=key==='model'?(rankOnly?'原始排名 · '+chart.lines.length+' 款机型 · '+effectivePeriods.length+' 个有效自然周' : $('trackerStatus').textContent):$('researchNotice').textContent;
    const description=rankOnly?'所选机型的原始榜单排名，无记录不等于停销；不根据筛选重排。':combined?'所选机型销量与原始排名共享时间轴；销量插补不用于排名。':key==='model'?(chart?.axis==='lifecycle'?'按正式开售日对齐完整销售周；累计从 W1 连续有效起算，不含 P0。':'选中机型在当前统计区间的销量趋势。'):$('researchDesc').textContent;
    const baseCsv=key==='model'?modelExportRows():result.csv;
    if(!baseCsv.length||baseCsv.length<2)return null;
    const effectiveText=effectivePeriods.length+' 周'+(effectivePeriods.length?'（'+effectivePeriods[0]+'—'+effectivePeriods[effectivePeriods.length-1]+'）':'');
    const footer=expanded?'来源：重点机型周增量／累计差分 + '+scope.source+' / '+scope.series+' TOP30估算\n扩展样本非全市场，缺失不等于零。':[['coverage','dual'].includes(key)?'来源：'+scope.source+' / '+scope.series+' · 对照：全市场品牌份额':'来源：'+scope.source+' / '+scope.series+' · 历史榜单估算样本',key==='dual'?($('dualView').value==='multi'?'TOP30与全市场保留原始分母；相邻有效周色带仅连接同品牌，多周模式不显示变化pp列。':'贡献为条件性估算；统一全市场分母；非统计置信区间。'):key==='coverage'?'苹果入榜率由可行规模区间反推，SKU假设上界使用各周第30名真实销量；趋势检查独立启用，不校正数据；非统计置信区间。':'仅所选榜单样本，不代表全市场销量或品牌市场份额；缺失不等于零。'].join('\n');
    const config={scopeId:scope.id,selectedRange,chartRange,source:scope.source,series:scope.series,algorithm:expanded?window.SalesFusion.VERSION:seriesVersion,sampleMode:expanded?'expanded':'original',masterRevision:masterCatalog?.revision||null,masterStatus:masterCatalog?'loaded':'unavailable',parameters:expanded?{start:p.start,end:p.end,dataMode:'expanded',coverage:0,maxGap:0,sourceTotals:sourceTotals(scope)}:rawView?{start:p.start,end:p.end,dataMode:'raw'}:{...p},topK:top,filters:capabilities(key)?.usesAttributeFilters?filters():{},topic:capabilities(key)?.usesAttributes?attributeSettings(key):key==='tier'?{axis:lifeMode()?'lifecycle':'calendar',metric,pairs:activePairs(scope),focus:Number($('researchPairFocus').value)}:key==='model'?{axis:lifeMode()?'lifecycle':'calendar',metric,trendMode,selected:[...trackerSelected].filter(matchesAttributes)}:['generation','structure'].includes(key)?{memberMode:observedGroups(key)?'observed':'fixed',groups:activeGroups(scope),metric:key==='generation'?'weekly_wan':metric}:key==='brand'?{view:$('brandView').value,metric:$('brandMetric').value,base:$('brandBase').value,compare:$('brandCompare').value,concentration:$('brandCon').value}:key==='dual'?{top:30,view:$('dualView').value,base:$('dualView').value==='pair'?$('dualBase').value:null,compare:$('dualView').value==='pair'?$('dualCompare').value:null,brandGroups:'six',showOther:false,extremeRule:'none',connectAdjacentValidOnly:!sharePair,...(sharePair?{metric:'market-share-contribution-pp',marketModel:chart.marketModel,modelError:chart.modelError,scenarios:chart.scenarios,scaleMax:chart.scaleMax,denominators:['market','market','market'],missing:'null',normalization:'none'}:{})}:key==='coverage'?{top:30,view:$('coverageView').value,skuEnabled:coverageCheckOptions().skuEnabled,missingAppleSkuLimit:coverageCheckOptions().sku,weeklyCutoffSource:'original-rank-30',trendEnabled:coverageCheckOptions().trendEnabled,trendTolerancePp:coverageCheckOptions().tolerance,appleCaptureRate:'derived-from-feasible-market-bounds',centerRule:'interval-arithmetic-midpoint-only',automaticCorrection:false}:key==='lifecycle'?lifecycleSettings():key==='tail'?tailSettings():key==='flow'?{newWeeks:$('researchNewWeeks').value}:{},chartKind};
    return create({config,key,title:sharePair?'双周品牌市场份额变化贡献':expanded&&key==='brand'?'品牌销量结构与集中度':researchViews[key],subtitle:key==='model'&&(rankOnly||combined)?displayMetric:key==='lifecycle'?(result.publication?.metricLabel||researchSubtitles.lifecycle):capabilities(key)?.usesAttributes?result.publication?.metricLabel||researchSubtitles[key]:key==='brand'?(result.publication?.metricLabel||researchSubtitles[key]):key==='coverage'?(result.publication?.metricLabel||researchSubtitles[key]):key==='dual'?(result.publication?.metricLabel||researchSubtitles[key]):researchSubtitles[key],range,effectivePeriods,footer,source:scope.source+' / '+scope.series+(expanded?' · 重点机型销量追踪':(['coverage','dual'].includes(key)?' · 全市场品牌份额':'')),context:(scope.source+' / '+scope.series)+' · 图表 '+chartRange+' · 所选 '+selectedRange+' · '+(key==='coverage'&&$('coverageView').value!=='sales'?'共同有效':'有效观测')+' '+effectiveText+' · '+modeLabel+(top===null?'':' · 固定 TOP'+top),modeLabel,displayMetric,chart,table,summary,description,detail,note,chartNote}, baseCsv);
  }

  namespace.snapshot = Object.freeze({ create, compose });
})(window);
