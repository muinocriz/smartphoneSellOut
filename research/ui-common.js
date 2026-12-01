(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  function statisticsRows(headers,rows,context){
    const { key, p, scope, masterRevision, fusionVersion, seriesVersion, lifecycleMethodologyVersion,
      $, isRawResearch, usesTopK, topKValue, activeGroups, capabilities, filters, observedGroups,
      lifeMode, tailSettings, lifecycleSettings, attributeSettings, sourceTotals } = context;
    const rawView=isRawResearch(key);
    const meta=['榜单口径','统计起始周','统计结束周','最低覆盖率%','覆盖率分母','数据模式','插补方法','最大缺失周','允许整周插补','允许末周估算'];
    const values=[p.scopeId,p.start,p.end,rawView?'不适用':p.coverage,rawView?'不适用':p.coverageBase,rawView?'raw':p.dataMode,rawView||p.dataMode==='raw'?'不适用':p.method,rawView||p.dataMode==='raw'?'不适用':p.maxGap,rawView||p.dataMode==='raw'?'不适用':String(p.missingBoard),rawView||p.dataMode==='raw'?'不适用':String(p.trailing)];
    const isTop=usesTopK(key),isGroup=['generation','structure'].includes(key);meta.push('时间序列算法版本','机型主数据版本指纹','榜单样本模式','固定TOP K','机型分组定义','产品属性筛选','成员统计口径');values.push(seriesVersion,masterRevision||'',isTop?(topKValue()===null?'all':'fixed'):'不适用',isTop&&topKValue()!==null?String(topKValue()):'',isGroup&&scope?JSON.stringify(activeGroups(scope)):'',capabilities(key)?.usesAttributeFilters?JSON.stringify(filters()):'',isGroup?(observedGroups(key)?'当期原始入榜':'固定成员'):'');
    if(key==='brand'){meta.push('品牌研究视图','品牌统计维度','基准周','对比周','集中度指标');
    const view=$('brandView').value;values.push(view,view==='concentration'?'sales':$('brandMetric').value,view==='ribbon'?$('brandBase').value:'',view==='ribbon'?$('brandCompare').value:'',view==='concentration'?$('brandCon').value:'');}if(key==='flow'){meta.push('新品完整周门槛');values.push($('researchNewWeeks').value);}if(key==='tier'){meta.push('对齐横轴');values.push(lifeMode()?'lifecycle':'calendar');}if(key==='tail'){const t=tailSettings();meta.push('长尾展示方式','最低上市周龄','最低累计上榜周数','近期窗口/周','近期最少上榜次数','末周在榜筛选','显示窗口区间须线','长尾选样规则');values.push(t.view,t.minAge,t.minCount,t.window,t.minRecent,t.status,String(t.showWhisker),t.rule);}if(key==='lifecycle'){const l=lifecycleSettings();meta.push('观察期模式','展示视图','曲线纵轴','叠加P0','方法版本','阈值配置');values.push('W'+l.horizon,l.view,l.curveMetric,String(l.showP0),lifecycleMethodologyVersion,JSON.stringify(l.thresholds.map(t=>({grade:t.grade,w4:t.w4,w8:t.w8}))));}if(capabilities(key)?.usesAttributes){meta.push('属性专题配置');values.push(JSON.stringify(attributeSettings(key)));}if(key==='dual'){const multi=$('dualView').value==='multi';meta.push('榜单口径','图表方式','基准周','对比周','其他品牌处理','榜外估算规则','SKU约束启用','假定苹果榜外SKU上限');values.push(scope?.expanded?'扩展销量（TOP30+榜外追踪）':'原始排名固定TOP30',multi?'多周堆叠流向图':'双周品牌市场份额变化贡献',multi?'':$('dualBase').value,multi?'':$('dualCompare').value,'其他不绘制，不重新归一化',multi?'不适用':scope?.expanded?'全市场分母；三层拆分（榜内+榜外已追踪+纯未知榜外）；缺失留空':'全市场分母；可行区间中点与贡献端点；缺失留空',multi?'不适用':String($('coverageSkuEnabled').checked),multi||!$('coverageSkuEnabled').checked?'不适用':$('coverageMissingSku').value);}if(key==='coverage'){meta.push('覆盖率榜单口径','SKU约束启用','假定苹果榜外SKU上限','全市场趋势检查启用','趋势容差/pp','连续异常条件');values.push(scope?.expanded?'扩展销量（TOP30+榜外追踪）':'原始排名TOP30',String($('coverageSkuEnabled').checked),$('coverageSkuEnabled').checked?$('coverageMissingSku').value:'未启用',String($('coverageTrendEnabled').checked),$('coverageTrendEnabled').checked?$('coverageTrendTolerance').value:'未启用','连续3个区间冲突的相邻可比周');}if(scope?.expanded){values[3]='不适用';values[4]='不适用';values[5]='expanded';for(let i=6;i<=9;i++)values[i]='不适用';values[10]=fusionVersion;values[12]='expanded';values[13]='';
    if(isGroup&&observedGroups(key))values[16]='当期扩展样本';meta.push('扩展样本来源（所选区间筛选前）');values.push(JSON.stringify(sourceTotals(scope)));}return [[...meta,...headers],...rows.map(r=>[...values,...r])];
  }

  function createResult(topicId,status='empty') {
    return {topicId,status,chart:null,table:null,csv:[],publication:null};
  }

  namespace.researchUI = Object.freeze({ statisticsRows, createResult });
})(window);
