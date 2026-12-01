import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { assert, browserEnvironment, cli, defaultViewports, jump, launchBrowser, monitor, outputDir, ready, sceneSnapshot, showIndex, viewports, writeJson } from './common.mjs';
import { auditEnglishHan } from './han-audit.mjs';

const { values, positionals } = cli({ viewports: { type: 'string', default: defaultViewports } }, 'Usage: node scripts/qa/capture.mjs URL LABEL [--out DIR] [--viewports 1440x900,375x667]');
const [baseUrl, label] = positionals;
assert(baseUrl && label, 'URL and LABEL are required; use --help.');
const out = outputDir(values.out, label);
const sizes = viewports(values.viewports);
const file = join(out, 'capture.json');
const results = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).filter(x => !sizes.some(s => s.dim === x.dim)) : [];
const browser = await launchBrowser();
try {
  for (const { dim, width, height } of sizes) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    try {
      const page = await context.newPage();
      const health = monitor(page);
      const url = new URL(baseUrl);
      url.searchParams.set('hold', '');
      await ready(page, url.href);
      await page.waitForTimeout(1200);
      const result = { dim, url: page.url(), title: await page.title(), ...health, scenes: [], browser: { ...browserEnvironment, version: browser.version() } };
      result.environment = await page.evaluate(() => {
        const rect = element => {
          const r = element.getBoundingClientRect();
          return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, width: r.width, height: r.height, text: element.innerText, display: getComputedStyle(element).display };
        };
        const canvas = document.querySelector('canvas');
        const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
        const debug = gl?.getExtension('WEBGL_debug_renderer_info');
        return {
          userAgent: navigator.userAgent, webgl: !!gl, renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
          html: document.documentElement.className, language: document.documentElement.lang,
          marks: performance.getEntriesByType('mark').map(x => ({ name: x.name, startTime: x.startTime })),
          bodyText: document.body.innerText,
          links: [...document.querySelectorAll('a')].map(a => ({ text: a.textContent.trim(), href: a.getAttribute('href'), lang: a.getAttribute('lang'), ariaLabel: a.getAttribute('aria-label') })),
          dataC: [...document.querySelectorAll('[data-c]')].map(e => ({ text: e.textContent.trim(), c: e.dataset.c, className: e.className })),
          scrollWidth: document.documentElement.scrollWidth, innerWidth,
          headerLayout: {
            brand: rect(document.querySelector('.brand')), external: rect(document.querySelector('.ext-nav')),
            links: [...document.querySelectorAll('.ext-nav a')].map(rect),
          },
        };
      });
      result.hanAudit = await auditEnglishHan(page);
      for (const [scene, fraction] of [['hero', 0], ['chapter1', .17], ['chapter2', .337], ['chapter3', .56], ['chapter4', .835], ['index', 1.01]]) {
        if (scene === 'index') await showIndex(page);
        else await jump(page, fraction);
        if (scene.startsWith('chapter')) {
          await page.waitForFunction(i => document.querySelectorAll('.panel')[i]?.classList.contains('on'), Number(scene.slice(7)) - 1, { timeout: 15_000 });
        }
        await page.screenshot({ path: join(out, `${dim}-${scene}.png`) });
        result.scenes.push(await sceneSnapshot(page, scene));
        if (width <= 820 && scene === 'chapter1') {
          const toggle = page.locator('.panel.on .sheet-tog');
          await toggle.click();
          await page.waitForTimeout(250);
          result.sheetOpen = await toggle.getAttribute('aria-expanded');
          await page.screenshot({ path: join(out, `${dim}-sheet-open.png`) });
          await toggle.click();
          result.sheetClosed = await toggle.getAttribute('aria-expanded');
          assert(result.sheetOpen === 'true' && result.sheetClosed === 'false', `${dim}: sheet did not expand and collapse.`);
        }
      }
      results.push(result);
      writeJson(file, results);
      console.log(JSON.stringify({ label, dim, renderer: result.environment.renderer, index: result.scenes.at(-1).index.className, ...health }));
      assert(result.environment.scrollWidth <= width, `${dim}: horizontal overflow.`);
      if (width <= 820) {
        const { brand, external } = result.environment.headerLayout;
        assert(brand.y < external.bottom && external.y < brand.bottom, `${dim}: header links wrapped onto a third row.`);
        assert(brand.right <= external.x + 1, `${dim}: brand overlaps header links.`);
      }
      assert(!result.hanAudit?.unexpected.length, `${dim}: unexpected Han text or attributes on English page; inspect ${file}.`);
      if (result.hanAudit) assert(result.hanAudit.screenshotAlt?.trim(), `${dim}: Google Translate screenshot needs translated alternative text.`);
      if (width >= 1366 && height >= 768) {
        const index = result.scenes.at(-1);
        assert(index.index.className.includes('idx-pin'), `${dim}: desktop index does not fit one screen.`);
        for (const name of ['越城嶺', '都龐嶺', '萌渚嶺', '騎田嶺', '大庾嶺']) {
          assert(index.labels.some(label => label.c === name && label.visible), `${dim}: ${name} is missing from the index overview.`);
        }
      }
      // The preserved Yue baseline still fits/pins at this size. Only the longer new English index must fall back.
      if (width === 1440 && height === 700 && result.environment.language === 'en') assert(!result.scenes.at(-1).index.className.includes('idx-pin'), '1440x700: English short viewport should use the plain index.');
      assert(!health.errors.length && !health.responses.length, `${dim}: console/page or HTTP errors; inspect ${file}.`);
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
