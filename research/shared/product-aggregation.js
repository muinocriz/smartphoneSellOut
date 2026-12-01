(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const Product = root.ProductResearch;

  function create({ numberText, isExpanded }) {
    const attributeColors=['#2563eb','#ea580c','#059669','#9333ea','#db2777','#0891b2','#92400e','#64748b','#be123c','#4d7c0f','#0369a1','#7c3aed','#b45309','#0f766e'];
    const attrColor=(name,i)=>name===Product.UNKNOWN?'#94a3b8':name==='其他已知类别'?'#64748b':window.BrandUtils.color(name)||attributeColors[i%attributeColors.length];
    const attrMetricLabel=metric=>metric==='marketShare'?'占估算全市场份额':metric==='share'?'样本销量占比':metric==='count'?(isExpanded()?'扩展统计项数':'入榜统计项数'):'样本销量';
    const attrUnit=metric=>metric==='share'||metric==='marketShare'?'%':metric==='count'?'项':'万台';
    const pct=(v,total)=>total>0?100*v/total:null;
    const nonempty=w=>w.valid&&w.count>0;
    function attrValue(stats,metric,denom){return metric==='share'||metric==='marketShare'?pct(stats?.sales||0,denom):metric==='count'?(stats?.count||0):(stats?.sales||0);}
    function attrBrand(x,level){return x.model?.[level]?Product.value(x.model,level):(level==='brand_group'?window.BrandUtils.groupLabel(window.BrandUtils.classify('',x.brand))||Product.UNKNOWN:Product.UNKNOWN);}
    function attrRows(per,labels,classify,knownField){
      const out=[];
      for(const w of per){
        const stats=Product.aggregate(w.entries,classify),unknown=w.entries.filter(x=>knownField(x)===Product.UNKNOWN).reduce((s,x)=>s+x.units,0);
        for(const name of labels){const a=stats.get(name);out.push([w.period,w.status,w.count??'',numberText(w.total,4),name,w.valid?(a?.count||0):'',w.valid?numberText(a?.sales||0,4):'',w.valid?numberText(pct(a?.sales||0,w.total)):'',w.valid?numberText(unknown,4):'',w.valid?numberText(pct(w.total-unknown,w.total)):'']);}
      }
      return out;
    }
    const attrHeaders=['周期','样本状态','筛选后入榜统计项数','样本销量/万台','类别','类别入榜统计项数','类别销量/万台','类别销量占比/%','未知属性销量/万台','已知属性销量覆盖率/%'];
    function attrTrend(per,labels,classify,metric,view,denoms=null){
      const maps=per.map(w=>Product.aggregate(w.entries,classify)),unit=attrUnit(metric);
      const denomOf=(w,j)=>denoms?denoms[j]:w.total;
      const isPct=metric==='share'||metric==='marketShare';
      return {kind:view==='stack'?'brandStack':undefined,connectAdjacentBands:view==='stack',periods:per.map(w=>w.period),calendarPeriods:per.filter((w,j)=>nonempty(w)&&(!isPct||(denomOf(w,j)>0))).map(w=>w.period),unit,limit:isPct?100:undefined,lines:labels.map((name,i)=>({name,color:attrColor(name,i),values:per.map((w,j)=>{const d=denomOf(w,j);return nonempty(w)&&(!isPct||d>0)?attrValue(maps[j].get(name),metric,d):null;})}))};
    }
    function attrMatrix(last,rows,columns,rowOf,colOf,metric,denom=null){
      const d=denom!==null?denom:last.total,isPct=metric==='share'||metric==='marketShare';
      const maps=new Map(rows.map(k=>[k,Product.aggregate(last.entries.filter(x=>rowOf(x)===k),colOf)]));
      const records=rows.flatMap(r=>columns.map(c=>{const a=maps.get(r).get(c);return [last.period,last.status,r,c,a?.count||0,numberText(a?.sales||0,4),numberText(pct(a?.sales||0,d))];}));
      const chart={kind:'brandStack',periods:rows,calendarPeriods:(!isPct||d>0)?[last.period]:[],unit:attrUnit(metric),limit:isPct?100:undefined,lines:columns.map((name,i)=>({name,color:attrColor(name,i),values:rows.map(k=>(!isPct||d>0)?attrValue(maps.get(k).get(name),metric,d):null)}))};
      return {records,chart};
    }
    function crossHeatmap(matrix,rowLabels,colLabels,metric,effective,rowLabel,colLabel){
      const unit=metric==='count'?'项次':metric==='volume'?'万台':'%';
      return {kind:'heatmap',periods:rowLabels,calendarPeriods:effective,unit,rowLabel,colLabel,lines:colLabels.map(name=>({name,values:rowLabels.map(r=>Product.matrixValue(matrix,r,name,metric))}))};
    }
    function crossRecords(matrix,rows,cols,range,periods){
      const cov=[pct(matrix.knownRow,matrix.total),pct(matrix.knownCol,matrix.total),pct(matrix.knownBoth,matrix.total)];
      return rows.flatMap(r=>cols.map(c=>{const v=matrix.cells.get(r)?.get(c)||{sales:0,count:0};return [range,periods.join(' / '),periods.length,r,c,v.count,numberText(v.sales,4),numberText(Product.matrixValue(matrix,r,c,'share')),numberText(Product.matrixValue(matrix,r,c,'row_share')),numberText(Product.matrixValue(matrix,r,c,'col_share')),numberText(matrix.total,4),...cov.map(x=>numberText(x))];}));
    }
    const crossHeaders=['统计区间','有效自然周','有效周数','行类别','列类别','入榜统计项次','样本销量/万台','全样本销量占比/%','行内销量占比/%','列内销量占比/%','全部样本销量/万台','行属性覆盖率/%','列属性覆盖率/%','双属性覆盖率/%'];
    return Object.freeze({
      attrColor, attrMetricLabel, attrUnit, pct, nonempty, attrValue, attrBrand,
      attrRows, attrHeaders, attrTrend, attrMatrix, crossHeatmap, crossRecords, crossHeaders
    });
  }

  namespace.productAggregation = Object.freeze({ create });
})(window);
