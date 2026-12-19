const key = 'descent:reduce-effects';
const media = window.matchMedia('(prefers-reduced-motion: reduce)');
let preference = null;
try { const stored = localStorage.getItem(key); if (stored === 'true' || stored === 'false') preference = stored === 'true'; } catch { /* Storage may be disabled. */ }

export function reducedEffects() { return preference ?? media.matches; }
export function preferenceValue() { return preference; }
export function setReducedEffects(value) {
  preference = value;
  try { localStorage.setItem(key, String(value)); } catch { /* Preference still applies for this page. */ }
  applyPreference();
}
export function applyPreference() {
  const value = reducedEffects();
  document.documentElement.classList.toggle('reduce-effects', value);
  document.querySelector('#effects-toggle')?.setAttribute('aria-pressed', String(value));
  const button = document.querySelector('#effects-toggle');
  if (button) button.querySelector('span').textContent = value ? 'Effects reduced' : 'Reduce effects';
  window.dispatchEvent(new CustomEvent('descent:effects', { detail: { reduced: value } }));
}
media.addEventListener('change', () => applyPreference());
applyPreference();
