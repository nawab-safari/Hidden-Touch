import * as THREE from 'three';

const materials = new Map();
export function sharedMaterial(key, factory) {
  if (!materials.has(key)) materials.set(key, factory());
  return materials.get(key);
}
export function clearSharedMaterials() {
  materials.forEach((material) => material.dispose());
  materials.clear();
}
export const riskMaterial = (risk, color) => sharedMaterial(`risk:${risk}`, () => new THREE.LineBasicMaterial({ color, transparent: true, opacity: .35 }));
export const anatomyMaterial = (risk, color) => sharedMaterial(`anatomy:${risk}`, () => new THREE.LineBasicMaterial({ color, transparent: true, opacity: .22 }));
export const burstMaterial = (risk, color) => sharedMaterial(`burst:${risk}`, () => new THREE.PointsMaterial({ color, size: .085, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
