import './fonts.css';
import '../theme.css';
import './styles.css';
import '../layout.css';
import '../components.css';
import './pages.css';
import './imagery.css';
import './accessibility.css';
import 'lenis/dist/lenis.css';
import './anim/animations.css';
import { initUI, showToast } from './ui.js';
import { initRouter, getCurrentRoute, setArchiveData } from './router.js';

let scene=null;
let archivePromise=null;
let specimens=[];
let scrollFrame=0;
let animations=null;
let sceneAvailable=false;
let loadingProgress=0;
let capability;
let stopStats;

async function ensureArchive(){if(archivePromise)return archivePromise;archivePromise=fetch('/archive-data.json',{headers:{Accept:'application/json'}}).then((response)=>{if(!response.ok)throw new Error(`Archive returned ${response.status}`);return response.json();}).then((archive)=>{setArchiveData(archive);return archive;}).catch((error)=>{archivePromise=null;const grid=document.querySelector('#link-grid');if(grid){grid.innerHTML='<p class="link-empty">The archive could not load. Please reload to try again.</p>';grid.setAttribute('aria-busy','false');}console.error('Could not load the archive:',error);return null;});return archivePromise;}

function updateRail(index){const rail=document.querySelector('#progress-rail');if(!rail||index<0)return;if(!document.documentElement.classList.contains('animations-ready')){rail.querySelector('[data-progress-current]').textContent=String(index+1).padStart(3,'0');rail.querySelector('[data-progress-total]').textContent=String(specimens.length).padStart(3,'0');rail.style.setProperty('--progress',`${((index+1)/Math.max(1,specimens.length))*100}%`);document.querySelectorAll('.specimen-tile').forEach((card)=>card.classList.toggle('is-scene-active',Number(card.dataset.specimen)===index+1));}const hud=document.querySelector('[data-scene-current]');if(hud)hud.textContent=`CHAMBER ${String(index+1).padStart(3,'0')} / ${String(specimens.length).padStart(3,'0')}`;const live=document.querySelector('#active-specimen');if(live&&specimens[index]){const text=`Chamber ${String(index+1).padStart(3,'0')}: ${specimens[index].name}. ${specimens[index].risk.replace('-',' ')}.`;if(live.textContent!==text)live.textContent=text;}}

function routeScene(route){if(!scene)return;scene.setViewportTarget(null);const rail=document.querySelector('#progress-rail');if(rail)rail.dataset.visible=String(route.name==='specimens'||route.name==='specimen');if(route.name==='specimen'){scene.focusSpecimen(route.index);scene.setSpecimenState(route.index,'active');updateRail(route.index);}else if(route.name==='specimens'){scene.setProgress(0);updateRail(0);}else if(route.name==='briefing')scene.setProgress(.08);else if(route.name==='archive')scene.setProgress(.92);else if(route.name==='safety'||route.name==='credits')scene.setProgress(1);else scene.setProgress(0);}

function scrollScene(){if(!scene||document.documentElement.classList.contains('animations-ready'))return;const route=getCurrentRoute();if(!route||!['home','specimens'].includes(route.name))return;const max=Math.max(1,document.documentElement.scrollHeight-innerHeight);const p=Math.min(1,Math.max(0,scrollY/max));scene.setProgress(route.name==='home'?p*.18:p);}

