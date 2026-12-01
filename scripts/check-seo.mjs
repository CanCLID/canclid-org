// Run after a build: node scripts/check-seo.mjs [dist-directory] [optional-baseline-dist]
// Checks the generated pages/endpoints, so these assertions also catch template wiring mistakes.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log('Usage: node scripts/check-seo.mjs [dist-directory] [optional-baseline-dist]\nBuild and generate both OG images before running this check.');
  process.exit(0);
}

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = resolve(process.argv[2] ?? `${root}/dist`);
const baseline = process.argv[3] ? resolve(process.argv[3]) : null;
const read = (directory, name) => readFileSync(resolve(directory, name), 'utf8');
const decode = (value) => value.replace(/&(?:amp|quot|apos|lt|gt|#\d+|#x[\da-f]+);/gi, (entity) => {
  const named = { '&amp;': '&', '&quot;': '"', '&apos;': "'", '&lt;': '<', '&gt;': '>' };
  if (named[entity.toLowerCase()]) return named[entity.toLowerCase()];
  return String.fromCodePoint(entity.toLowerCase().startsWith('&#x') ? parseInt(entity.slice(3, -1), 16) : parseInt(entity.slice(2, -1), 10));
});
function attributes(tag) {
  return Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)]
    .map(([, name, double, single, bare]) => [name, decode(double ?? single ?? bare)]));
}
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map(([tag]) => attributes(tag));
function page(html) {
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attrs]) => attributes(attrs).type === 'application/ld+json');
  assert.equal(scripts.length, 1, 'Each page must emit exactly one JSON-LD graph');
  const graph = JSON.parse(scripts[0][2])['@graph'];
  assert.ok(Array.isArray(graph), 'JSON-LD must contain @graph');
  const index = html.match(/<section\b[^>]*\bid="all"[^>]*>([\s\S]*?)<\/section>/i)?.[1];
  assert.ok(index, 'The visible project index must exist');
  return {
    html,
    lang: tags(html, 'html')[0]?.lang,
    graph,
    node: (type) => graph.find((node) => node['@type'] === type),
    links: tags(html, 'link'),
    meta: tags(html, 'meta'),
    projectUrls: tags(index, 'a').filter((a) => a.class?.split(/\s+/).includes('wk')).map((a) => a.href),
  };
}
const yue = page(read(dist, 'index.html'));
const en = page(read(dist, 'en/index.html'));
const expectedAlternates = [
  { hreflang: 'zh-Hant', href: 'https://canclid.org/' },
  { hreflang: 'en', href: 'https://canclid.org/en/' },
  { hreflang: 'x-default', href: 'https://canclid.org/en/' },
];
const normalizeAlternates = (links) => links.map(({ hreflang, href }) => ({ hreflang, href })).sort((a, b) => a.hreflang.localeCompare(b.hreflang));
for (const [p, language, url, ogLocale, otherLocale, image] of [
  [yue, 'yue-Hant', 'https://canclid.org/', 'zh_HK', 'en_US', 'og.png'],
  [en, 'en', 'https://canclid.org/en/', 'en_US', 'zh_HK', 'og-en.png'],
]) {
  assert.equal(p.lang, language);
  assert.deepEqual(p.links.filter((link) => link.rel === 'canonical').map((link) => link.href), [url]);
  assert.deepEqual(normalizeAlternates(p.links.filter((link) => link.rel === 'alternate' && link.hreflang)), normalizeAlternates(expectedAlternates));
  const meta = (name) => p.meta.find((tag) => tag.property === name || tag.name === name)?.content;
  assert.equal(meta('og:url'), url);
  assert.equal(meta('og:locale'), ogLocale);
  assert.equal(meta('og:locale:alternate'), otherLocale);
  assert.equal(meta('og:image'), `https://canclid.org/${image}`);
  assert.equal(meta('twitter:image'), `https://canclid.org/${image}`);
  for (const field of ['description', 'og:title', 'og:description', 'og:image:alt', 'twitter:title', 'twitter:description', 'twitter:image:alt']) assert.ok(meta(field)?.trim(), `Missing ${field} on ${url}`);
  assert.equal(p.node('CollectionPage')['@id'], `${url}#webpage`);
  assert.equal(p.node('CollectionPage').url, url);
  assert.equal(p.node('CollectionPage').inLanguage, language);
  assert.equal(p.node('ItemList')['@id'], `${url}#projects`);
  assert.equal(p.node('ItemList').url, `${url}#all`);
  const items = p.node('ItemList').itemListElement;
  assert.equal(p.node('ItemList').numberOfItems, items.length);
  assert.deepEqual(items.map(({ position }) => position), items.map((_, i) => i + 1));
  assert.deepEqual(items.map(({ item }) => item.url), p.projectUrls, 'Structured data must list exactly the visible index projects');
  for (const { item } of items) {
    assert.ok(!['SoftwareApplication', 'WebApplication', 'MobileApplication'].includes(item['@type']));
    if (item['@type'] === 'Dataset') {
      assert.equal(item.inLanguage, 'yue', 'A translated description must not change corpus language');
      assert.ok([...item.description].length >= 50 && [...item.description].length <= 5000, `Invalid dataset description length: ${item.name}`);
    }
    if (item['@type'] === 'WebSite') assert.ok(!('inLanguage' in item), 'Do not infer an external website language');
  }
  assert.ok(existsSync(resolve(dist, image)), `Missing share image ${image}`);
  const png = readFileSync(resolve(dist, image));
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
}
assert.equal(yue.node('ResearchOrganization')['@id'], en.node('ResearchOrganization')['@id']);
assert.deepEqual(yue.node('WebSite'), en.node('WebSite'));
assert.deepEqual(yue.node('WebSite').inLanguage, ['yue-Hant', 'en']);
const items = (p) => p.node('ItemList').itemListElement.map(({ item }) => item);
assert.deepEqual(items(yue).map((p) => p['@id']), items(en).map((p) => p['@id']));
assert.deepEqual(yue.projectUrls, en.projectUrls);

