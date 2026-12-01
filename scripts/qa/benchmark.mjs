import { join } from 'node:path';
import { assert, browserEnvironment, cli, launchBrowser, outputDir, viewports, writeJson } from './common.mjs';

const { values, positionals } = cli({
  mobile: { type: 'boolean' }, rounds: { type: 'string', default: '3' }, viewport: { type: 'string', default: '375x667' },
}, 'Usage: node scripts/qa/benchmark.mjs BASELINE_URL CANDIDATE_URL [--out DIR] [--rounds 3] [--viewport 375x667] [--mobile]\nAlternates versions in one tab. Cold cache, CPU 4x, 1.6 Mbps down / 750 Kbps up, 150 ms latency.\n--mobile uses touch, DPR 2, normal motion and two 10-second scrolls per load.\nRun this alone, after screenshot/interaction browsers have closed.');
const [baseline, candidate] = positionals;
assert(baseline && candidate, 'BASELINE_URL and CANDIDATE_URL are required; use --help.');
const rounds = Number(values.rounds);
assert(Number.isInteger(rounds) && rounds >= 1 && rounds <= 20, '--rounds must be an integer from 1 to 20.');
const [{ width, height }] = viewports(values.viewport);
const out = outputDir(values.out);
const browser = await launchBrowser();
const results = [];
const deviceScaleFactor = values.mobile ? 2 : 1;
const reducedMotion = values.mobile ? 'no-preference' : 'reduce';

