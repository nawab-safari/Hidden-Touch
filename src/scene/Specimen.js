import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sharedMaterial, riskMaterial, anatomyMaterial, burstMaterial } from './materials.js';

export const riskColors = { harmful: 0xff2e4d, suspicious: 0xffb020, 'verified-safe': 0x2effc4 };
const geometries = new Map();
const geometry = (key, factory) => { if (!geometries.has(key)) geometries.set(key,factory()); return geometries.get(key); };
const slabGeometry = () => geometry('slab',()=>new THREE.BoxGeometry(2.05,3.15,.22));
const screenGeometry = () => geometry('screen',()=>new THREE.PlaneGeometry(1.65,2.42));
const edgeGeometry = () => geometry('edge',()=>new THREE.EdgesGeometry(slabGeometry()));
const burstGeometry = () => geometry('burst',()=>{ const positions=new Float32Array(42*3); for(let i=0;i<42;i++){const a=i*2.399; const r=.3+(i%7)*.11; positions[i*3]=Math.cos(a)*r; positions[i*3+1]=Math.sin(a)*r; positions[i*3+2]=(i%5-.5)*.35;} const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(positions,3));return g; });

const placeholders = new Map();
function placeholder(color) {
  if (placeholders.has(color)) return placeholders.get(color);
  const canvas=document.createElement('canvas'); canvas.width=256; canvas.height=384; const context=canvas.getContext('2d');
  context.fillStyle='#070b11'; context.fillRect(0,0,256,384); context.strokeStyle=`#${color.toString(16).padStart(6,'0')}`; context.globalAlpha=.3;
  for(let i=0;i<14;i++){context.beginPath();context.moveTo(12+i*17,30+Math.sin(i)*18);context.lineTo(230-i*5,340-i*9);context.stroke();}
  context.globalAlpha=.8; context.strokeRect(20,20,216,344); const map=new THREE.CanvasTexture(canvas); map.colorSpace=THREE.SRGBColorSpace; placeholders.set(color,map); return map;
}

const screenShader = {
  uniforms:{uMap:{value:null},uTime:{value:0},uGlitch:{value:0},uOpacity:{value:.8},uColor:{value:new THREE.Color()}},
  vertexShader:`varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D uMap; uniform float uTime; uniform float uGlitch; uniform float uOpacity; uniform vec3 uColor; varying vec2 vUv; void main(){vec2 uv=vUv; uv.x+=sin(uv.y*65.+uTime*3.)*.002+sin(uv.y*190.+uTime*15.)*uGlitch*.012; vec3 color=texture2D(uMap,uv).rgb; float scan=.92+.08*sin(uv.y*700.); color*=scan*1.65; color=mix(color,color+uColor*.12,.3); gl_FragColor=vec4(color,uOpacity);}`,
};

function mesh(key, factory, material, position=[0,0,0], rotation=[0,0,0]) { const object=new THREE.Mesh(geometry(key,factory),material); object.position.set(...position); object.rotation.set(...rotation); return object; }

function accent(category, material) {
  const group=new THREE.Group();
  if(category==='Phishing Clone') { const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(-.4,.6,0),new THREE.Vector3(-.7,.2,0),new THREE.Vector3(-.5,-.3,0),new THREE.Vector3(.1,-.5,0),new THREE.Vector3(.45,-.15,0),new THREE.Vector3(.3,.2,0)]); group.add(new THREE.Mesh(geometry('hook',()=>new THREE.TubeGeometry(curve,28,.045,6,false)),material)); }
  else if(category==='Scam Marketplace') { group.add(mesh('crate',()=>new THREE.BoxGeometry(.75,.6,.55),material)); group.add(mesh('crate-fragment',()=>new THREE.BoxGeometry(.25,.12,.12),material,[.48,.25,.1],[0,0,.6])); group.add(mesh('crate-fragment',()=>new THREE.BoxGeometry(.25,.12,.12),material,[-.42,-.35,.1],[0,0,-.6])); }
  else if(category==='Malware Host') { group.add(mesh('virus',()=>new THREE.IcosahedronGeometry(.4,0),material)); for(let i=0;i<8;i++){const a=i*Math.PI/4;group.add(mesh('spike',()=>new THREE.ConeGeometry(.08,.34,4),material,[Math.cos(a)*.48,Math.sin(a)*.48,0],[0,0,a-Math.PI/2]));} }
  else if(category==='Seized Site') { for(let i=0;i<3;i++) group.add(mesh('chain',()=>new THREE.TorusGeometry(.17,.04,6,14),material,[i*.18-.18,.43-i*.12,0],[0,i%2?Math.PI/2:0,.3])); group.add(mesh('lock',()=>new THREE.BoxGeometry(.32,.34,.18),material,[0,-.15,0])); group.add(mesh('shackle',()=>new THREE.TorusGeometry(.18,.04,6,14,Math.PI),material,[0,.1,0])); }
  else if(category==='Credential Harvester') { group.add(mesh('key-ring',()=>new THREE.TorusGeometry(.22,.045,6,16),material,[-.28,.2,0])); group.add(mesh('key-shaft',()=>new THREE.BoxGeometry(.65,.09,.09),material,[.17,.2,0])); group.add(mesh('key-tooth',()=>new THREE.BoxGeometry(.12,.2,.09),material,[.42,.05,0])); group.add(mesh('key-tooth',()=>new THREE.BoxGeometry(.12,.2,.09),material,[.2,.05,0])); }
  else { group.add(mesh('vault',()=>new THREE.TorusGeometry(.48,.07,6,20,Math.PI*1.65),material)); group.add(mesh('vault-bar',()=>new THREE.BoxGeometry(.8,.08,.1),material,[0,0,0],[0,0,.3])); group.add(mesh('vault-fragment',()=>new THREE.BoxGeometry(.22,.1,.1),material,[.52,-.2,0],[0,0,-.6])); }
  if (group.children.length > 1) { const merged=geometry(`accent:${category}`,()=>{const copies=group.children.map((child)=>{child.updateMatrix();const copy=child.geometry.index?child.geometry.toNonIndexed():child.geometry.clone();return copy.applyMatrix4(child.matrix);});const output=mergeGeometries(copies);copies.forEach((copy)=>copy.dispose());return output;}); group.clear(); group.add(new THREE.Mesh(merged,material)); }
  group.position.set(1.55,.15,.05); group.scale.setScalar(.88); return group;
}

