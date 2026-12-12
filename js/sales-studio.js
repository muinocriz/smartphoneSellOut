/* Popular Models and Ranking Research publishing workflow, immutable export snapshots and local preferences. */
const socialState={template:'top',ratio:'3:4',theme:'editorial_paper',duelA:0,duelB:1,lastDS:null,duelOptions:null,safeEnabled:true,safeRight:13,safeBottom:10,safeGuides:true};
let posterTypographyConfig={},syncTypographyControls=()=>{};
let studioCopyConfig=null,studioCopyLoadMessage='文案配置加载中，暂不能导出图卡。';
const watermarkDefaults=PosterWatermark.defaults;
const watermarkState={...watermarkDefaults};
const socialCopyState={title:'',subtitle:'',tagLabel:'',disclaimer:'',chartNote:''};
const socialCopyDirty={title:false,subtitle:false,tagLabel:false,disclaimer:false,chartNote:false};
// Shared poster theme tokens for the estimator Canvas.
const socialPalettes=window.PosterThemes.estimatorPalettes;
function derivedData(){return deriveDataset(ds(),getFit())}
let socialArchiveDataset=null;
let socialResearchSnapshot=null;
let savedResearchHeader=null;
const researchContentFields=['title','subtitle','tagLabel','disclaimer','chartNote'];
function isResearchTemplate(type=socialState.template){return String(type).startsWith('research:');}
function researchStudioActive(){return isResearchTemplate()&&!!socialResearchSnapshot;}
function socialData(){return socialArchiveDataset?deriveDataset(socialArchiveDataset,socialArchiveDataset.archiveFit):derivedData()}
function syncStudioSourceActions(){
 const research=researchStudioActive(),archive=!research&&!!socialArchiveDataset,back=$('studioReturnSource'),current=$('studioUseCurrent');
 back.hidden=!(research||archive);back.textContent=research?'返回热销机型追踪':'返回历史榜单';
 current.hidden=!(research||archive);
}
function calibrationCount(o){return o.d.archiveRows ? o.d.archiveCalibrationCount : o.fit.preserved ? o.fit.count : o.d.calibrations.length}
function rejectedCount(o){return o.d.archiveRows ? o.d.archiveCalibrationCount-o.d.archiveAcceptedCount : o.fit.preserved ? o.fit.count-o.fit.acceptedCount : o.fit.statuses.filter(v=>v==='outlier').length}
function socialSourceName(o){return o.d.archiveSource||'RD观测'}
function setSocialArchiveDataset(d){
 if(socialArchiveDataset!==d){socialArchiveDataset=d;if(!researchStudioActive())for(const k of Object.keys(socialCopyDirty))socialCopyDirty[k]=false;}
 updateSocial();
}
function deriveDataset(d,fit){const bars=d.bars||[],total=bars.reduce((x,b)=>x+b.pixels,0);
 const models=bars.map((b,i)=>({name:b.name,rank:b.rank,pixels:b.pixels,brand:window.BrandUtils.classify(b.name,d.archiveRows ? b.archiveBrand : b.name === b.originalName ? b.originalBrand : '')||'未识别品牌',sale:d.archiveRows ? b.archiveSale : estimatedSale(b,fit),share:total?b.pixels/total:0,rel:bars[0]?b.pixels/bars[0].pixels:0,index:i}));
 const brands=[],by=Object.create(null);
 models.forEach(m=>{if(!by[m.brand]){by[m.brand]={brand:m.brand,count:0,pixels:0,sale:fit.k===null?null:0,share:0,hero:m.name,heroPixels:m.pixels,heroRank:m.rank};brands.push(by[m.brand])}
  const b=by[m.brand];b.count++;b.pixels+=m.pixels;if(fit.k!==null)b.sale+=m.sale;if(m.pixels>b.heroPixels){b.hero=m.name;b.heroPixels=m.pixels;b.heroRank=m.rank}
 });
 brands.forEach(b=>{b.share=total?b.pixels/total:0});brands.sort((a,b)=>b.pixels-a.pixels);
 const top3=models.slice(0,3).reduce((x,b)=>x+b.pixels,0),top5=models.slice(0,5).reduce((x,b)=>x+b.pixels,0);
 return {d,fit,models,brands,total,top3:total?top3/total:0,top5:total?top5/total:0,ratio:models.length>1?models[0].pixels/models[1].pixels:null,canPublish:fit.k!==null&&!['conflict','median'].includes(fit.fitMode)&&models.length>1}
}
// Presentation only: all estimated volumes are shown in wan units with one decimal.
function displayWan(value){return value===null||value===undefined||!Number.isFinite(value)?'待标定':fmt(value/10000,1)}
function displayTimes(v){return v===null||!Number.isFinite(v)?'—':fmt(v,2)+' 倍'}
function displayPct(v){return Number.isFinite(v)?fmt(v*100,1)+'%':'—'}
function updateSafeLabels(){const r=Math.round(socialState.safeRight),b=Math.round(socialState.safeBottom);if($('safeRightVal'))$('safeRightVal').textContent=r+'%'+(r===13?'（推荐）':'');if($('safeBottomVal'))$('safeBottomVal').textContent=b+'%'+(b===10?'（推荐）':'');if($('safeEnable'))$('safeEnable').checked=!!socialState.safeEnabled;if($('safeGuides'))$('safeGuides').checked=!!socialState.safeGuides;if($('safeRight'))$('safeRight').value=String(r);if($('safeBottom'))$('safeBottom').value=String(b)}
function syncPaletteChooser(){
 const holder=$('paletteChooser');if(!holder)return;
 holder.querySelectorAll('[data-theme]').forEach(btn=>{
  const theme=btn.dataset.theme;
  btn.classList.toggle('is-selected',theme===socialState.theme);
  btn.setAttribute('aria-pressed',String(theme===socialState.theme));
  const colors=socialPalettes[theme].swatches;
  btn.querySelectorAll('.ui-swatches i').forEach((dot,i)=>{dot.style.background=colors[i]||'#ffffff'});
 });
}
// Public-facing chart copy: intentionally separate from research method notes and CSV metadata.
const publicResearchHeadings = window.SalesResearch.studioPosterCopy.publicResearchHeadings;
function researchPosterTitleLimit(...args){return window.SalesResearch.studioPosterCopy.researchPosterTitleLimit(...args);}
function publicResearchTag(...args){return window.SalesResearch.studioPosterCopy.publicResearchTag(...args);}
function publicResearchChartNote(...args){return window.SalesResearch.studioPosterCopy.publicResearchChartNote(...args);}
function publicResearchCopy(...args){return window.SalesResearch.studioPosterCopy.publicResearchCopy(...args);}
function defaultPosterTag(...args){return window.SalesResearch.studioPosterCopy.defaultPosterTag(...args);}
function researchNoteDefaults(...args){return window.SalesResearch.studioPosterCopy.researchNoteDefaults(...args);}
function posterCopyDefaults(...args){return window.SalesResearch.studioPosterCopy.posterCopyDefaults(...args);}
function syncPosterCopyUI(...args){return window.SalesResearch.studioPosterCopy.syncPosterCopyUI(...args);}
function getPosterCopy(...args){return window.SalesResearch.studioPosterCopy.getPosterCopy(...args);}
function resetPosterCopy(...args){return window.SalesResearch.studioPosterCopy.resetPosterCopy(...args);}
function normalizeDuelSelection(data){
 if(socialState.lastDS!==data.d){
  socialCopyDirty.tagLabel=false;
  socialState.lastDS=data.d;socialState.duelA=0;
  const target=data.models.find(m=>m.brand==='华为');
  socialState.duelB=target?target.index:1;
 }
 if(!data.models.length){socialState.duelA=0;socialState.duelB=1;return}
 const max=data.models.length-1;
 socialState.duelA=Math.max(0,Math.min(socialState.duelA,max));
 socialState.duelB=Math.max(0,Math.min(socialState.duelB,max));
 if(max>0&&socialState.duelA===socialState.duelB)socialState.duelB=(socialState.duelA+1)%data.models.length;
}
function updateDuelSelects(data=socialData()){
 normalizeDuelSelection(data);
 const options=data.models.map(m=>`<option value="${m.index}">#${m.rank} ${e(m.name)}</option>`).join('');
 for(const key of ['A','B']){
  const node=$('duel'+key);
  if(socialState.duelOptions!==options)node.innerHTML=options;
  node.disabled=data.models.length<2;
  const value=data.models.length?String(socialState['duel'+key]):'';
  if(node.value!==value)node.value=value;
 }
 socialState.duelOptions=options;
}
function isMissingPostLabel(m){const name=String(m.name).trim();return !name||/^第\d+名$|^未命名/.test(name)}
function missingPostModels(o){return o.models.filter(isMissingPostLabel)}
function unclassifiedModels(o){return o.models.filter(m=>m.brand==='未识别品牌')}
function unclassifiedCount(o){return unclassifiedModels(o).length}
function formatModelRows(models){return models.map(m=>`第${m.rank}行（${m.name||'空白'}）`).join('、')}
function canDownloadSocial(o=socialData(),type=socialState.template){if(isResearchTemplate(type))return !!studioCopyConfig&&!!socialResearchSnapshot?.ready;if(!studioCopyConfig||!o.canPublish)return false;const namesMissing=o.models.filter(m=>/^第\d+名$/.test(m.name));if(type==='bundle')return !namesMissing.length&&!unclassifiedCount(o);if(type==='brands')return !unclassifiedCount(o);if(type==='top')return !namesMissing.some(m=>m.rank<=10);if(type==='versus')return ![o.models[socialState.duelA],o.models[socialState.duelB]].some(m=>!m||/^第\d+名$/.test(m.name));if(type==='leader')return !namesMissing.some(m=>m.rank<=2);return true}
function updateSocial(){if(researchStudioActive()){updateResearchStudio();return;}const o=socialData();$('downloadAllCards').textContent='一键打包四张图 + CSV';$('exportInsight').textContent='下载机型分析 CSV';$('exportBrands').hidden=false;updateDuelSelects(o);const safe=o.canPublish;const guard=$('qualityGuard');let flag='';if(o.d.archiveRows){if(!safe)flag='历史榜单的销量估算未达到发布条件，请核对归档标定数据。';else if(o.fit.fitMode==='single')flag='历史榜单仅一组标定，建议核实后发布。';else if(o.fit.fitMode==='robust')flag=`历史榜单原标定排除 ${rejectedCount(o)} 组，请核实后发布。`;}else if(!o.models.length){flag='当前未导入新榜单。请在上方导入截图并标定，或选择历史榜单生成图卡。'}else if(o.fit.fitMode==='conflict'||o.fit.fitMode==='median'){flag='标定组之间存在显著冲突：已暂停正式图卡和打包导出。请核对异常值、销量单位及统计周期。'}else if(!o.fit.k){flag='尚未输入已知销量：以下仅能预览柱长比例，不能导出带绝对销量的正式图卡。请先在上方加入至少一组标定。'}else if(o.fit.fitMode==='robust'){flag=`可以导出，但检测到 ${o.fit.statuses.filter(v=>v==='outlier').length} 组异常标定并已暂时排除。请核对数据后再发布。`}else if(o.fit.fitMode==='single'){flag='当前仅有一组标定：可导出估算图卡，但尚不能通过其他已知销量交叉校验。建议增加至少一组。'}else if(!safe){flag='当前数据尚未达到正式图卡发布条件，请核对标定数据。'}
 const missingModels=missingPostModels(o),unknownModels=unclassifiedModels(o).filter(m=>!isMissingPostLabel(m)),missing=missingModels.length,unknown=unknownModels.length;
 if(missing)flag+=` 尚未补全 ${missing} 个机型名称：${formatModelRows(missingModels)}。`;
 if(unknown)flag+=` ${unknown} 个条目品牌无法识别：${formatModelRows(unknownModels)}。品牌分析及整套打包需先补全标准品牌前缀。`;
 if(!studioCopyConfig)flag+=(flag?' ':'')+studioCopyLoadMessage;
 guard.className='msg warn';
 guard.hidden=!flag.trim();
 $('copyChartNoteField').hidden=true;$('copyDisclaimerLabel').textContent='免责附注（支持换行↙）';$('exportChartData').hidden=true;$('studioSource').textContent=o.d.archiveRows?'图卡数据源：历史榜单 · '+o.d.archiveDisplayLabel:'图卡数据源：当前标定榜单 · '+o.d.label;syncStudioSourceActions();
 const canExport=canDownloadSocial(o,socialState.template);
 guard.textContent=flag;$('downloadCard').disabled=publicationJob.busy||!canExport;$('copyCardToClipboard').disabled=publicationJob.busy||!canExport;$('downloadAllCards').disabled=publicationJob.busy||!canDownloadSocial(o,'bundle');
 $('duelSetup').hidden=socialState.template!=='versus';$('previewSize').textContent=socialState.ratio==='3:4'?'1080 × 1440':'1080 × 1920';
 $('insightSummary').innerHTML=renderInsightSummary(o);updateSafeLabels();syncPaletteChooser();syncPosterCopyUI(socialState.template,o);syncTypographyControls();syncWeiboDraft(o);requestPosterPreview();
}
function renderInsightSummary(o){if(!o.models.length)return '<p>尚无数据。</p>';const p=o.models[0],two=o.models[1];let cards=[['上榜条目',o.models.length+' 条'],['榜首 / 第二名',displayTimes(o.ratio)],['TOP3样本占比',displayPct(o.top3)],['识别品牌',o.brands.length+' 个']];if(o.fit.k!==null)cards[0]=['上榜样本估算合计',displayWan(o.models.reduce((sum,m)=>sum+m.sale,0))+' 万台'];return '<div class="insight-grid">'+cards.map(c=>`<div class="insight-cell"><div class="lab">${e(c[0])}</div><b>${e(c[1])}</b></div>`).join('')+'</div><div class="insight-note">'+e(`${p.name} 的柱长为 ${p.pixels}px；${two?two.name+' 为 '+two.pixels+'px；':''}品牌系列仅统计当前入榜条目；华为/OSTA、小米/REDMI、OPPO/一加/realme、vivo/iQOO分别归并，不能据此推算全市场份额。`)+'</div>'}
function studioExportLabel(o=socialData()){return researchStudioActive()?socialResearchSnapshot.range:o.d.label;}
function markStudioTemplate(){document.querySelectorAll('.studio-controls [data-template]').forEach(b=>b.classList.toggle('active',b.dataset.template===socialState.template));}
function leaveResearchStudio(next='top'){
 window.SalesEstimateArchive?.advanceResearchIntent();
 if(researchStudioActive()&&savedResearchHeader){
  for(const k of researchContentFields){socialCopyState[k]=savedResearchHeader[k].value;socialCopyDirty[k]=savedResearchHeader[k].dirty;}
 }
 socialResearchSnapshot=null;savedResearchHeader=null;socialState.template=next;markStudioTemplate();
}
function applyResearchTopicToStudio(snapshot){
 if(!snapshot?.ready||!Object.prototype.hasOwnProperty.call(publicResearchHeadings,snapshot.key))return false;
 if(!researchStudioActive()){
  savedResearchHeader=Object.fromEntries(researchContentFields.map(k=>[k,{value:socialCopyState[k],dirty:socialCopyDirty[k]}]));
 }
 socialResearchSnapshot=freezePublication(JSON.parse(JSON.stringify(snapshot)));socialState.template='research:'+snapshot.key;
 // Retain manually edited watermarks while rebuilding topic-specific copy.
 for(const k of researchContentFields)socialCopyDirty[k]=false;
 markStudioTemplate();updateSocial();return true;
}
function updateResearchStudio(){
 const s=socialResearchSnapshot,o=socialData();
 let flag=!s.ready?'当前研究专题无有效数据，暂不能导出。':s.config?.masterStatus==='unavailable'?'当前快照使用未匹配身份，未取得机型主数据；请核对后发布。':'';
 if(!studioCopyConfig)flag+=(flag?' ':'')+studioCopyLoadMessage;
 const guard=$('qualityGuard');guard.className='msg warn';guard.hidden=!flag;guard.textContent=flag;
 $('copyChartNoteField').hidden=false;$('copyDisclaimerLabel').textContent='图卡底部附注（可清空，支持换行）';$('exportChartData').hidden=false;
 $('studioSource').textContent='图卡数据源：冻结研究快照 · '+s.title+' · '+s.context;syncStudioSourceActions();
 const disabled=publicationJob.busy||!s.ready||!studioCopyConfig;$('downloadCard').disabled=disabled;$('copyCardToClipboard').disabled=disabled;$('downloadAllCards').disabled=disabled;
 $('downloadAllCards').textContent='打包专题 PNG + 数据 + 清单';
 $('duelSetup').hidden=true;$('previewSize').textContent=socialState.ratio==='3:4'?'1080 × 1440':'1080 × 1920';
 $('exportInsight').textContent='下载完整专题统计 CSV';$('exportBrands').hidden=true;
 $('insightSummary').innerHTML='<div class="insight-note">'+e([s.context,s.summary,s.detail,s.note].filter(Boolean).join('；'))+'</div>';
 updateSafeLabels();syncPaletteChooser();syncPosterCopyUI(socialState.template,o);syncTypographyControls();syncWeiboDraft(o);requestPosterPreview();
}

