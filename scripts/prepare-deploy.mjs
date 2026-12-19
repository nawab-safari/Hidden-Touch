import { readFile, writeFile } from 'node:fs/promises';

const origin=process.env.VITE_SITE_URL||'';
let url;try{url=new URL(origin);}catch{throw new Error('Set VITE_SITE_URL to the real HTTPS deployment origin; reserved placeholders are not deployable.');}const host=url.hostname.toLowerCase();if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash||host==='localhost'||host==='example.com'||host.endsWith('.invalid')||host.endsWith('.example'))throw new Error('Set VITE_SITE_URL to the real HTTPS deployment origin; reserved placeholders are not deployable.');
if(process.env.VITE_NO_INDEX==='true'){
  let headers=await readFile('dist/_headers','utf8');
  headers=headers.replace('/*\n','/*\n  X-Robots-Tag: noindex, nofollow\n');
  if(process.env.BASIC_AUTH_USER&&process.env.BASIC_AUTH_PASSWORD)headers=headers.replace('/*\n',`/*\n  Basic-Auth: ${process.env.BASIC_AUTH_USER}:${process.env.BASIC_AUTH_PASSWORD}\n`);
  await writeFile('dist/_headers',headers);
}
console.log(`Deployment artifacts prepared for ${origin}.`);
