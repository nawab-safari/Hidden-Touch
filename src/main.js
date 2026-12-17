import '@fontsource-variable/space-grotesk';
import '@fontsource/bebas-neue/latin-400.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '../theme.css';
import './styles.css';
import '../layout.css';
import '../components.css';
import './pages.css';
import './imagery.css';
import 'lenis/dist/lenis.css';
import './anim/animations.css';
import { initUI, showToast } from './ui.js';
import { initRouter, getCurrentRoute, setArchiveData } from './router.js';

let scene=null;
let archivePromise=null;
let specimens=[];
let scrollFrame=0;
let animations=null;

async function ensureArchive(){if(archivePromise)return archivePromise;archivePromise=fetch('/archive-data.json',{headers:{Accept:'application/json'}}).then((response)=>{if(!response.ok)throw new Error(`Archive returned ${response.status}`);return response.json();}).then((archive)=>{setArchiveData(archive);return archive;}).catch((error)=>{archivePromise=null;const grid=document.querySelector('#link-grid');if(grid){grid.innerHTML='<p class="link-empty">The archive could not load. Please reload to try again.</p>';grid.setAttribute('aria-busy','false');}console.error('Could not load the archive:',error);return null;});return archivePromise;}

function updateRail(index){const rail=document.querySelector('#progress-rail');if(!rail||index<0)return;if(!document.documentElement.classList.contains('animations-ready')){rail.querySelector('[data-progress-current]').textContent=String(index+1).padStart(3,'0');rail.querySelector('[data-progress-total]').textContent=String(specimens.length).padStart(3,'0');rail.style.setProperty('--progress',`${((index+1)/Math.max(1,specimens.length))*100}%`);document.querySelectorAll('.specimen-tile').forEach((card)=>card.classList.toggle('is-scene-active',Number(card.dataset.specimen)===index+1));}const hud=document.querySelector('[data-scene-current]');if(hud)hud.textContent=`CHAMBER ${String(index+1).padStart(3,'0')} / ${String(specimens.length).padStart(3,'0')}`;}

function routeScene(route){if(!scene)return;scene.setViewportTarget(null);const rail=document.querySelector('#progress-rail');rail.dataset.visible=String(route.name==='specimens'||route.name==='specimen');if(route.name==='specimen'){scene.focusSpecimen(route.index);scene.setSpecimenState(route.index,'active');updateRail(route.index);}else if(route.name==='specimens'){scene.setProgress(0);updateRail(0);}else if(route.name==='briefing')scene.setProgress(.08);else if(route.name==='archive')scene.setProgress(.92);else if(route.name==='safety'||route.name==='credits')scene.setProgress(1);else scene.setProgress(0);}

function scrollScene(){if(!scene||document.documentElement.classList.contains('animations-ready'))return;const route=getCurrentRoute();if(!route||!['home','specimens'].includes(route.name))return;const max=Math.max(1,document.documentElement.scrollHeight-innerHeight);const p=Math.min(1,Math.max(0,scrollY/max));scene.setProgress(route.name==='home'?p*.18:p);}

initUI();
import('./anim/index.js').then((module)=>{animations=module.initAnimations({getScene:()=>scene,getRoute:getCurrentRoute,getSpecimens:()=>specimens});}).catch((error)=>console.warn('Animation layer unavailable; content remains readable.',error));
window.addEventListener('descent:route',(event)=>{const route=event.detail;if(route.name==='archive')ensureArchive();routeScene(route);});
window.addEventListener('scroll',()=>{if(document.documentElement.classList.contains('animations-ready'))return;if(!scrollFrame)scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;scrollScene();});},{passive:true});
window.addEventListener('specimen:enter',(event)=>{const route=getCurrentRoute();if(route?.name==='specimens'||route?.name==='specimen')updateRail(event.detail.index);});

async function boot(){try{const response=await fetch('/data/specimens.json',{headers:{Accept:'application/json'}});if(!response.ok)throw new Error(`Specimens returned ${response.status}`);specimens=await response.json();initRouter({specimens,archive:null});if(getCurrentRoute()?.name==='archive')ensureArchive();const api=await import('./scene/api.js');scene=api.initScene(document.querySelector('#scene-canvas'),specimens);document.body.classList.add('scene-ready');routeScene(getCurrentRoute());window.dispatchEvent(new CustomEvent('descent:scene-ready'));api.onSpecimenHover((index)=>document.body.classList.toggle('scene-hover',index>=0));api.onSpecimenClick((index)=>{updateRail(index);showToast(`Chamber ${String(index+1).padStart(3,'0')} focused.`);});if(import.meta.env.DEV&&new URLSearchParams(location.search).has('scene'))import('./scene/harness.js').then(({mountHarness})=>mountHarness(api));}catch(error){document.querySelector('#atmosphere').classList.add('atmosphere-fallback');document.body.classList.add('scene-fallback');console.info('Three.js atmosphere unavailable; using the static environment.',error.message);}}
boot();
window.addEventListener('pagehide',()=>{animations?.kill();scene?.dispose();},{once:true});
