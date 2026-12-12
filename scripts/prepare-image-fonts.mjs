// Fixed, unmodified Google Fonts upstream TTFs verified by blob SHA-1 and packaged as WOFF2; the original OFL notices travel with them.
import { createHash, randomUUID } from 'node:crypto';
import { access, mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

const revision = '5026800714d07231937d92eb4cceabf06e05d74e';
const directory = fileURLToPath(new URL('../image-fonts/', import.meta.url));
const source = 'https://raw.githubusercontent.com/google/fonts/' + revision + '/ofl/';
const mono = [
  [400,'Regular','0c9770d5183ba60dc4350d3e011b782a320761ae'],
  [500,'Medium','33c546f68b6007a45a3f10e845523abb2db25399'],
  [600,'SemiBold','8f8998a139d8f61d3b96bdd3b512fca501a1f6b9'],
  [700,'Bold','17b406d221e7f27179344707bd543fb8470728ac']
].map(([weight,style,sha])=>({
  family:'SalesImageMono',weight:String(weight),folder:'ibmplexmono',
  upstream:'IBMPlexMono-'+style+'.ttf',file:'IBMPlexMono-'+style+'.'+sha.slice(0,8)+'.woff2',sha
}));
const faces = [
  {family:'SalesImageSans',weight:'100 900',folder:'notosanssc',upstream:'NotoSansSC[wght].ttf',file:'NotoSansSC.fb0637ba.woff2',sha:'fb0637bafbcd804fe32152370a1225990745b4bc'},
  {family:'SalesImageSerif',weight:'200 900',folder:'notoserifsc',upstream:'NotoSerifSC[wght].ttf',file:'NotoSerifSC.eab063fa.woff2',sha:'eab063faf229160a52d3760f5555150e4eb9e5bf'},
  ...mono
];
// Pin the actual WOFF2 bytes separately from the upstream TTF blob IDs.
const archive='https://raw.githubusercontent.com/muinocriz/smartphoneSellOut/0d8e1494adeab3778f0ad37c91a188917658be8f/image-fonts/';
const checksums=new Map([
  ['NotoSansSC.fb0637ba.woff2','43c2f58299a21aaa962886e536c9e69f3c284f6cb6be39c57ce54a89d05205aa'],
  ['NotoSerifSC.eab063fa.woff2','201e9b44cd136e8fb2f5f8e527749917d063729e7342e46e87057eb4cdf73e64']
]);
const licenses = [
  {folder:'notosanssc',file:'NotoSansSC-OFL.txt',sha:'1c9f43281b8f216c5461fe9ac729afbade7724e4'},
  {folder:'notoserifsc',file:'NotoSerifSC-OFL.txt',sha:'94d1bf7b52481343e2983fb7751e8b7abe1ea07b'},
  {folder:'ibmplexmono',file:'IBMPlexMono-OFL.txt',sha:'c35c4c618fab33da8695177b3a6cefe0810b7b28'}
].map(entry=>({...entry,upstream:'OFL.txt'}));
function blobSHA(bytes){
  return createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
}
async function downloadVerified(entry){
  const url=source+entry.folder+'/'+encodeURIComponent(entry.upstream);
  const response=await fetch(url,{signal:AbortSignal.timeout(120000)});
  if(!response.ok)throw Error('Font download failed: '+entry.file+' HTTP '+response.status);
  const bytes=Buffer.from(await response.arrayBuffer());
  if(blobSHA(bytes)!==entry.sha)throw Error('Font checksum mismatch: '+entry.file);
  return bytes;
}
async function acquireLicense(entry){
  const path=join(directory,entry.file);
  let bytes=await readFile(path).catch(error=>{if(error.code!=='ENOENT')throw error;return null;});
  if(bytes&&blobSHA(bytes)===entry.sha)return bytes;
  bytes=await downloadVerified(entry);
  await writeFile(path,bytes);
  return bytes;
}
// Parse the actual Unicode cmap, not the declared CSS family or document.fonts.check().
function glyphs(bytes){
  const u16=i=>bytes.readUInt16BE(i),u32=i=>bytes.readUInt32BE(i);
  let cmap=-1;
  for(let i=0;i<u16(4);i++){
    const p=12+i*16;
    if(bytes.toString('ascii',p,p+4)==='cmap'){cmap=u32(p+8);break;}
  }
  if(cmap<0)throw Error('Font has no cmap');
  const set=new Set(),seen=new Set();
  for(let i=0;i<u16(cmap+2);i++){
    const p=cmap+4+i*8,platform=u16(p),encoding=u16(p+2),sub=cmap+u32(p+4);
    if(!(platform===0||(platform===3&&(encoding===1||encoding===10)))||seen.has(sub))continue;
    seen.add(sub);
    const format=u16(sub);
    if(format===12){
      for(let j=0;j<u32(sub+12);j++){
        const q=sub+16+j*12,start=u32(q),end=u32(q+4),first=u32(q+8);
        for(let c=start;c<=end&&c<=0x10ffff;c++)if(first+c-start!==0)set.add(c);
      }
    }else if(format===4){
      const n=u16(sub+6)/2,endBase=sub+14,startBase=endBase+n*2+2,deltaBase=startBase+n*2,rangeBase=deltaBase+n*2;
      for(let j=0;j<n;j++){
        const start=u16(startBase+j*2),end=u16(endBase+j*2),delta=u16(deltaBase+j*2),r=rangeBase+j*2,offset=u16(r);
        for(let c=start;c<=end&&c!==0xffff;c++){
          let id;
          if(!offset)id=(c+delta)&0xffff;
          else{const raw=u16(r+offset+2*(c-start));id=raw?(raw+delta)&0xffff:0;}
          if(id)set.add(c);
        }
      }
    }
  }
  if(!set.size)throw Error('No supported Unicode cmap format');
  return set;
}
function ranges(set){
  const out=[];
  for(const c of [...set].sort((a,b)=>a-b)){
    const last=out.at(-1);
    if(last&&last[1]+1===c)last[1]=c;else out.push([c,c]);
  }
  return out;
}
function matchesChecksum(face,bytes){
  return createHash('sha256').update(bytes).digest('hex')===checksums.get(face.file);
}
async function saveFont(face,bytes){
  if(checksums.has(face.file)&&!matchesChecksum(face,bytes)){
    throw Error('WOFF2 checksum mismatch: '+face.file);
  }
  const temp=join(directory,'..','.font-'+randomUUID());
  try{
    await writeFile(temp,bytes);
    await rename(temp,join(directory,face.file));
  }finally{
    await rm(temp,{force:true});
  }
}
async function restoreFont(face){
  const local=await readFile(join(directory,face.file)).catch(error=>{
    if(error.code!=='ENOENT')throw error;
    return null;
  });
  if(local&&matchesChecksum(face,local))return;
  let bytes;
  try{
    const response=await fetch(archive+face.file,{signal:AbortSignal.timeout(60000)});
    if(!response.ok)throw Error('HTTP '+response.status);
    bytes=Buffer.from(await response.arrayBuffer());
    if(!matchesChecksum(face,bytes))throw Error('WOFF2 checksum mismatch');
  }catch(error){
    console.warn('Rebuilding '+face.file+' from upstream: '+error.message);
    const { compress }=await import('wawoff2');
    bytes=await compress(await downloadVerified(face));
  }
  await saveFont(face,bytes);
}
async function hasPreparedCache(){
  try{
    const raw=await readFile(join(directory,'manifest.json'),'utf8');
    const existing=JSON.parse(raw);
    const expectedFaces=faces.map(({family,weight,file,sha})=>({family,weight,file,sha}));
    const expectedLicenses=licenses.map(({file})=>file);
    if(existing.revision!==revision)return false;
    if(JSON.stringify(existing.faces)!==JSON.stringify(expectedFaces))return false;
    if(JSON.stringify(existing.licenses)!==JSON.stringify(expectedLicenses))return false;
    if(!existing.coverage||!['SalesImageSans','SalesImageSerif','SalesImageMono'].every(f=>Array.isArray(existing.coverage[f])&&existing.coverage[f].length>0))return false;
    for(const face of faces)if(!checksums.has(face.file))await access(join(directory,face.file));
    for(const license of licenses)await acquireLicense(license);
    return true;
  }catch{return false;}
}
async function pruneStaleFiles(){
  const keep=new Set(['manifest.json',...faces.map(f=>f.file),...licenses.map(l=>l.file)]);
  const entries=await readdir(directory);
  await Promise.all(entries.filter(name=>!keep.has(name)).map(name=>rm(join(directory,name),{recursive:true,force:true})));
}
export async function prepareImageFonts(){
  await mkdir(directory,{recursive:true});
  if(await hasPreparedCache()){
    for(const face of faces)if(checksums.has(face.file))await restoreFont(face);
    await pruneStaleFiles();
    return directory;
  }
  const { compress } = await import('wawoff2');
  const coverage={};
  // Sequential acquisition & WOFF2 compression bounds build memory and verifies upstream bytes.
  for(const face of faces){
    const ttf=await downloadVerified(face);
    const set=glyphs(ttf),prior=coverage[face.family];
    coverage[face.family]=prior?new Set([...prior].filter(c=>set.has(c))):set;
    const woff2=await compress(ttf);
    await saveFont(face,woff2);
  }
  for(const license of licenses)await acquireLicense(license);
  const manifest={
    revision,
    faces:faces.map(({family,weight,file,sha})=>({family,weight,file,sha})),
    coverage:Object.fromEntries(Object.entries(coverage).map(([family,set])=>[family,ranges(set)])),
    licenses:licenses.map(({file})=>file)
  };
  await writeFile(join(directory,'manifest.json'),JSON.stringify(manifest)+'\n');
  await pruneStaleFiles();
  return directory;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  await prepareImageFonts();
  console.log('Open-licensed image fonts prepared');
}
