import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const disclaimer='All entries are fictional training material. Imagery is fictional and AI-assisted.';
const consoleErrors=new WeakMap();
test.beforeEach(async({page})=>{const errors=[];consoleErrors.set(page,errors);page.on('pageerror',(error)=>errors.push(error.message));page.on('console',(message)=>{if(message.type()==='error')errors.push(message.text());});});
test.afterEach(async({page})=>{expect(consoleErrors.get(page)||[]).toEqual([]);});
const names=['Mirror Gate','Signal Ledger','Blackglass Relay','Quiet Warrant','Hollow Vault','Night Escrow','Harbor Mirror','Paper Lantern','Static Beacon','Witness Seal','Clearwater Control','Open Ledger Control'];

async function ready(page, route) { await page.goto(`${route}${route.includes('?')?'&':'?'}static=1`); await expect(page.locator('.page')).toBeVisible(); }
async function noOverflow(page) { expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy(); }

test('all twelve specimen details are readable, reserved, and never outbound', async ({page})=>{
  const errors=[];page.on('pageerror',(error)=>errors.push(error.message));
  await ready(page,'/specimens');await expect(page.locator('.specimen-tile')).toHaveCount(12);
  for(let index=0;index<12;index++){const id=String(index+1).padStart(3,'0');await ready(page,`/specimens/${id}`);await expect(page.locator('.detail-heading h1')).toHaveText(`${names[index]}.`);await expect(page.locator('.detail-heading code')).toHaveText(`specimen-${id}.example.invalid`);expect(await page.locator('.detail-heading a').count()).toBe(0);await expect(page.locator('.imagery-disclaimer')).toHaveText(disclaimer);}
  expect(errors).toEqual([]);
});

test('filters, modal keyboard focus, and aria-live state are accessible', async ({page})=>{
  await ready(page,'/specimens');await page.selectOption('#specimen-risk','verified-safe');await expect(page.locator('.specimen-tile')).toHaveCount(2);await page.selectOption('#specimen-risk','all');await page.fill('#specimen-search','Mirror Gate');await expect(page.locator('.specimen-tile')).toHaveCount(1);const trigger=page.locator('[data-anatomy-index]').first();await trigger.click();const dialog=page.locator('#specimen-dialog');await expect(dialog).toBeVisible();await expect(dialog.locator('.dialog-close')).toBeFocused();await page.keyboard.press('Shift+Tab');await expect(dialog.locator('.dialog-cancel')).toBeFocused();await page.keyboard.press('Tab');await expect(dialog.locator('.dialog-close')).toBeFocused();await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();await expect(trigger).toBeFocused();await expect(page.locator('#active-specimen')).toHaveAttribute('aria-live','polite');
});

test('five-question quiz scores and resets without collecting data', async ({page})=>{
  await ready(page,'/quiz');await expect(page.locator('.quiz-question')).toHaveCount(5);for(const [index,answer] of [1,2,0,1,2].entries())await page.locator(`input[name="question-${index}"][value="${answer}"]`).check();await page.getByRole('button',{name:'Check my score'}).click();await expect(page.locator('#quiz-score')).toContainText('5 out of 5');await expect(page.locator('.quiz-feedback:visible')).toHaveCount(5);await page.getByRole('button',{name:'Reset quiz'}).click();await expect(page.locator('#quiz-score')).toBeEmpty();await expect(page.locator('.quiz-feedback:visible')).toHaveCount(0);await expect(page.locator('.imagery-disclaimer')).toHaveText(disclaimer);
});

test('404, canonical metadata, and skip link are usable', async ({page})=>{
  await ready(page,'/missing');await expect(page.locator('h1')).toContainText('THIS PATH ENDS HERE');await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content','noindex,nofollow');await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href',/\/missing$/);await page.keyboard.press('Tab');await expect(page.locator('.skip-link')).toBeFocused();await page.keyboard.press('Enter');await expect(page.locator('#page-content')).toBeFocused();await expect(page.locator('.imagery-disclaimer')).toHaveText(disclaimer);
});

test('route metadata, structured data, and archive pagination stay synchronized', async ({page})=>{
  await ready(page,'/briefing');
  await expect(page).toHaveTitle('Briefing — THE DESCENT');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href',/\/briefing$/);
  const briefing=JSON.parse(await page.locator('#structured-data').textContent());
  expect(briefing['@graph'].some((item)=>item['@type']==='WebPage'&&item.url.endsWith('/briefing'))).toBeTruthy();
  await ready(page,'/specimens/001');
  await expect(page).toHaveTitle('Mirror Gate — THE DESCENT');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href',/\/specimens\/001$/);
  await ready(page,'/archive?page=2');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content','noindex,follow');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href',/\/archive$/);
});

