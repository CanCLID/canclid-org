import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { assert, cli, outputDir, writeJson } from './common.mjs';

const { values, positionals } = cli({}, 'Usage: node scripts/qa/compare.mjs BASELINE_CAPTURE_DIR CANDIDATE_CAPTURE_DIR [--out DIR]\nBoth input directories must contain capture.json. Compares the original Yue route with the final Yue route.\nWrites comparison.json in --out, or in CANDIDATE_CAPTURE_DIR by default.');
assert(positionals.length === 2, 'Two capture directories are required; use --help.');
const before = JSON.parse(readFileSync(join(resolve(positionals[0]), 'capture.json'), 'utf8'));
const after = JSON.parse(readFileSync(join(resolve(positionals[1]), 'capture.json'), 'utf8'));
const out = outputDir(values.out || positionals[1]);
const results = [];
const labels = environment => environment.dataC.map(entry => `${entry.c}|${entry.text}`).join('\n');
const links = environment => environment.links.filter(entry => entry.href?.startsWith('http')).map(entry => `${entry.href}|${entry.text}|${entry.ariaLabel}`).join('\n');
const geometry = element => ({ x: element.x, y: element.y, width: element.width, height: element.height });
for (const baseline of before) {
  const candidate = after.find(entry => entry.dim === baseline.dim);
  if (!candidate) { results.push({ viewport: baseline.dim, missing: true }); continue; }
  const scenes = baseline.scenes.map(scene => {
    const next = candidate.scenes.find(entry => entry.scene === scene.scene);
    if (!next) return { scene: scene.scene, missing: true };
    const activeText = state => state.panels.filter(panel => panel.className.split(' ').includes('on')).map(panel => panel.text);
    return {
      scene: scene.scene, indexClass: [scene.index.className, next.index.className],
      headerHeight: [scene.head.height, next.head.height],
      activePanelTextIdentical: JSON.stringify(activeText(scene)) === JSON.stringify(activeText(next)),
      labelTextIdentical: scene.labels.map(entry => `${entry.c}|${entry.text}`).join('\n') === next.labels.map(entry => `${entry.c}|${entry.text}`).join('\n'),
      heroGeometry: { before: geometry(scene.hero), after: geometry(next.hero) },
    };
  });
  results.push({
    viewport: baseline.dim, labelsIdentical: labels(baseline.environment) === labels(candidate.environment),
    externalLinksIdentical: links(baseline.environment) === links(candidate.environment),
    horizontalOverflow: candidate.environment.scrollWidth > candidate.environment.innerWidth,
    errors: candidate.errors, warnings: candidate.warnings, scenes,
  });
}
writeJson(join(out, 'comparison.json'), results);
for (const result of results) console.log(JSON.stringify({
  viewport: result.viewport, missing: result.missing || false,
  labelsIdentical: result.labelsIdentical, externalLinksIdentical: result.externalLinksIdentical,
  activePanelTextIdentical: result.scenes?.every(scene => scene.activePanelTextIdentical),
  heroGeometryIdentical: result.scenes?.every(scene => JSON.stringify(scene.heroGeometry?.before) === JSON.stringify(scene.heroGeometry?.after)),
  horizontalOverflow: result.horizontalOverflow, errors: result.errors,
}));
const changes = results.filter(result => result.missing || !result.labelsIdentical || !result.externalLinksIdentical || result.horizontalOverflow || result.errors.length || result.scenes.some(scene => scene.missing || !scene.activePanelTextIdentical));
assert(!changes.length, 'Yue regression comparison found differences. Inspect comparison.json and screenshots; do not treat an intentional change as an automatic failure of the implementation.');
