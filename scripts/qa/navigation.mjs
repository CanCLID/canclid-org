import { join } from 'node:path';
import { assert, cli, jump, launchBrowser, monitor, outputDir, ready, viewports, writeJson } from './common.mjs';
import { auditEnglishHan } from './han-audit.mjs';

const { values, positionals } = cli({ viewports: { type: 'string', default: '1440x900,320x568' } },
  'Usage: node scripts/qa/navigation.mjs ORIGIN [--out DIR] [--viewports 1440x900,320x568]\nChecks keyboard and touch paths, map readings, shared URLs and audio recovery in both languages.');
assert(positionals[0], 'Provide the origin of a running site.');
const out = outputDir(values.out, 'navigation');

async function atChapter(page, hash) {
  await page.waitForFunction(id => location.hash === id && document.querySelector('.panel.on:not([inert])')?.id === id.slice(1)
    && document.querySelector('.mark[aria-current="true"]')?.hash === id, hash, { timeout: 10_000 });
}

async function readings(page, filename) {
  const button = page.locator('[data-readings="0"]');
  await button.press('Enter');
  const dialog = page.locator('#place-readings');
  await dialog.waitFor({ state: 'visible' });
  assert(await dialog.locator('[data-scope="chapter"][aria-pressed="true"]').count()
    && await dialog.locator('li:visible').count() === 5, 'Readings should open at the five first-chapter sights.');
  await page.screenshot({ path: join(out, filename) });
  await dialog.locator('[data-scope="all"]').press('Enter');
  const items = dialog.locator('li:visible');
  assert(await items.count() === 144, 'The full map should contain all 144 names.');
  const search = dialog.locator('input[type="search"]');
  const pronunciation = await page.locator('.labels [data-c="廣州"] .lj').textContent();
  for (const query of ['廣州', 'Canton', pronunciation.trim()]) {
    assert(query, 'Map label has no reading.');
    await search.fill(query);
    assert((await items.allTextContents()).some(text => text.includes('廣州')), `Canton missing for ${query}.`);
    assert(await items.count() < 144, `No filtering for ${query}.`);
  }
  await search.fill('no-such-place-xyz');
  assert(!await items.count() && await dialog.locator('[role="status"]').isVisible(), 'Missing empty search state.');
  const audit = await auditEnglishHan(page);
  assert(!audit?.unexpected.length, `Untranslated reading controls: ${JSON.stringify(audit?.unexpected)}`);
  // Escape should close and restore focus even when a search field has text.
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await page.locator('[data-readings="0"]:focus').waitFor();
  assert(await page.locator('[data-map-hint]').isHidden(), 'The discovery hint should be dismissed after exploring.');
}

async function touchTargets(page) {
  const small = await page.locator('.mark, .lang-switch, #ch0 .wl a, #ch0 [data-readings], #ch0 .sheet-tog').evaluateAll(nodes => nodes.flatMap(el => {
    const { height, width } = el.getBoundingClientRect();
    const valid = el.closest('.panel') ? height >= 40 : width >= 32 && height >= 32;
    return valid ? [] : [{ name: el.innerText, height, width }];
  }));
  assert(!small.length, `Small targets: ${JSON.stringify(small)}`);
  const fits = await page.locator('.hd').evaluate(el => el.offsetHeight <= 79 && el.scrollWidth <= innerWidth
    && el.querySelector('.river-marks').getBoundingClientRect().bottom <= el.getBoundingClientRect().bottom + 1);
  assert(fits, 'Header no longer fits two rows.');
}

async function audioRecovery(page, route) {
  // Corrupt the file itself so we exercise the media error path without hiding unrelated HTTP errors.
  const mp3 = '**/audio/*.mp3';
  await page.route(mp3, request => request.fulfill({ contentType: 'audio/mpeg', body: 'invalid audio' }));
  await ready(page, new URL(`${route}?hold&audio#ch3`, positionals[0]).href);
  await atChapter(page, '#ch3');
  const retry = page.locator('#zg-retry');
  if (!await retry.isVisible()) await page.locator('#zg-btn').press('Enter');
  await retry.waitFor({ state: 'visible' });
  const message = await page.locator('#zg-error').innerText();
  assert(message.trim() && await page.locator('#zg-quote').isVisible(), 'Failure must keep the original quote and show an error.');
  assert((await retry.innerText()).trim() === (route === '/' ? '重試' : 'Retry'), 'Incorrect retry label.');
  await page.unroute(mp3);
  await retry.press('Enter');
  await page.waitForFunction(() => document.querySelector('#zg-audio').currentTime > 0);
  assert(!await retry.isVisible() && !await page.locator('#zg-error').isVisible(), 'Stale error after successful retry.');
  await page.locator('.mark[href="#ch2"]').click();
  await atChapter(page, '#ch2');
  await page.waitForFunction(() => document.querySelector('#zg-audio').paused);
  assert(await page.locator('#zg-audio').evaluate(el => el.currentTime > 0), 'Leaving the chapter lost the playback position.');
}

