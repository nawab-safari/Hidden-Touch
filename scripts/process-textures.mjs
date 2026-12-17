#!/usr/bin/env node
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { access, copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { date, textureSets } from './imagery-config.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const publicRoot=path.join(root,'public');
const cache=path.join(root,'artifacts/texture-cache');
const manifestPath=path.join(root,'assets/manifest.json');
const manifestPublic=path.join(publicRoot,'assets/manifest.json');
const resolutions={ '1k':1024, '2k':2048 };
const maps=['albedo','normal','roughness','ao'];
const hash=(buffer)=>createHash('sha256').update(buffer).digest('hex');
const exists=async (file)=>{try{await access(file);return true;}catch{return false;}};
const json=(value)=>`${JSON.stringify(value,null,2)}\n`;
const platform=process.platform==='win32'?'windows':process.platform==='darwin'?'darwin':'linux';
const binary=(name)=>process.env.TOKTX&&name==='toktx'?process.env.TOKTX:path.join(root,'node_modules/ktx2tools/bin',platform,`${name}${process.platform==='win32'?'.exe':''}`);

function sourceName(set,map,resolution) {
  if(set.format==='polyhaven') return `${set.asset}_${set.maps[map]}_${resolution}.jpg`;
  return `${set.asset}_${resolution.toUpperCase()}-JPG_${set.maps[map]}.jpg`;
}

function sourceUrl(set,map,resolution) {
  const directory=set.format==='polyhaven'?resolution:`${resolution.toUpperCase()}-JPG`;
  return `https://api.github.com/repos/zuujis-cc0/${set.repo}/contents/${set.path}/${directory}/${sourceName(set,map,resolution)}`;
}

async function download(set,map,resolution) {
  const name=sourceName(set,map,resolution);const target=path.join(cache,set.slug,resolution,name);
  if(await exists(target))return {buffer:await readFile(target),url:sourceUrl(set,map,resolution)};
  const url=sourceUrl(set,map,resolution);await mkdir(path.dirname(target),{recursive:true});
  let buffer;
  try { const response=await fetch(url,{headers:{'User-Agent':'Hidden-Touch-assets','Accept':'application/vnd.github.raw+json'}});if(!response.ok)throw new Error(`HTTP ${response.status}`);buffer=Buffer.from(await response.arrayBuffer()); }
  catch { buffer=execFileSync('curl',['--fail','--location','--silent','--show-error','--retry','2','--max-time','90','-H','User-Agent: Hidden-Touch-assets','-H','Accept: application/vnd.github.raw+json',url],{maxBuffer:30*1024*1024}); }
  if(buffer.length<100)throw new Error(`Empty download: ${url}`);await writeFile(target,buffer);return {buffer,url};
}

function procedural(size,seed) {
  const buffers=Object.fromEntries(maps.map((map)=>[map,Buffer.alloc(size*size*3)]));
  const phase=(seed%97)/97*Math.PI*2;const tau=Math.PI*2;
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const u=x/size,v=y/size;const a=tau*(3*u+2*v)+phase,b=tau*(5*u-4*v)-phase*.7,c=tau*(9*u+7*v)+phase*.3;
    const h=.5+.11*Math.sin(a)+.065*Math.cos(b)+.025*Math.sin(c);
    const dx=.11*tau*3*Math.cos(a)-.065*tau*5*Math.sin(b)+.025*tau*9*Math.cos(c);
    const dy=.11*tau*2*Math.cos(a)+.065*tau*4*Math.sin(b)+.025*tau*7*Math.cos(c);
    const i=(y*size+x)*3;const shade=Math.round(5+h*9);
    buffers.albedo[i]=shade;buffers.albedo[i+1]=shade+3;buffers.albedo[i+2]=shade+6;
    const rough=Math.round(25+h*35);buffers.roughness[i]=buffers.roughness[i+1]=buffers.roughness[i+2]=rough;
    const ao=Math.round(247+h*7);buffers.ao[i]=buffers.ao[i+1]=buffers.ao[i+2]=ao;
    const nx=-dx*.13,ny=dy*.13,nz=1,length=Math.hypot(nx,ny,nz);
    buffers.normal[i]=Math.round((nx/length*.5+.5)*255);buffers.normal[i+1]=Math.round((ny/length*.5+.5)*255);buffers.normal[i+2]=Math.round((nz/length*.5+.5)*255);
  }
  return buffers;
}