export class Specimen {
  constructor(data, index, position, tangent, side, accentMaterial, loader) {
    this.loader=loader; this.data=data; this.index=index; this.state='dormant'; this.hovered=false; this.basePosition=position.clone(); this.tangent=tangent.clone(); this.seed=index*.73;
    this.group=new THREE.Group(); this.group.position.copy(position); this.group.lookAt(position.clone().addScaledVector(new THREE.Vector3().crossVectors(tangent,new THREE.Vector3(0,1,0)).normalize(),-side*3).addScaledVector(tangent,-2.2));
    this.group.userData.specimenIndex=index;
    this.panel=new THREE.Mesh(slabGeometry(),sharedMaterial('panel',()=>new THREE.MeshStandardMaterial({color:0x0a1018,metalness:.28,roughness:.2,transparent:true,opacity:.72})));
    this.panel.userData.specimenIndex=index; this.group.add(this.panel);
    this.edge=new THREE.LineSegments(edgeGeometry(),riskMaterial(data.risk,riskColors[data.risk]||riskColors.suspicious)); this.group.add(this.edge);
    this.screenMaterial=new THREE.ShaderMaterial({uniforms:THREE.UniformsUtils.clone(screenShader.uniforms),vertexShader:screenShader.vertexShader,fragmentShader:screenShader.fragmentShader,transparent:true,depthWrite:false});
    this.screenMaterial.uniforms.uColor.value=new THREE.Color(riskColors[data.risk]||riskColors.suspicious); this.screenMaterial.uniforms.uMap.value=placeholder(riskColors[data.risk]||riskColors.suspicious); this.screenMaterial.uniforms.uOpacity.value=.3;
    this.screen=new THREE.Mesh(screenGeometry(),this.screenMaterial); this.screen.position.z=.16; this.screen.renderOrder=2; this.screen.userData.specimenIndex=index; this.group.add(this.screen);
    this.accent=accent(data.category,accentMaterial); this.group.add(this.accent);
    this.anatomy=new THREE.Group(); this.group.add(this.anatomy);
    const anatomy=geometry('anatomy',()=>{const copies=[.3,.52,.74].map((z)=>new THREE.EdgesGeometry(new THREE.BoxGeometry(1.8,2.65,.08)).translate(0,0,z));const output=mergeGeometries(copies);copies.forEach((copy)=>copy.dispose());return output;}); this.anatomy.add(new THREE.LineSegments(anatomy,anatomyMaterial(data.risk,riskColors[data.risk]||riskColors.suspicious)));
    this.anatomy.visible=false;
    this.burst=new THREE.Points(burstGeometry(),burstMaterial(data.risk,riskColors[data.risk]||riskColors.suspicious)); this.burst.visible=false; this.group.add(this.burst);
    this.loaded=false; this.loading=false; this.disposed=false; this.texture=null; this.glitch=0; this.glitchEnd=0; this.burstStart=0; this.reduced=false; this.currentScale=.82; this.targetScale=.82; this.targetDistance=.75; this.currentDistance=.75;
  }