function weiboChartFields(...args){return window.SalesResearch.studioWeibo.weiboChartFields(...args);}
function weiboCardData(...args){return window.SalesResearch.studioWeibo.weiboCardData(...args);}

function syncWeiboDraft(...args){return window.SalesResearch.studioWeibo.syncWeiboDraft(...args);}

function initWeiboDraft(...args){return window.SalesResearch.studioWeibo.initWeiboDraft(...args);}

function freezePublication(...args){return window.SalesResearch.studioPublication.freezePublication(...args);}
// Exact displayed values (not the full analytical table), including zero and null distinctions.
function researchChartRows(...args){return window.SalesResearch.studioPublication.researchChartRows(...args);}
function researchManifest(...args){return window.SalesResearch.studioPublication.researchManifest(...args);}
function capturePublication(...args){return window.SalesResearch.studioPublication.capturePublication(...args);}
const publicationJob = window.SalesResearch.studioExport.publicationJob;
function beginPublication(...args){return window.SalesResearch.studioExport.beginPublication(...args);}
function endPublication(...args){return window.SalesResearch.studioExport.endPublication(...args);}
function publicationResult(...args){return window.SalesResearch.studioExport.publicationResult(...args);}
async function saveResearchBundle(...args){return window.SalesResearch.studioExport.saveResearchBundle(...args);}

