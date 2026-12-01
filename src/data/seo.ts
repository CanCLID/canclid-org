// Single source of truth for SEO & GEO (Generative Engine Optimization) metadata and Schema.org JSON-LD.
// Strictly uses verified facts from `src/data/projects.ts` — never invents unverified statistics, partners, or licences.
import { shown, categories, github, huggingface, type Project } from './projects';

export const SITE_URL = 'https://canclid.org';
export const ORG_NAME_ZH = '粵語計算語言學基礎建設組';
export const ORG_NAME_EN = 'Cantonese Computational Linguistics Infrastructure Development Workgroup';
export const ORG_SHORT = 'CanCLID';
export const CONTACT_EMAIL = 'support@jyutping.org';

export const PAGE_TITLE = `${ORG_NAME_ZH} ${ORG_SHORT} — 粵拼詞庫字表、輸入法、AI 語料、語音數據集`;
export const PAGE_DESC =
  '粵語計算語言學基礎建設組（CanCLID, Cantonese Computational Linguistics Infrastructure Development Workgroup）：現代粵語技術標準與開源基礎設施建設團隊，涵蓋粵拼自動標註（ToJyutping）、Rime 粵語輸入法、粵文語料篩選、張悦楷講古等開源語音數據集。';

export const MEMBER_CITIES = ['廣州', '香港', '南寧', '三藩市', '德累斯頓'] as const;

export const CONTACT_LINKS: readonly [string, string][] = [
  ['GitHub', github],
  ['Hugging Face', huggingface],
  ['Telegram', 'https://t.me/rime_cantonese'],
  ['GitHub Discussions', 'https://github.com/orgs/CanCLID/discussions'],
  ['X @Can_CLID', 'https://twitter.com/Can_CLID'],
];

// What kind of thing a project is, for the structured data. It is read off the project's address, not its
// name: the names were a list here once, 張悦楷's dataset was renamed in projects.ts, fell off the list and was
// described to search engines as source code.
const isDataset = (p: Project) =>
  /huggingface\.co\/datasets\/|commonvoice\.mozilla\.org|\/zoengjyutgaai/.test(p.url);
const isSite = (p: Project) =>
  /^https:\/\/(jyutping\.org|jyutping\.net|translate\.google\.com|huggingface\.co\/spaces\/)/.test(p.url);

// Google's Dataset markup wants a summary of 50 to 5000 characters, and the one line a panel row has for a
// project is shorter. These say only what the page and llms-full.txt already say; when the chapter's own
// text changes (the hours, the characters), change them here too.
const DATASET_SUMMARIES: [RegExp, string][] = [
  [
    /\/zoengjyutgaai/,
    '張悦楷八十年代電台講古嘅粵語語音數據集：188.25 個鐘錄音、2,903,094 個字，人手轉寫同校對，以 CC0 開源放出，用於粵語語音合成。',
  ],
  [
    /commonvoice\.mozilla\.org/,
    'Mozilla Common Voice 嘅粵語（yue）部分：眾包錄製嘅開源粵語語音數據集，以 CC0-1.0 放出，用於粵語語音識別。',
  ],
];

const SPDX_LICENSE_URLS: Record<string, string> = {
  'BSD-2-Clause': 'https://spdx.org/licenses/BSD-2-Clause.html',
  'BSD-3-Clause': 'https://spdx.org/licenses/BSD-3-Clause.html',
  'CC0-1.0': 'https://creativecommons.org/publicdomain/zero/1.0/',
  CC0: 'https://creativecommons.org/publicdomain/zero/1.0/',
  'CC-BY-4.0': 'https://creativecommons.org/licenses/by/4.0/',
  'CC-BY-NC-4.0': 'https://creativecommons.org/licenses/by-nc/4.0/',
  MIT: 'https://spdx.org/licenses/MIT.html',
  'LGPL-3.0': 'https://spdx.org/licenses/LGPL-3.0-only.html',
};

const VERIFIED_LANGS: Record<string, string | string[]> = {
  ToJyutping: ['Python', 'JavaScript', 'TypeScript'],
  'python-jyutping': 'Python',
  yune: ['Rust', 'WebAssembly'],
  'rime-react': ['TypeScript', 'React'],
};

