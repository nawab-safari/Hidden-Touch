import * as THREE from 'three';

const states = new Map();
const active = new Set();
let manager;
let textureLoader;

function publish() {
  const total = states.size;
  const loaded = [...states.values()].filter((state) => state === 'loaded').length;
  const failed = [...states.values()].filter((state) => state === 'error').length;
  const progress = total ? (loaded + failed) / total : 0;
  window.dispatchEvent(new CustomEvent('scene:progress', { detail: { loaded, failed, total, progress, pending: active.size } }));
  return progress;
}

export function sceneLoading() {
  if (manager) return { manager, textureLoader };
  manager = new THREE.LoadingManager();
  const itemStart = manager.itemStart.bind(manager), itemEnd = manager.itemEnd.bind(manager), itemError = manager.itemError.bind(manager);
  manager.itemStart = (url) => { if (url) { states.set(url, 'loading'); active.add(url); } itemStart(url); publish(); };
  manager.itemEnd = (url) => { if (url && states.get(url) !== 'error') states.set(url, 'loaded'); active.delete(url); itemEnd(url); publish(); };
  manager.itemError = (url) => { if (url) states.set(url, 'error'); itemError(url); };
  manager.onLoad = () => { active.clear(); publish(); window.dispatchEvent(new CustomEvent('scene:assets-ready')); };
  textureLoader = new THREE.TextureLoader(manager);
  return { manager, textureLoader };
}

export function resetSceneLoading() { states.clear(); active.clear(); manager = null; textureLoader = null; }
