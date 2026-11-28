// Rebuilds public/fonts/km-page.woff2 so that it holds exactly the characters the built page uses.
// Run `npm run build` first, then `npm run font`, then build again.
// Needs the licensed Ku Mincho file at fonts-src/KuMincho-R.woff2 and fonttools (`pip install fonttools brotli`).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const source = 'fonts-src/KuMincho-R.woff2';
if (!existsSync('dist/index.html')) { console.error('dist/index.html not found: run `npm run build` first.'); process.exit(1); }
if (!existsSync(source)) { console.error(`${source} not found: put your licensed Ku Mincho file there.`); process.exit(1); }
const text = readFileSync('dist/index.html', 'utf8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, '');
const keep = [...new Set(text + ' 0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.,-/()@:;!?「」，。、')].sort().join('');
mkdirSync('fonts-src', { recursive: true });
writeFileSync('fonts-src/page.txt', keep);
const run = spawnSync('pyftsubset', [source, '--text-file=fonts-src/page.txt', '--flavor=woff2', '--layout-features=*', '--output-file=public/fonts/km-page.woff2'], { stdio: 'inherit' });
if (run.error) { console.error('pyftsubset not found: `pip install fonttools brotli`.'); process.exit(1); }
console.log(`public/fonts/km-page.woff2 rebuilt with ${[...keep].length} characters.`);
