import { gsap, ScrollTrigger, Flip } from './gsap-setup.js';
import { revealLines } from './text.js';

export function initSpecimensAnimation({ scene, reduced = false, mobile = false, lock, unlock, onActive } = {}) {
  const grid = document.querySelector('[data-gsap="sequence"]');
  const dialog = document.querySelector('[data-gsap="modal"]');
  const controller = new AbortController();
  const triggers = [];
  const tweens = [];
  const riskTweens = new Map();
  const killTween = (tween) => { tween?.scrollTrigger?.kill(); tween?.kill(); };
  let cards = [...(grid?.querySelectorAll('[data-gsap="specimen"]') || [])];
  let modalFlip = null;
  let modalTimeline = null;
  let currentModal = null;
  let activeIndex = -1;
  let state = null;
  const indexOf = (card) => Number(card?.dataset.specimen) - 1;
  const risk = (card) => card?.dataset.risk || '';

  function eventFor(card, type, source = 'dom') {
    if (!card) return;
    window.dispatchEvent(new CustomEvent(`specimen:${type}`, { detail: { index: indexOf(card), id: card.dataset.specimen, source } }));
  }

  function setActive(card) {
    if (!card) return;
    const index = indexOf(card);
    if (index === activeIndex) return;
    if (activeIndex >= 0) {
      const previous = cards.find((item) => indexOf(item) === activeIndex);
      previous?.classList.remove('is-scene-active');
      previous?.style.removeProperty('will-change');
      scene?.setSpecimenState?.(activeIndex, 'dormant');
      riskTweens.get(previous)?.pause();
      eventFor(previous, 'leave');
    }
    activeIndex = index;
    card.classList.add('is-scene-active');
    if (!reduced && !mobile) card.style.willChange = 'transform,opacity';
    riskTweens.get(card)?.play();
    scene?.setSpecimenState?.(index, 'active');
    eventFor(card, 'enter');
    onActive?.(index);
  }

  function resetCard(card) {
    if (!card) return;
    card.classList.remove('is-scene-active', 'is-dormant', 'is-time-slip');
    card.style.removeProperty('will-change');
    card.style.removeProperty('perspective');
    card.style.removeProperty('border-color');
    card.style.removeProperty('text-shadow');
    const count = card.querySelector('[data-gsap="specimen-index"]'); if (count) count.textContent = card.dataset.specimen;
  }

  function animateCard(card, index) {
    if (!card) return;
    const side = index % 2 ? -1 : 1;
    const badge = card.querySelector('[data-gsap="specimen-badge"]');
    const count = card.querySelector('[data-gsap="specimen-index"]');
    const flags = [...card.querySelectorAll('[data-gsap="specimen-flags"] li')];
    const image = card.querySelector('[data-gsap="specimen-image"] img');
    const enter = gsap.timeline({ paused: true, defaults: { ease: 'descend' } });
    const leave = gsap.timeline({ paused: true, defaults: { ease: 'power1.out' } });

    if (reduced || mobile) {
      enter.fromTo(card, { opacity: .65 }, { opacity: 1, duration: .3, clearProps: 'opacity' });
      if (flags.length) enter.fromTo(flags, { opacity: .65 }, { opacity: 1, duration: .3, stagger: .08, clearProps: 'opacity' }, 0);
      leave.to(card, { opacity: .25, duration: .3 });
    } else {
      enter.fromTo(card, { x: side * 75, z: -200, rotateY: 18 * side, opacity: .05 }, { x: 0, z: 0, rotateY: 0, opacity: 1, duration: .75, clearProps: 'transform,opacity' }, 0);
      if (count) { const counter = { value: 0 }; enter.fromTo(count, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .5, clearProps: 'transform,opacity' }, .06); enter.to(counter, { value: index + 1, duration: .5, ease: 'none', onUpdate: () => { count.textContent = String(Math.round(counter.value)).padStart(3, '0'); } }, .06); }
      if (badge) {
        enter.call(() => badge.classList.add('is-badge-ring'), [], .1);
        enter.call(() => badge.classList.remove('is-badge-ring'), [], .8);
        enter.fromTo(badge, { scale: 1.6, opacity: .1 }, { scale: 1, opacity: 1, duration: .55, ease: 'back.out(1.5)', clearProps: 'transform,opacity' }, .1);
        enter.to(badge, { x: 2, duration: .04, repeat: 3, yoyo: true, ease: 'steps(1)' }, .38);
        enter.to(badge, { x: 0, duration: .08, clearProps: 'transform' }, .54);
      }
      if (flags.length) {
        enter.call(() => flags.forEach((flag) => flag.classList.add('is-flag-wipe')), [], .22);
        enter.call(() => flags.forEach((flag) => flag.classList.remove('is-flag-wipe')), [], .85);
        enter.fromTo(flags, { clipPath: 'inset(0 100% 0 0)', opacity: .1 }, { clipPath: 'inset(0 0% 0 0)', opacity: 1, duration: .45, stagger: .08, clearProps: 'clip-path,opacity' }, .22);
      }
      if (image) {
        enter.fromTo(image, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: .65, clearProps: 'clip-path' }, .12);
        const parallax = gsap.fromTo(image, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: .6, invalidateOnRefresh: true } });
        tweens.push(parallax);
      }
      leave.to(card, { z: -130, opacity: .25, duration: .55, filter: 'blur(6px)' });
      if (risk(card) === 'harmful') {
        const pulse = gsap.timeline({ repeat: -1, repeatDelay: 11, delay: 3, paused: true });
        pulse.to(card, { borderColor: 'rgba(255,46,77,.75)', textShadow: '0 0 9px rgba(255,46,77,.6)', duration: .08 })
          .to(card, { borderColor: 'rgba(255,46,77,.2)', textShadow: '0 0 0 transparent', duration: .08 })
          .to(card, { borderColor: 'rgba(255,46,77,.65)', textShadow: '0 0 6px rgba(255,46,77,.5)', duration: .08 })
          .to(card, { borderColor: 'rgba(255,46,77,.2)', textShadow: '0 0 0 transparent', duration: .3 });
        tweens.push(pulse); riskTweens.set(card, pulse);
      }
      if (risk(card) === 'suspicious') {
        const pulse = gsap.to(card, { borderColor: 'rgba(255,181,71,.55)', duration: 1.5, yoyo: true, repeat: -1, ease: 'sine.inOut', paused: true });
        tweens.push(pulse); riskTweens.set(card, pulse);
      }
    }
    if (risk(card) === 'verified-safe') gsap.set(card, { borderColor: 'rgba(87,221,164,.52)' });
    enter.eventCallback('onComplete', () => { if (index !== activeIndex) card.style.removeProperty('will-change'); });
    leave.eventCallback('onComplete', () => card.style.removeProperty('will-change'));
    triggers.push(ScrollTrigger.create({ id: `specimen-enter-${index}`, trigger: card, start: 'top 70%', onEnter: () => { card.classList.remove('is-dormant'); setActive(card); if (!reduced && !mobile) card.style.willChange = 'transform,opacity'; enter.restart(); }, onEnterBack: () => { card.classList.remove('is-dormant'); setActive(card); if (!reduced && !mobile) card.style.willChange = 'transform,opacity'; enter.restart(); } }));
    triggers.push(ScrollTrigger.create({ id: `specimen-leave-${index}`, trigger: card, start: 'bottom 30%', onLeave: () => { card.classList.add('is-dormant'); scene?.setSpecimenState?.(index, 'dormant'); if (index === activeIndex) eventFor(card, 'leave'); leave.restart(); }, onEnterBack: () => { card.classList.remove('is-dormant'); leave.reverse(); } }));
    tweens.push(enter, leave);
  }

  function focusables(element) { return [...element.querySelectorAll('button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter((node) => !node.disabled && node.getClientRects().length); }
  function trap(event) {
    if (!dialog?.open || event.key !== 'Tab') return;
    const items = focusables(dialog), first = items[0], last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }

  function captureModal(event) {
    const trigger = event.detail?.trigger;
    const card = trigger?.closest?.('[data-gsap="specimen"]') || trigger?.closest?.('[data-gsap="specimen-detail"]') || cards.find((item) => indexOf(item) === event.detail?.index);
    if (card) state = Flip.getState(card, { props: 'borderRadius,backgroundColor' });
  }

  function openModal(event) {
    if (!dialog || !dialog.open || currentModal) return;
    const index = event.detail?.index, trigger = event.detail?.trigger;
    const card = trigger?.closest?.('[data-gsap="specimen"]') || trigger?.closest?.('[data-gsap="specimen-detail"]') || cards.find((item) => indexOf(item) === index);
    if (card && !state) state = Flip.getState(card, { props: 'borderRadius,backgroundColor' });
    if (card && dialog) dialog.dataset.flipId = card.dataset.flipId;
    currentModal = { index, trigger, card };
    if (card?.dataset.specimen) setActive(card);
    lock?.('modal');
    if (index >= 0) scene?.setSpecimenState?.(index, 'inspected');
    if (card && !reduced && !mobile && state) modalFlip = Flip.from(state, { targets: dialog, duration: .62, ease: 'descend', absolute: false, scale: true, onComplete: () => dialog.style.removeProperty('will-change') });
    const parts = [...dialog.querySelectorAll('[data-gsap^="modal-"]')];
    modalTimeline = gsap.timeline();
    if (reduced || mobile) modalTimeline.fromTo(parts, { opacity: .65 }, { opacity: 1, duration: .3, stagger: .05, clearProps: 'opacity' });
    else modalTimeline.fromTo(parts, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .42, stagger: .12, clearProps: 'transform,opacity' }, .15);
    dialog.querySelector('.dialog-close')?.focus({ preventScroll: true });
  }

  function finishClose(current) {
    if (!current) return;
    currentModal = null;
    modalFlip?.kill(); modalTimeline?.kill();
    if (current.index >= 0) scene?.setSpecimenState?.(current.index, 'active');
    dialog?.close();
    gsap.set(dialog, { clearProps: 'all' });
    dialog?.removeAttribute('data-flip-id');
    state = null;
    unlock?.('modal');
    if (current.trigger?.isConnected) current.trigger.focus({ preventScroll: true });
  }

  function closeModal(event) {
    if (!dialog || !currentModal) return;
    event?.preventDefault?.();
    const current = currentModal;
    if (event?.detail?.immediate || reduced || mobile || !current.card || !current.card.isConnected) { finishClose(current); return; }
    const vars = Flip.fit(dialog, current.card, { getVars: true, scale: true, absolute: false });
    modalTimeline?.kill(); modalFlip?.kill();
    modalFlip = gsap.to(dialog, { ...vars, duration: .48, ease: 'descend', onComplete: () => finishClose(current) });
  }

  document.addEventListener('descent:modal-before-open', captureModal, { signal: controller.signal });
  document.addEventListener('descent:modal-open', openModal, { signal: controller.signal });
  document.addEventListener('descent:modal-close', closeModal, { signal: controller.signal });
  document.addEventListener('keydown', trap, { signal: controller.signal });

  function refreshCards() {
    const previous = activeIndex;
    triggers.splice(0).forEach((trigger) => trigger.kill());
    tweens.splice(0).forEach(killTween);
    riskTweens.clear(); cards.forEach(resetCard);
    cards = [...(grid?.querySelectorAll('[data-gsap="specimen"]') || [])];
    activeIndex = -1;
    cards.forEach((card) => { if (!reduced && !mobile) card.parentElement.style.perspective = '1100px'; animateCard(card, indexOf(card)); });
    const selected = cards.find((card) => indexOf(card) === previous) || cards[0];
    if (selected && (reduced || previous >= 0)) setActive(selected);
  }
  if (grid) grid.addEventListener('descent:grid-update', refreshCards, { signal: controller.signal });
  refreshCards();

  const detail = document.querySelector('[data-gsap="specimen-detail"]');
  if (detail && !reduced && !mobile) {
    revealLines(detail.querySelector('.detail-copy h2'), { reduced, mobile });
    tweens.push(gsap.fromTo(detail.querySelectorAll('.detail-copy ul li'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .45, stagger: .08, clearProps: 'transform,opacity' }));
  }

  return { setActive(index) { setActive(cards.find((card) => indexOf(card) === index)); }, kill() { controller.abort(); triggers.forEach((trigger) => trigger.kill()); tweens.forEach(killTween); modalFlip?.kill(); modalTimeline?.kill(); if (dialog?.open) dialog.close(); gsap.set(dialog, { clearProps: 'all' }); dialog?.removeAttribute('data-flip-id'); unlock?.('modal'); cards.forEach(resetCard); grid?.style.removeProperty('perspective'); } };
}
