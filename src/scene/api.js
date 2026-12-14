import { Engine } from './Engine.js';
import { World } from './World.js';
import { SpecimenManager } from './SpecimenManager.js';
import { CameraRig, clamp } from './CameraRig.js';
import { PostFX } from './PostFX.js';
import { Particles } from './Particles.js';

let instance = null;
const hoverCallbacks = new Set();
const clickCallbacks = new Set();

function subscribe(set, callback) { if (typeof callback === 'function') set.add(callback); return () => set.delete(callback); }

export function initScene(canvas, specimens = []) {
  if (instance) dispose();
  if (!canvas || typeof canvas.getContext !== 'function') throw new Error('initScene requires a canvas element.');
  const engine = new Engine(canvas, { onFrame: (delta,time) => {
    rig.update(delta,time); const p=rig.getPathProgress(); world.update(p,time); manager.update(p,time,delta,rig.reduced,engine.camera.position); particles.update(time,world.emergency.position); post.update(time);
  }, onPerformance: () => { if (instance?.quality === 'high') setQuality('medium'); else if (instance?.quality === 'medium') setQuality('low'); } });
  const rig = new CameraRig(engine.camera, specimens.length);
  const world = new World(engine.scene, rig.curve, specimens.length, engine.renderer);
  const manager = new SpecimenManager(engine.scene, rig.curve, specimens, canvas);
  const particles = new Particles(engine.scene);
  const post = new PostFX(engine.renderer, engine.scene, engine.camera);
  engine.setPost(post);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onMotion = () => { rig.setReducedMotion(motion.matches); particles.setReducedMotion(motion.matches); world.setReducedMotion(motion.matches); manager.setReducedMotion(motion.matches); post.setReducedMotion(motion.matches); };
  motion.addEventListener('change',onMotion); onMotion();
  let touchStart = null;
  const setHover = (index,event) => { if(index!==manager.hovered){manager.setHovered(index); hoverCallbacks.forEach((callback)=>callback(index,event));} };
  const pointerMove = (event) => { if (event.pointerType === 'touch') return; if (event.target?.closest?.('button,a,input,select,dialog')) { setHover(-1,event); return; } engine.camera.updateMatrixWorld(); setHover(manager.intersect(event.clientX,event.clientY,engine.camera),event); };
  const pointerLeave = (event) => setHover(-1,event);
  const pointerDown = (event) => { if(event.pointerType==='touch') touchStart={x:event.clientX,y:event.clientY,time:performance.now()}; };
  const pointerUp = (event) => { if(event.target?.closest?.('button,a,input,select,dialog')) return; if(event.pointerType==='touch'&&(!touchStart||Math.hypot(event.clientX-touchStart.x,event.clientY-touchStart.y)>9||performance.now()-touchStart.time>650)) return; engine.camera.updateMatrixWorld(); const index=manager.intersect(event.clientX,event.clientY,engine.camera); if(index>=0){focusSpecimen(index);clickCallbacks.forEach((callback)=>callback(index,event));} touchStart=null; };
  window.addEventListener('pointermove',pointerMove,{passive:true}); document.documentElement.addEventListener('pointerleave',pointerLeave); window.addEventListener('pointerdown',pointerDown,{passive:true}); window.addEventListener('pointerup',pointerUp,{passive:true});
  const api = { initScene, setProgress, focusSpecimen, setSpecimenState, triggerGlitch, setQuality, setParticleDensity, setParticleSpeed, setBloomStrength, setFogDensity, setDepthOfField, setViewportTarget, onSpecimenHover, onSpecimenClick, getState, dispose };
  instance={engine,rig,world,manager,particles,post,canvas,quality:'high',motion,onMotion,pointerMove,pointerLeave,pointerDown,pointerUp,api};
  setQuality(window.matchMedia('(pointer: coarse)').matches ? 'medium' : 'high'); engine.start();
  if (typeof import.meta.env !== 'undefined' && import.meta.env.DEV) window.__DESCENT_SCENE__=api;
  return api;
}

export function setProgress(p) { if(instance){instance.rig.setProgress(clamp(p));instance.manager.clearFocus();} }
export function focusSpecimen(index) { if(!instance || !Number.isInteger(index) || index<0 || index>=instance.manager.specimens.length) return; instance.rig.focusSpecimen(index); instance.manager.focus(index); }
export function setSpecimenState(index,state) { if(!instance || !Number.isInteger(index)) return; instance.manager.setState(index,state); if(state==='inspected') focusSpecimen(index); }
export function triggerGlitch(intensity=.5,durationMs=260) { if(!instance) return; instance.post.triggerGlitch(intensity,durationMs); instance.manager.specimens.forEach((specimen)=>specimen.triggerGlitch(intensity,durationMs)); }
export function setQuality(quality) { if(!instance || !['high','medium','low'].includes(quality)) return; instance.quality=quality; instance.engine.setQuality(quality); instance.post.setQuality(quality); instance.particles.setQuality(quality); window.dispatchEvent(new CustomEvent('scene:quality',{detail:{quality}})); }
export function setParticleDensity(value) { if(instance) instance.particles.setDensity(value); }
export function setBloomStrength(value) { if(instance) instance.post.setBloomStrength(value); }
export function setFogDensity(value) { if(instance?.engine.scene.fog) instance.engine.scene.fog.density = clamp(value, 0, .12); }
export function setDepthOfField(value) { if(instance) instance.post.setDepthOfField(value); }
export function setViewportTarget(element) { if(instance) instance.rig.setViewportTarget(element); }
export function setParticleSpeed(value) { if(instance) instance.particles.setSpeed(value); }
export function onSpecimenHover(callback) { return subscribe(hoverCallbacks,callback); }
export function onSpecimenClick(callback) { return subscribe(clickCallbacks,callback); }
export function getState() { if(!instance) return null; return { progress:instance.rig.getProgress(),target:instance.rig.target,pathProgress:instance.rig.getPathProgress(),quality:instance.quality,active:instance.manager.active,hovered:instance.manager.hovered,reduced:instance.rig.reduced,count:instance.manager.specimens.length,fogDensity:instance.engine.scene.fog?.density??.035,bloomStrength:instance.post.bloomStrength,depthOfField:instance.post.depthOfField,particleSpeed:instance.particles.speed,particleDensity:instance.particles.density,states:instance.manager.specimens.map((specimen)=>specimen.state),loaded:instance.manager.specimens.map((specimen)=>specimen.loaded) }; }
export function dispose() { if(!instance)return; const current=instance; instance=null; window.removeEventListener('pointermove',current.pointerMove);document.documentElement.removeEventListener('pointerleave',current.pointerLeave);window.removeEventListener('pointerdown',current.pointerDown);window.removeEventListener('pointerup',current.pointerUp);current.motion.removeEventListener('change',current.onMotion);current.rig.dispose();current.manager.dispose();current.world.dispose();current.particles.dispose();current.post.dispose();current.engine.dispose(); if(window.__DESCENT_SCENE__===current.api) delete window.__DESCENT_SCENE__; hoverCallbacks.clear();clickCallbacks.clear(); }
