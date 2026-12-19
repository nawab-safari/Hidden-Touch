import * as THREE from 'three';

export const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, Number.isFinite(value) ? value : min));
export const specimenProgress = (index, count) => (index + .5) / Math.max(1, count);

// A symmetric cubic blend has zero slope at each chamber center and unit slope at
// the zone edge. The camera nearly stops at the specimen without a visible seam.
export function dwellProgress(progress, count) {
  const p = clamp(progress);
  if (!count) return p;
  const width = .34 / count;
  const index = Math.min(count - 1, Math.max(0, Math.floor(p * count)));
  const center = specimenProgress(index, count);
  const u = (p - center) / width;
  if (Math.abs(u) >= 1) return p;
  const blend = (1 - u * u) ** 2;
  return center + width * (u + (u ** 3 - u) * blend);
}

export function createTunnelCurve() {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 12), new THREE.Vector3(1.1, -.25, 0),
    new THREE.Vector3(-1.3, -.8, -14), new THREE.Vector3(1.7, -1.4, -29),
    new THREE.Vector3(-1.1, -2.1, -44), new THREE.Vector3(1.4, -2.8, -60),
    new THREE.Vector3(-1.3, -3.4, -76), new THREE.Vector3(.2, -4, -92),
    new THREE.Vector3(1, -4.6, -108), new THREE.Vector3(0, -5, -125),
  ], false, 'catmullrom', .35);
}

export class CameraRig {
  constructor(camera, count = 12) {
    this.camera = camera;
    this.count = count;
    this.curve = createTunnelCurve();
    // The second spline is offset along each tangent, so the look-at leads the
    // camera by a small, smoothly changing distance through every bend.
    this.lookCurve = new THREE.CatmullRomCurve3(this.curve.points.map((point, index) => {
      const tangent = this.curve.getTangentAt(index / (this.curve.points.length - 1));
      return point.clone().addScaledVector(tangent, 2.2);
    }), false, 'catmullrom', .35);
    this.target = 0;
    this.current = 0;
    this.focusIndex = null;
    this.pointer = new THREE.Vector2();
    this.pointerTarget = new THREE.Vector2();
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('reduce-effects');
    this.position = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.lateral = new THREE.Vector3();
    this.sway = new THREE.Vector3();
    this.viewportTarget = null;
    this.viewportDirty = true;
    this.viewport = null;
    this.viewportObserver = 'ResizeObserver' in window ? new ResizeObserver(() => { this.viewportDirty = true; }) : null;
    this.onViewportChange = () => { this.viewportDirty = true; };
    window.addEventListener('resize', this.onViewportChange, { passive: true });
    window.addEventListener('scroll', this.onViewportChange, { passive: true });
    this.onPointer = (event) => { if (event.pointerType === 'touch' || this.reduced) return; this.pointerTarget.set((event.clientX / innerWidth - .5) * 2, (event.clientY / innerHeight - .5) * 2); };
    this.resetPointer = () => this.pointerTarget.set(0, 0);
    window.addEventListener('pointermove', this.onPointer, { passive: true });
    document.documentElement.addEventListener('pointerleave', this.resetPointer);
    this.update(1 / 60, 0);
  }

  setProgress(value) { this.target = clamp(value); this.focusIndex = null; }
  focusSpecimen(index) { if (index < 0 || index >= this.count) return; this.focusIndex = index; this.target = specimenProgress(index, this.count); }
  setReducedMotion(value) { this.reduced = value; if (value) { this.pointerTarget.set(0, 0); this.pointer.set(0, 0); } }
  getProgress() { return this.current; }
  getPathProgress() { return dwellProgress(this.current, this.count); }

  setViewportTarget(element) {
    if (this.viewportTarget) this.viewportObserver?.unobserve(this.viewportTarget);
    this.viewportTarget = element && element.isConnected ? element : null;
    if (this.viewportTarget) this.viewportObserver?.observe(this.viewportTarget);
    this.viewportDirty = true;
    if (!this.viewportTarget) { this.viewport = null; this.camera.clearViewOffset(); this.camera.zoom = 1; this.camera.updateProjectionMatrix(); }
  }

  updateViewport() {
    if (!this.viewportTarget || !this.viewportDirty) return;
    this.viewportDirty = false;
    const rect = this.viewportTarget.getBoundingClientRect();
    const width = window.innerWidth, height = window.innerHeight;
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    if (rect.bottom < 0 || rect.top > height) return;
    this.viewport = { x, y, width: rect.width, height: rect.height };
    this.camera.setViewOffset(width, height, width / 2 - x, height / 2 - y, width, height);
    this.camera.zoom = clamp(Math.min(rect.width / width, rect.height / height) * 1.25, .48, .9);
    this.camera.updateProjectionMatrix();
  }

  update(delta, time) {
    const damping = this.reduced ? .035 : .08;
    const moving=Math.abs(this.target-this.current)>.0001;
    this.current += (this.target - this.current) * (1 - Math.pow(1 - damping, delta * 60));
    const p = this.getPathProgress();
    const cameraP = this.focusIndex !== null ? Math.max(0, p - .042) : Math.max(0, p - .008);
    const center = this.curve.getPointAt(cameraP);
    const tangent = this.curve.getTangentAt(cameraP).normalize();
    this.lateral.crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
    this.pointer.lerp(this.pointerTarget, 1 - Math.pow(.92, delta * 60));
    this.position.copy(center).add(new THREE.Vector3(0, 1.65, 0));
    if (!this.reduced) {
      // 0.2% handheld sway, independent from pointer parallax.
      this.sway.set(Math.sin(time * .23) * .002, Math.cos(time * .19) * .002, 0);
      this.position.add(this.sway);
    }
    this.position.addScaledVector(this.lateral, this.pointer.x * .3);
    this.position.y += -this.pointer.y * .3;
    this.camera.position.copy(this.position);
    this.look.copy(this.lookCurve.getPointAt(Math.min(1, p + .015))).add(new THREE.Vector3(0, 1.45, 0));
    const nearest = Math.max(0, Math.min(this.count - 1, Math.floor(p * this.count)));
    const focus = this.focusIndex !== null ? this.focusIndex : nearest;
    const distance = Math.abs(p - specimenProgress(focus, this.count));
    if (this.focusIndex !== null || distance < .065) {
      const specimenPoint = this.curve.getPointAt(specimenProgress(focus, this.count));
      const specimenTangent = this.curve.getTangentAt(specimenProgress(focus, this.count)).normalize();
      const side = focus % 2 ? -1 : 1;
      const offset = new THREE.Vector3().crossVectors(specimenTangent, new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(side * 2.65);
      specimenPoint.add(offset).add(new THREE.Vector3(0, 1.75, 0));
      this.look.lerp(specimenPoint, this.focusIndex !== null ? .92 : .48);
    }
    this.camera.lookAt(this.look);
    this.updateViewport();
    return moving;
  }

  dispose() { window.removeEventListener('pointermove', this.onPointer); document.documentElement.removeEventListener('pointerleave', this.resetPointer); window.removeEventListener('resize', this.onViewportChange); window.removeEventListener('scroll', this.onViewportChange); this.viewportObserver?.disconnect(); }
}
