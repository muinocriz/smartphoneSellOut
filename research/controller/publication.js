(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  namespace.mountPublication = function ({
      researchNav, trackerView, archiveBridge, researchViews, researchContext,
      setResearchView, currentScope, readTrackerParams, Series, researchSubtitles,
      isRawResearch, lifeMode, lifeMetric, usesTopK, topKValue,
      capabilities, tailSettings, activePairs, filters, observedGroups,
      attributeSettings, modelExportRows, sourceTotals, activeGroups, matchesAttributes,
      coverageCheckOptions, lifecycleSettings, isCrossMarket, ensureMarketData, activateModuleTab,
      reportConsumerError, state
  }) {
    const researchSend=document.createElement('button');researchSend.type='button';researchSend.className='primary';researchSend.textContent='用当前专题生成图卡';
    const researchPNG=document.createElement('button');researchPNG.id='researchDirectPNG';researchPNG.type='button';researchPNG.className='secondary';researchPNG.textContent='导出当前图表 PNG';researchPNG.disabled=true;
    const researchActions=document.createElement('div');researchActions.style.cssText='display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0';
    researchActions.append(researchPNG,researchSend);
    const researchPNGHint=document.createElement('p');researchPNGHint.className='mini';researchPNGHint.textContent='直接 PNG 使用图文工作台当前主题、水印和导出宽度，按图表内容排版，不应用安全区裁切；发布图卡请使用右侧生成入口。';
    researchNav.after(researchActions,researchPNGHint);
    researchSend.onclick=()=>sendResearchToStudio(state.researchView);
    let researchPNGBusy=false;
    function researchChartHasData(chart){
      if(!chart)return false;
      if(chart.kind==='scatter'||chart.kind==='lifecycleQuadrant')return !!chart.lines[0]?.values.some((v,i)=>Number.isFinite(v)&&Number.isFinite(chart.lines[1]?.values[i]));
      return chart.lines.some(l=>l.values.some(v=>Number.isFinite(v)&&(!chart.logY||v>0)))||!!chart.rankLines?.some(l=>l.values.some(Number.isFinite));
    }
    function syncResearchPNGButton(){
      const button=$('researchDirectPNG');if(!button)return;
      let available;
      if(state.researchView==='model'){
        const mode=trackerView.value,sales=researchChartHasData(state.trackerPublicationChart);
        const ranks=!!state.trackerPublicationRank?.lines.some(l=>l.points.some(p=>Number.isFinite(p?.value)));
        available=mode==='both'?sales||ranks:mode==='sales'?sales:ranks;
      }else available=researchChartHasData(state.result.chart)||(['tail','lifecycle'].includes(state.researchView)&&!state.result.chart&&!!state.result.table?.rows.length);
      button.disabled=researchPNGBusy||!available||!archiveBridge.loaded||archiveBridge.masterLoading;
    }
    researchPNG.onclick=async()=>{
      if(researchPNGBusy)return;
      const snapshot=researchSnapshot(state.researchView,{direct:true});
      if(!snapshot){notify('当前专题没有可导出的有效图表或表格，请检查统计区间及筛选条件。');return;}
      // Capture the exact current result and export options before any asynchronous font loading.
      const palette=socialPalettes[socialState.theme],watermark={...watermarkState},width=PosterExport.widthOf($('posterExportWidth').value);
      const typography=PosterTypography.clean(posterTypographyConfig);
      researchPNGBusy=true;syncResearchPNGButton();researchPNG.textContent='正在导出 PNG…';
      try{
        const result=await exportResearchChartPNG(snapshot,{palette,watermark,width,typography});
        const name=[snapshot.title,snapshot.displayMetric,snapshot.range].join('-').replace(/[\\/:*?"<>|\s]+/g,'_');
        PosterExport.downloadBlob(result.blob,name+'.png');
        notify((result.width<width?'图表 PNG 已生成（超长图按画布安全限制缩放至 '+result.width+'px）':'图表 PNG 已生成')+(result.warnings?.length?'；可读性提示：'+result.warnings.join('；') : ''));
      }catch(err){notify('图表导出失败：'+err.message);}
      finally{researchPNGBusy=false;researchPNG.textContent='导出当前图表 PNG';syncResearchPNGButton();}
  };
    function researchSnapshot(key,{direct=false}={}){
      if(!Object.prototype.hasOwnProperty.call(researchViews,key)||!researchContext.ready)return null;
      if(!direct||key!==state.researchView)setResearchView(key,{userIntent:false});
      const scope=currentScope();if(!scope||!scope.weeks.length)return null;
      return namespace.snapshot.compose({
        key,direct,scope,p:readTrackerParams(),result: state.result,trackerPublicationChart: state.trackerPublicationChart,trackerPublicationRank: state.trackerPublicationRank,trackerView,
        masterCatalog:archiveBridge.masterCatalog,seriesVersion:Series.VERSION,trackerSelected: state.trackerSelected
      },{
        $, researchViews, researchSubtitles, isRawResearch, lifeMode, lifeMetric, researchChartHasData, notify, usesTopK, topKValue, capabilities, tailSettings, activePairs, filters, observedGroups, attributeSettings, modelExportRows, sourceTotals, activeGroups, matchesAttributes, coverageCheckOptions, lifecycleSettings
      });
    }
    let researchSendRequest=null;
    async function sendResearchToStudio(key=state.researchView){
      if(archiveBridge.masterLoading||!archiveBridge.loaded){notify('历史销量或机型主数据尚在加载，请读取完成后再生成专题。');return false;}
      const request={intent:researchContext.advanceIntent(),tab:archiveBridge.activeModuleTab};
      researchSendRequest=request;
      researchSend.disabled=true;researchSend.setAttribute('aria-busy','true');researchSend.textContent='正在生成图卡…';
      try{
        if(isCrossMarket(key)&&!state.marketCache){
          await ensureMarketData();
        }
        if(!researchContext.isCurrent(request.intent))return false;
        const s=researchSnapshot(key);
        if(!s){notify('当前专题没有可发布的研究结果；请检查区间、机型及分组。');return false;}
        if(!applyResearchTopicToStudio(s)){notify('当前专题无法导入图文工作台，请重新选择专题。');return false;}
        if(request.tab!=='social'){
          activateModuleTab('social');
          $('socialStudio').scrollIntoView({behavior:'smooth',block:'start'});
        }
        return true;
      }catch(err){
        if(!researchContext.isCurrent(request.intent))return false;
        reportConsumerError('专题图卡生成',err);
        const message='专题图卡生成失败：'+(err?.message||String(err));
        notify(message);
        const status=$('posterLayoutQuality');
        if(status){status.hidden=false;status.className='msg studio-layout-warning bad';status.textContent=message;}
        for(const id of ['downloadCard','copyCardToClipboard','downloadVersions','downloadAllCards']){const button=$(id);if(button)button.disabled=true;}
        return false;
      }finally{
        if(researchSendRequest===request){
          researchSendRequest=null;researchSend.disabled=false;
          researchSend.removeAttribute('aria-busy');researchSend.textContent='用当前专题生成图卡';
        }
      }
    }
    return {
      syncResearchPNGButton, sendResearchToStudio
  };
  };
})(window);
