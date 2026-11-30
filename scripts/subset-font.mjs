// `npm run font`: rebuilds the web fonts in public/fonts/ so that they hold exactly the characters the built
// page uses (about 150 KB for the visitor to load, where the whole of Ku Mincho is many megabytes).
// Run `npm run build` first, then `npm run font`, then build again.
// The work is done by scripts/subset_font.py, which says what goes where. It needs Python with fonttools and
// brotli: this finds one, or has `uv` fetch them for the run.
import { spawnSync } from 'node:child_process';

const ok = (cmd, args) => spawnSync(cmd, args, { stdio: 'ignore' }).status === 0;
const python = ok('python3', ['-c', 'import fontTools, brotli'])
  ? ['python3']
  : ok('uv', ['--version'])
    ? ['uv', 'run', '--no-project', '--with', 'fonttools', '--with', 'brotli', 'python']
    : null;
if (!python) {
  console.error('No Python with fonttools found: `pip install fonttools brotli`, or install uv.');
  process.exit(1);
}
const run = spawnSync(python[0], [...python.slice(1), 'scripts/subset_font.py'], { stdio: 'inherit' });
process.exit(run.status ?? 1);
