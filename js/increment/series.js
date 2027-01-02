'use strict';
// === 2. Core Series, Gaps & Error Bands ===
let indexedRecords=null;
const computedSeries=new Map();
function invalidateSeries(key){
 indexedRecords=null;
 if(key)computedSeries.delete(key);
 else computedSeries.clear();
}
function groupRecordsByKey(){
  if(indexedRecords)return indexedRecords;
  const grouped=new Map();
  for(const r of records){
    let list=grouped.get(r[0]);
    if(!list){list=[];grouped.set(r[0],list);}
    list.push(r);
  }
  return indexedRecords=grouped;
}
function isTrustedWeekly(row){
  return Boolean(row.weekly&&!row.weekly.estimated&&['=','≈'].includes(row.weekly.op)&&row.weekly.value>=0);
}
function fillWeeklyGaps(rows,fitMode){
  const maxGap=3;
  const trusted=[];
  for(let i=0;i<rows.length;i++)if(isTrustedWeekly(rows[i]))trusted.push(i);
  for(let idx=0;idx<trusted.length-1;idx++){
    const l=trusted[idx],r=trusted[idx+1],gap=r-l-1;
    if(gap<1||gap>maxGap)continue;
    if(rows.slice(l+1,r).some(row=>row.weekly||row.cumulative))continue;
    const dL=rows[l].weekly.value,dR=rows[r].weekly.value;
    let est=Array.from({length:gap},(_,j)=>{
      const u=(j+1)/(gap+1);
      return fitMode&&dL>0&&dR>0?Math.exp((1-u)*Math.log(dL)+u*Math.log(dR)):(1-u)*dL+u*dR;
    });
    let leftAnchor=-1,rightAnchor=-1,knownSum=0;
    for(let k=l;k>=0;k--){
      const c=rows[k].cumulative;
      if(c){
        if(!c.estimated&&['=','≈'].includes(c.op))leftAnchor=k;
        break;
      }
      if(!isTrustedWeekly(rows[k]))break;
      knownSum+=rows[k].weekly.value;
    }
    if(leftAnchor>=0){
      for(let k=r;k<rows.length;k++){
        if(!isTrustedWeekly(rows[k]))break;
        knownSum+=rows[k].weekly.value;
        const c=rows[k].cumulative;
        if(c){
          if(!c.estimated&&['=','≈'].includes(c.op))rightAnchor=k;
          break;
        }
      }
    }
    if(leftAnchor>=0&&rightAnchor>=0){
      const rem=rows[rightAnchor].cumulative.value-rows[leftAnchor].cumulative.value-knownSum;
      if(rem<-1e-9)continue;
      const target=Math.max(0,rem),sum=est.reduce((a,b)=>a+b,0);
      est=sum>0?est.map(v=>v*target/sum):Array.from({length:gap},()=>target/gap);
    }
    for(let j=0;j<gap;j++){
      rows[l+1+j].weekly={value:est[j],op:'≈',estimated:true,gapFill:true};
    }
  }
}
function seriesRows(key,grouped){
  if(collections.has(key))return collectionRows(collections.get(key),grouped);
  const mode=[byId('axis').dataset.value,byId('gap').dataset.value,byId('window').value,byId('errorBand').value,byId('errorRate').value].join('|');
  const cached=computedSeries.get(key);
  if(grouped&&grouped===indexedRecords&&cached?.mode===mode)return cached.rows;
  const rows=computeSeriesRows(key,grouped);
  if(grouped&&grouped===indexedRecords)computedSeries.set(key,{mode,rows});
  return rows;
}
function computeSeriesRows(key,grouped){
  const date=metadata[key][3].split(/[/.\-]/).map(Number);
  const launch=IsoSalesWeek.isoMonday(date);
  const first=IsoSalesWeek.firstFullWeekMonday(date);
  const partial=byId('axis').dataset.value==='launch'?IsoSalesWeek.partialWeek(date):null;
  const items=grouped?grouped.get(key)||[]:records.filter(r=>r[0]===key);
  const raw=new Map(items.map(r=>[r[1]+r[2],{value:r[3],op:r[4]}]));
  const rows=periods.map((period,i)=>{
    const cumulative=raw.get(period+'cumulative'),previous=raw.get(periods[i-1]+'cumulative'),direct=raw.get(period+'weekly');
    const diff=cumulative?.op==='='&&previous?.op==='='?{value:cumulative.value-previous.value,op:'='}:null;
    const t=monday(period);
    const life=partial&&t===partial.isoMonday?0:IsoSalesWeek.lifecycleWeekIndex(t,first);
    // Only the actual launch week has a known zero opening balance.
    const weekly=launch!=null&&t===launch ? direct||cumulative : diff||direct;
    return {period,cumulative,direct,weekly,life};
  });
  const gapMode=byId('gap').dataset.value;
  if(gapMode==='raw')return rows;
  for(const row of rows)if(row.direct)row.weekly=row.direct;
  let left=-1;
  for(let i=0;i<rows.length;i++){
    const right=rows[i].cumulative;
    if(!right)continue;
    const start=left;left=i;
    if(start<0||!['=','>=','≈'].includes(right.op))continue;
    const anchor=rows[start].cumulative;
    if(!['=','>=','≈'].includes(anchor.op)||right.value<anchor.value)continue;
    const lower=anchor.op==='>='||right.op==='>=';
    const approx=anchor.op==='≈'||right.op==='≈';
    if(i-start===1&&!lower&&!approx)continue;
    // Do not interpolate across launch or overwrite a direct weekly record.
    if(launch!=null&&monday(rows[start].period)<launch&&monday(rows[i].period)>=launch)continue;
    if(rows.slice(start+1,i+1).some(r=>r.direct))continue;
    const slope=gapMode==='fit'?trendSlope(rows,start):0;
    const count=i-start,total=right.value-anchor.value;
    const shift=Math.max(0,(count-1)*slope);
    const weights=Array.from({length:count},(_,j)=>Math.exp(j*slope-shift));
    const sum=weights.reduce((a,b)=>a+b,0);
    let cumulative=anchor.value;
    for(let j=0;j<count;j++){
      const row=rows[start+j+1],delta=total*weights[j]/sum;
      cumulative+=delta;
      row.weekly={value:delta,op:'≈',estimated:true,lowerBound:lower};
      if(j<count-1)row.cumulative={value:cumulative,op:'≈',estimated:true,lowerBound:lower};
    }
  }
  fillWeeklyGaps(rows,gapMode==='fit');
  const errorBand=byId('errorBand').value;
  const errorRate=Number(byId('errorRate').value)/100;
  deriveCumulative(rows,errorBand,errorRate);
  return rows;
}

