'use strict';
// === 5a. Apple Live Photo resource pairing ===
// Apple Photos pairs a JPEG MakerApple asset identifier with a QuickTime
// content identifier and uses a timed int8 metadata sample to choose the still.
const livePhotoText=value=>new TextEncoder().encode(value);
function livePhotoConcat(parts){
  const bytes=new Uint8Array(parts.reduce((total,part)=>total+part.byteLength,0));
  let offset=0;
  for(const part of parts){bytes.set(part,offset);offset+=part.byteLength}
  return bytes;
}
function livePhotoU32(...values){
  const bytes=new Uint8Array(values.length*4),view=new DataView(bytes.buffer);
  values.forEach((value,i)=>view.setUint32(i*4,value));return bytes;
}
function livePhotoU16(...values){
  const bytes=new Uint8Array(values.length*2),view=new DataView(bytes.buffer);
  values.forEach((value,i)=>view.setUint16(i*2,value));return bytes;
}
function livePhotoBox(type,...parts){
  const size=8+parts.reduce((total,part)=>total+part.byteLength,0);
  return livePhotoConcat([livePhotoU32(size),typeof type==='number'?livePhotoU32(type):livePhotoText(type),...parts]);
}

// Minimal big-endian TIFF/Exif directory, following ImageIO's Apple iOS MakerNote
// layout. Key 17 contains the null-terminated, 36-character asset UUID.
function livePhotoExif(identifier,width,height){
  const tiff=new Uint8Array(214),view=new DataView(tiff.buffer);
  tiff.set(livePhotoText('MM'),0);view.setUint16(2,42);view.setUint32(4,8);
  const entry=(offset,tag,type,count,value)=>{
    view.setUint16(offset,tag);view.setUint16(offset+2,type);view.setUint32(offset+4,count);
    if(type===3&&count===1)view.setUint16(offset+8,value);else view.setUint32(offset+8,value);
  };
  view.setUint16(8,5);
  entry(10,0x0112,3,1,1); // Orientation
  entry(22,0x011a,5,1,74);entry(34,0x011b,5,1,82); // X/Y resolution
  entry(46,0x0128,3,1,2);entry(58,0x8769,4,1,90); // inches, Exif IFD pointer
  view.setUint32(74,72);view.setUint32(78,1);view.setUint32(82,72);view.setUint32(86,1);
  view.setUint16(90,4);
  entry(92,0x927c,7,69,144);entry(104,0xa001,3,1,1); // MakerNote, sRGB
  entry(116,0xa002,4,1,width);entry(128,0xa003,4,1,height);
  // Apple MakerNote header and its one ASCII entry. The string offset is relative to the note.
  tiff.set(livePhotoText('Apple iOS'),144);tiff[155]=1;tiff.set(livePhotoText('MM'),156);
  view.setUint16(158,1);entry(160,17,2,37,32);tiff.set(livePhotoText(identifier),176);
  const payload=livePhotoConcat([livePhotoText('Exif'),new Uint8Array(2),tiff]);
  return livePhotoConcat([Uint8Array.of(0xff,0xe1),livePhotoU16(payload.length+2),payload]);
}

function livePhotoJPEG(buffer,identifier,width,height){
  const bytes=new Uint8Array(buffer),view=new DataView(buffer);
  if(bytes[0]!==0xff||bytes[1]!==0xd8)throw Error('浏览器未生成有效的 JPEG 封面');
  // Preserve JPEG/JFIF and color-profile segments. Replace any existing Exif
  // instead of creating ambiguous duplicate APP1 Exif directories.
  const exif=livePhotoExif(identifier,width,height),parts=[bytes.subarray(0,2)];
  let offset=2,inserted=false;
  while(offset+2<=bytes.length){
    if(bytes[offset]!==0xff)throw Error('JPEG 标记无效');
    const marker=bytes[offset+1];
    if(marker===0xda){
      if(!inserted)parts.push(exif);
      parts.push(bytes.subarray(offset));
      return new Blob(parts,{type:'image/jpeg'});
    }
    if(offset+4>bytes.length)throw Error('JPEG 标记不完整');
    const length=view.getUint16(offset+2),end=offset+2+length;
    if(length<2||end>bytes.length)throw Error('JPEG 数据不完整');
    if(marker!==0xe0&&!inserted){parts.push(exif);inserted=true}
    const hasExif=marker===0xe1&&length>=8&&String.fromCharCode(...bytes.subarray(offset+4,offset+10))==='Exif\0\0';
    if(!hasExif)parts.push(bytes.subarray(offset,end));
    offset=end;
  }
  throw Error('JPEG 缺少图像数据');
}

function livePhotoBoxes(bytes,start=0,end=bytes.length){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),boxes=[];
  for(let offset=start;offset<end;){
    if(offset+8>end)throw Error('MOV 容器数据不完整');
    const size32=view.getUint32(offset),type=String.fromCharCode(...bytes.subarray(offset+4,offset+8));
    const header=size32===1?16:8;
    if(offset+header>end)throw Error('MOV 容器头不完整');
    const size=size32===1?Number(view.getBigUint64(offset+8)):size32||end-offset;
    if(!Number.isSafeInteger(size)||size<header||offset+size>end)throw Error('MOV 容器尺寸无效');
    boxes.push({type,start:offset,data:offset+header,end:offset+size,unbounded:size32===0});
    offset+=size;
  }
  return boxes;
}

