(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const Product = root.ProductResearch;
  function render(scope,weeks,notice,services){
    const { $, col, catalog, canonicalName, fixedTopWeeks, topKValue, trackerPalette, numberText, researchTable, setChart } = services;
    const threshold=Math.min(52,Math.max(0,Math.floor(Number($('researchNewWeeks').value)||0)));$('researchNewWeeks').value=threshold;
    $('researchDesc').textContent='相邻可比较自然周才统计流动；按同一榜单口径的全部历史区分回榜和首次观测。首次观测且开售年龄为 P0 或 W1–W'+threshold+' 归为新品；更老为老机首次观测，无法判断日期为未知。首次观测不是实际首次上榜，退出不等于停销。';
    const rows=[],values=[[],[],[],[],[],[]],seen=new Set(),first=weeks[0].period;
    for(const w of fixedTopWeeks(scope.fullWeeks,topKValue())){if(w.period>=first)break;if(w.hasBoard)for(const k of w.map.keys())seen.add(k);}
    weeks.forEach((w,i)=>{const prev=weeks[i-1],ok=!!prev?.hasBoard&&w.hasBoard,add=ok?[...w.map].filter(([k])=>!prev.map.has(k)):[],out=ok?[...prev.map].filter(([k])=>!w.map.has(k)):[],stay=ok?w.count-add.length:null;
      const types={new:[],old:[],return:[],unknown:[]};for(const [k,r] of add)types[Product.entryType(catalog?.get(k),w,seen.has(k),threshold)].push(canonicalName(r[col.model]));
      [stay,ok?types.new.length:null,ok?types.old.length:null,ok?types.return.length:null,ok?types.unknown.length:null,ok?out.length:null].forEach((v,j)=>values[j].push(v));
      rows.push([w.period,w.top,w.originalCount,w.count??'',w.comparisonStatus,numberText(w.cutoff,4),stay??'',ok?add.length:'',ok?out.length:'',ok?types.new.length:'',ok?types.old.length:'',ok?types.return.length:'',ok?types.unknown.length:'',types.new.join('、'),types.old.join('、'),types.return.join('、'),types.unknown.join('、'),out.map(x=>canonicalName(x[1][col.model])).join('、')]);
      if(w.hasBoard)for(const k of w.map.keys())seen.add(k);
    });
    const chart={kind:'boardFlow',periods:weeks.map(w=>w.period),unit:'机型数',lines:['留榜','新品首次观测进入','老机首次观测进入','重新上榜','年龄未知进入','退出榜单'].map((name,i)=>({name,color:trackerPalette[i%trackerPalette.length],marker:ResearchCharts.markerAt(i),values:[...values[i]],imputed:[]}))};
    setChart(chart);
    ResearchCharts.svgBoardFlow($('researchChart'),$('researchLegend'),chart,namespace.registry.views.flow);
    researchTable(['周期','标称 TOP','原始实收条数','分析条数','周样本状态','门槛/万台','留榜','新进入合计','退出','新品首次观测','老机首次观测','重新上榜','年龄未知','新品名单','老机首次观测名单','回榜名单','未知名单','退出名单'],rows);
    notice.textContent='仅原始观测 · 新品门槛 P0 至 W'+threshold+' · 回榜按所选榜单口径全部历史判定。';return;
  }

  namespace.boardFlow = Object.freeze({ render });
})(window);
