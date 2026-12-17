import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { specimenProgress } from './CameraRig.js';
import { disposeTunnelTextures, tunnelTexture } from './textures.js';

function materialSet(kind, roughness, metalness, renderer) {
  const set=kind==='concrete'?'concrete-wet':'rusted-metal';
  const map = tunnelTexture(renderer,set,'albedo',`/assets/textures/${kind}-diff.webp`,true);
  const normalMap = tunnelTexture(renderer,set,'normal',`/assets/textures/${kind}-nor_gl.webp`);
  const roughnessMap = tunnelTexture(renderer,set,'roughness',`/assets/textures/${kind}-rough.webp`);
  const aoMap = tunnelTexture(renderer,set,'ao',`/assets/textures/${kind}-ao.webp`);
  const material = new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap, aoMap, roughness, metalness, normalScale: new THREE.Vector2(.6,.6), aoMapIntensity: .75, side: THREE.DoubleSide });
  return { material, maps: [map, normalMap, roughnessMap, aoMap] };
}

function strip(curve, a, b, repeat = 22) {
  const positions = [], uvs = [], indices = [];
  const segments = 180;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments, center = curve.getPointAt(t), tangent = curve.getTangentAt(t).normalize();
    const lateral = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0,1,0)).normalize();
    for (const [x,y] of [a,b]) { const p = center.clone().addScaledVector(lateral,x); p.y += y; positions.push(p.x,p.y,p.z); }
    uvs.push(0,t*repeat,1,t*repeat);
    if (i < segments) { const n=i*2; indices.push(n,n+2,n+1,n+1,n+2,n+3); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.setAttribute('uv1',new THREE.Float32BufferAttribute(uvs,2));
  geometry.setIndex(indices); geometry.computeVertexNormals(); return geometry;
}