function toCSV(...args){return window.SalesResearch.studioExport.toCSV(...args);}
function insightRows(...args){return window.SalesResearch.studioPublication.insightRows(...args);}
function brandRows(...args){return window.SalesResearch.studioPublication.brandRows(...args);}
function slugName(...args){return window.SalesResearch.studioPublication.slugName(...args);}
function downloadBlob(...args){return window.SalesResearch.studioExport.downloadBlob(...args);}
function exportCSVBlob(...args){return window.SalesResearch.studioExport.exportCSVBlob(...args);}
function getPosterExportWidth(...args){return window.SalesResearch.studioPublication.getPosterExportWidth(...args);}
function getPosterExportHeight(...args){return window.SalesResearch.studioPublication.getPosterExportHeight(...args);}
function updatePosterExportOptions(...args){return window.SalesResearch.studioExport.updatePosterExportOptions(...args);}
async function posterBlob(...args){return window.SalesResearch.studioExport.posterBlob(...args);}
function safeExport(...args){return window.SalesResearch.studioExport.safeExport(...args);}
async function saveCard(...args){return window.SalesResearch.studioExport.saveCard(...args);}
async function copyCardToClipboard(...args){return window.SalesResearch.studioExport.copyCardToClipboard(...args);}
async function saveCardVersions(...args){return window.SalesResearch.studioExport.saveCardVersions(...args);}
function cardName(...args){return window.SalesResearch.studioPublication.cardName(...args);}
// 离线 ZIP（Store 模式，无外部依赖；含 UTF-8 文件名和 CRC32）。
async function saveBundle(...args){return window.SalesResearch.studioExport.saveBundle(...args);}
// Safe-area controls only affect drawing geometry, not the rest of the studio DOM.
let previewFrame=0,previewSequence=0;
async function requestPosterPreview(scale=1){
 if($('socialStudio').hidden)return;
 const sequence=++previewSequence;
 if(typeof drawPoster!=='function'){
  try{await window.loadPosterScripts()}
  catch(error){notify(error.message);return}
 }
 if(sequence===previewSequence&&!$('socialStudio').hidden){
  drawPoster(socialState.template,$('posterCanvas'),socialData(),true,scale);
  if(scale===1)window.SalesResearch.studioExport.preparePreview();
 }
}
let previewScale=1;
function redrawSafeAreaPreview(scale=1){
 previewScale=scale;
 updateSafeLabels();
 if(previewFrame)return;
 previewFrame=requestAnimationFrame(()=>{
  previewFrame=0;
  requestPosterPreview(previewScale);
 });
}
const StudioPref=window.StudioPreferences;