// Sample browser animation-frame intervals along the same route on the first and second visit.
async function scrollRoute(page) {
  return page.evaluate(async () => {
    const stageTop = scrollY + document.querySelector('.stage').getBoundingClientRect().top;
    const distance = document.querySelector('.scroll-spacer').offsetHeight * 0.96;
    const panels = [...document.querySelectorAll('.panel')];
    const samples = new Map();
    let segment = 'overview';
    let start;
    let last;
    await new Promise(resolve => {
      function advance(now) {
        start ??= now;
        if (last !== undefined) {
          if (!samples.has(segment)) samples.set(segment, []);
          samples.get(segment).push(now - last);
        }
        last = now;
        segment = panels.find(panel => panel.classList.contains('on'))?.id || 'overview';
        const fraction = Math.min(1, (now - start) / 10_000);
        scrollTo({ top: stageTop + distance * fraction, behavior: 'instant' });
        if (fraction < 1) requestAnimationFrame(advance);
        else resolve();
      }
      requestAnimationFrame(advance);
    });
    return Object.fromEntries([...samples].map(([id, gaps]) => {
      gaps.sort((a, b) => a - b);
      return [id, {
        frames: gaps.length,
        p50: gaps[Math.ceil(gaps.length * .5) - 1],
        p95: gaps[Math.ceil(gaps.length * .95) - 1],
        max: gaps.at(-1),
        over50ms: gaps.filter(gap => gap > 50).length,
      }];
    }));
  });
}
try {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, reducedMotion, isMobile: !!values.mobile, hasTouch: !!values.mobile });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, downloadThroughput: 1_600_000 / 8, uploadThroughput: 750_000 / 8, latency: 150 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.addInitScript(() => {
    window.__qaMetrics = { lcp: [], shifts: [], longtasks: [] };
    window.addEventListener('scene:ready', () => performance.mark('qa:scene-ready'), { once: true });
    window.addEventListener('scene:fallback', () => performance.mark('qa:scene-fallback'), { once: true });
    for (const type of ['largest-contentful-paint', 'layout-shift', 'longtask']) {
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          if (type === 'largest-contentful-paint') window.__qaMetrics.lcp.push({ time: entry.startTime, size: entry.size, element: entry.element?.outerHTML.slice(0, 180) });
          if (type === 'layout-shift' && !entry.hadRecentInput) window.__qaMetrics.shifts.push({ time: entry.startTime, value: entry.value });
          if (type === 'longtask') window.__qaMetrics.longtasks.push({ time: entry.startTime, duration: entry.duration });
        }
      }).observe({ type, buffered: true });
    }
  });
  for (let round = 1; round <= rounds; round++) {
    const order = round % 2 ? [['baseline', baseline], ['candidate', candidate]] : [['candidate', candidate], ['baseline', baseline]];
    for (const [label, url] of order) {
      const errors = [];
      const collectError = error => errors.push(error.message);
      page.on('pageerror', collectError);
      await page.goto('about:blank');
      await cdp.send('Network.clearBrowserCache');
      await page.goto(url, { waitUntil: 'load', timeout: 180_000 });
      await page.waitForFunction(() => {
        const html = document.documentElement.classList;
        if (html.contains('nogl') || performance.getEntriesByName('qa:scene-ready').length) return true;
        // Archived baselines before the loading screen only marked scene:built.
        return !document.getElementById('scene-loader') && html.contains('gl-on') &&
          performance.getEntriesByName('scene:built').length > 0;
      }, null, { timeout: 180_000 });
      await page.evaluate(() => document.fonts.ready);
      assert((await page.locator('body').innerText()).trim().length > 100, 'Page has no meaningful content.');
      assert(await page.locator('astro-error-overlay, vite-error-overlay').count() === 0, 'Framework error overlay.');
      await page.waitForTimeout(3000);
      const metrics = await page.evaluate(() => {
        const gl = document.documentElement.classList.contains('gl-on') ? document.querySelector('canvas.gl').getContext('webgl2') : null;
        const debug = gl?.getExtension('WEBGL_debug_renderer_info');
        return {
          url: location.href, html: document.documentElement.className, fonts: document.fonts.status,
          renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
          paint: performance.getEntriesByType('paint').map(entry => ({ name: entry.name, time: entry.startTime })),
          marks: performance.getEntriesByType('mark').map(entry => ({ name: entry.name, time: entry.startTime })),
          navigation: performance.getEntriesByType('navigation')[0].toJSON(),
          resources: performance.getEntriesByType('resource').map(entry => ({ name: entry.name, transferSize: entry.transferSize, encodedBodySize: entry.encodedBodySize, decodedBodySize: entry.decodedBodySize, duration: entry.duration, initiatorType: entry.initiatorType })),
          observationEnd: performance.now(), ...window.__qaMetrics,
        };
      });
      // CLS uses the largest window of shifts (at most 5s, gaps no more than 1s).
      let cls = 0, sessionValue = 0, sessionStart = -Infinity, lastShift = -Infinity;
      for (const shift of metrics.shifts) {
        if (shift.time - lastShift > 1000 || shift.time - sessionStart > 5000) { sessionStart = shift.time; sessionValue = 0; }
        sessionValue += shift.value;
        lastShift = shift.time;
        cls = Math.max(cls, sessionValue);
      }
      const fcp = metrics.paint.find(entry => entry.name === 'first-contentful-paint')?.time;
      const mark = name => metrics.marks.find(entry => entry.name === name)?.time;
      const staticPage = metrics.html.split(' ').includes('nogl');
      const drawn = !staticPage && mark('qa:scene-ready') !== undefined;
      const scrolls = {};
      if (values.mobile && drawn) {
        scrolls.first = await scrollRoute(page);
        await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
        await page.waitForTimeout(1600);
        scrolls.revisit = await scrollRoute(page);
      }
      page.off('pageerror', collectError);
      const summary = {
        round, label,
        outcome: staticPage ? 'static' : drawn ? 'drawn' : 'built-only',
        sceneBuiltMs: mark('scene:built'), sceneReadyMs: mark('qa:scene-ready'),
        terrainMs: drawn ? mark('scene:terrain') - mark('scene:textures') : undefined,
        fcpMs: fcp, lcpMs: metrics.lcp.at(-1)?.time, cls,
        // This is observed long-task blocking through the fixed cutoff, not Lighthouse TBT.
        observedBlockingMs: metrics.longtasks.filter(entry => entry.time >= (fcp || 0)).reduce((sum, entry) => sum + Math.max(0, entry.duration - 50), 0),
        transferBytes: metrics.resources.reduce((sum, entry) => sum + entry.transferSize, metrics.navigation.transferSize),
        resourcesWithUnavailableSize: metrics.resources.filter(entry => entry.transferSize === 0 && entry.encodedBodySize === 0).length,
        errors,
      };
      results.push({ ...summary, ...metrics, scrolls });
      writeJson(join(out, 'benchmark.json'), {
        environment: { ...browserEnvironment, version: browser.version(), viewport: `${width}x${height}`, cpuRate: 4, downMbps: 1.6, upKbps: 750, latencyMs: 150, reducedMotion, deviceScaleFactor, coldCache: true, sameTab: true, observation: 'Through 3 seconds after scene ready or static fallback and fonts ready; observedBlockingMs is not Lighthouse TBT.' },
        results,
      });
      console.log(JSON.stringify(summary));
      assert(!errors.length, `${label}: runtime errors invalidate benchmark; inspect ${out}/benchmark.json.`);
    }
  }
  const fallbacks = results.filter(run => run.outcome === 'static');
  assert(!fallbacks.length, `${fallbacks.length} loads switched to the static page; inspect ${out}/benchmark.json.`);
} finally { await browser.close(); }
