import { join } from 'node:path';
import { assert, browserEnvironment, cli, launchBrowser, monitor, outputDir, viewports, writeJson } from './common.mjs';

const { values, positionals } = cli({ viewports: { type: 'string', default: '1440x900,375x667' } }, 'Usage: node scripts/qa/fallback.mjs ORIGIN [--out DIR] [--viewports 1440x900,375x667]\nTests both locales with JavaScript disabled and WebGL unavailable.');
assert(positionals[0], 'ORIGIN is required; use --help.');
const out = outputDir(values.out, 'fallback');
const browser = await launchBrowser();
const results = [];
try {
  for (const route of ['/', '/en/']) for (const mode of ['nojs', 'nogl']) for (const { width, height } of viewports(values.viewports)) {
    const context = await browser.newContext({ viewport: { width, height }, javaScriptEnabled: mode !== 'nojs', reducedMotion: 'reduce' });
    try {
      if (mode === 'nogl') await context.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          if (/webgl/i.test(type)) return null;
          return original.call(this, type, ...args);
        };
      });
      const page = await context.newPage();
      const health = monitor(page);
      await page.goto(new URL(route, positionals[0]).href, { waitUntil: 'load', timeout: 120_000 });
      if (mode === 'nogl') await page.waitForFunction(() => document.documentElement.classList.contains('nogl'));
      await page.evaluate(() => document.fonts.ready);
      const label = `${route === '/en/' ? 'en' : 'yue'}-${mode}-${width}x${height}`;
      await page.screenshot({ path: join(out, `${label}-hero.png`) });
      await page.locator('.mark[data-idx="1"]').click();
      await page.screenshot({ path: join(out, `${label}-chapter2.png`) });
      const snapshot = await page.evaluate(() => ({
        url: location.href, title: document.title, lang: document.documentElement.lang, html: document.documentElement.className,
        bodyText: document.body.innerText, overflow: document.documentElement.scrollWidth > innerWidth,
        canvasCount: document.querySelectorAll('canvas').length,
        panels: [...document.querySelectorAll('.panel')].map(e => ({ text: e.innerText, inert: e.inert, display: getComputedStyle(e).display, height: e.getBoundingClientRect().height })),
        indexClass: document.querySelector('#all').className, flatDisplay: getComputedStyle(document.querySelector('.flat')).display,
        links: [...document.querySelectorAll('a')].map(e => ({ href: e.getAttribute('href'), text: e.textContent.trim() })),
      }));
      const opposite = route === '/' ? '/en/' : '/';
      await page.locator('.lang-switch').focus();
      await page.keyboard.press('Enter');
      await page.waitForURL(url => url.pathname === opposite);
      const switchedLanguage = await page.locator('html').getAttribute('lang');
      const expectedWebglErrors = mode === 'nogl' ? health.errors.filter(error => /Error creating WebGL context|WebGLRenderer|WebGL.*unavailable/i.test(error)) : [];
      const unexpectedErrors = health.errors.filter(error => !expectedWebglErrors.includes(error));
      results.push({ label, environment: browserEnvironment, ...health, expectedWebglErrors, unexpectedErrors, ...snapshot, switchedLanguage });
      writeJson(join(out, 'results.json'), results);
      console.log(JSON.stringify({ label, html: snapshot.html, overflow: snapshot.overflow, unexpectedErrors, expectedWebglErrors, index: snapshot.indexClass, switchedLanguage }));
      assert(snapshot.bodyText.length > 100 && snapshot.panels.every(p => !p.inert && p.height > 0 && p.display !== 'none'), `${label}: fallback content is hidden.`);
      assert(!snapshot.overflow && !snapshot.indexClass.includes('idx-pin'), `${label}: fallback has overflow or pins index.`);
      // The original no-JS page is an ordinary document: only the JS WebGL
      // failure handler adds .nogl to reveal the SVG. Preserve that behavior.
      if (mode === 'nogl') assert(snapshot.flatDisplay !== 'none', `${label}: SVG fallback is hidden.`);
      assert(!unexpectedErrors.length && !health.responses.length, `${label}: unexpected errors; inspect ${out}.`);
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
