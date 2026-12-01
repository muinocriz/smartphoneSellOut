(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const { getPosterCopy } = namespace.studioPosterCopy;
  const StudioPref = root.StudioPreferences;

  function weiboChartFields(item,fields){
   return Object.fromEntries(fields.filter(key=>item[key]!=null).map(key=>[key,item[key]]));
  }

  function weiboCardData(o){
   const type=namespace.studioContext.socialState.template,s=namespace.studioContext.researchStudioActive()?namespace.studioContext.socialResearchSnapshot:null;
   if(!namespace.studioContext.canDownloadSocial(o,type))return null;
   const {title,subtitle}=getPosterCopy(type,o);
   if(s){
    const base={title,subtitle,period:s.range,metric:s.displayMetric,scope:s.modeLabel,source:s.source,
     notes:[...new Set([s.chartNote,s.note].filter(Boolean))]};
    const chart=s.chart;
    if(!chart){
     const table=s.table;
     if(!table?.rows.length)return null;
     const columns=[0,1,2,3,7];
     return {...base,columns:columns.map(i=>table.headers[i]),rows:table.rows.slice(0,10).map(row=>columns.map(i=>row[i]))};
    }
    const lineFields=['name','brand','panel','metric','unit','values','lower','upper','delta','deltaLow','deltaHigh','sourcePeriods'];
    const lineData=line=>({...weiboChartFields(line,lineFields),
     ...(line.imputed?.some(Boolean)?{imputed:line.imputed}:{})});
    return {...base,chart:{...weiboChartFields(chart,['kind','axis','unit','xLabel','yLabel','periods']),
     lines:chart.lines.map(lineData),
     ...(chart.rankLines?{rankLines:chart.rankLines.map(lineData)}:{}),
     ...(chart.bands?.length?{bands:chart.bands.map(b=>weiboChartFields(b,['name','lower','upper']))}:{})}};
   }
   const base={title,subtitle,period:o.d.label,source:namespace.studioContext.socialSourceName(o),
    scope:'仅当前榜单样本。销量根据柱长标定估算，样本占比以入榜估算销量合计为分母。'};
   const model=m=>({rank:m.rank,name:m.name,estimatedSalesWan:namespace.studioContext.displayWan(m.sale)});
   if(type==='top'&&o.models.length)return {...base,models:o.models.slice(0,10).map(model)};
   if(type==='brands'&&o.brands.length)return {...base,brands:o.brands.slice(0,7).map(b=>({
    name:window.BrandUtils.groupLabel(b.brand),models:b.count,estimatedSalesWan:namespace.studioContext.displayWan(b.sale),sampleSharePct:fmt(b.share*100,1)
   }))};
   if(type==='versus'){
    const [a,b]=[o.models[namespace.studioContext.socialState.duelA],o.models[namespace.studioContext.socialState.duelB]];
    return {...base,models:[a,b].map(model),differenceWan:namespace.studioContext.displayWan(Math.abs(a.sale-b.sale)),
     salesRatio:namespace.studioContext.displayTimes(Math.max(a.pixels/b.pixels,b.pixels/a.pixels))};
   }
   if(type==='leader'&&o.models.length>=2){
    const first=o.models[0],last=o.models[o.models.length-1];
    const tailRatio=last&&last.pixels>0?first.pixels/last.pixels:null;
    const profile=namespace.rankingPoster?.leaderCumulativeProfile?.(o.models,o.total);
    return {...base,models:[first,last].map(model),sampleCount:o.models.length,
     leaderToLastRatio:tailRatio!==null&&Number.isFinite(tailRatio)?fmt(tailRatio,2)+'x':'—',
     top3SampleSharePct:fmt(o.top3*100,1),
     rankFor50PctShare:profile?.m50?.rank??null,rankFor80PctShare:profile?.m80?.rank??null};
   }
   return null;
  }

  const state={phase:'idle',jobId:0,draftCardKey:'',message:'',loginRequired:false};

  function syncWeiboDraft(o){
   if(!SalesSite.projectSupportsAdmin||!namespace.studioContext.studioCopyConfig?.deepseek.templates.length)return;
   const data=weiboCardData(o);
   const stale=state.draftCardKey&&state.draftCardKey!==JSON.stringify(data);
   const showStale=stale&&['ready','idle'].includes(state.phase);
   const status=$('weiboDraftStatus');
   $('generateWeiboDraft').disabled=state.phase==='generating'||!data;
   $('copyWeiboDraft').disabled=!$('weiboDraft').value.trim();
   $('weiboAdminLogin').hidden=!state.loginRequired;
   status.dataset.state=showStale?'stale':state.phase;
   status.textContent=showStale?'当前图卡已变化，草稿仍对应原图卡。':state.message;
  }

  function initWeiboDraft(){
   if(!SalesSite.projectSupportsAdmin)return;
   $('weiboDraftPanel').hidden=false;
   const prompt=$('weiboPrompt'),draft=$('weiboDraft'),status=$('weiboDraftStatus');
   const generate=$('generateWeiboDraft');
   const switches=$('weiboStyleOptions'),options=switches.querySelector('div');
   const configured=namespace.studioContext.studioCopyConfig.deepseek.templates;
   options.replaceChildren();
   for(const [index,item] of configured.entries()){
    const label=document.createElement('label'),input=document.createElement('input'),span=document.createElement('span');
    input.type='radio';input.name='weiboStyle';input.value=item.id;input.checked=index===0;
    span.textContent=item.label;label.append(input,span);options.append(label);
   }
   if(!configured.length){
    prompt.disabled=true;$('resetWeiboPrompt').disabled=true;generate.disabled=true;
    status.textContent='尚未配置提示词模板。';return;
   }
   const defaultWeiboPrompts=Object.fromEntries(configured.map(item=>[item.id,item.prompt]));
   const stored=StudioPref.read('weiboPrompt');
   const legacy=typeof stored.text==='string'?stored.text.replace("用一句短话说明：每周 TOP30 样本约覆盖六成销量，不代表全市场。图卡若含扩展样本或全市场对照，分别标清口径；估算值用“约”。","把必要的口径自然写进结论，例如“榜内份额”或“约 X 万台”。只写图表发现，不附加免责声明、口径段落或图例说明。") : '';
   const templates=Object.create(null);
   for(const style of Object.keys(defaultWeiboPrompts)){
    const saved=stored.templates?.[style]??(style==='plain'?legacy:'');
    if(typeof saved==='string'&&saved.trim()&&saved.length<=3000)templates[style]=saved;
   }
   let selectedStyle=switches.querySelector('input:checked').value;
   const showPrompt=()=>{prompt.value=templates[selectedStyle]||defaultWeiboPrompts[selectedStyle];};
   const savePrompt=()=>{
    const text=prompt.value.trim();
    if(text&&text!==defaultWeiboPrompts[selectedStyle])templates[selectedStyle]=text;
    else delete templates[selectedStyle];
    StudioPref.write('weiboPrompt',{templates});
   };
   showPrompt();
   prompt.onchange=savePrompt;
   switches.onchange=event=>{
    if(!Object.hasOwn(defaultWeiboPrompts,event.target.value))return;
    savePrompt();
    selectedStyle=event.target.value;
    showPrompt();
   };
   $('resetWeiboPrompt').onclick=()=>{
    prompt.value=defaultWeiboPrompts[selectedStyle];
    savePrompt();
   };
   const effectivePrompt=()=>prompt.value.trim()||defaultWeiboPrompts[selectedStyle];
   const refresh=()=>syncWeiboDraft(namespace.studioContext.socialData());
   function transition(phase,message,loginRequired=false){
    Object.assign(state,{phase,message,loginRequired});
    refresh();
   }
   draft.oninput=refresh;
   $('copyWeiboDraft').onclick=async()=>{
    try{await navigator.clipboard.writeText(draft.value);notify('微博文案已复制');}
    catch{draft.focus();draft.select();notify('已选中文案，可手动复制');}
   };
   generate.onclick=async()=>{
    if(state.phase==='generating')return;
    const data=weiboCardData(namespace.studioContext.socialData());
    if(!data)return;
    const job={
     id:++state.jobId,cardKey:JSON.stringify(data),styleId:selectedStyle,
     prompt:effectivePrompt(),draftText:draft.value
    };
    const styleLabel=switches.querySelector('input:checked').labels[0].textContent.trim();
    const body=JSON.stringify({style:job.prompt,data});
    if(new TextEncoder().encode(body).byteLength>96*1024){
     transition('error','图卡数据超过大小限制，请缩短研究区间后重新生成图卡。');
     return;
    }
    function expirationReason(){
     if(JSON.stringify(weiboCardData(namespace.studioContext.socialData()))!==job.cardKey)return '图卡已变化';
     if(draft.value!==job.draftText)return '草稿已被编辑';
     if(selectedStyle!==job.styleId)return '生成风格已切换';
     if(effectivePrompt()!==job.prompt)return '提示词已修改';
     return '';
    }
    transition('generating','正在生成'+styleLabel+'文案…');
    try{
     const response=await fetch('/admin/api/weibo-draft',{
      method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',redirect:'manual',body
     });
     if(response.type==='opaqueredirect'||[401,403].includes(response.status)){
      throw Object.assign(new Error('请先登录管理员，再返回这里生成文案。'),{loginRequired:true});
     }
     const result=await response.json().catch(()=>null);
     if(!response.ok||typeof result?.draft!=='string')throw Error(result?.message||'暂时无法生成文案，请稍后重试。');
     if(job.id!==state.jobId)return;
     const reason=expirationReason();
     if(reason){
      transition('expired',reason+'，本次生成结果已过期，当前草稿已保留。');
      return;
     }
     draft.value=result.draft;
     state.draftCardKey=job.cardKey;
     transition('ready','已生成「'+styleLabel+'」草稿，请核对后发布。');
    }catch(error){
     if(job.id!==state.jobId)return;
     const reason=expirationReason();
     if(reason)transition('expired',reason+'，本次生成结果已过期，当前草稿已保留。');
     else transition('error',error.message,Boolean(error.loginRequired));
    }
   };
  }

  namespace.studioWeibo = Object.freeze({
    weiboChartFields, weiboCardData, syncWeiboDraft, initWeiboDraft
  });
})(window);
