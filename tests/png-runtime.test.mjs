import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

function runtime(){
  const window={},document={hidden:false,addEventListener(){}},navigator={};
  vm.runInNewContext(readFileSync(new URL('../js/png-runtime.js',import.meta.url),'utf8'),
    {window,document,navigator,performance,console,setTimeout,clearTimeout});
  return {api:window.PngRuntime,document,navigator};
}
test('预生成中点击复制复用同一任务，写入请求保留在点击调用栈',async()=>{
  const {api}=runtime(),cache=api.cache(2),t=api.trace('copy');
  const deferred=Promise.withResolvers();
  const prepared=cache.get({mobile:false},()=>deferred.promise,api.trace('warm'));
  const joined=cache.get({mobile:false},()=>assert.fail(),t);
  let started=false;
  const copied=api.copy(joined,async data=>{started=true;assert.equal(await data,'png')},t);
  assert.ok(started);
  deferred.resolve('png');
  await Promise.all([prepared,copied]);
  assert.equal(t.finish().cache,'joined');
  const hit=api.trace('download');
  assert.equal(await cache.get({mobile:false},()=>assert.fail(),hit),'png');
  assert.equal(hit.finish().cache,'hit');
});
test('仅保留最近两种输出，过期任务晚完成不会替换新图',async()=>{
  const {api}=runtime(),cache=api.cache(2),old=Promise.withResolvers();
  const get=(input,fn)=>cache.get(input,fn,api.trace('test'));
  const past=get({width:2160,copy:'old'},()=>old.promise);
  await get({width:1080,copy:'new'},()=>1);
  await get({width:2160,copy:'new'},()=>2);
  old.resolve(0);await past;
  assert.equal(await get({width:2160,copy:'new'},()=>assert.fail()),2);
  assert.equal(await get({width:1080,copy:'new'},()=>assert.fail()),1);
  assert.equal(await get({width:2160,copy:'old'},()=>3),3);
});
test('渲染失败可重试，失败的旧任务不清除同键的新任务',async()=>{
  const {api}=runtime(),cache=api.cache(1),old=Promise.withResolvers();
  const get=(k,f)=>cache.get(k,f,api.trace('test'));
  const first=get('a',()=>old.promise);
  await get('b',()=>1);await get('a',()=>2);
  old.reject(Error('old'));await assert.rejects(first);
  assert.equal(await get('a',()=>assert.fail()),2);
  await assert.rejects(get('bad',()=>{throw Error('failed')}));
  assert.equal(await get('bad',()=>3),3);
});
test('后台任务防抖，省流量和隐藏页面跳过预生成',async()=>{
  const {api,document,navigator}=runtime();
  let count=0;
  const task=api.idle(()=>count++,0);
  const wait=()=>new Promise(resolve=>setTimeout(resolve,12));
  task.schedule();task.schedule();await wait();assert.equal(count,1);
  document.hidden=true;task.schedule();await wait();
  document.hidden=false;navigator.connection={saveData:true};task.schedule();await wait();
  assert.equal(count,1);
});
test('计时历史最多50条，不保留图片或缓存键',async()=>{
  const {api}=runtime();
  for(let i=0;i<60;i++){
    const t=api.trace('test');
    await t.measure('encode',async()=>new Blob(['private content']));
    t.finish();
  }
  assert.equal(api.history().length,50);
  assert.ok(api.history().every(row=>row.total>=row.encode));
  assert.ok(!JSON.stringify(api.history()).includes('private content'));
});