function livePhotoContentMetadata(identifier){
  const box=livePhotoBox,u32=livePhotoU32,text=livePhotoText;
  // QuickTime's movie-level mdta metadata has no FullBox prefix on the meta atom.
  const handler=box('hdlr',u32(0,0),text('mdta'),u32(0,0,0),livePhotoU16(0));
  const keys=box('keys',u32(0,1),box('mdta',text('com.apple.quicktime.content.identifier')));
  const items=box('ilst',box(1,box('data',u32(1,0),text(identifier))));
  return box('meta',handler,keys,items);
}

function livePhotoMetadataTrack(id,movieDuration,keyTime,fps,offset){
  const box=livePhotoBox,u32=livePhotoU32,u16=livePhotoU16,text=livePhotoText;
  const matrix=u32(0x10000,0,0,0,0x10000,0,0,0,0x40000000);
  const handler=(type,subtype,name,flags=0)=>box('hdlr',u32(0),text(type+subtype+'appl'),u32(flags,0),Uint8Array.of(name.length),text(name));
  const tkhd=box('tkhd',u32(0x0f,0,0,id,0,movieDuration,0,0),u16(0,0,0,0),matrix,u32(0,0));
  // Empty edit until the last video frame, then one metadata sample in media time.
  const elst=box('elst',u32(0,2,keyTime,0xffffffff,0x10000,movieDuration-keyTime,0,0x10000));
  const mdhd=box('mdhd',u32(0,0,0,fps,1),u16(0x55c4,0));
  const mediaHandler=handler('mhlr','meta','Core Media Metadata',1);
  const dataHandler=handler('dhlr','alis','Core Media Data Handler');
  const gmhd=box('gmhd',box('gmin',u32(0),u16(0x40,0x8000,0x8000,0x8000,0,0)));
  const dinf=box('dinf',box('dref',u32(0,1),box('alis',u32(1))));
  // Boxed metadata sample entry: key index 1, mdta namespace, data type 0x41 (signed 8-bit).
  const key=box(1,box('keyd',text('mdta'+'com.apple.quicktime.still-image-time')),box('dtyp',u32(0,0x41)));
  const stsd=box('stsd',u32(0,1),box('mebx',new Uint8Array(6),u16(1),box('keys',key)));
  const stbl=box('stbl',stsd,box('stts',u32(0,1,1,1)),box('stsc',u32(0,1,1,1,1)),
    box('stsz',u32(0,9,1)),box('stco',u32(0,1,offset)));
  return box('trak',tkhd,box('edts',elst),box('mdia',mdhd,mediaHandler,box('minf',gmhd,dataHandler,dinf,stbl)));
}

function livePhotoMOV(buffer,identifier,fps,seconds){
  const bytes=new Uint8Array(buffer),view=new DataView(buffer),top=livePhotoBoxes(bytes);
  const moov=top.find(box=>box.type==='moov');
  if(!moov||!top.some(box=>box.type==='mdat')||top.some(box=>box!==moov&&box.unbounded))throw Error('MOV 缺少可追加元数据的容器结构');
  const children=livePhotoBoxes(bytes,moov.data,moov.end),mvhd=children.find(box=>box.type==='mvhd');
  if(!mvhd)throw Error('MOV 缺少影片头');
  const version=bytes[mvhd.data];
  if(version!==0&&version!==1)throw Error('MOV 时间信息版本不支持');
  const timescale=view.getUint32(mvhd.data+(version===1?20:12));
  const duration=version===1?Number(view.getBigUint64(mvhd.data+24)):view.getUint32(mvhd.data+16);
  if(!timescale||!Number.isSafeInteger(duration)||Math.abs(duration/timescale-seconds)>.05||duration>0xffffffff)throw Error('MOV 动画时长异常');
  const keyTime=Math.round((seconds-1/fps)*timescale);
  if(keyTime>=duration||keyTime<=0)throw Error('MOV 无法标记末帧封面时间');
  const trackIds=children.filter(box=>box.type==='trak').map(track=>{
    const header=livePhotoBoxes(bytes,track.data,track.end).find(box=>box.type==='tkhd');
    if(!header)throw Error('MOV 轨道缺少轨道头');
    return view.getUint32(header.data+(bytes[header.data]===1?20:12));
  });
  if(!trackIds.length)throw Error('MOV 缺少视频轨道');
  const id=Math.max(...trackIds)+1;
  const movieHeader=bytes.slice(mvhd.start,mvhd.end);
  new DataView(movieHeader.buffer).setUint32(movieHeader.length-4,id+1);

  // Keep every original media chunk at its existing absolute file offset.
  // If moov precedes other boxes, turn it into a same-sized free box; otherwise
  // remove the trailing moov and append the augmented one after the new sample.
  const prefix=[bytes.subarray(0,moov.start)];
  let start=moov.start;
  if(moov.end<bytes.length){
    if(moov.unbounded)throw Error('MOV 容器位置异常');
    const free=bytes.slice(moov.start,moov.end);free.set(livePhotoText('free'),4);
    prefix.push(free,bytes.subarray(moov.end));start=bytes.length;
  }
  if(start+8>0xffffffff)throw Error('MOV 文件超过元数据轨道偏移上限');
  const sample=livePhotoBox(1,Uint8Array.of(0));
  const metadata=livePhotoMetadataTrack(id,duration,keyTime,fps,start+8);
  const updatedChildren=children.filter(box=>box.type!=='meta').map(box=>box===mvhd?movieHeader:bytes.subarray(box.start,box.end));
  const updatedMoov=livePhotoBox('moov',...updatedChildren,metadata,livePhotoContentMetadata(identifier));
  return new Blob([...prefix,livePhotoBox('mdat',sample),updatedMoov],{type:'video/quicktime'});
}

