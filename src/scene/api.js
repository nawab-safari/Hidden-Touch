import { Engine } from './Engine.js';
import { World } from './World.js';
import { SpecimenManager } from './SpecimenManager.js';
import { CameraRig, clamp } from './CameraRig.js';
import { PostFX } from './PostFX.js';
import { Particles } from './Particles.js';
import { sceneLoading, resetSceneLoading } from './loading.js';
import { reducedEffects } from '../preferences.js';

let instance = null;
const hoverCallbacks = new Set();
const clickCallbacks = new Set();
const lowEnd = (renderer) => { const gl=renderer.getContext(); const debug=gl.getExtension('WEBGL_debug_renderer_info'); return (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) || (navigator.deviceMemory && navigator.deviceMemory <= 2) || Boolean(debug && /swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))); };

function subscribe(set, callback) { if (typeof callback === 'function') set.add(callback); return () => set.delete(callback); }

export function initScene(canvas, specimens = []) {
  if (instance) dispose();
  if (!canvas || typeof canvas.getContext !== 'function') throw new Error('initScene requires a canvas element.');
  const loading=sceneLoading();
  const engine = new Engine(canvas, { onFrame: (delta,time) => {
    const moving=rig.update(delta,time); const p=rig.getPathProgress(); world.update(p,time); manager.update(p,time,delta,rig.reduced,engine.camera.position); particles.update(time,world.emergency.position); post.update(time);
    return !rig.reduced && ['home','specimens','specimen'].includes(document.body.dataset.page) && performance.now() < engine.activeUntil || moving || engine.dirty;
  }, onPerformance: () => { if (instance?.quality === 'high') setQuality('medium'); else if (instance?.quality === 'medium') setQuality('low'); }, onContextLost: () => { document.body.classList.add('scene-fallback'); document.querySelector('#atmosphere')?.classList.add('atmosphere-fallback'); window.dispatchEvent(new CustomEvent('scene:context-lost')); }, onContextRestored: () => { document.body.classList.remove('scene-fallback'); document.querySelector('#atmosphere')?.classList.remove('atmosphere-fallback'); window.dispatchEvent(new CustomEvent('scene:context-restored')); } });
  const rig = new CameraRig(engine.camera, specimens.length);
  const world = new World(engine.scene, rig.curve, specimens.length, engine.renderer, loading.manager);
  const manager = new SpecimenManager(engine.scene, rig.curve, specimens, canvas, loading.textureLoader);
  const particles = new Particles(engine.scene);
  const post = new PostFX(engine.renderer, engine.scene, engine.camera);
  engine.setPost(post);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onMotion = () => { rig.setReducedMotion(reducedEffects()); particles.setReducedMotion(reducedEffects()); world.setReducedMotion(reducedEffects()); manager.setReducedMotion(reducedEffects()); post.setReducedMotion(reducedEffects()); engine.invalidate(); };
  motion.addEventListener('change',onMotion); window.addEventListener('descent:effects',onMotion); onMotion();
  let touchStart = null;
  const setHover = (index,event) => { if(index!==manager.hovered){manager.setHovered(index); hoverCallbacks.forEach((callback)=>callback(index,event));} };
  const pointerMove = (event) => { engine.wake(); if (event.pointerType === 'touch') return; if (event.target?.closest?.('button,a,input,select,dialog')) { setHover(-1,event); return; } engine.camera.updateMatrixWorld(); setHover(manager.intersect(event.clientX,event.clientY,engine.camera),event); };
  const pointerLeave = (event) => setHover(-1,event);
  const pointerDown = (event) => { if(event.pointerType==='touch') touchStart={x:event.clientX,y:event.clientY,time:performance.now()}; };
  const pointerUp = (event) => { if(event.target?.closest?.('button,a,input,select,dialog')) return; if(event.pointerType==='touch'&&(!touchStart||Math.hypot(event.clientX-touchStart.x,event.clientY-touchStart.y)>9||performance.now()-touchStart.time>650)) return; engine.camera.updateMatrixWorld(); const index=manager.intersect(event.clientX,event.clientY,engine.camera); if(index>=0){focusSpecimen(index);clickCallbacks.forEach((callback)=>callback(index,event));} touchStart=null; };
  window.addEventListener('pointermove',pointerMove,{passive:true}); document.documentElement.addEventListener('pointerleave',pointerLeave); window.addEventListener('pointerdown',pointerDown,{passive:true}); window.addEventListener('pointerup',pointerUp,{passive:true});
  const api = { initScene, setProgress, focusSpecimen, setSpecimenState, triggerGlitch, setQuality, setParticleDensity, setParticleSpeed, setBloomStrength, setFogDensity, setDepthOfField, setViewportTarget, onSpecimenHover, onSpecimenClick, getState, invalidate: () => engine.invalidate(), getStats: () => engine.stats, dispose };
  instance={engine,rig,world,manager,particles,post,canvas,quality:'high',motion,onMotion,pointerMove,pointerLeave,pointerDown,pointerUp,api};
  setQuality(lowEnd(engine.renderer) ? 'low' : window.matchMedia('(pointer: coarse)').matches ? 'medium' : 'high'); engine.start();
  if (typeof import.meta.env !== 'undefined' && import.meta.env.DEV) window.__DESCENT_SCENE__=api;
  return api;
}

