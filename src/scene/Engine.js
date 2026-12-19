import * as THREE from 'three';

export class Engine {
  constructor(canvas, { onFrame, onPerformance, onContextLost, onContextRestored } = {}) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance', stencil: false, depth: true });
    this.renderer.setClearColor(0x050507, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = .85;
    this.renderer.shadowMap.enabled = false;
    this.renderer.info.autoReset = false;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x050507, .035);
    this.camera = new THREE.PerspectiveCamera(53, 1, .1, 160);
    this.onFrame = onFrame;
    this.onPerformance = onPerformance;
    this.onContextLost = onContextLost;
    this.onContextRestored = onContextRestored;
    this.quality = 'high';
    this.frame = 0;
    this.running = false;
    this.last = 0;
    this.elapsed = 0;
    this.started = performance.now();
    this.performanceTime = 0;
    this.performanceFrames = 0;
    this.performanceTotal = 0;
    this.dirty = true;
    this.activeUntil = performance.now() + 1500;
    this.disposed = false;
    this.contextLost = false;
    this.stats = { fps: 0, frameTime: 0, drawCalls: 0, triangles: 0, textures: 0, geometries: 0, heap: 0 };
    this.resize = this.resize.bind(this);
    this.tick = this.tick.bind(this);
    this.visibility = () => { if (document.hidden) this.pause(); else { this.invalidate(); this.start(); } };
    this.lost = (event) => { event.preventDefault(); this.contextLost = true; this.pause(); this.onContextLost?.(); };
    this.restored = () => { this.contextLost = false; this.dirty = true; this.onContextRestored?.(); this.start(); };
    this.resizeObserver = 'ResizeObserver' in window ? new ResizeObserver(this.resize) : null;
    this.resizeObserver?.observe(canvas.parentElement || canvas);
    window.addEventListener('resize', this.resize, { passive: true });
    document.addEventListener('visibilitychange', this.visibility);
    canvas.addEventListener('webglcontextlost', this.lost);
    canvas.addEventListener('webglcontextrestored', this.restored);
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
    const cap=this.quality==='high'?1.25:this.quality==='medium'?1:.75;
    const ratio=Math.min(window.devicePixelRatio||1,cap);
    if(this.renderer.getPixelRatio()!==ratio){this.renderer.setPixelRatio(ratio);this.post?.setPixelRatio(ratio);}
    this.renderer.setSize(width, height, false);
    this.post?.setSize(width, height);
    this.invalidate();
  }

  setPost(post) { this.post = post; this.resize(); }
  wake() { this.activeUntil=performance.now()+1200; this.invalidate(); }
  invalidate() { this.dirty = true; if (this.running && !this.disposed && !this.frame && !document.hidden && !this.contextLost) this.frame = requestAnimationFrame(this.tick); }
  setQuality(quality) {
    this.quality = quality;
    this.performanceTime=this.performanceFrames=this.performanceTotal=0;
    const cap = quality === 'high' ? 1.25 : quality === 'medium' ? 1 : .75;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
    this.post?.setQuality(quality);
    this.invalidate();
  }

  tick(now) {
    this.frame = 0;
    if (this.disposed || document.hidden || this.contextLost) return;
    const delta = this.last ? Math.min((now - this.last) / 1000, .15) : 1 / 60;
    const rawDelta = this.last ? now - this.last : 16.67;
    this.last = now;
    this.elapsed += delta;
    const active = this.onFrame?.(delta, this.elapsed);
    if (this.dirty || active !== false) {
      this.renderer.info.reset();
      if (this.post) this.post.render(delta); else this.renderer.render(this.scene, this.camera);
      const info = this.renderer.info;
      this.stats = { fps: rawDelta ? Math.min(240, 1000 / rawDelta) : 0, frameTime: rawDelta, drawCalls: info.render.calls, triangles: info.render.triangles, textures: info.memory.textures, geometries: info.memory.geometries, heap: performance.memory?.usedJSHeapSize || 0 };
      this.dirty = false;
    }
    if (now - this.started > 1000 && rawDelta < 5000 && active !== false) {
      this.performanceTime += rawDelta;
      this.performanceFrames += 1;
      this.performanceTotal += rawDelta;
      if (this.performanceTime >= 1500 && this.performanceFrames > 2) {
        const average = this.performanceTotal / this.performanceFrames;
        if (average > 28) this.onPerformance?.(average);
        this.performanceTime = this.performanceFrames = this.performanceTotal = 0;
      }
    }
    if (active !== false && !document.hidden) this.frame = requestAnimationFrame(this.tick);
    else this.last = 0;
  }

  start() { this.running=true; if (!this.disposed && !document.hidden && !this.contextLost && !this.frame) { this.last = 0; this.frame = requestAnimationFrame(this.tick); } }
  pause() { this.running=false; if (this.frame) cancelAnimationFrame(this.frame); this.frame = 0; this.last = 0; }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.pause();
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.resize);
    document.removeEventListener('visibilitychange', this.visibility);
    this.canvas.removeEventListener('webglcontextlost', this.lost);
    this.canvas.removeEventListener('webglcontextrestored', this.restored);
    this.scene.clear();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
