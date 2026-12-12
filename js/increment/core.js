'use strict';
const {COLUMNS:FIELDS,numberText}=SalesLongData;
const records=[];
const metadata=Object.create(null);

// === 1. Utilities, Dates & Colors ===
const fmt=n=>Number(n.toFixed(4)).toLocaleString('zh-CN',{maximumFractionDigits:4});
function monday(period){
  const match=/^(\d{4})-W(\d{2})$/.exec(period);
  return match ? IsoSalesWeek.isoWeekMonday(+match[1],+match[2]) : null;
}
function isoWeekLabel(period,separator=' '){
  const date=new Date(monday(period));
  return period.replace('-W','W')+separator+(date.getUTCMonth()+1)+'/'+date.getUTCDate();
}
function iso(t){
  const year=new Date(t+259200000).getUTCFullYear();
  return year+'-W'+String(1+(t-monday(year+'-W01'))/604800000).padStart(2,'0');
}
const periods=[];
function display(point,format=fmt){return point?(point.op==='='?'':point.op==='>='?'≥':point.op)+format(point.value):'—'}

const byId=id=>document.getElementById(id);
function selectFilter(id,value){
  const group=byId(id);
  group.dataset.value=value;
  for(const button of group.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.value===value));
}
function filterLabel(id){return byId(id).querySelector('[aria-pressed="true"]').textContent}
for(const id of ['brand','metric','axis','gap']){
  byId(id).onclick=event=>{
    const button=event.target.closest('button[data-value]');
    if(!button||button.disabled)return;
    const value=button.dataset.value;
    const resetAllBrands=id==='brand'&&value==='';
    if(id==='brand'&&activeEdit)return;
    if(!resetAllBrands&&byId(id).dataset.value===value)return;
    selectFilter(id,value);
    if(id==='brand')syncBrand();
    else draw({resetRange:id==='metric'||id==='axis'});
  };
}
const selected=new Set();
let savedLists=[];
try{savedLists=JSON.parse(localStorage.getItem('increments.lists')||'[]').filter(l=>typeof l.name==='string'&&Array.isArray(l.keys))}catch{}
const BRAND_HUE={"小米":24,"redmi":38,"华为":2,"osta":12,"星芒":12,"osta星芒":12,"星芒osta":12,"荣耀":344,"oppo":138,"一加":168,"vivo":214,"iqoo":234,"苹果":276};
// [色相偏移, 饱和度, 亮度]：相邻序号的亮度和色相尽量拉开
const SHADE=[[0,80,48],[-12,70,34],[12,78,62],[6,90,40],[-8,60,56],[14,65,30],[-14,85,66],[-4,55,44],[10,70,52],[-10,80,38]];
function hsl2hex(h,s,l){h=((h%360)+360)%360;s/=100;l/=100;const a=s*Math.min(l,1-l);
  const f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,"0")};
  return "#"+f(0)+f(8)+f(4)}
function assignColors(rows){const n=new Map();let other=0;
  rows.forEach(r=>{const h=BRAND_HUE[r.brand]??BRAND_HUE[r.brand.toLowerCase()];
    if(h==null){r.cl=r.cd=PAL[other++%PAL.length];return}
    const k=n.get(r.brand)||0;n.set(r.brand,k+1);const [dh,sa,li]=SHADE[k%SHADE.length];
    r.cl=hsl2hex(h+dh,sa,li);r.cd=hsl2hex(h+dh,sa,Math.min(74,li+14))})} // 深色背景下整体提亮
const PAL=["#2f6fde","#e0592a","#1c9a6c","#b4489f","#d29a00","#0f9bb0","#7a5ae0","#c23b4e","#5d8a1f","#8a6a4a","#3b4fa0","#d06d9c"];
function brandDotColor(brand,dark){
  const h=BRAND_HUE[brand]??BRAND_HUE[brand.toLowerCase()];
  if(h==null)return PAL[0];
  return hsl2hex(h,80,dark?62:48);
}


const styles=new Map();
let focused=null;
function themeColor(variable){return getComputedStyle(document.documentElement).getPropertyValue(variable).trim()}
window.addEventListener('site-theme-change',()=>{if(sourceText){choices();draw()}});

const weekMs=7*IsoSalesWeek.DAY;
