(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const Product = root.ProductResearch;
  function readSettings($){
    const window=[4,8,12].includes(Number($('researchTailWindow').value))?Number($('researchTailWindow').value):4;
    const minAge=[13,27,53].includes(Number($('researchTailAge').value))?Number($('researchTailAge').value):13;
    const minCount=Math.max(1,Math.floor(Number($('researchTailCount').value)||4));
    const minRecent=Math.max(1,Math.min(window,Math.floor(Number($('researchTailRecent').value)||1)));
    $('researchTailRecent').max=String(window);$('researchTailRecent').value=String(minRecent);
    return {view:$('researchTailView').value,minAge,minCount,window,minRecent,status:$('researchTailStatus').value,showWhisker:$('researchTailWhisker').checked,rule:'age-strata-2-sales-1-active-1-intermittent-v2'};
  }

  function render(weeks,notice,services){
    const { $, col, catalog, canonicalName, matchesAttributes, numberText, researchTable, setChart } = services;
    const t=readSettings($),end=weeks.at(-1),recent=weeks.slice(-t.window),all=new Map();
    $('researchDesc').textContent='仅原始入榜观测；累计上榜不要求连续。近期窗口截至所选末周且不超出所选区间；仅对实际入榜有效销量求均值。缺榜或不完整榜单中的未观测为未知，不计作出榜；未知周中断连续纪录与回榜判定。按开售后的可判定周计算上榜率。保持率 W4/W1、W8/W1 仍需两个真实完整销售周观测且 W1 大于零。';
    weeks.forEach(w=>w.map.forEach((r,k)=>matchesAttributes(k)&&all.set(k,canonicalName(r[col.model]))));
    const status=(w,k)=>w.map.has(k)?'in':Number.isFinite(w.cutoff)?'out':'unknown';
    const sales=r=>r&&String(r[col.estimated_wan]).trim()!==''&&Number.isFinite(Number(r[col.estimated_wan]))&&Number(r[col.estimated_wan])>=0?Number(r[col.estimated_wan]):null;
    const records=[...all].map(([k,name])=>{
      const m=catalog?.get(k),age=Product.lifecycle(m,end),eligible=weeks.filter(w=>Product.lifecycle(m,w));
      let streak=0,best=0,count=0,known=0,returns=0,first=null,last=null,total=0,previous=null;
      for(const w of eligible){
        const s=status(w,k),v=sales(w.map.get(k));
        if(s!=='unknown')known++;
        if(s==='in'){count++;streak++;best=Math.max(best,streak);if(previous==='out')returns++;if(v!==null){if(first===null)first=v;last=v;total+=v;}}else streak=0;
        previous=s;
      }
      const observed=recent.filter(w=>Product.lifecycle(m,w)).map(w=>({period:w.period,status:status(w,k),sales:sales(w.map.get(k)),cutoff:Number.isFinite(w.cutoff)?w.cutoff:null}));
      const recentCount=observed.filter(w=>w.status==='in').length,recentOut=observed.filter(w=>w.status==='out').length,recentKnown=recentCount+recentOut;
      const recentRate=recentKnown?100*recentCount/recentKnown:null;
      const values=observed.filter(w=>w.status==='in'&&w.sales!==null).map(w=>w.sales),sumIn=values.reduce((a,b)=>a+b,0),mean=values.length?sumIn/values.length:null;
      const allInValid=values.length===recentCount;
      const outCutoffs=observed.filter(w=>w.status==='out').map(w=>w.cutoff);
      const windowMeanLower=recentKnown&&allInValid?sumIn/recentKnown:null;
      const windowMeanUpper=recentKnown&&allInValid&&outCutoffs.every(Number.isFinite)?(sumIn+outCutoffs.reduce((a,b)=>a+b,0))/recentKnown:null;
      const lastStatus=status(end,k),band=age?.index<=26?0:age?.index<=52?1:2;
      return {k,name,count,best,streak,known,returns,total,first,last,change:first>0?100*(last-first)/first:null,date:m?.sale_start_date||'',age,band,now:sales(end.map.get(k)),lastStatus,recentCount,recentOut,recentKnown,recentRate,mean,windowMeanLower,windowMeanUpper,observed,meanCount:values.length,rate:known?100*count/known:null,w4:Product.retention(m,weeks,k,col,4),w8:Product.retention(m,weeks,k,col,8)};
    }).filter(r=>r.age&&r.age.index>=t.minAge&&r.count>=t.minCount&&r.recentCount>=t.minRecent&&(t.status==='all'||r.lastStatus===t.status));
    const nameOrder=(a,b)=>a.name.localeCompare(b.name,'zh-CN',{numeric:true})||a.k.localeCompare(b.k);
    const salesRankValue=r=>Number.isFinite(r.windowMeanUpper)?r.windowMeanUpper:r.mean;
    const bySales=(a,b)=>salesRankValue(b)-salesRankValue(a)||(b.recentRate??-1)-(a.recentRate??-1)||b.mean-a.mean||b.recentCount-a.recentCount||b.streak-a.streak||b.age.daysSinceSale-a.age.daysSinceSale||nameOrder(a,b);
    const bySteady=(a,b)=>b.recentCount-a.recentCount||b.streak-a.streak||b.best-a.best||b.rate-a.rate||bySales(a,b);
    const byIntermittent=(a,b)=>b.recentCount-a.recentCount||b.returns-a.returns||bySales(a,b);
    const valid=records.filter(r=>Number.isFinite(r.mean)),shown=[],picked=new Map();
    const add=(pool,n,reason,compare)=>{for(const r of pool.filter(r=>!picked.has(r.k)).sort(compare).slice(0,n)){shown.push(r);picked.set(r.k,reason);}};
    for(const band of [0,1,2]){
      const pool=valid.filter(r=>r.band===band),before=shown.length;
      add(pool,2,'层内销量优先',bySales);
      add(pool,1,'持续活跃优先',bySteady);
      add(pool.filter(r=>r.recentOut>0),1,'间歇上榜优先',byIntermittent);
      add(pool,4-(shown.length-before),'层内补位',bySales);
    }
    add(valid,12-shown.length,'跨层补位',bySales);
    const bandNames=['W13–W26','W27–W52','W53及以上'],statusName=s=>({in:'在榜',out:'未上榜',unknown:'未知'})[s];
    records.sort((a,b)=>b.count-a.count||b.recentCount-a.recentCount||b.best-a.best||b.total-a.total||nameOrder(a,b));
    researchTable(['机型','累计上榜周数','最长连续上榜','截至末周连续上榜','首个观测销量/万台','最近观测销量/万台','首末变化/%','上榜周销量合计/万台','开售日期','末周生命周期','末周上市天数','末周销量/万台','W4/W1保持率/%','W8/W1保持率/%','可判定周数','上榜率/%','确认回榜次数','近期上榜次数','近期确认未上榜次数','近期未知周数','近期在榜率/%','近期有效销量周数','近期入榜周均销量/万台','窗口周均下界/万台','窗口周均上界/万台','末周在榜状态','年龄层','散点入选顺序','散点入选理由','近期逐周状态'],records.map(r=>[r.name,r.count,r.best,r.streak,numberText(r.first),numberText(r.last),numberText(r.change),numberText(r.total),r.date,r.age.label,r.age.daysSinceSale,numberText(r.now,4),numberText(r.w4),numberText(r.w8),r.known,numberText(r.rate),r.returns,r.recentCount,r.recentOut,r.observed.length-r.recentKnown,numberText(r.recentRate),r.meanCount,numberText(r.mean,4),numberText(r.windowMeanLower,4),numberText(r.windowMeanUpper,4),statusName(r.lastStatus),bandNames[r.band],picked.has(r.k)?shown.indexOf(r)+1:'',picked.get(r.k)||'',r.observed.map(w=>w.period+':'+statusName(w.status)).join(' / ')]));
    if(t.view==='scatter'&&shown.length){
      const chart={kind:'scatter',axis:'age',tail:true,showWhisker:t.showWhisker,xLabel:'末周上市天数',yLabel:'近期入榜周均销量（万台）',periods:shown.map(r=>r.name),lines:[{name:'上市天数',values:shown.map(r=>r.age.daysSinceSale)},{name:'近期入榜周均销量/万台',values:shown.map(r=>r.mean)}],calendarPeriods:recent.filter(w=>shown.some(r=>r.observed.some(o=>o.period===w.period&&o.status==='in'&&o.sales!==null))).map(w=>w.period),tailWindow:recent.map(w=>w.period),tailPoints:shown.map(r=>({recentCount:r.recentCount,recentKnown:r.recentKnown,recentRate:r.recentRate,meanCount:r.meanCount,windowMeanLower:r.windowMeanLower,windowMeanUpper:r.windowMeanUpper,lastStatus:r.lastStatus,band:bandNames[r.band],reason:picked.get(r.k),observations:r.observed}))};
      setChart(chart);
      ResearchCharts.renderComposition($('researchChart'),chart,'末周上市年龄与近期销售活跃度');
    }
    notice.textContent=weeks.length+' 周历史 · 近期实际窗口 '+recent.length+'/'+t.window+' 周 · '+records.length+' 款满足门槛'+(t.view==='scatter'?' · 散点分层选取 '+shown.length+'/'+valid.length+' 款（销量、持续、间歇代表）；表格保留全部。':'');return;
  }

  namespace.longTail = Object.freeze({ readSettings, render });
})(window);