// One project as an item of the list. Three rules, each from Google's own documents (read 2026-11-30):
//  - No SoftwareApplication, WebApplication or MobileApplication. Google reads those for its "software app"
//    result, which requires a price and a rating or review; we have no ratings and will not make any up, so
//    every such item is reported as invalid. A site is a WebSite; a package or an extension is its source code.
//  - No `alternateName` from `word`. That is the label of the project's row (標準, 工具, 語音合成), not another
//    name of the thing, and structured data must say what the page says.
//  - Where a project is listed in several places (`links`: two browser stores, PyPI and npm), those pages are
//    its `sameAs`.
function mapProjectSchema(p: Project, idx: number) {
  const orgRef = { '@id': `${SITE_URL}/#organization` };
  const licenseUrl = p.licence ? SPDX_LICENSE_URLS[p.licence] ?? p.licence : undefined;
  const item = (type: string, more: Record<string, unknown>) => ({
    '@type': 'ListItem',
    position: idx + 1,
    item: {
      '@type': type,
      '@id': `${SITE_URL}/#project-${encodeURIComponent(p.name)}`,
      name: p.name,
      description: p.desc,
      url: p.url,
      ...(p.links?.length ? { sameAs: p.links.map((l) => l.url).filter((u) => u !== p.url) } : {}),
      ...more,
      isAccessibleForFree: true,
      ...(licenseUrl ? { license: licenseUrl } : {}),
    },
  });

  if (isDataset(p)) {
    const isMozilla = p.url.includes('commonvoice.mozilla.org');
    const summary = DATASET_SUMMARIES.find(([at]) => at.test(p.url))?.[1];
    return item('Dataset', {
      ...(summary ? { description: summary } : {}),
      inLanguage: 'yue',
      creator: isMozilla ? { '@type': 'Organization', name: 'Mozilla Common Voice' } : orgRef,
      ...(isMozilla ? { contributor: orgRef } : {}),
    });
  }

  if (isSite(p)) {
    const isGoogleTranslate = p.url.includes('translate.google.com');
    return item('WebSite', {
      inLanguage: 'yue-Hant',
      ...(isGoogleTranslate
        ? { publisher: { '@type': 'Organization', name: 'Google' }, contributor: orgRef }
        : { publisher: orgRef }),
    });
  }

  const progLang = VERIFIED_LANGS[p.name];
  return item('SoftwareSourceCode', {
    ...(p.url.startsWith('https://github.com/') ? { codeRepository: p.url } : {}),
    ...(progLang ? { programmingLanguage: progLang } : {}),
    author: orgRef,
  });
}

export function buildStructuredData() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ResearchOrganization',
        '@id': `${SITE_URL}/#organization`,
        name: ORG_NAME_ZH,
        alternateName: [ORG_SHORT, ORG_NAME_EN],
        url: `${SITE_URL}/`,
        // Google asks for a logo of 112px at least; the mark as a PNG (scripts/make-icons.mjs draws it from favicon.svg)
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/icon-512.png`,
          width: 512,
          height: 512,
        },
        image: `${SITE_URL}/og.png`,
        description: PAGE_DESC,
        email: CONTACT_EMAIL,
        sameAs: [
          github,
          huggingface,
          'https://jyutping.org',
          'https://jyutping.net',
          'https://t.me/rime_cantonese',
          'https://github.com/orgs/CanCLID/discussions',
          'https://twitter.com/Can_CLID',
        ],
        knowsLanguage: [
          {
            '@type': 'Language',
            name: 'Cantonese',
            alternateName: ['粵語', '廣東話', 'yue', 'yue-Hant'],
          },
          {
            '@type': 'Language',
            name: 'English',
            alternateName: 'en',
          },
        ],
        knowsAbout: [
          'Cantonese Computational Linguistics (粵語計算語言學)',
          'Jyutping Romanization (粵拼 / 粵語拼音)',
          'Cantonese Input Method Editors (粵語輸入法 / Rime Cantonese)',
          'Cantonese Natural Language Processing (粵語自然語言處理)',
          'Cantonese Automatic Speech Recognition & Speech Corpora (粵語語音識別與語音數據集)',
        ],
        location: MEMBER_CITIES.map((city) => ({
          '@type': 'Place',
          name: city,
        })),
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: `${ORG_NAME_ZH} · ${ORG_SHORT}`,
        alternateName: ORG_NAME_EN,
        description: PAGE_DESC,
        inLanguage: 'yue-Hant',
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
      {
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}/#webpage`,
        url: `${SITE_URL}/`,
        name: PAGE_TITLE,
        description: PAGE_DESC,
        inLanguage: 'yue-Hant',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: { '@id': `${SITE_URL}/#organization` },
        mainEntity: { '@id': `${SITE_URL}/#projects` },
      },
      {
        '@type': 'ItemList',
        '@id': `${SITE_URL}/#projects`,
        name: `${ORG_NAME_ZH} 開源項目與數據集 (${categories.join(' · ')})`,
        numberOfItems: shown.length,
        itemListElement: shown.map((p, idx) => mapProjectSchema(p, idx)),
      },
    ],
  };
}
