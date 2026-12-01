import { chromium } from 'playwright';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

export const defaultOutput = join(tmpdir(), 'canclid-english-qa');
export const defaultViewports = '1440x900,1366x768,375x667,1920x961,320x568,390x844';
export const browserEnvironment = {
  path: process.env.CHROME_PATH || (existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : 'Playwright Chromium'),
  renderer: process.env.QA_RENDERER === 'native' ? 'native (query actual renderer in capture)' : 'SwiftShader software rendering',
  headless: process.env.QA_HEADLESS !== '0',
  browserPlugin: 'Browser plugin not available; regular Playwright',
};

export function cli(options, usage) {
  const parsed = parseArgs({ options: { help: { type: 'boolean', short: 'h' }, out: { type: 'string' }, ...options }, allowPositionals: true });
  if (parsed.values.help) {
    console.log(`${usage}\n\n--out DIR defaults to ${defaultOutput}.\nCHROME_PATH overrides Chrome; otherwise /usr/bin/google-chrome or Playwright Chromium.\nQA_RENDERER=native disables forced SwiftShader. QA_HEADLESS=0 opens Chrome.\nBrowser artifacts are written outside the repository by default.`);
    process.exit(0);
  }
  return parsed;
}

export function outputDir(out, label = '') {
  if (label && !/^[a-zA-Z0-9_-]+$/.test(label)) throw new Error('Output label must contain letters, digits, underscores or hyphens.');
  const dir = resolve(out || defaultOutput, label);
  mkdirSync(dir, { recursive: true });
  return dir;
}

export function writeJson(file, value) {
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

export function viewports(value = defaultViewports) {
  return value.split(',').map(dim => {
    if (!/^\d+x\d+$/.test(dim)) throw new Error(`Invalid viewport ${dim}; use WIDTHxHEIGHT.`);
    const [width, height] = dim.split('x').map(Number);
    if (width < 1 || height < 1) throw new Error(`Invalid viewport ${dim}.`);
    return { dim, width, height };
  });
}

export async function launchBrowser() {
  const args = ['--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist'];
  if (process.env.QA_RENDERER !== 'native') args.push('--use-angle=swiftshader', '--enable-unsafe-swiftshader');
  return chromium.launch({
    headless: browserEnvironment.headless,
    ...(browserEnvironment.path !== 'Playwright Chromium' ? { executablePath: browserEnvironment.path } : {}),
    args,
  });
}

export function monitor(page) {
  const data = { errors: [], warnings: [], responses: [] };
  page.on('pageerror', e => data.errors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error') data.errors.push(m.text());
    if (m.type() === 'warning') data.warnings.push(m.text());
  });
  page.on('response', r => { if (r.status() >= 400) data.responses.push({ url: r.url(), status: r.status() }); });
  return data;
}

export function assert(ok, reason) {
  if (!ok) throw new Error(reason);
}

export async function ready(page, url) {
  await page.goto(url, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForFunction(() => document.documentElement.classList.contains('gl-on') && performance.getEntriesByName('scene:built').length > 0, null, { timeout: 180_000 });
  await page.evaluate(() => document.fonts.ready);
  assert((await page.locator('body').innerText()).trim().length > 100, 'Page has no meaningful content.');
  assert(await page.locator('astro-error-overlay, vite-error-overlay').count() === 0, 'Framework error overlay is present.');
}

export async function jump(page, fraction) {
  await page.evaluate(f => {
    const stage = document.querySelector('.stage');
    const span = document.querySelector('.scroll-spacer').offsetHeight;
    window.scrollTo(0, window.scrollY + stage.getBoundingClientRect().top + span * f);
  }, fraction);
  await page.waitForTimeout(600);
}

export async function showIndex(page) {
  await jump(page, 1.01);
  const link = page.locator('.ext-nav a[href="#all"]');
  if (await link.isVisible()) await link.click();
  else await page.evaluate(() => window.scrollTo(0, window.scrollY + document.querySelector('#all').getBoundingClientRect().top - 100));
  await page.waitForTimeout(600);
}

export async function sceneSnapshot(page, scene) {
  return page.evaluate(name => {
    const box = el => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height, visible: r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && getComputedStyle(el).opacity !== '0' && getComputedStyle(el).visibility !== 'hidden', text: el.textContent.trim(), className: el.className, inert: el.inert };
    };
    return {
      scene: name, scrollY, html: document.documentElement.className,
      index: box(document.querySelector('#all')), hero: box(document.querySelector('.hero')),
      panels: [...document.querySelectorAll('.panel')].map(box),
      labels: [...document.querySelectorAll('.lb')].filter(e => getComputedStyle(e).opacity !== '0').map(e => ({ c: e.dataset.c, ...box(e) })),
      nav: [...document.querySelectorAll('.mark')].map(box), head: box(document.querySelector('.hd')),
    };
  }, scene);
}