function cumulativeStep(row){
  const step=row.direct||(row.weekly?.gapFill?row.weekly:null);
  return step&&['=','≈'].includes(step.op)&&step.value>=0?step:null;
}

// Calibrate only the cumulative view. Each observation closes one continuous interval.
function cumulativePlan(base,fixed,flexible,observation){
  const minimum=base+fixed,predicted=minimum+flexible;
  const {op,value}=observation;
  let target=predicted;
  if(op==='=')target=value;
  if(op==='≈')target=flexible?Math.max(minimum,(predicted+value)/2):predicted;
  if(op==='>=')target=Math.max(predicted,value);
  // Use a one-device margin for the strict upper bound (0.0001 万台).
  if(op==='<'&&predicted>=value-1e-9)target=Number((value-0.0001).toFixed(10));
  const conflict=target<minimum-1e-9||(!flexible&&Math.abs(target-predicted)>1e-9);
  const scale=conflict||!flexible||target===predicted?1:Math.max(0,target-minimum)/flexible;
  return {target,scale,conflict};
}

function deriveCumulative(rows,errorBand,errorRate){
  let linearErr=0,sqErr=0;
  for(let start=0;start<rows.length;){
    const base=rows[start].cumulative;
    if(!base||!['=','≈'].includes(base.op)||(base.estimated&&!base.derivedFromWeekly)){
      start++;
      linearErr=sqErr=0;
      continue;
    }
    let end=start,fixed=0,flexible=0;
    while(end+1<rows.length){
      const row=rows[end+1],step=cumulativeStep(row);
      if(!step||row.cumulative?.estimated)break;
      end++;
      if(step.op==='=')fixed+=step.value;
      else flexible+=step.value;
      if(row.cumulative)break;
    }
    if(end===start){
      const next=rows[++start],point=next?.cumulative;
      if(base.derivedFromWeekly&&point&&!point.estimated&&!next.weekly&&
         ['=','≈'].includes(point.op)&&point.value>=base.value){
        next.weekly={value:point.value-base.value,op:'≈',estimated:true};
      }
      linearErr=sqErr=0;
      continue;
    }
    const last=rows[end],observation=last.cumulative;
    const plan=observation?cumulativePlan(base.value,fixed,flexible,observation):null;
    if(plan?.conflict)last.calibrationConflict=true;
    let value=base.value;
    for(let i=start+1;i<=end;i++){
      const row=rows[i],step=cumulativeStep(row);
      if(row.cumulative&&(observation.op==='='||plan.conflict))break;
      const delta=step.op==='≈'?step.value*(plan?.scale??1):step.value;
      value+=delta;
      if(step.op==='≈'){
        const stepErr=errorRate*delta;
        linearErr+=stepErr;
        sqErr+=stepErr*stepErr;
      }
      const err=errorBand==='linear'?linearErr:errorBand==='sqrt'?Math.sqrt(sqErr):0;
      const next={value,op:'≈',estimated:true,derivedFromWeekly:true};
      if(row.cumulative){
        row.observedCumulative=observation;
        next.value=plan.target;
      }
      if(err>0)next.error=err;
      row.cumulative=next;
    }
    if(observation?.op==='='||plan?.conflict)linearErr=sqErr=0;
    start=end;
  }
}
function errorBandActive(){
  return byId('metric').dataset.value==='cumulative'&&byId('gap').dataset.value!=='raw'&&byId('errorBand').value!=='off';
}
function errorBandNote(points){
  if(!errorBandActive()||!points.some(p=>p?.error>0))return '';
  const label=byId('errorBand').value==='linear'?'线性累加':'随机√n';
  return '阴影为单周±'+byId('errorRate').value+'%'+label+'误差带';
}
function errorBandSpans(points,visible){
  const spans=[];
  let i=0;
  while(i<points.length){
    if(!visible(points[i])||!(points[i].error>0)){i++;continue}
    const start=i;
    while(i<points.length&&visible(points[i])&&points[i].error>0)i++;
    const end=i-1;
    const bandStart=start>0&&visible(points[start-1])?start-1:start;
    const bandEnd=end+1<points.length&&visible(points[end+1])?end+1:end;
    if(bandEnd>bandStart)spans.push([bandStart,bandEnd]);
  }
  return spans;
}
function trendSlope(rows,left){
  const increments=[];
  for(let i=left;i>0&&increments.length<Number(byId('window').value);i--){
    const a=rows[i-1].cumulative,b=rows[i].cumulative;
    if(a?.op!=='='||b?.op!=='='||a.value>b.value)break;
    increments.unshift(b.value-a.value);
  }
  if(increments.filter(v=>v>0).length<3)return 0;
  const logs=increments.map(v=>Math.log(Math.max(.01,v)));
  const mean=logs.reduce((a,b)=>a+b)/logs.length,mid=(logs.length-1)/2;
  let xx=0,xy=0,yy=0;
  logs.forEach((v,i)=>{xx+=(i-mid)**2;xy+=(i-mid)*(v-mean);yy+=(v-mean)**2});
  if(!yy||xy*xy/(xx*yy)<.2)return 0;
  return Math.max(-Math.log(1.25),Math.min(Math.log(1.25),xy/xx));
}