function getVisualPreferences(...args){return window.SalesResearch.studioPublicationPreferences.getVisualPreferences(...args);}
function setVisualPreferences(...args){return window.SalesResearch.studioPublicationPreferences.setVisualPreferences(...args);}
function publicationIdentity(...args){return window.SalesResearch.studioPublicationPreferences.publicationIdentity(...args);}
function savePublicationScheme(...args){return window.SalesResearch.studioPublicationPreferences.savePublicationScheme(...args);}
async function restorePublicationScheme(...args){return window.SalesResearch.studioPublicationPreferences.restorePublicationScheme(...args);}
function initPublicationPreferences(...args){return window.SalesResearch.studioPublicationPreferences.initPublicationPreferences(...args);}

function initSocial(){PosterWatermark.mount(()=>watermarkState,()=>updateSocial());
 syncTypographyControls=PosterTypography.mount($('posterTypographyControls'),()=>socialState.template,()=>posterTypographyConfig,config=>{posterTypographyConfig=config;StudioPref.write('visual',getVisualPreferences());},()=>redrawSafeAreaPreview(),downloadBlob,()=>watermarkState);
 const previewWidth=$('posterPreviewWidth'),viewport=$('posterCanvas').parentElement;
 if(previewWidth)previewWidth.onchange=()=>{
  const value=previewWidth.value;
  if(['320','360','390','400'].includes(value)){viewport.dataset.phonePreview='';viewport.style.setProperty('--phone-preview-width',value+'px');}
  else {delete viewport.dataset.phonePreview;viewport.style.removeProperty('--phone-preview-width');}
 };
 $('studioReturnSource').onclick=()=>window.SalesEstimateArchive?.returnToStudioSource();
 $('studioUseCurrent').onclick=()=>{if(researchStudioActive())leaveResearchStudio('top');else window.SalesEstimateArchive?.advanceResearchIntent();setSocialArchiveDataset(null);};
 $('socialStudio').addEventListener('click',ev=>{const b=ev.target.closest('[data-template]');if(!b)return;if(isResearchTemplate(b.dataset.template)){window.SalesEstimateArchive?.sendResearchToStudio(b.dataset.template.slice(9));return;}leaveResearchStudio(b.dataset.template);updateSocial()});
 updatePosterExportOptions();
 $('posterExportWidth').addEventListener('change',window.SalesResearch.studioExport.preparePreview);
 $('posterRatio').onchange=ev=>{socialState.ratio=ev.target.value;updatePosterExportOptions();updateSocial()};
 $('paletteChooser')?.addEventListener('click',ev=>{const b=ev.target.closest('[data-theme]');if(!b)return;socialState.theme=b.dataset.theme;syncPaletteChooser();updateSocial()});
 $('safeEnable').onchange=ev=>{socialState.safeEnabled=ev.target.checked;redrawSafeAreaPreview()};
 $('safeGuides').onchange=ev=>{socialState.safeGuides=ev.target.checked;redrawSafeAreaPreview()};
 $('safeRight').oninput=ev=>{socialState.safeRight=Number(ev.target.value);redrawSafeAreaPreview(0.5)};
 $('safeBottom').oninput=ev=>{socialState.safeBottom=Number(ev.target.value);redrawSafeAreaPreview(0.5)};
 for(const key of ['safeRight','safeBottom'])$(key).addEventListener('change',()=>redrawSafeAreaPreview());
 for(const key of ['A','B'])$('duel'+key).onchange=ev=>{socialState['duel'+key]=Number(ev.target.value);if(socialState.duelA===socialState.duelB){notify('请选择两个不同的机型');socialState['duel'+key]=(socialState['duel'+key]+1)%Math.max(2,socialData().models.length);$('duel'+key).value=String(socialState['duel'+key])}updateSocial()};
 [['copyTitle','title'],['copySubtitle','subtitle'],['copyTagLabel','tagLabel'],['copyDisclaimer','disclaimer'],['copyChartNote','chartNote']].forEach(([id,key])=>{$(id).addEventListener('input',ev=>{socialCopyState[key]=ev.target.value;socialCopyDirty[key]=true;updateSocial()})});
 $('resetPosterCopy').onclick=()=>{resetPosterCopy();notify('已恢复当前模板默认文案')};
 $('downloadCard').onclick=saveCard;$('copyCardToClipboard').onclick=copyCardToClipboard;$('downloadVersions').onclick=saveCardVersions;$('downloadAllCards').onclick=saveBundle;
 $('exportChartData').onclick=()=>{if(researchStudioActive())exportCSVBlob(researchChartRows(socialResearchSnapshot),slugName(studioExportLabel())+'_图表数据.csv');};
 $('exportInsight').onclick=()=>{if(researchStudioActive()){const s=socialResearchSnapshot;exportCSVBlob(s.csv,slugName(studioExportLabel())+'_专题数据.csv');return;}const o=socialData();exportCSVBlob(insightRows(o),slugName(o.d.label)+'_机型派生分析.csv')};$('exportBrands').onclick=()=>{const o=socialData();exportCSVBlob(brandRows(o),slugName(o.d.label)+'_品牌上榜样本分析.csv')};
 initPublicationPreferences();updateSafeLabels();syncPaletteChooser();resetPosterCopy(true);updateSocial();ImageFonts.ready.then(ok=>{if(ok)updateSocial()});
 document.fonts?.addEventListener('loadingdone',event=>{if(event.fontfaces.some(face=>face.family==='SalesImageSerif'))updateSocial()});
}

