import { gsap } from './gsap-setup.js';
import { revealChars, revertText } from './text.js';

function introSeen() { try { return sessionStorage.getItem('descent:intro') === 'done'; } catch { return false; } }
function markIntroSeen() { try { sessionStorage.setItem('descent:intro', 'done'); } catch {} }

export function initIntro({ scene, reduced = false, mobile = false, lock, unlock, onComplete } = {}) {
  const title = document.querySelector('[data-gsap="title"]');
  const subtitle = document.querySelector('[data-gsap="subtitle"]');
  const cue = document.querySelector('[data-gsap="cue"]');
  const root = document.querySelector('[data-gsap="hero"]');
  if (!title || !root || reduced || introSeen()) { onComplete?.(); return { kill() {} }; }
  const overlay = document.createElement('div');
  overlay.className = 'descent-intro';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = '<div class="intro-meter"><span class="intro-label">INITIALIZING THE DESCENT</span><span class="intro-count">000</span><i><b></b></i></div><span class="intro-skip">CLICK OR PRESS ANY KEY TO SKIP</span>';
  document.body.append(overlay);
  lock?.('intro');
  let completed = false;
  let titleTimeline = null;
  let timeline = null;
  let cueTween = null;
  let loading = null;
  let finishTimer = null;
  let sceneTimer = null;
  const controller = new AbortController();
  const progress = { value: 0 };
  const number = overlay.querySelector('.intro-count');
  const fill = overlay.querySelector('.intro-meter b');
  const update = () => { number.textContent = String(Math.round(progress.value)).padStart(3, '0'); fill.style.transform = `scaleX(${progress.value / 100})`; };
  const cleanup = (stopCue = false) => { if (completed) return; completed = true; clearTimeout(finishTimer); clearTimeout(sceneTimer); controller.abort(); timeline?.kill(); titleTimeline?.kill(); revertText(title); loading?.kill(); if (stopCue) cueTween?.kill(); gsap.set([title, subtitle], { clearProps: 'opacity,transform,filter' }); if (stopCue || !cueTween) gsap.set(cue, { clearProps: 'opacity,transform' }); overlay.remove(); markIntroSeen(); unlock?.('intro'); onComplete?.(); };
  const skip = () => { cleanup(true); };
  window.addEventListener('click', skip, { signal: controller.signal, capture: true });
  window.addEventListener('keydown', skip, { signal: controller.signal });
  const startTitle = () => {
    if (completed || timeline) return;
    timeline = gsap.timeline({ onComplete: cleanup });
    timeline.to(overlay.querySelector('.intro-meter'), { opacity: 0, duration: .25 }, 0);
    timeline.to(overlay, { opacity: 0, duration: .65 }, .15);
    titleTimeline = revealChars(title, { stagger: .04, duration: .7, blur: 8, mobile, paused: true });
    timeline.add(titleTimeline.play(), .3);
    timeline.call(() => scene?.triggerGlitch?.(.28, 160), [], .67);
    if (subtitle) timeline.fromTo(subtitle, mobile ? { opacity: 0 } : { opacity: 0, y: 12 }, mobile ? { opacity: 1, duration: .3, clearProps: 'opacity' } : { opacity: 1, y: 0, duration: .45, clearProps: 'opacity,transform' }, .82);
    if (cue) { timeline.fromTo(cue, mobile ? { opacity: 0 } : { opacity: 0, y: 10 }, mobile ? { opacity: 1, duration: .3, clearProps: 'opacity' } : { opacity: 1, y: 0, duration: .4, clearProps: 'opacity,transform' }, 1.05); timeline.call(() => { cueTween = gsap.to(cue, { opacity: .55, yoyo: true, repeat: -1, duration: 1.1, ease: 'sine.inOut' }); }, [], 1.5); }
    timeline.to({}, { duration: .18 }, 1.55);
  };
  const sceneReady = scene?.getState?.() ? Promise.resolve() : new Promise((resolve) => { window.addEventListener('descent:scene-ready', resolve, { once: true, signal: controller.signal }); sceneTimer = setTimeout(resolve, 1800); });
  const assets = [sceneReady, document.fonts?.ready || Promise.resolve(), ...[...root.querySelectorAll('img')].map((image) => image.complete ? Promise.resolve() : image.decode?.().catch(() => {}) || new Promise((resolve) => { image.addEventListener('load', resolve, { once: true }); image.addEventListener('error', resolve, { once: true }); }))];
  loading = gsap.to(progress, { value: 88, duration: 1.2, ease: 'power1.out', onUpdate: update });
  const ready = () => { if (completed || timeline) return; clearTimeout(finishTimer); loading?.kill(); loading = gsap.to(progress, { value: 100, duration: .24, ease: 'power1.out', onUpdate: update, onComplete: startTitle }); };
  finishTimer = setTimeout(ready, 2600);
  Promise.allSettled(assets).then(() => { if (completed) return; clearTimeout(finishTimer); if (progress.value < 88) { loading?.kill(); loading = gsap.to(progress, { value: 100, duration: .32, ease: 'power1.out', onUpdate: update, onComplete: startTitle }); } else ready(); });
  return { kill() { cleanup(true); cueTween?.kill(); gsap.set(cue, { clearProps: 'opacity,transform' }); } };
}
