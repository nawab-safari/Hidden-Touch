import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const label=process.argv.find((arg)=>arg.startsWith('--label='))?.split('=')[1]||'optimized';
const file=process.env.BUDGET_REPORT||`artifacts/audits/${label}-lighthouse-summary.json`;
const report=JSON.parse(await readFile(file,'utf8'));
const dir='dist/assets';
let js=0;
for(const name of await readdir(dir)){if(!name.endsWith('.js'))continue;js+=gzipSync(await readFile(path.join(dir,name)),{level:9}).length;}
const checks={lcp:report.lcp<2500,tbt:report.tbt<200,cls:report.cls<.1,firstScreen:report.transferBytes<4000000,javascript:js<350000,accessibility:report.scores.accessibility>=95,seo:report.scores.seo>=95,bestPractices:report.scores['best-practices']>=95};
console.log(JSON.stringify({label,checks,metrics:{lcpMs:report.lcp,tbtMs:report.tbt,cls:report.cls,firstScreenBytes:report.transferBytes,jsGzipBytes:js,accessibility:report.scores.accessibility,seo:report.scores.seo,bestPractices:report.scores['best-practices']}},null,2));
if(Object.values(checks).some((value)=>!value))process.exitCode=1;
