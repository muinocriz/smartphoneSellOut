import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {transform} from 'esbuild';

// Classic scripts share lexical globals. Preserve their names and source order.
// Keep path-sensitive scripts (document.currentScript) in their original locations.
export async function packageEstimator(html,root,destination){
  const initial=[],research=[],poster=[];
  const page=html.replace(/<script src="([\w./-]+\.js)"><\/script>/g,(tag,file)=>{
    if(file.startsWith('../')||['js/csv-utils.js','js/sales-long-data.js'].includes(file))return tag;
    const lazy=/^(research\/|js\/research-charts|charts\/(research-|poster-png)|js\/(product-research|sales-fusion|market-share-data))/.test(file);
    const painting=['charts/poster-frame.js','charts/ranking-poster.js','js/sales-poster.js'].includes(file);
    (lazy?research:painting?poster:initial).push(file);
    return '';
  });
  async function bundle(files){
    const parts=await Promise.all(files.map(async file=>{
      const source=await readFile(join(root,file),'utf8');
      return (await transform(source,{minifyWhitespace:true,minifySyntax:true,target:'es2022',sourcefile:file})).code;
    }));
    const code=parts.join('\n;\n');
    const hash=createHash('sha256').update(code).digest('hex').slice(0,16);
    const name='bundle-'+hash+'.js';
    await writeFile(join(destination,name),code);
    return name;
  }
  const [entry,topics,painting]=await Promise.all([bundle(initial),bundle(research),bundle(poster)]);
  const loader=`<script>
    (() => {
      const loadOnce=src=>{
        let pending;
        return ()=>pending??=new Promise((resolve,reject)=>{
          const el=document.createElement('script');
          el.src=src;
          el.onload=resolve;
          el.onerror=()=>{pending=null;el.remove();reject(Error('页面资源加载失败，请重试'))};
          document.head.append(el);
        });
      };
      window.loadPosterScripts=loadOnce('${painting}');
      const loadTopics=loadOnce('${topics}');
      window.loadResearchScripts=()=>window.loadPosterScripts().then(loadTopics);
    })();
  </script><script src="${entry}"></script>`;
  return page.replace('</body>',loader+'</body>');
}
