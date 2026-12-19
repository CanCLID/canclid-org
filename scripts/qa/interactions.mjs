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
const sheetLabels = {
  yue: ['睇粵拼工具', '示範同下載', '睇分類同翻譯', '原聲同數據'],
  en: ['View tools', 'Demo & download', 'AI & translation', 'Audio & data'],
};

async function checkTypingButton(button, playing) {
  const action = playing ? 'pause' : 'play';
  const label = await button.getAttribute(`data-label-${action}`);
  assert(await button.locator(`[data-icon-${action}]`).isVisible()
    && await button.locator('svg:visible').count() === 1 && label && await button.getAttribute('aria-label') === label,
    `Expected one visible ${action} icon and matching accessible name.`);
}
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
            await page.waitForFunction(i => {
              const el = document.querySelectorAll('.panel')[i];
              return el?.classList.contains('on') && !el.inert;
            }, index, { timeout: 8000 });
            const toggle = panel.locator('.sheet-tog');
            const state = {
              open: await panel.evaluate(el => el.classList.contains('open')),
              ariaExpanded: await toggle.getAttribute('aria-expanded'),
              text: (await toggle.innerText()).trim(),
            };
            const expectedLabel = expanded ? (label === 'en' ? 'Collapse' : '收埋') : sheetLabels[label][index];
            assert(state.open === expanded && state.ariaExpanded === String(expanded), `${label} chapter ${index + 1}: sheet expansion and ARIA did not match ${expanded}.`);
            assert(state.text === expectedLabel, `${label} chapter ${index + 1}: expected ${expectedLabel}, got ${state.text}.`);
            return state;
          };
          const stops = [.17, .337, .56, .835];
          const previewInsets = [];
          for (const [index, fraction] of stops.entries()) {
            await jump(page, fraction);
            await assertSheetState(index, false);
            const panel = page.locator('.panel').nth(index);
            const preview = await panel.locator('.preview').evaluate(el => ({
              text: el.innerText, visible: el.checkVisibility() && el.getBoundingClientRect().bottom <= innerHeight + 1,
              clipped: el.scrollHeight > el.clientHeight + 1,
              lines: el.clientHeight / parseFloat(getComputedStyle(el).lineHeight),
              sheetHeight: el.closest('.panel').getBoundingClientRect().height,
              bottomInset: el.closest('.panel').getBoundingClientRect().bottom - el.getBoundingClientRect().bottom,
              left: el.getBoundingClientRect().left,
              phrasesFit: el.childElementCount === 2 && [...el.children].every(phrase =>
                phrase.offsetHeight <= parseFloat(getComputedStyle(el).lineHeight) + 1 && phrase.scrollWidth <= phrase.clientWidth + 1),
            }));
            assert(preview.visible && preview.text.trim() && !preview.clipped && preview.lines <= 2.1 && preview.sheetHeight <= 125,
              `${label} chapter ${index + 1}: missing or oversized preview: ${JSON.stringify(preview)}`);
            assert(preview.phrasesFit && preview.bottomInset >= 7.5,
              `${label} chapter ${index + 1}: preview wraps mid-phrase or crowds the bottom: ${JSON.stringify(preview)}`);
            previewInsets.push(preview.left);
            if (index === 2) {
              const link = panel.locator('.ps a').first();
              await link.evaluate(el => el.focus({ preventScroll: true }));
              assert(!await link.evaluate(el => el === document.activeElement), `${label}: collapsed article still has a focusable link.`);
            }
          }
          for (const [index, fraction] of stops.entries()) {
            await jump(page, fraction);
            const panel = page.locator('.panel').nth(index);
            const toggle = panel.locator('.sheet-tog');
            if (index === 0) {
              await assertSheetState(index, false);
              await toggle.click();
            }
            const beforeScroll = await assertSheetState(index, true);
            const sheet = await panel.evaluate(el => {
              const { left, right, top, bottom } = el.getBoundingClientRect();
              const visibleTop = Math.max(top, document.querySelector('.hd').getBoundingClientRect().bottom);
              const visibleBottom = Math.min(bottom, innerHeight);
              const x = (left + right) / 2;
              const y = (visibleTop + visibleBottom) / 2;
              const overflowY = getComputedStyle(el).overflowY;
              return {
                x, y, pageY: scrollY, sheetY: el.scrollTop,
                left: el.querySelector('.ps:not(.preview)').getBoundingClientRect().left,
                innerScroller: overflowY === 'scroll' || (overflowY === 'auto' && el.scrollHeight > el.clientHeight + 1),
                // elementsFromPoint lets the Astro dev toolbar (dev-only) sit on top without counting as a hit.
                underPointer: visibleBottom > visibleTop && el.contains(document.elementsFromPoint(x, y).find((n) => !n.closest('astro-dev-toolbar'))),
              };
            });
            assert(sheet.underPointer && !sheet.innerScroller,
              `${label} chapter ${index + 1}: expanded sheet must be visible without its own scrollbar: ${JSON.stringify(sheet)}`);
            assert(Math.abs(sheet.left - previewInsets[index]) <= 1,
              `${label} chapter ${index + 1}: expanding shifted text from ${previewInsets[index]} to ${sheet.left}.`);
            if (index === 2) {
              checks.aiSheet = await panel.evaluate(async el => {
                const image = el.querySelector('.gt img');
                await image.decode();
                const lastLink = [...el.querySelectorAll('.wl a[href]')].at(-1);
                const headerBottom = document.querySelector('.hd').getBoundingClientRect().bottom;
                const fits = node => {
                  const r = node.getBoundingClientRect();
                  return r.width > 0 && r.height > 0 && r.top >= headerBottom - 1 && r.bottom <= innerHeight + 1;
                };
                const link = lastLink.getBoundingClientRect();
                return {
                  article: fits(el), paragraph: fits(el.querySelector('.ps:not(.preview)')), image: fits(image), finalLink: fits(lastLink),
                  linkReachable: lastLink.contains(document.elementsFromPoint(link.x + link.width / 2, link.y + link.height / 2).find((n) => !n.closest('astro-dev-toolbar'))),
                };
              });
              assert(Object.values(checks.aiSheet).every(Boolean),
                `${label}: expanded AI article, translation image and last link should be visible together: ${JSON.stringify(checks.aiSheet)}`);
            }
            await page.screenshot({ path: join(out, `${label}-${width}-chapter${index + 1}-open.png`) });
            await page.mouse.move(sheet.x, sheet.y);
            await page.mouse.wheel(0, 80);
            await page.waitForFunction(start => scrollY > start, sheet.pageY, { timeout: 5000 });
            assert(await panel.evaluate((el, start) => el.scrollTop === start, sheet.sheetY),
              `${label} chapter ${index + 1}: scrolling over the expanded sheet moved its contents internally.`);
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

          // Headless Chrome has no sliding address bar. Stretch its pin by the same amount and
          // also send window resize events, as browsers which report both changes do.
          const resize = await page.evaluate(async () => {
            const pin = document.querySelector('.pin');
            const canvas = pin.querySelector('.gl');
            const sheet = document.querySelector('.stage .panel.on');
            const labels = [...pin.querySelectorAll('.lb')].filter(el => Number(el.style.opacity) > .35);
            const projected = labels.map(el => el.style.transform);
            const height = pin.clientHeight;
            const originalBuffer = canvas.height;
            const pageHeight = document.documentElement.scrollHeight;
            const mutations = [];
            const obs = new MutationObserver(records => mutations.push(...records.map(r => r.attributeName)));
            obs.observe(canvas, { attributes: true, attributeFilter: ['width', 'height'] });
            try {
              const intermediate = [];
              for (const growth of [20, 48, 84]) {
                pin.style.height = `${height + growth}px`;
                pin.style.marginBottom = `${-growth}px`;
                window.dispatchEvent(new Event('resize'));
                intermediate.push(canvas.height);
              }
              const deadline = performance.now() + 5000;
              while (performance.now() < deadline && (canvas.height === originalBuffer || !labels.some((el, i) => el.style.transform !== projected[i]))) {
                await new Promise(resolve => requestAnimationFrame(resolve));
              }
              return {
                deferred: intermediate.every(h => h === originalBuffer),
                finalBuffer: canvas.height, expected: height + 84, // context DPR 1, fixed ?hold
                widthWrites: mutations.filter(key => key === 'width').length,
                heightWrites: mutations.filter(key => key === 'height').length,
                labelsMoved: labels.some((el, i) => el.style.transform !== projected[i]),
                sheetAtFoot: Math.abs(sheet.getBoundingClientRect().bottom - pin.getBoundingClientRect().bottom) < 1,
                pageHeightStable: pageHeight === document.documentElement.scrollHeight,
              };
            } finally {
              obs.disconnect();
              pin.style.removeProperty('height');
              pin.style.removeProperty('margin-bottom');
            }
          });
          checks.browserBarResize = resize;
          assert(resize.deferred && resize.finalBuffer === resize.expected && resize.widthWrites === 1 && resize.heightWrites === 1,
            `${label}: browser-bar resize allocated an intermediate or duplicate buffer: ${JSON.stringify(resize)}`);
          assert(resize.labelsMoved && resize.sheetAtFoot && resize.pageHeightStable,
            `${label}: pin contents or page height lost their position during browser-bar resize: ${JSON.stringify(resize)}`);

          await page.setViewportSize({ width: 320, height: 568 });
          await page.locator('.mark[href="#ch3"]').click();
          const speech = page.locator('#ch3');
          await assertSheetState(3, false);
          await speech.locator('.sheet-tog').click();
          await assertSheetState(3, true);
          const start = await speech.evaluate(el => ({
            y: scrollY, headerBottom: document.querySelector('.hd').getBoundingClientRect().bottom,
            headingTop: el.querySelector('h2').getBoundingClientRect().top,
            remaining: [...el.querySelectorAll('.wl a[href]')].at(-1).getBoundingClientRect().bottom - innerHeight,
          }));
          assert(start.headingTop >= start.headerBottom - 1 && start.headingTop < 568,
            `${label}: Speech sheet should open at its heading: ${JSON.stringify(start)}`);
          const travel = Math.max(0, Math.ceil(start.remaining) + 12);
          if (travel > 0) {
            await page.mouse.move(160, 500);
            await page.mouse.wheel(0, travel);
            await page.waitForFunction(y => scrollY >= y - 1, start.y + travel, { timeout: 5000 });
          }
          await assertSheetState(3, true);
          const end = await speech.locator('.wl a[href]').last().evaluate(link => {
            const rect = link.getBoundingClientRect();
            return { bottom: rect.bottom, hit: link.contains(document.elementsFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2).find((n) => !n.closest('astro-dev-toolbar'))) };
          });
          assert(end.bottom <= 569 && end.hit && await speech.evaluate(el => el.scrollTop === 0),
            `${label}: document scrolling should reveal the last Speech link: ${JSON.stringify(end)}`);
          checks.oversizedSpeech = { start, travel, end };
          await page.setViewportSize({ width, height });
          save();
        } else {
          // Check both sides of the compact layout breakpoint with the final
          // typing step shown. It has the longest candidate pronunciation.
          for (const [w, h] of [[1366, 768], [1280, 820], [1280, 821], [1024, 840], [width, height]]) {
            await page.setViewportSize({ width: w, height: h });
            await jump(page, .337);
            const fit = await page.locator('.ch-ime.on').evaluate(panel => {
              const body = panel.querySelector('.ps:not(.preview)');
              return {
                size: parseFloat(getComputedStyle(body).fontSize),
                namesFit: [...body.querySelectorAll('.project-name')].every(name => name.getClientRects().length === 1),
                bottom: panel.querySelector('.jt-foot').getBoundingClientRect().bottom,
                overflow: body.scrollWidth - body.clientWidth,
              };
            });
            assert(fit.size >= 15 && fit.namesFit && fit.bottom <= h && fit.overflow <= 1,
              `${label} ${w}x${h}: typing article or controls did not fit: ${JSON.stringify(fit)}`);
          }
          const typing = page.locator('[data-typing-toggle]');
          checks.typingBefore = await typing.getAttribute('aria-label');
          await checkTypingButton(typing, false);
          const colors = await page.locator('.jt-cand-item.is-top :is(.jt-cand-num, b)').evaluateAll(nodes => nodes.map(el => getComputedStyle(el).color));
          assert(colors.length >= 2 && colors.every(color => color === 'rgb(185, 46, 32)'), `${label}: selected number and tone colors: ${colors}`);
          await typing.click();
          await checkTypingButton(typing, true);
          checks.typingPlaying = await page.locator('jyutping-typing-demo').getAttribute('data-playing');
          checks.typingAfter = await typing.getAttribute('aria-label');
          assert(checks.typingPlaying === 'true', `${label}: typing demo did not play.`);
          await typing.click();
          await checkTypingButton(typing, false);
          assert(await page.locator('jyutping-typing-demo').getAttribute('data-playing') === 'false', `${label}: typing demo did not pause.`);
          await page.locator('[data-typing-replay]').click();
          await checkTypingButton(typing, true);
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
          await page.waitForFunction(() => document.querySelector('#zg-btn')?.dataset.playing === 'true'
            && document.querySelector('#zg-audio').currentTime > 0, null, { timeout: 15_000 });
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
          for (const key of ['w', 'a', 's', 'd', 'q', 'e', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft']) {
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
          await roam.click();
          await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
          await page.waitForFunction(() => location.hash === '#contact' && !document.documentElement.classList.contains('playing'));
          assert(!await roam.isVisible() && await page.locator('.play').evaluate(el => el.inert)
            && !await page.locator('.ext-nav a[href="#all"]').getAttribute('aria-current'),
            `${label}: roaming or Projects is still active at Contact.`);
          await showIndex(page);
          assert(await roam.isVisible(), `${label}: returning to Projects should restore roaming.`);
          await checkHan('free roaming and exit');
          save();

          // Reload with normal motion: the scroll controller captures this preference at startup.
          await page.emulateMedia({ reducedMotion: 'no-preference' });
          await ready(page, new URL(`${route}?hold&normal-motion`, positionals[0]).href);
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
        const expectedSection = width <= 820 ? '#ch3' : '#all';
        await page.waitForFunction(hash => location.hash === hash && document.documentElement.classList.contains('gl-on')
          && document.querySelector(hash)?.classList.contains('on'), expectedSection, { timeout: 90_000 });
        if (width <= 820) assert(await page.locator('#ch3.open').count() === 1, `${label}: language switch closed the Speech sheet.`);
        checks.languageSwitch = { path: new URL(page.url()).pathname, lang: await page.locator('html').getAttribute('lang') };
        assert(checks.languageSwitch.lang === (label === 'en' ? 'yue-Hant' : 'en'), `${label}: language switch has wrong document language.`);
        save();
        console.log(JSON.stringify({ route, viewport: result.viewport, completedChecks: Object.keys(checks), unexpectedHan: checks.hanAudits?.reduce((sum, audit) => sum + audit.unexpected.length, 0) || 0, ...health }));
        assert(!health.errors.length && !health.responses.length, `${label}: console/page or HTTP errors; inspect ${out}.`);
      } finally { await context.close(); }
    }
  }
} finally { await browser.close(); }
