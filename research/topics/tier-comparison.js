(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const Product = root.ProductResearch;
  function renderTierComparison(scope,c,services){
    const { $, knownModels, activePairs, lifeMode, lifeMetric, archiveBridge, seriesRows, lifeMaps, lifeChart, researchModel, curvePoints, trackerPalette, numberText, researchTable, setChart } = services;
    const weeks=scope.weeks,known=knownModels(scope),pairs=activePairs(scope),metric=$('trackerMode').value,focus=Number($('researchPairFocus').value),life=lifeMode();
    const metricName=life?lifeMetric(metric):metric==='cumulative_wan'?'区间累计增量':'周销量增量';
    $('researchDesc').textContent=life?'按各机型正式开售后的完整销售周对齐。P0 排除；累计仅从 W1 连续有效观测起算，允许当前设置下的插补，不向历史前回填。双边缺失不计算比较。':'按相同自然周比较旧代与新代，不推断用户换机；双边有效才计算差值、倍数及贡献率。';
    const records=[],issues=[],eligible=new Set(scope.models.map(m=>m.key));
    const series=key=>({key,name:known.get(key)||archiveBridge.masterCatalog?.get(key)?.model_name||key||'未选择',rows:seriesRows(scope,c,key)});
    pairs.forEach((p,i)=>{
      const name=p.name.trim()||'档位 '+(i+1),old=series(p.old),next=series(p.next),distinct=p.old&&p.next&&p.old!==p.next&&(!scope.expanded||!window.SalesFusion.memberIds(scope,p.old).some(id=>window.SalesFusion.memberIds(scope,p.next).includes(id)));
      if(!distinct)issues.push(name+'：请选择不同的新旧代机型');
      else if(!eligible.has(p.old)||!eligible.has(p.next))issues.push(name+'：部分机型当前无可用序列');
      let axis,points,chart;
      if(life){
        const maps=lifeMaps(scope,[old,next],c,metric);axis=Product.lifecycleAxis(maps);
        chart=lifeChart([old,next],maps,axis);
        points=maps.map(m=>axis.map(n=>m.get(n)||{value:null,period:'',imputed:false}));
        if(!researchModel(p.old)?.sale_start_date||!researchModel(p.next)?.sale_start_date)issues.push(name+'：缺少开售日期');
      }else{
        axis=weeks.map(w=>w.period);points=[old,next].map(o=>curvePoints(o.rows,c,metric).map((v,j)=>({...v,period:axis[j]})));
        chart={periods:axis,unit:'万台',lines:[old,next].map((o,j)=>({name:o.name,color:trackerPalette[j],values:points[j].map(v=>v.value),imputed:points[j].map(v=>v.imputed)}))};
      }
      if(i===focus&&distinct){setChart(chart);ResearchCharts.svgLine($('researchChart'),$('researchLegend'),chart,namespace.registry.views.tier);}
      let comparable=0;
      axis.forEach((w,j)=>{const a=points[0][j],b=points[1][j],x=a.value,y=b.value,ok=!!distinct&&x!==null&&y!==null;if(ok)comparable++;
        records.push([name,life?'W'+w:w,old.name,next.name,a.period||'',b.period||'',metricName,numberText(x,4),numberText(y,4),numberText(ok?y-x:null,4),numberText(ok&&x>0?y/x:null,3),numberText(ok&&x+y>0?100*y/(x+y):null),!distinct?'机型未配置或重复':!ok?'缺少可比数据':a.imputed||b.imputed?'含插补':scope.expanded?'扩展观测':'原始观测']);
      });
      if(distinct&&!comparable)issues.push(name+'：没有双边有效的'+(life?'完整销售周':'自然周'));
    });
    $('researchPairInfo').textContent=issues.join('；');
    researchTable(['档位','周期','旧代机型','新代机型','旧代自然周','新代自然周','统计指标','旧代销量/万台','新代销量/万台','新旧销量差/万台','新代/旧代倍数','新代贡献率/%','数据状态'],records);
    $('researchNotice').textContent=pairs.length+' 个档位 · '+(life?'完整销售周同期':'自然周同期')+' · 图表展示选定档位；CSV 包含全部档位。空值不代表零。';
  }

  namespace.tierComparison = Object.freeze({ render: renderTierComparison });
})(window);
