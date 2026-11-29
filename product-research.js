/* Shared product selection and grouping; no DOM or I/O. */
(function(root){
'use strict';
const Brand=root.BrandUtils, normalize=Brand.normalize, UNKNOWN='（未知或不适用）';
const FIELDS=Object.freeze([['brand','品牌'],['brand_group','母品牌'],['series','产品系列'],['variant','产品版本'],['price_band','首发价格带'],['chip_vendor','芯片供应商'],['chip_model','芯片平台'],['form_factor','产品形态'],['base_ram','起售 RAM'],['base_rom','起售 ROM']].map(Object.freeze));
const PRICE_BANDS=Object.freeze([[0,1000],[1000,2000],[2000,3000],[3000,4000],[4000,5000],[5000,6000],[6000,8000],[8000,Infinity]].map(Object.freeze));
// Filter values remain compatible with saved configurations and raw parent keys.
function filterKey(field,v){
 if(field==='brand_group'&&Brand.groupLabel(v)==='华为系')return '华为';
 if(field==='brand'&&Brand.isOsta(v))return 'OSTA';
 return v;
}
function optionLabel(field,v){
 if(field==='brand_group')return Brand.groupLabel(v);
 if(field==='brand'&&Brand.isOsta(v))return 'OSTA 星芒';
 return v;
}
function value(m,field){
 if(!m)return UNKNOWN;
 if(field==='brand_group')return Brand.groupLabel(m.brand_group)||UNKNOWN;
 if(field==='brand'&&Brand.isOsta(m.brand))return 'OSTA';
 if(field==='price_band')return priceBand(m);
 if(field==='base_ram'||field==='base_rom')return Number.isFinite(m[field])&&m[field]>0?m[field]+'GB':UNKNOWN;
 if(field==='series')return m.series&&m.brand?(m.series.startsWith(m.brand)?m.series:m.brand+' '+m.series):UNKNOWN;
 if(field==='chip_model')return m.chip_model&&m.chip_vendor?m.chip_vendor+' / '+normalize(m.chip_model):UNKNOWN;
 return m[field]||UNKNOWN;
}
// Custom launch-price filters use the original numeric price, not the default display buckets.
// 以下/以上/区间 include the stated endpoints.
function priceFilterError(filters={}){
 const mode=filters.price_mode;
 if(!mode)return '';
 if(!['below','above','between'].includes(mode))return '请选择有效的首发价筛选条件。';
 const valid=n=>/^[1-9]\d*$/.test(String(n??''))&&Number.isSafeInteger(Number(n))&&Number(n)<=1000000;
 if(mode!=='below'&&!valid(filters.price_lower))return '请输入1–1000000元的整数价格下限。';
 if(mode!=='above'&&!valid(filters.price_upper))return '请输入1–1000000元的整数价格上限。';
 if(mode==='between'&&Number(filters.price_lower)>Number(filters.price_upper))return '首发价下限不能高于上限。';
 return '';
}
function matches(m,filters={}){
 if(priceFilterError(filters))return false;
 for(const [field] of FIELDS)if(filters[field]&&filterKey(field,value(m,field))!==filterKey(field,filters[field]))return false;
 if(filters.price_mode){
  const price=validPrice(m);if(price===null)return false;
  if(filters.price_mode!=='below'&&price<Number(filters.price_lower))return false;
  if(filters.price_mode!=='above'&&price>Number(filters.price_upper))return false;
 }
 if(filters.sale_from||filters.sale_to){const d=m?.sale_start_date;if(!d||(filters.sale_from&&d<filters.sale_from)||(filters.sale_to&&d>filters.sale_to))return false;}
 return true;
}
function options(models,field){return [...new Set(models.map(m=>value(m,field)))].sort((a,b)=>a===b?0:a===UNKNOWN?1:b===UNKNOWN?-1:a.localeCompare(b,'zh-CN',{numeric:true}));}
function groups(entries,field,filters={}){const map=new Map();for(const {key,model} of entries){if(!matches(model,filters))continue;const name=value(model,field);if(!map.has(name))map.set(name,[]);map.get(name).push(key);}return [...map].map(([name,keys])=>({name,keys:[...new Set(keys)]})).sort((a,b)=>a.name.localeCompare(b.name,'zh-CN',{numeric:true}));}
// Reuse the shared ISO date utility originally used by the legacy Sales Tracking page.
const Iso=root.IsoSalesWeek;
function lifecycle(model,week){
 const date=model?.sale_start_date;if(!date||!week?.start)return null;
 const parts=date.split('-').map(Number),sale=Iso.utcDate(parts),start=root.SalesSeries.parseDate(week.start),end=root.SalesSeries.parseDate(week.end);
 if(sale===null||start===null||end===null||sale>end)return null;
 const index=Iso.lifecycleWeekIndex(start,Iso.firstFullWeekMonday(parts));
 if(index!==null)return {index,label:'W'+index,daysSinceSale:Math.floor((end-sale)/Iso.DAY),partial:false};
 return start===Iso.isoMonday(parts)?{index:0,label:'P0',daysSinceSale:Math.floor((end-sale)/Iso.DAY),partial:true}:null;
}
function aligned(model,weeks,points,cumulative=false){
 const byIndex=new Map();let total=0,complete=true,previous=0,estimated=false;
 weeks.forEach((week,i)=>{
  const age=lifecycle(model,week);if(!age||age.partial)return;
  const point=points[i]||{},v=Number.isFinite(point.value)?point.value:null;
  if(cumulative){if(age.index!==previous+1||v===null)complete=false;if(complete){total+=v;estimated=estimated||!!point.imputed;}}
  byIndex.set(age.index,{period:week.period,value:cumulative?(complete?total:null):v,imputed:cumulative?(complete&&estimated):v!==null&&!!point.imputed});
  previous=age.index;
 });
 return byIndex;
}
function lifecycleAxis(maps){
 const keys=maps.flatMap(m=>[...m.keys()]);if(!keys.length)return [];
 const min=Math.min(...keys),max=Math.max(...keys);return Array.from({length:max-min+1},(_,i)=>min+i);
}
function retention(model,weeks,key,col,target){
 const values=new Map();for(const w of weeks){const age=lifecycle(model,w),r=w.map.get(key);if(age&&!age.partial&&r)values.set(age.index,Number(r[col.estimated_wan]));}
 const base=values.get(1),v=values.get(target);return Number.isFinite(base)&&base>0&&Number.isFinite(v)?100*v/base:null;
}
function entryType(model,week,seen,newWeeks){
 if(seen)return 'return';const age=lifecycle(model,week);return !age?'unknown':age.index<=newWeeks?'new':'old';
}
// Aggregate only the caller's validated original board, after its TOP K check.
const DEFAULT_CUTS=Object.freeze([1000,2000,3000,4000,5000,6000,8000]);
function parseCuts(raw){
 const tokens=String(raw).trim().split(/[,，、\s]+/);
 if(tokens.length<1||tokens.length>8||tokens.some(t=>!/^\d+$/.test(t)))return null;
 const cuts=tokens.map(Number);
 return cuts.every((n,i)=>Number.isSafeInteger(n)&&n>0&&n<=1000000&&(i===0||n>cuts[i-1]))?cuts:null;
}
function bandLabels(cuts=DEFAULT_CUTS){
 return [cuts[0]+'元以下',...cuts.slice(1).map((n,i)=>cuts[i]+'–'+(n-1)+'元'),cuts.at(-1)+'元及以上'];
}
function validPrice(m){return m&&Number.isFinite(m.launch_price)&&m.launch_price>0?m.launch_price:null;}
function priceBand(m,cuts=DEFAULT_CUTS){
 const labels=bandLabels(cuts),classify=price=>{if(!Number.isFinite(price)||price<=0)return UNKNOWN;const i=cuts.findIndex(n=>price<n);return labels[i<0?cuts.length:i];};
 // A combined observation can be classified without splitting sales only if all member bands agree.
 if(Array.isArray(m?.member_launch_prices)){
  const bands=m.member_launch_prices.map(classify);
  return bands.length&&bands[0]!==UNKNOWN&&bands.every(b=>b===bands[0])?bands[0]:UNKNOWN;
 }
 return classify(validPrice(m));
}
function observed(weeks,master,col,filters={}){
 return weeks.map(w=>{
  // A fused sales map is a separate observed sample, never a synthetic rank board.
  if(w.salesMap){
   if(!w.salesMap.size)return {period:w.period,start:w.start,end:w.end,valid:false,entries:[],total:null,knownPrice:null,count:null,status:'无有效扩展销量'};
   const entries=[...w.salesMap].map(([key,e])=>{const model=master?.get(key)||null;return {key,model,units:e.value_wan,brand:model?.brand_group||e.brand_group||'',source:e.source,member_ids:e.member_ids,week:{period:w.period,start:w.start,end:w.end}};}).filter(x=>Number.isFinite(x.units)&&x.units>=0&&matches(x.model,filters));
   const total=entries.reduce((s,x)=>s+x.units,0);
   return {period:w.period,start:w.start,end:w.end,valid:true,entries,total,count:entries.length,knownPrice:entries.reduce((s,x)=>s+(validPrice(x.model)!==null?x.units:0),0),status:entries.length?'有效扩展样本':'属性筛选后无样本'};
  }
  if(!w.hasBoard)return {period:w.period,valid:false,entries:[],total:null,knownPrice:null,count:null,status:w.comparisonStatus||'无有效榜单'};
  const entries=[...w.map].map(([key,r])=>({key,model:master?.get(key)||null,units:Number(r[col.estimated_wan]),brand:r[col.brand_group],rank_name:r[col.model],week:{period:w.period,start:w.start,end:w.end}})).filter(x=>Number.isFinite(x.units)&&x.units>=0&&matches(x.model,filters));
  const total=entries.reduce((s,x)=>s+x.units,0);
  return {period:w.period,start:w.start,end:w.end,valid:true,entries,total,count:entries.length,knownPrice:entries.reduce((s,x)=>s+(validPrice(x.model)!==null?x.units:0),0),status:entries.length?'有效样本':'属性筛选后无样本'};
 });
}
function aggregate(entries,classify){
 const result=new Map();
 for(const x of entries){const k=classify(x),r=result.get(k)||{sales:0,count:0,known:0,weighted:0,high:0};r.sales+=x.units;r.count++;const price=validPrice(x.model);if(price!==null){r.known+=x.units;r.weighted+=x.units*price;}result.set(k,r);}
 return result;
}
function priceStats(entries,threshold){
 let sales=0,known=0,weighted=0,high=0;
 for(const x of entries){sales+=x.units;const p=validPrice(x.model);if(p!==null){known+=x.units;weighted+=p*x.units;if(p>=threshold)high+=x.units;}}
 return {sales,known,unknown:sales-known,weightedPrice:known>0?weighted/known:null,coverage:sales>0?100*known/sales:null,high,highShare:sales>0?100*high/sales:null};
}
function rankGroups(per,classify){
 const totals=new Map();for(const w of per)if(w.valid)for(const [k,v] of aggregate(w.entries,classify))totals.set(k,(totals.get(k)||0)+v.sales);
 return [...totals].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'zh-CN',{numeric:true})).map(([k])=>k);
}
const AGE_CUTS=Object.freeze([4,12,26,52]);
const AGE_FIELDS=Object.freeze([...FIELDS,Object.freeze(['age_band','代际年龄'])]);
function ageLabels(cuts=AGE_CUTS){return ['P0–W'+cuts[0],...cuts.slice(1).map((n,i)=>'W'+(cuts[i]+1)+'–W'+n),'W'+(cuts.at(-1)+1)+'及以上'];}
function ageBand(model,week,cuts=AGE_CUTS){
 const age=lifecycle(model,week);if(!age)return UNKNOWN;
 const i=cuts.findIndex(n=>age.index<=n);return ageLabels(cuts)[i<0?cuts.length:i];
}
// Generation ages use the entire master catalog, never the filtered/observed subset.
const generationKey=m=>m?.brand&&m.series&&m.generation?JSON.stringify([m.brand,m.series,m.generation].map(normalize)):null;
function generationAgeClassifier(catalog,cuts=AGE_CUTS){
 const dates=new Map(),rankCache=new Map();
 for(const m of catalog?.models||[]){
  const key=generationKey(m),date=m.sale_start_date;
  if(!key||!date||root.SalesSeries.parseDate(date)===null)continue;
  if(!dates.has(key)||date<dates.get(key))dates.set(key,date);
 }
 return entry=>{
  let members;
  if(Array.isArray(entry.member_ids)){
   members=entry.member_ids.map(id=>catalog?.get(id));
  }else if(entry.rank_name&&root.SalesFusion&&catalog?.models){
   // Use the same coverage recognition as fusion, without changing raw rank or sales.
   if(!rankCache.has(entry.rank_name)){
    const match=root.SalesFusion.rankMatch(catalog,entry.rank_name);
    rankCache.set(entry.rank_name,match.ids.map(id=>catalog.get(id)));
   }
   members=rankCache.get(entry.rank_name);
  }else members=[entry.model];
  if(!members.length)return UNKNOWN;
  const bands=members.map(m=>{
   const date=dates.get(generationKey(m));
   return date?ageBand({sale_start_date:date},entry.week,cuts):UNKNOWN;
  });
  // Cross-generation totals are attributable only when all known age bands agree.
  return bands[0]!==UNKNOWN&&bands.every(b=>b===bands[0])?bands[0]:UNKNOWN;
 };
}
function dimension(entry,field,ageOf){return field==='age_band'?(ageOf?ageOf(entry):UNKNOWN):value(entry.model,field);}
function cross(entries,rowOf,colOf){
 const rows=new Map(),cols=new Map(),cells=new Map();let total=0,count=0,knownBoth=0,knownRow=0,knownCol=0;
 const add=(map,k,x)=>{const v=map.get(k)||{sales:0,count:0};v.sales+=x.units;v.count++;map.set(k,v);};
 for(const x of entries){const r=rowOf(x),c=colOf(x);total+=x.units;count++;if(r!==UNKNOWN)knownRow+=x.units;if(c!==UNKNOWN)knownCol+=x.units;if(r!==UNKNOWN&&c!==UNKNOWN)knownBoth+=x.units;
  add(rows,r,x);add(cols,c,x);if(!cells.has(r))cells.set(r,new Map());add(cells.get(r),c,x);
 }
 return {rows,cols,cells,total,count,knownBoth,knownRow,knownCol};
}
function rankedKeys(map){return [...map].sort((a,b)=>b[1].sales-a[1].sales||a[0].localeCompare(b[0],'zh-CN',{numeric:true})).map(([k])=>k);}
function displayDimension(map,limit){
 const all=rankedKeys(map),known=all.filter(k=>k!==UNKNOWN),major=known.slice(0,limit),other='其他已知类别（合并）';
 return {labels:[...major,...(known.length>major.length?[other]:[]),...(all.includes(UNKNOWN)?[UNKNOWN]:[])],collapse:k=>k===UNKNOWN||major.includes(k)?k:other};
}
function matrixValue(matrix,r,c,metric){
 const v=matrix.cells.get(r)?.get(c)||{sales:0,count:0};
 if(metric==='volume')return v.sales;if(metric==='count')return v.count;
 const denominator=metric==='row_share'?(matrix.rows.get(r)?.sales||0):metric==='col_share'?(matrix.cols.get(c)?.sales||0):matrix.total;
 return denominator>0?100*v.sales/denominator:null;
}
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
root.ProductResearch=Object.freeze({FIELDS,UNKNOWN,PRICE_BANDS,value,filterKey,optionLabel,matches,priceFilterError,options,groups,lifecycle,aligned,lifecycleAxis,retention,entryType,DEFAULT_CUTS,parseCuts,bandLabels,validPrice,priceBand,observed,aggregate,priceStats,rankGroups,AGE_CUTS,AGE_FIELDS,ageLabels,ageBand,generationAgeClassifier,dimension,cross,rankedKeys,displayDimension,matrixValue,LIFECYCLE_METHODOLOGY_VERSION,LIFECYCLE_THRESHOLD_VERSION,LIFECYCLE_DEFAULT_THRESHOLDS,classifyLifecycleGrade,classifyLifecycleTrend,evaluateLifecycle});
})(typeof globalThis!=='undefined'?globalThis:this);