export function setProgress(p) { if(instance){instance.rig.setProgress(clamp(p));instance.manager.clearFocus();instance.engine.wake();} }
export function focusSpecimen(index) { if(!instance || !Number.isInteger(index) || index<0 || index>=instance.manager.specimens.length) return; instance.rig.focusSpecimen(index); instance.manager.focus(index);instance.engine.invalidate(); }
export function setSpecimenState(index,state) { if(!instance || !Number.isInteger(index)) return; instance.manager.setState(index,state); instance.engine.invalidate(); if(state==='inspected') focusSpecimen(index); }
export function triggerGlitch(intensity=.5,durationMs=260) { if(!instance) return; instance.engine.invalidate(); instance.post.triggerGlitch(intensity,durationMs); instance.manager.specimens.forEach((specimen)=>specimen.triggerGlitch(intensity,durationMs)); }
export function setQuality(quality) { if(!instance || !['high','medium','low'].includes(quality)) return; instance.quality=quality; instance.engine.setQuality(quality); instance.particles.setQuality(quality); window.dispatchEvent(new CustomEvent('scene:quality',{detail:{quality}})); }
export function setParticleDensity(value) { if(!instance)return;instance.particles.setDensity(value);instance.engine.invalidate(); }
export function setBloomStrength(value) { if(!instance)return;instance.post.setBloomStrength(value);instance.engine.invalidate(); }
export function setFogDensity(value) { if(instance?.engine.scene.fog) {instance.engine.scene.fog.density = clamp(value, 0, .12);instance.engine.invalidate();} }
export function setDepthOfField(value) { if(!instance)return;instance.post.setDepthOfField(value);instance.engine.invalidate(); }
export function setViewportTarget(element) { if(!instance)return;instance.rig.setViewportTarget(element);instance.engine.invalidate(); }
export function setParticleSpeed(value) { if(!instance)return;instance.particles.setSpeed(value);instance.engine.invalidate(); }
export function onSpecimenHover(callback) { return subscribe(hoverCallbacks,callback); }
export function onSpecimenClick(callback) { return subscribe(clickCallbacks,callback); }
export function getState() { if(!instance) return null; return { progress:instance.rig.getProgress(),target:instance.rig.target,pathProgress:instance.rig.getPathProgress(),quality:instance.quality,active:instance.manager.active,hovered:instance.manager.hovered,reduced:instance.rig.reduced,count:instance.manager.specimens.length,running:instance.engine.running,contextLost:instance.engine.contextLost,shadows:instance.engine.renderer.shadowMap.enabled,pixelRatio:instance.engine.renderer.getPixelRatio(),composerPixelRatio:instance.post.pixelRatio,bloomResolution:[instance.post.bloom.renderTargetBright.width,instance.post.bloom.renderTargetBright.height],stats:instance.engine.stats,renderer:{render:{calls:instance.engine.renderer.info.render.calls,triangles:instance.engine.renderer.info.render.triangles},memory:{textures:instance.engine.renderer.info.memory.textures,geometries:instance.engine.renderer.info.memory.geometries}},fogDensity:instance.engine.scene.fog?.density??.035,bloomStrength:instance.post.bloomStrength,depthOfField:instance.post.depthOfField,particleSpeed:instance.particles.speed,particleDensity:instance.particles.density,states:instance.manager.specimens.map((specimen)=>specimen.state),loaded:instance.manager.specimens.map((specimen)=>specimen.loaded) }; }
export function dispose() { if(!instance)return; const current=instance; instance=null; window.removeEventListener('pointermove',current.pointerMove);document.documentElement.removeEventListener('pointerleave',current.pointerLeave);window.removeEventListener('pointerdown',current.pointerDown);window.removeEventListener('pointerup',current.pointerUp);current.motion.removeEventListener('change',current.onMotion);window.removeEventListener('descent:effects',current.onMotion);current.rig.dispose();current.manager.dispose();current.world.dispose();current.particles.dispose();current.post.dispose();current.engine.dispose(); resetSceneLoading(); if(window.__DESCENT_SCENE__===current.api) delete window.__DESCENT_SCENE__; hoverCallbacks.clear();clickCallbacks.clear(); }
