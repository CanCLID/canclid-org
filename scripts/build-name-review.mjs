import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// A review view only: research records remain authoritative and are never edited.
const root = new URL('../', import.meta.url);
const groups = {
  'cities-west': '西部城鎮',
  'cities-east': '東部城鎮',
  rivers: '河流及水域',
  peaks: '山嶺',
  culture: '景物及文化名稱',
};
const kinds = { historical: '歷史來源', official: '現代官方／通用', jyutping: '粵拼生成後備', editorial: '維護者指定寫法' };
const confidenceLabels = { high: '高', medium: '中', low: '低' };
const readJSON = async path => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const canonical = (await Promise.all(Object.keys(groups).map(async category =>
  (await readJSON(`docs/name-research/${category}.json`)).map(research => ({ category, research }))
))).flat();
const annotations = (await Promise.all(['cities', 'geography', 'culture'].map(group =>
  readJSON(`docs/name-review/${group}.json`)
))).flat();
assert.equal(canonical.length, 154, 'Review must cover exactly 154 research records');
assert.equal(annotations.length, canonical.length, 'Review annotations must cover every research record');
const byName = new Map();
for (const note of annotations) {
  assert.ok(!byName.has(note.n), `Duplicate annotation: ${note.n}`);
  for (const field of ['n', 'summary', 'evidence', 'years']) {
    assert.ok(typeof note[field] === 'string' && note[field].trim(), `${note.n}.${field} must be nonempty text`);
  }
  assert.ok(Array.isArray(note.cautions) && note.cautions.every(item => typeof item === 'string' && item.trim()), `${note.n}.cautions must contain text`);
  byName.set(note.n, note);
}
const names = new Set();
const records = canonical.map(({ category, research }) => {
  assert.ok(!names.has(research.n), `Duplicate research name: ${research.n}`);
  names.add(research.n);
  assert.ok(byName.has(research.n), `Missing annotation: ${research.n}`);
  assert.ok(Object.hasOwn(kinds, research.sourceType), `Unknown source type: ${research.n}`);
  assert.ok(Object.hasOwn(confidenceLabels, research.confidence), `Unknown confidence: ${research.n}`);
  for (const source of [{ title: research.sourceTitle, url: research.url, locator: research.locator, original: research.original }, ...(research.additionalSources ?? [])]) {
    for (const key of ['title', 'url', 'locator', 'original']) assert.ok(typeof source[key] === 'string' && source[key].trim(), `${research.n}: missing source ${key}`);
    assert.ok(/^https?:$/.test(new URL(source.url).protocol), `${research.n}: unsupported source URL`);
  }
  const annotation = byName.get(research.n);
  const fingerprint = createHash('sha256').update(JSON.stringify({ research, annotation })).digest('hex');
  return { category, research, annotation, fingerprint, searchText: normalizeText(JSON.stringify([research.n, research.en, research.original, research.alternatives, research.additionalSources ?? [], annotation.summary])) };
});
for (const name of byName.keys()) assert.ok(names.has(name), `Annotation has no research record: ${name}`);
const counts = Object.fromEntries(Object.keys(kinds).map(kind => [kind, records.filter(row => row.research.sourceType === kind).length]));
assert.deepEqual(counts, { historical: 109, official: 19, jyutping: 24, editorial: 2 }, 'Classification changed: review the stated coverage deliberately');
const digest = createHash('sha256').update(JSON.stringify(records)).digest('hex');

