(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const Product = root.ProductResearch;
  const Series = root.SalesSeries;
  function mount(services) {
    const { $, e, col, trackerAxes, trackerView, renderTracker, currentScope, matchesAttributes, trackerBrandColors, lifeMode, lifeMetric, curvePoints, lifeMaps, lifeChart } = services;
    function addTrackerHeading(host,title,axis){
      const row=document.createElement('div');
      row.style.cssText='display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin:16px 0 4px';
      const heading=document.createElement('h3');heading.textContent=title;heading.style.margin='0';
      row.append(heading);
      if(axis){
        const button=document.createElement('button');
        button.id=axis==='sales'?'trackerSalesLog':'trackerRankLog';
        button.type='button';button.className=trackerAxes[axis]?'primary':'secondary';button.textContent='对数纵轴';
        button.setAttribute('aria-label',title+'：对数纵轴');
        button.setAttribute('aria-pressed',String(trackerAxes[axis]));
        button.onclick=()=>{
          trackerAxes[axis]=!trackerAxes[axis];
          renderTracker();
          $(button.id)?.focus({preventScroll:true});
        };
        row.append(button);
      }
      host.append(row);
    }
    function linkTrackerPlots(host,sales,rank){
      const svgs=[...host.querySelectorAll('svg')],n=sales.periods.length;if(!n||!svgs.length)return;
      const ns='http://www.w3.org/2000/svg',info=document.createElement('div');info.className='msg';info.style.cssText='position:sticky;left:0;max-width:100%;overflow-wrap:anywhere';info.textContent='移动鼠标或点击数据区，查看所选周的销量与排名。';host.prepend(info);
      const guides=svgs.map(svg=>{
        const g=document.createElementNS(ns,'line');g.setAttribute('data-trend-guide','1');g.setAttribute('y1','25');g.setAttribute('y2','265');g.setAttribute('stroke','#64748b');g.setAttribute('stroke-dasharray','4 4');g.setAttribute('pointer-events','none');g.setAttribute('visibility','hidden');svg.append(g);return {svg,g};
      });
      function show(i){
        guides.forEach(({svg,g})=>{const W=svg.viewBox.baseVal.width,x=n===1?(56+W-55)/2:56+i*(W-111)/(n-1);g.setAttribute('x1',x);g.setAttribute('x2',x);g.setAttribute('visibility','visible');});
        info.replaceChildren();const title=document.createElement('strong');title.textContent=sales.periods[i];info.append(title);
        sales.lines.forEach((l,j)=>{
          const p=rank.lines[j]?.points[i],v=l.values[i],row=document.createElement('div');row.style.color=l.color;
          row.textContent=l.name+'：'+(Number.isFinite(v)?v.toFixed(2)+' 万台'+(l.imputed?.[i]?'（含插补）':''):'销量缺失')+' / '+(Number.isFinite(p?.value)?'第 '+p.value+' 名（TOP '+p.top+'）':p?.status||'无对应记录')+(lifeMode()&&p?.period?' · '+p.period:'');info.append(row);
        });
      }
      for(const {svg} of guides){
        const move=ev=>{const pt=svg.createSVGPoint();pt.x=ev.clientX;pt.y=ev.clientY;const matrix=svg.getScreenCTM();if(!matrix)return;const q=pt.matrixTransform(matrix.inverse()),W=svg.viewBox.baseVal.width;if(q.y<25||q.y>265||q.x<50||q.x>W-49)return;show(n===1?0:Math.max(0,Math.min(n-1,Math.round((q.x-56)/(W-111)*(n-1)))));};
        svg.addEventListener('pointermove',move);svg.addEventListener('click',move);
        svg.addEventListener('pointerleave',()=>guides.forEach(({g})=>g.setAttribute('visibility','hidden')));
      }
    }
    function renderTrackerMatrix(host,rank){
      if(!rank.periods.length)return;
      const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),L=230,T=48,cw=78,ch=34,W=Math.max(720,L+rank.periods.length*cw+20),H=T+rank.lines.length*ch+55;
      svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('role','img');svg.setAttribute('aria-label','历史原始排名矩阵');svg.style.cssText='display:block;width:100%;min-width:'+W+'px';
      function node(tag,attrs,txt,parent=svg){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(txt!=null)el.textContent=txt;parent.append(el);return el;}
      const fill=v=>v===1?'#164e87':v<=3?'#327ab5':v<=5?'#83b6dc':v<=10?'#c6ddf0':'#e8f0f8';
      rank.periods.forEach((p,i)=>node('text',{x:L+(i+.5)*cw,y:30,'text-anchor':'middle','font-size':12,fill:'currentColor'},p));
      rank.lines.forEach((l,j)=>{
        const yy=T+j*ch;const name=node('text',{x:L-10,y:yy+22,'text-anchor':'end','font-size':13,fill:'currentColor'},l.name.length>17?l.name.slice(0,16)+'…':l.name);node('title',{},l.name,name);
        l.points.forEach((p,i)=>{
          const v=p?.value,x=L+i*cw,valid=Number.isFinite(v),rect=node('rect',{x:x+2,y:yy+2,width:cw-4,height:ch-4,rx:4,fill:valid?fill(v):'#f1f3f5',stroke:valid?'none':'#d7dce2'});
          node('title',{},l.name+' · '+(p?.period||rank.periods[i])+' · '+(valid?'第'+v+'名 / TOP '+p.top:p?.status||'无对应记录'),rect);
          node('text',{x:x+cw/2,y:yy+22,'text-anchor':'middle','font-size':14,fill:valid&&v<=3?'#fff':'#334155','pointer-events':'none'},valid?v:p?.status==='榜单缺失'?'×':'—');
        });
      });
      node('text',{x:10,y:H-25,'font-size':13,fill:'currentColor'},'深蓝：前3名  ·  蓝色：4–10名  ·  浅蓝：11名以后  ·  × 榜单缺失  ·  — 无排名记录');
      host.append(svg);
    }
    function trackerRankChart(scope,curves,periods){
      const rankOf=(w,key)=>{const r=w.map.get(key),v=Number(r?.[col.rank]);return Number.isSafeInteger(v)&&v>0?v:null;};
      return {periods,lines:curves.map(o=>{
        const byPeriod=new Map();
        for(const w of scope.weeks){
          const age=lifeMode()?Product.lifecycle(o.m.master,w):null;
          if(lifeMode()&&(!age||age.partial))continue;
          byPeriod.set(lifeMode()?age.label:w.period,{value:rankOf(w,o.m.key),period:w.period,top:w.top||w.count,status:!w.hasBoard?'榜单缺失':w.map.has(o.m.key)?'原始榜单观测':'无排名记录'});
        }
        return {name:o.m.name,color:o.color,points:periods.map(p=>byPeriod.get(p)||null)};
      })};
    }
    function renderTrackerRank(host,rank){
      const n=rank.periods.length;if(!n)return;
      const W=Math.max(720,n*48+110),H=310,L=56,R=W-55,T=25,B=265;
      const ranks=rank.lines.flatMap(l=>l.points.map(p=>p?.value)).filter(Number.isFinite);
      if(!ranks.length){const empty=document.createElement('p');empty.className='mini';empty.textContent='当前区间无原始排名记录。';host.append(empty);return;}
      const axis=rank.logY?SalesChartLayout.logAxis(ranks,{rank:true}):ResearchCharts.rankAxis(Math.min(...ranks),Math.max(...ranks));
      const x=i=>n===1?(L+R)/2:L+i*(R-L)/(n-1);
      const y=v=>T+axis.ratio(v)*(B-T);
      const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
      svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('role','img');svg.setAttribute('aria-label','原始榜单排名走势，较高名次在顶部');svg.style.cssText='width:100%;min-width:560px';
      function node(tag,attrs,txt,parent=svg){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(txt!=null)el.textContent=txt;parent.append(el);return el;}
      const ticks=axis.ticks;
      let lastTickY=-Infinity;
      for(const v of ticks){
        const yy=y(v);
        if(yy-lastTickY<15)continue;
        node('line',{x1:L,x2:R,y1:yy,y2:yy,stroke:'currentColor',opacity:.14});
        node('text',{x:L-8,y:yy+4,'text-anchor':'end',fill:'currentColor','font-size':11},v);
        lastTickY=yy;
      }
      node('text',{x:L,y:13,fill:'currentColor','font-size':11},'原始排名'+(rank.logY?' · 对数':''));
      const stride=Math.max(1,Math.ceil(n/15));rank.periods.forEach((p,i)=>{if(i%stride===0||i===n-1)node('text',{x:x(i),y:B+20,'text-anchor':'middle',fill:'currentColor','font-size':10},p);});
      rank.lines.forEach(l=>l.points.forEach((p,i)=>{
        if(!Number.isFinite(p?.value))return;
        const prev=l.points[i-1];
        if(Number.isFinite(prev?.value))node('line',{x1:x(i-1),x2:x(i),y1:y(prev.value),y2:y(p.value),stroke:l.color,'stroke-width':2.5});
        svg.insertAdjacentHTML('beforeend',ResearchCharts.svgMarker(l.marker,x(i),y(p.value),4.5,l.color));const dot=svg.lastElementChild;
        node('title',{},l.name+' · '+p.period+' · 第'+p.value+'名 · TOP '+p.top,dot);
      }));
      host.append(svg);
      const note=document.createElement('p');note.className='mini';note.textContent='原始榜单排名，不因筛选重新排名；无记录留空，不插补。各期榜单规模可能不同，排名不代表全市场排名。';host.append(note);
    }
    function render(trackerData,trackerSelected){
      let trackerPublicationChart;
      const scope=currentScope(), chart=$('trackerChart'), legend=$('trackerLegend'), table=$('trackerRows');
      chart.replaceChildren();legend.replaceChildren();table.replaceChildren();
      $('trackerExport').disabled=!scope||!scope.models.some(m=>trackerSelected.has(m.key)&&matchesAttributes(m.key));
      if(!scope){$('trackerStatus').textContent='暂无符合口径的周销量榜单数据。';return;}
      const c=Object.fromEntries(trackerData.header.map((h,i)=>[h,i]));
      const models=scope.models.filter(m=>trackerSelected.has(m.key)&&matchesAttributes(m.key));
      const metric=$('trackerMode').value;
      const brandColors=trackerBrandColors(scope);
      const curves=models.map(m=>({m,color:brandColors.get(m.key)||'#64748b',rows:scope.rows.filter(r=>r[c.sequence_id]===m.key)}));
      $('trackerStatus').textContent=(scope.expanded?'扩展样本 · 合计条目保持独立 · ':'')+scope.weeks.length+' 周 / '+scope.models.length+(scope.expanded?' 个去重统计项 · 已选且符合属性筛选 ':' 款长期追踪机型 · 已选且符合属性筛选 ')+models.length+(scope.expanded?' 项 · 插补 ':' 款 · 插补 ')+curves.reduce((n,o)=>n+o.rows.filter(r=>r[c.is_imputed]==='1').length,0)+' 条';
      if(!curves.length){$('trackerStatus').textContent+=scope.expanded?' · 请勾选符合当前参数的统计项。':' · 请勾选符合当前参数的机型；必要时降低覆盖率。';return;}
      if(lifeMode()){
        const items=curves.map(o=>({key:o.m.key,name:o.m.name,color:o.color,rows:o.rows})),maps=lifeMaps(scope,items,c,metric);
        trackerPublicationChart=lifeChart(items,maps);
        $('trackerStatus').textContent+=' · '+lifeMetric(metric)+' · P0 不纳入；未知开售日期或缺失 W1 不回填。';
        if(!trackerPublicationChart.lines.some(l=>l.values.some(Number.isFinite)))$('trackerStatus').textContent+=' 当前区间无可绘制的完整销售周数据。';
      }else{
        trackerPublicationChart={periods:scope.weeks.map(w=>w.period),unit:'万台',lines:curves.map(o=>{const pts=curvePoints(o.rows,c,metric);return {name:o.m.name,color:o.color,values:pts.map(v=>v.value),imputed:pts.map(v=>v.imputed)};})};
      }
      trackerPublicationChart.logY=trackerAxes.sales;
      const rankChart=trackerRankChart(scope,curves,trackerPublicationChart.periods);
      rankChart.logY=trackerAxes.rank;
      trackerPublicationChart.lines.forEach((l,i)=>{l.marker=ResearchCharts.markerAt(i);rankChart.lines[i].marker=l.marker;});
      if(trackerView.value==='both'||trackerView.value==='sales'){
        addTrackerHeading(chart,metric==='cumulative_wan'?'累计销量增量走势':'周销量走势','sales');
        ResearchCharts.svgLine(chart,legend,trackerPublicationChart,'热销机型销量折线图',4);
        if(trackerAxes.sales){
          const note=document.createElement('p');note.className='mini';
          note.textContent='对数纵轴仅绘制正销量，零值处断线。';chart.append(note);
        }
      }else{
        for(const l of trackerPublicationChart.lines){const span=document.createElement('span');span.style.color=l.color;span.textContent=(l.marker||'●')+' '+l.name;legend.append(span);}
      }
      if(trackerView.value==='both'||trackerView.value==='rank'){addTrackerHeading(chart,'榜单排名走势','rank');renderTrackerRank(chart,rankChart);}
      if(trackerView.value==='matrix'){addTrackerHeading(chart,'历史排名矩阵');renderTrackerMatrix(chart,rankChart);}
      if(trackerView.value!=='matrix')linkTrackerPlots(chart,trackerPublicationChart,rankChart);
      for(const o of curves){
        const last=o.rows[o.rows.length-1], n=o.rows.filter(r=>r[c.is_imputed]==='1').length;
        const show=v=>v===''?'—':Number(v).toFixed(2);
        const tr=document.createElement('tr');tr.innerHTML='<td>'+e(o.m.name)+'</td><td>'+e(o.m.master?.sale_start_date||'—')+'</td><td>'+e(Product.lifecycle(o.m.master,scope.weeks.at(-1))?.label||'—')+'</td><td>'+e((100*Number(last[c.coverage_rate])).toFixed(1))+'%</td><td>'+n+'</td><td class="num">'+e(show(last[c.weekly_wan]))+'</td><td class="num">'+e(show(last[c.cumulative_wan]))+'</td>';table.append(tr);
      }
      return { chart: trackerPublicationChart, rank: rankChart };
    }
    return render;
  }

  function modelExportRows(trackerData,trackerSelected,services){
    const { $, currentScope, matchesAttributes, lifeMode, researchModel, curvePoints, seriesRows, filters } = services;
    const c=Object.fromEntries(trackerData.header.map((h,i)=>[h,i])),scope=currentScope(),metric=$('trackerMode').value;
    const rows=(scope?.rows||[]).filter(r=>trackerSelected.has(r[c.sequence_id])&&matchesAttributes(r[c.sequence_id]));
    const source=Series.versionedRows({...trackerData,rows}),byKey=new Map(),weeks=new Map((scope?.weeks||[]).map(w=>[w.period,w]));
    if(scope&&lifeMode())for(const key of new Set(rows.map(r=>r[c.sequence_id])))byKey.set(key,Product.aligned(researchModel(key),scope.weeks,curvePoints(seriesRows(scope,c,key),c,'weekly_wan'),metric==='cumulative_wan'));
    return source.map((r,i)=>{
      if(!i)return [...r,'product_filters','chart_axis','chart_metric','sale_start_date','lifecycle_week','lifecycle_chart_wan','lifecycle_chart_imputed'];
      const model=researchModel(r[c.sequence_id]),age=Product.lifecycle(model,weeks.get(r[c.period])),point=age&&!age.partial?byKey.get(r[c.sequence_id])?.get(age.index):null;
      return [...r,JSON.stringify(filters()),lifeMode()?'lifecycle':'calendar',metric,model?.sale_start_date||'',age?.label||'',point?.value==null?'':Number(point.value).toFixed(4),point?.value==null?'':point.imputed?'1':'0'];
    });
  }

  namespace.modelTrend = Object.freeze({ mount, exportRows: modelExportRows });
})(window);
