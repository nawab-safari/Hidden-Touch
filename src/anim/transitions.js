import { gsap, ScrollTrigger, Flip } from './gsap-setup.js';

const routeNames = new Set(['home', 'briefing', 'specimens', 'archive']);

function clonePage(page) {
  if (!page) return null;
  const rect = page.getBoundingClientRect();
  const clone = page.cloneNode(true);
  clone.classList.remove('page');
  clone.classList.add('anim-route-exit');
  clone.removeAttribute('data-gsap'); clone.removeAttribute('data-page');
  clone.setAttribute('aria-hidden', 'true');
  clone.inert = true;
  clone.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
  clone.querySelectorAll('[data-gsap]').forEach((element) => element.removeAttribute('data-gsap'));
  clone.querySelectorAll('[data-route]').forEach((element) => element.removeAttribute('data-route'));
  clone.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;min-height:${rect.height}px;pointer-events:none;z-index:3;transform-origin:50% 45vh;`;
  document.body.append(clone);
  return clone;
}

export function initTransitions({ reduced = false, mobile = false } = {}) {
  let previous = null;
  let outgoing = null;
  let currentTween = null;
  let archiveBatch = null;
  let outgoingTween = null;
  const tweens = [];
  const gridStates = new WeakMap();
  const clones = new Set();
  const batched = new WeakSet();
  const controller = new AbortController();

  function capture(next) {
    if (reduced || !routeNames.has(next?.name) || !routeNames.has(previous?.name) || next.name === previous.name) return;
    if (outgoing) { outgoingTween?.kill(); gsap.killTweensOf(outgoing); outgoing.remove(); }
    outgoing = clonePage(document.querySelector('[data-gsap="section"]'));
  }

  function enter(route) {
    previous = route;
    const page = document.querySelector('[data-gsap="section"]');
    if (!page) return;
    currentTween?.kill();
    if (reduced || mobile) { if (outgoing) { const clone = outgoing; outgoingTween = gsap.to(clone, { opacity: 0, duration: .3, onComplete: () => { clone.remove(); if (outgoing === clone) outgoing = null; } }); } currentTween = gsap.fromTo(page, { opacity: .65 }, { opacity: 1, duration: .3, clearProps: 'opacity' }); return; }
    if (outgoing) { const clone = outgoing; outgoingTween = gsap.to(clone, { scale: .92, opacity: 0, filter: 'brightness(.25)', duration: .42, ease: 'power2.in', onComplete: () => { clone.remove(); if (outgoing === clone) outgoing = null; } }); }
    if (routeNames.has(route?.name)) currentTween = gsap.fromTo(page, { scale: .92, opacity: .75, filter: 'blur(8px)' }, { scale: 1, opacity: 1, filter: 'blur(0px)', duration: .68, ease: 'descend', clearProps: 'transform,opacity,filter' });
  }

  function gridBefore(event) {
    const grid = event.detail?.grid;
    if (!grid) return;
    const cards = [...grid.querySelectorAll('[data-flip-id]')];
    if (!cards.length) { gridStates.delete(grid); return; }
    const state = Flip.getState(cards);
    const snapshots = new Map(cards.map((card) => [card.dataset.flipId, { card, rect: card.getBoundingClientRect(), clone: snapshotCard(card) }]));
    gridStates.set(grid, { state, snapshots });
  }

  function snapshotCard(card) {
    const clone = card.cloneNode(true);
    const sourceNodes = [card, ...card.querySelectorAll('*')];
    const cloneNodes = [clone, ...clone.querySelectorAll('*')];
    sourceNodes.forEach((source, index) => { const computed = getComputedStyle(source); const target = cloneNodes[index]; if (!target?.style) return; for (const property of ['display','position','color','background','background-color','border','border-color','border-radius','box-shadow','font','font-size','font-weight','line-height','letter-spacing','text-align','text-transform','padding','margin','gap','width','height','min-height','max-height','overflow','opacity','transform','flex','flex-direction','align-items','justify-content','grid-template-columns','object-fit']) { const value = computed.getPropertyValue(property); if (value) target.style.setProperty(property, value); } });
    clone.classList.remove('specimen-tile', 'link-card');
    clone.classList.add('anim-grid-exit');
    clone.removeAttribute('data-gsap'); clone.removeAttribute('data-flip-id'); clone.setAttribute('aria-hidden', 'true'); clone.inert = true;
    clone.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
    clone.querySelectorAll('[data-gsap],[data-route],[data-anatomy-index],[data-scene-focus]').forEach((element) => { element.removeAttribute('data-gsap'); element.removeAttribute('data-route'); element.removeAttribute('data-anatomy-index'); element.removeAttribute('data-scene-focus'); });
    return clone;
  }

  function cloneExit(snapshot) {
    const { clone, rect } = snapshot;
    if (!rect.width || !rect.height || !clone) return;
    clone.style.setProperty('position', 'fixed'); clone.style.setProperty('left', `${rect.left}px`); clone.style.setProperty('top', `${rect.top}px`); clone.style.setProperty('width', `${rect.width}px`); clone.style.setProperty('height', `${rect.height}px`); clone.style.setProperty('z-index', '4'); clone.style.setProperty('pointer-events', 'none'); clone.style.setProperty('transform', 'none'); clone.style.setProperty('transition', 'none');
    document.body.append(clone); clones.add(clone);
    const vars = { opacity: 0, duration: reduced || mobile ? .3 : .25, ease: 'power1.out', onComplete: () => { clone.remove(); clones.delete(clone); } }; if (!reduced && !mobile) vars.scale = .92; tweens.push(gsap.to(clone, vars));
  }

  function gridAfter(event) {
    const { grid, cards = [], kind } = event.detail || {};
    if (!grid) return;
    const previous = gridStates.get(grid);
    const next = new Map(cards.map((card) => [card.dataset.flipId, card]));
    if (previous) {
      const survivors = [...next.entries()].filter(([id]) => previous.snapshots.has(id)).map(([,card]) => card);
      const entries = [...next.entries()].filter(([id]) => !previous.snapshots.has(id)).map(([,card]) => card);
      for (const [id, snapshot] of previous.snapshots) if (!next.has(id)) cloneExit(snapshot);
      if (survivors.length && !reduced && !mobile) tweens.push(Flip.from(previous.state, { targets: survivors, duration: .55, ease: 'descend', stagger: .035, absolute: false, clearProps: 'transform,opacity' }));
      if (kind === 'archive') survivors.forEach((card) => card.dataset.animGridEntry = 'true');
      if (entries.length) { entries.forEach((card) => card.dataset.animGridEntry = 'true'); if (reduced || mobile) tweens.push(gsap.fromTo(entries, { opacity: .65 }, { opacity: 1, duration: .3, stagger: .05, clearProps: 'opacity' })); else tweens.push(gsap.fromTo(entries, { opacity: .75, scale: .96 }, { opacity: 1, scale: 1, duration: .4, stagger: .05, clearProps: 'transform,opacity' })); }
    }
    if (kind === 'archive') refreshArchive();
    gridStates.delete(grid);
  }

  function refreshArchive() {
    const grid = document.querySelector('[data-gsap="archive-grid"]');
    if (!grid) return;
    const cards = [...grid.querySelectorAll('[data-gsap="archive-card"]')].filter((card) => !batched.has(card) && !card.dataset.animGridEntry);
    if (!cards.length) return;
    if (!reduced && !mobile) grid.style.perspective = '1100px';
    cards.forEach((card) => batched.add(card));
    if (reduced || mobile) { archiveBatch?.forEach?.((trigger) => trigger.kill()); archiveBatch = ScrollTrigger.batch(cards, { start: 'top 92%', once: true, onEnter(batch) { tweens.push(gsap.fromTo(batch, { opacity: .65 }, { opacity: 1, duration: .3, stagger: .04, clearProps: 'opacity' })); } }); return; }
    archiveBatch?.forEach?.((trigger) => trigger.kill());
    archiveBatch = ScrollTrigger.batch(cards, { start: 'top 88%', once: true, onEnter(batch) { tweens.push(gsap.fromTo(batch, { opacity: .75, z: -420, y: 65, rotateX: 12 }, { opacity: 1, z: 0, y: 0, rotateX: 0, duration: .75, stagger: { amount: .8, grid: 'auto', from: 'center' }, ease: 'descend', clearProps: 'transform,opacity' })); } });
  }

  document.addEventListener('descent:grid-before', gridBefore, { signal: controller.signal });
  document.addEventListener('descent:grid-update', gridAfter, { signal: controller.signal });
  return { capture, enter, refreshArchive, resetRoute() { archiveBatch?.forEach?.((trigger) => trigger.kill()); archiveBatch = null; currentTween?.kill(); tweens.splice(0).forEach((tween) => tween.kill()); document.querySelector('[data-gsap="archive-grid"]')?.style.removeProperty('perspective'); }, kill() { controller.abort(); currentTween?.kill(); outgoingTween?.kill(); tweens.splice(0).forEach((tween) => tween.kill()); outgoing?.remove(); clones.forEach((clone) => { gsap.killTweensOf(clone); clone.remove(); }); clones.clear(); archiveBatch?.forEach?.((trigger) => trigger.kill()); } };
}
