import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';

let loader=null;
let loaderRenderer=null;
const base='/assets/tex';

function getLoader(renderer) {
  if (!renderer || !globalThis.WebAssembly) return null;
  if (loader && loaderRenderer===renderer) return loader;
  loader?.dispose();
  loader=new KTX2Loader().setTranscoderPath(`${base}/basis/`);
  try { loader.detectSupport(renderer); loaderRenderer=renderer; return loader; }
  catch { loader.dispose();loader=null;loaderRenderer=null;return null; }
}

export function tunnelTexture(renderer, set, map, fallbackPath, color=false) {
  const texture=new THREE.Texture();
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=4;texture.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;
  let settled=false;
  const apply=(loaded)=>{
    if(settled)return;settled=true;
    texture.image=loaded.image;texture.mipmaps=loaded.mipmaps||[];texture.format=loaded.format;texture.type=loaded.type;
    texture.minFilter=loaded.minFilter;texture.magFilter=loaded.magFilter;texture.generateMipmaps=loaded.generateMipmaps;
    texture.isCompressedTexture=loaded.isCompressedTexture===true;texture.flipY=loaded.flipY;texture.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;texture.needsUpdate=true;
  };
  const fallback=()=>{
    if(settled)return;settled=true;
    new THREE.TextureLoader().load(fallbackPath,(loaded)=>{settled=false;apply(loaded);},undefined,()=>{settled=false;});
  };
  const ktx=getLoader(renderer);const resolution=globalThis.location?.search?.includes('texture=2k')?'2k/':'';
  if(!ktx){fallback();return texture;}
  ktx.load(`${base}/${set}/${resolution}${map}.ktx2`,apply,undefined,()=>{settled=false;fallback();});
  return texture;
}

export function disposeTunnelTextures() { loader?.dispose();loader=null;loaderRenderer=null; }
