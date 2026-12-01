(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const Pref = root.StudioPreferences;

  function restore($, storedResearch, researchControlIds) {
    Pref.apply(storedResearch.controls,researchControlIds);
    if(!['pair','multi'].includes($('dualView').value))$('dualView').value='pair';
    // Older releases had two implicit constraints; migrate to independent switches, keeping their previous default.
    if(storedResearch.controls?.coverageSkuEnabled===undefined)$('coverageSkuEnabled').checked=true;
    if(storedResearch.controls?.coverageTrendEnabled===undefined)$('coverageTrendEnabled').checked=true;
    if(storedResearch.controls?.coverageView==='coverage'&&storedResearch.controls?.coverageMissingSku===undefined)$('coverageView').value='sales';
    const savedTop=storedResearch.otherTop||{};
    Pref.setControl($('researchTopMode'),['all','10','20','30','custom'].includes(savedTop.mode)?savedTop.mode:'all');Pref.setControl($('researchTopK'),Number(savedTop.custom)>=1&&Number(savedTop.custom)<=10000?String(savedTop.custom):'40');
  }

  function save(input) {
    const { $, scope, p, end, key, researchView, controls, trackerAxes, scopeSettings,
      selectedByScope, groupStates, pairStates, pairFocusStates } = input;
    const existing=scopeSettings.get(key)||{};
    scopeSettings.set(key,{...existing,start:p.start,end:p.end,followLatest:end.value===end.options[end.options.length-1]?.value,...(researchView==='brand'?{brandBase:$('brandBase').value,brandCompare:$('brandCompare').value}:{}),...(researchView==='dual'?{dualBase:$('dualBase').value,dualCompare:$('dualCompare').value,dualFollowLatest:$('dualBase').value===$('dualBase').options[$('dualBase').options.length-2]?.value&&$('dualCompare').value===$('dualCompare').options[$('dualCompare').options.length-1]?.value}:{})});
    const activeTop={mode:$('researchTopMode').value,custom:$('researchTopK').value};
    Pref.write('research',{scopeId:scope.id,view:researchView,controls:controls,trackerAxes,scopes:[...scopeSettings],selected:[...selectedByScope].map(([k,v])=>[k,[...v]]),groups:[...groupStates],pairs:[...pairStates],pairFocus:[...pairFocusStates],otherTop:activeTop});
  }

  namespace.researchPreferences = Object.freeze({ restore, save });
})(window);