function normalizeText(value) {
  return String(value).normalize('NFKD').replace(/\p{M}/gu, '').toLocaleLowerCase('en');
}
function matchesFilters(row, { kind = 'all', category = 'all', confidence = 'all', query = '' } = {}) {
  return (kind === 'all' || row.research.sourceType === kind)
    && (category === 'all' || row.category === category)
    && (confidence === 'all' || row.research.confidence === confidence)
    && normalizeText(query).trim().split(/\s+/).filter(Boolean).every(word => row.searchText.includes(word));
}
function restoreReview(saved, fingerprint) {
  const empty = { decision: '未審', note: '', fingerprint, stale: false, previousReview: null };
  if (!saved || !['未審', '保留', '改名', '待補證'].includes(saved.decision) || typeof saved.note !== 'string') return empty;
  if (saved.decision === '未審' && !saved.note.trim() && !saved.stale && !saved.previousReview) return empty;
  if (saved.fingerprint !== fingerprint) {
    return { ...empty, note: saved.note, stale: true, previousReview: { ...saved } };
  }
  return { decision: saved.stale === true ? '未審' : saved.decision, note: saved.note, fingerprint, stale: saved.stale === true, previousReview: saved.previousReview ?? null };
}
// A saved approval belongs to one record version, including its review summary.
const legacyReview = { decision: '保留', note: '原有意見' };
const staleReview = restoreReview(legacyReview, 'current');
assert.equal(staleReview.decision, '未審');
assert.equal(staleReview.stale, true);
assert.deepEqual(staleReview.previousReview, legacyReview);
assert.equal(restoreReview({ ...legacyReview, fingerprint: 'old' }, 'current').stale, true);
assert.equal(restoreReview({ ...legacyReview, fingerprint: 'current' }, 'current').decision, '保留');
assert.deepEqual(restoreReview(staleReview, 'current'), staleReview, 'Reload must preserve unresolved stale history');
assert.equal(restoreReview(null, 'current').stale, false);
assert.deepEqual(restoreReview({ decision: '未審', note: '' }, 'current'), restoreReview(null, 'current'), 'An empty legacy draft is not an earlier review');
// The same predicate is embedded in the review page; validate every combination.
for (const kind of ['all', ...Object.keys(kinds)]) {
  for (const category of ['all', ...Object.keys(groups)]) {
    for (const confidence of ['all', ...Object.keys(confidenceLabels)]) {
      const expected = records.filter(row => (kind === 'all' || row.research.sourceType === kind) && (category === 'all' || row.category === category) && (confidence === 'all' || row.research.confidence === confidence));
      assert.equal(records.filter(row => matchesFilters(row, { kind, category, confidence })).length, expected.length);
    }
  }
}
for (const row of records) {
  assert.ok(matchesFilters(row, { query: row.research.n }), `Chinese search failed: ${row.research.n}`);
  assert.ok(matchesFilters(row, { query: row.research.en }), `English search failed: ${row.research.n}`);
  for (const alternative of row.research.alternatives) assert.ok(matchesFilters(row, { query: alternative }), `Alternative search failed: ${row.research.n}`);
}

