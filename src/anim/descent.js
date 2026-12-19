import { gsap, ScrollTrigger, CustomEase } from './gsap-setup.js';
import { chamberIndex, fogDensity, mapDwellProgress, sequenceDistance, velocityEffects } from './math.js';

export function initDescent({ route, scene, count = 12, reduced = false, mobile = false, lenis, onProgress, onActive, getLocked } = {}) {
  const root = document.querySelector('[data-gsap="sequence"]');
  const home = document.querySelector('[data-gsap="hero"]');
  if (!root && !home) return { kill() {} };
  const proxy = { progress: 0 };
  let trigger = null;
  let lastIndex = -1;
  let lastCrossing = -1;
  let lastCrossingTime = 0;
  let lastSpeed = -1;
  let lastBloom = -1;
  let lastDepth = -1;
  let timeSlip = null;
  let crossingTimer = null;
  let active = true;
  let lastProgress = 0;
  let routeId = route?.name || '';
  const dwell = CustomEase.get('dwell');
  const distance = sequenceDistance(count, window.innerHeight, mobile);
  const overlay = document.querySelector('.time-slip-overlay') || (() => { const node = document.createElement('div'); node.className = 'time-slip-overlay'; node.setAttribute('aria-hidden', 'true'); document.body.append(node); return node; })();

  function effects() { if (!active || reduced || getLocked?.()) return; const velocity = lenis?.velocity || 0; const values = velocityEffects(velocity); const quality = scene?.getState?.()?.quality; if (quality === 'medium') values.bloom -= .12; if (quality === 'low') values.bloom = 0; const phase = (lastProgress * count) % 1; values.depth += Math.abs(phase - .5) * .24; if (Math.abs(values.speed - lastSpeed) > .01) { lastSpeed = values.speed; scene?.setParticleSpeed?.(values.speed); } if (Math.abs(values.bloom - lastBloom) > .01) { lastBloom = values.bloom; scene?.setBloomStrength?.(values.bloom); } if (!mobile && Math.abs(values.depth - lastDepth) > .01) { lastDepth = values.depth; scene?.setDepthOfField?.(values.depth); } }

  function crossing(index, direction) {
    if (reduced || mobile || getLocked?.() || index === lastCrossing || performance.now()-lastCrossingTime<700) return;
    lastCrossing = index; lastCrossingTime=performance.now();
    scene?.triggerGlitch?.(.6, 350);
    const card = document.querySelector(`[data-specimen="${String(index + 1).padStart(3, '0')}"]`);
    overlay.classList.add('is-active');
    if (card) card.classList.add('is-time-slip');
    timeSlip?.kill();
    timeSlip = gsap.timeline({ onComplete: () => { overlay.classList.remove('is-active'); card?.classList.remove('is-time-slip'); } });
    timeSlip.to(overlay, { opacity: .12, duration: .18 }).to(overlay, { opacity: 0, duration: .25 });
    if (card) timeSlip.fromTo(card, { x: direction > 0 ? 2 : -2 }, { x: 0, duration: .18, ease: 'steps(4)' }, 0);
    clearTimeout(crossingTimer);
    crossingTimer = setTimeout(() => { overlay.classList.remove('is-active'); card?.classList.remove('is-time-slip'); }, 350);
  }

  function apply(progress, direction = 1) {
    if (!active || getLocked?.()) return;
    lastProgress = progress;
    const current = chamberIndex(progress, count);
    if (routeId === 'home') { if (!reduced) scene?.setProgress?.(progress * .18); onProgress?.(progress, current); return; }
    if (!reduced) scene?.setProgress?.(progress);
    if (current !== lastIndex) {
      if (lastIndex >= 0) crossing(current, direction);
      lastIndex = current;
      onActive?.(current);
    }
    if (!reduced) scene?.setFogDensity?.(fogDensity(progress, count));
    onProgress?.(progress, current);
  }

  if (reduced) {
    const scroll = () => { const max = Math.max(1, document.documentElement.scrollHeight - innerHeight); const p = Math.min(1, Math.max(0, scrollY / max)); apply(p); };
    window.addEventListener('scroll', scroll, { passive: true });
    scroll();
    return { kill() { active = false; window.removeEventListener('scroll', scroll); overlay.remove(); } };
  }

  if (!reduced) gsap.ticker.add(effects);
  const element = root || home;
  const startOffset = () => { const rect = element.getBoundingClientRect(); return Math.max(0, rect.top + scrollY); };
  const end = routeId === 'home' ? 'bottom top' : () => `+=${Math.min(distance, Math.max(1, document.documentElement.scrollHeight - innerHeight - startOffset()))}`;
  trigger = ScrollTrigger.create({ id: routeId === 'home' ? 'home-scroll' : 'descent-master', trigger: element, start: 'top top', end, scrub: 1.2, invalidateOnRefresh: true, onUpdate(self) {
    if (getLocked?.()) return;
    const p = mapDwellProgress(self.progress, count, (value) => dwell(value));
    gsap.to(proxy, { progress: p, duration: 1.2, ease: 'none', overwrite: true, onUpdate: () => apply(proxy.progress, self.direction) });
  } });
  if (routeId === 'home') apply(0); else apply(0);

  return { trigger, sync() { if (!getLocked?.()) apply(lastProgress); }, get progress() { return lastProgress; }, kill() { active = false; trigger?.kill(); timeSlip?.kill(); clearTimeout(crossingTimer); gsap.killTweensOf(proxy); gsap.ticker.remove(effects); overlay.remove(); if (!reduced) { scene?.setParticleSpeed?.(1); scene?.setFogDensity?.(.035); scene?.setDepthOfField?.(0); scene?.setBloomStrength?.(scene?.getState?.()?.quality === 'low' ? 0 : scene?.getState?.()?.quality === 'medium' ? .28 : .4); } } };
}
