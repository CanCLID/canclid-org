// Single source of truth for SEO & GEO (Generative Engine Optimization) metadata and Schema.org JSON-LD.
// Strictly uses verified facts from `src/data/projects.ts` — never invents unverified statistics, partners, or licences.
import { shown, categories, github, huggingface, type Project } from './projects';

export const SITE_URL = 'https://canclid.org';
export const ORG_NAME_ZH = '粵語計算語言學基礎建設組';
export const ORG_NAME_EN = 'Cantonese Computational Linguistics Infrastructure Development Workgroup';
export const ORG_SHORT = 'CanCLID';
export const CONTACT_EMAIL = 'support@jyutping.org';

export const PAGE_TITLE = `${ORG_NAME_ZH} ${ORG_SHORT} — 粵拼、輸入法、NLP 工具、語音數據集`;
export const PAGE_DESC =
  '粵語計算語言學基礎建設組（CanCLID, Cantonese Computational Linguistics Infrastructure Development Workgroup）：現代粵語技術標準與開源基礎設施建設團隊，涵蓋粵拼自動標註（ToJyutping）、Rime 粵語輸入法、粵文語料篩選與錯別字修正、張悦楷講古等開源語音數據集。';

export const MEMBER_CITIES = ['廣州', '香港', '南寧', '三藩市', '柏林'] as const;

export const CONTACT_LINKS: readonly [string, string][] = [
  ['GitHub', github],
  ['Hugging Face', huggingface],
  ['Telegram', 'https://t.me/rime_cantonese'],
  ['GitHub Discussions', 'https://github.com/orgs/CanCLID/discussions'],
  ['X @Can_CLID', 'https://twitter.com/Can_CLID'],
];

const DATASET_NAMES = new Set([
  'lingnaam-cantonese-cot-qa',
  'gzdd',
  'zoengjyutgaai',
  'Common Voice 粵語數據集',
  'sentences',
]);

const WEB_APP_NAMES = new Set(['jyutping.org', 'jyutping.net', 'Google 翻譯', 'srt-eval']);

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

function mapProjectSchema(p: Project, idx: number) {
  const orgRef = { '@id': `${SITE_URL}/#organization` };
  const licenseUrl = p.licence ? SPDX_LICENSE_URLS[p.licence] ?? p.licence : undefined;

  if (DATASET_NAMES.has(p.name)) {
    const isMozilla = p.url.includes('commonvoice.mozilla.org');
    return {
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'Dataset',
        '@id': `${SITE_URL}/#project-${encodeURIComponent(p.name)}`,
        name: p.name,
        alternateName: p.word,
        description: p.desc,
        url: p.url,
        inLanguage: 'yue',
        isAccessibleForFree: true,
        creator: isMozilla ? { '@type': 'Organization', name: 'Mozilla Common Voice' } : orgRef,
        ...(isMozilla ? { contributor: orgRef } : {}),
        ...(licenseUrl ? { license: licenseUrl } : {}),
      },
    };
  }

  if (WEB_APP_NAMES.has(p.name)) {
    const isGoogleTranslate = p.url.includes('translate.google.com');
    return {
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'WebApplication',
        '@id': `${SITE_URL}/#project-${encodeURIComponent(p.name)}`,
        name: p.name,
        alternateName: p.word,
        description: p.desc,
        url: p.url,
        applicationCategory: isGoogleTranslate ? 'ReferenceApplication' : 'DeveloperApplication',
        operatingSystem: 'Any',
        inLanguage: 'yue-Hant',
        isAccessibleForFree: true,
        ...(isGoogleTranslate
          ? { provider: { '@type': 'Organization', name: 'Google' }, contributor: orgRef }
          : { author: orgRef }),
        ...(licenseUrl ? { license: licenseUrl } : {}),
      },
    };
  }

  const progLang = VERIFIED_LANGS[p.name];
  return {
    '@type': 'ListItem',
    position: idx + 1,
    item: {
      '@type': 'SoftwareSourceCode',
      '@id': `${SITE_URL}/#project-${encodeURIComponent(p.name)}`,
      name: p.name,
      alternateName: p.word,
      description: p.desc,
      url: p.url,
      ...(p.url.startsWith('https://github.com/') ? { codeRepository: p.url } : {}),
      ...(progLang ? { programmingLanguage: progLang } : {}),
      isAccessibleForFree: true,
      author: orgRef,
      ...(licenseUrl ? { license: licenseUrl } : {}),
    },
  };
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
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/favicon.svg`,
          width: 100,
          height: 100,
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
