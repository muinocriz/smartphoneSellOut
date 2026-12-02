(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const { publicResearchHeadings } = namespace.studioPosterCopy;
  const { publicationJob, updatePosterExportOptions } = namespace.studioExport;
  const StudioPref = root.StudioPreferences;

  const visualKeys=['ratio','theme','safeEnabled','safeRight','safeBottom','safeGuides'];
  const replacedThemes=new Map([
   ['lilac_cloud','midnight_ice'],
   ['coral_sunset','obsidian_mist'],
   ['morandi_sage','carbon_minimal'],
   ['graphite_apricot','obsidian_mist'],
   ['near_black','carbon_minimal']
  ]);

  function getVisualPreferences(){return {state:Object.fromEntries(visualKeys.map(k=>[k,namespace.studioContext.socialState[k]])),controls:StudioPref.values(['posterExportWidth']),watermark:{...namespace.studioContext.watermarkState},typography:PosterTypography.clean(namespace.studioContext.posterTypographyConfig)};}

  function setVisualPreferences(p){
   namespace.studioContext.posterTypographyConfig=PosterTypography.clean(p?.typography);
   const state=p?.state||{};
   if(['3:4','9:16'].includes(state.ratio))namespace.studioContext.socialState.ratio=state.ratio;
   const theme=replacedThemes.get(state.theme)??state.theme;
   if(Object.prototype.hasOwnProperty.call(namespace.studioContext.socialPalettes,theme))namespace.studioContext.socialState.theme=theme;
   for(const k of ['safeEnabled','safeGuides'])if(typeof state[k]==='boolean')namespace.studioContext.socialState[k]=state[k];
   for(const [k,id] of [['safeRight','safeRight'],['safeBottom','safeBottom']])if(Number.isFinite(state[k]))namespace.studioContext.socialState[k]=Math.max(0,Math.min(Number($(id).max),state[k]));
   for(const [id,key] of [['posterRatio','ratio'],['safeEnable','safeEnabled'],['safeGuides','safeGuides'],['safeRight','safeRight'],['safeBottom','safeBottom']])StudioPref.setControl($(id),namespace.studioContext.socialState[key]);
   StudioPref.apply(p?.controls,['posterExportWidth']);
   if(p?.watermark)for(const k of Object.keys(namespace.studioContext.watermarkDefaults))if(typeof p.watermark[k]===typeof namespace.studioContext.watermarkDefaults[k])namespace.studioContext.watermarkState[k]=p.watermark[k];
   if(namespace.studioContext.watermarkState.diagonalEnabled&&namespace.studioContext.watermarkState.centerEnabled)namespace.studioContext.watermarkState.centerEnabled=false;
   updatePosterExportOptions();PosterWatermark.sync(namespace.studioContext.watermarkState);namespace.studioContext.updateSafeLabels();namespace.studioContext.syncPaletteChooser();namespace.studioContext.syncTypographyControls();
  }

  function publicationIdentity(){const o=namespace.studioContext.socialData();return StudioPref.fingerprint(namespace.studioContext.researchStudioActive()?[namespace.studioContext.socialResearchSnapshot.key,namespace.studioContext.socialResearchSnapshot.config,namespace.studioContext.socialResearchSnapshot.chart,namespace.studioContext.socialResearchSnapshot.csv]:[o.d.label,o.models.map(m=>[m.rank,m.name,m.pixels,m.sale]),o.fit.k]);}

  function savePublicationScheme(){
   const signature=publicationIdentity();
   const data={visual:getVisualPreferences(),template:namespace.studioContext.socialState.template,signature,copy:{...namespace.studioContext.socialCopyState},dirty:{...namespace.studioContext.socialCopyDirty},duel:[namespace.studioContext.socialState.duelA,namespace.studioContext.socialState.duelB]};
   if(StudioPref.write('publication',data))notify('发布方案已保存至本浏览器');else notify('本地存储不可用或空间不足，方案未保存');
  }

  async function restorePublicationScheme(){
   const saved=StudioPref.read('publication');if(!saved.template){notify('没有已保存的发布方案');return;}
   if(publicationJob.busy)return;
   window.SalesEstimateArchive?.advanceResearchIntent();
   if(namespace.studioContext.isResearchTemplate(saved.template)){
    const key=saved.template.slice(9);
    if(!Object.prototype.hasOwnProperty.call(publicResearchHeadings,key)){notify('已保存的研究专题不再提供，请选择现有专题并重新保存发布方案');return;}
    if(!window.SalesEstimateArchive||!await window.SalesEstimateArchive.sendResearchToStudio(key))return;
   }else if(['top','versus','brands','leader'].includes(saved.template)){namespace.studioContext.leaveResearchStudio(saved.template);namespace.studioContext.updateSocial();}else return;
   setVisualPreferences(saved.visual);
   const same=publicationIdentity()===saved.signature;
   if(same){
    for(const k of Object.keys(namespace.studioContext.socialCopyState)){if(typeof saved.copy?.[k]==='string')namespace.studioContext.socialCopyState[k]=saved.copy[k];namespace.studioContext.socialCopyDirty[k]=saved.dirty?.[k]===true;}
    // Preserve hand-edited chart headers from older schemes in the new controls.
    if(namespace.studioContext.isResearchTemplate(saved.template)){
     for(const [oldKey,newKey] of [['chartHeader','tagLabel'],['chartSubheader','subtitle']])
      if(saved.dirty?.[oldKey]===true&&!saved.dirty?.[newKey]&&typeof saved.copy?.[oldKey]==='string'){
       namespace.studioContext.socialCopyState[newKey]=saved.copy[oldKey];namespace.studioContext.socialCopyDirty[newKey]=true;
      }
    }
    if(Array.isArray(saved.duel)){namespace.studioContext.socialState.duelA=Number.isInteger(saved.duel[0])?saved.duel[0]:0;namespace.studioContext.socialState.duelB=Number.isInteger(saved.duel[1])?saved.duel[1]:1;namespace.studioContext.updateDuelSelects();}
   }
   namespace.studioContext.updateSocial();
   StudioPref.write('visual',getVisualPreferences());notify(same?'已恢复发布方案及图卡内文字':'当前数据与保存时不同，仅恢复样式及选题；图卡内统计说明按当前数据生成');
  }

  function initPublicationPreferences(){
   setVisualPreferences(StudioPref.read('visual'));
   // Migrate saved schemes even if the user has not yet opened the restore action.
   StudioPref.read('publication');
   const host=$('socialStudio'),controls=document.createElement('div');controls.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:8px 0';
   for(const [label,action] of [['保存当前发布方案',savePublicationScheme],['恢复本地发布方案',restorePublicationScheme],['清除本地发布方案',()=>{StudioPref.remove('publication');notify('已清除本地发布方案，当前编辑内容不变');}]]){const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=label;b.onclick=action;controls.append(b);}
   $('templateChooser').after(controls);
   const persist=()=>StudioPref.write('visual',getVisualPreferences());
   for(const name of ['input','change','click'])host.addEventListener(name,ev=>{if(ev.target.closest('#posterRatio,#posterExportWidth,#safeEnable,#safeGuides,#safeRight,#safeBottom,#paletteChooser,[id^="wm"]'))queueMicrotask(persist);});
  }

  namespace.studioPublicationPreferences = Object.freeze({
    getVisualPreferences, setVisualPreferences, publicationIdentity, savePublicationScheme, restorePublicationScheme,
    initPublicationPreferences
  });
})(window);
