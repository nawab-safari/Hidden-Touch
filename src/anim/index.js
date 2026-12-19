import { gsap, ScrollTrigger, registerAnimations, createScroll, getLenis, destroyScroll, lockScroll, unlockScroll, isScrollLocked, refreshAfterAssets, clearAnimationStyles, isDev } from './gsap-setup.js';
import { initIntro } from './intro.js';
import { initDescent } from './descent.js';
import { initSpecimensAnimation } from './specimens.js';
import { initTransitions } from './transitions.js';
import { initUIAnimations } from './ui.js';
import { killTextEffects } from './text.js';
import { reducedEffects } from '../preferences.js';

export { revealChars, revealWords, revealLines, scrambleIn, glitchText } from './text.js';

let instance = null;

export function initAnimations(options = {}) {
  if (instance) return instance;
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  registerAnimations();
  const getScene = options.getScene || (() => window.__DESCENT_SCENE__ || null);
  const getRoute = options.getRoute || (() => { const name = document.body.dataset.page; if (!name) return null; const index = document.querySelector('[data-specimen-index]')?.dataset.specimenIndex; return { name, index: index === undefined ? undefined : Number(index) }; });
  const getSpecimens = options.getSpecimens || (() => []);
  const sceneMethods = ['setProgress', 'focusSpecimen', 'setSpecimenState', 'triggerGlitch', 'setParticleSpeed', 'setBloomStrength', 'setFogDensity', 'setDepthOfField', 'getState'];
  const scene = Object.fromEntries(sceneMethods.map((method) => [method, (...args) => getScene()?.[method]?.(...args)]));
  const media = gsap.matchMedia();
  const controller = new AbortController();
  let route = null;
  let page = null;
  let reduced = false;
  let mobile = false;
  let ui = null;
  let transitions = null;
  let descent = null;
  let specimens = null;
  let intro = null;
  let cancelAssets = null;
  let currentIndex = -1;
  let progress = 0;
  let active = true;

  function setActive(index) {
    if (!Number.isInteger(index) || index < 0) return;
    currentIndex = index;
    ui?.setCurrent(index);
    if (route?.name === 'specimen') return;
    specimens?.setActive(index);
  }

  function setProgress(value, index) {
    if (!Number.isFinite(value)) return;
    progress = value;
    ui?.setProgress(value);
    if (Number.isInteger(index)) setActive(index);
  }

  function cleanupRoute() {
    descent?.kill(); descent = null;
    specimens?.kill(); specimens = null;
    intro?.kill(); intro = null;
    cancelAssets?.(); cancelAssets = null;
    if (page) clearAnimationStyles([page, ...page.querySelectorAll('*')]);
    killTextEffects();
  }

  function setupRoute(next) {
    if (!active || !next) return;
    cleanupRoute();
    transitions?.resetRoute();
    route = next;
    page = document.querySelector('[data-gsap="section"]');
    const count = getSpecimens()?.length || 12;
    currentIndex = route.name === 'specimen' ? route.index ?? -1 : -1;
    progress = 0;
    transitions?.enter(route);
    if (route.name === 'specimens' || route.name === 'specimen') {
      specimens = initSpecimensAnimation({ scene, reduced, mobile, lock: lockScroll, unlock: unlockScroll, onActive: (index) => { currentIndex = index; ui?.setCurrent(index); } });
    }
    if (route.name === 'home' || route.name === 'specimens') {
      descent = initDescent({ route, scene, count, reduced, mobile, lenis: getLenis(), onProgress: setProgress, onActive: setActive, getLocked: isScrollLocked });
    }
    if (route.name === 'specimen') { setActive(route.index); ui?.setProgress((route.index + 1) / count); }
    if (route.name === 'archive') transitions?.refreshArchive();
    if (route.name === 'home') intro = initIntro({ scene, reduced, mobile, lock: lockScroll, unlock: unlockScroll, onComplete: () => descent?.sync?.() });
    if (page) cancelAssets = refreshAfterAssets(page);
    getLenis()?.reset();
    ScrollTrigger.refresh();
  }

  function routeBefore(event) { transitions?.capture(event.detail); }
  function routeAfter(event) { setupRoute(event.detail); }
  function nativeScroll() { ScrollTrigger.update(); }
  function sceneReady() { if (route?.name === 'specimens' || route?.name === 'home') descent?.sync?.(); }
  function sceneEnter(event) { if (event.detail?.source === 'chamber' && !descent && route?.name === 'specimen') setActive(event.detail.index); }

  window.addEventListener('descent:route-before', routeBefore, { signal: controller.signal });
  window.addEventListener('descent:route', routeAfter, { signal: controller.signal });
  window.addEventListener('descent:scene-ready', sceneReady, { signal: controller.signal });
  window.addEventListener('specimen:enter', sceneEnter, { signal: controller.signal });
  window.addEventListener('scroll', nativeScroll, { passive: true, signal: controller.signal });

  media.add({ all: '(min-width: 0px)', mobile: '(max-width: 768px)', reduced: '(prefers-reduced-motion: reduce)' }, (context) => {
    reduced = reducedEffects();
    mobile = Boolean(context.conditions.mobile);
    cleanupRoute();
    ui?.kill(); transitions?.kill(); destroyScroll();
    createScroll({ reduced, mobile });
    ui = initUIAnimations({ reduced, mobile, getLenis, getProgress: () => (route?.name === 'home' || route?.name === 'specimens') ? progress : Math.min(1, Math.max(0, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight))), getCurrent: () => currentIndex >= 0 ? currentIndex : scene.getState()?.active ?? -1, count: getSpecimens()?.length || 12 });
    transitions = initTransitions({ reduced, mobile });
    document.documentElement.classList.add('animations-ready');
    setupRoute(getRoute?.() || route);
    return () => { cleanupRoute(); ui?.kill(); transitions?.kill(); destroyScroll(); };
  });

  instance = { getState() { return { route: route?.name, progress, current: currentIndex, reduced, mobile, lenis: getLenis()?.velocity ?? 0, locked: isScrollLocked(), lenisStopped: getLenis()?.isStopped ?? true }; }, refresh() { ScrollTrigger.refresh(); }, kill() {
    if (!active) return;
    active = false;
    controller.abort(); cleanupRoute(); ui?.kill(); transitions?.kill(); media.revert(); destroyScroll(); killTextEffects(); ScrollTrigger.getAll().forEach((trigger) => trigger.kill()); gsap.globalTimeline.clear(); clearAnimationStyles(document.querySelectorAll('.page, .page *, [data-gsap]')); document.querySelectorAll('.descent-intro,.time-slip-overlay,.anim-route-exit,.anim-grid-exit,.anim-debug').forEach((element) => element.remove()); document.documentElement.classList.remove('animations-ready','anim-markers','anim-scroll-locked'); document.body.classList.remove('custom-cursor-enabled'); if (isDev && window.__DESCENT_ANIM__ === instance) delete window.__DESCENT_ANIM__; instance = null;
  } };
  if (isDev) window.__DESCENT_ANIM__ = instance;
  return instance;
}

export function killAnimations() { instance?.kill(); if (isDev && window.__DESCENT_ANIM__) delete window.__DESCENT_ANIM__; }

if (typeof import.meta.hot !== 'undefined') import.meta.hot.dispose(killAnimations);
