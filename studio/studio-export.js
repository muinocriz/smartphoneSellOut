(function (root) {
  'use strict';
  const namespace = root.SalesResearch;
  const { capturePublication, freezePublication, researchChartRows, researchManifest, slugName } = namespace.studioPublication;

  const publicationJob=PosterExport.createJob({
   buttons:()=>[$('downloadCard'),$('copyCardToClipboard'),$('downloadVersions'),$('downloadAllCards')],
   status:()=>$('posterExportStatus'),
   onIdle:()=>namespace.studioContext.updateSocial()
  });

  function beginPublication(message){return publicationJob.begin(message)}

  function endPublication(){publicationJob.end()}

  function publicationResult(message,kind='success'){publicationJob.report(message,kind)}

  async function saveResearchBundle(){
   if(publicationJob.busy){notify('已有图卡导出正在进行');return;}
   const o=safeExport(),s=namespace.studioContext.socialResearchSnapshot;if(!o||!s?.ready)return;
   const pub=capturePublication([namespace.studioContext.socialState.template],o),card=pub.cards[0],r=pub.research,folder=pub.folder;
   if(!beginPublication('正在生成研究专题 PNG…'))return;
   try{
    const png=await posterBlob(pub,card),enc=new TextEncoder();
     publicationJob.report('正在打包专题图文与 CSV…');
    const files=[{name:folder+'.png',bytes:png},{name:folder+'_完整统计.csv',bytes:enc.encode(toCSV(r.csv))},{name:folder+'_图表数据.csv',bytes:enc.encode(toCSV(researchChartRows(r)))},{name:'统计口径.txt',bytes:enc.encode([r.context,r.description,r.detail,r.note,r.chartNote,'有效自然周：'+r.effectivePeriods.join(' / '),'主数据版本：'+(r.config?.masterRevision||'不可用')].filter(Boolean).join('\n'))},{name:'发布清单.json',bytes:enc.encode(JSON.stringify(researchManifest(r,pub),null,2))}];
    downloadBlob(await zipArchive(files),folder+'_图卡发布包.zip');publicationResult('当前研究专题已打包');
   }catch(err){publicationResult('打包失败：'+err.message,'error')}finally{endPublication()}
  }

  function toCSV(rows){return CsvUtils.stringifyCSV(rows,{bom:true})}

  function downloadBlob(blob,name){PosterExport.downloadBlob(blob,name)}

  function exportCSVBlob(rows,name){downloadBlob(new Blob([toCSV(rows)],{type:'text/csv;charset=utf-8'}),name)}

  function updatePosterExportOptions(){
   PosterExport.updateOptions($('posterExportWidth'),namespace.studioContext.socialState.ratio);
  }

  async function posterBlob(publication,card){
   const serif=Object.values(publication.typography||{}).some(group=>Object.values(group).some(role=>role?.family==='serif'));
   await Promise.all([PosterExport.waitForFonts({serif}),window.loadPosterScripts?.()]);
   return PosterExport.canvasPNG(c=>{
    const quality=drawPoster(card.type,c,publication.data,false,publication.width/1080,{...publication,copy:card.copy,ready:card.ready});
    if(quality.errors.length)throw new Error(card.name+'：'+quality.errors.join('；')+'。请调整留白或附注。');
   });
  }

  function safeExport(type=namespace.studioContext.socialState.template){const o=namespace.studioContext.socialData();if(!namespace.studioContext.studioCopyConfig){notify(namespace.studioContext.studioCopyLoadMessage);return null;}if(namespace.studioContext.isResearchTemplate(type)){if(namespace.studioContext.socialResearchSnapshot?.ready)return o;notify('请先生成有有效数据的研究专题');return null;}if(!namespace.studioContext.canDownloadSocial(o,type)){notify('请先完成可靠标定，并补全对应图卡所需的机型名称/品牌信息');return null}return o}

  async function saveCard(){
   if(publicationJob.busy){notify('已有图卡导出正在进行');return;}
   const o=safeExport();if(!o)return;
   const pub=capturePublication([namespace.studioContext.socialState.template],o),card=pub.cards[0];
   if(!beginPublication('正在生成高清 PNG…'))return;
   try{const blob=await posterBlob(pub,card);downloadBlob(blob,slugName(pub.label)+'_'+card.name+'_'+pub.state.ratio.replace(':','x')+'.png');publicationResult('导出完成')}catch(err){publicationResult('PNG 导出失败：'+err.message,'error')}finally{endPublication()}
  }

  async function copyCardToClipboard(){
   if(publicationJob.busy){notify('已有图卡导出正在进行');return;}
   const o=safeExport();if(!o)return;
   const pub=capturePublication([namespace.studioContext.socialState.template],o),card=pub.cards[0];
   if(!beginPublication('正在生成高清 PNG 并写入剪贴板…'))return;
   try{await PosterExport.copyImageBlob(posterBlob(pub,card));publicationResult('已复制到剪贴板')}catch(err){publicationResult('剪贴板导出失败：'+err.message,'error')}finally{endPublication()}
  }

  async function saveCardVersions(){
   if(publicationJob.busy){notify('已有图卡导出正在进行');return;}
   if(!namespace.studioContext.socialState.safeEnabled)return;
   const o=safeExport();if(!o)return;
   if(!beginPublication('正在准备两种海报版本…'))return;
   try{
    const pub=capturePublication([namespace.studioContext.socialState.template],o),card=pub.cards[0];
    const name=slugName(pub.label)+'_'+card.name+'_'+pub.state.ratio.replace(':','x')+'.png';
    await PosterExport.exportSafeVersions(publicationJob,name,
     enabled=>freezePublication({...pub,state:{...pub.state,safeEnabled:enabled}}),
     publication=>posterBlob(publication,card));
   }catch(err){publicationResult('多版本导出失败：'+err.message,'error')}finally{endPublication()}
  }

  async function zipArchive(files){
    const zip=await import(new URL('studio/zip-archive.js',document.baseURI).href);
    return zip.zipArchive(files);
  }

  async function saveBundle(){
   if(publicationJob.busy){notify('已有图卡导出正在进行');return;}
   if(namespace.studioContext.researchStudioActive()){await saveResearchBundle();return;}
   const o=safeExport('bundle');if(!o)return;
   let archiveRows;try{archiveRows=window.SalesEstimateArchive.buildRows(o)}catch(err){notify(err.message);return}
   const pub=capturePublication(['top','versus','brands','leader'],o);
   const standardCSV=toCSV([window.SalesEstimateArchive.header,...archiveRows]);
   const folder=pub.folder,enc=new TextEncoder(),ratio=pub.state.ratio;
   if(!beginPublication('正在生成图卡 1 / '+pub.cards.length+'…'))return;
   try{
    const files=[];
    for(const [index,card] of pub.cards.entries()){
     publicationJob.report('正在生成图卡 '+(index+1)+' / '+pub.cards.length+'…');
     const png=await posterBlob(pub,card);
     files.push({name:folder+'/图卡/'+card.name+'_'+ratio.replace(':','x')+'.png',bytes:png});
    }
    files.push({name:folder+'/数据/本期标准销量.csv',bytes:enc.encode(standardCSV)});
    files.push({name:folder+'/数据/机型派生分析.csv',bytes:enc.encode(toCSV(pub.original.insight))});
    files.push({name:folder+'/数据/品牌入榜样本分析.csv',bytes:enc.encode(toCSV(pub.original.brands))});
    const readme=['本压缩包由手机销量柱长像素标定器生成','榜单：'+pub.data.d.label,'图卡比例：'+ratio,'PNG 分辨率：'+pub.width+' × '+pub.height+' px','已知销量标定：'+pub.original.calibrations+'组','拟合系数：'+pub.data.fit.k+' 台/像素','状态：'+pub.data.fit.fitMode,'','【重要限制】','1. 所有绝对销量均根据'+pub.original.source+'截图与用户已知数据按像素比例估算，并非官方或全市场销量。','2. 品牌上榜样本占比只统计本图中有柱条的条目，不得解释为市场份额。','3. 合并行按一条记录处理，不能拆分机型销量。','4. 数值显示的小数精度不代表测算具有同等精度。','5. 如输入标定来自累计销量差值，应确保时间窗口与当前榜单一致。'].join('\n');
    files.push({name:folder+'/使用说明.txt',bytes:enc.encode(readme)});
    files.push({name:folder+'/排版配置.json',bytes:enc.encode(JSON.stringify(PosterTypography.exportConfig(pub.typography),null,2))});
    publicationJob.report('正在打包 ZIP 文件…');
    downloadBlob(await zipArchive(files),folder+'_图卡发布包.zip');publicationResult('四张图卡及 CSV 已打包');
   }catch(err){publicationResult('打包失败：'+err.message,'error')}finally{endPublication()}
  }

  namespace.studioExport = Object.freeze({
    publicationJob, beginPublication, endPublication, publicationResult, saveResearchBundle,
    toCSV, downloadBlob, exportCSVBlob, updatePosterExportOptions, posterBlob,
    safeExport, saveCard, copyCardToClipboard, saveCardVersions,
    zipArchive, saveBundle
  });
})(window);
