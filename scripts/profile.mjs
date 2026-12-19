import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { chromium as playwright } from 'playwright-core';
import { chromiumEnvironment } from './chromium.mjs';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
const label = process.argv.find((arg) => arg.startsWith('--label='))?.split('=')[1] || 'profile';
const base = process.env.PROFILE_URL || 'http://127.0.0.1:5173/?scene=1';
const duration = Number(process.env.PROFILE_SECONDS || 30) * 1000;
const output = path.join(root, 'artifacts', 'profiles');
const viewport = process.env.PROFILE_VIEWPORT === '1080p' ? { width: 1920, height: 1080 } : { width: 1440, height: 900 };
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function percentile(values, p) { if (!values.length) return 0; const sorted = [...values].sort((a, b) => a - b); return sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * p) - 1)]; }
function topFunctions(profile) {
  const byName = new Map();
  for (const node of profile.nodes) {
    const frame = node.callFrame; const name = frame.functionName || '(anonymous)';
    if (['(root)', '(idle)', '(program)', '(garbage collector)'].includes(name) || !node.hitCount) continue;
    const url = frame.url?.split('/').at(-1) || 'in-page'; const key = `${name}@${url}:${frame.lineNumber + 1}`;
    const current = byName.get(key) || { name, url, line: frame.lineNumber + 1, samples: 0 };
    current.samples += node.hitCount; byName.set(key, current);
  }
  return [...byName.values()].sort((a, b) => b.samples - a.samples).slice(0, 5).map((item) => ({ ...item, selfMs: item.samples * (profile.samples.length ? (profile.timeDeltas.reduce((a, b) => a + b, 0) / profile.samples.length / 1000) : 1) }));
}

async function scrollRoute(page, route, milliseconds) {
  if (route !== locationPath(await page.url())) await page.evaluate((target) => document.querySelector(`a[data-route][href="${target}"]`)?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })), route);
  console.log(`Profiling ${route}`);
  await page.waitForFunction((name) => document.body.dataset.page === name, route === '/' ? 'home' : route.slice(1), { timeout: 10000 });
  const started = Date.now(); const steps = Math.max(2, Math.round(milliseconds / 150));
  const max = await page.evaluate(() => Math.max(0, document.documentElement.scrollHeight - innerHeight));
  for (let i = 0; i <= steps; i++) { await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), max * i / steps); await sleep(Math.max(0, started + milliseconds * i / steps - Date.now())); }
}
function locationPath(url) { return new URL(url).pathname; }

async function spectorCapture(page) {
  try {
    await page.addScriptTag({ path: require.resolve('spectorjs') });
    const capture = await page.evaluate(() => new Promise((resolve) => {
      const canvas = document.querySelector('#scene-canvas');
      if (!canvas || !window.SPECTOR?.Spector) return resolve({ error: 'Spector or canvas unavailable' });
      const spector = new window.SPECTOR.Spector();
      const timer = setTimeout(() => resolve({ error: 'Spector capture timed out' }), 7000);
      spector.onCapture.add((data) => {
        clearTimeout(timer);
        const commands = data.commands || [];
        const draw = commands.filter((command) => /^draw/.test(command.name));
        resolve({ quality: window.__DESCENT_SCENE__?.getState?.()?.quality, commands: commands.length, drawCalls: draw.length, drawNames: [...new Set(draw.map((command) => command.name))], commandLog: commands.map((command)=>({id:command.id,name:command.name,start:command.startTime,end:command.endTime})), frameMemory: data.frameMemory, memory: Object.fromEntries(Object.entries(data.memory || {}).map(([key, value]) => [key, Object.values(value).at(-1)])) });
      });
      window.__DESCENT_SCENE__?.setQuality?.('high'); window.__DESCENT_SCENE__?.invalidate?.(); spector.captureNextFrame(canvas, true, false);
    }));
    return capture;
  } catch (error) { return { error: error.message }; }
}

