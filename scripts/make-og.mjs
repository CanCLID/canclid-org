// Build and subset fonts first: npm run build && npm run font && npm run build.
// Then: node scripts/make-og.mjs
// Rebuild afterwards to copy the generated public/og*.png into the deployment.
// Optional: --url http://127.0.0.1:4372 --out-dir /tmp/canclid-og
// Without --url this serves dist/ on a temporary loopback port and stops it on exit.
// CHROME_PATH overrides Playwright Chromium; an installed Chrome/Chromium is the fallback.
// Both images use the real page, its final fonts, and its reduced-motion WebGL overview.
// Capture-only styles arrange existing page copy; no second set of marketing copy is kept here.
import { createServer } from 'node:http';
import { readFile, stat, mkdir, writeFile, rename } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
const size = { width: 1200, height: 630 };
const options = { url: undefined, outDir: resolve(root, 'public') };
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--help' || arg === '-h') {
    console.log('Usage: node scripts/make-og.mjs [--url http://127.0.0.1:4372] [--out-dir DIR]\nBuild and rebuild font subsets first. CHROME_PATH optionally selects Chrome.');
    process.exit(0);
  }
  if ((arg === '--url' || arg === '--out-dir') && args[i + 1]) {
    if (arg === '--url') options.url = args[++i];
    else options.outDir = resolve(args[++i]);
  } else {
    throw new Error(`Unknown or incomplete argument: ${arg}`);
  }
}

const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg',
  '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8',
};

async function serveBuild() {
  for (const page of ['index.html', 'en/index.html']) {
    if (!existsSync(resolve(dist, page))) throw new Error(`Missing dist/${page}; build both languages before generating images.`);
  }
  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      let file = resolve(dist, `.${path}`);
      if (file !== dist && !file.startsWith(`${dist}${sep}`)) {
        res.writeHead(403).end();
        return;
      }
      let info = await stat(file).catch(() => null);
      if (info?.isDirectory()) file = resolve(file, 'index.html');
      else if (!info && !extname(file)) file += '.html';
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch (error) {
      res.writeHead(error?.code === 'ENOENT' ? 404 : 500).end();
    }
  });
  await new Promise((done, fail) => {
    server.once('error', fail);
    server.listen(0, '127.0.0.1', done);
  });
  return { server, url: `http://127.0.0.1:${server.address().port}` };
}

function browserPath() {
  if (process.env.CHROME_PATH) {
    if (!existsSync(process.env.CHROME_PATH)) throw new Error(`CHROME_PATH does not exist: ${process.env.CHROME_PATH}`);
    return process.env.CHROME_PATH;
  }
  const candidates = [
    chromium.executablePath(), '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium', '/usr/bin/chromium-browser', '/opt/google/chrome/chrome',
  ];
  const executable = candidates.find(existsSync);
  if (!executable) throw new Error('No Chromium found. Set CHROME_PATH or run npx playwright install chromium.');
  return executable;
}

const captureStyle = `
  html, body { overflow: hidden !important; }
  *, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }
  .hd { height: 100px !important; padding: 0 52px !important; }
  /* Keep the paper gradients, but avoid a filtered header layer whose GPU compositing can
     vary by one colour level between otherwise identical Chromium sessions. */
  .hd::before { filter: none !important; }
  .hd .bn { font-size: 20px !important; }
  .hd .be { font-size: 12px !important; }
  .hd .ext-nav, .hero .org, .hero .lede, .hero .short-lede, .hero .hint, .hero [data-map-hint], .play { display: none !important; }
  .hd .river-marks { position: fixed !important; top: auto !important; bottom: 30px !important; left: 52px !important; right: 52px !important; display: flex !important; justify-content: flex-start !important; gap: 30px !important; padding: 0 !important; }
  .river-marks .mark { padding: 0 !important; font-size: 17px !important; color: var(--mu) !important; }
  .river-marks .mark[data-idx="-1"], .river-marks .prog-bar { display: none !important; }
  .js:not(.nogl) .hero { left: 0 !important; top: 52% !important; width: 460px !important; max-width: none !important; padding: 20px 20px 20px 52px !important; transform: translateY(-50%) !important; opacity: 1 !important; }
  .hero .t1 { font-size: 24px !important; line-height: 1.25 !important; }
  .hero .t2 { font-size: 64px !important; line-height: 1.18 !important; }
  .hero .t2 br { display: block !important; }
  .hero .t3 { font-size: 26px !important; line-height: 1.3 !important; letter-spacing: .12em !important; }
  html[lang="en"] .hd .bn { font-size: 27px !important; }
  html[lang="en"] .hero { width: 590px !important; }
  html[lang="en"] .hero .t1 { font-size: 23px !important; letter-spacing: .015em !important; }
  html[lang="en"] .hero .t2 { font-size: 46px !important; letter-spacing: .01em !important; }
  html[lang="en"] .hero .t3 { font-size: 25px !important; letter-spacing: .01em !important; }
`;

