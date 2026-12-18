/* Popular Models and Ranking Research poster typography. Overrides are sparse: absence preserves the original adaptive design. */
const PosterTypography=(()=>{
 const common={
  title:['主标题',24,750],subtitle:['副标题',14,500],tag:['标签',8,650],footer:['来源及免责声明（页脚）',8,400],watermark:['水印文字',null,700]
 };
 const groups={
  top:{rank:['排名',12,500],model:['机型名称',13,500],sale:['销量数值',12,500]},
  versus:{rank:['参考 / 对比机型及排名',null,500],model:['机型名称',13,500],metric:['指标名称',null,500],sale:['销量数值',null,500],ratio:['销量倍数',null,500],difference:['销量差值',null,500]},
  brands:{metric:['榜单概览',12,500],brand:['品牌名称',13,500],sale:['销量与样本占比',12,500],model:['主力机型',12,500]},
  leader:{rank:['榜首标识',null,500],model:['榜首机型名称',13,500],sale:['榜首销量',null,500],metric:['指标名称',null,500],ratio:['榜首末名倍数',null,500],share:['集中度占比',null,500],axis:['坐标刻度 / 节点',8,400]},
  research:{axisTitle:['坐标轴 / 子图标题',13,500],axis:['轴刻度 / 周次',8,400],legend:['图例',8,400],chartLabel:['图内名称 / 分类标签',null,500],chartValue:['图内数据标签',null,500],stackLabel:['堆叠 / 流向分组名称',13,500],stackValue:['堆叠区块数值',8,400],tableHead:['表头',null,500],tableBody:['表格内容',null,500],chartNote:['图表说明',8,400]}
 };
 const lineFields={
  line:[1.2,.2,3],radius:[1.2,.3,4],stroke:[.4,0,2],
  legend:[8,4,60],axis:[8,4,60],weight:[400,100,900]
 };
 const lineDefaults={...Object.fromEntries(Object.entries(lineFields).map(([key,[value]])=>[key,value])),shape:'mixed'};
 const spacingFields=Object.freeze({xAxisGap:{label:'横轴标签轴距',default:8,max:20},yAxisGap:{label:'纵轴标签轴距',default:4,max:16},axisLegendGap:{label:'横轴标签与图例间距',default:8,max:24}});
 const families={default:'原始中英数字混排',sans:'黑体 / 无衬线',serif:'宋体 / 衬线',mono:'等宽字体'};
 const validScope=k=>['top','versus','brands','leader'].includes(k)||/^research:[A-Za-z0-9_-]+$/.test(k);
 const roles=k=>k==='common'?common:groups[k.startsWith('research:')?'research':k]||{};
 const isCommon=role=>Object.prototype.hasOwnProperty.call(common,role);
 const scope=(type,role)=>isCommon(role)?'common':type;
 const clean=raw=>{
  const out={};
  for(const [k,values] of Object.entries(raw||{})){
   if(k!=='common'&&!validScope(k)||!values||typeof values!=='object')continue;
   for(const [role,v] of Object.entries(values)){
    if(k==='common'&&role==='lineStyle'&&v&&typeof v==='object'){
     const style={};
     for(const [key,[,min,max]] of Object.entries(lineFields)){
      if(Number.isFinite(v[key]))style[key]=Math.max(min,Math.min(max,v[key]));
     }
     if(v.shape==='circle')style.shape=v.shape;
     if(Object.keys(style).length)(out.common??={}).lineStyle=style;
     continue;
    }
    if(role==='spacing'&&k.startsWith('research:')&&v&&typeof v==='object'){
     const a={};for(const [key,d] of Object.entries(spacingFields))if(typeof v[key]==='number'&&Number.isFinite(v[key]))a[key]=Math.max(0,Math.min(d.max,v[key]));
     if(Object.keys(a).length)(out[k]??={}).spacing=a;
     continue;
    }
    if(!Object.prototype.hasOwnProperty.call(roles(k),role)||!v||typeof v!=='object')continue;
    const a={};
    if(v.visible===false)a.visible=false;
    if(typeof v.size==='number'&&Number.isFinite(v.size))a.size=Math.max(4,Math.min(60,v.size));
    if(typeof v.weight==='number'&&Number.isFinite(v.weight))a.weight=Math.max(100,Math.min(900,Math.round(v.weight)));
    if(Object.prototype.hasOwnProperty.call(families,v.family)&&v.family!=='default')a.family=v.family;
    if(v.style==='italic')a.style='italic';
    if(Object.keys(a).length)(out[k]??={})[role]=a;
   }
  }
  return out;
 };
 const audits=new WeakMap();
 let profile=null,activeType='',activeRole='';
 function withProfile(config,type,draw){const old=[profile,activeType,activeRole];profile=config||{};activeType=type;activeRole='';try{return draw();}finally{[profile,activeType,activeRole]=old;}}
 function withRole(role,draw){const old=activeRole;activeRole=role;try{return draw();}finally{activeRole=old;}}
 function current(role=activeRole){return profile?.[scope(activeType,role)]?.[role]||{};}
 function lineStyle(key){return profile?.common?.lineStyle?.[key]??lineDefaults[key];}
 function size(role,fallback){
  const studioDefault=profile&&activeType.startsWith('research:')&&['axis','legend','stackValue'].includes(role)?(role==='stackValue'?groups.research[role][1]:lineStyle(role)):null;
  const n=current(role).size??studioDefault;
  return n==null?fallback:n*3;
 }
 function spacing(key,fallback){return current('spacing')[key]??fallback;}
 function readabilityMin(fallback){
  if(activeRole==='tag')return size('tag',common.tag[1]*3);
  if(activeType==='leader'&&activeRole==='axis')return size('axis',groups.leader.axis[1]*3);
  return activeRole==='axis'||activeRole==='legend'?size(activeRole,fallback):fallback;
 }
 function font(size,weight,base,role=activeRole){
  const a=current(role),family=a.family==='sans'?ImageFonts.sans:a.family==='serif'?ImageFonts.serif:a.family==='mono'?ImageFonts.mono:base;
  const defaultWeight=profile&&activeType.startsWith('research:')&&['axis','legend'].includes(role)?lineStyle('weight'):weight;
  return (a.style==='italic'?'italic ':'')+(a.weight??defaultWeight)+' '+size+'px '+family;
 }
 function visible(role=activeRole){return current(role).visible!==false;}
 // 单独切换显示状态不能触发自定义字体的布局分支。
 function has(role){return Object.keys(current(role)).some(key=>key!=='visible');}
 function hasAny(){return !!(profile&&(Object.keys(profile.common||{}).length||Object.keys(profile[activeType]||{}).length));}
 function auditText(ctx,x,y,width,ascent,descent,align,role=activeRole){
  if(!role||!visible(role)||!hasAny()||![x,y,width,ascent,descent].every(Number.isFinite)||width<=0)return;
  const a=audits.get(ctx);if(!a)return;
  const left=x-(align==='right'?width:align==='center'?width/2:0),b={l:left,r:left+width,t:y-ascent,b:y+descent,custom:has(role)};
  if(b.custom&&(b.l<-2||b.r>(a.safeRight??Infinity)+2||b.t<-2||b.b>(a.safeBottom??Infinity)+2))a.warnings.add('自定义排版文字可能超出安全区域，请检查预览');
  const boxes=a.typographyBoxes??=[];
  if(boxes.some(v=>(b.custom||v.custom)&&Math.min(b.r,v.r)-Math.max(b.l,v.l)>3&&Math.min(b.b,v.b)-Math.max(b.t,v.t)>3))a.warnings.add('自定义排版可能造成文字重叠，请缩小字号或调整图幅');
  if(boxes.length<600)boxes.push(b);
 }
 function exportConfig(config){
  const defaults=Object.fromEntries(Object.entries({common,...groups}).map(([scope,items])=>[scope,Object.fromEntries(Object.entries(items).map(([role,[label,size,weight]])=>[role,{label,size,weight,visible:true,family:'default',style:'normal',bold:weight>=700}]))]));
  const overrides=clean(config);
  for(const values of Object.values(overrides))for(const v of Object.values(values))if(v.weight!=null)v.bold=v.weight>=700;
  return {schema_version:1,reference_width:360,unit:'logical_px',defaults,line_style_defaults:lineDefaults,spacing_defaults:Object.fromEntries(Object.entries(spacingFields).map(([k,v])=>[k,v.default])),font_families:families,defaults_note:'Reference defaults; null or geometry-dependent values inherit the original adaptive renderer. Weight determines bold.',override_policy:'missing_property_inherits_original_renderer; common_shared; each_template_or_research_topic_independent',overrides};
 }
 function mount(host,getType,getConfig,setConfig,redraw,download,watermark){
  let selected='title',lastType='';
  const el=id=>host.querySelector('#'+id);
  const type=()=>getType();
  const available=()=>({...common,...roles(type())});
  const currentValue=()=>getConfig()?.[scope(type(),selected)]?.[selected]||{};
  function sync(){
   const t=type(),all=available();
   if(t!==lastType){
    if(!all[selected])selected='title';lastType=t;
    el('typoElements').replaceChildren(...Object.entries(all).map(([key,v])=>{const o=document.createElement('option');o.value=key;o.textContent=(isCommon(key)?'公共 · ':'当前图卡 · ')+v[0];return o;}));
   }
   el('typoElements').value=selected;
   const v=currentValue(),d=all[selected],wm=watermark(),sharedLineText=t.startsWith('research:')&&['axis','legend'].includes(selected);
   const lineStyle=getConfig()?.common?.lineStyle;
   const defaultSize=selected==='watermark'?(wm.diagonalEnabled?wm.diagonalSize:wm.centerSize)/3:sharedLineText?(lineStyle?.[selected]??lineDefaults[selected]):d[1];
   const defaultWeight=sharedLineText?(lineStyle?.weight??lineDefaults.weight):d[2],value=v.size??defaultSize;
   el('typoVisible').checked=v.visible!==false;
   el('typoScope').textContent=(isCommon(selected)?'所有图卡共享':'仅当前图卡 / 研究专题')+'；参考默认字号：'+(defaultSize==null?'随布局自动':Number(defaultSize.toFixed(2))+' px')+'，参考默认字重：'+defaultWeight;
   el('typoSize').value=value==null?'':Number(value.toFixed(2));el('typoSize').placeholder='自动';el('typoSizeRange').value=value??12;
   el('typoFamily').value=v.family||'default';el('typoStyle').value=v.style||'normal';
   el('typoWeight').value=v.weight??defaultWeight;el('typoBold').checked=(v.weight??defaultWeight)>=700;
   el('typoWatermarkHint').hidden=selected!=='watermark';
   el('typoLineStyle').hidden=!t.startsWith('research:');
   for(const [key,value] of Object.entries(lineDefaults))el('typoLine-'+key).value=lineStyle?.[key]??value;
   el('typoChartSpacing').hidden=!t.startsWith('research:');
   for(const [key,d] of Object.entries(spacingFields)){const input=el('typoSpacing-'+key);input.value=getConfig()?.[t]?.spacing?.[key]??d.default;}
  }
  function patch(patch){
   const config=clean(getConfig()),k=scope(type(),selected);
   const v={...currentValue(),...patch};(config[k]??={})[selected]=v;
   setConfig(clean(config));sync();redraw();
  }
  el('typoElements').onchange=e=>{selected=e.target.value;sync();};
  el('typoVisible').onchange=e=>patch({visible:e.target.checked});
  el('typoSizeRange').oninput=e=>patch({size:Number(e.target.value)});
  el('typoSize').oninput=e=>{const n=Number(e.target.value);if(e.target.value!==''&&n>=4&&n<=60)patch({size:n});};
  el('typoSize').onchange=e=>patch({size:e.target.value===''?null:Number(e.target.value)});
  el('typoFamily').onchange=e=>patch({family:e.target.value});
  el('typoStyle').onchange=e=>patch({style:e.target.value});
  el('typoWeight').oninput=e=>{const n=Number(e.target.value);if(e.target.value!==''&&n>=100&&n<=900)patch({weight:n});};
  el('typoWeight').onchange=e=>patch({weight:e.target.value===''?null:Number(e.target.value)});
  el('typoBold').onchange=e=>patch({weight:e.target.checked?700:400});
  function patchLineStyle(patch){
   const config=clean(getConfig());
   (config.common??={}).lineStyle=patch;
   setConfig(clean(config));sync();redraw();
  }
  for(const [key,[,min,max]] of Object.entries(lineFields)){
   const input=el('typoLine-'+key);
   input.oninput=()=>{
    const value=input.valueAsNumber;
    if(Number.isFinite(value)&&value>=min&&value<=max)
     patchLineStyle({...getConfig()?.common?.lineStyle,[key]:value});
   };
   input.onchange=sync;
  }
  el('typoLine-shape').onchange=e=>patchLineStyle({...getConfig()?.common?.lineStyle,shape:e.target.value});
  el('typoLineReset').onclick=()=>patchLineStyle({});
  function patchSpacing(key,value){
   const c=clean(getConfig()),k=type();if(!k.startsWith('research:'))return;
   const v={...c[k]?.spacing,[key]:value};(c[k]??={}).spacing=v;setConfig(clean(c));sync();redraw();
  }
  for(const [key,d] of Object.entries(spacingFields)){
   const input=el('typoSpacing-'+key);input.oninput=()=>{const n=input.valueAsNumber;if(Number.isFinite(n)&&n>=0&&n<=d.max)patchSpacing(key,n);};
   input.onchange=()=>patchSpacing(key,input.value===''?null:input.valueAsNumber);
  }
  el('typoSpacingReset').onclick=()=>{const c=clean(getConfig()),k=type();if(c[k]){delete c[k].spacing;if(!Object.keys(c[k]).length)delete c[k];}setConfig(c);sync();redraw();};
  el('typoResetOne').onclick=()=>{const c=clean(getConfig()),k=scope(type(),selected);if(c[k]){delete c[k][selected];if(!Object.keys(c[k]).length)delete c[k];}setConfig(c);sync();redraw();};
  el('typoResetAll').onclick=()=>{setConfig({});sync();redraw();};
  el('typoExport').onclick=()=>download(new Blob([JSON.stringify(exportConfig(getConfig()),null,2)],{type:'application/json;charset=utf-8'}),'module3-typography.json');
  sync();return sync;
 }
 return Object.freeze({clean,withProfile,withRole,size,spacing,lineStyle,readabilityMin,font,visible,has,hasAny,audits,auditText,exportConfig,mount});
})();
