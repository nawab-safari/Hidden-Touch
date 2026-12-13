import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const AtmosphereShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, grain: { value: .045 }, vignette: { value: .34 }, aberration: { value: .0018 } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float time;
    uniform float grain;
    uniform float vignette;
    uniform float aberration;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
    void main() {
      vec2 center = vUv - 0.5;
      float edge = smoothstep(0.18, 0.73, length(center));
      vec2 offset = center * edge * aberration;
      vec3 color = texture2D(tDiffuse, vUv).rgb;
      color.r = texture2D(tDiffuse, vUv + offset).r;
      color.b = texture2D(tDiffuse, vUv - offset).b;
      float noise = (hash(gl_FragCoord.xy + floor(time * 9.0)) - 0.5) * grain;
      color += noise;
      float light = max(max(color.r, color.g), color.b);
      float alpha = clamp(max(light * 2.1, edge * vignette), 0.0, 0.9);
      color *= 1.0 - edge * 0.22;
      gl_FragColor = vec4(color, alpha);
    }
  `,
};

function dustTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const context = canvas.getContext('2d');
  if (!context) return null;
  const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(.22, 'rgba(255,255,255,.75)');
  gradient.addColorStop(.55, 'rgba(255,255,255,.2)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(canvas);
}

function surfaceTexture(kind) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  if (!context) return null;
  const pixels = context.createImageData(64, 64);
  let state = kind === 'rust' ? 73 : 19;
  for (let index = 0; index < pixels.data.length; index += 4) {
    state = (state * 1664525 + 1013904223) >>> 0;
    const noise = (state / 4294967296) * 48;
    const base = kind === 'rust' ? [51, 24, 28] : [25, 28, 34];
    pixels.data[index] = base[0] + noise;
    pixels.data[index + 1] = base[1] + noise * .55;
    pixels.data[index + 2] = base[2] + noise * .45;
    pixels.data[index + 3] = 255;
  }
  context.putImageData(pixels, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  return texture;
}

function makeParticles(count, color, size, opacity, map, seed) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  let state = seed;
  const random = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
  for (let index = 0; index < count; index++) {
    positions[index * 3] = (random() - .5) * 28;
    positions[index * 3 + 1] = (random() - .5) * 13;
    positions[index * 3 + 2] = -random() * 26 + 3;
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({ color, size, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map, fog: true });
  return new THREE.Points(geometry, material);
}

/**
 * Creates a transparent, perspective-aware atmosphere. The caller owns the host element.
 * No remote textures, requests, or external services are used.
 */
export function createAtmosphere(host, { reducedMotion = false, density = .035 } = {}) {
  if (!host) throw new Error('An atmosphere host is required.');
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' });
  renderer.setClearColor(0x050507, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050507, density);
  const camera = new THREE.PerspectiveCamera(52, 1, .1, 75);
  camera.position.set(0, 0, 9);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .19, .45, .82);
  composer.addPass(bloom);
  const atmospherePass = new ShaderPass(AtmosphereShader);
  composer.addPass(atmospherePass);

  const texture = dustTexture();
  const concreteMap = surfaceTexture('concrete');
  const rustMap = surfaceTexture('rust');
  const concrete = new THREE.MeshStandardMaterial({ color: 0x333743, map: concreteMap, roughness: .34, metalness: .12, transparent: true, opacity: .045, depthWrite: false });
  const rust = new THREE.MeshStandardMaterial({ color: 0x6a2734, map: rustMap, roughness: .83, metalness: .68, transparent: true, opacity: .09, depthWrite: false });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x11141d, roughness: .13, metalness: .25, clearcoat: 1, clearcoatRoughness: .18, transparent: true, opacity: .025, depthWrite: false });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(32, 32), concrete);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -3.1, -8);
  const portalFrame = new THREE.Mesh(new THREE.TorusGeometry(3.3, .025, 5, 8), rust);
  portalFrame.rotation.z = Math.PI / 8;
  portalFrame.position.set(3.1, .1, -7);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 5.2), glass);
  pane.position.set(3.1, .1, -7.2);
  const ambient = new THREE.AmbientLight(0x62728c, .35);
  const redLight = new THREE.PointLight(0xff2e4d, .8, 15, 2);
  redLight.position.set(4, 1, -3);
  scene.add(floor, portalFrame, pane, ambient, redLight);
  const dust = makeParticles(260, 0x9da9bd, .095, .28, texture, 11);
  const embers = makeParticles(32, 0xff3b58, .11, .62, texture, 37);
  scene.add(dust, embers);

  let width = 0;
  let height = 0;
  let frame = 0;
  let last = 0;
  let clock = 0;
  let isReduced = reducedMotion;
  let inView = true;
  let disposed = false;
  let pointerX = 0;
  let pointerY = 0;
  let pointerTargetX = 0;
  let pointerTargetY = 0;

  function resize() {
    if (disposed) return;
    const rect = host.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    composer.setSize(width, height);
    if (isReduced) renderOnce();
  }

  function renderOnce() { if (!disposed) composer.render(); }

  function tick(now) {
    frame = 0;
    if (disposed || isReduced || !inView || document.hidden) return;
    const delta = Math.min((now - (last || now)) / 1000, .05);
    last = now;
    clock += delta;
    pointerX += (pointerTargetX - pointerX) * .025;
    pointerY += (pointerTargetY - pointerY) * .025;
    camera.position.x = pointerX * .26;
    camera.position.y = -pointerY * .18;
    camera.lookAt(0, 0, -4);
    dust.rotation.z = Math.sin(clock * .045) * .035;
    dust.position.y = Math.sin(clock * .13) * .18;
    embers.position.y = Math.sin(clock * .19) * .28;
    embers.rotation.z = -clock * .006;
    atmospherePass.uniforms.time.value = clock;
    composer.render();
    frame = requestAnimationFrame(tick);
  }

  function start() {
    if (!disposed && !isReduced && inView && !document.hidden && !frame) { last = 0; frame = requestAnimationFrame(tick); }
  }
  function pause() { if (frame) cancelAnimationFrame(frame); frame = 0; }
  function pointer(event) {
    if (isReduced || !width || !height) return;
    const bounds = host.getBoundingClientRect();
    pointerTargetX = ((event.clientX - bounds.left) / width - .5) * 2;
    pointerTargetY = ((event.clientY - bounds.top) / height - .5) * 2;
  }
  function resetPointer() { pointerTargetX = 0; pointerTargetY = 0; }
  function setReducedMotion(value) {
    isReduced = value;
    dust.visible = !value;
    embers.visible = !value;
    atmospherePass.uniforms.grain.value = value ? 0 : .045;
    atmospherePass.uniforms.aberration.value = value ? 0 : .0018;
    if (value) { pause(); camera.position.set(0, 0, 9); camera.lookAt(0, 0, -4); renderOnce(); }
    else start();
  }
  function visibility() { if (document.hidden) pause(); else start(); }

  const resizeObserver = 'ResizeObserver' in window ? new ResizeObserver(resize) : null;
  resizeObserver?.observe(host);
  const intersection = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    inView = entries[0].isIntersecting;
    if (inView) start(); else pause();
  }, { rootMargin: '60px' }) : null;
  intersection?.observe(host);
  window.addEventListener('resize', resize);
  host.parentElement?.addEventListener('pointermove', pointer, { passive: true });
  host.parentElement?.addEventListener('pointerleave', resetPointer, { passive: true });
  document.addEventListener('visibilitychange', visibility);
  resize();
  setReducedMotion(isReduced);
  if (!isReduced) start();

  return {
    start, pause, setReducedMotion,
    dispose() {
      if (disposed) return;
      disposed = true;
      pause();
      resizeObserver?.disconnect();
      intersection?.disconnect();
      window.removeEventListener('resize', resize);
      host.parentElement?.removeEventListener('pointermove', pointer);
      host.parentElement?.removeEventListener('pointerleave', resetPointer);
      document.removeEventListener('visibilitychange', visibility);
      dust.geometry.dispose(); dust.material.dispose();
      embers.geometry.dispose(); embers.material.dispose();
      texture?.dispose();
      concreteMap?.dispose(); rustMap?.dispose();
      floor.geometry.dispose(); portalFrame.geometry.dispose(); pane.geometry.dispose();
      concrete.dispose(); rust.dispose(); glass.dispose();
      bloom.dispose();
      atmospherePass.dispose?.();
      composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