function periodicBlend(data,size,channels,axis,fraction) {
  const source=Buffer.from(data),width=Math.max(3,Math.round(size*fraction)),plateau=Math.max(1,Math.round(size*.01));
  const weights=Array.from({length:width+1},(_,distance)=>{
    if(distance<=plateau)return .5;
    const t=Math.min(1,(distance-plateau)/(width-plateau));
    return .5*(1-t*t*(3-2*t));
  });
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const coordinate=axis==='x'?x:y,distance=Math.min(coordinate,size-1-coordinate);
    if(distance>width)continue;
    const weight=weights[distance],otherX=axis==='x'?size-1-x:x,otherY=axis==='y'?size-1-y:y;
    const current=(y*size+x)*channels,opposite=(otherY*size+otherX)*channels;
    for(let c=0;c<channels;c++)data[current+c]=source[current+c]*(1-weight)+source[opposite+c]*weight;
  }
}

async function png(buffer,size,map,set) {
  let pipeline=sharp(buffer,{raw:Buffer.isBuffer(buffer)&&set.format==='procedural'?{width:size,height:size,channels:3}:undefined});
  if(set.format!=='procedural')pipeline=pipeline.resize(size,size,{fit:'fill'});
  if(map==='roughness'||map==='ao')pipeline=pipeline.removeAlpha().toColourspace('srgb');
  if(set.seamBlend||set.wet&&map==='roughness') {
    const {data,info}=await pipeline.removeAlpha().raw().toBuffer({resolveWithObject:true});
    if(set.seamBlend){periodicBlend(data,size,info.channels,'x',set.seamBlend);periodicBlend(data,size,info.channels,'y',set.seamBlend);}
    if(set.wet&&map==='roughness')for(let i=0;i<data.length;i+=info.channels){const value=Math.round(Math.max(18,Math.min(255,data[i]*.72)));for(let c=0;c<info.channels;c++)data[i+c]=value;}
    if(set.seamBlend&&map==='normal')for(let i=0;i<data.length;i+=info.channels){const x=data[i]/255*2-1,y=data[i+1]/255*2-1,z=data[i+2]/255*2-1,length=Math.hypot(x,y,z)||1;data[i]=Math.round((x/length*.5+.5)*255);data[i+1]=Math.round((y/length*.5+.5)*255);data[i+2]=Math.round((z/length*.5+.5)*255);}
    pipeline=sharp(data,{raw:{width:info.width,height:info.height,channels:info.channels}});
  }
  return pipeline.removeAlpha().png({compressionLevel:0}).toBuffer();
}

async function seam(buffer) {
  const {data,info}=await sharp(buffer).resize(256,256,{fit:'fill'}).removeAlpha().raw().toBuffer({resolveWithObject:true});const channels=info.channels;let horizontal=0,vertical=0;
  for(let y=0;y<256;y++)for(let c=0;c<channels;c++)horizontal+=Math.abs(data[(y*256)*channels+c]-data[(y*256+255)*channels+c]);
  for(let x=0;x<256;x++)for(let c=0;c<channels;c++)vertical+=Math.abs(data[x*channels+c]-data[((255*256)+x)*channels+c]);
  return {horizontal:Math.round(horizontal/(256*channels)*100)/100,vertical:Math.round(vertical/(256*channels)*100)/100};
}