const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const md = value => escape(value).replace(/\|/g, '&#124;').replace(/\r?\n/g, '<br>');
const scriptJSON = value => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const link = source => `<a href="${escape(source.url)}" target="_blank" rel="noopener noreferrer">${escape(source.title)}</a><div class="locator">${escape(source.locator)}</div>`;
const sourcesFor = r => [{ title: r.sourceTitle, url: r.url, locator: r.locator, original: r.original }, ...(r.additionalSources ?? [])];
const list = items => `<ul>${items.map(item => `<li>${escape(item)}</li>`).join('')}</ul>`;
const options = (entries, selected) => entries.map(([value, label]) => `<option value="${escape(value)}"${value === selected ? ' selected' : ''}>${escape(label)}</option>`).join('');
const rows = records.map(({ category, research: r, annotation: a }, index) => `<tr data-name="${escape(r.n)}">
  <th scope="row">${escape(r.n)}<span class="meta">${escape(groups[category])}<br>${escape(kinds[r.sourceType])}<br>原研究把握：${confidenceLabels[r.confidence]}</span></th>
  <td><span class="english" lang="en">${escape(r.en)}</span><p>${escape(a.summary)}</p></td>
  <td>${escape(a.years)}</td>
  <td><p>${escape(a.evidence)}</p>${a.cautions.length ? `<div class="cautions"><span class="label">審閱重點</span>${list(a.cautions)}</div>` : ''}</td>
  <td>${sourcesFor(r).map(source => `<div class="source">${link(source)}</div>`).join('')}<details><summary>原文、異寫及完整記錄</summary><dl>
    <dt>來源原樣寫法</dt><dd>${sourcesFor(r).map(source => `<p>${escape(source.original)}</p>`).join('')}</dd>
    <dt>其他寫法／候選</dt><dd>${r.alternatives.length ? list(r.alternatives) : '原研究冇另列候選。'}</dd>
    <dt>所指地方／事物</dt><dd>${escape(r.referent)}</dd>
    <dt>採用規則</dt><dd>${escape(r.rule)}</dd>
    <dt>原研究備註</dt><dd>${escape(r.notes)}</dd>
    <dt>已記錄搜尋</dt><dd>${list(r.searches)}</dd>
  </dl><details><summary>原始 JSON</summary><pre>${escape(JSON.stringify(r, null, 2))}</pre></details></details></td>
  <td class="review-cell"><p class="stale-review" role="status" hidden></p><label for="decision-${index}">${escape(r.n)}：審閱結果</label><select id="decision-${index}" class="decision" disabled>${options([['未審', '未審'], ['保留', '保留'], ['改名', '改名'], ['待補證', '待補證']], '未審')}</select><label for="note-${index}">修改意見／擬用寫法</label><textarea id="note-${index}" class="note" rows="3" disabled></textarea></td>
</tr>`).join('\n');

