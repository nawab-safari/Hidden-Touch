import { gsap, SplitText } from './gsap-setup.js';

const splits = new Set();
const timelines = new Set();
const originals = new Map();
const glitchTargets = new Set();
const glyphs = '!<>-_\/[]{}—=+*^?#01';

function elementOf(element) {
  if (typeof element === 'string') return document.querySelector(element);
  if (element?.length && !element.nodeType) return element[0];
  return element?.nodeType === 1 ? element : null;
}

function track(timeline) { timelines.add(timeline); const previous = timeline.eventCallback('onComplete'); timeline.eventCallback('onComplete', (...args) => { previous?.apply(timeline, args); timelines.delete(timeline); }); return timeline; }

function split(element, type, options = {}) {
  const target = elementOf(element);
  if (!target) return null;
  const instance = SplitText.create(target, { type, mask: options.mask === false ? undefined : type === 'chars' ? 'chars' : type === 'words' ? 'words' : 'lines', charsClass: 'anim-char', wordsClass: 'anim-word', linesClass: 'anim-line', aria: 'auto', ...options.split });
  splits.add(instance);
  return instance;
}

function reveal(element, kind, options = {}) {
  const target = elementOf(element);
  const timeline = gsap.timeline({ paused: options.paused === true, defaults: { ease: options.ease || 'descend' } });
  if (!target) return timeline;
  if (options.reduced) { timeline.fromTo(target, { opacity: .65 }, { opacity: 1, duration: .3, clearProps: 'opacity' }); return track(timeline); }
  const instance = split(target, kind, options);
  const items = instance?.[kind] || [];
  if (!items.length) { timeline.to(target, { opacity: 1, duration: .3 }); return track(timeline); }
  const from = options.mobile ? { opacity: .65 } : { yPercent: options.yPercent ?? 110, opacity: 0 };
  const to = options.mobile ? { opacity: 1, duration: .3, stagger: options.stagger ?? (kind === 'chars' ? .04 : .08), clearProps: 'opacity' } : { yPercent: 0, opacity: 1, duration: options.duration ?? .7, stagger: options.stagger ?? (kind === 'chars' ? .04 : .08), clearProps: 'transform,opacity,filter' };
  if (options.blur && !options.mobile) { from.filter = `blur(${options.blur}px)`; to.filter = 'blur(0px)'; }
  timeline.fromTo(items, from, to, 0);
  timeline.eventCallback('onComplete', () => { if (options.revert !== false) { instance.revert(); splits.delete(instance); } });
  return track(timeline);
}

export function revealChars(element, options = {}) { return reveal(element, 'chars', options); }
export function revealWords(element, options = {}) { return reveal(element, 'words', options); }
export function revealLines(element, options = {}) { return reveal(element, 'lines', options); }

export function scrambleIn(element, options = {}) {
  const target = elementOf(element);
  const timeline = gsap.timeline({ paused: options.paused === true });
  if (!target) return timeline;
  if (options.reduced || options.mobile) { timeline.fromTo(target, { opacity: .65 }, { opacity: 1, duration: .3, clearProps: 'opacity' }); return track(timeline); }
  const original = target.innerHTML;
  originals.set(target, original);
  const text = target.textContent || '';
  const proxy = { progress: 0 };
  timeline.to(proxy, { progress: 1, duration: options.duration ?? .8, ease: 'none', onUpdate: () => {
    const settled = Math.floor(proxy.progress * text.length);
    target.textContent = [...text].map((character, index) => character === ' ' || index < settled ? character : glyphs[Math.floor(Math.random() * glyphs.length)]).join('');
  }, onComplete: () => { target.innerHTML = original; originals.delete(target); } });
  return track(timeline);
}

export function glitchText(element, options = {}) {
  const target = elementOf(element);
  const timeline = gsap.timeline({ paused: options.paused === true, repeat: options.once ? 0 : options.repeat ?? -1, repeatDelay: options.interval ?? 9 });
  if (!target || options.reduced || options.mobile) return timeline;
  glitchTargets.add(target);
  const color = options.color || 'rgba(255,46,77,.75)';
  timeline.to(target, { opacity: .24, x: 2, textShadow: `2px 0 ${color}, -2px 0 rgba(76,215,255,.65)`, duration: .035, ease: 'steps(1)' })
    .to(target, { opacity: 1, x: -1, duration: .045, ease: 'steps(1)' })
    .to(target, { opacity: .55, x: 1, duration: .035, ease: 'steps(1)' })
    .to(target, { opacity: 1, x: 0, textShadow: '0 0 0 transparent', duration: .12, ease: 'power2.out', clearProps: 'x,textShadow' });
  return track(timeline);
}

export function revertText(element) { const target = elementOf(element); if (!target) return; splits.forEach((instance) => { if (instance.elements?.includes(target)) { instance.revert(); splits.delete(instance); } }); }

export function killTextEffects() {
  timelines.forEach((timeline) => timeline.kill());
  timelines.clear();
  originals.forEach((html, target) => { target.innerHTML = html; }); originals.clear();
  glitchTargets.forEach((target) => { target.style.removeProperty('opacity'); target.style.removeProperty('transform'); target.style.removeProperty('text-shadow'); }); glitchTargets.clear();
  splits.forEach((instance) => instance.revert());
  splits.clear();
}
