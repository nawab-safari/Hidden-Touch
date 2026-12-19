#!/usr/bin/env node
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { access, copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { date, generator, hardRules, images, imageNames, negativeFor, palette, promptFor, standardNegative, style } from './imagery-config.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const publicRoot = path.join(root, 'public');
const manifestPath = path.join(root, 'assets/manifest.json');
const manifestPublic = path.join(publicRoot, 'assets/manifest.json');
const variants = [
  { id:'v1', name:'standard / selected', crush:.035, teal:.12, vignette:.15, grain:1.8, saturation:.90 },
  { id:'v2', name:'lighter / restrained', crush:.025, teal:.08, vignette:.12, grain:1.4, saturation:.91 },
  { id:'v3', name:'deep / high contrast', crush:.055, teal:.14, vignette:.18, grain:2.0, saturation:.88 },
  { id:'v4', name:'soft / low grain', crush:.020, teal:.10, vignette:.13, grain:1.1, saturation:.92 },
];
const clamp = (value, min=0, max=255) => Math.max(min, Math.min(max, value));
const hash = (buffer) => createHash('sha256').update(buffer).digest('hex');
const publicPath = (url) => path.join(publicRoot, url.replace(/^\//, ''));
const bytes = async (file) => (await stat(file)).size;
const exists = async (file) => { try { await access(file); return true; } catch { return false; } };
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

function random(seed) {
  let state = seed >>> 0;
  return () => { state += 0x6D2B79F5; let value = state; value = Math.imul(value ^ value >>> 15, value | 1); value ^= value + Math.imul(value ^ value >>> 7, value | 61); return ((value ^ value >>> 14) >>> 0) / 4294967296; };
}

async function rawImage(source, width, height) {
  const { data, info } = await sharp(source).resize(width, height, { fit:'cover', position:'centre' }).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject:true });
  return { data, width:info.width, height:info.height, channels:info.channels };
}

function region(raw, rect, action) {
  const [x0,y0,x1,y1] = rect;
  const left=Math.round(x0*raw.width), top=Math.round(y0*raw.height), right=Math.round(x1*raw.width), bottom=Math.round(y1*raw.height);
  for (let y=top; y<bottom; y++) for (let x=left; x<right; x++) action(x,y,(y*raw.width+x)*3);
}

function blurRegion(raw, rect, radius=6) {
  const [x0,y0,x1,y1]=rect;
  const left=Math.round(x0*raw.width), top=Math.round(y0*raw.height), right=Math.round(x1*raw.width), bottom=Math.round(y1*raw.height);
  const original=Buffer.from(raw.data);
  for (let y=top; y<bottom; y++) for (let x=left; x<right; x++) {
    let r=0,g=0,b=0,count=0;
    for (let dy=-radius;dy<=radius;dy+=2) for (let dx=-radius;dx<=radius;dx+=2) {
      const xx=Math.max(left,Math.min(right-1,x+dx)), yy=Math.max(top,Math.min(bottom-1,y+dy)); const i=(yy*raw.width+xx)*3;
      r+=original[i];g+=original[i+1];b+=original[i+2];count++;
    }
    const i=(y*raw.width+x)*3; raw.data[i]=r/count;raw.data[i+1]=g/count;raw.data[i+2]=b/count;
  }
}

function smooth(value) { const t=Math.max(0,Math.min(1,value));return t*t*(3-2*t); }

function corridorInpaint(raw, image) {
  const briefing=image.slug==='briefing-bg';const center=briefing ? .50 : .502,half=briefing ? .10 : .065,extra=briefing ? .045 : .025;
  const left=center-half,right=center+half,top=briefing ? .32 : .36,fullTop=briefing ? .40 : .47,fullBottom=briefing ? .68 : .69,bottom=briefing ? .84 : .81;
  const original=Buffer.from(raw.data);
  const sample=(x,y,c)=>{const xx=Math.max(0,Math.min(raw.width-1,Math.round(x*raw.width)));const yy=Math.max(0,Math.min(raw.height-1,Math.round(y*raw.height)));return original[(yy*raw.width+xx)*3+c];};
  region(raw,[left,top,right,bottom],(x,y,i)=>{
    const u=x/raw.width,v=y/raw.height,distance=Math.abs(u-center)/half;
    const featherX=smooth((1-distance)/.38),featherY=v<fullTop?smooth((v-top)/(fullTop-top)):v>fullBottom?smooth((bottom-v)/(bottom-fullBottom)):1;
    const amount=featherX*featherY;if(!amount)return;
    const leftSample=left-(1-distance)*extra,rightSample=right+(1-distance)*extra,weight=(u-left)/(right-left);
    const red=original[i]>original[i+1]*1.35&&original[i]>original[i+2]*1.15&&original[i]>45;
    const redWeight=red ? .13 : 1;
    for(let c=0;c<3;c++){const value=sample(leftSample,v,c)*(1-weight)+sample(rightSample,v,c)*weight;raw.data[i+c]=original[i+c]*(1-amount*redWeight)+value*amount*redWeight;}
  });
}

function cleanup(raw, image) {
  if (image.slug === 'briefing-bg' || image.slug === 'footer-bg') corridorInpaint(raw,image);
  if (image.slug === 'archive-bg') {
    blurRegion(raw,[.665,.405,.735,.54],7);
    blurRegion(raw,[.735,.35,.795,.49],7);
    blurRegion(raw,[.80,.30,.875,.46],8);
  }
  if (image.id === '011') blurRegion(raw,[.31,.77,.70,.90],6);
}

function grade(raw, image, variant) {
  const rng=random(image.seed + variants.indexOf(variant)*7919);
  const {data,width,height}=raw;
  const centerX=(width-1)/2, centerY=(height-1)/2;
  for (let y=0;y<height;y++) for (let x=0;x<width;x++) {
    const i=(y*width+x)*3;
    let r=data[i],g=data[i+1],b=data[i+2];
    const luminance=r*.2126+g*.7152+b*.0722;
    r=luminance+(r-luminance)*variant.saturation;g=luminance+(g-luminance)*variant.saturation;b=luminance+(b-luminance)*variant.saturation;
    const black=variant.crush*255, range=255-black;
    r=(r-black)*255/range;g=(g-black)*255/range;b=(b-black)*255/range;
    const shadow=Math.pow(1-clamp(luminance)/255,2)*variant.teal;
    r-=shadow*10;g+=shadow*9;b+=shadow*13;
    const dx=(x-centerX)/centerX,dy=(y-centerY)/centerY;const distance=Math.min(1,Math.sqrt(dx*dx+dy*dy)/Math.SQRT2);
    const vignette=1-variant.vignette*Math.pow(distance,1.7);
    const noise=(rng()-.5)*variant.grain*2;
    data[i]=clamp((r+noise)*vignette);data[i+1]=clamp((g+noise)*vignette);data[i+2]=clamp((b+noise)*vignette);
  }
}

async function png(raw) { return sharp(raw.data,{raw:{width:raw.width,height:raw.height,channels:3}}).png({compressionLevel:6}).toBuffer(); }

async function webp(buffer, width, height, quality=80) {
  let pipeline=sharp(buffer); if (width&&height) pipeline=pipeline.resize(width,height,{fit:'cover',position:'centre'});
  return pipeline.webp({quality,effort:6,smartSubsample:true}).toBuffer();
}

async function avif(buffer, width, height, quality=52) {
  let pipeline=sharp(buffer); if (width&&height) pipeline=pipeline.resize(width,height,{fit:'cover',position:'centre'});
  return pipeline.avif({quality,effort:5,chromaSubsampling:'4:2:0'}).toBuffer();
}

async function limited(buffer, width, height, format, limit=250000) {
  let quality=format==='webp'?80:52, output;
  do { output=await (format==='webp'?webp(buffer,width,height,quality):avif(buffer,width,height,quality)); if(output.length<=limit) return {buffer:output,quality}; quality-=format==='webp'?4:3; } while(quality>=(format==='webp'?48:34));
  throw new Error(`${format.toUpperCase()} is ${output.length} bytes, above ${limit}`);
}

async function write(url, buffer) { const target=publicPath(url); await mkdir(path.dirname(target),{recursive:true}); await writeFile(target,buffer); return target; }

async function processImage(image, options) {
  const names=imageNames(image);const source=path.join(root,names.source);
  if (!await exists(source)) throw new Error(`Missing master: ${names.source}`);
  const master=await readFile(source);
  const original=await rawImage(source,image.width,image.height);
  cleanup(original,image);
  let selected;
  const generated=[];
  for (const variant of variants) {
    if (options.noVariants&&variant.id!=='v1') continue;
    const raw={...original,data:Buffer.from(original.data)};grade(raw,image,variant);const graded=await png(raw);
    if (variant.id==='v1') selected=graded;
    if (!options.noVariants) {
      const file=`assets/variations/${names.stem}_${variant.id}.webp`;
      const target=path.join(root,file);await mkdir(path.dirname(target),{recursive:true});
      const variation=await webp(graded,image.mobileWidth,image.mobileHeight,76);await writeFile(target,variation);
      generated.push({id:variant.id,name:variant.name,file,seed:image.seed+variants.indexOf(variant)*7919,bytes:variation.length,selected:variant.id==='v1'});
    }
  }
  const full=image.kind==='environment'?await limited(selected,image.width,image.height,'webp'): {buffer:await webp(selected,image.width,image.height,80),quality:80};
  await write(names.file,full.buffer);
  const mobile=await webp(selected,image.mobileWidth,image.mobileHeight,80);await write(names.mobile,mobile);
  let avifFull=null,avifMobile=null;
  if (image.kind==='environment') {
    avifFull=await limited(selected,image.width,image.height,'avif');await write(names.avif,avifFull.buffer);
    avifMobile=await avif(selected,image.mobileWidth,image.mobileHeight,52);await write(names.mobileAvif,avifMobile);
  }
  const placeholder=await sharp(selected).resize(24,Math.round(24*image.height/image.width),{fit:'fill'}).blur(1.2).webp({quality:35,effort:6}).toBuffer();
  const lqip=`data:image/webp;base64,${placeholder.toString('base64')}`;
  const entry={ id:image.id||image.slug, kind:image.kind, name:image.name, slug:image.slug, file:names.file, mobile:names.mobile, avif:names.avif, mobileAvif:names.mobileAvif, source:names.source, sourceSha256:hash(master), prompt:promptFor(image), negativePrompt:negativeFor(), negative_prompt:negativeFor(), tool:generator.tool, model:generator.model, modelVersion:generator.modelVersion, seed:image.seed, seedType:generator.nativeSeed, date, license:generator.license, terms:generator.terms, nativeCandidates:generator.nativeCandidates, selectedNativeOption:image.option, selectedVariation:'v1', variationPolicy:'Two native tool candidates; four deterministic Sharp grade variations from the selected master. No additional native generations were available from the tool.', variations:generated, width:image.width, height:image.height, mobileWidth:image.mobileWidth, mobileHeight:image.mobileHeight, aspect:image.aspect, risk:image.risk||null, alt:image.alt, lqip, placeholder:lqip, cleanup:image.cleanup||null, grade:{saturation:.90,blackCrush:.035,tealShadows:.12,vignette:.15,grain:1.8,seed:image.seed}, webpQuality:full.quality, avifQuality:avifFull?.quality||null, bytes:{full:full.buffer.length,mobile:mobile.length,avif:avifFull?.buffer.length||null,mobileAvif:avifMobile?.length||null,lqip:placeholder.length} };
  console.log(`${image.id||image.slug}  ${Math.round(full.buffer.length/1024)} KB WebP / ${Math.round(mobile.length/1024)} KB mobile${avifFull?` / ${Math.round(avifFull.buffer.length/1024)} KB AVIF`:''}`);
  return entry;
}

async function existingManifest() { if (await exists(manifestPath)) return JSON.parse(await readFile(manifestPath,'utf8')); return {}; }

async function saveManifest(entries, old) {
  const textures=old.textures||[];
  const hero=entries.find((entry)=>entry.id==='hero-tunnel');
  const firstSpecimens=entries.filter((entry)=>entry.kind==='specimen').slice(0,3);
  const textureBytes=textures.filter((entry)=>['concrete-wet','rusted-metal'].includes(entry.slug)).reduce((sum,entry)=>sum+Object.values(entry.bytes?.['1k']||{}).reduce((a,b)=>a+b,0),0);
  const basisBytes=await Promise.all(['basis_transcoder.js','basis_transcoder.wasm'].map((name)=>bytes(path.join(publicRoot,'assets/tex/basis',name)).catch(()=>0)));
  const firstScreenBytes=(hero?.bytes.full||0)+firstSpecimens.reduce((sum,entry)=>sum+(entry.bytes.mobile||0),0)+textureBytes+basisBytes.reduce((a,b)=>a+b,0);
  const manifest={version:1,date,styleBible:style,palette,hardRules,standardNegative,negativePrompt:negativeFor(),generator,variationPolicy:'The Arena tool exposes two native candidates per prompt and does not expose its seed or model. Four additional deterministic Sharp grade variants are generated from the selected master; v1 is the published grade. The filename seed is the local reproducible grade seed.',assets:entries,images:entries,derivatives:{og:{file:'/og-image.jpg',source:'/assets/img/env/hero-tunnel.webp',width:1200,height:630,format:'jpeg',metadata:'stripped'},appleTouchIcon:{file:'/apple-touch-icon.png',source:'/favicon.svg',width:180,height:180,format:'png',metadata:'stripped'}},textures,budget:{limitBytes:4_000_000,firstScreenBytes,firstScreenEstimate:'Hero WebP + first three mobile specimen textures + 1K concrete/rusted-metal KTX2 maps + Basis transcoder (worst-case; AVIF is usually smaller).',basisBytes:basisBytes.reduce((a,b)=>a+b,0),textureBytes,heroBytes:hero?.bytes.full||0,firstThreeSpecimenBytes:firstSpecimens.reduce((sum,entry)=>sum+(entry.bytes.mobile||0),0)}};
  await mkdir(path.dirname(manifestPath),{recursive:true});await writeFile(manifestPath,json(manifest));await mkdir(path.dirname(manifestPublic),{recursive:true});await writeFile(manifestPublic,json(manifest));
  return manifest;
}

async function updateSpecimens(entries) {
  const rootData=JSON.parse(await readFile(path.join(root,'specimens.json'),'utf8'));
  for (const specimen of rootData) {
    const image=entries.find((entry)=>entry.id===specimen.id);if(!image)throw new Error(`No image for ${specimen.id}`);
    specimen.image=image.file;specimen.imageMobile=image.mobile;specimen.imagePlaceholder=image.lqip;specimen.imageAlt=image.alt;specimen.imageSeed=image.seed;specimen.imageRisk=image.risk;specimen.imageWidth=image.width;specimen.imageHeight=image.height;specimen.imageMobileWidth=image.mobileWidth;specimen.imageMobileHeight=image.mobileHeight;specimen.imageSrcset=`${image.mobile} ${image.mobileWidth}w, ${image.file} ${image.width}w`;
  }
  for (const file of ['specimens.json','data/specimens.json','public/data/specimens.json']) await writeFile(path.join(root,file),json(rootData));
}

async function check(entries) {
  for (const entry of entries) for (const file of [entry.file,entry.mobile,entry.avif,entry.mobileAvif].filter(Boolean)) if(!await exists(publicPath(file))) throw new Error(`Missing ${file}`);
  const list=entries.filter((entry)=>entry.kind==='specimen');if(list.length!==12)throw new Error('Expected 12 specimens');
  for (const entry of list) { const meta=await sharp(publicPath(entry.file)).metadata();if(meta.width!==1600||meta.height!==1000)throw new Error(`Wrong specimen dimensions: ${entry.file}`);if(!entry.lqip.startsWith('data:image/webp;base64,'))throw new Error(`Missing LQIP: ${entry.file}`); }
  for (const entry of entries.filter((entry)=>entry.kind==='environment')) { const meta=await sharp(publicPath(entry.file)).metadata();if(meta.width!==2560||meta.height!==1080)throw new Error(`Wrong environment dimensions: ${entry.file}`);if(entry.bytes.full>=250000||entry.bytes.avif>=250000)throw new Error(`Environment over budget: ${entry.file}`); }
}

async function main() {
  const args=new Set(process.argv.slice(2));const options={noVariants:args.has('--no-variants'),check:args.has('--check')};const only=process.argv.find((arg)=>arg.startsWith('--only='))?.split('=')[1];
  const old=await existingManifest();
  if(options.check) { if(!old.assets?.length)throw new Error('Run npm run assets:images first');await check(old.assets);console.log('Imagery manifest, dimensions, placeholders and background budgets verified.');return; }
  const chosen=only?images.filter((image)=>image.id===only||image.slug===only):images;
  if(!chosen.length)throw new Error(`Unknown image: ${only}`);
  const results=[];for(const image of chosen)results.push(await processImage(image,options));
  if(options.noVariants)for(const entry of results)entry.variations=old.assets?.find((item)=>item.id===entry.id)?.variations||[];
  const entries=only?[...(old.assets||[]).filter((entry)=>!results.some((item)=>item.id===entry.id)),...results].sort((a,b)=>images.findIndex((image)=>(image.id||image.slug)===a.id)-images.findIndex((image)=>(image.id||image.slug)===b.id)):results;
  const manifest=await saveManifest(entries,old);await updateSpecimens(entries);await check(entries);
  for(const file of ['CREDITS.md','PROMPTS.md','REVIEW.md']) if(await exists(path.join(root,'assets',file))) await copyFile(path.join(root,'assets',file),path.join(publicRoot,'assets',file));
  console.log(`Wrote ${entries.length} image entries and synchronized three specimen data copies. First-screen estimate: ${Math.round(manifest.budget.firstScreenBytes/1024)} KB.`);
}

main().catch((error)=>{console.error(error.message);process.exitCode=1;});
