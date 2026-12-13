import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const atmosphereShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uGrain: { value: .045 }, uVignette: { value: .32 }, uChromatic: { value: .0015 }, uGlitch: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime; uniform float uGrain; uniform float uVignette; uniform float uChromatic; uniform float uGlitch; varying vec2 vUv;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    void main(){
      vec2 uv=vUv; vec2 center=uv-.5; float edge=smoothstep(.18,.73,length(center));
      float line=step(.985,sin(uv.y*820.+uTime*8.));
      uv.x+=sin(uv.y*110.+uTime*18.)*uGlitch*.012+line*uGlitch*.025;
      vec2 offset=center*edge*uChromatic;
      vec3 color=texture2D(tDiffuse,uv).rgb;
      color.r=texture2D(tDiffuse,uv+offset).r; color.b=texture2D(tDiffuse,uv-offset).b;
      color+=(hash(gl_FragCoord.xy+floor(uTime*8.))-.5)*uGrain;
      color*=1.-edge*uVignette; gl_FragColor=vec4(color,1.);
    }`,
};

export class PostFX {
  constructor(renderer, scene, camera) {
    this.composer = new EffectComposer(renderer);
    this.renderPass = new RenderPass(scene, camera);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .4, .5, .82);
    this.atmosphere = new ShaderPass(atmosphereShader);
    this.output = new OutputPass();
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloom);
    this.composer.addPass(this.atmosphere);
    this.composer.addPass(this.output);
    this.glitch = 0;
    this.glitchEnd = 0;
    this.reduced = false;
  }

  setSize(width, height) { this.composer.setSize(width, height); }
  setQuality(quality) { this.bloom.enabled = quality !== 'low'; this.bloom.strength = quality === 'medium' ? .28 : .4; this.atmosphere.uniforms.uGrain.value = quality === 'low' ? .025 : .045; }
  setReducedMotion(value) { this.reduced = value; if (value) { this.glitch = 0; this.atmosphere.uniforms.uGlitch.value = 0; } }
  triggerGlitch(intensity, durationMs) { if (this.reduced) return; this.glitch = Math.max(0, Math.min(1, intensity)); this.glitchEnd = performance.now() + Math.max(0, durationMs); }
  update(time) { this.atmosphere.uniforms.uTime.value = this.reduced ? 0 : time; if (this.glitch && performance.now() > this.glitchEnd) this.glitch = 0; this.atmosphere.uniforms.uGlitch.value = this.glitch; }
  render(delta) { this.composer.render(delta); }
  dispose() { this.renderPass.dispose(); this.bloom.dispose(); this.atmosphere.dispose(); this.output.dispose(); this.composer.dispose(); }
}
