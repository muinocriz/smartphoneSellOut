import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { resolve, join, dirname } from 'node:path';
import CsvUtils from '../js/csv-utils.js';
const require=createRequire(import.meta.url);
require('../js/brand-utils.js');require('../js/iso-sales-week.js');
const Series=require('../js/sales-series.js');
const Master=require('../js/model-master.js');
const sha=value=>createHash('sha256').update(value).digest('hex');
export async function generateSalesPanel(source,destination,masterSource=join(dirname(source),'model-master.csv')){
 const raw=await readFile(source),rows=Series.parseCSV(raw.toString('utf8'));
 const masterRaw=await readFile(masterSource),master=Master.parse(masterRaw.toString('utf8'));
 const panel=Series.buildSalesPanel(rows,Series.DEFAULT_OPTIONS,master);
 const output=CsvUtils.stringifyCSV(Series.versionedRows(panel),{bom:true,trailingNewline:true});
 const manifest={schema_version:2,algorithm_version:Series.VERSION,model_master:'model-master.csv',model_master_sha256:sha(masterRaw),model_master_algorithm_version:Master.VERSION,model_master_algorithm_sha256:sha(await readFile(new URL('../js/model-master.js',import.meta.url))),model_master_revision:master.revision,source:'sales-estimates.csv',source_sha256:sha(raw),algorithm_sha256:sha(await readFile(new URL('../js/sales-series.js',import.meta.url))),brand_rules_sha256:sha(await readFile(new URL('../js/brand-utils.js',import.meta.url))),output_sha256:sha(output),parameters:Series.DEFAULT_OPTIONS,source_rows:rows.length,derived_rows:panel.rows.length,scopes:panel.scopes.map(s=>({source:s.source,series:s.series,first_week:s.weeks[0]?.period,last_week:s.weeks.at(-1)?.period,models:s.models.length}))};
 await mkdir(destination,{recursive:true});
 await writeFile(join(destination,'weekly-sales-panel.csv'),output,'utf8');
 await writeFile(join(destination,'weekly-sales-panel.meta.json'),JSON.stringify(manifest,null,2)+'\n','utf8');
 console.log('Generated weekly sales panel: '+panel.rows.length+' rows, '+Series.VERSION);
 return manifest;
}
const root=fileURLToPath(new URL('../',import.meta.url));
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await generateSalesPanel(join(root,'sales-estimates.csv'),process.argv[2]?resolve(process.argv[2]):join(root,'generated'));
