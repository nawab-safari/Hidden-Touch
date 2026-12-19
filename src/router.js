import { homePage, briefingPage, specimensPage, specimenPage, archivePage, safetyPage, creditsPage, notFoundPage } from './pages.js';
import { initArchive, cleanupArchive } from './archive.js';
import { initSpecimens, cleanupSpecimens } from './specimens.js';
import { initQuiz, quizPage } from './quiz.js';

export function resolveRoute(pathname = '/') {
  const path = pathname.replace(/\/+$/,'') || '/';
  if(path==='/') return {name:'home',nav:'home'};
  if(path==='/briefing') return {name:'briefing',nav:'briefing'};
  if(path==='/specimens') return {name:'specimens',nav:'specimens'};
  const specimen=path.match(/^\/specimens\/(\d{1,3})$/); if(specimen) return {name:'specimen',nav:'specimens',id:specimen[1].padStart(3,'0')};
  if(path==='/archive') return {name:'archive',nav:'archive',source:'all'};
  const archive=path.match(/^\/archive\/(categorized|uncategorized)(?:\/page\/(\d+))?$/); if(archive) return {name:'archive',nav:'archive',source:archive[1],page:Number(archive[2]||1)};
  const archivePage=path.match(/^\/archive\/page\/(\d+)$/); if(archivePage) return {name:'archive',nav:'archive',source:'all',page:Number(archivePage[1])};
  if(path==='/safety') return {name:'safety',nav:'safety'};
  if(path==='/credits') return {name:'credits',nav:'credits'};
  if(path==='/quiz') return {name:'quiz',nav:'quiz'};
  return {name:'not-found',nav:'home'};
}

let data = null;
let current = null;

function setActiveNav(name) { document.querySelectorAll('[data-nav]').forEach((link)=>{const active=link.dataset.nav===name;link.classList.toggle('is-active',active);if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');}); }

function render({scroll=true}={}) {
  if(!data)return;
  const route=resolveRoute(location.pathname);
  window.dispatchEvent(new CustomEvent('descent:route-before',{detail:route}));
  cleanupArchive(); cleanupSpecimens(); current=route;
  const main=document.querySelector('#page-content');
  let html='', title='THE DESCENT — Know what lurks below.';
  if(route.name==='home') html=homePage();
  if(route.name==='briefing'){html=briefingPage();title='Briefing — THE DESCENT';}
  if(route.name==='specimens'){html=specimensPage(data.specimens);title='Specimens — THE DESCENT';}
  if(route.name==='specimen'){const index=data.specimens.findIndex((item)=>item.id===route.id);if(index<0){route.name='not-found';html=notFoundPage();title='Unknown chamber — THE DESCENT';}else{html=specimenPage(data.specimens[index],index,data.specimens.length);title=`${data.specimens[index].name} — THE DESCENT`;route.index=index;}}
  if(route.name==='archive'){html=archivePage(route.source);title='Archive — THE DESCENT';}
  if(route.name==='safety'){html=safetyPage();title='Safety — THE DESCENT';}
  if(route.name==='credits'){html=creditsPage();title='Asset credits — THE DESCENT';}
  if(route.name==='quiz'){html=quizPage();title='Specimen quiz — THE DESCENT';}
  if(route.name==='not-found'){html=notFoundPage();title='Unknown chamber — THE DESCENT';}
  main.innerHTML=html; document.title=title; document.body.dataset.page=route.name; document.body.classList.remove('scene-view'); setActiveNav(route.nav);
  if(route.name==='archive'&&data.archive) initArchive(data.archive,{source:route.source,page:route.page});
  if(route.name==='specimens'||route.name==='specimen') initSpecimens(data.specimens,{detail:route.name==='specimen',index:route.index});
  if(route.name==='quiz') initQuiz();
  updateMetadata(route,title);
  if(scroll) window.scrollTo({top:0,behavior:'instant'}); if(scroll) main.focus({preventScroll:true});
  window.dispatchEvent(new CustomEvent('descent:route',{detail:route}));
}

function updateMetadata(route,title){const descriptions={home:'A cinematic, fictional cybersecurity awareness field guide. Recognize warning signs and explore twelve training specimens.',briefing:'Read the field guide, learn the risk labels, and understand how to inspect fictional cybersecurity specimens safely.',specimens:'Explore twelve fictional cybersecurity specimens, their warning signs and reserved training domains.',specimen:route.index!==undefined?data.specimens[route.index]?.summary:'A fictional specimen for cybersecurity awareness.',archive:'Explore supplied, unverified references without treating them as endorsements. External navigation requires confirmation.',safety:'Practical cybersecurity awareness checks: verify independently, protect credentials and pause before interacting.',credits:'Artwork, textures and font credits for THE DESCENT; fictional imagery is AI-assisted.',quiz:'Test your instincts with five questions based on fictional cybersecurity specimens.','not-found':'This chamber does not exist. Return to THE DESCENT and choose a known route.'};const description=descriptions[route.name]||descriptions.home;const base=import.meta.env.VITE_SITE_URL||location.origin;const canonical=new URL(location.pathname,base).href;const meta=(selector,attribute,value)=>{const node=document.querySelector(selector);if(node)node.setAttribute(attribute,value);};meta('meta[name="description"]','content',description);meta('meta[property="og:description"]','content',description);meta('meta[property="og:title"]','content',title);meta('meta[name="twitter:title"]','content',title);meta('meta[name="twitter:description"]','content',description);meta('meta[property="og:url"]','content',canonical);meta('meta[property="og:image"]','content',new URL('/og-image.jpg',base).href);meta('meta[name="twitter:image"]','content',new URL('/og-image.jpg',base).href);meta('link[rel="canonical"]','href',canonical);meta('meta[name="robots"]','content',route.name==='not-found'||import.meta.env.VITE_NO_INDEX==='true'?'noindex,nofollow':route.name==='archive'&&(route.page>1||Number(new URLSearchParams(location.search).get('page'))>1)?'noindex,follow':'index,follow');}

export function navigate(path,{replace=false}={}) { const target=new URL(path,location.origin); if(target.origin!==location.origin)return; if(replace)history.replaceState({},'',target.pathname+target.search+target.hash); else if(target.pathname+target.search!==location.pathname+location.search)history.pushState({},'',target.pathname+target.search+target.hash); render(); }
export function getCurrentRoute() { return current; }
export function setArchiveData(archive) { if(!data)return; data.archive=archive; if(current?.name==='archive') initArchive(archive,{source:current.source,page:current.page}); }

export function initRouter(payload) {
  data=payload;
  document.addEventListener('click',(event)=>{const link=event.target.closest?.('a[data-route]');if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.target==='_blank')return;event.preventDefault();navigate(link.getAttribute('href'));});
  window.addEventListener('popstate',()=>render());
  const legacy={ '#briefing':'/briefing','#specimens':'/specimens','#archive':'/archive','#safety':'/safety','#top':'/' };
  if(location.hash&&legacy[location.hash]){history.replaceState({},'',legacy[location.hash]);}
  render({scroll:false});
}
