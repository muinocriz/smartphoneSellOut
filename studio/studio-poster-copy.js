(function (root) {
  'use strict';
  const namespace = root.SalesResearch;


  const publicResearchHeadings={
   model:['机型销量趋势','重点机型销量走势'],
   generation:['新旧机型销量对比','两代合计周销量与新代替代率'],
   structure:['产品结构分析','不同产品类型的销量表现'],
   tier:['同档代际对比','同价位新旧机型销量比较'],
   lifecycle:['W1–W4–W8 生命周期健康度','上市后销量保持率与双维度试行评级'],
   tail:['长尾韧性分析','哪些老机型仍保持榜单活跃？'],
   flow:['榜单流动分析','哪些机型进入或退出榜单？'],
   brand:['榜单品牌结构与集中度','各品牌上榜表现与集中度'],
   dual:['榜内与全市场品牌对比','品牌份额与增长来源'],
   coverage:['市场覆盖率与销量分层','市场规模及销量分层'],
   price:['价格带竞争分析','不同首发价位的销量表现'],
   position:['品牌产品定位分析','各品牌首发价位与销量分布'],
   chip:['芯片平台竞争分析','不同芯片平台的上榜表现'],
   age:['新老代际结构分析','新旧代际销量占比'],
   cross:['多维产品竞争分析','不同产品属性的销量分布']
  };

  function researchPosterTitleLimit(key){return ['coverage','dual'].includes(key)?11:null;}

  function publicResearchTag(s){
   let tag=String(s.range||'').replace(/\s*→\s*/g,' vs ').replace(/（完整销售周）/g,' · 上市后周次').trim();
   if(!tag)return '';
   if(['coverage','dual'].includes(s.key)&&s.chart?.kind!=='brandCompetitionHeatmap'&&!tag.includes('TOP30'))tag+=' · TOP30';
   if(s.config?.sampleMode==='expanded')tag+=' · 扩展样本';
   return tag;
  }

  function publicResearchChartNote(s){
   const key=s.key,kind=s.chart?.kind||'',imputed=!!s.chart?.imputed;
   if(s.config?.sampleMode==='expanded'){const details={generation:'替代率为新代销量占两代合计比例，不代表实际换机',tier:'仅比较所选统计范围，缺失不等于零',lifecycle:'扩展样本全量有效准入；S–D 为试行保持力门槛，非行业标准',price:'价格按正式首发价归类；合计项无法归类时保留未知',position:'销量加权首发价并非成交均价',chip:'跨芯片类别合计项保留未知',age:'按正式开售时间划分；未知年龄不强行归类',cross:'合计项不拆分；跨类别保留未知',brand:'占比以扩展样本为分母；色带不代表销量迁移',structure:'只统计所选样本，不代表市场份额',model:kind==='trackerBoth'?'销量采用扩展样本；排名仍为原始榜单':'缺失不等于零；合计项不拆分'};return details[key]||'扩展样本，非全市场';}
   if(key==='model'){
    if(kind==='trackerRank'||kind==='trackerMatrix')return '未上榜不代表停销；排名仅代表当前榜单';
    if(kind==='trackerBoth')return '销量为估算值；榜单排名并非全市场排名';
    if(imputed)return '空心点代表补充估算，不能当作实测销量';
    return '';
   }
   if(key==='generation')return kind==='generationDualAxis'?'替代率为新代周销量占比，不代表实际换机'+(imputed?'\n浅色柱及折线虚线段含插补':''):'两代机型销量变化不等于用户实际换机';
   if(key==='lifecycle')return s.config?.topic?.horizon===4?'W4 初评模式仅含 W1–W4 全量有效样本，不出 W8 正式评级':'仅纳入 W1–W8 全量有效样本；S–D 为试行保持力门槛，非行业标准';
   if(key==='tail')return s.chart?.tail?'周均销量只计近期实际入榜周；未上榜不代表停销或零销量':'未出现在榜单中不代表机型已停销';
   if(key==='flow')return '进入或退出榜单，不等于上市或停销';
   if(key==='brand'&&['brandStack','brandRibbon'].includes(kind))return '浅色连接仅表示同品牌份额变化，不代表销量转移';
   if(key==='dual')return kind==='dualBrandShareComparison'?'空心点、虚线及细横线为榜外条件性估算及范围；三列分母不同':kind==='brandCompetitionHeatmap'?'全市场份额较区间内相邻前周变化（pp）；缺失不补零':kind==='brandGrowth'?'榜外、总销量变化为模型情景；区间跨零时方向不确定':'上下图统计范围不同；色带仅连接同一品牌';
   if(key==='coverage'){
    if(kind==='coverageLayers')return s.chart?.skuEnabled?'紫线为市场总销量情景中点；下图榜外为推导值':'紫线仅为市场下界；无上界时不绘制分层';
    if(kind==='coverageTrend')return s.chart?.skuEnabled?
     '紫线是情景区间中点；浅色带是市场总销量估算范围':
     '紫线仅为市场总销量下界，不能视作完整市场销量';
    return '市场规模和覆盖率均为条件性估算';
   }
   if(key==='price')return '价格按首发起售价划分，并非实际成交价';
   if(key==='position')return '价格为首发价，不代表实际成交均价';
   if(key==='age')return '代际年龄按同代最早正式开售日计算，后发型号不重置';
   if(key==='tier')return '只对比所选机型，不代表同价位全部产品';
   if(key==='cross')return '仅比较所选产品属性及入榜机型';
   if(imputed)return '空心点代表补充估算，不能当作实测销量';
   return '';
  }

  function publicResearchCopy(s){
   const names=publicResearchHeadings[s.key]||[s.title,s.subtitle],tagLabel=publicResearchTag(s);
   let title=names[0],subtitle=names[1];
   if(s.key==='model'){
    const kind=s.chart?.kind;
    if(kind==='trackerRank'||kind==='trackerMatrix'){title='机型榜单排名走势';subtitle='重点机型在榜单中的排名变化';}
    else if(kind==='trackerBoth'){title='机型销量与榜单排名';subtitle='销量与排名一起看';}
    else if(s.chart?.axis==='lifecycle')subtitle='上市后各周销量变化';
   }
   if(s.key==='lifecycle'&&s.config?.topic?.horizon===4){title='W1–W4 生命周期初评';subtitle='新品初期销量保持率观察（W4/W1）';}
   if(s.key==='tail'&&s.chart?.tail)subtitle='上市年龄与近期销售活跃度';
   if(s.key==='dual'&&s.chart?.kind==='brandContributionPair'){title='双周品牌份额贡献';}
   if(s.key==='dual'&&s.chart?.kind==='dualBrandShareComparison'){title='双周品牌市场份额对比';subtitle='榜内、榜外估算与全市场份额及变化（pp）';}
   if(s.key==='dual'&&s.chart?.kind==='brandCompetitionHeatmap'){title='品牌竞争表现热力图';subtitle='六大母品牌全市场份额环比变化（pp）';}
   if(s.key==='dual'&&s.chart?.kind==='brandGrowth'){title='品牌销量增长贡献分解';subtitle='六大母品牌榜内与榜外环比变化';}
   if(s.key==='coverage'){
    const view=s.config?.topic?.view;
    if(view==='coverage')subtitle='TOP30样本销量占整体市场多少？';
    else if(view==='mom')subtitle='市场环比变化对比';
    else if(view==='gap')subtitle='市场环比走势差异';
   }
   const cross=['dual','coverage'].includes(s.key)||s.chart?.kind==='brandCompetitionHeatmap';
   if(s.config?.sampleMode==='expanded'){
    if(s.key==='brand'){title='品牌销量结构与集中度';subtitle='扩展样本中的品牌销量表现';}
    if(s.key==='chip')subtitle='不同芯片平台的样本销量表现';
   }
   const disclaimer=(cross?namespace.studioContext.studioCopyConfig?.salesEstimator.crossMarketDisclaimer:namespace.studioContext.studioCopyConfig?.salesEstimator.disclaimer)??'';
   return {title,subtitle,tagLabel,chartNote:publicResearchChartNote(s),disclaimer};
  }

  function defaultPosterTag(o){
   if(o.d.archiveRows)return String(o.d.label||'').replace(/（实收(\d+)条）/g,' · 实收$1条');
   if(!o.models.length)return '';
   const filename=String(o.d.label||'').replace(/\.(?:png|jpe?g|webp)$/i,'').trim();
   // An upload filename without a recognizable period is not a useful public label.
   return /(?:20\d{2}[-/]?W\d{1,2}|\d{1,2}月\d{1,2}日|第\d{1,2}周|W\d{1,2})/i.test(filename)?filename:'本期入榜样本';
  }

  function researchNoteDefaults(s){
   const publicCopy=publicResearchCopy(s);
   return {chartNote:publicCopy.chartNote,disclaimer:publicCopy.disclaimer};
  }

  function posterCopyDefaults(type,o){
   if(namespace.studioContext.isResearchTemplate(type)&&namespace.studioContext.socialResearchSnapshot)return {
    ...publicResearchCopy(namespace.studioContext.socialResearchSnapshot),markLeft:'',markRight:''
   };
   const hd=posterHeading(type);
   return {title:hd.title,subtitle:hd.sub,tagLabel:defaultPosterTag(o),markLeft:'',markRight:'',
    disclaimer:namespace.studioContext.studioCopyConfig?.salesEstimator.disclaimer??''};
  }

  function syncPosterCopyUI(type,o,force=false){
   const defs=posterCopyDefaults(type,o);
   const limit=namespace.studioContext.isResearchTemplate(type)?researchPosterTitleLimit(namespace.studioContext.socialResearchSnapshot?.key):null;
   const titleInput=$('copyTitle');
   if(limit===null)titleInput.removeAttribute('maxlength');else titleInput.maxLength=limit;
   const bind={title:'copyTitle',subtitle:'copySubtitle',tagLabel:'copyTagLabel',markLeft:'copyMarkLeft',markRight:'copyMarkRight',disclaimer:'copyDisclaimer',chartNote:'copyChartNote',chartHeader:'copyChartHeader',chartSubheader:'copyChartSubheader'};
   for(const [key,id] of Object.entries(bind)){
    if(force||!namespace.studioContext.socialCopyDirty[key])namespace.studioContext.socialCopyState[key]=defs[key]??'';
    if(key==='title'&&limit!==null&&namespace.studioContext.socialCopyState.title.length>limit){
     namespace.studioContext.socialCopyState.title=Array.from(namespace.studioContext.socialCopyState.title).slice(0,limit).join('');
    }
    const input=$(id);
    if(input&&input.value!==namespace.studioContext.socialCopyState[key])input.value=namespace.studioContext.socialCopyState[key];
   }
  }

  function getPosterCopy(type,o){const defs=posterCopyDefaults(type,o);const copy={title:namespace.studioContext.socialCopyDirty.title?namespace.studioContext.socialCopyState.title:defs.title,subtitle:namespace.studioContext.socialCopyDirty.subtitle?namespace.studioContext.socialCopyState.subtitle:defs.subtitle,tagLabel:namespace.studioContext.socialCopyDirty.tagLabel?namespace.studioContext.socialCopyState.tagLabel:defs.tagLabel,markLeft:namespace.studioContext.socialCopyDirty.markLeft?namespace.studioContext.socialCopyState.markLeft:defs.markLeft,markRight:namespace.studioContext.socialCopyDirty.markRight?namespace.studioContext.socialCopyState.markRight:defs.markRight,disclaimer:namespace.studioContext.socialCopyDirty.disclaimer?namespace.studioContext.socialCopyState.disclaimer:defs.disclaimer};for(const k of ['chartNote'])copy[k]=namespace.studioContext.socialCopyDirty[k]?namespace.studioContext.socialCopyState[k]:(defs[k]??'');return copy;}

  function resetPosterCopy(force=false){if(namespace.studioContext.researchStudioActive()){for(const k of namespace.studioContext.researchContentFields)namespace.studioContext.socialCopyDirty[k]=false;syncPosterCopyUI(namespace.studioContext.socialState.template,namespace.studioContext.socialData());if(!force)namespace.studioContext.updateSocial();return;}for(const k of Object.keys(namespace.studioContext.socialCopyDirty))namespace.studioContext.socialCopyDirty[k]=false;const o=namespace.studioContext.socialData();syncPosterCopyUI(namespace.studioContext.socialState.template,o,true);if(!force)namespace.studioContext.updateSocial()}

  namespace.studioPosterCopy = Object.freeze({
    publicResearchHeadings, researchPosterTitleLimit, publicResearchTag, publicResearchChartNote, publicResearchCopy,
    defaultPosterTag, researchNoteDefaults, posterCopyDefaults, syncPosterCopyUI, getPosterCopy,
    resetPosterCopy
  });
})(window);
