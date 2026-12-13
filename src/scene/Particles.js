import * as THREE from 'three';

const vertex = `
  attribute float aSeed; attribute float aSize; uniform float uTime; uniform float uSpeed; uniform float uScale; uniform float uEmbers;
  varying float vAlpha; varying float vSeed; varying float vFade;
  vec3 curl(vec3 p){ return vec3(sin(p.y*.8+sin(p.z*.7)),cos(p.z*.7+sin(p.x*.6)),sin(p.x*.6+cos(p.y*.8))); }
  void main(){ vSeed=aSeed; vec3 p=position; p+=curl(p*.8+uTime*.09*uSpeed)*.42; p.y+=sin(uTime*.18*uSpeed+aSeed*20.)*.3; if(uEmbers>.5) p.y=mod(p.y+uTime*uSpeed*.3,3.)-1.5; vFade=uEmbers>.5?1.-smoothstep(1.,1.5,p.y):1.; vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=aSize*uScale*(260./max(1.,-mv.z)); vAlpha=.28+.5*(.5+.5*sin(aSeed*30.+uTime*.3)); }
`;
const fragment = `uniform vec3 uColor; uniform float uDensity; varying float vAlpha; varying float vSeed; varying float vFade; void main(){float d=length(gl_PointCoord-.5); if(d>.5) discard; float a=smoothstep(.5,.04,d)*vAlpha*uDensity*vFade; gl_FragColor=vec4(uColor,a);}`;

function points(count, color, size, seed, embers = false) {
  const positions = new Float32Array(count * 3), seeds = new Float32Array(count), sizes = new Float32Array(count);
  let state = seed;
  const random = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
  for (let i = 0; i < count; i++) { positions[i*3] = (random()-.5)*(embers?3:15); positions[i*3+1] = random()*(embers?3:7)-1.5; positions[i*3+2] = embers?(random()-.5)*3:-random()*125+10; seeds[i] = random(); sizes[i] = size*(.45+random()*1.1); }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  const material = new THREE.ShaderMaterial({ uniforms: { uTime:{value:0},uSpeed:{value:1},uScale:{value:1},uDensity:{value:1},uEmbers:{value:embers?1:0},uColor:{value:new THREE.Color(color)} }, vertexShader: vertex, fragmentShader: fragment, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending });
  if (embers) material.uniforms.uSpeed.value = .65;
  const mesh = new THREE.Points(geometry, material); mesh.frustumCulled = false; mesh.userData.embers = embers; return mesh;
}

export class Particles {
  constructor(scene) {
    this.scene = scene;
    this.dust = points(4200, 0x9eb6d0, .075, 17);
    this.embers = points(180, 0xff3453, .12, 71, true);
    scene.add(this.dust, this.embers);
    this.density = 1;
    this.speed = 1;
    this.reduced = false;
  }
  setQuality(quality) { const count = quality === 'high' ? 4200 : quality === 'medium' ? 2600 : 1200; this.dust.geometry.setDrawRange(0, count); this.embers.geometry.setDrawRange(0, quality === 'low' ? 45 : quality === 'medium' ? 100 : 180); this.dust.material.uniforms.uScale.value = quality === 'low' ? .8 : 1; }
  setDensity(value) { this.density = THREE.MathUtils.clamp(value, 0, 1); this.dust.material.uniforms.uDensity.value = this.density; this.embers.material.uniforms.uDensity.value = this.density; }
  setSpeed(value) { this.speed = THREE.MathUtils.clamp(value, 0, 2); this.dust.material.uniforms.uSpeed.value = this.speed; this.embers.material.uniforms.uSpeed.value = this.speed * .65; }
  setReducedMotion(value) { this.reduced = value; this.embers.visible = !value; this.setSpeed(value ? .25 : 1); }
  update(time,anchor) { this.dust.material.uniforms.uTime.value = time; this.embers.material.uniforms.uTime.value = time; if(anchor)this.embers.position.copy(anchor); }
  dispose() { for (const mesh of [this.dust,this.embers]) { this.scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); } }
}