const sitemap = read(dist, 'sitemap.xml');
assert.ok(sitemap.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'));
const entries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, entry]) => entry);
assert.deepEqual(entries.map((entry) => entry.match(/<loc>(.*?)<\/loc>/)?.[1]), ['https://canclid.org/', 'https://canclid.org/en/']);
for (const entry of entries) {
  assert.deepEqual(normalizeAlternates(tags(entry, 'xhtml:link')), normalizeAlternates(expectedAlternates));
  assert.ok(tags(entry, 'xhtml:link').every((tag) => tag.rel === 'alternate'));
}
const manifest = JSON.parse(read(dist, 'site.webmanifest'));
for (const key of ['start_url', 'id', 'scope']) assert.equal(manifest[key], '/');
assert.equal(manifest.lang, 'yue-Hant');
const headers = read(dist, '_headers');
for (const name of ['llms.txt', 'llms-full.txt']) {
  assert.match(headers, new RegExp(`/${name.replace('.', '\\.')}\\s+X-Robots-Tag: noindex`));
  const text = read(dist, name);
  assert.ok(text.includes('https://canclid.org/en/'));
  for (const project of [...items(yue), ...items(en)]) {
    assert.ok(text.includes(project.name), `Missing ${project.name} in ${name}`);
    assert.ok(text.includes(project.url), `Missing ${project.url} in ${name}`);
  }
  if (baseline) {
    for (const line of read(baseline, name).split('\n').filter((line) => /\p{Script=Han}/u.test(line))) {
      const original = name === 'llms.txt' && line.startsWith('## ') ? line.split(' (')[0] : line;
      assert.ok(text.includes(original), `Changed original Cantonese line in ${name}: ${line}`);
    }
  }
}
if (baseline) {
  const before = page(read(baseline, 'index.html'));
  const expected = structuredClone(before.graph);
  expected.find((node) => node['@type'] === 'WebSite').inLanguage = ['yue-Hant', 'en'];
  const list = expected.find((node) => node['@type'] === 'ItemList');
  list.url = 'https://canclid.org/#all';
  for (const { item } of list.itemListElement) if (item['@type'] === 'WebSite') delete item.inLanguage;
  assert.deepEqual(yue.graph, expected, 'Yue schema changed outside the approved language metadata changes');
  assert.deepEqual(manifest, { ...JSON.parse(read(baseline, 'site.webmanifest')), id: '/', scope: '/' });
}
console.log(`SEO checks passed for both pages and ${items(yue).length} projects: metadata, schema identities/languages, visible-index parity, sitemap, manifest, llms and share images${baseline ? ', including baseline Yue preservation' : ''}.`);