const browser = await launchBrowser();
const results = [];
try {
  for (const { dim, width, height } of viewports(values.viewports)) for (const route of ['/', '/en/']) {
    const phone = width <= 820;
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: phone, isMobile: phone, reducedMotion: 'reduce' });
    const health = monitor(page);
    try {
      await ready(page, new URL(`${route}?hold`, positionals[0]).href);
      await page.locator('.scene-loader').waitFor({ state: 'hidden' });
      await page.keyboard.press('Tab');
      await page.locator('.skip-link:focus').waitFor();
      await page.keyboard.press('Enter');
      await page.locator('#main-heading:focus').waitFor();
      await page.keyboard.press('Tab');
      await page.locator('.hint[href="#ch0"]:focus').waitFor();
      assert(await page.locator('#readings-hint').isVisible(), 'Keyboard discovery cue is hidden.');
      const initial = await page.evaluate(() => history.length);
      await page.keyboard.press('Enter');
      await atChapter(page, '#ch0');
      await page.locator('#ch0-h:focus').waitFor();
      await page.keyboard.press('Tab');
      assert(await page.locator('#ch0 :focus').count(), 'Tab after a chapter jump skipped its controls.');
      if (phone) {
        await page.locator('#ch0 .sheet-tog').tap();
        await touchTargets(page);
      }
      for (const [href, label] of [['https://pypi.org/project/ToJyutping/', 'PyPI'], ['https://www.npmjs.com/package/to-jyutping', 'npm']]) {
        const link = page.locator(`#ch0 a[href="${href}"]`);
        assert((await link.innerText()).includes(label), `Missing ${label} destination label.`);
      }
      const name = `${route === '/' ? 'yue' : 'en'}-${dim}`;
      await readings(page, `${name}-readings.png`);
      await page.screenshot({ path: join(out, `${name}-tools.png`) });
      await page.locator('.mark[href="#ch1"]').press('Enter');
      await atChapter(page, '#ch1');
      await page.locator('#ch1-h:focus').waitFor();
      assert(await page.locator('#ch1 a[href="https://jyutping.net"]').isVisible(), 'Missing input method download.');
      assert(await page.evaluate(() => history.length) === initial + 2, 'Explicit chapter jumps should add one history entry each.');
      await page.goBack();
      await atChapter(page, '#ch0');
      await page.goForward();
      await atChapter(page, '#ch1');
      await jump(page, .56);
      await atChapter(page, '#ch2');
      assert(await page.evaluate(() => history.length) === initial + 2, 'Passive scrolling added a history entry.');
      await page.goBack();
      await atChapter(page, '#ch0');
      await page.goForward();
      await atChapter(page, '#ch2');
      // A fresh document must not inherit another visitor's sheet state from a shared URL.
      await ready(page, new URL(`${route}?hold&shared#ch1`, positionals[0]).href);
      await atChapter(page, '#ch1');
      if (phone) assert(!await page.locator('#ch1.open').count(), 'A shared mobile link should open with a preview.');
      else {
        await page.locator('.ext-nav a[href="#all"]').press('Enter');
        await page.locator('#all-heading:focus').waitFor();
        const links = await page.locator('#all a').count();
        for (let i = 0; i <= links; i++) await page.keyboard.press('Tab');
        await page.locator('.play-btn:focus').waitFor();
        await page.keyboard.press('Enter');
        await page.locator('html.playing').waitFor();
        await page.keyboard.press('Escape');
        await page.locator('html:not(.playing) .play-btn:focus').waitFor();
        await audioRecovery(page, route);
      }
      results.push({ route, dim, ...health });
      writeJson(join(out, 'results.json'), results);
      assert(!health.errors.length && !health.responses.length, `${route} ${dim}: inspect ${out}/results.json for errors.`);
      console.log(`${route} ${dim} passed`);
    } finally { await page.close(); }
  }
} finally { await browser.close(); }
