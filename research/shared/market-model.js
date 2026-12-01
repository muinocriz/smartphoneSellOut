(function (root) {
  'use strict';
  const namespace = root.SalesResearch;

  // Apple capture rate is a derived range, not an independent input.
  function coverageReportedTrend(value){
    const match=String(value||'').normalize('NFKC').match(/(下降|下跌|下滑|回落|减少|降低|上升|上涨|增长|提升|增加|回升)[^\d%+\-]*(\d+(?:\.\d+)?)\s*%/);
    if(!match)return null;
    const v=Number(match[2]),down=/下降|下跌|下滑|回落|减少|降低/.test(match[1]);
    return !Number.isFinite(v)||(down&&v>100)?null:down?-v:v;
  }
  function marketModelRecords({boards,marketRows,expandedByPeriod,sixGroups,col},cfg){
    const markets=new Map((marketRows||[]).map(m=>[m.week.replace('W','-W'),m]));
    const records=boards.map(w=>{
      const expAgg=expandedByPeriod.get(w.period);
      const expandedTotal=w.valid&&expAgg&&Number.isFinite(expAgg.total)?expAgg.total:null;
      const trackedCount=expAgg?expAgg.trackedCount:0;
      const expandedDelta=w.valid&&expandedTotal!==null?Math.max(0,expandedTotal-w.total):null;
      const market=markets.get(w.period),p=market?.brands.apple,A=w.valid?w.sales.Apple:null;
      const baseValid=!!w.valid&&Number.isFinite(w.total)&&w.total>0&&Number.isFinite(A)&&A>0&&Number.isFinite(p)&&p>0&&p<=100;
      const anchor=baseValid?100*A/p:null,appleLower=baseValid?Math.max(w.total,anchor):null;
      let low=appleLower,bindingAnchor=baseValid?(anchor>=w.total?'苹果（榜内/份额）':'TOP30样本总量'):'',brandConflict='';
      if(baseValid){
        for(const g of sixGroups){
          const s=w.sales?.[g.key],sharePct=market?.brands?.[g.id];
          if(!Number.isFinite(s)||!Number.isFinite(sharePct)||sharePct<0||sharePct>100)continue;
          const share=sharePct/100;
          if((share===0&&s>1e-8)||(share===1&&w.total-s>1e-8)){
            brandConflict=g.label+'榜内销量与市场份额冲突';
            break;
          }
          if(share>0){
            const bLow=s/share;
            if(bLow>low+1e-8){low=bLow;bindingAnchor=g.label+'（榜内/份额）';}
          }
          if(share<1){
            const cLow=(w.total-s)/(1-share);
            if(cLow>low+1e-8){low=cLow;bindingAnchor=g.label+'（非该品牌补集）';}
          }
        }
      }
      const valid=baseValid&&!brandConflict;
      if(!valid){low=null;bindingAnchor='';}
      const brandTightening=valid&&appleLower!==null?Math.max(0,low-appleLower):null;
      const cutoff=Number.isFinite(w.cutoff)&&w.cutoff>=0?w.cutoff:null;
      const proposed=valid&&cfg.skuEnabled&&cutoff!==null?100*(A+cfg.sku*cutoff)/p:null;
      const skuConflict=proposed!==null&&proposed<low-1e-8;
      const interval=valid&&cfg.skuEnabled&&proposed!==null&&!skuConflict;
      const high=interval?proposed:null,center=interval?(low+high)/2:null;
      const captureMax=valid?10000*A/(p*low):null;
      const captureMin=interval?10000*A/(p*high):null;
      const captureMid=interval?10000*A/(p*center):null;
      const coverageMax=valid?100*w.total/low:null;
      const coverageMin=interval?100*w.total/high:null;
      const expandedCoverageMax=valid&&expandedTotal!==null?100*expandedTotal/low:null;
      const expandedCoverageMin=interval&&expandedTotal!==null?100*expandedTotal/high:null;
      const expandedCoverageMid=interval&&expandedTotal!==null?100*expandedTotal/center:null;
      const status=!w.valid?w.status:!market?'缺少同周市场份额':
        !Number.isFinite(p)||p<=0||p>100?'苹果市场份额缺失或无效':
        !Number.isFinite(A)||A<=0?'苹果榜内销量缺失或无效':
        brandConflict?brandConflict:
        !valid?'TOP30销量无效':skuConflict?'SKU假设上界低于必要市场下界（'+bindingAnchor+'）':
        cfg.skuEnabled&&cutoff===null?'第30名销量无效':'可估算';
      const rankLayers=w.valid?[0,1,2].map(j=>[...w.map.values()].reduce((sum,row)=>{const rank=Number(row[col.rank]);return sum+((j===0?rank<=3:j===1?rank>=4&&rank<=10:rank>=11&&rank<=30)?Number(row[col.estimated_wan]):0);},0)):null;
      return {sales:w.valid?w.sales:null,expandedSales:w.valid&&expAgg?expAgg.sales:null,expandedTotal,trackedCount,expandedDelta,
        rankLayers,period:w.period,originalCount:w.originalCount,count:w.count,total:w.valid?w.total:null,
        A,p,cutoff,market,valid,status,anchor,low,high,center,interval,skuConflict,bindingAnchor,brandTightening,brandConflict,
        captureMin,captureMax,captureMid,coverageMin,coverageMax,expandedCoverageMin,expandedCoverageMax,expandedCoverageMid,
        reported:market?.trend||'',reportedGrowth:coverageReportedTrend(market?.trend),modelGrowth:null,gap:null,
        growthLow:null,growthHigh:null,check:'证据不足',alert:'',streak:0};
    });
    let streak=0;
    for(let i=0;i<records.length;i++){
      const r=records[i],prev=records[i-1];
      if(!cfg.trendEnabled){r.check='趋势检查已关闭';streak=0;continue;}
      if(!r.valid||!prev?.valid||!r.market||!prev.market||r.market.monday-prev.market.monday!==604800000){
        r.check='缺少相邻有效自然周';streak=0;continue;
      }
      if(r.reportedGrowth===null){r.check='全市场趋势未量化';streak=0;continue;}
      if(cfg.skuEnabled&&(!r.interval||!prev.interval)){r.check='SKU区间不可行或数据不足';streak=0;continue;}
      const current=cfg.skuEnabled?r.center:r.low,previous=cfg.skuEnabled?prev.center:prev.low;
      r.modelGrowth=100*(current/previous-1);r.gap=r.modelGrowth-r.reportedGrowth;
      if(!cfg.skuEnabled){
        r.check=Math.abs(r.gap)>cfg.tolerance+1e-8?'下界环比参考偏差超容差（非异常判定）':'下界环比参考；缺乏总销量上界';
        streak=0;continue;
      }
      r.growthLow=100*(r.low/prev.high-1);
      r.growthHigh=100*(r.high/prev.low-1);
      const conflict=r.reportedGrowth+cfg.tolerance<r.growthLow-1e-8||
        r.reportedGrowth-cfg.tolerance>r.growthHigh+1e-8;
      streak=conflict?streak+1:0;r.streak=streak;
      r.alert=conflict?(streak>=3?'persistent':'conflict'):'';
      r.check=conflict?(streak>=3?'连续'+streak+'周区间趋势冲突':'区间与量化趋势冲突'):'区间与量化趋势相容';
    }
    return records;
  }
  namespace.marketModel = Object.freeze({ marketModelRecords });
})(window);