test('static fallback and persistent Reduce effects control work', async ({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});await ready(page,'/');await expect(page.locator('body')).toHaveClass(/scene-fallback/);await expect(page.locator('#scene-canvas')).toBeHidden();const toggle=page.locator('#effects-toggle');await toggle.click();await expect(toggle).toHaveAttribute('aria-pressed','true');await page.reload();await expect(toggle).toHaveAttribute('aria-pressed','true');await expect(page.locator('html')).toHaveClass(/reduce-effects/);await noOverflow(page);
});

test('tablet, 1080p, 4K and 200 percent zoom do not overflow', async ({page})=>{
  await ready(page,'/');for(const viewport of [{width:768,height:1024},{width:1920,height:1080},{width:3840,height:2160},{width:720,height:450}]){await page.setViewportSize(viewport);await noOverflow(page);await expect(page.locator('#effects-toggle')).toBeVisible();}await page.setViewportSize({width:1440,height:900});await page.evaluate(()=>{document.documentElement.style.zoom='2';});await noOverflow(page);
});

test('axe WCAG 2.2 AA has no violations on quiz and specimen modal', async ({page})=>{
  await ready(page,'/quiz');const quiz=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();expect(quiz.violations).toEqual([]);await ready(page,'/specimens');await page.locator('[data-anatomy-index]').first().click();const modal=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();expect(modal.violations).toEqual([]);
});

test('scene progress, proximity disposal and context restoration work', async ({page,browserName})=>{
  test.skip(browserName!=='chromium','WebGL context-loss automation is Chromium-specific.');
  await page.addInitScript(()=>{window.__qaProgress=[];window.addEventListener('scene:progress',(event)=>window.__qaProgress.push(event.detail));});
  await page.goto('/specimens?scene=1');await page.waitForFunction(()=>window.__DESCENT_SCENE__?.getState?.().count===12);await page.waitForFunction(()=>window.__qaProgress.some((event)=>event.total>0&&event.progress===1));
  await page.evaluate(()=>window.__DESCENT_SCENE__.setProgress(1));await page.waitForFunction(()=>window.__DESCENT_SCENE__.getState().active===11);await page.waitForTimeout(800);const state=await page.evaluate(()=>window.__DESCENT_SCENE__.getState());expect(state.loaded.slice(0,8).every((value)=>!value)).toBeTruthy();expect(state.stats.textures).toBeGreaterThan(0);const ratios=await page.evaluate(()=>{const scene=window.__DESCENT_SCENE__;Object.defineProperty(window,'devicePixelRatio',{value:2,configurable:true});return ['high','medium','low'].map((quality)=>{scene.setQuality(quality);const state=scene.getState();return {quality,pixelRatio:state.pixelRatio,composerPixelRatio:state.composerPixelRatio,bloom:state.bloomStrength};});});expect(ratios.every((item)=>item.pixelRatio===item.composerPixelRatio)).toBeTruthy();expect(ratios.map((item)=>item.pixelRatio)).toEqual([1.25,1,.75]);expect(ratios[2].bloom).toBe(0);await expect(page.locator('#active-specimen')).toContainText('Chamber 012');
  await page.evaluate(()=>{window.__qaSentinel='same-page';window.__qaLoss=document.querySelector('#scene-canvas').getContext('webgl2').getExtension('WEBGL_lose_context');window.__qaLoss.loseContext();});await expect(page.locator('body')).toHaveClass(/scene-fallback/);await page.waitForTimeout(250);await page.evaluate(()=>window.__qaLoss.restoreContext());await page.waitForFunction(()=>!document.body.classList.contains('scene-fallback'));expect(await page.evaluate(()=>window.__qaSentinel)).toBe('same-page');await page.evaluate(()=>{const scene=window.__DESCENT_SCENE__;scene.dispose();scene.setParticleDensity(.5);scene.setParticleSpeed(.5);scene.setBloomStrength(.5);scene.setDepthOfField(.5);scene.setViewportTarget(null);scene.setFogDensity(.03);scene.setQuality('low');});
});

test('visual snapshots: home, specimens, quiz and mobile', async ({page,browserName},testInfo)=>{
  test.skip(browserName!=='chromium'||testInfo.project.name!=='chromium','Snapshots are owned by desktop Chromium.');
  for(const [route,name] of [['/','home'],['/specimens','specimens'],['/quiz','quiz']]){await ready(page,route);await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(350);await expect(page).toHaveScreenshot(`${name}.png`,{animations:'disabled',fullPage:false,maxDiffPixelRatio:.02});}
  await page.setViewportSize({width:390,height:844});await ready(page,'/');await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(350);await expect(page).toHaveScreenshot('mobile.png',{animations:'disabled',fullPage:false,maxDiffPixelRatio:.02});
});