initUI();
const footerImage=document.querySelector('.footer-environment');if(footerImage){const load=()=>{const source=footerImage.previousElementSibling;if(source?.dataset.srcset)source.srcset=source.dataset.srcset;footerImage.src=footerImage.dataset.src;footerImage.srcset=footerImage.dataset.srcset;};if('IntersectionObserver' in window){const observer=new IntersectionObserver((entries)=>{if(entries.some((entry)=>entry.isIntersecting)){load();observer.disconnect();}},{rootMargin:'200px'});observer.observe(footerImage);}else load();}
if(import.meta.env.DEV)import('./scene/stats.js').then(({mountStats})=>{stopStats=mountStats(()=>scene);});
function startAnimations(){if(animations)return;import('./anim/index.js').then((module)=>{animations=module.initAnimations({getScene:()=>scene,getRoute:getCurrentRoute,getSpecimens:()=>specimens});}).catch((error)=>console.warn('Animation layer unavailable; content remains readable.',error));}
if('requestIdleCallback' in window) requestIdleCallback(startAnimations,{timeout:1200}); else setTimeout(startAnimations,300);
window.addEventListener('scene:progress',(event)=>{loadingProgress=event.detail.progress;const loading=document.querySelector('#scene-progress');const wrapper=document.querySelector('#scene-loading');if(loading){loading.value=loadingProgress;loading.textContent=`${Math.round(loadingProgress*100)}%`;}if(wrapper&&loadingProgress>=1&&event.detail.pending===0)wrapper.hidden=true;document.documentElement.style.setProperty('--scene-progress',String(loadingProgress));});
window.addEventListener('scene:assets-ready',()=>{document.documentElement.dataset.sceneAssetsReady='true';});
window.addEventListener('scene:context-lost',()=>showToast('The 3D environment paused. Static content is still available.'));
window.addEventListener('scene:context-restored',()=>showToast('The 3D environment has been restored.'));
window.addEventListener('descent:effects',(event)=>{if(event.detail.reduced){animations?.kill();animations=null;document.documentElement.classList.remove('animations-ready');}else if(!animations)startAnimations();});
window.addEventListener('descent:route',(event)=>{const route=event.detail;if(route.name==='archive')ensureArchive();routeScene(route);});
window.addEventListener('scroll',()=>{if(document.documentElement.classList.contains('animations-ready'))return;if(!scrollFrame)scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;scrollScene();});},{passive:true});
window.addEventListener('specimen:enter',(event)=>{const route=getCurrentRoute();if(route?.name==='specimens'||route?.name==='specimen')updateRail(event.detail.index);});

function fallback(){document.querySelector('#atmosphere')?.classList.add('atmosphere-fallback');document.body.classList.add('scene-fallback');document.body.classList.remove('scene-ready');}
function canRender(){if(capability!==undefined)return capability;if(new URLSearchParams(location.search).has('static')||navigator.connection?.saveData)return capability=false;const canvas=document.createElement('canvas');try{const context=canvas.getContext('webgl2');if(!context)return capability=false;const gl=context;const low=(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=1)||(navigator.deviceMemory&&navigator.deviceMemory<=2)||gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096;gl.getExtension('WEBGL_lose_context')?.loseContext();return capability=!low;}catch{return capability=false;}}
function startScene(){if(sceneAvailable)return;sceneAvailable=true;const wrapper=document.querySelector('#scene-loading');if(!canRender()){fallback();if(wrapper)wrapper.hidden=true;return;}if(wrapper)wrapper.hidden=false;import('./scene/api.js').then((api)=>{scene=api.initScene(document.querySelector('#scene-canvas'),specimens);document.body.classList.add('scene-ready');routeScene(getCurrentRoute());window.dispatchEvent(new CustomEvent('descent:scene-ready'));api.onSpecimenHover((index)=>document.body.classList.toggle('scene-hover',index>=0));api.onSpecimenClick((index)=>{updateRail(index);showToast(`Chamber ${String(index+1).padStart(3,'0')} focused.`);});if(import.meta.env.DEV&&new URLSearchParams(location.search).has('scene'))import('./scene/harness.js').then(({mountHarness})=>mountHarness(api));}).catch((error)=>{fallback();if(wrapper)wrapper.hidden=true;console.info('Three.js atmosphere unavailable; using the static environment.',error.message);});}
async function boot(){try{const response=await fetch('/data/specimens.json',{headers:{Accept:'application/json'}});if(!response.ok)throw new Error(`Specimens returned ${response.status}`);specimens=await response.json();initRouter({specimens,archive:null});if(getCurrentRoute()?.name==='archive')ensureArchive();if(new URLSearchParams(location.search).has('static')||navigator.connection?.saveData){fallback();return;}const interaction=()=>{startScene();['pointerdown','wheel','touchstart','keydown'].forEach((name)=>window.removeEventListener(name,interaction));};['pointerdown','wheel','touchstart','keydown'].forEach((name)=>window.addEventListener(name,interaction,{passive:true,once:true}));if(getCurrentRoute()?.name==='specimens'||getCurrentRoute()?.name==='specimen'||new URLSearchParams(location.search).has('scene'))setTimeout(startScene,100);window.addEventListener('descent:route',(event)=>{if(event.detail.name==='specimens'||event.detail.name==='specimen')startScene();});}catch(error){fallback();console.warn('The specimen data could not load. Static content is still available.',error.message);const main=document.querySelector('#page-content');if(main&&!main.querySelector('.page'))main.innerHTML='<section class="wrap initial-loading"><h1>THE DESCENT<span>.</span></h1><p>The training data could not load. Please reload to try again.</p></section>';}}
boot();
window.addEventListener('pagehide',()=>{animations?.kill();scene?.dispose();stopStats?.();},{once:true});
