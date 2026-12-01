(function (root) {
  'use strict';
  const namespace = root.SalesResearch;

  function mount({
    $, aggregateBoardBrands, aggregateExpandedBrands, coverageCheckOptions, ensureMarketData,
    fillDualWeeks, fixedTopWeeks, marketModelRecords, numberText, researchTable, syncMarketModelControls, visible,
    market, setChart, setPublication
  }) {
    function renderDualMarketMulti(scope){
      const info=$('dualDataInfo'),notice=$('researchNotice'),groups=window.BrandUtils.groups.filter(g=>g.id!=='other');
      const periods=scope.weeks.map(w=>w.period);
      $('researchDesc').textContent='多周堆叠流向：上下分别为TOP30原始榜单和全市场品牌份额，每周一根柱，相邻有效周以同品牌半透明带连接。不展示变化(pp)列，未绘出的其他品牌仍保留在分母中；缺失周留空且连接中断。';
      if(!market.cache&&!market.error){
        info.textContent='正在读取全市场品牌份额数据…';
        notice.textContent='等待全市场品牌份额数据';
        if(!market.pending)ensureMarketData();
        return;
      }
      const expanded=!!scope.expanded;
      const scopeWeeksByPeriod=new Map((scope.weeks||[]).map(w=>[w.period,w]));
      const topWeeks=aggregateBoardBrands(fixedTopWeeks(scope.weeks,30)),
            topMap=new Map(topWeeks.map(w=>[w.period,w])),
            marketMap=new Map((market.cache||[]).map(m=>[m.week.replace('W','-W'),m]));
      const panels=[
        {key:'top',title:expanded?'扩展样本品牌份额变化':'TOP30 榜单品牌份额变化',subtitle:expanded?'TOP30 + 榜外追踪 · 样本销量占比':'榜单前30名 · 样本销量占比'},
        {key:'market',title:'全市场品牌份额变化',subtitle:'全市场品牌份额'}
      ].map(panel=>{
        const weeks=periods.map(period=>{
          const t=topMap.get(period),m=marketMap.get(period);
          const expAgg=expanded&&panel.key==='top'?aggregateExpandedBrands(scopeWeeksByPeriod.get(period)?.fusion):null;
          const useExp=expanded&&panel.key==='top'&&!!t?.valid&&Number.isFinite(expAgg?.total)&&expAgg.total>0;
          const valid=panel.key==='top'?(expanded?useExp:!!t?.valid&&t.total>0):!!m&&groups.every(g=>Number.isFinite(m.brands[g.id]));
          const reason=valid?'可比较':panel.key==='top'?(t?.status||'没有完整TOP30'):!m?'缺少同周市场份额':'全市场品牌份额不可用';
          const sales=useExp?expAgg.sales:t?.sales,totalVal=useExp?expAgg.total:t?.total;
          return {period,valid,reason,originalCount:panel.key==='top'?t?.originalCount??'':'',
            total:panel.key==='top'&&valid?totalVal:null,
            series:valid?groups.map(g=>({key:g.key,label:g.label,color:g.color,share:panel.key==='top'?100*sales[g.key]/totalVal:m.brands[g.id],
              units:panel.key==='top'?sales[g.key]:null})) :[]};
        });
        return {...panel,weeks};
      });
      const sampleName=expanded?'扩展样本':'TOP30';
      const lines=panels.flatMap(panel=>groups.map(g=>({
        name:(panel.key==='top'?sampleName:'全市场')+' · '+g.label,
        color:g.color,values:panel.weeks.map(w=>w.valid?w.series.find(s=>s.key===g.key).share:null),
        imputed:periods.map(()=>false)
      })));
      const rows=panels.flatMap(panel=>panel.weeks.flatMap(w=>groups.map(g=>{
        const s=w.series.find(v=>v.key===g.key);
        return [panel.key==='top'?(expanded?'扩展样本':'TOP30样本'):'全市场',w.period,w.reason,w.originalCount,g.label,
          numberText(s?.units,4),numberText(s?.share),numberText(w.total,4)];
      })));
      researchTable(['口径','周期','周数据状态','原始榜单实收条数','品牌组',expanded?'品牌扩展样本销量/万台':'品牌TOP30销量/万台','品牌份额/%',expanded?'扩展样本总销量/万台':'TOP30总销量/万台'],rows);
      const topValid=panels[0].weeks.filter(w=>w.valid).length,marketValid=panels[1].weeks.filter(w=>w.valid).length,
            effective=periods.filter((period,i)=>panels.some(panel=>panel.weeks[i].valid));
      info.textContent=periods.length+' 自然周 · '+sampleName+' '+topValid+' 周有效 · 全市场 '+marketValid+' 周有效';
      notice.textContent=info.textContent+'；缺失周不插补；相邻两周有缺失时不连接色带；不显示变化pp列。'+(market.error?'；'+market.error:'');
      if(!effective.length)return;
      const chart={kind:'dualBrandFlowMulti',periods,unit:'%',panels,lines,calendarPeriods:effective,expanded};
      setChart(chart);
      ResearchCharts.renderComposition($('researchChart'),chart,sampleName+'与全市场多周堆叠流向图');
      const note=(expanded?'多周采用扩展样本（TOP30+榜外追踪去重），':'多周固定完整TOP30，')+'六大品牌份额保留各自原始分母；相邻有效周的色带只连接同品牌，不表示销量转移；无变化pp列。';
      setPublication({range:periods[0]+'—'+periods.at(-1),effectivePeriods:effective,
        metricLabel:sampleName+' vs 全市场多周堆叠流向',note,detail:notice.textContent+'；'+note});
      $('researchDesc').textContent+=' '+note;
    }

    function renderDualMarket(scope){
      setPublication(null);
      const info=$('dualDataInfo'),notice=$('researchNotice');
      fillDualWeeks(scope);
      if(!['pair','multi'].includes($('dualView').value))$('dualView').value='pair';
      const multi=$('dualView').value==='multi';
      syncMarketModelControls();visible($('dualBaseWrap'),!multi);visible($('dualCompareWrap'),!multi);
      visible($('dualRangeHint'),multi);
      $('dualRangeHint').textContent='多周模式采用页面上方的统计起始周、结束周，不插补；仅连接相邻两期都有效的同一品牌。缺失周保留空位。';
      if(multi){renderDualMarketMulti(scope);return;}
      const expanded=!!scope.expanded;
      const base=$('dualBase').value,compare=$('dualCompare').value;
      $('researchTitle').textContent='双周品牌市场份额变化贡献';
      $('researchDesc').textContent=expanded?'深蓝柱为TOP30榜内贡献，青绿柱为榜外已追踪（扩展净增量）贡献，浅蓝柱为纯未知榜外贡献，菱形为全市场份额净变化；三段之和等于总变化。贡献按同周全市场规模区间中点计算，区间和方向状态见表；缺失不补零。':'深蓝柱为榜内贡献，浅蓝柱为榜外贡献，菱形为全市场份额净变化；品牌名称下方列出两周全市场份额。贡献按同周全市场规模区间中点计算，区间和方向状态见表；缺失不补零。';
      if(!base||!compare||base===compare){notice.textContent='请选择两个不同的自然周。';info.textContent='须选择两周';return;}
      if(!market.cache&&!market.pending&&!market.error)ensureMarketData();
      const periods=[base,compare],groups=window.BrandUtils.groups.filter(g=>g.id!=='other'),
        topMap=new Map(aggregateBoardBrands(fixedTopWeeks(scope.weeks.filter(w=>periods.includes(w.period)),30)).map(w=>[w.period,w])),
        marketMap=new Map((market.cache||[]).map(m=>[m.week.replace('W','-W'),m]));
      const finite=Number.isFinite,validShare=v=>finite(v)&&v>=0&&v<=100;
      const point=(value,status,low=null,high=null)=>({value,status,low,high});
      let cfg=null,configError='';
      try{cfg=coverageCheckOptions({skuOnly:true});}catch(err){configError=err.message;}
      const modelMap=cfg&&market.cache?new Map(marketModelRecords(scope,cfg).records.map(r=>[r.period,r])):new Map();
      // marketModelRecords already enforces the six-brand lower bounds; verify
      // all six brands have valid data and a positive outside-sales floor here.
      const scenarios=periods.map(period=>{
        const r=modelMap.get(period);
        if(configError)return {period,status:configError};
        if(!cfg?.skuEnabled)return {period,status:'未启用SKU约束'};
        if(!r?.interval)return {period,status:r?.status||'缺少可行市场规模区间'};
        for(const g of groups){
          const s=r.sales?.[g.key],v=r.market?.brands?.[g.id];
          if(!finite(s)||!validShare(v))return {period,status:'品牌份额或榜内销量缺失'};
        }
        if(!finite(r.low)||!finite(r.high)||r.low>r.high+1e-8)return {period,status:'品牌约束与SKU区间无交集'};
        if(r.low<=r.total+1e-8)return {period,status:'榜外总销量下界为零，份额范围不可确定'};
        return {period,status:'条件性估算',low:Math.min(r.low,r.high),high:r.high,center:r.center};
      });
      // Both components use the SAME full-market denominator. Outside is
      // the residual of the observed market share, not the outside-only share.
      function getPoint(key,g,period,i){
        const t=topMap.get(period),r=modelMap.get(period),v=marketMap.get(period)?.brands?.[g.id],sc=scenarios[i];
        if(key==='market')return validShare(v)?point(v,'有效'):point(null,market.error||'缺少全市场品牌份额');
        const s=t?.sales?.[g.key],es=r?.expandedSales?.[g.key];
        if(!finite(sc.center)||!finite(sc.low)||!finite(sc.high)||sc.low<=0)return point(null,sc.status);
        if(!t?.valid||!finite(s)||!validShare(v))return point(null,'缺少完整TOP30或市场份额');
        if((key==='trackedOut'||key==='expTotal')&&!finite(es))return point(null,'缺少扩展样本销量');
        const deltaS=finite(es)?Math.max(0,es-s):0,knownS=finite(es)?Math.max(s,es):s;
        const share=M=>key==='top'?100*s/M:key==='trackedOut'?100*deltaS/M:key==='expTotal'?100*knownS/M:v-100*(expanded&&finite(es)?knownS:s)/M;
        const a=share(sc.low),b=share(sc.high),c=share(sc.center);
        if([a,b,c].some(x=>!finite(x)||x< -1e-7||x>100+1e-7))return point(null,'品牌贡献不可行');
        return point(c,'条件性估算',Math.min(a,b),Math.max(a,b));
      }
      function pair(key,g){
        const [a,b]=periods.map((period,i)=>getPoint(key,g,period,i));
        const delta=finite(a.value)&&finite(b.value)?b.value-a.value:null;
        const low=finite(a.high)&&finite(b.low)?b.low-a.high:null,high=finite(a.low)&&finite(b.high)?b.high-a.low:null;
        const status=delta===null?'不可比较':key==='market'?'有效':low>0?'估算上涨':high<0?'估算下跌':low===0&&high===0?'估算持平':'估算方向不确定';
        return {a,b,delta,low,high,status};
      }
      const contributions=groups.map(g=>{
        const market=pair('market',g),inside=pair('top',g),outside=pair('outside',g);
        const trackedOut=expanded?pair('trackedOut',g):null;
        const expTotal=expanded?pair('expTotal',g):null;
        // Enforce the accounting identity, including the complementary bounds.
        if(expanded&&finite(market.delta)&&finite(inside.delta)&&finite(trackedOut?.delta)&&finite(expTotal?.delta)){
          outside.delta=market.delta-inside.delta-trackedOut.delta;
          outside.low=market.delta-expTotal.high;outside.high=market.delta-expTotal.low;
          outside.status=outside.low>0?'估算上涨':outside.high<0?'估算下跌':outside.low===0&&outside.high===0?'估算持平':'估算方向不确定';
        }else if(!expanded&&finite(market.delta)&&finite(inside.delta)){
          outside.delta=market.delta-inside.delta;
          outside.low=market.delta-inside.high;outside.high=market.delta-inside.low;
          outside.status=outside.low>0?'估算上涨':outside.high<0?'估算下跌':outside.low===0&&outside.high===0?'估算持平':'估算方向不确定';
        }
        return {key:g.key,label:g.label,color:g.color,market,inside,...(expanded?{trackedOut}:{}),outside};
      }).sort((a,b)=>(finite(b.market.delta)?b.market.delta:-Infinity)-(finite(a.market.delta)?a.market.delta:-Infinity));
      const rows=[],lines=[];
      contributions.forEach(g=>{
        const {market,inside,trackedOut,outside}=g;
        const vals=q=>[q.delta,q.low,q.high].map(v=>numberText(v,4));
        rows.push([g.label,base,compare,numberText(market.a.value,4),numberText(market.b.value,4),numberText(market.delta,4),...vals(inside),inside.status,...(expanded?[...vals(trackedOut),trackedOut.status]:[]),...vals(outside),outside.status,market.a.status,market.b.status,...scenarios.flatMap(sc=>[numberText(sc.low,4),numberText(sc.high,4)])]);
        const seriesDefs=expanded?[['top','榜内贡献',inside],['trackedOut','榜外已追踪贡献',trackedOut],['outside','纯未知榜外贡献',outside],['market','全市场份额',market]]:[['top','榜内贡献',inside],['outside','榜外贡献',outside],['market','全市场份额',market]];
        for(const [key,label,q] of seriesDefs){
          lines.push({name:label+' · '+g.label,brand:g.label,panel:key,color:g.color,unit:'%',values:[q.a.value,q.b.value],lower:[q.a.low,q.b.low],upper:[q.a.high,q.b.high],statuses:[q.a.status,q.b.status],delta:q.delta,deltaLow:q.low,deltaHigh:q.high,deltaStatus:q.status,imputed:[false,false]});
        }
      });
      researchTable(['品牌组','基准周','对比周','基准全市场份额/%','对比全市场份额/%','总份额变化/pp','榜内贡献/pp','榜内贡献下界/pp','榜内贡献上界/pp','榜内贡献状态',...(expanded?['榜外已追踪贡献/pp','榜外已追踪贡献下界/pp','榜外已追踪贡献上界/pp','榜外已追踪状态','纯未知榜外贡献/pp','纯未知榜外贡献下界/pp','纯未知榜外贡献上界/pp','纯未知榜外贡献状态']:['榜外贡献/pp','榜外贡献下界/pp','榜外贡献上界/pp','榜外贡献状态']),'基准市场数据状态','对比市场数据状态','基准市场规模下界/万台','基准市场规模上界/万台','对比市场规模下界/万台','对比市场规模上界/万台'],rows);
      const effective=periods.filter((_,i)=>lines.some(l=>finite(l.values[i])));
      const n=contributions.filter(g=>finite(g.inside.delta)&&finite(g.outside.delta)&&(!expanded||finite(g.trackedOut?.delta))).length;
      info.textContent=base+' → '+compare+' · '+(expanded?'三层贡献可分解 ':'贡献可分解 ')+n+'/'+groups.length+' 个品牌';
      const note=expanded?'深蓝为TOP30榜内、青绿为榜外已追踪、浅蓝为纯未知榜外贡献，均以全市场为分母；菱形为总变化。贡献为条件性估算，范围见表，非统计置信区间。':'深蓝为榜内、浅蓝为榜外贡献，均以全市场为分母；菱形为总变化。贡献为条件性估算，范围见表，非统计置信区间。';
      notice.textContent=note+' '+periods.map((period,i)=>period+' '+scenarios[i].status).join('；')+(market.error?'；'+market.error:'');
      if(!effective.length)return;
      const peak=Math.max(0,...contributions.flatMap(g=>{
        const segs=[g.inside.delta,...(expanded?[g.trackedOut?.delta]:[]),g.outside.delta].filter(finite);
        const posSum=segs.reduce((s,v)=>s+(v>0?v:0),0),negSum=segs.reduce((s,v)=>s+(v<0?v:0),0);
        return [g.market.delta,...segs,posSum,negSum];
      }).filter(finite).map(Math.abs));
      const rough=Math.max(1,peak*1.12)/4,power=10**Math.floor(Math.log10(rough)),step=([1,2,2.5,5,10].find(v=>v*power>=rough)||10)*power;
      const scaleMax=Math.max(step,Math.ceil(Math.max(1,peak*1.12)/step)*step);
      const chart={kind:'brandContributionPair',expanded,periods,unit:'%',deltaUnit:'pp',lines,contributions,scaleMax,scaleStep:step,scenarios,marketModel:cfg,modelError:configError,calendarPeriods:effective};
      setChart(chart);
      ResearchCharts.renderComposition($('researchChart'),chart,'双周品牌市场份额变化贡献');
      setPublication({range:base+' → '+compare,effectivePeriods:effective,metricLabel:expanded?'榜内、榜外已追踪与纯未知榜外贡献（pp）':'榜内与榜外贡献及全市场份额变化（pp）',note,detail:info.textContent+'；'+notice.textContent});
    }
    return renderDualMarket;
  }

  namespace.marketCompetition = Object.freeze({ mount });
})(window);
