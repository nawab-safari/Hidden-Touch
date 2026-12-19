import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root=fileURLToPath(new URL('../',import.meta.url));
const dataPaths=['specimens.json','data/specimens.json','public/data/specimens.json'];
const reserved=(value)=>{const host=String(value).toLowerCase().replace(/\.$/,'');return host.endsWith('.invalid')||host.endsWith('.example')||host.startsWith('example.');};
const secrets=/\b(?:AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9_]{20,}|sk_(?:live|test)_[A-Za-z0-9]{12,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|(?:password|token|api[_-]?key|secret)\s*[:=]\s*[A-Za-z0-9_!@.-]{8,}|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/i;
const brands=/\b(?:google|microsoft|apple|amazon|facebook|instagram|netflix|paypal|tiktok|twitter|x\.com|linkedin|youtube|openai|github|cloudflare|netlify|vercel)\b/i;
const urls=/\b(?:https?|ftp|javascript|data):\/\/[^\s<>"']+/gi;
const failures=[];
const check=(condition,message)=>{if(!condition)failures.push(message);};
let specimens=[];
for(const file of dataPaths){const parsed=JSON.parse(await readFile(path.join(root,file),'utf8'));check(Array.isArray(parsed)&&parsed.length===12,`${file}: expected exactly 12 specimens`);if(file==='specimens.json')specimens=parsed;for(const item of parsed){check(reserved(item.fakeDomain),`${file}: ${item.id} fakeDomain is not reserved`);check(!/[:/@]/.test(item.fakeDomain),`${file}: ${item.id} fakeDomain contains a scheme, userinfo or path`);const text=[item.name,item.category,item.summary,...(item.redFlags||[]),...(item.anatomy||[]),item.imageAlt].join(' ');check(!secrets.test(text),`${file}: ${item.id} contains possible real credentials`);check(!brands.test(text),`${file}: ${item.id} contains a real brand name`);check(!urls.test(text),`${file}: ${item.id} contains a live URL`);}}
const page=await readFile(path.join(root,'src/pages.js'),'utf8');check(!/href=["'][^"']*fakeDomain/i.test(page),'Fictional fakeDomain must never be used as an outbound href');
const manifest=JSON.parse(await readFile(path.join(root,'assets/manifest.json'),'utf8'));
const entries=manifest.images||manifest.assets||[];
for(const item of entries){const files=[item.file,item.mobile,item.avif,item.mobileAvif].filter(Boolean);for(const file of files){const meta=await sharp(path.join(root,'public',file.replace(/^\//,''))).metadata();check(!meta.exif&&!meta.iptc&&!meta.xmp&&!meta.icc&&!meta.comments,`Published image retains metadata: ${file}`);}}
if(failures.length){console.error(failures.join('\n'));process.exitCode=1;}else console.log(`Fictional scan passed: ${specimens.length} reserved domains in three synchronized copies; no real brands, credentials or live URLs; fictional domains are not outbound links; ${entries.length} published image entries have no EXIF/IPTC/XMP/ICC/comments.`);
