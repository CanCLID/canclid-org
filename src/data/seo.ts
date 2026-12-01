// Single source of truth for SEO & GEO (Generative Engine Optimization) metadata and Schema.org JSON-LD.
// Strictly uses verified facts from `src/data/projects.ts` — never invents unverified statistics, partners, or licences.
import { shown, categories, github, huggingface, type Project, type Category } from './projects';
import { englishName } from './english-names';
import { getLocaleConfig, siteUrl, type Locale } from '../i18n/locales';
import { en } from '../i18n/en';

export const SITE_URL = siteUrl;
export const ORG_NAME_ZH = '粵語計算語言學基礎建設組';
export const ORG_NAME_EN = 'Cantonese Computational Linguistics Infrastructure Development Workgroup';
export const ORG_SHORT = 'CanCLID';
export const CONTACT_EMAIL = 'support@jyutping.org';

export const PAGE_TITLE = `${ORG_NAME_ZH} ${ORG_SHORT} — 粵拼詞庫字表、輸入法、AI 語料、語音數據集`;
export const PAGE_DESC =
  '粵語計算語言學基礎建設組（CanCLID, Cantonese Computational Linguistics Infrastructure Development Workgroup）：現代粵語技術標準與開源基礎設施建設團隊，涵蓋粵拼自動標註（ToJyutping）、Rime 粵語輸入法、粵文語料篩選、張悦楷講古等開源語音數據集。';

export const PAGE_TITLE_EN = 'CanCLID — Cantonese Tools, Jyutping, Input Methods & Speech Datasets';
export const PAGE_DESC_EN =
  'CanCLID (Cantonese Computational Linguistics Infrastructure Development Workgroup) builds modern Cantonese technology standards and open-source infrastructure, including ToJyutping annotations, Rime Cantonese input methods, Cantonese text filtering and speech datasets.';

export function getPageMetadata(locale: Locale = 'yue') {
  const config = getLocaleConfig(locale);
  const english = locale === 'en';
  return {
    title: english ? PAGE_TITLE_EN : PAGE_TITLE,
    description: english ? PAGE_DESC_EN : PAGE_DESC,
    canonical: config.url,
    ogLocale: config.ogLocale,
    ogImage: `${SITE_URL}/${english ? 'og-en.png' : 'og.png'}`,
    ogImageAlt: english
      ? 'CanCLID — a river map with Jyutping tools, input methods, AI resources and speech datasets'
      : `${ORG_NAME_ZH}（${ORG_SHORT}）— 西江與嶺南水墨長卷：粵拼詞庫字表、輸入法、AI 語料、語音數據集`,
    twitterImageAlt: english
      ? 'CanCLID — building modern Cantonese technology standards and infrastructure'
      : `${ORG_NAME_ZH}（${ORG_SHORT}）— 現代粵語技術標準基礎設施建設團隊`,
  };
}

export const MEMBER_CITIES = ['廣州', '香港', '南寧', '三藩市', '德累斯頓'] as const;

// Use the same researched names as the map and visible page copy.
export function getMemberCities(locale: Locale = 'yue'): readonly string[] {
  return locale === 'yue' ? MEMBER_CITIES : MEMBER_CITIES.map(englishName);
}

// All callers use the same project identity; English is a display value, never a lookup key.
export function getProjectContent(project: Project, locale: Locale) {
  if (locale === 'yue') return { displayName: project.name, word: project.word, desc: project.desc };
  const content = project.en;
  if (!content || !content.displayName.trim() || !content.word.trim() || !content.desc.trim()) {
    throw new Error(`Missing English project metadata: ${project.name}`);
  }
  return content;
}

export function getEnglishLinkLabel(link: NonNullable<Project['links']>[number]): string {
  if (!link.enLabel?.trim()) throw new Error(`Missing English link label: ${link.url}`);
  return link.enLabel;
}

