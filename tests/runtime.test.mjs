import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {scan} from '../js/ranking-scan.js';
import {crc32,zipArchive} from '../studio/zip-archive.js';
import worker from '../worker/cloudflare-worker.mjs';
import '../js/brand-utils.js';
import '../js/iso-sales-week.js';
import Series from '../js/sales-series.js';
import Master from '../js/model-master.js';
import csv from '../js/csv-utils.js';

test('原生像素扫描能合并跨越条带边界的柱条并释放画布',()=>{
  let top=0;
  const canvas={getContext:()=>({
    drawImage:(_,x,y)=>{top=y},clearRect(){},
    getImageData(x,y,w,h){
      assert.ok(h<=256);
      const data=new Uint8ClampedArray(w*h*4);
      for(const start of [320,577]){
        for(let row=0;row<h;row++)if(row+top>=start&&row+top<start+16)
          for(let col=100;col<301;col++)data[(row*w+col)*4+2]=255;
      }
      return {data};
    }
  })};
  const result=scan({},canvas,500,1000);
  assert.deepEqual(result.bars.map(b=>b.pixels),[201,201]);
  assert.equal(canvas.width,0);
});
test('ZIP 的 Blob 分块校验与完整字节校验一致',async()=>{
  const bytes=new Uint8Array(700000).fill(103);
  const zip=await zipArchive([{name:'图.png',bytes:new Blob([bytes])}]);
  const header=new DataView(await zip.slice(0,30).arrayBuffer());
  assert.equal(header.getUint32(14,true),crc32(bytes));
  assert.equal(header.getUint32(18,true),bytes.length);
  assert.equal(crc32(new TextEncoder().encode('123456789')),0xcbf43926);
});
test('JSON 行与 CSV 生成相同的榜单，日历查询不生成导出行',()=>{
  const raw=readFileSync('sales-estimates.csv','utf8');
  const rows=Series.parseCSV(raw),matrix=csv.parseCSV(raw);
  assert.deepEqual(Series.parseCSV(matrix),rows);
  const master=Master.parse(readFileSync('model-master.csv','utf8'));
  const calendar=Series.buildSalesPanel(rows,{calendarOnly:true},master);
  const panel=Series.buildSalesPanel(rows,{},master);
  assert.equal(calendar.rows.length,0);
  assert.ok(panel.rows.length);
  assert.equal(calendar.scopes[0].fullWeeks,panel.scopes[0].fullWeeks);
  assert.deepEqual(Series.buildSalesPanel(rows,{},master).rows,panel.rows);
});
test('公开数据未变时返回 304，更新后立即返回新版本',async()=>{
  let results=[{value:1}];
  const env={DB:{prepare:()=>({all:async()=>({results})})}};
  const get=(tag='')=>worker.fetch(new Request('https://example.org/api/tracking',{headers:{'If-None-Match':tag}}),env);
  const initial=await get(),tag=initial.headers.get('etag');
  assert.ok(tag);
  assert.equal((await get(tag)).status,304);
  results=[{value:2}];
  assert.deepEqual(await (await get(tag)).json(),{data:results});
});