export class World {
  constructor(scene, curve, count, renderer) {
    this.scene = scene; this.curve = curve; this.count = count; this.reduced = false; this.textures = []; this.geometries = []; this.materials = [];
    const concrete = materialSet('concrete', .58, .08, renderer);
    const rust = materialSet('rust', .72, .62, renderer);
    this.textures.push(...concrete.maps,...rust.maps); this.materials.push(concrete.material,rust.material);
    const floorMaterial=concrete.material.clone(); floorMaterial.roughness=.32; floorMaterial.metalness=.18; floorMaterial.envMapIntensity=.75; this.materials.push(floorMaterial);
    const floor = new THREE.Mesh(strip(curve,[-5.6,-1.8],[5.6,-1.8],30),floorMaterial);
    const left = new THREE.Mesh(strip(curve,[-5.6,-1.8],[-5.6,4.6],24),concrete.material);
    const right = new THREE.Mesh(strip(curve,[5.6,-1.8],[5.6,4.6],24),concrete.material);
    const ceiling = new THREE.Mesh(strip(curve,[-5.6,4.6],[5.6,4.6],24),concrete.material);
    for (const mesh of [floor,left,right,ceiling]) { mesh.receiveShadow=false; scene.add(mesh); this.geometries.push(mesh.geometry); }
    const ribGeometry = new THREE.BoxGeometry(.16,.16,1); this.geometries.push(ribGeometry);
    const ribs = new THREE.InstancedMesh(ribGeometry,rust.material,21*4); ribs.instanceMatrix.setUsage(THREE.StaticDrawUsage); scene.add(ribs);
    const dummy = new THREE.Object3D(), z = new THREE.Vector3(0,0,1);
    let instance=0;
    for (let i=0;i<21;i++) {
      const t=i/20, center=curve.getPointAt(t), tangent=curve.getTangentAt(t).normalize();
      const lateral=new THREE.Vector3().crossVectors(tangent,new THREE.Vector3(0,1,0)).normalize();
      const p=(x,y)=>center.clone().addScaledVector(lateral,x).add(new THREE.Vector3(0,y,0));
      const segments=[[p(-5.55,-1.75),p(-5.55,4.5)],[p(-5.55,4.5),p(5.55,4.5)],[p(5.55,4.5),p(5.55,-1.75)],[p(-5.55,-1.75),p(5.55,-1.75)]];
      for (const [a,b] of segments) { const direction=b.clone().sub(a); dummy.position.copy(a).add(b).multiplyScalar(.5); dummy.quaternion.setFromUnitVectors(z,direction.clone().normalize()); dummy.scale.set(1,1,direction.length()); dummy.updateMatrix(); ribs.setMatrixAt(instance++,dummy.matrix); }
    }
    const tubeGeometry = new THREE.BoxGeometry(.08,.08,2.4); this.geometries.push(tubeGeometry);
    this.fluorescent = new THREE.MeshStandardMaterial({color:0x82a9c1,emissive:0x82a9c1,emissiveIntensity:1.6,roughness:.3,metalness:.2}); this.materials.push(this.fluorescent);
    const tubes=new THREE.InstancedMesh(tubeGeometry,this.fluorescent,count*2); scene.add(tubes);
    for (let i=0;i<count;i++) { const t=specimenProgress(i,count), center=curve.getPointAt(t), tangent=curve.getTangentAt(t).normalize(), lateral=new THREE.Vector3().crossVectors(tangent,new THREE.Vector3(0,1,0)).normalize(); for (let side=0;side<2;side++) { dummy.position.copy(center).addScaledVector(lateral,side?4.8:-4.8).add(new THREE.Vector3(0,3.8,0)); dummy.quaternion.setFromUnitVectors(z,tangent); dummy.scale.set(1,1,1); dummy.updateMatrix(); tubes.setMatrixAt(i*2+side,dummy.matrix); } }
    const beaconGeometry = new THREE.BoxGeometry(.22,.35,.18); this.geometries.push(beaconGeometry);
    const beaconMaterial = new THREE.MeshBasicMaterial({color:0xff2e4d}); this.materials.push(beaconMaterial);
    const beacons=new THREE.InstancedMesh(beaconGeometry,beaconMaterial,count); scene.add(beacons);
    for (let i=0;i<count;i++) { const t=specimenProgress(i,count), center=curve.getPointAt(t), tangent=curve.getTangentAt(t).normalize(), lateral=new THREE.Vector3().crossVectors(tangent,new THREE.Vector3(0,1,0)).normalize(); dummy.position.copy(center).addScaledVector(lateral,i%2?-4.8:4.8).add(new THREE.Vector3(0,2.8,0)); dummy.quaternion.setFromUnitVectors(z,tangent); dummy.scale.set(1,1,1); dummy.updateMatrix(); beacons.setMatrixAt(i,dummy.matrix); }
    const ambient=new THREE.HemisphereLight(0x9cb7d1,0x100b12,.75); scene.add(ambient);
    this.keyLights=[0,1,2].map(()=>{const light=new THREE.PointLight(0x8db8e5,10,15,2);scene.add(light);return light;});
    this.emergency=new THREE.PointLight(0xff2e4d,8,14,2); scene.add(this.emergency);
    this.environment = null;
    try { const pmrem=new THREE.PMREMGenerator(renderer); const room=new RoomEnvironment(); this.environment=pmrem.fromScene(room,.04).texture; scene.environment=this.environment; scene.environmentIntensity=.28; room.dispose(); pmrem.dispose(); } catch { /* The PBR maps remain usable without an environment map. */ }
    this.update(0,0);
  }

  setReducedMotion(value) { this.reduced = value; }

  chamberPoint(index) { const t=specimenProgress(index,this.count), point=this.curve.getPointAt(t), tangent=this.curve.getTangentAt(t).normalize(), lateral=new THREE.Vector3().crossVectors(tangent,new THREE.Vector3(0,1,0)).normalize(); return {point,tangent,lateral,t}; }

  update(progress,time) {
    const nearest=Math.max(0,Math.min(this.count-1,Math.floor(progress*this.count)));
    for (let i=0;i<this.keyLights.length;i++) { const index=Math.max(0,Math.min(this.count-1,nearest+i-1)); const {point,lateral}=this.chamberPoint(index); this.keyLights[i].position.copy(point).addScaledVector(lateral,i===1?0:(i===0?-3.8:3.8)).add(new THREE.Vector3(0,3.1,0)); this.keyLights[i].intensity=i===1?12:5; }
    const {point,lateral}=this.chamberPoint(nearest); this.emergency.position.copy(point).addScaledVector(lateral,nearest%2?-4.4:4.4).add(new THREE.Vector3(0,2.5,0)); this.emergency.intensity=6.8+(this.reduced?0:Math.sin(time*.65)*1.1);
    const rare=!this.reduced&&Math.sin(time*1.7)>.998; this.fluorescent.emissiveIntensity=rare ? .65 : 1.55;
  }

  dispose() { this.geometries.forEach((geometry)=>geometry.dispose()); this.materials.forEach((material)=>material.dispose()); this.textures.forEach((map)=>map.dispose()); this.environment?.dispose(); disposeTunnelTextures(); }
}
