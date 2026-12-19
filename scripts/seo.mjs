import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';

const root=fileURLToPath(new URL('../',import.meta.url));
const env=loadEnv('production',root,'VITE_');
const value=env.VITE_SITE_URL || 'https://the-descent.example.invalid';
const origin=new URL(value).origin;
const noindex=env.VITE_NO_INDEX==='true';
const specimens=JSON.parse(await readFile(path.join(root,'specimens.json'),'utf8'));
const routes=['/','/briefing','/specimens',...specimens.map((item)=>`/specimens/${item.id}`),'/archive','/archive/categorized','/archive/uncategorized','/safety','/quiz','/credits'];
const xml=(text)=>text.replace(/[<>&'"]/g,(character)=>({'<':'&lt;','>':'&gt;','&':'&amp;',"'":'&apos;','"':'&quot;'}[character]));
await mkdir(path.join(root,'public'),{recursive:true});
await writeFile(path.join(root,'public','sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes.map((route)=>`  <url><loc>${xml(new URL(route,origin).href)}</loc></url>`).join('\n')}\n</urlset>\n`);
await writeFile(path.join(root,'public','robots.txt'),noindex?`User-agent: *\nDisallow: /\n`:`User-agent: *\nAllow: /\nDisallow: /archive/page/\nDisallow: /archive/*/page/\nSitemap: ${origin}/sitemap.xml\n`);
console.log(`SEO files generated for ${origin}${origin.endsWith('.invalid')?' (reserved placeholder; set VITE_SITE_URL before public deployment)':''}.`);
