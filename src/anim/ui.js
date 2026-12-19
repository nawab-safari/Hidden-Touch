import { gsap, ScrollTrigger, SplitText, isDev } from './gsap-setup.js';

export function initUIAnimations({ reduced = false, mobile = false, getLenis, getProgress, getCurrent, count = 12 } = {}) {
  const controller = new AbortController();
  const rail = document.querySelector('[data-gsap="progress"]');
  const current = rail?.querySelector('[data-progress-current]');
  const total = rail?.querySelector('[data-progress-total]');
  const nav = document.querySelector('[data-gsap="nav"]');
  const cursor = document.querySelector('[data-gsap="cursor"]');
  const fine = window.matchMedia('(pointer: fine)');
  let split = null;
  let roll = null;
  let index = -1;
  let navTrigger = null;
  let navTween = null;
  let xTo = null;
  let yTo = null;
  let scaleTo = null;
  let cursorVisible = false;
  let markerState = false;
  let debug = null;
  let debugTimer = null;
  let debugVisible = false;

  function setCurrent(value) {
    if (!current || !Number.isInteger(value) || value < 0) return;
    const next = String(value + 1).padStart(3, '0');
    if (index === value && current.textContent === next) return;
    const direction = value >= index ? 1 : -1;
    index = value;
    split?.revert(); split = null; roll?.kill();
    current.textContent = next;
    if (total) total.textContent = String(count).padStart(3, '0');
    if (reduced || mobile) return;
    split = SplitText.create(current, { type: 'chars', mask: 'chars', aria: 'none' });
    roll = gsap.fromTo(split.chars, { yPercent: direction * 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .34, stagger: .04, ease: 'power2.out', clearProps: 'transform,opacity', onComplete: () => { split?.revert(); split = null; } });
  }

  function setProgress(progress) {
    if (!rail || !Number.isFinite(progress)) return;
    rail.style.setProperty('--progress', `${Math.max(0, Math.min(1, progress)) * 100}%`);
  }

  function showNav() { if (!nav || reduced || !nav.classList.contains('is-nav-hidden')) return; nav.classList.remove('is-nav-hidden'); navTween?.kill(); navTween = gsap.to(nav, mobile ? { opacity: 1, duration: .3, clearProps: 'opacity' } : { yPercent: 0, opacity: 1, duration: .35, ease: 'power2.out', clearProps: 'transform,opacity' }); }
  function hideNav() { if (!nav || reduced || nav.classList.contains('is-nav-hidden') || nav.contains(document.activeElement) || document.querySelector('#mobile-nav:not([hidden])')) return; nav.classList.add('is-nav-hidden'); navTween?.kill(); navTween = gsap.to(nav, mobile ? { opacity: 0, duration: .3 } : { yPercent: -110, opacity: .2, duration: .35, ease: 'power2.out' }); }
  if (nav && !reduced) {
    navTrigger = ScrollTrigger.create({ id: 'nav-direction', start: 'top top', end: 'bottom bottom', onUpdate(self) { if (scrollY < 80 || self.direction < 0) showNav(); else if (self.direction > 0) hideNav(); } });
    nav.addEventListener('focusin', showNav, { signal: controller.signal });
  }

  function cursorAllowed() { return Boolean(cursor && fine.matches && !reduced && !mobile); }
  function resetCursor() { cursorVisible = false; cursor?.classList.remove('is-visible', 'is-active', 'is-heading'); document.body.classList.remove('custom-cursor-enabled'); }
  function moveCursor(event) {
    if (!cursorAllowed()) return;
    if (!cursorVisible) { cursorVisible = true; cursor.classList.add('is-visible'); document.body.classList.add('custom-cursor-enabled'); }
    xTo?.(event.clientX); yTo?.(event.clientY);
    const interactive = Boolean(event.target.closest?.('a,button,select,input,label'));
    const heading = Boolean(event.target.closest?.('h1,h2,h3'));
    cursor.classList.toggle('is-active', interactive);
    cursor.classList.toggle('is-heading', heading);
    scaleTo?.(interactive ? 1.55 : 1);
  }
  if (cursor) {
    xTo = gsap.quickTo(cursor, 'x', { duration: .35, ease: 'power3.out' });
    yTo = gsap.quickTo(cursor, 'y', { duration: .35, ease: 'power3.out' });
    scaleTo = gsap.quickTo(cursor, 'scale', { duration: .25, ease: 'power2.out' });
    window.addEventListener('pointermove', moveCursor, { passive: true, signal: controller.signal });
    document.documentElement.addEventListener('pointerleave', resetCursor, { signal: controller.signal });
  }
  fine.addEventListener('change', () => { if (!cursorAllowed()) resetCursor(); }, { signal: controller.signal });

  function toggleMarkers(force) {
    if (!isDev) return false;
    markerState = typeof force === 'boolean' ? force : !markerState;
    document.documentElement.classList.toggle('anim-markers', markerState);
    const button = debug?.querySelector('[data-marker-toggle]'); button?.setAttribute('aria-pressed', String(markerState)); if (button) button.textContent = markerState ? 'Markers: on' : 'Markers: off';
    return markerState;
  }

  function updateDebug() {
    if (!debug || !debugVisible) return;
    const progress = getProgress?.() ?? 0;
    const currentIndex = getCurrent?.() ?? index;
    const velocity = getLenis?.()?.velocity ?? 0;
    debug.querySelector('[data-debug-progress]').textContent = `${Math.round(Math.max(0, Math.min(1, progress)) * 100)}%`;
    debug.querySelector('[data-debug-specimen]').textContent = currentIndex >= 0 ? String(currentIndex + 1).padStart(3, '0') : '—';
    debug.querySelector('[data-debug-velocity]').textContent = `${velocity.toFixed(1)} px/s`;
  }

  if (isDev) {
    debug = document.createElement('aside');
    debug.className = 'anim-debug';
    debug.hidden = true;
    debug.setAttribute('aria-label', 'Animation debug panel');
    debug.innerHTML = '<div><strong>ANIMATION / DEBUG</strong><button type="button" data-debug-close aria-label="Close animation debug">×</button></div><dl><div><dt>Scroll progress</dt><dd data-debug-progress>0%</dd></div><div><dt>Current specimen</dt><dd data-debug-specimen>—</dd></div><div><dt>Lenis velocity</dt><dd data-debug-velocity>0.0 px/s</dd></div></dl><button type="button" data-marker-toggle aria-pressed="false">Markers: off</button><p>Press D to toggle.</p>';
    document.body.append(debug);
    debug.querySelector('[data-debug-close]').addEventListener('click', () => { debugVisible = false; debug.hidden = true; }, { signal: controller.signal });
    debug.querySelector('[data-marker-toggle]').addEventListener('click', () => toggleMarkers(), { signal: controller.signal });
    document.addEventListener('keydown', (event) => { if (event.key.toLowerCase() !== 'd' || event.metaKey || event.ctrlKey || event.altKey || event.target.closest?.('input,textarea,select,[contenteditable]') || document.querySelector('dialog[open]')) return; debugVisible = !debugVisible; debug.hidden = !debugVisible; updateDebug(); }, { signal: controller.signal });
    debugTimer = setInterval(updateDebug, 120);
  }

  return { setCurrent, setProgress, toggleMarkers, kill() { controller.abort(); navTrigger?.kill(); navTween?.kill(); roll?.kill(); split?.revert(); clearInterval(debugTimer); debug?.remove(); resetCursor(); if (cursor) gsap.killTweensOf(cursor); if (nav) { nav.classList.remove('is-nav-hidden'); gsap.set(nav, { clearProps: 'transform,opacity' }); } document.documentElement.classList.remove('anim-markers'); } };
}
