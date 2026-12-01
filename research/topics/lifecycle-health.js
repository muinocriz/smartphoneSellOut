(function (root) {
  'use strict';
  const namespace = root.SalesResearch;

  function mount({ $, e, visible, numberText, researchTable, renderResearch }) {
    const Product = root.ProductResearch;
    const title = namespace.registry.views.lifecycle;
    const lifecycleSelectedByBucket=new Map();
    function lifecycleThresholds(){
      const num=(id,fallback)=>{const v=Number($(id)?.value);return Number.isFinite(v)&&v>0&&v<=200?v:fallback;};
      return [
        {grade:'S',w4:num('lifecycleSW4',60),w8:num('lifecycleSW8',40),color:'#059669'},
        {grade:'A',w4:num('lifecycleAW4',45),w8:num('lifecycleAW8',30),color:'#2563eb'},
        {grade:'B',w4:num('lifecycleBW4',30),w8:num('lifecycleBW8',20),color:'#d97706'},
        {grade:'C',w4:num('lifecycleCW4',15),w8:num('lifecycleCW8',10),color:'#ea580c'}
      ];
    }
    function lifecycleSettings(){
      const horizon=Number($('lifecycleHorizon')?.value)===4?4:8;
      const view=['quadrant','curve','table'].includes($('lifecycleView')?.value)?$('lifecycleView').value:'quadrant';
      const curveMetric=['index','sales_linear','sales_log'].includes($('lifecycleCurveMetric')?.value)?$('lifecycleCurveMetric').value:'index';
      const showP0=!!$('lifecycleShowP0')?.checked;
      const ratioEnabled=!!$('lifecycleRatioEnabled')?.checked;
      const ratioMinWeek=Number($('lifecycleRatioMinWeek')?.value)===4?4:3;
      const ratioMaxPp=Math.max(5,Math.min(100,Number($('lifecycleRatioMaxWidth')?.value)||25));
      return {horizon,view,curveMetric,showP0,ratioEstimation:{enabled:ratioEnabled,minWeek:ratioMinWeek,maxIntervalPp:ratioMaxPp},thresholds:lifecycleThresholds(),methodologyVersion:Product.LIFECYCLE_METHODOLOGY_VERSION,thresholdVersion:Product.LIFECYCLE_THRESHOLD_VERSION};
    }
    function lifecycleColorMap(eligible){
      const seriesPal={Apple:'#1e3a8a','华为系':'#991b1b','小米系':'#9a3412','OPPO系':'#065f46','vivo系':'#3730a3','荣耀':'#155e75','其他':'#334155'};
      const singlePal={Apple:['#3b82f6','#0ea5e9','#60a5fa'],'华为系':['#ef4444','#f43f5e','#fb7185'],'小米系':['#f97316','#f59e0b','#fb923c'],'OPPO系':['#10b981','#14b8a6','#34d399'],'vivo系':['#6366f1','#8b5cf6','#818cf8'],'荣耀':['#06b6d4','#22d3ee'],'其他':['#64748b','#94a3b8']};
      const seenSingle=new Map(),map=new Map();
      for(const item of eligible){
        const b=seriesPal[item.brand]?item.brand:'其他';
        if(item.isSeries){map.set(item.key,seriesPal[b]);}
        else{
          const idx=seenSingle.get(b)||0;seenSingle.set(b,idx+1);
          const list=singlePal[b];map.set(item.key,list[idx%list.length]);
        }
      }
      return map;
    }
    function compute(scope, catalog, filters, cfg) {
      return Product.evaluateLifecycle(scope,catalog,{
        horizon:cfg.horizon,thresholds:cfg.thresholds,filters,ratioEstimation:cfg.ratioEstimation
      });
    }
    function render(scope, result, cfg){
      const horizon=cfg.horizon;
      visible($('lifecycleCurveWrap'),cfg.view==='curve');
      visible($('lifecycleP0Wrap'),cfg.view==='curve');
      visible($('lifecycleRatioWrap'),!!scope.expanded);
      visible($('lifecycleRatioMinWrap'),!!scope.expanded&&cfg.ratioEstimation.enabled);
      visible($('lifecycleRatioMaxWrap'),!!scope.expanded&&cfg.ratioEstimation.enabled);
      const bucket=(scope.expanded?'expanded':'original')+':W'+horizon+(result.ratioEstimation.enabled?':est'+result.ratioEstimation.minWeek:'');
      let picked=lifecycleSelectedByBucket.get(bucket);
      const eligibleKeys=new Set(result.eligible.map(x=>x.key));
      if(!picked){picked=new Set(eligibleKeys);lifecycleSelectedByBucket.set(bucket,picked);}
      else{
        for(const k of [...picked])if(!eligibleKeys.has(k))picked.delete(k);
      }
      const colorByKey=lifecycleColorMap(result.eligible);
      const list=$('lifecycleModelList');list.replaceChildren();
      $('lifecyclePickerInfo').textContent='合法可选机型（'+picked.size+' / '+result.eligible.length+'）· '+(result.ratioEstimation.enabled?'含约束比例估算（W'+result.ratioEstimation.minWeek+' 起，区间宽 ≤ '+result.ratioEstimation.maxIntervalPp+'pp）':'仅当 W1–W'+horizon+' 全部完整周有效时可选');
      result.eligible.forEach(item=>{
        const color=colorByKey.get(item.key);
        const lbl=document.createElement('label');
        lbl.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 8px;border:1px '+(item.hasEstimated?'dashed':'solid')+' var(--border,#cbd5e1);border-radius:8px;cursor:pointer;font-size:12px';
        const badge=(item.isSeries?'系列 · ':item.hasEstimated?'估 · ':'')+(horizon===8?(item.grade+'级'):(item.retentionW4.toFixed(0)+'%'));
        const dotStyle=item.isSeries?'width:9px;height:9px;border-radius:50%;background:'+color+';box-shadow:0 0 0 2px var(--bg,#fff),0 0 0 3.5px '+color+';flex:none':item.hasEstimated?'width:8px;height:8px;border-radius:50%;background:transparent;border:2px solid '+color+';flex:none':'width:8px;height:8px;border-radius:50%;background:'+color+';flex:none';
        lbl.innerHTML='<span style="display:flex;align-items:center;gap:6px;min-width:0"><input type="checkbox"'+(picked.has(item.key)?' checked':'')+'><span style="'+dotStyle+'"></span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap'+(item.isSeries?';font-weight:600':'')+'">'+e(item.name)+'</span></span><span class="mini" style="flex:none">'+e(badge)+'</span>';
        lbl.querySelector('input').onchange=ev=>{if(ev.target.checked)picked.add(item.key);else picked.delete(item.key);renderResearch();};
        list.append(lbl);
      });
      $('lifecycleSelectAll').onclick=()=>{result.eligible.forEach(x=>picked.add(x.key));renderResearch();};
      $('lifecycleClearAll').onclick=()=>{picked.clear();renderResearch();};
      $('lifecycleExcludedCount').textContent='（'+result.excluded.length+'）';
      const exList=$('lifecycleExcludedList');exList.replaceChildren();
      if(result.excluded.length){
        result.excluded.forEach(ex=>{
          const div=document.createElement('div');
          div.style.cssText='padding:4px 8px;border:1px dashed var(--border,#cbd5e1);border-radius:6px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap';
          div.innerHTML='<span>'+e(ex.name)+'（'+e(ex.detail)+'）</span><span style="opacity:.75">'+e(ex.reason)+'</span>';
          exList.append(div);
        });
      }else exList.textContent='当前范围内无近期未准入候选机型。';

      const chosen=result.eligible.filter(x=>picked.has(x.key));
      $('researchDesc').textContent=(scope.expanded?'扩展样本（精确周增量、累计差分及原始榜单全量估算融合，禁用插补；因不做跨机型加总，单机与合并系列可共存对标）。':'原始榜单全量有效观测（禁用插补）。')+'发售基准取自机型主数据 sale_start_date，以开售后首个完整 7 天 ISO 周为 W1（不含 P0）；仅当 W1–W'+horizon+' 全部完整周有效且 W1 > 0 时准入。'+(horizon===8?'S–D 为栏目自建试行双门槛，保持率与绝对销量规模独立呈现。':'W4 初评模式仅展示初期保持率 W4/W1，不输出 W8 正式 S–D 等级。');
      const notice=$('researchNotice');
      if(!result.eligible.length){notice.textContent='当前数据源与筛选条件下没有满足 W1–W'+horizon+' 全量有效的机型，可切换数据源或查看下方未准入诊断。';return;}
      if(!chosen.length){notice.textContent='请在上方勾选至少一款合法可选机型。';return;}

      const headers=horizon===8
        ?['机型 / 系列','开售日','W1 (万台)','W4 (万台)','W8 (万台)','W1–W8 累计 (万台)','W4/W1 (%)','W8/W1 (%)','W8/W4 (%)','3周平滑 (%)','试行评级与走势','峰值周','P0 参考']
        :['机型 / 系列','开售日','W1 (万台)','W4 (万台)','已完周数','W1–W4 累计 (万台)','W4/W1 (%)','峰值周','P0 参考'];
      const rows=chosen.map(item=>{
        const p0Text=item.p0Days?(item.p0&&Number.isFinite(item.p0.value)?item.p0Days+'天 / '+numberText(item.p0.value,2)+'万':item.p0Days+'天 / 无观测'):'无 P0';
        const r4Text=numberText(item.retentionW4,1)+(item.hasEstimated?' ['+numberText(item.r4Lo,1)+'–'+numberText(item.r4Hi,1)+']':'');
        const estTag=item.hasEstimated?'（估 '+item.estimatedWeeks.join(',')+'）':'';
        if(horizon===8){
          const r8Text=numberText(item.retentionW8,1)+(item.hasEstimated&&item.r8Lo!=null?' ['+numberText(item.r8Lo,1)+'–'+numberText(item.r8Hi,1)+']':'');
          return [item.name+estTag,item.saleDate,numberText(item.w1,2),numberText(item.w4,2),numberText(item.w8,2),numberText(item.sumW1ToW8,2),r4Text,r8Text,numberText(item.lateRetention,1),numberText(item.smoothedRetention,1),item.grade+'级 · '+(item.trend||'—')+(item.hasEstimated?' (含估算)':''),'W'+item.peakWeek+' ('+numberText(item.peakValue,2)+'万)',p0Text];
        }
        return [item.name+estTag,item.saleDate,numberText(item.w1,2),numberText(item.w4,2),item.completedWeeks+'周',numberText(item.sumW1ToW4,2),r4Text,'W'+item.peakWeek+' ('+numberText(item.peakValue,2)+'万)',p0Text];
      });
      researchTable(headers,rows);
      const allCalendarPeriods=[...new Set(chosen.flatMap(x=>x.weekly.map(pt=>pt.period)))].sort();
      const publicationInfo={
        horizon,view:cfg.view,range:result.range,effectivePeriods:allCalendarPeriods,
        metricLabel:horizon===8?(cfg.view==='quadrant'?'W4 × W8 保持率分级象限':cfg.view==='curve'?(cfg.curveMetric==='index'?'W1–W8 保持率指数（W1=100%）':'W1–W8 周销量趋势'):'W1–W4–W8 健康度指标表'):(cfg.view==='curve'?'W1–W4 初期走势曲线':'W4/W1 初期保持率初评'),
        detail:'数据源：'+(scope.expanded?'扩展样本':'原始榜单全量')+'；观察期：W1–W'+horizon+' 全量有效；入选 '+chosen.length+' / '+result.eligible.length+' 款（排除 '+result.excluded.length+' 款）',
        note:horizon===8?'仅纳入 W1–W8 全部完整周有效样本；S–D 为试行双门槛，非行业标准':'W4 初评模式仅含 W1–W4 全量有效样本，不出 W8 正式评级'
      };

      let chart=null;
      if(cfg.view==='quadrant'){
        if(horizon===8){
          chart={
            kind:'lifecycleQuadrant',axis:'lifecycle',unit:'%',
            periods:chosen.map(x=>x.name),calendarPeriods:allCalendarPeriods,
            thresholds:cfg.thresholds,
            lifecyclePoints:chosen.map(x=>({key:x.key,name:x.name,isSeries:!!x.isSeries,hasEstimated:!!x.hasEstimated,color:colorByKey.get(x.key),saleDate:x.saleDate,w1:x.w1,w4:x.w4,w8:x.w8,sum8:x.sumW1ToW8,r4:x.retentionW4,r8:x.retentionW8,r4Lo:x.r4Lo,r4Hi:x.r4Hi,r8Lo:x.r8Lo,r8Hi:x.r8Hi,late:x.lateRetention,smooth:x.smoothedRetention,grade:x.grade,trend:x.trend,peakWeek:x.peakWeek,p0Days:x.p0Days})),
            lines:[
              {name:'W4/W1 (%)',color:'#2563eb',values:chosen.map(x=>x.retentionW4),imputed:chosen.map(x=>!!x.hasEstimated)},
              {name:'W8/W1 (%)',color:'#059669',values:chosen.map(x=>x.retentionW8),imputed:chosen.map(x=>!!x.hasEstimated)}
            ]
          };
          ResearchCharts.renderComposition($('researchChart'),chart,title);
        }else{
          chart={
            kind:'bars',axis:'lifecycle',unit:'%',baseline:100,
            periods:chosen.map(x=>x.name),calendarPeriods:allCalendarPeriods,
            lines:[{name:'W4/W1 初期保持率 (%)',color:'#2563eb',barColors:chosen.map(x=>colorByKey.get(x.key)),barHatched:chosen.map(x=>!!x.isSeries),barEstimated:chosen.map(x=>!!x.hasEstimated),barBounds:chosen.map(x=>x.hasEstimated?[x.r4Lo,x.r4Hi]:null),values:chosen.map(x=>x.retentionW4),imputed:chosen.map(x=>!!x.hasEstimated)}]
          };
          ResearchCharts.renderComposition($('researchChart'),chart,title);
        }
      }else if(cfg.view==='curve'){
        const xKeys=cfg.showP0?[0,...Array.from({length:horizon},(_,i)=>i+1)]:Array.from({length:horizon},(_,i)=>i+1);
        const isIndex=cfg.curveMetric==='index',isLog=cfg.curveMetric==='sales_log';
        chart={
          axis:'lifecycle',
          periods:xKeys.map(k=>k===0?'P0':'W'+k),
          calendarPeriods:allCalendarPeriods,
          unit:isIndex?'%':'万台',
          logY:isLog,
          lines:chosen.map(x=>{
            const byK=new Map(x.weekly.map(pt=>[pt.index,pt]));
            return {
              name:x.name+(x.isSeries?' [系列]':x.hasEstimated?' (估)':'')+(horizon===8?' ('+x.grade+')':''),
              color:colorByKey.get(x.key),
              marker:x.isSeries?'diamond':'circle',
              values:xKeys.map(k=>{
                if(k===0)return x.p0&&Number.isFinite(x.p0.value)?(isIndex?100*x.p0.value/x.w1:x.p0.value):null;
                const v=byK.get(k)?.value??null;
                return v==null?null:(isIndex?100*v/x.w1:v);
              }),
              imputed:xKeys.map(k=>k===0||!!byK.get(k)?.estimated),
              sourcePeriods:xKeys.map(k=>k===0?(x.p0?.period||''):(byK.get(k)?.period||''))
            };
          })
        };
        ResearchCharts.svgLine($('researchChart'),$('researchLegend'),chart,title);
      }
      notice.textContent='共 '+chosen.length+' 款机型通过 W1–W'+horizon+' 全量有效校验（'+result.range+'）；未满足全部完整周有效的 '+result.excluded.length+' 款已拦截并列于诊断区。';
      return { chart, publicationInfo };
    }
    return Object.freeze({ readSettings: lifecycleSettings, compute, render });
  }

  namespace.lifecycle = Object.freeze({ mount });
})(window);