const intro = `全部 ${records.length} 項：歷史來源 ${counts.historical} 項、現代官方／通用名稱 ${counts.official} 項、粵拼生成後備 ${counts.jyutping} 項、維護者指定寫法 ${counts.editorial} 項。`;
const caveat = '「歷史來源」沿用現有研究分類，唔等於每項都已目視原刊，亦唔等於全部係粵音。年份係本次找到嘅見證／版本，唔係最早出現年份；1958 年後嘅見證另作註明。證據層級、地點承接及未核實候選逐項列出。現代名稱同生成後備唔當成歷史譯名。「維護者指定寫法」係維護者審閱後採用嘅選擇，唔代表已有歷史見證，亦唔係自動生成嘅粵拼。';
const nanningNote = '南寧已補入 1900 年原刊 Nanning、1904 年郵政索引 Nanning-fu，同較後見證。早於《漢語拼音方案》只證明舊時已有呢個拼寫，唔證明佢係粵音譯名。';
const html = `<!doctype html>
<html lang="yue-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>英文譯名審閱表 · CanCLID</title>
<style>
:root{color-scheme:light;--paper:#f5f5f2;--ink:#20231f;--muted:#5e645c;--line:#cfd2c8;--link:#235c7c;--accent:#9c392d}*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.65 ui-serif,"Songti TC","PMingLiU",serif}main{max-width:1900px;margin:auto;padding:32px 32px 64px}h1{font-size:30px;font-weight:500;letter-spacing:.04em;line-height:1.35;margin:0 0 12px}p{margin:0 0 .65em}header{max-width:1120px}header p{font-size:15px}.countline{font-size:18px!important}.muted,.meta,.locator{color:var(--muted)}a{color:var(--link);text-underline-offset:.18em;overflow-wrap:anywhere}a:hover{color:var(--accent)}.tools{border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:20px 0 18px;margin:24px 0 0}.filters{display:flex;align-items:end;gap:14px;flex-wrap:wrap}.filter{display:flex;flex-direction:column;gap:5px;min-width:140px}.filter.search{min-width:230px;flex:1;max-width:430px}label,.label{font-size:13px;color:var(--muted)}select,input,textarea,button{font:inherit;color:inherit;border:1px solid #a9aea3;border-radius:3px;background:#fff;padding:7px 9px}select{min-height:41px}input{min-height:41px;width:100%}textarea{resize:vertical;width:100%;min-height:80px;font-size:14px;line-height:1.5}button{cursor:pointer;font-size:14px;min-height:41px;background:transparent;padding-inline:16px}button:hover{border-color:var(--ink);background:#e9ece3}:focus-visible{outline:3px solid var(--link);outline-offset:3px}.persistence{font-size:13px;margin:12px 0 0;color:var(--muted)}#result-count{font-size:15px;margin:14px 0 10px}.table-scroll{overflow:auto;border-bottom:1px solid var(--line)}table{width:100%;border-collapse:collapse;table-layout:fixed;min-width:1350px;font-size:14px;line-height:1.6}caption{text-align:left;font-size:13px;color:var(--muted);padding:0 0 10px}thead th{font-weight:500;text-align:left;background:#e9ece3;border-block:1px solid var(--line);padding:12px}td,tbody th{vertical-align:top;text-align:left;padding:18px 12px;border-bottom:1px solid var(--line);overflow-wrap:anywhere}tbody th{font-weight:500;font-size:18px}tbody tr:last-child>*{border-bottom:0}col.name{width:8%}col.en{width:14%}col.years{width:9%}col.evidence{width:25%}col.source{width:29%}col.review{width:15%}.meta{display:block;font-size:12px;line-height:1.8;margin-top:8px;font-weight:400}.english{display:block;font-size:18px;line-height:1.4;margin-bottom:8px}.source+.source{margin-top:12px}.locator{font-size:12px;line-height:1.6;margin-top:4px}.cautions{margin-top:12px}ul{margin:5px 0 0;padding-left:1.2em}li+li{margin-top:.35em}details{margin-top:12px}summary{cursor:pointer;color:var(--link);font-size:13px}dl{font-size:13px;margin:12px 0 0}dt{color:var(--muted);margin-top:12px}dd{margin:4px 0 0}pre{font:11px/1.6 ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere}.stale-review{font-size:13px;color:var(--accent);border-left:2px solid var(--accent);padding-left:8px;margin-bottom:12px}.review-cell label{display:block;font-size:12px;margin-bottom:5px}.review-cell select{width:100%;font-size:14px;margin-bottom:12px}.empty{padding:24px 0}.footer{font-size:12px;color:var(--muted);margin-top:20px}code{font-family:ui-monospace,monospace;font-size:.9em}.js-only{display:none}html.enhanced .js-only{display:block}html.enhanced .filters{display:flex}[hidden]{display:none!important}@media(max-width:600px){main{padding:22px 16px 40px}h1{font-size:25px}.filters{gap:12px}.filter{min-width:calc(50% - 6px);flex:1}.filter.search{min-width:100%;max-width:none}.tools{margin-top:20px}.countline{font-size:16px!important}header p{font-size:14px}.table-scroll{margin-right:-16px}button{width:100%}}@media print{main{max-width:none;padding:0}body{background:#fff;font-size:10pt}.tools,.review-cell,col.review,thead th:last-child,.footer{display:none!important}.table-scroll{overflow:visible}table{min-width:0;font-size:8pt;table-layout:auto}th,td{padding:6px}thead{display:table-header-group}tr{break-inside:avoid}.english{font-size:10pt}tbody th{font-size:10pt}a{color:inherit}details{display:block}summary{display:none}}
</style></head><body><main>
<header><h1>英文譯名審閱表</h1><p class="countline">${intro}</p><p>${caveat}</p><p>${nanningNote}</p><p class="muted">此表係網站用名嘅研究快照；保留每項原樣寫法同全部已記錄異寫。「把握」沿用原研究判斷，唔係新增嘅原刊核證評分。<a href="english-names.md">完整證據表（Markdown）</a> · <a href="english-name-review.md">此審閱表（Markdown）</a></p></header>
<section class="tools js-only" aria-label="篩選同匯出"><div class="filters">
<div class="filter"><label for="kind">來源類型</label><select id="kind">${options([['historical', `歷史來源（${counts.historical}）`], ['all', `全部（${records.length}）`], ['official', `現代官方／通用（${counts.official}）`], ['jyutping', `粵拼生成後備（${counts.jyutping}）`], ['editorial', `維護者指定寫法（${counts.editorial}）`]], 'historical')}</select></div>
<div class="filter"><label for="category">類別</label><select id="category">${options([['all', '全部類別'], ...Object.entries(groups)], 'all')}</select></div>
<div class="filter"><label for="confidence">原研究把握</label><select id="confidence">${options([['all', '全部把握程度'], ...Object.entries(confidenceLabels)], 'all')}</select></div>
<div class="filter search"><label for="search">搜尋中文、英文或已記錄異寫</label><input id="search" type="search" placeholder="例如：南寧、Nanning-fu、Canton" autocomplete="off"></div>
<button id="export" type="button">匯出全部 ${records.length} 項審閱 JSON</button></div><p class="persistence" id="persistence" role="status">審閱結果只儲存喺呢個瀏覽器，唔會傳送、改研究記錄或者改網站；完成後請匯出。</p><p id="export-status" class="persistence" role="status" hidden></p><details id="export-fallback" hidden><summary>下載未開始？展開複製完整審閱 JSON</summary><p class="persistence">以下同下載檔案內容完全相同，包含全部 ${records.length} 項。可全選後複製，再儲存成 <code>.json</code> 檔案；再次撳「匯出」會更新內容。</p><label for="export-json">完整審閱 JSON（唯讀）</label><textarea id="export-json" rows="8" readonly spellcheck="false" aria-describedby="export-status"></textarea><button id="select-export" type="button">全選 JSON</button></details></section>
<noscript><p>JavaScript 未啟用：下表顯示全部 ${records.length} 項；篩選、儲存同匯出審閱功能未啟用。</p></noscript>
<p id="result-count" role="status">顯示全部 ${records.length} 項。</p><div class="table-scroll" role="region" aria-label="可橫向捲動嘅譯名審閱表" tabindex="0"><table><caption>逐行打開「原文、異寫及完整記錄」可睇原始拼法、候選、指涉範圍同搜尋記錄；窄畫面可橫向捲動。</caption><colgroup><col class="name"><col class="en"><col class="years"><col class="evidence"><col class="source"><col class="review"></colgroup><thead><tr><th scope="col">中文名</th><th scope="col">目前英文／選名理據</th><th scope="col">來源年份</th><th scope="col">證據與審閱重點</th><th scope="col">原始來源</th><th scope="col">你嘅審閱</th></tr></thead><tbody>${rows}</tbody></table></div><p class="empty" id="empty" hidden>冇符合目前篩選嘅項目；可清除搜尋字或者揀「全部」。</p>
<p class="footer">由 <code>scripts/build-name-review.mjs</code> 讀取 ${records.length} 項研究記錄同粵文審閱摘要生成。資料指紋：<code>${digest.slice(0, 16)}</code>。呢份檔案可以獨立保存，唔需要外部程式或網絡先睇到表格。</p>
</main><script id="review-data" type="application/json">${scriptJSON({ digest, records })}</script><script>
'use strict';
${normalizeText.toString()}
${matchesFilters.toString()}
${restoreReview.toString()}
const dataset = JSON.parse(document.getElementById('review-data').textContent);
const records = dataset.records;
const controls = Object.fromEntries(['kind', 'category', 'confidence', 'search'].map(id => [id, document.getElementById(id)]));
const rows = [...document.querySelectorAll('tbody tr')];
const reviews = new Map();
let storageAvailable = true;
function storageKey(name) { return 'canclid:name-review:v1:' + name; }
function storageStatus() {
  document.getElementById('persistence').textContent = storageAvailable
    ? '審閱結果只儲存喺呢個瀏覽器，唔會傳送、改研究記錄或者改網站；完成後請匯出。'
    : '呢個瀏覽器未能儲存審閱記錄。本次填寫仍可匯出，但重新載入／關頁後可能會失去；請先匯出。';
}
function updateCount(visible) {
  const filled = [...reviews.values()].filter(review => !review.stale && (review.decision !== '未審' || review.note.trim())).length;
  const stale = [...reviews.values()].filter(review => review.stale).length;
  document.getElementById('result-count').textContent = '顯示 ' + visible + ' / ${records.length} 項 · 已填審閱 ' + filled + ' 項' + (stale ? ' · 舊記錄待重新審閱 ' + stale + ' 項' : '') + '（全部類型合計）';
  document.getElementById('empty').hidden = visible !== 0;
}
function filterRows() {
  const filters = { kind: controls.kind.value, category: controls.category.value, confidence: controls.confidence.value, query: controls.search.value };
  let visible = 0;
  records.forEach((row, index) => { const show = matchesFilters(row, filters); rows[index].hidden = !show; if (show) visible++; });
  updateCount(visible);
}
records.forEach((row, index) => {
  const name = row.research.n;
  let review = restoreReview(null, row.fingerprint);
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(name)) || 'null');
    review = restoreReview(saved, row.fingerprint);
  } catch { storageAvailable = false; }
  reviews.set(name, review);
  const decision = rows[index].querySelector('.decision');
  const note = rows[index].querySelector('.note');
  const staleMessage = rows[index].querySelector('.stale-review');
  function showReviewVersion() {
    const current = reviews.get(name);
    staleMessage.hidden = !current.stale;
    staleMessage.textContent = current.stale ? ((current.previousReview?.fingerprint ? '研究或摘要已更新。' : '舊記錄未有版本指紋。') + '先前結果：' + (current.previousReview?.decision ?? '未審') + '；現已重設為未審，舊意見保留。請重新揀審閱結果；匯出亦會保留舊記錄。') : '';
  }
  decision.value = review.decision;
  note.value = review.note;
  decision.disabled = note.disabled = false;
  function save(reconsidered) {
    const previous = reviews.get(name);
    const value = { decision: decision.value, note: note.value, fingerprint: row.fingerprint, stale: reconsidered ? false : previous.stale, previousReview: previous.previousReview };
    reviews.set(name, value);
    try { localStorage.setItem(storageKey(name), JSON.stringify(value)); } catch { storageAvailable = false; }
    storageStatus();
    showReviewVersion();
    updateCount(rows.filter(row => !row.hidden).length);
  }
  decision.addEventListener('change', () => save(true));
  note.addEventListener('input', () => save(false));
  showReviewVersion();
});
Object.values(controls).forEach(control => control.addEventListener(control.type === 'search' ? 'input' : 'change', filterRows));
let latestExport = '';
const exportFallback = document.getElementById('export-fallback');
const exportText = document.getElementById('export-json');
// Keep the large value out of the collapsed control until the reader needs it.
exportFallback.addEventListener('toggle', () => { exportText.value = exportFallback.open ? latestExport : ''; });
document.getElementById('select-export').addEventListener('click', () => { exportText.focus(); exportText.select(); });
document.getElementById('export').addEventListener('click', () => {
  const output = { schemaVersion: 2, datasetSHA256: dataset.digest, exportedAt: new Date().toISOString(), note: '本機審閱記錄；未修改網站或研究來源。包含全部 ${records.length} 項，唔受目前篩選影響。每項 fingerprint 綁定研究及摘要；stale 記錄須重新審閱，previousReview 保留舊結果。', records: records.map(({ category, research, annotation, fingerprint }) => ({ category, research, annotation, fingerprint, review: reviews.get(research.n) })) };
  latestExport = JSON.stringify(output, null, 2) + '\\n';
  exportFallback.hidden = false;
  exportText.value = exportFallback.open ? latestExport : '';
  const status = document.getElementById('export-status');
  status.hidden = false;
  status.textContent = '已準備全部 ${records.length} 項審閱記錄並嘗試下載；如瀏覽器冇開始下載，可展開下面嘅 JSON 複製。';
  try {
    const url = URL.createObjectURL(new Blob([latestExport], { type: 'application/json;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'canclid-name-review-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    status.textContent = '呢個瀏覽器未能開始下載；請展開下面嘅 JSON，複製全部 ${records.length} 項審閱記錄。';
  }
});
document.documentElement.classList.add('enhanced');
storageStatus();
filterRows();
</script></body></html>
`;

