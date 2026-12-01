(function (root) {
  'use strict';
  const namespace = root.SalesResearch || (root.SalesResearch = {});

  function create({ Iso, lifecycle, matches, value, validPrice }) {
    const LIFECYCLE_METHODOLOGY_VERSION='lifecycle-w1w4w8-v1';
    const LIFECYCLE_THRESHOLD_VERSION='trial-2026-v1';
    const LIFECYCLE_DEFAULT_THRESHOLDS=Object.freeze([
     {grade:'S',w4:60,w8:40,color:'#059669'},
     {grade:'A',w4:45,w8:30,color:'#2563eb'},
     {grade:'B',w4:30,w8:20,color:'#d97706'},
     {grade:'C',w4:15,w8:10,color:'#ea580c'}
    ].map(Object.freeze));
    function classifyLifecycleGrade(r4,r8,thresholds=LIFECYCLE_DEFAULT_THRESHOLDS){
     if(!Number.isFinite(r4)||!Number.isFinite(r8))return null;
     for(const t of thresholds)if(r4>=t.w4&&r8>=t.w8)return t.grade;
     return 'D';
    }
    function classifyLifecycleTrend(late){
     if(!Number.isFinite(late))return null;
     if(late>=120)return '持续放量型';
     if(late>=85)return '稳定销售型';
     if(late>=50)return '正常回落型';
     return '快速衰减型';
    }
    function evaluateLifecycle(scope,masterCatalog,options={}){
     const horizon=Number(options.horizon)===4?4:8;
     const thresholds=Array.isArray(options.thresholds)&&options.thresholds.length?options.thresholds:LIFECYCLE_DEFAULT_THRESHOLDS;
     const filters=options.filters||{};
     const ratioOpt=options.ratioEstimation||{};
     const ratioEnabled=!!(scope?.expanded&&ratioOpt.enabled);
     const ratioMinWeek=Number(ratioOpt.minWeek)===4?4:3;
     const ratioMaxPp=Number.isFinite(Number(ratioOpt.maxIntervalPp))&&Number(ratioOpt.maxIntervalPp)>0?Number(ratioOpt.maxIntervalPp):25;
     const weeks=scope?.weeks||[];
     const empty={eligible:[],excluded:[],horizon,thresholds,ratioEstimation:{enabled:ratioEnabled,minWeek:ratioMinWeek,maxIntervalPp:ratioMaxPp},methodologyVersion:LIFECYCLE_METHODOLOGY_VERSION,thresholdVersion:LIFECYCLE_THRESHOLD_VERSION,expanded:!!scope?.expanded,range:''};
     if(!weeks.length)return empty;
     const col=root.SalesSeries.col,lastWeekEnd=root.SalesSeries.parseDate(weeks.at(-1).end);
     const coverageKey=ids=>ids.length===1?ids[0]:'coverage:'+JSON.stringify([...ids].sort());
     const sourceRank=src=>src==='input_weekly'?0:src==='tracked_delta'?1:2;
     const candidates=new Map();
     const detailsByWeek=new Map();
     const ratioEstimates=new Map(); // key -> Map(ageIndex -> {index,period,value,lo,hi,source,rank,estimated})
     if(scope.expanded){
      for(const m of (scope.allModels||scope.models||[])){
       candidates.set(m.key,{key:m.key,name:m.name,master:masterCatalog?.get(m.key)||m.master||null,member_ids:m.member_ids||null});
      }
      // Lifecycle comparison evaluates each item independently (no cross-item summing),
      // so single-model observations skipped by aggregate deduplication can coexist with combined series.
      for(const w of weeks){
       const dmap=new Map();
       for(const e of (w.fusion?.details||[])){
        if(!Array.isArray(e.member_ids)||!e.member_ids.length||!Number.isFinite(e.value_wan)||e.value_wan<0)continue;
        const k=coverageKey(e.member_ids),prior=dmap.get(k);
        if(!prior||sourceRank(e.source)<sourceRank(prior.source))dmap.set(k,e);
        if(!candidates.has(k)){
         const single=e.member_ids.length===1?masterCatalog?.get(e.member_ids[0])||null:null;
         candidates.set(k,{key:k,name:single?.model_name||e.label,master:single,member_ids:[...e.member_ids]});
        }
       }
       detailsByWeek.set(w.period,dmap);
       for(const [k,r] of (w.map||[])){
        if(!candidates.has(k)){
         const m=masterCatalog?.get(k)||null;
         candidates.set(k,{key:k,name:m?.model_name||r[col.model],master:m,member_ids:m?[m.model_id]:null});
        }
       }
      }
      // Optional constrained ratio estimation: uses exact combined-series total + TOP30 cutoff + latest observed share.
      if(ratioEnabled&&masterCatalog){
       for(const ser of (scope.allModels||scope.models||[])){
        if(!Array.isArray(ser.member_ids)||ser.member_ids.length<2||!ser.master?.sale_start_date)continue;
        const members=ser.member_ids.map(id=>masterCatalog.get(id)).filter(Boolean);
        if(members.length!==ser.member_ids.length)continue;
        const lastShare=new Map();
        const byAge=[];
        for(const w of weeks){
         const age=lifecycle(ser.master,w);if(!age)continue;
         const total=w.salesMap?.get(ser.key)?.value_wan;
         const cutoff=Number.isFinite(w.cutoff)?w.cutoff:null;
         const obs=new Map();
         for(const m of members){
          const e=w.salesMap?.get(m.model_id)||detailsByWeek.get(w.period)?.get(m.model_id)||null;
          const r=w.map?.get(m.model_id);
          let val=null;
          if(e&&Number.isFinite(e.value_wan)&&e.value_wan>=0)val=e.value_wan;
          else if(r&&String(r[col.estimated_wan]).trim()!==''&&Number.isFinite(Number(r[col.estimated_wan]))&&Number(r[col.estimated_wan])>=0)val=Number(r[col.estimated_wan]);
          obs.set(m.model_id,val);
         }
         byAge.push({k:age.index,period:w.period,total:Number.isFinite(total)&&total>=0?total:null,cutoff,obs});
        }
        byAge.sort((a,b)=>a.k-b.k);
        for(const row of byAge){
         const known=members.filter(m=>row.obs.get(m.model_id)!=null);
         const missing=members.filter(m=>row.obs.get(m.model_id)==null);
         if(missing.length===0){
          const sumObs=known.reduce((s,m)=>s+row.obs.get(m.model_id),0);
          if(sumObs>0)known.forEach(m=>lastShare.set(m.model_id,row.obs.get(m.model_id)/sumObs));
         }else if(row.total!==null&&row.total>0){
          known.forEach(m=>lastShare.set(m.model_id,Math.min(1,row.obs.get(m.model_id)/row.total)));
         }
         if(row.k<ratioMinWeek||!missing.length||row.total===null||row.cutoff===null)continue;
         if(!missing.every(m=>lastShare.has(m.model_id)))continue;
         const knownSum=known.reduce((s,m)=>s+row.obs.get(m.model_id),0);
         const rem=Math.max(0,row.total-knownSum);
         const shareSum=missing.reduce((s,m)=>s+lastShare.get(m.model_id),0);
         for(const m of missing){
          const rawEst=shareSum>0?rem*(lastShare.get(m.model_id)/shareSum):rem/missing.length;
          const hi=Math.min(row.cutoff,rem);
          const lo=Math.max(0,rem-(missing.length-1)*row.cutoff);
          const val=Math.max(lo,Math.min(hi,rawEst));
          if(!ratioEstimates.has(m.model_id))ratioEstimates.set(m.model_id,new Map());
          ratioEstimates.get(m.model_id).set(row.k,{index:row.k,period:row.period,value:val,lo,hi,source:'series_ratio_est',rank:null,estimated:true});
         }
        }
       }
      }
     }else{
      for(const w of weeks){
       for(const [k,r] of (w.map||[])){
        if(!candidates.has(k)){
         const m=masterCatalog?.get(k)||null;
         candidates.set(k,{key:k,name:m?.model_name||r[col.model],master:m,member_ids:m?[m.model_id]:null});
        }
       }
      }
     }
     const eligible=[],excluded=[];
     for(const cand of candidates.values()){
      const masterModel=cand.master;
      if(Object.keys(filters).length&&!matches(masterModel,filters))continue;
      const saleDate=masterModel?.sale_start_date||null;
      let appeared=false;
      for(const w of weeks){
       if(scope.expanded?(w.salesMap?.has(cand.key)||detailsByWeek.get(w.period)?.has(cand.key)||w.map?.has(cand.key)):w.map?.has(cand.key)){appeared=true;break;}
      }
      if(!appeared)continue;
      if(!saleDate){
       let reason='NO_SALE_START_DATE',detail='Model 数据库缺少合法开售日';
       if(Array.isArray(cand.member_ids)&&cand.member_ids.length>1&&masterCatalog){
        const dates=[...new Set(cand.member_ids.map(id=>masterCatalog.get(id)?.sale_start_date).filter(Boolean))];
        if(dates.length>1){reason='MIXED_MEMBER_LAUNCH_DATES';detail='合并系列成员开售日不一致（'+dates.sort().join(' / ')+'）';}
       }
       excluded.push({key:cand.key,name:cand.name,brand:value(masterModel,'brand_group'),saleDate:'',reason,detail,completedWeeks:null});
       continue;
      }
      const parts=saleDate.split('-').map(Number),pw=Iso.partialWeek(parts),p0Days=pw?pw.days:0,w1Monday=Iso.firstFullWeekMonday(parts);
      if(w1Monday===null){
       excluded.push({key:cand.key,name:cand.name,brand:value(masterModel,'brand_group'),saleDate,reason:'NO_SALE_START_DATE',detail:'开售日期无法解析为有效 ISO 周',completedWeeks:null});
       continue;
      }
      let completedWeeks=0;
      for(let k=1;k<=200;k++){
       if(w1Monday+(k*7-1)*Iso.DAY<=lastWeekEnd)completedWeeks=k;
       else break;
      }
      const byWeek=new Map();let p0=null;
      for(const w of weeks){
       const age=lifecycle(masterModel,w);if(!age)continue;
       let val=null,src=null,rank=null;
       if(scope.expanded){
        const e=w.salesMap?.get(cand.key)||detailsByWeek.get(w.period)?.get(cand.key)||null;
        const r=w.map?.get(cand.key);
        if(r&&Number.isFinite(Number(r[col.rank])))rank=Number(r[col.rank]);
        if(e&&Number.isFinite(e.value_wan)&&e.value_wan>=0){val=e.value_wan;src=e.source||'expanded';}
        else if(r&&String(r[col.estimated_wan]).trim()!==''&&Number.isFinite(Number(r[col.estimated_wan]))&&Number(r[col.estimated_wan])>=0){
         val=Number(r[col.estimated_wan]);src='rank_estimate';
        }
       }else{
        const r=w.map?.get(cand.key);
        if(r&&String(r[col.estimated_wan]).trim()!==''&&Number.isFinite(Number(r[col.estimated_wan]))&&Number(r[col.estimated_wan])>=0){
         val=Number(r[col.estimated_wan]);src='rank_estimate';rank=Number.isFinite(Number(r[col.rank]))?Number(r[col.rank]):null;
        }
       }
       if(age.partial){p0={period:w.period,value:val,source:src,rank,days:p0Days};}
       else if(val!==null){byWeek.set(age.index,{index:age.index,period:w.period,value:val,lo:val,hi:val,source:src,rank,estimated:false});}
       else if(ratioEnabled&&ratioEstimates.get(cand.key)?.has(age.index)){byWeek.set(age.index,ratioEstimates.get(cand.key).get(age.index));}
      }
      // Only report recently launched or partially observed models in the excluded diagnostic list.
      const recentCandidate=byWeek.has(1)||completedWeeks<=Math.max(20,horizon+8);
      if(completedWeeks<horizon){
       if(recentCandidate)excluded.push({key:cand.key,name:cand.name,brand:value(masterModel,'brand_group'),saleDate,reason:'OBSERVING_UNDER_HORIZON',detail:'已上市完成 '+completedWeeks+' 周，未满 W'+horizon,completedWeeks});
       continue;
      }
      const missing=[];
      for(let k=1;k<=horizon;k++)if(!byWeek.has(k))missing.push('W'+k);
      if(missing.length){
       if(recentCandidate)excluded.push({key:cand.key,name:cand.name,brand:value(masterModel,'brand_group'),saleDate,reason:'MISSING_REQUIRED_WEEKS',detail:'缺 '+missing.join('、'),completedWeeks});
       continue;
      }
      const w1=byWeek.get(1).value;
      if(!(w1>0)){
       excluded.push({key:cand.key,name:cand.name,brand:value(masterModel,'brand_group'),saleDate,reason:'INVALID_BASE_W1',detail:'W1 周销量须大于 0',completedWeeks});
       continue;
      }
      const pt4=byWeek.get(4),pt8=horizon===8?byWeek.get(8):null;
      const w4=pt4.value,w8=pt8?pt8.value:null;
      const retentionW4=100*w4/w1,retentionW8=horizon===8?100*w8/w1:null,lateRetention=horizon===8&&w4>0?100*w8/w4:null;
      const r4Lo=100*pt4.lo/w1,r4Hi=100*pt4.hi/w1;
      const r8Lo=pt8?100*pt8.lo/w1:null,r8Hi=pt8?100*pt8.hi/w1:null;
      const estWeeks=[];
      for(let k=1;k<=horizon;k++)if(byWeek.get(k).estimated)estWeeks.push('W'+k);
      const hasEstimated=estWeeks.length>0;
      if(hasEstimated){
       const w4Span=r4Hi-r4Lo,w8Span=pt8?(r8Hi-r8Lo):0;
       if(w4Span>ratioMaxPp||w8Span>ratioMaxPp){
        const worst=w8Span>w4Span?('W8 区间宽 '+w8Span.toFixed(1)+'pp'):('W4 区间宽 '+w4Span.toFixed(1)+'pp');
        excluded.push({key:cand.key,name:cand.name,brand:value(masterModel,'brand_group'),saleDate,reason:'WIDE_ESTIMATION_INTERVAL',detail:'约束比例估算不确定度过高（'+worst+' > '+ratioMaxPp+'pp）',completedWeeks});
        continue;
       }
      }
      let sumW1ToW4=0,sumW1ToW8=horizon===8?0:null,peakWeek=1,peakValue=w1;
      const weekly=[];
      for(let k=1;k<=horizon;k++){
       const pt=byWeek.get(k);weekly.push(pt);
       if(k<=4)sumW1ToW4+=pt.value;
       if(horizon===8)sumW1ToW8+=pt.value;
       if(pt.value>peakValue){peakValue=pt.value;peakWeek=k;}
      }
      let smoothedRetention=null;
      if(horizon===8){
       const den=byWeek.get(3).value+byWeek.get(4).value+byWeek.get(5).value;
       const num=byWeek.get(6).value+byWeek.get(7).value+byWeek.get(8).value;
       if(den>0)smoothedRetention=100*num/den;
      }
      const grade=horizon===8?classifyLifecycleGrade(retentionW4,retentionW8,thresholds):null;
      const trend=horizon===8?classifyLifecycleTrend(lateRetention):null;
      const isSeries=Array.isArray(cand.member_ids)&&cand.member_ids.length>1;
      eligible.push({
       key:cand.key,name:cand.name,brand:value(masterModel,'brand_group'),isSeries,launchPrice:validPrice(masterModel),
       saleDate,p0Days,p0,completedWeeks,w1,w4,w8,sumW1ToW4,sumW1ToW8,
       retentionW4,retentionW8,r4Lo,r4Hi,r8Lo,r8Hi,lateRetention,smoothedRetention,peakWeek,peakValue,peakToW1:100*peakValue/w1,
       grade,trend,hasEstimated,estimatedWeeks:estWeeks,weekly
      });
     }
     eligible.sort((a,b)=>((b.retentionW8??b.retentionW4)-(a.retentionW8??a.retentionW4))||((b.sumW1ToW8??b.sumW1ToW4)-(a.sumW1ToW8??a.sumW1ToW4))||a.name.localeCompare(b.name,'zh-CN',{numeric:true}));
     excluded.sort((a,b)=>a.reason.localeCompare(b.reason)||a.name.localeCompare(b.name,'zh-CN',{numeric:true}));
     return {eligible,excluded,horizon,thresholds,ratioEstimation:{enabled:ratioEnabled,minWeek:ratioMinWeek,maxIntervalPp:ratioMaxPp},methodologyVersion:LIFECYCLE_METHODOLOGY_VERSION,thresholdVersion:LIFECYCLE_THRESHOLD_VERSION,expanded:!!scope.expanded,range:weeks[0].period+'—'+weeks.at(-1).period};
    }
    return Object.freeze({
      LIFECYCLE_METHODOLOGY_VERSION, LIFECYCLE_THRESHOLD_VERSION, LIFECYCLE_DEFAULT_THRESHOLDS,
      classifyLifecycleGrade, classifyLifecycleTrend, evaluateLifecycle
    });
  }

  namespace.lifecycleModel = Object.freeze({ create });
})(window);
