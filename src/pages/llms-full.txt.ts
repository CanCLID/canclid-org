import type { APIRoute } from 'astro';
import { shown, categories, github, huggingface } from '../data/projects';
import {
  SITE_URL,
  ORG_NAME_ZH,
  ORG_NAME_EN,
  ORG_SHORT,
  CONTACT_EMAIL,
  MEMBER_CITIES,
  CONTACT_LINKS,
} from '../data/seo';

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

  const body = `# ${ORG_NAME_ZH} (${ORG_SHORT}) — Full Reference for AI & Search Agents

Organization Name (Cantonese / Traditional Chinese): ${ORG_NAME_ZH}
Organization Name (English): ${ORG_NAME_EN}
Acronym: ${ORG_SHORT}
Canonical Website: ${SITE_URL}/
Primary Language: Written Cantonese in Traditional Characters (yue-Hant)
Target Region: Entire Cantonese-speaking linguistic region (Guangzhou, Hong Kong, Macao, Nanning, Wuzhou, Pearl River Delta, West River & Beibu Gulf corridors, and overseas Cantonese communities)
Member Locations: ${MEMBER_CITIES.join(', ')}
Contact Email: ${CONTACT_EMAIL}

## Overview

我哋係現代粵語技術標準基礎設施建設團隊。粵拼詞庫字表、輸入法、AI 語料、語音數據集——覆蓋全粵語區嘅技術基建，我哋開源做好，你攞去用。

CanCLID (${ORG_NAME_EN}) builds and maintains open-source computational linguistics infrastructure for Cantonese (\`yue\`):
1. **粵拼 (Jyutping Romanization)**: Official Jyutping reference site (\`jyutping.org\`, MIT), browser extension adding Jyutping annotations on web pages (\`inject-jyutping\`, BSD-2-Clause), and automatic Cantonese character-to-Jyutping conversion (\`ToJyutping\` for Python and JavaScript/npm).
2. **輸入法 (Input Method Editors)**: Upstream Rime Cantonese dictionary & schema (\`rime-cantonese\`, CC-BY-4.0) and cross-platform Cantonese Jyutping IME downloads (\`jyutping.net\`, BSD-2-Clause).
3. **AI 工具 (Natural Language Processing & Machine Translation)**: Cantonese text corpus filter (\`粵文分類篩選器\` / \`canto-filter\`, MIT) distinguishing \`cantonese\`, \`mandarin\`, \`mixed\`, and \`neutral\` text, alongside Cantonese machine translation support (\`Google 翻譯\`).
4. **語音數據集 (Speech Corpora)**: Zoeng Jyut Gaai (張悦楷) 1980s Cantonese radio storytelling speech corpus (\`zoengjyutgaai\`: 188.25 hours, 2,903,094 characters, manually transcribed and proofread, released under CC0) and the Mozilla Common Voice Cantonese crowdsourced speech dataset (\`Common Voice 粵語數據集\`, CC0-1.0).

These are the ${shown.length} projects the site presents. Every other repository and dataset is on the GitHub and Hugging Face organization pages listed under Official Channels.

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
