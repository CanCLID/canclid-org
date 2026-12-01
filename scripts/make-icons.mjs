// `node scripts/make-icons.mjs`: draws the PNG icons in public/ from public/favicon.svg, the one drawing of the
// mark. Run it again when the mark changes. It needs Google Chrome (headless) and Python with Pillow.
//   icon-512.png, icon-192.png   the web manifest, and the logo in the structured data (Google asks for 112px at least)
//   apple-touch-icon.png (180)   the home screen on iOS, which does not take an SVG
// The mark stands on the page's paper (#F5F5F5) with air round it: iOS rounds the corners and fills what is
// transparent with black.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'canclid-icons-'));
const svg = resolve('public/favicon.svg');
const page = join(dir, 'icon.html');
const big = join(dir, 'icon-1024.png');
writeFileSync(
  page,
  `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;height:100%;background:#F5F5F5}img{position:absolute;inset:13%;width:74%;height:74%}</style><img src="file://${svg}">`,
);
execFileSync(
  'google-chrome',
  ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1024,1024', `--screenshot=${big}`, `file://${page}`],
  { stdio: 'ignore' },
);
const py = `
from PIL import Image
im = Image.open(${JSON.stringify(big)}).convert('RGB')
for size, name in ((512, 'icon-512.png'), (192, 'icon-192.png'), (180, 'apple-touch-icon.png')):
    im.resize((size, size), Image.LANCZOS).save('public/' + name, optimize=True)
    print('public/' + name, size)
`;
execFileSync('python3', ['-c', py], { stdio: 'inherit' });
rmSync(dir, { recursive: true, force: true });
