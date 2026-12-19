import * as THREE from 'three';
import { Specimen, riskColors, disposeSpecimenGeometry } from './Specimen.js';
import { specimenProgress } from './CameraRig.js';
import { clearSharedMaterials } from './materials.js';

export class SpecimenManager {
  constructor(scene, curve, specimens, canvas, loader) {
    this.loader=loader; this.scene=scene; this.curve=curve; this.data=specimens; this.canvas=canvas; this.active=-1; this.hovered=-1; this.focused=-1; this.materials={}; this.specimens=[];
    for(const [risk,color] of Object.entries(riskColors)) this.materials[risk]=new THREE.MeshBasicMaterial({color,wireframe:true,transparent:true,opacity:.75});
    specimens.forEach((data,index)=>{const t=specimenProgress(index,specimens.length), center=curve.getPointAt(t), tangent=curve.getTangentAt(t).normalize(), lateral=new THREE.Vector3().crossVectors(tangent,new THREE.Vector3(0,1,0)).normalize(), side=index%2?-1:1; const position=center.clone().addScaledVector(lateral,side*2.65).add(new THREE.Vector3(0,1.75,0)); const specimen=new Specimen(data,index,position,tangent,side,this.materials[data.risk]||this.materials.suspicious,this.loader); scene.add(specimen.group); this.specimens.push(specimen);});
    this.raycaster=new THREE.Raycaster(); this.pointer=new THREE.Vector2();
  }

  emit(name,detail) { const event=new CustomEvent(name,{detail,bubbles:true}); if(this.canvas?.isConnected)this.canvas.dispatchEvent(event); else window.dispatchEvent(event); }
  setState(index,state) { if(this.specimens[index]) this.specimens[index].setState(state); }
  setReducedMotion(value) { this.specimens.forEach((specimen)=>{specimen.reduced=value;if(value)specimen.burst.visible=false;}); }
  focus(index) { if(this.specimens[index]) {this.focused=index;this.specimens[index].group.visible=true;this.specimens[index].ensureMaterial();this.specimens[index].loadTexture();if(this.specimens[index].state!=='inspected')this.setState(index,'active');} }
  clearFocus() { this.focused=-1; }
  setHovered(index) { if(this.hovered===index)return; const previous=this.hovered; if(this.specimens[previous])this.specimens[previous].setHovered(false); this.hovered=index; if(this.specimens[index])this.specimens[index].setHovered(true); if(previous>=0)this.emit('specimen:leave',{index:previous,id:this.data[previous]?.id,source:'hover'}); if(index>=0)this.emit('specimen:enter',{index,id:this.data[index]?.id,source:'hover'}); }
  intersect(clientX,clientY,camera) { this.pointer.set(clientX/innerWidth*2-1,-clientY/innerHeight*2+1); this.raycaster.setFromCamera(this.pointer,camera); const hits=this.raycaster.intersectObjects(this.specimens.filter((specimen)=>specimen.group.visible).flatMap((s)=>[s.panel,s.screen]),false); return hits.length?hits[0].object.userData.specimenIndex:-1; }

  update(progress,time,delta,reduced,cameraPosition) {
    const nearest=Math.max(0,Math.min(this.specimens.length-1,Math.floor(progress*this.specimens.length)));
    if(nearest!==this.active){const previous=this.active;this.active=nearest;if(previous>=0&&this.specimens[previous].state==='active')this.setState(previous,'dormant');if(this.specimens[nearest].state!=='inspected')this.setState(nearest,'active');this.specimens[nearest].loadTexture();if(previous>=0)this.emit('specimen:leave',{index:previous,id:this.data[previous]?.id,source:'chamber'});this.emit('specimen:enter',{index:nearest,id:this.data[nearest]?.id,source:'chamber'});}
    if(this.hovered>=0&&!this.specimens[this.hovered].group.visible)this.setHovered(-1); this.specimens.forEach((specimen,index)=>{const distance=Math.abs(index-nearest); specimen.group.visible=distance<=3||index===this.focused; if((nearest===0?index<=1:distance<=2)||index===this.focused)specimen.loadTexture(); if(index < nearest-3)specimen.release(); if(distance<=3||index===this.focused)specimen.update(time,delta,reduced,cameraPosition);});
  }

  dispose() { this.specimens.forEach((specimen)=>{this.scene.remove(specimen.group);specimen.dispose();}); Object.values(this.materials).forEach((material)=>material.dispose()); disposeSpecimenGeometry(); clearSharedMaterials(); }
}