const studioSessionKey='phoneSales.studioSession';
function saveStudioSession(){
 return SalesSite.sessionWrite(studioSessionKey,{
  template:socialState.template, research:socialResearchSnapshot, researchHeader:savedResearchHeader,
  archive:socialArchiveDataset, copy:{...socialCopyState}, dirty:{...socialCopyDirty},
  duel:[socialState.duelA,socialState.duelB]
 });
}
function restoreStudioSession(){
 const saved=SalesSite.sessionRead(studioSessionKey);
 if(!saved)return;
 if(saved.research&&!applyResearchTopicToStudio(saved.research))return;
 if(!saved.research&&['top','versus','brands','leader'].includes(saved.template))leaveResearchStudio(saved.template);
 if(saved.archive)socialArchiveDataset=saved.archive;
 if(saved.research)savedResearchHeader=saved.researchHeader;
 for(const key of Object.keys(socialCopyState)){
  if(typeof saved.copy?.[key]==='string')socialCopyState[key]=saved.copy[key];
  if(typeof saved.dirty?.[key]==='boolean')socialCopyDirty[key]=saved.dirty[key];
 }
 updateDuelSelects(socialData());
 if(Array.isArray(saved.duel)){
  [socialState.duelA,socialState.duelB]=saved.duel;
  updateDuelSelects();
 }
 updateSocial();
 // Rewrite the restored session in the current shape, without retired fields.
 saveStudioSession();
}