async function tiling(buffer,set,resolution) {
  const tile=await sharp(buffer).resize(256,256,{fit:'fill'}).removeAlpha().png().toBuffer();
  const composites=[];for(let y=0;y<3;y++)for(let x=0;x<3;x++)composites.push({input:tile,left:x*256,top:y*256});
  const output=await sharp({create:{width:768,height:768,channels:3,background:'#050507'}}).composite(composites).webp({quality:82,effort:5}).toBuffer();
  const file=`assets/tiling/${set.slug}-${resolution}.webp`;const target=path.join(root,file);await mkdir(path.dirname(target),{recursive:true});await writeFile(target,output);return file;
}

function encode(input,output,map) {
  const args=['--t2','--encode','etc1s','--qlevel',map==='normal'?'190':'175','--clevel','3','--genmipmap','--filter','lanczos4','--threads','2','--assign_oetf',map==='albedo'?'srgb':'linear','--assign_primaries',map==='albedo'?'srgb':'none','--target_type','RGB',output,input];
  execFileSync(binary('toktx'),args,{stdio:'pipe',maxBuffer:10*1024*1024});
}

async function processSet(set) {
  const entry={slug:set.slug,name:set.name,source:set.source,asset:set.asset,author:set.author,sourceUrl:set.sourceUrl,mirror:set.repo?`https://github.com/zuujis-cc0/${set.repo}/tree/main/${set.path}`:null,license:set.license,date,seed:set.seed||null,format:'KTX2 / Basis Universal ETC1S',tool:'Khronos toktx 4.4.0 (ktx2tools 1.1.0)',colorSpace:{albedo:'sRGB',normal:'linear / OpenGL',roughness:'linear',ao:'linear'},files:{},bytes:{},sourceSha256:{},sourceUrls:{},tiling:{},seams:{},adaptations:[]};
  if(set.wet)entry.adaptations.push('Roughness multiplied by 0.72 (minimum 18/255) for a wet concrete appearance; albedo and normal are unmodified.');
  if(set.seamBlend)entry.adaptations.push(`Opposite-edge periodic blending in a ${Math.round(set.seamBlend*100)}% feather per side on all maps; OpenGL normal vectors are renormalized after blending.`);
  if(set.format==='procedural')entry.adaptations.push('Original periodic procedural black glass; normal derived analytically from a seamless height field (OpenGL green up).');
  for(const [resolution,size] of Object.entries(resolutions)) {
    entry.files[resolution]={};entry.bytes[resolution]={};entry.sourceSha256[resolution]={};entry.sourceUrls[resolution]={};entry.seams[resolution]={};
    const generated=set.format==='procedural'?procedural(size,set.seed):null;
    for(const map of maps) {
      let input,sourceHash=null,sourceUrlValue=null;
      if(generated)input=generated[map];else {const downloaded=await download(set,map,resolution);input=downloaded.buffer;sourceHash=hash(input);sourceUrlValue=downloaded.url;}
      const converted=await png(input,size,map,set);const temp=path.join(cache,'png',set.slug,resolution,`${map}.png`);await mkdir(path.dirname(temp),{recursive:true});await writeFile(temp,converted);
      const url=`/assets/tex/${set.slug}/${resolution==='2k'?'2k/':''}${map}.ktx2`;const target=path.join(publicRoot,url.slice(1));await mkdir(path.dirname(target),{recursive:true});encode(temp,target,map);
      entry.files[resolution][map]=url;entry.bytes[resolution][map]=(await stat(target)).size;entry.sourceSha256[resolution][map]=sourceHash;entry.sourceUrls[resolution][map]=sourceUrlValue;entry.seams[resolution][map]=await seam(converted);
      if(map==='albedo')entry.tiling[resolution]=await tiling(converted,set,resolution);
    }
    console.log(`${set.slug} ${resolution}: ${Object.values(entry.bytes[resolution]).reduce((a,b)=>a+b,0)} bytes; seams ${JSON.stringify(entry.seams[resolution].albedo)}`);
  }
  return entry;
}

