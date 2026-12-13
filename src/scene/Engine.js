import * as THREE from 'three';

export class Engine {
  constructor(canvas, { onFrame, onPerformance } = {}) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x050507, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = .85;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x050507, .035);
    this.camera = new THREE.PerspectiveCamera(53, 1, .1, 160);
    this.onFrame = onFrame;
    this.onPerformance = onPerformance;
    this.quality = 'high';
    this.frame = 0;
    this.last = 0;
    this.elapsed = 0;
    this.started = performance.now();
    this.performanceTime = 0;
    this.performanceFrames = 0;
    this.performanceTotal = 0;
    this.disposed = false;
    this.resize = this.resize.bind(this);
    this.tick = this.tick.bind(this);
    this.visibility = () => { if (document.hidden) this.pause(); else this.start(); };
    this.resizeObserver = 'ResizeObserver' in window ? new ResizeObserver(this.resize) : null;
    this.resizeObserver?.observe(canvas.parentElement || canvas);
    window.addEventListener('resize', this.resize, { passive: true });
    document.addEventListener('visibilitychange', this.visibility);
    this.resize();
  }

  resize() {
    if (this.disposed) return;
    const rect = this.canvas.getBoundingClientRect();
    const width = Math.max(1, rect.width || innerWidth);
    const height = Math.max(1, rect.height || innerHeight);
    this.width = width;
    this.height = height;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.post?.setSize(width, height);
  }

  setPost(post) { this.post = post; this.resize(); }

  setQuality(quality) {
    this.quality = quality;
    const cap = quality === 'high' ? 2 : quality === 'medium' ? 1.25 : .75;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
    this.resize();
  }

  tick(now) {
    this.frame = 0;
    if (this.disposed || document.hidden) return;
    const delta = this.last ? Math.min((now - this.last) / 1000, .15) : 1 / 60;
    const rawDelta = this.last ? now - this.last : 16.67;
    this.last = now;
    this.elapsed += delta;
    this.onFrame?.(delta, this.elapsed);
    if (this.post) this.post.render(delta); else this.renderer.render(this.scene, this.camera);
    if (now - this.started > 1000 && rawDelta < 1000) {
      this.performanceTime += rawDelta;
      this.performanceFrames += 1;
      this.performanceTotal += rawDelta;
      if (this.performanceTime >= 2000 && this.performanceFrames > 3) {
        const average = this.performanceTotal / this.performanceFrames;
        if (average > 24) this.onPerformance?.(average);
        this.performanceTime = this.performanceFrames = this.performanceTotal = 0;
      }
    }
    this.frame = requestAnimationFrame(this.tick);
  }

  start() { if (!this.disposed && !document.hidden && !this.frame) { this.last = 0; this.frame = requestAnimationFrame(this.tick); } }
  pause() { if (this.frame) cancelAnimationFrame(this.frame); this.frame = 0; this.last = 0; }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.pause();
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.resize);
    document.removeEventListener('visibilitychange', this.visibility);
    this.scene.clear();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
