import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { Flip } from 'gsap/Flip';
import { CustomEase } from 'gsap/CustomEase';
import Lenis from 'lenis';

export { gsap, ScrollTrigger, SplitText, Flip, CustomEase, Lenis };

export const isDev = typeof import.meta.env !== 'undefined' && Boolean(import.meta.env.DEV);
let registered = false;
let lenis = null;
let ticker = null;
let scrollCallback = null;
const locks = new Set();

export function registerAnimations() {
  if (registered) return;
  gsap.registerPlugin(ScrollTrigger, SplitText, Flip, CustomEase);
  CustomEase.create('descend', 'M0,0 C0.12,0 0.18,0.08 0.35,0.3 0.62,0.72 0.78,0.95 1,1');
  CustomEase.create('dwell', 'M0,0 C0.16,0 0.32,0.5 0.5,0.5 0.68,0.5 0.84,1 1,1');
  gsap.defaults({ ease: 'descend', duration: .6, overwrite: 'auto' });
  ScrollTrigger.defaults({ markers: isDev && new URLSearchParams(location.search).has('markers'), invalidateOnRefresh: true });
  gsap.ticker.lagSmoothing(0);
  registered = true;
}

export function createScroll({ reduced = false, mobile = false, onScroll } = {}) {
  destroyScroll();
  if (reduced || typeof window === 'undefined') return null;
  lenis = new Lenis({ autoRaf: false, smoothWheel: true, syncTouch: false, lerp: mobile ? .11 : .085, anchors: false, prevent: (node) => node?.closest?.('[data-lenis-prevent]') });
  scrollCallback = onScroll;
  lenis.on('scroll', ScrollTrigger.update);
  if (scrollCallback) lenis.on('scroll', scrollCallback);
  ticker = (time) => lenis?.raf(time * 1000);
  gsap.ticker.add(ticker);
  gsap.ticker.lagSmoothing(0);
  if (locks.size) lenis.stop();
  return lenis;
}

export function getLenis() { return lenis; }
export function isScrollLocked() { return locks.size > 0; }

export function lockScroll(reason) {
  if (!reason) return;
  locks.add(reason);
  lenis?.stop();
  document.documentElement.classList.add('anim-scroll-locked');
}

export function unlockScroll(reason) {
  if (reason) locks.delete(reason); else locks.clear();
  if (!locks.size) {
    document.documentElement.classList.remove('anim-scroll-locked');
    lenis?.start();
    ScrollTrigger.update();
  }
}

export function destroyScroll() {
  if (ticker) gsap.ticker.remove(ticker);
  if (lenis && scrollCallback) lenis.off('scroll', scrollCallback);
  lenis?.destroy();
  lenis = null;
  ticker = null;
  scrollCallback = null;
  locks.clear();
  document.documentElement?.classList.remove('anim-scroll-locked');
}

export function refreshAfterAssets(root = document) {
  if (typeof document === 'undefined') return () => {};
  let cancelled = false;
  let frame = 0;
  const removers = [];
  const schedule = () => { if (cancelled) return; if (frame) cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { frame = 0; if (!cancelled) ScrollTrigger.refresh(); }); };
  document.fonts?.ready?.then(schedule);
  for (const image of root.querySelectorAll('img')) {
    if (image.complete) continue;
    const done = () => { image.removeEventListener('load', done); image.removeEventListener('error', done); schedule(); };
    image.addEventListener('load', done, { once: true }); image.addEventListener('error', done, { once: true });
    removers.push(() => { image.removeEventListener('load', done); image.removeEventListener('error', done); });
    image.decode?.().then(schedule).catch(() => {});
  }
  return () => { cancelled = true; if (frame) cancelAnimationFrame(frame); removers.forEach((remove) => remove()); };
}

export function clearAnimationStyles(elements) {
  for (const element of elements || []) {
    if (!element?.style) continue;
    for (const property of ['transform','opacity','filter','clip-path','will-change','perspective','transform-origin','border-color','text-shadow']) element.style.removeProperty(property);
  }
}
