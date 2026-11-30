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
  'NLP 工具': 'Cantonese NLP & Text Corpora',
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
          return `- [${p.name}](${p.url}): ${p.desc}（${p.word}）${lic}${cmd}`;
        })
        .join('\n');
      return `## ${cat} (${CAT_EN[cat]})\n\n${items}`;
    })
    .join('\n\n');

  const body = `# ${ORG_NAME_ZH} (${ORG_SHORT} · ${ORG_NAME_EN})

> 現代粵語技術標準基礎設施建設團隊。粵拼、輸入法、NLP 工具、語音數據集——成個粵語區都用得嘅技術基建，全部開源。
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