async function mobileFinalFrameJPEG(scene,signal){
  signal.throwIfAborted();
  // encodeMobileVideo leaves the final animation frame on the native-size canvas.
  const cover=await waitMobileVideo(new Promise(resolve=>scene.canvas.toBlob(resolve,'image/jpeg',1)),signal);
  if(cover?.type!=='image/jpeg')throw Error('浏览器不支持封面 JPEG 编码');
  return cover;
}

async function encodeMobileLivePhoto(library,scene,signal,onProgress,basename){
  const movie=await encodeMobileVideo(library,scene,signal,onProgress,'mov');
  const cover=await mobileFinalFrameJPEG(scene,signal);
  const identifier=crypto.randomUUID().toUpperCase();
  const photo=livePhotoJPEG(await cover.arrayBuffer(),identifier,scene.canvas.width,scene.canvas.height);
  const pairedMovie=livePhotoMOV(await movie.arrayBuffer(),identifier,mobileVideoFPS,mobileVideoSeconds);
  signal.throwIfAborted();
  const {zipArchive}=await waitMobileVideo(import(new URL('studio/zip-archive.js',document.baseURI).href),signal);
  // A PVT is a package directory. ZIP preserves it as one downloadable item;
  // after extraction, Photos can recognize its paired resources as a bundle.
  const folder=basename+'.pvt/';
  const manifest=livePhotoText(`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PFVideoComplementMetadataVersionKey</key>
  <string>1</string>
</dict>
</plist>
`);
  return waitMobileVideo(zipArchive([
    {name:folder+'metadata.plist',bytes:manifest},
    {name:folder+basename+'.jpg',bytes:photo},
    {name:folder+basename+'.mov',bytes:pairedMovie}
  ]),signal);
}

// === 5a. Google Motion Photo (JPEG + XMP + MP4) ===
// https://developer.android.com/media/platform/motion-photo-format
async function encodeMobileMotionPhoto(library,scene,signal,onProgress){
  const movie=await encodeMobileVideo(library,scene,signal,onProgress);
  const cover=await mobileFinalFrameJPEG(scene,signal);
  const header=new DataView(await waitMobileVideo(cover.slice(0,6).arrayBuffer(),signal));
  if(header.byteLength<6||header.getUint16(0)!==0xffd8)throw Error('JPEG 封面无效');
  // Keep the JFIF APP0 marker first when present. APP1 lengths include the length field.
  const offset=header.getUint16(2)===0xffe0?4+header.getUint16(4):2;
  const timestampUs=Math.round((mobileVideoSeconds-1/mobileVideoFPS)*1e6);
  const xmp=livePhotoText(`http://ns.adobe.com/xap/1.0/\0<x:xmpmeta xmlns:x="adobe:ns:meta/">
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
    <rdf:Description rdf:about="" xmlns:Camera="http://ns.google.com/photos/1.0/camera/"
      xmlns:Container="http://ns.google.com/photos/1.0/container/"
      xmlns:Item="http://ns.google.com/photos/1.0/container/item/"
      Camera:MotionPhoto="1" Camera:MotionPhotoVersion="1"
      Camera:MotionPhotoPresentationTimestampUs="${timestampUs}">
      <Container:Directory><rdf:Seq>
        <rdf:li rdf:parseType="Resource"><Container:Item Item:Mime="image/jpeg" Item:Semantic="Primary"/></rdf:li>
        <rdf:li rdf:parseType="Resource"><Container:Item Item:Mime="video/mp4" Item:Semantic="MotionPhoto" Item:Length="${movie.size}"/></rdf:li>
      </rdf:Seq></Container:Directory>
    </rdf:Description>
  </rdf:RDF>
</x:xmpmeta>`);
  return new Blob([
    cover.slice(0,offset),livePhotoU16(0xffe1,xmp.byteLength+2),xmp,cover.slice(offset),movie
  ],{type:'image/jpeg'});
}
