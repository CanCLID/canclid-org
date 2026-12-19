import { join } from 'node:path';
import { assert, cli, launchBrowser, monitor, outputDir, ready, viewports, writeJson } from './common.mjs';

const { values, positionals } = cli({ viewports: { type: 'string', default: '320x568,375x667,390x844,430x932' } },
  'Usage: node scripts/qa/mobile-finale.mjs ORIGIN [--out DIR] [--viewports 375x667]\nChecks the final map view and project index in both scroll directions and languages.');
assert(positionals[0], 'Provide the origin of a running site.');
const out = outputDir(values.out, 'mobile-finale');

async function sample(page, y) {
  return page.evaluate(async target => {
    // Instant jumps make geometry reproducible. Allow the scroll handler, scene and style updates to run.
    scrollTo({ top: target, behavior: 'instant' });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const rect = selector => {
      const { top, bottom, height } = document.querySelector(selector).getBoundingClientRect();
      return { top, bottom, height };
    };
    const index = document.querySelector('#all');
    // A jump can skip the scroll distance in which the index normally fades in.
    await Promise.all(index.getAnimations().map(animation => animation.finished));
    const indexTop = index.getBoundingClientRect().top;
    const headerBottom = document.querySelector('.hd').getBoundingClientRect().bottom;
    const hit = document.elementFromPoint(12, Math.min(innerHeight - 1, indexTop + 8));
    const cities = ['廣州', '香港'].map(name => {
      const selector = `.lb[data-c="${name}"]`;
      return { name, ...rect(selector), opacity: Number(getComputedStyle(document.querySelector(selector)).opacity) };
    });
    return {
      y: scrollY, pin: rect('.pin'), index: rect('#all'), headerBottom, marks: rect('.river-marks'), cities,
      indexActive: !index.inert && getComputedStyle(index).pointerEvents !== 'none',
      indexPainted: Number(getComputedStyle(index).opacity) > 0 && !!hit && index.contains(hit),
      pinnedIndex: index.classList.contains('idx-pin'), sheet: document.querySelector('.panel.on')?.id ?? null,
      currentChapter: document.querySelector('.mark[aria-current="true"]')?.dataset.idx ?? null,
    };
  }, y);
}

const browser = await launchBrowser();
const results = [];
try {
  for (const { dim, width, height } of viewports(values.viewports)) {
    for (const route of ['/', '/en/']) {
      const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, reducedMotion: 'reduce' });
      try {
        const page = await context.newPage();
        const health = monitor(page);
        await ready(page, new URL(route, positionals[0]).href);
        await page.locator('.scene-loader').waitFor({ state: 'hidden' });
        const { start, span } = await page.evaluate(() => ({
          start: scrollY + document.querySelector('.stage').getBoundingClientRect().top,
          span: document.querySelector('.scroll-spacer').offsetHeight,
        }));
        const end = start + span;
        const id = `${route} ${dim}`;
        const result = { route, dim, ...health };
        results.push(result);
        result.opening = await sample(page, start);
        assert(result.opening.marks.bottom <= result.opening.headerBottom + 1,
          `${id}: the chapter navigation wraps over the moving map.`);
        result.chapter = await sample(page, start + .835 * span);
        assert(result.chapter.sheet === 'ch3' && result.chapter.currentChapter === '3', `${id}: last chapter is inactive.`);
        result.panStart = await sample(page, start + .8901 * span);
        result.panMiddle = await sample(page, start + .94 * span);
        result.entering = await sample(page, start + .97 * span);
        assert(result.entering.index.top < height && result.entering.index.top > height * .8 && result.entering.indexActive && result.entering.indexPainted,
          `${id}: the entering index is hidden or unresponsive.`);
        result.overview = await sample(page, start + .99 * span);
        const hongKong = [result.panStart, result.panMiddle, result.overview].map(state =>
          state.cities.find(city => city.name === '香港'));
        assert(hongKong.every(city => city.opacity > .15) && hongKong[0].top - hongKong[1].top > 3 && hongKong[1].top - hongKong[2].top > 3,
          `${id}: Hong Kong did not rise through the middle of the final pan: ${hongKong.map(city => Math.round(city.top)).join(' → ')}.`);
        result.end = await sample(page, end);
        const endView = result.end;
        assert(!endView.sheet && !endView.pinnedIndex && endView.indexActive && Math.abs(endView.index.top - height * .64) < 3,
          `${id}: final overview does not share the screen with the plain index.`);
        for (const [i, city] of endView.cities.entries()) {
          assert(city.opacity > .15 && city.top >= endView.headerBottom - 1 && city.bottom <= endView.index.top + 1,
            `${id}: ${city.name} is hidden by the header or index in the final overview.`);
          assert(result.opening.cities[i].top - city.top > height * .18,
            `${id}: ${city.name} stayed at opening-title height in the final overview.`);
          assert(Math.abs(result.overview.cities[i].top - city.top) < 3,
            `${id}: the final camera framing for ${city.name} moved after the overview hold began.`);
        }
        result.scrolled = await sample(page, end + height * .5);
        const delta = result.scrolled.y - endView.y;
        assert(delta > height * .49 && Math.abs(endView.pin.top - result.scrolled.pin.top - delta) < 2 &&
          Math.abs(endView.index.top - result.scrolled.index.top - delta) < 2,
          `${id}: map and list did not move up together beyond the end of the story.`);

        await page.locator('#all').focus();
        const links = page.locator('#all .idx a.wk');
        assert(await links.count() === 9, `${id}: index must include all nine project links.`);
        for (const link of await links.all()) {
          await page.keyboard.press('Tab');
          assert(await link.evaluate(el => el === document.activeElement), `${id}: index project link is unreachable by keyboard.`);
        }
        result.backAtEnd = await sample(page, end);
        result.backAtChapter = await sample(page, start + .835 * span);
        result.backAtOpening = await sample(page, start);
        for (const [forward, reverse] of [[endView, result.backAtEnd], [result.chapter, result.backAtChapter], [result.opening, result.backAtOpening]]) {
          assert(forward.sheet === reverse.sheet && forward.currentChapter === reverse.currentChapter && forward.indexActive === reverse.indexActive &&
            Math.abs(forward.pin.top - reverse.pin.top) < 2 && Math.abs(forward.index.top - reverse.index.top) < 2,
            `${id}: returning to scrollY=${forward.y} changed the layout or chapter state.`);
        }
        assert(!health.errors.length && !health.responses.length, `${id}: browser errors: ${JSON.stringify(health)}`);
        console.log(`${id}: final overview, project links and reverse scroll passed.`);
      } finally {
        writeJson(join(out, 'results.json'), results);
        await context.close();
      }
    }
  }
} finally { await browser.close(); }