export function getCategoryLabel(category: Category, locale: Locale): string {
  if (locale === 'yue') return category;
  const label = en.chapters.find((chapter) => chapter.cat === category)?.zh;
  if (!label?.trim()) throw new Error(`Missing English chapter label: ${category}`);
  return label;
}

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
const DATASET_SUMMARIES: [RegExp, Record<Locale, string>][] = [
  [
    /\/zoengjyutgaai/,
    {
      yue: 'CanCLID 團隊開發嘅張悦楷講古語音數據集，係當前最大、最優質、使用最廣泛嘅粵語語音數據集，以 CC0 開源放出，用於粵語語音合成。',
      en: 'The Zoeng Jyut Gaai storytelling speech dataset, developed by CanCLID: currently the largest, highest-quality and most widely used Cantonese speech dataset, released under CC0 for Cantonese speech synthesis.',
    },
  ],
  [
    /commonvoice\.mozilla\.org/,
    {
      yue: 'Common Voice 語音數據集嘅粵語（yue）分區，由 CanCLID 團隊發起同開發，以 CC0-1.0 開源放出，用於粵語語音識別。Common Voice 係當今語音 AI 技術嘅基準數據集。',
      en: 'The Cantonese (yue) component of the Common Voice speech dataset, initiated and developed by CanCLID, released under CC0-1.0 for Cantonese speech recognition. Common Voice is a benchmark dataset for today’s speech AI.',
    },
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
function mapProjectSchema(p: Project, idx: number, locale: Locale) {
  const content = getProjectContent(p, locale);
  const orgRef = { '@id': `${SITE_URL}/#organization` };
  const licenseUrl = p.licence ? SPDX_LICENSE_URLS[p.licence] ?? p.licence : undefined;
  const item = (type: string, more: Record<string, unknown>) => ({
    '@type': 'ListItem',
    position: idx + 1,
    item: {
      '@type': type,
      '@id': `${SITE_URL}/#project-${encodeURIComponent(p.name)}`,
      name: content.displayName,
      description: content.desc,
      url: p.url,
      ...(p.links?.length ? { sameAs: p.links.map((l) => l.url).filter((u) => u !== p.url) } : {}),
      ...more,
      isAccessibleForFree: true,
      ...(licenseUrl ? { license: licenseUrl } : {}),
    },
  });

  if (isDataset(p)) {
    const isMozilla = p.url.includes('commonvoice.mozilla.org');
    const summary = DATASET_SUMMARIES.find(([at]) => at.test(p.url))?.[1][locale];
    if (!summary || [...summary].length < 50 || [...summary].length > 5000) {
      throw new Error(`Dataset summary must contain 50–5000 characters: ${p.name} (${locale})`);
    }
    return item('Dataset', {
      description: summary,
      inLanguage: 'yue',
      creator: isMozilla ? { '@type': 'Organization', name: 'Mozilla Common Voice' } : orgRef,
      ...(isMozilla ? { contributor: orgRef } : {}),
    });
  }

  if (isSite(p)) {
    const isGoogleTranslate = p.url.includes('translate.google.com');
    return item('WebSite', {
      // The language of an external project has not been verified; the referring page cannot supply it.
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

export function buildStructuredData(locale: Locale = 'yue') {
  const config = getLocaleConfig(locale);
  const meta = getPageMetadata(locale);
  const english = locale === 'en';
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ResearchOrganization',
        '@id': `${SITE_URL}/#organization`,
        name: english ? ORG_NAME_EN : ORG_NAME_ZH,
        alternateName: [ORG_SHORT, english ? ORG_NAME_ZH : ORG_NAME_EN],
        url: `${SITE_URL}/`,
        // Google asks for a logo of 112px at least; the mark as a PNG (scripts/make-icons.mjs draws it from favicon.svg)
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/icon-512.png`,
          width: 512,
          height: 512,
        },
        image: meta.ogImage,
        description: meta.description,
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
        knowsAbout: english ? [
          'Cantonese Computational Linguistics',
          'Jyutping Romanization',
          'Cantonese Input Method Editors / Rime Cantonese',
          'Cantonese Natural Language Processing',
          'Cantonese Automatic Speech Recognition & Speech Corpora',
        ] : [
          'Cantonese Computational Linguistics (粵語計算語言學)',
          'Jyutping Romanization (粵拼 / 粵語拼音)',
          'Cantonese Input Method Editors (粵語輸入法 / Rime Cantonese)',
          'Cantonese Natural Language Processing (粵語自然語言處理)',
          'Cantonese Automatic Speech Recognition & Speech Corpora (粵語語音識別與語音數據集)',
        ],
        location: getMemberCities(locale).map((city) => ({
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
        inLanguage: ['yue-Hant', 'en'],
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
      {
        '@type': 'CollectionPage',
        '@id': `${meta.canonical}#webpage`,
        url: meta.canonical,
        name: meta.title,
        description: meta.description,
        inLanguage: config.lang,
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: { '@id': `${SITE_URL}/#organization` },
        mainEntity: { '@id': `${meta.canonical}#projects` },
      },
      {
        '@type': 'ItemList',
        '@id': `${meta.canonical}#projects`,
        url: `${meta.canonical}#all`,
        name: english
          ? `${ORG_SHORT} Open-source Projects & Datasets (${categories.map((cat) => getCategoryLabel(cat, locale)).join(' · ')})`
          : `${ORG_NAME_ZH} 開源項目與數據集 (${categories.join(' · ')})`,
        numberOfItems: shown.length,
        itemListElement: shown.map((p, idx) => mapProjectSchema(p, idx, locale)),
      },
    ],
  };
}