const environment = await chromiumEnvironment();
const browser = await playwright.launch({ executablePath: environment.executablePath, args: environment.args, headless: true });
const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
const page = await context.newPage();
const network=[];page.on('request',(request)=>{if(/\/assets\/(img\/specimens|tex)\//.test(request.url()))network.push({url:new URL(request.url()).pathname,at:Date.now(),type:request.resourceType()});});
await page.addInitScript(() => {
  window.__glProfile = { calls: 0, triangles: 0 };
  for (const prototype of [window.WebGLRenderingContext?.prototype, window.WebGL2RenderingContext?.prototype].filter(Boolean)) {
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      const original = prototype[name]; if (!original) continue;
      prototype[name] = function (...args) { window.__glProfile.calls++; const count = name.startsWith('drawArrays') ? args[2] : args[1]; const instances = name.endsWith('Instanced') ? args.at(-1) : 1; if (args[0] === this.TRIANGLES) window.__glProfile.triangles += count / 3 * instances; return original.apply(this, args); };
    }
  }
});
await page.goto(base, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.body.dataset.page === 'home');
await page.keyboard.press('Escape');
await page.waitForFunction(()=>window.__DESCENT_SCENE__?.getState?.()?.loaded?.[0]&&window.__DESCENT_SCENE__?.getState?.()?.loaded?.[1],null,{timeout:10000}).catch(()=>{});
const initialLoaded=await page.evaluate(()=>window.__DESCENT_SCENE__?.getState?.()?.loaded?.flatMap((value,index)=>value?[index]:[])||[]);
await page.waitForTimeout(1200);
await page.evaluate(() => { window.__frameProfile = { frames: [], last: 0, start: performance.now() }; const tick = (now) => { const profile = window.__frameProfile; if (profile.last) profile.frames.push(now - profile.last); profile.last = now; if (!profile.stop) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
const client = await context.newCDPSession(page);
await client.send('Profiler.enable'); await client.send('Profiler.start');
const trace = [];
client.on('Tracing.dataCollected', (event) => trace.push(...event.value));
await client.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,disabled-by-default-v8.cpu_profiler,loading,renderer.scheduler,v8.execute', transferMode: 'ReportEvents' });
const segments = [['/', .14], ['/briefing', .10], ['/specimens', .53], ['/archive', .10], ['/safety', .07], ['/credits', .06]];
const recordingStart = Date.now(); let elapsedShare = 0;
for (const [route, share] of segments) { const available = Math.max(0, Math.round(duration * (elapsedShare + share) - (Date.now() - recordingStart))); await scrollRoute(page, route, available); elapsedShare += share; }
const tracingComplete = new Promise((resolve) => client.once('Tracing.tracingComplete', resolve));
await client.send('Tracing.end');
await tracingComplete;
const cpu = await client.send('Profiler.stop');
const frame = await page.evaluate(() => { window.__frameProfile.stop = true; return { frames: window.__frameProfile.frames, elapsed: performance.now() - window.__frameProfile.start, gl: window.__glProfile, state: window.__DESCENT_SCENE__?.getState?.() || null, heap: performance.memory?.usedJSHeapSize || null }; });
const sorted = [...frame.frames].sort((a, b) => b - a); const worstCount = Math.max(1, Math.ceil(sorted.length * .01));
const summary = { label, base, viewport, initialLoaded, network, durationMs: frame.elapsed, frameCount: frame.frames.length, fps: frame.frames.length / (frame.elapsed / 1000), p99FrameMs: percentile(frame.frames, .99), worst1PercentAverageMs: sorted.slice(0, worstCount).reduce((a, b) => a + b, 0) / worstCount, maxFrameMs: sorted[0] || 0, drawCallsTotal: frame.gl.calls, drawCallsPerFrame: frame.gl.calls / Math.max(1, frame.frames.length), trianglesTotal: frame.gl.triangles, trianglesPerFrame: frame.gl.triangles / Math.max(1, frame.frames.length), heapBytes: frame.heap, scene: frame.state, topFunctions: topFunctions(cpu.profile) };
await mkdir(output, { recursive: true });
await writeFile(path.join(output, `${label}-trace.json`), json({ traceEvents: trace }));
await writeFile(path.join(output, `${label}-cpu.json`), json(cpu.profile));
await page.evaluate(() => document.querySelector('.main-nav a[href="/specimens"]')?.click());
await page.waitForFunction(() => document.body.dataset.page === 'specimens');
await page.evaluate(() => window.scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) / 2, behavior: 'instant' }));
summary.spector = await spectorCapture(page);
if(summary.spector?.commandLog){await writeFile(path.join(output, `${label}-spector.json`), json(summary.spector));delete summary.spector.commandLog;}
if (process.argv.includes('--adaptive')) {
  await client.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await page.evaluate(() => { window.__qualityEvents = []; window.addEventListener('scene:quality', (event) => window.__qualityEvents.push({ quality: event.detail.quality, at: performance.now() })); window.__DESCENT_SCENE__?.setQuality('high'); let direction=1; window.__adaptiveTimer=setInterval(()=>{direction*=-1; window.__DESCENT_SCENE__?.setProgress(.5+direction*.02);},200); });
  await page.waitForTimeout(14000);
  await page.evaluate(()=>clearInterval(window.__adaptiveTimer));
  summary.adaptive = await page.evaluate(() => ({ quality: window.__DESCENT_SCENE__?.getState?.()?.quality, events: window.__qualityEvents || [] }));
  await client.send('Emulation.setCPUThrottlingRate', { rate: 1 });
}
await writeFile(path.join(output, `${label}-summary.json`), json(summary));
console.log(JSON.stringify({...summary,network:undefined,networkRequests:summary.network.length}, null, 2));
await browser.close();
