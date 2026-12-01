import { join } from 'node:path';
import { assert, browserEnvironment, cli, launchBrowser, outputDir, ready, viewports, writeJson } from './common.mjs';

const { values, positionals } = cli({
  rounds: { type: 'string', default: '3' }, viewport: { type: 'string', default: '375x667' },
}, 'Usage: node scripts/qa/benchmark.mjs BASELINE_URL CANDIDATE_URL [--out DIR] [--rounds 3] [--viewport 375x667]\nAlternates versions in one tab. Cold cache, CPU 4x, 1.6 Mbps down / 750 Kbps up, 150 ms latency.\nRun this alone, after screenshot/interaction browsers have closed.');
const [baseline, candidate] = positionals;
assert(baseline && candidate, 'BASELINE_URL and CANDIDATE_URL are required; use --help.');
const rounds = Number(values.rounds);
assert(Number.isInteger(rounds) && rounds >= 1 && rounds <= 20, '--rounds must be an integer from 1 to 20.');
const [{ width, height }] = viewports(values.viewport);
const out = outputDir(values.out);
const browser = await launchBrowser();
const results = [];
try {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, downloadThroughput: 1_600_000 / 8, uploadThroughput: 750_000 / 8, latency: 150 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.addInitScript(() => {
    window.__qaMetrics = { lcp: [], shifts: [], longtasks: [] };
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
      await ready(page, url);
      await page.waitForTimeout(3000);
      const metrics = await page.evaluate(() => {
        const gl = document.querySelector('canvas').getContext('webgl2');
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
      page.off('pageerror', collectError);
      // CLS uses the largest window of shifts (at most 5s, gaps no more than 1s).
      let cls = 0, sessionValue = 0, sessionStart = -Infinity, lastShift = -Infinity;
      for (const shift of metrics.shifts) {
        if (shift.time - lastShift > 1000 || shift.time - sessionStart > 5000) { sessionStart = shift.time; sessionValue = 0; }
        sessionValue += shift.value;
        lastShift = shift.time;
        cls = Math.max(cls, sessionValue);
      }
      const fcp = metrics.paint.find(entry => entry.name === 'first-contentful-paint')?.time;
      const summary = {
        round, label, sceneBuiltMs: metrics.marks.find(entry => entry.name === 'scene:built')?.time,
        fcpMs: fcp, lcpMs: metrics.lcp.at(-1)?.time, cls,
        // This is observed long-task blocking through the fixed cutoff, not Lighthouse TBT.
        observedBlockingMs: metrics.longtasks.filter(entry => entry.time >= (fcp || 0)).reduce((sum, entry) => sum + Math.max(0, entry.duration - 50), 0),
        transferBytes: metrics.resources.reduce((sum, entry) => sum + entry.transferSize, metrics.navigation.transferSize),
        resourcesWithUnavailableSize: metrics.resources.filter(entry => entry.transferSize === 0 && entry.encodedBodySize === 0).length,
        errors,
      };
      results.push({ ...summary, ...metrics });
      writeJson(join(out, 'benchmark.json'), {
        environment: { ...browserEnvironment, version: browser.version(), viewport: `${width}x${height}`, cpuRate: 4, downMbps: 1.6, upKbps: 750, latencyMs: 150, reducedMotion: 'reduce', coldCache: true, sameTab: true, observation: 'Through 3 seconds after scene built and fonts ready; observedBlockingMs is not Lighthouse TBT.' },
        results,
      });
      console.log(JSON.stringify(summary));
      assert(!errors.length, `${label}: runtime errors invalidate benchmark; inspect ${out}/benchmark.json.`);
    }
  }
} finally { await browser.close(); }