window.SalesResearch.studioContext = Object.freeze({
  socialState, socialCopyState, socialCopyDirty, researchContentFields, socialPalettes, watermarkDefaults, watermarkState, socialData, socialSourceName, isResearchTemplate, researchStudioActive, updateSocial, canDownloadSocial, displayTimes, displayWan, calibrationCount, studioExportLabel, updateDuelSelects, leaveResearchStudio, updateSafeLabels, syncPaletteChooser,
  get studioCopyConfig() { return studioCopyConfig; },
  get studioCopyLoadMessage() { return studioCopyLoadMessage; },
  get socialResearchSnapshot() { return socialResearchSnapshot; },
  get syncTypographyControls() { return syncTypographyControls; },
  get posterTypographyConfig() { return posterTypographyConfig; },
  set posterTypographyConfig(config) { posterTypographyConfig = config; }
});

initSocial();
restoreStudioSession();
StudioCopy.ready.then(config=>{
 studioCopyConfig=config;
 initWeiboDraft();updateSocial();
},error=>{
 studioCopyLoadMessage='文案配置加载失败，请刷新页面后重试。';
 console.error('文案配置加载失败',error);
 if(SalesSite.projectSupportsAdmin){
  $('weiboDraftPanel').hidden=false;$('weiboPrompt').disabled=true;$('resetWeiboPrompt').disabled=true;
  $('generateWeiboDraft').disabled=true;$('weiboDraftStatus').dataset.state='error';$('weiboDraftStatus').textContent=studioCopyLoadMessage;
 }
 updateSocial();
});
window.addEventListener('beforeunload',event=>{
 const saved=saveStudioSession();
 // Screenshot files and calibration are still in memory until exported.
 if(ds().bars.length||!saved){
  event.preventDefault();
  event.returnValue='';
 }
});
window.addEventListener('pagehide',saveStudioSession);