let markdown = `# 英文譯名審閱表\n\n${intro}\n\n${caveat}\n\n${nanningNote}\n\n[互動審閱表](english-name-review.html)可篩選類型、類別、把握程度，同搜尋所有已記錄異寫；可逐項填寫審閱結果、意見，再匯出全部 ${records.length} 項 JSON。若瀏覽器冇開始下載，可展開唯讀 JSON 全選複製。審閱只儲存喺本機瀏覽器，唔會修改網站或研究來源。每項審閱綁定研究及摘要版本；資料變更或舊記錄冇版本指紋時，結果會重設為未審，舊意見及舊結果保留，匯出亦會標明待重新審閱。\n\n下表保留全部已記錄異寫。完整原文、指涉範圍、採用規則及備註見[完整證據表](english-names.md)，原始搜尋記錄見 [name-research](name-research/)；HTML 每行亦保留完整原始 JSON。年份唔係「最早見於」年份；把握沿用原研究判斷。\n`;
for (const [kind, kindLabel] of Object.entries(kinds)) {
  markdown += `\n## ${kindLabel}（${counts[kind]} 項）\n`;
  for (const [category, label] of Object.entries(groups)) {
    const subset = records.filter(row => row.category === category && row.research.sourceType === kind);
    if (!subset.length) continue;
    markdown += `\n### ${label}（${subset.length} 項）\n\n| 中文名 | 採用寫法 | 來源年份 | 證據與審閱重點 | 原始來源 |\n|---|---|---|---|---|\n`;
    for (const { research: r, annotation: a } of subset) {
      const sourceCell = sourcesFor(r).map(source => `[${md(source.title)}](<${source.url}>)<br>${md(source.locator)}<br>原樣：${md(source.original)}`).join('<br><br>');
      const alternativeCell = r.alternatives.length ? `<br>其他寫法：${r.alternatives.map(md).join('；')}` : '';
      const cautions = a.cautions.length ? `<br>審閱重點：${a.cautions.map(md).join('；')}` : '';
      markdown += `| ${md(r.n)} | ${md(r.en)}<br>把握：${confidenceLabels[r.confidence]}${alternativeCell} | ${md(a.years)} | ${md(a.summary)}<br>${md(a.evidence)}${cautions} | ${sourceCell} |\n`;
    }
  }
}
markdown += `\n由 \`node scripts/build-name-review.mjs\` 生成。資料 SHA-256：\`${digest}\`。\n`;
for (const [path, content] of [['docs/english-name-review.html', html], ['docs/english-name-review.md', markdown]]) {
  if (process.argv.includes('--check')) assert.equal(await readFile(new URL(path, root), 'utf8'), content, `${path} is stale; run node scripts/build-name-review.mjs`);
  else await writeFile(new URL(path, root), content);
}
console.log(`Name review verified: ${records.length} records (${JSON.stringify(counts)}); ${(Object.keys(kinds).length + 1) * (Object.keys(groups).length + 1) * (Object.keys(confidenceLabels).length + 1)} filter combinations, all names and alternatives searchable. ${fileURLToPath(new URL('docs/english-name-review.html', root))}`);
