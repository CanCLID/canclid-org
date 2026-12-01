import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { assert, browserEnvironment, cli, jump, launchBrowser, monitor, outputDir, ready, showIndex, writeJson } from './common.mjs';
import { auditEnglishHan } from './han-audit.mjs';

const { values, positionals } = cli({}, 'Usage: node scripts/qa/interactions.mjs ORIGIN [--out DIR]\nTests / and /en/ with real clicks, keyboard input, audio and map controls.');
assert(positionals[0], 'ORIGIN is required; use --help.');
const out = outputDir(values.out, 'interactions');
const browser = await launchBrowser();
const results = [];
const hasHan = text => /[\u3400-\u9fff]/u.test(text || '');
try {
  for (const route of ['/', '/en/']) {
    const label = route === '/' ? 'yue' : 'en';
    for (const [width, height] of [[1440, 900], [375, 667]]) {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
      try {
        const page = await context.newPage();
        const health = monitor(page);
        await ready(page, new URL(`${route}?hold`, positionals[0]).href);
        const result = { route, viewport: `${width}x${height}`, title: await page.title(), environment: browserEnvironment, ...health, checks: {} };
        results.push(result);
        const save = () => writeJson(join(out, 'results.json'), results);
        const checks = result.checks;
        const checkHan = async state => {
          const audit = await auditEnglishHan(page);
          if (!audit) return;
          (checks.hanAudits ||= []).push({ state, ...audit });
          save();
          assert(!audit.unexpected.length, `${label}: unexpected Han text or attributes after ${state}; inspect ${out}.`);
        };
        await checkHan('initial load');
        if (width <= 820) {
          checks.sheets = [];
          const assertSheetState = async (index, expanded) => {
            const panel = page.locator('.panel').nth(index);
            const toggle = panel.locator('.sheet-tog');
            const state = {
              open: await panel.evaluate(el => el.classList.contains('open')),
              ariaExpanded: await toggle.getAttribute('aria-expanded'),
              text: (await toggle.innerText()).trim(),
            };
            const expectedLabel = label === 'en' ? (expanded ? 'Collapse' : 'Expand') : (expanded ? '收埋' : '展開');
            assert(state.open === expanded && state.ariaExpanded === String(expanded), `${label} chapter ${index + 1}: sheet expansion and ARIA did not match ${expanded}.`);
            assert(state.text === expectedLabel, `${label} chapter ${index + 1}: expected ${expectedLabel}, got ${state.text}.`);
            assert(await panel.evaluate(el => el.classList.contains('on') && !el.inert), `${label} chapter ${index + 1}: active sheet is hidden or inert.`);
            return state;
          };
          for (const [index, fraction] of [.17, .337, .56, .835].entries()) {
            await jump(page, fraction);
            const panel = page.locator('.panel').nth(index);
            const toggle = panel.locator('.sheet-tog');
            if (index === 0) {
              await assertSheetState(index, false);
              await toggle.click();
            }
            const beforeScroll = await assertSheetState(index, true);
            await page.screenshot({ path: join(out, `${label}-${width}-chapter${index + 1}-open.png`) });
            await page.evaluate(() => scrollBy(0, 80));
            await page.waitForTimeout(300);
            const afterScroll = await assertSheetState(index, true);
            checks.sheets.push({ chapter: index + 1, expanded: true, inheritedFromPreviousChapter: index > 0, persistedAfterPageScroll: true, beforeScroll, afterScroll });
            await checkHan(`chapter ${index + 1} sheet interaction`);
          }
          await jump(page, .17);
          await assertSheetState(0, true);
          await page.locator('.panel').nth(0).locator('.sheet-tog').click();
          const afterManualCollapse = await assertSheetState(0, false);
          await jump(page, .337);
          const nextChapter = await assertSheetState(1, false);
          checks.sheetManualCollapse = { fromChapter: 1, toChapter: 2, persistedAfterChapterChange: true, afterManualCollapse, nextChapter };
          await checkHan('manual sheet collapse and next chapter');
          save();
        } else {
          await jump(page, .337);
          const typing = page.locator('[data-typing-toggle]');
          checks.typingBefore = await typing.getAttribute('aria-label');
          await typing.click();
          checks.typingPlaying = await page.locator('jyutping-typing-demo').getAttribute('data-playing');
          checks.typingAfter = await typing.getAttribute('aria-label');
          assert(checks.typingPlaying === 'true', `${label}: typing demo did not play.`);
          await typing.click();
          assert(await page.locator('jyutping-typing-demo').getAttribute('data-playing') === 'false', `${label}: typing demo did not pause.`);
          await page.locator('[data-typing-replay]').click();
          checks.typingReplay = await page.locator('jyutping-typing-demo').getAttribute('data-playing');
          await page.locator('[data-typing-step="1"]').click();
          checks.typingStep = await page.locator('[data-typing-step="1"]').getAttribute('aria-current');
          assert(checks.typingStep === 'step', `${label}: typing demo did not select step.`);
          if (label === 'en') assert(!hasHan(checks.typingBefore + checks.typingAfter), 'English typing controls contain untranslated Han text.');
          await checkHan('typing play, pause, replay and step');
          save();

          await jump(page, .835);
          const audio = page.locator('#zg-btn');
          checks.audioBefore = await audio.getAttribute('aria-label');
          await audio.click();
          await page.waitForFunction(() => document.querySelector('#zg-btn')?.dataset.playing === 'true', null, { timeout: 15_000 });
          checks.audioAfter = await audio.getAttribute('aria-label');
          await audio.click();
          await page.waitForFunction(() => document.querySelector('#zg-audio').paused && document.querySelector('#zg-btn').dataset.playing === 'false', null, { timeout: 5000 });
          checks.audioPaused = await audio.getAttribute('data-playing');
          assert(checks.audioPaused === 'false', `${label}: audio did not pause.`);
          await page.locator('#zg-seek').focus();
          await page.keyboard.press('Home');
          await page.keyboard.press('ArrowRight');
          checks.audioSeek = await page.locator('#zg-seek').getAttribute('aria-valuetext');
          checks.audioSeekPosition = await page.locator('#zg-audio').evaluate(audio => audio.currentTime);
          assert(checks.audioSeekPosition > 0, `${label}: keyboard seek did not advance audio.`);
          checks.audioTime = await page.locator('#zg-time').innerText();
          await page.locator('#zg-audio').evaluate(audio => {
            window.__qaAudioEnded = false;
            audio.addEventListener('ended', () => { window.__qaAudioEnded = true; }, { once: true });
            if (!Number.isFinite(audio.duration)) throw new Error('Audio metadata unavailable for completion test.');
            audio.currentTime = Math.max(0, audio.duration - .15);
          });
          await audio.click();
          await page.waitForFunction(() => window.__qaAudioEnded && document.querySelector('#zg-audio').paused && document.querySelector('#zg-btn').dataset.playing === 'false', null, { timeout: 15_000 });
          checks.audioCompletion = await page.evaluate(() => ({ endedObserved: window.__qaAudioEnded, paused: document.querySelector('#zg-audio').paused, currentTime: document.querySelector('#zg-audio').currentTime, label: document.querySelector('#zg-btn').getAttribute('aria-label'), playing: document.querySelector('#zg-btn').dataset.playing }));
          assert(checks.audioCompletion.label === checks.audioBefore && checks.audioCompletion.currentTime < .5, `${label}: completed audio did not reset its play label and time.`);
          if (label === 'en') assert(!hasHan(checks.audioBefore + checks.audioAfter + checks.audioSeek), 'English audio state contains untranslated Han text.');
          await checkHan('audio play, pause and seek');
          save();

          await showIndex(page);
          const roam = page.locator('.play-btn');
          await roam.click();
          assert(await page.locator('html').evaluate(e => e.classList.contains('playing')), `${label}: map did not enter free roaming.`);
          checks.roamEntered = true;
          await page.waitForTimeout(600);
          const beforeRoam = await page.screenshot({ path: join(out, `${label}-roam-before.png`) });
          for (const key of ['w', 'a', 's', 'd', 'q', 'e']) {
            await page.keyboard.down(key);
            await page.waitForTimeout(200);
            await page.keyboard.up(key);
          }
          await page.mouse.move(900, 500);
          await page.mouse.wheel(0, -180);
          await page.mouse.down();
          await page.mouse.move(1000, 540, { steps: 5 });
          await page.mouse.up();
          await page.waitForTimeout(600);
          const afterRoam = await page.screenshot({ path: join(out, `${label}-roam.png`) });
          checks.roamFrames = { beforeSha256: createHash('sha256').update(beforeRoam).digest('hex'), afterSha256: createHash('sha256').update(afterRoam).digest('hex'), stillPlaying: await page.locator('html').evaluate(e => e.classList.contains('playing')) };
          assert(checks.roamFrames.beforeSha256 !== checks.roamFrames.afterSha256 && checks.roamFrames.stillPlaying, `${label}: roaming inputs did not change the rendered scene while free roaming remained active.`);
          await page.keyboard.press('Escape');
          assert(!await page.locator('html').evaluate(e => e.classList.contains('playing')), `${label}: Esc did not exit free roaming.`);
          checks.roamEscExit = true;
          await roam.click();
          await page.evaluate(() => scrollBy(0, -100));
          await page.waitForTimeout(300);
          assert(!await page.locator('html').evaluate(e => e.classList.contains('playing')), `${label}: page scroll did not exit free roaming.`);
          checks.roamScrollExit = true;
          await checkHan('free roaming and exit');
          save();

          // Reload with normal motion: the scroll controller captures this preference at startup.
          await page.emulateMedia({ reducedMotion: 'no-preference' });
          await ready(page, new URL(`${route}?hold`, positionals[0]).href);
          checks.indexStamps = [];
          for (const [fraction, expected] of [[.02, 1], [.20, 2], [.40, 3], [.60, 4], [.82, 4]]) {
            await page.evaluate(f => {
              const stage = document.querySelector('.stage');
              const index = document.querySelector('#all');
              const span = document.querySelector('.scroll-spacer').offsetHeight;
              const dwell = index.offsetHeight - innerHeight;
              scrollTo(0, scrollY + stage.getBoundingClientRect().top + span + dwell * f);
            }, fraction);
            await page.waitForTimeout(700);
            await page.waitForFunction(count => document.querySelectorAll('#all .stop.inked').length === count, expected, { timeout: 5000 });
            const stamped = await page.locator('#all .stop.inked').count();
            checks.indexStamps.push({ fraction, stamped });
            assert(stamped === expected, `${label}: index dwell ${fraction} stamped ${stamped}, expected ${expected}.`);
          }
          await page.screenshot({ path: join(out, `${label}-index-stamped.png`) });
          save();
        }
        const opposite = route === '/' ? '/en/' : '/';
        const switchLink = page.locator('.lang-switch');
        assert(await switchLink.isVisible(), `${label}: language switch is not visible.`);
        await switchLink.focus();
        await page.keyboard.press('Enter');
        await page.waitForURL(url => url.pathname === opposite, { timeout: 15_000 });
        await page.waitForLoadState('load');
        checks.languageSwitch = { path: new URL(page.url()).pathname, lang: await page.locator('html').getAttribute('lang') };
        assert(checks.languageSwitch.lang === (label === 'en' ? 'yue-Hant' : 'en'), `${label}: language switch has wrong document language.`);
        save();
        console.log(JSON.stringify({ route, viewport: result.viewport, completedChecks: Object.keys(checks), unexpectedHan: checks.hanAudits?.reduce((sum, audit) => sum + audit.unexpected.length, 0) || 0, ...health }));
        assert(!health.errors.length && !health.responses.length, `${label}: console/page or HTTP errors; inspect ${out}.`);
      } finally { await context.close(); }
    }
  }
} finally { await browser.close(); }
