export const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, Number.isFinite(value) ? value : min));

export function chamberIndex(progress, count) {
  if (!count) return -1;
  return Math.min(count - 1, Math.max(0, Math.floor(clamp(progress) * count)));
}

export function mapDwellProgress(progress, count, ease = (value) => value) {
  const value = clamp(progress);
  if (!count) return value;
  if (value === 1) return 1;
  const index = Math.min(count - 1, Math.floor(value * count));
  const local = value * count - index;
  return (index + clamp(ease(local))) / count;
}

export function sequenceDistance(count, viewportHeight, mobile = false) {
  return Math.max(1, count) * Math.max(1, viewportHeight) * (mobile ? .72 : 1.2);
}

export function velocityEffects(velocity) {
  const speed = clamp(Math.abs(Number.isFinite(velocity) ? velocity : 0) / 1800);
  return { speed: 1 + speed, bloom: .4 + speed * .28, depth: speed * .22 };
}

export function fogDensity(progress, count) {
  if (!count) return .035;
  const phase = clamp(progress) * count % 1;
  const distance = Math.abs(phase - .5) * 2;
  return .035 + .008 * distance;
}