async function capture(browser, origin, locale) {
  const context = await browser.newContext({ viewport: size, screen: size, deviceScaleFactor: 1, reducedMotion: 'reduce', colorScheme: 'light', locale: 'en-US' });
  const page = await context.newPage();
  const failures = [];
  page.on('pageerror', (error) => failures.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') failures.push(message.text());
  });
  page.on('response', (response) => {
    if (new URL(response.url()).origin === new URL(origin).origin && response.status() >= 400) failures.push(`${response.status()} ${response.url()}`);
  });
  page.on('requestfailed', (request) => {
    if (new URL(request.url()).origin === new URL(origin).origin) failures.push(`${request.failure()?.errorText} ${request.url()}`);
  });
  try {
    const url = new URL(locale === 'en' ? '/en/' : '/', origin);
    url.searchParams.set('hold', '');
    const response = await page.goto(url.href, { waitUntil: 'load', timeout: 120_000 });
    if (!response?.ok()) throw new Error(`Page failed to load: ${url}`);
    const expectedLang = locale === 'en' ? 'en' : 'yue-Hant';
    if (await page.locator('html').getAttribute('lang') !== expectedLang) throw new Error(`Wrong page language at ${url}`);
    await page.addStyleTag({ content: captureStyle });
    // The header uses short navigation labels on the site. The image has room for the chapter headings.
    await page.evaluate(() => {
      for (const mark of document.querySelectorAll('.river-marks .mark[data-idx]')) {
        const i = Number(mark.getAttribute('data-idx'));
        const heading = document.getElementById(`ch${i}-h`);
        if (i < 0 || !heading) continue;
        const copy = heading.cloneNode(true);
        copy.querySelector('.pj')?.remove();
        mark.textContent = copy.textContent.trim();
      }
    });
    await page.evaluate(async () => {
      await document.fonts.load('400 64px KuMincho', document.querySelector('.hero').textContent);
      await document.fonts.ready;
      if (!document.fonts.check('400 64px KuMincho')) throw new Error('Ku Mincho did not finish loading.');
    });
    await page.waitForFunction(() => {
      if (document.documentElement.classList.contains('nogl')) throw new Error('WebGL is unavailable; an OG image must include the rendered scene.');
      return performance.getEntriesByName('scene:built').length > 0
        && document.documentElement.classList.contains('gl-on')
        && document.querySelector('.scene-loader')?.hidden !== false
        && [...document.querySelectorAll('.lb')].some((label) => label.style.transform && Number(label.style.opacity) > 0);
    }, undefined, { timeout: 180_000 });
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));
    const composition = await page.evaluate(() => {
      const rect = (selector) => {
        const el = document.querySelector(selector);
        const r = el.getBoundingClientRect();
        return { selector, left: r.left, right: r.right, top: r.top, bottom: r.bottom, text: el.textContent.trim() };
      };
      return [rect('.hd .brand'), rect('.hero .ttl'), rect('.river-marks')];
    });
    for (const box of composition) {
      if (!box.text || box.left < 16 || box.right > size.width - 16 || box.top < 16 || box.bottom > size.height - 16) {
        throw new Error(`Clipped or empty ${locale} composition: ${JSON.stringify(box)}`);
      }
    }
    if (composition[1].top < composition[0].bottom + 20 || composition[1].bottom > composition[2].top - 20) throw new Error(`Overlapping ${locale} title and header/footer.`);
    if (failures.length) throw new Error(`${locale} page errors:\n${failures.join('\n')}`);
    // A first screenshot can precede Chromium's final filtered-layer composite. Require two
    // identical captures so an unfinished mist/blur layer cannot leak into the published image.
    let png;
    let settled = false;
    for (let attempt = 0; attempt < 6; attempt++) {
      const next = await page.screenshot({ type: 'png', animations: 'disabled', fullPage: false });
      if (png?.equals(next)) {
        png = next;
        settled = true;
        break;
      }
      png = next;
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    }
    if (!settled) throw new Error(`${locale} image did not become pixel-stable.`);
    if (failures.length) throw new Error(`${locale} page errors:\n${failures.join('\n')}`);
    if (png.readUInt32BE(16) !== size.width || png.readUInt32BE(20) !== size.height) throw new Error('Unexpected PNG dimensions.');
    return png;
  } finally {
    await context.close();
  }
}

let local;
let browser;
try {
  local = options.url ? null : await serveBuild();
  const origin = options.url || local.url;
  const url = new URL(origin);
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('--url must be an HTTP(S) origin.');
  browser = await chromium.launch({ executablePath: browserPath(), headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'] });
  const images = [
    ['og.png', await capture(browser, origin, 'yue')],
    ['og-en.png', await capture(browser, origin, 'en')],
  ];
  // Do not replace either published image unless both captures passed their checks.
  await mkdir(options.outDir, { recursive: true });
  for (const [name, png] of images) {
    const path = resolve(options.outDir, name);
    await writeFile(`${path}.tmp`, png);
    await rename(`${path}.tmp`, path);
    console.log(`${path} — ${size.width}×${size.height}`);
  }
} finally {
  if (browser) await browser.close();
  if (local) await new Promise((done) => local.server.close(done));
}