async function copyBasis() {
  const source=path.join(root,'node_modules/three/examples/jsm/libs/basis');const target=path.join(publicRoot,'assets/tex/basis');await mkdir(target,{recursive:true});
  for(const file of ['basis_transcoder.js','basis_transcoder.wasm','README.md'])await copyFile(path.join(source,file),path.join(target,file));
}

async function updateManifest(textures) {
  if(!await exists(manifestPath))throw new Error('Run npm run assets:images first');const manifest=JSON.parse(await readFile(manifestPath,'utf8'));manifest.textures=textures;
  const textureBytes=textures.filter((entry)=>['concrete-wet','rusted-metal'].includes(entry.slug)).reduce((sum,entry)=>sum+Object.values(entry.bytes['1k']||{}).reduce((a,b)=>a+b,0),0);
  const basisBytes=(await stat(path.join(publicRoot,'assets/tex/basis/basis_transcoder.js'))).size+(await stat(path.join(publicRoot,'assets/tex/basis/basis_transcoder.wasm'))).size;
  const hero=manifest.assets.find((entry)=>entry.id==='hero-tunnel');const specimens=manifest.assets.filter((entry)=>entry.kind==='specimen').slice(0,3);const heroBytes=hero?.bytes.full||0;const firstThreeSpecimenBytes=specimens.reduce((sum,entry)=>sum+(entry.bytes.mobile||0),0);
  manifest.budget={limitBytes:4_000_000,firstScreenBytes:heroBytes+firstThreeSpecimenBytes+textureBytes+basisBytes,firstScreenEstimate:'Hero WebP + first three mobile specimen textures + 1K concrete/rusted-metal KTX2 maps + Basis transcoder (worst-case; AVIF is usually smaller).',basisBytes,textureBytes,heroBytes,firstThreeSpecimenBytes};
  await writeFile(manifestPath,json(manifest));await writeFile(manifestPublic,json(manifest));
  console.log(`First-screen estimate: ${Math.round(manifest.budget.firstScreenBytes/1024)} KB / 3906 KB limit.`);
  if(manifest.budget.firstScreenBytes>=4_000_000)throw new Error('First-screen imagery budget exceeded 4 MB');
}

async function main() {
  const args=new Set(process.argv.slice(2));const only=process.argv.find((arg)=>arg.startsWith('--only='))?.split('=')[1];
  if(args.has('--check')){if(!await exists(manifestPath))throw new Error('Missing manifest');const manifest=JSON.parse(await readFile(manifestPath,'utf8'));for(const entry of manifest.textures||[])for(const resolution of Object.keys(entry.files))for(const file of Object.values(entry.files[resolution])){const target=path.join(publicRoot,file.slice(1));if(!await exists(target))throw new Error(`Missing ${file}`);const data=await readFile(target);if(data.subarray(0,12).toString('hex')!=='ab4b5458203230bb0d0a1a0a')throw new Error(`Not KTX2: ${file}`);if(await exists(binary('ktx2check')))execFileSync(binary('ktx2check'),[target],{stdio:'pipe'});}console.log('KTX2 headers verified.');return;}
  const selected=only?textureSets.filter((set)=>set.slug===only):textureSets;if(!selected.length)throw new Error(`Unknown texture: ${only}`);
  await copyBasis();const entries=[];for(const set of selected)entries.push(await processSet(set));
  const old=await exists(manifestPath)?JSON.parse(await readFile(manifestPath,'utf8')):{};const textures=only?[...(old.textures||[]).filter((entry)=>!entries.some((item)=>item.slug===entry.slug)),...entries].sort((a,b)=>textureSets.findIndex((set)=>set.slug===a.slug)-textureSets.findIndex((set)=>set.slug===b.slug)):entries;
  await updateManifest(textures);
}

main().catch((error)=>{console.error(error.message);process.exitCode=1;});
