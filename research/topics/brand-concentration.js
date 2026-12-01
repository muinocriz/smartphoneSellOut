(function (root) {
  'use strict';
  const namespace = root.SalesResearch;

  function mount({
    $, Pref, scopeSettings, aggregateBoardBrands, boardBrandOrder, topKValue, scopeKey,
    visible, numberText, researchPlot, researchTable, setChart, setPublication
  }) {
    const boardBrandColors = root.BrandUtils.colors;
    const boardBrandLabel = root.BrandUtils.label;
    const brandMetricLabels={share:'品牌榜单销量占比',count:'品牌上榜数量占比',volume:'品牌绝对销量'};
    const brandViewLabels={stack:'多周堆叠柱状图',ribbon:'双周堆叠流向图',concentration:'集中度趋势',line:'品牌折线图'};
    let brandWeekScope='';
    function fillBrandWeeks(weeks,scopeId){
      const a=$('brandBase'),b=$('brandCompare'),oldA=a.value,oldB=b.value;
      if(brandWeekScope===scopeId&&Array.from(a.options).map(o=>o.value).join(',')===weeks.map(w=>w.period).join(','))return;
      const sameScope=brandWeekScope===scopeId;brandWeekScope=scopeId;
      for(const select of [a,b]){
        select.replaceChildren();
        weeks.forEach(w=>{const option=document.createElement('option');option.value=w.period;option.textContent=w.period;select.append(option);});
      }
      const valid=weeks.filter(w=>w.valid);
      a.value=sameScope&&weeks.some(w=>w.period===oldA)?oldA:(valid[valid.length-2]?.period||weeks[0]?.period||'');
      b.value=sameScope&&weeks.some(w=>w.period===oldB)?oldB:(valid[valid.length-1]?.period||weeks[weeks.length-1]?.period||'');
      if(!sameScope){const saved=scopeSettings.get(scopeId);Pref.setControl(a,saved?.brandBase);Pref.setControl(b,saved?.brandCompare);}
    }
    function plotBrandComposition(chart){
      setChart(chart);
      ResearchCharts.renderComposition($('researchChart'),chart,'品牌结构图');
    }
    function renderBoardBrand(scope,weeks){
      const view=$('brandView').value,metric=$('brandMetric').value,con=$('brandCon').value;
      visible($('brandMetricControl'),view!=='concentration');visible($('brandBaseControl'),view==='ribbon');visible($('brandCompareControl'),view==='ribbon');visible($('brandConControl'),view==='concentration');
      fillBrandWeeks(weeks,scopeKey(scope.id));
      const per=aggregateBoardBrands(weeks),unit=metric==='volume'?'万台':'%',sample=scope.expanded?'扩展销量样本':topKValue()===null?'原始全量':'固定 TOP'+topKValue();
      const metricText=scope.expanded?({share:'品牌样本销量占比',count:'品牌统计项数量占比',volume:'品牌样本绝对销量'})[metric]:brandMetricLabels[metric];
      const validMetric=r=>r.valid&&(metric!=='share'||r.total>0);
      const value=(r,k,i)=>!validMetric(r)?null:metric==='volume'?r.sales[k]:metric==='count'?r.countShares[i]:r.shares[i];
      const brands=boardBrandOrder.filter(k=>k!=='其他'||per.some(r=>r.valid&&r.counts[k]>0));
      const linesFor=records=>brands.map(k=>({name:boardBrandLabel(k),color:boardBrandColors[k],values:records.map(r=>value(r,k,boardBrandOrder.indexOf(k))),imputed:[]}));
      const notice=$('researchNotice');
      $('researchDesc').textContent=scope.expanded?'按母品牌汇总去重后的扩展销量；数量是独立统计项数，不是SKU数量。占比与集中度均为扩展样本口径，非全市场；相邻有效周色带连接同一品牌。':'按母品牌归并原始榜单：华为含 OSTA、小米含 REDMI、OPPO含一加/realme、vivo含 iQOO。榜单样本并非全市场；固定 TOP K 缺名次整周留空。不使用覆盖率筛选与插补。多周堆叠柱相邻有效周间以半透明色带连接同一品牌，缺失周断开；色带不表示实际销量迁移。CR/HHI 按销量计算，其他品牌合为一组。';
      let records=per,range=weeks[0].period+'—'+weeks[weeks.length-1].period;
      if(view==='ribbon'){
        const base=per.find(r=>r.period===$('brandBase').value),compare=per.find(r=>r.period===$('brandCompare').value);
        if(base&&compare){records=[base,compare];range=base.period+' → '+compare.period;}
        else records=[];
      }
      // Export only the chosen pair for ribbon; other views retain all natural weeks.
      const headers=['周期','原始实收条数','分析条数','周样本状态','样本销量/万台',...brands.flatMap(k=>[boardBrandLabel(k)+'销量/万台',boardBrandLabel(k)+'销量占比/%',boardBrandLabel(k)+'上榜数量',boardBrandLabel(k)+'数量占比/%']),'CR1/%','CR3/%','CR5/%','HHI'];
      const rows=records.map(r=>[r.period,r.originalCount,r.count??'',r.status,numberText(r.total,4),...brands.flatMap(k=>{const i=boardBrandOrder.indexOf(k);return r.valid?[numberText(r.sales[k],4),numberText(r.shares?.[i]),r.counts[k],numberText(r.countShares[i])]:['','','',''];}),numberText(r.cr1),numberText(r.cr3),numberText(r.cr5),numberText(r.hhi,0)]);
      if(view==='ribbon'&&records.length===2&&records[0].period!==records[1].period){
        headers.push(...brands.map(k=>boardBrandLabel(k)+'变化/'+(metric==='volume'?'万台':'pp')));
        rows[0].push(...brands.map(()=>''));rows[1].push(...brands.map(k=>{const i=boardBrandOrder.indexOf(k),a=value(records[0],k,i),b=value(records[1],k,i);return numberText(a===null||b===null?null:b-a,4);}));
      }
      researchTable(headers,rows);
      const metricLabel=view==='concentration'?(con==='cr'?'CR1 / CR3 / CR5':'HHI')+' · 销量集中度':metricText+' · '+brandViewLabels[view];
      const note=(view==='ribbon'?'色带连接同一品牌，非用户流向；':view==='stack'?'相邻有效周之间以半透明色带连接同一品牌，缺失周断开；':view==='concentration'?'销量集中度；其他品牌合并为一组；':'缺失周留空；')+sample+' · '+(scope.expanded?'扩展样本，非全市场':'仅榜单样本，非全市场');
      const publication={metricLabel,range,note,detail:sample+'；'+metricLabel+'；'+range};
      const good=view==='concentration'?records.filter(r=>r.cr1!==null):records.filter(validMetric);
      publication.effectivePeriods=good.map(r=>r.period);
      setPublication(publication);
      notice.textContent=sample+' · '+good.length+' / '+records.length+' 周有有效数据 · '+metricLabel;
      if(view==='ribbon'&&(records.length!==2||records[0].period===records[1].period||good.length!==2)){notice.textContent='请选择两个不同且均有有效数据的自然周；不完整周不绘制流向图。';return;}
      if(!good.length)return;
      if(view==='concentration'){
        const keys=con==='cr'?['cr1','cr3','cr5']:['hhi'];
        researchPlot(weeks,keys.map(k=>({name:k.toUpperCase(),values:per.map(r=>r[k])})),con==='cr'?'销量集中度 / %':'HHI',con==='cr'?100:10000);
      }else if(view==='line')researchPlot(weeks,linesFor(per),metricText+' / '+unit,metric==='volume'?undefined:100);
      else plotBrandComposition({kind:view==='stack'?'brandStack':'brandRibbon',connectAdjacentBands:view==='stack',periods:records.map(r=>r.period),lines:linesFor(records),unit,limit:metric==='volume'?null:100});
    }
    return renderBoardBrand;
  }

  namespace.brandConcentration = Object.freeze({ mount });
})(window);
