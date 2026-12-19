import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import lighthouse from 'lighthouse';
import { launch } from 'chrome-launcher';
import { chromium as playwright } from 'playwright-core';
import AxeBuilder from '@axe-core/playwright';
import { chromiumEnvironment } from './chromium.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const label = process.argv.find((arg) => arg.startsWith('--label='))?.split('=')[1] || 'optimized';
const base = process.env.AUDIT_URL || 'http://127.0.0.1:4173';
const output = path.join(root, 'artifacts', 'audits');
const only = process.argv.find((arg) => arg.startsWith('--only='))?.split('=')[1];
const routes = process.argv.find((arg) => arg.startsWith('--routes='))?.split('=')[1]?.split(',') || ['/', '/specimens'];
const fast4g = { rttMs: 40, throughputKbps: 9216, requestLatencyMs: 0, downloadThroughputKbps: 9216, uploadThroughputKbps: 3072, cpuSlowdownMultiplier: 4 };
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

async function lighthouseAudit() {
  const environment = await chromiumEnvironment();
  const chrome = await launch({ chromePath: environment.executablePath, chromeFlags: [...environment.args, '--headless=new'], port: 0 });
  try {
    const result = await lighthouse(base, { port: chrome.port, output: ['json', 'html'], logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'], formFactor: 'mobile', screenEmulation: { mobile: true, width: 390, height: 844, deviceScaleFactor: 1, disabled: false }, throttlingMethod: 'simulate', throttling: fast4g });
    if (!result?.lhr) throw new Error('Lighthouse returned no report.');
    const report = result.lhr;
    await writeFile(path.join(output, `${label}-lighthouse.json`), result.report[0]);
    await writeFile(path.join(output, `${label}-lighthouse.html`), result.report[1]);
    const metrics = report.audits.metrics?.details?.items?.[0] || {};
    const summary = { url: base, profile: 'Fast 4G / CPU 4x simulated; 390x844; DPR 1', throttling: fast4g, scores: Object.fromEntries(Object.entries(report.categories).map(([key, value]) => [key, Math.round(value.score * 100)])), lcp: metrics.largestContentfulPaint, tbt: metrics.totalBlockingTime, cls: metrics.cumulativeLayoutShift, fcp: metrics.firstContentfulPaint, speedIndex: metrics.speedIndex, transferBytes: report.audits['total-byte-weight']?.numericValue, opportunities: Object.values(report.audits).filter((audit) => audit.details?.type === 'opportunity' && audit.score !== null && audit.score < .9).map((audit) => ({ id: audit.id, title: audit.title, savingsMs: audit.details?.overallSavingsMs, score: audit.score })), failures: Object.values(report.audits).filter((audit) => audit.score !== null && audit.score < .9 && audit.details?.type !== 'opportunity').map((audit) => ({ id: audit.id, title: audit.title, score: audit.score })) };
    await writeFile(path.join(output, `${label}-lighthouse-summary.json`), json(summary));
    console.log(JSON.stringify(summary, null, 2));
    return summary;
  } finally { await chrome.kill(); }
}

async function axeAudit() {
  const environment = await chromiumEnvironment();
  const browser = await playwright.launch({ executablePath: environment.executablePath, args: environment.args, headless: true });
  const results = [];
  try {
    for (const route of routes) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
      const page = await context.newPage();
      await page.goto(new URL(route, base).href, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.page', { timeout: 15000 });
      await page.waitForFunction(() => document.documentElement.classList.contains('animations-ready'), null, { timeout: 10000 }).catch(() => {});
      await page.keyboard.press('Escape');
      await page.waitForTimeout(1000);
      const report = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      const summary = { route, violations: report.violations.map((violation) => ({ id: violation.id, impact: violation.impact, description: violation.description, help: violation.help, nodes: violation.nodes.map((node) => ({ target: node.target, summary: node.failureSummary, html: node.html.slice(0, 220) })) })), passes: report.passes.length, incomplete: report.incomplete.map((item) => item.id) };
      results.push(summary);
      await context.close();
    }
  } finally { await browser.close(); }
  await writeFile(path.join(output, `${label}-axe.json`), json(results));
  console.log(JSON.stringify(results, null, 2));
  if(results.some((result)=>result.violations.length))process.exitCode=1;
  return results;
}

await mkdir(output, { recursive: true });
if (only !== 'axe') await lighthouseAudit();
if (only !== 'lighthouse') await axeAudit();
