import { specimenCard } from './pages.js';

export const specimenRisks = { harmful: 'Harmful', suspicious: 'Suspicious', 'verified-safe': 'Verified-safe' };
export function filterSpecimens(specimens, category = 'all', risk = 'all', query = '') { const term=query.trim().toLowerCase(); return specimens.filter((specimen)=>(category==='all'||specimen.category===category)&&(risk==='all'||specimen.risk===risk)&&(!term||`${specimen.id} ${specimen.name} ${specimen.fakeDomain} ${specimen.category} ${specimen.summary} ${specimen.risk}`.toLowerCase().includes(term))); }

let controller;
let dialogBound=false;
let activeIndex=null;
let returnFocus=null;
let activeTrigger=null;
let data=[];

function node(tag,className,text){const element=document.createElement(tag);if(className)element.className=className;if(text!==undefined)element.textContent=text;return element;}
function sceneCall(method,...args){import('./scene/api.js').then((api)=>api[method]?.(...args)).catch(()=>{});}

function closeDialog(){const dialog=document.querySelector('#specimen-dialog');dialog.close();activeTrigger?.setAttribute('aria-expanded','false');if(activeIndex!==null)sceneCall('setSpecimenState',activeIndex,'active');if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});activeIndex=null;}

function open(index,trigger){const specimen=data[index];if(!specimen)return;const dialog=document.querySelector('#specimen-dialog');const content=document.querySelector('#specimen-dialog-content');returnFocus=document.activeElement;activeTrigger=trigger;activeIndex=index;trigger?.setAttribute('aria-expanded','true');content.replaceChildren(node('h3','',`${specimen.id} / ${specimen.name}`),node('p','',`${specimen.category} • ${specimen.fakeDomain}`),node('p','',specimen.summary));const list=node('ol');(specimen.anatomy||specimen.redFlags).forEach((item)=>list.append(node('li','',item)));content.append(list,node('p','','This is a fictional training specimen. The domain is reserved and is not a live destination.'));dialog.showModal();sceneCall('setSpecimenState',index,'inspected');}

function bindDialog(){if(dialogBound)return;dialogBound=true;const dialog=document.querySelector('#specimen-dialog');dialog.querySelector('.dialog-close').addEventListener('click',closeDialog);dialog.querySelector('.dialog-cancel').addEventListener('click',closeDialog);dialog.addEventListener('click',(event)=>{if(event.target===dialog)closeDialog();});dialog.addEventListener('cancel',()=>{activeTrigger?.setAttribute('aria-expanded','false');if(activeIndex!==null)sceneCall('setSpecimenState',activeIndex,'active');if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});activeIndex=null;});}

export function cleanupSpecimens(){controller?.abort();controller=null;if(document.querySelector('#specimen-dialog')?.open)closeDialog();}

export function initSpecimens(specimens,{detail=false,index=0}={}){
  data=specimens;controller?.abort();controller=new AbortController();bindDialog();
  const main=document.querySelector('#page-content');const grid=document.querySelector('#specimen-grid');const category=document.querySelector('#specimen-category');const risk=document.querySelector('#specimen-risk');const search=document.querySelector('#specimen-search');const result=document.querySelector('#specimen-result-count');const rail=document.querySelector('#progress-rail');
  rail.dataset.visible='true';rail.querySelector('[data-progress-total]').textContent=String(specimens.length).padStart(3,'0');rail.querySelector('[data-progress-current]').textContent=String(detail?index+1:1).padStart(3,'0');rail.style.setProperty('--progress',`${((detail?index+1:1)/specimens.length)*100}%`);
  function renderGrid(){if(!grid)return;const filtered=filterSpecimens(specimens,category.value,risk.value,search.value);grid.innerHTML=filtered.length?filtered.map(specimenCard).join(''):'<div class="link-empty"><strong>No specimens found.</strong><p>Try another category, risk level, or search term.</p></div>';result.textContent=`Showing ${filtered.length} of ${specimens.length}`;}
  if(grid){renderGrid();category.addEventListener('change',renderGrid,{signal:controller.signal});risk.addEventListener('change',renderGrid,{signal:controller.signal});search.addEventListener('input',renderGrid,{signal:controller.signal});}
  main.addEventListener('click',(event)=>{const anatomy=event.target.closest?.('[data-anatomy-index]');if(anatomy){open(Number(anatomy.dataset.anatomyIndex),anatomy);return;}const focus=event.target.closest?.('[data-scene-focus]');if(focus){const visual=document.querySelector('.detail-visual');if(visual){document.body.classList.add('scene-view');const toggle=visual.querySelector('[data-scene-view]');toggle?.setAttribute('aria-pressed','true');if(toggle)toggle.innerHTML='Show image <span aria-hidden="true">↗</span>';sceneCall('setViewportTarget',visual);}sceneCall('focusSpecimen',Number(focus.dataset.sceneFocus));return;}const view=event.target.closest?.('[data-scene-view]');if(view){const enabled=document.body.classList.toggle('scene-view');view.setAttribute('aria-pressed',String(enabled));view.innerHTML=enabled?'Show image <span aria-hidden="true">↗</span>':'View in 3D <span aria-hidden="true">↗</span>';sceneCall('focusSpecimen',index);sceneCall('setViewportTarget',enabled?document.querySelector('.detail-visual'):null);}}, {signal:controller.signal});
}
