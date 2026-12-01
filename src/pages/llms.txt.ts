import type { APIRoute } from 'astro';
import { shown, categories, github, huggingface } from '../data/projects';
import {
  SITE_URL,
  ORG_NAME_ZH,
  ORG_NAME_EN,
  ORG_SHORT,
  CONTACT_EMAIL,
  MEMBER_CITIES,
} from '../data/seo';

const CAT_EN: Record<(typeof categories)[number], string> = {
  粵拼: 'Jyutping Romanization',
  輸入法: 'Cantonese Input Methods (IME)',
  'AI 工具': 'Cantonese NLP & Text Corpora',
  語音數據集: 'Cantonese Speech Corpora',
};

export const GET: APIRoute = () => {
  const sections = categories
    .map((cat) => {
      const items = shown
        .filter((p) => p.cat === cat)
        .map((p) => {
          const lic = p.licence ? ` [${p.licence}]` : '';
          const cmd = p.commands?.length ? ` — Install: \`${p.commands.join('` / `')}\`` : '';
          // a work listed in several places (projects.ts, `links`): every place, as on the panel
          const more = p.links?.length ? ` — ${p.links.map((l) => `[${l.label}](${l.url})`).join(' / ')}` : '';
          // the row's label, then what the thing is: 「標準：粵拼參考網站」. The label used to follow in brackets, which
          // read well while every label was two characters and badly once one was 「粵文分類篩選器」 after a
          // description that ends in a bracket of its own.
          return `- [${p.name}](${p.url}): ${p.word}：${p.desc}${lic}${cmd}${more}`;
        })
        .join('\n');
      return `## ${cat} (${CAT_EN[cat]})\n\n${items}`;
    })
    .join('\n\n');

  const body = `# ${ORG_NAME_ZH} (${ORG_SHORT} · ${ORG_NAME_EN})

> 現代粵語技術標準基礎設施建設團隊。粵拼詞庫字表、輸入法、AI 語料、語音數據集——覆蓋全粵語區嘅技術基建，全部開源。
> Open-source infrastructure workgroup building modern computational linguistics standards, Jyutping romanization tools, input method engines, NLP classifiers/corpora, and speech datasets for Cantonese (yue / yue-Hant).

- Website: ${SITE_URL}/
- GitHub Organization: ${github}
- Hugging Face Organization: ${huggingface}
- Contact: mailto:${CONTACT_EMAIL}
- Member Hubs: ${MEMBER_CITIES.join(' · ')}

${sections}

## Optional

- [Full Technical Reference (llms-full.txt)](${SITE_URL}/llms-full.txt): The same ${shown.length} projects with licences and install commands, and the official community channels. Every other repository and dataset is on the GitHub and Hugging Face organization pages above.
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