  ensureMaterial() { if(this.screenMaterial)return; this.screenMaterial=new THREE.ShaderMaterial({uniforms:THREE.UniformsUtils.clone(screenShader.uniforms),vertexShader:screenShader.vertexShader,fragmentShader:screenShader.fragmentShader,transparent:true,depthWrite:false}); this.screenMaterial.uniforms.uColor.value=new THREE.Color(riskColors[this.data.risk]||riskColors.suspicious); this.screenMaterial.uniforms.uMap.value=placeholder(riskColors[this.data.risk]||riskColors.suspicious); this.screenMaterial.uniforms.uOpacity.value=.3; this.screen.material=this.screenMaterial; }

  loadTexture() {
    this.ensureMaterial();
    if(this.loaded||this.loading||!this.data.image) return; this.loading=true;
    const request=this.request=(this.request||0)+1;
    (this.loader || new THREE.TextureLoader()).load(this.data.imageMobile || this.data.image,(map)=>{ if(this.disposed||request!==this.request){map.dispose();return;} map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=Math.min(4,map.anisotropy||4); this.texture=map; this.screenMaterial.uniforms.uMap.value=map; this.loaded=true; this.loading=false; this.screenMaterial.needsUpdate=true; },undefined,()=>{if(request===this.request)this.loading=false;});
  }

  unloadTexture() { const map=this.texture; this.texture=null; this.loaded=false; this.loading=false; this.request=(this.request||0)+1; if(this.screenMaterial){this.screenMaterial.uniforms.uMap.value=placeholder(riskColors[this.data.risk]||riskColors.suspicious);this.screenMaterial.needsUpdate=true;} map?.dispose(); }
  release() { this.unloadTexture(); if(this.screenMaterial){this.screenMaterial.dispose();this.screenMaterial=null;} }

  setState(state) {
    if(!['dormant','active','inspected'].includes(state)) return;
    const previous=this.state; this.state=state;  this.targetScale=state==='dormant'?.82:state==='inspected'?1.08:1; this.targetDistance=state==='dormant'?.75:state==='inspected'?-.12:0;
    if(state==='active'&&previous!=='active'&&!this.reduced){this.burst.visible=true;this.burstStart=performance.now()/1000;this.burst.material.opacity=.9;this.burst.scale.setScalar(.7);}
    this.anatomy.visible=state==='inspected';
  }

  setHovered(value) { this.hovered=value; }
  triggerGlitch(intensity,durationMs) { this.glitch=Math.max(0,Math.min(1,intensity)); this.glitchEnd=performance.now()+Math.max(0,durationMs); }

  update(time,delta,reduced=false,cameraPosition=null) {
    this.ensureMaterial(); this.reduced=reduced; const active=this.state!=='dormant'; const inspected=this.state==='inspected'; const lerp=1-Math.pow(.9,delta*60);
    this.currentScale=THREE.MathUtils.lerp(this.currentScale,this.targetScale,lerp); this.currentDistance=THREE.MathUtils.lerp(this.currentDistance,this.targetDistance,lerp);
    this.group.scale.setScalar(this.currentScale); this.group.position.copy(this.basePosition).addScaledVector(this.tangent,this.currentDistance); if(!reduced) this.group.position.y+=Math.sin(time*.7+this.seed)*.08; if(cameraPosition&&active){const target=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(cameraPosition,this.group.position,new THREE.Vector3(0,1,0)));this.group.quaternion.slerp(target,lerp);}

    this.edge.visible=true;
    this.screenMaterial.uniforms.uOpacity.value=THREE.MathUtils.lerp(this.screenMaterial.uniforms.uOpacity.value,active?.94:.28,lerp);
    this.screenMaterial.uniforms.uTime.value=reduced?0:time; if(this.glitch&&performance.now()>this.glitchEnd)this.glitch=0; this.screenMaterial.uniforms.uGlitch.value=!reduced?(this.glitch||((this.data.risk==='harmful'&&active&&Math.sin(time*.7+this.seed)>.997) ? .8 : 0)):0;
    this.screen.position.z=THREE.MathUtils.lerp(this.screen.position.z,inspected?.72:.13,lerp); this.panel.rotation.y=THREE.MathUtils.lerp(this.panel.rotation.y,inspected?.18:0,lerp); this.edge.rotation.y=this.panel.rotation.y;
    this.accent.rotation.y=reduced?0:Math.sin(time*.35+this.seed)*.18; this.accent.scale.setScalar(this.hovered?.98:.88);
    if(reduced)this.burst.visible=false; if(this.burst.visible){const age=performance.now()/1000-this.burstStart;this.burst.scale.setScalar(.7+age*1.8);this.burst.material.opacity=Math.max(0,.9-age*.9);if(age>1)this.burst.visible=false;}
  }

  dispose() { this.disposed=true; this.request=(this.request||0)+1; this.texture?.dispose(); this.screenMaterial?.dispose(); }
}

export function disposeSpecimenGeometry() { geometries.forEach((value)=>value.dispose()); geometries.clear(); placeholders.forEach((map)=>map.dispose()); placeholders.clear(); }
