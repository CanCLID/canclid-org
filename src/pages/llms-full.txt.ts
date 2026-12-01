import type { APIRoute } from 'astro';
import { shown, categories, github, huggingface } from '../data/projects';
import {
  ORG_NAME_ZH,
  ORG_NAME_EN,
  ORG_SHORT,
  CONTACT_EMAIL,
  MEMBER_CITIES,
  CONTACT_LINKS,
  PAGE_DESC_EN,
  getMemberCities,
  getProjectContent,
  getEnglishLinkLabel,
  getCategoryLabel,
} from '../data/seo';
import { getLocaleConfig } from '../i18n/locales';
import { englishName } from '../data/english-names';

export const GET: APIRoute = () => {
  const catalog = categories
    .map((cat) => {
      const list = shown
        .filter((p) => p.cat === cat)
        .map((p) => {
          const lines = [
            `### ${p.name}（${p.word}）`,
            `- URL: ${p.url}`,
            `- Description: ${p.desc}`,
          ];
          // a work listed in several places (projects.ts, `links`): every place, as on the panel
          for (const l of p.links ?? []) lines.push(`- ${l.label}: ${l.url}`);
          if (p.licence) lines.push(`- Licence: ${p.licence}`);
          if (p.commands?.length) {
            lines.push(`- Quick Install: ${p.commands.map((c) => `\`${c}\``).join(', ')}`);
          }
          return lines.join('\n');
        })
        .join('\n\n');
      return `## ${cat}\n\n${list}`;
    })
    .join('\n\n');

  const englishIndex = categories.map((cat) => {
    const items = shown.filter((p) => p.cat === cat).map((p) => {
      const english = getProjectContent(p, 'en');
      const licence = p.licence ? ` [${p.licence}]` : '';
      const links = (p.links ?? []).map((link) => `[${getEnglishLinkLabel(link)}](${link.url})`);
      const more = links.length ? ` — ${links.join(' / ')}` : '';
      return `- [${english.displayName}](${p.url}): ${english.word} — ${english.desc}${licence}${more}`;
    }).join('\n');
    return `### ${getCategoryLabel(cat, 'en')}\n\n${items}`;
  }).join('\n\n');

  const body = `# ${ORG_NAME_ZH} (${ORG_SHORT}) — Full Reference for AI & Search Agents

Organization Name (Cantonese / Traditional Chinese): ${ORG_NAME_ZH}
Organization Name (English): ${ORG_NAME_EN}
Acronym: ${ORG_SHORT}
Canonical Website (Cantonese): ${getLocaleConfig('yue').url}
Canonical Website (English): ${getLocaleConfig('en').url}
Primary Language: Written Cantonese in Traditional Characters (yue-Hant)
Alternate Website Language: English (en)
Target Region: Entire Cantonese-speaking linguistic region (${['廣州', '香港', '澳門', '南寧', '梧州', '珠江三角洲'].map(englishName).join(', ')}, ${englishName('西江')} & ${englishName('北部灣')} corridors, and overseas Cantonese communities)
Member Locations: ${MEMBER_CITIES.join(', ')}
Member Locations (English): ${getMemberCities('en').join(', ')}
Contact Email: ${CONTACT_EMAIL}

## Overview

我哋係現代粵語技術標準基礎設施建設團隊。粵拼詞庫字表、輸入法、AI 語料、語音數據集——覆蓋全粵語區嘅技術基建，我哋開源做好，你攞去用。

CanCLID (${ORG_NAME_EN}) builds and maintains open-source computational linguistics infrastructure for Cantonese (\`yue\`):
1. **粵拼 (Jyutping Romanization)**: Official Jyutping reference site (\`jyutping.org\`, MIT), browser extension adding Jyutping annotations on web pages (\`inject-jyutping\`, BSD-2-Clause), and automatic Cantonese character-to-Jyutping conversion (\`ToJyutping\` for Python and JavaScript/npm).
2. **輸入法 (Input Method Editors)**: Upstream Rime Cantonese dictionary & schema (\`rime-cantonese\`, CC-BY-4.0) and cross-platform Cantonese Jyutping IME downloads (\`jyutping.net\`, BSD-2-Clause).
3. **AI 工具 (Natural Language Processing & Machine Translation)**: Cantonese text corpus filter (\`粵文分類篩選器\` / \`canto-filter\`, MIT) distinguishing \`cantonese\`, \`mandarin\`, \`mixed\`, and \`neutral\` text, alongside Cantonese machine translation support (\`Google 翻譯\`).
4. **語音數據集 (Speech Corpora)**: Zoeng Jyut Gaai (張悦楷) 1980s Cantonese radio storytelling speech corpus (\`zoengjyutgaai\`: 188.25 hours, 2,903,094 characters, manually transcribed and proofread, released under CC0) and the Mozilla Common Voice Cantonese crowdsourced speech dataset (\`Common Voice 粵語數據集\`, CC0-1.0).

These are the ${shown.length} projects the site presents. Every other repository and dataset is on the GitHub and Hugging Face organization pages listed under Official Channels.

## English Introduction

${PAGE_DESC_EN}

Read the English page at ${getLocaleConfig('en').url} or the Cantonese page at ${getLocaleConfig('yue').url}. The pages describe the same workgroup and the same ${shown.length} projects. Dataset language remains Cantonese; an English description does not change the language of the recordings or transcripts.

## English Project Index

${englishIndex}

${catalog}

## Official Channels

${CONTACT_LINKS.map(([label, url]) => `- ${label}: ${url}`).join('\n')}
- Email: mailto:${CONTACT_EMAIL}
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
