import { assertNonEmptyStrings } from '../i18n/validate';

// Our projects. The site lists only the ones in `panelWorks` at the foot of this file. Only verified facts go here: names, descriptions and licences
// come from the repositories and dataset pages themselves. `word` is the two-character
// Cantonese word the page shows beside the project; its Jyutping is generated at build time.
export const categories = ["粵拼", "輸入法", "AI 工具", "語音數據集"] as const;
export type Category = (typeof categories)[number];
export interface ProjectEnglish {
  displayName: string;
  word: string;
  desc: string;
}
export interface Project {
  cat: Category;
  word: string;
  name: string;
  desc: string;
  licence: string;
  url: string;
  commands?: string[];
  // Only projects selected by panelWorks need a translation; the build validates every displayed field.
  en?: ProjectEnglish;
  // A work listed in more than one place (a browser extension in two stores). It is still one row on its panel,
  // with its word and its description once; where the other rows have the name it has one title link for each
  // entry here, and the entry's `label` is the text of the link (Work.astro, `.wk-m`). `url` stays the primary
  // link, which the index at the end of the scroll and the structured data use, under the work's `name`.
  links?: { url: string; label: string; enLabel?: string }[];
}
export const github = "https://github.com/CanCLID";
export const huggingface = "https://huggingface.co/CanCLID";
export const projects: Project[] = [
  // 1. 粵拼
  {
    cat: "粵拼",
    word: "標準",
    name: "jyutping.org",
    en: {
      displayName: "jyutping.org",
      word: "Standard",
      desc: "Jyutping reference website",
    },
    desc: "粵拼參考網站",
    licence: "MIT",
    url: "https://jyutping.org",
  },
  {
    cat: "粵拼",
    word: "工具",
    name: "inject-jyutping",
    en: {
      displayName: "inject-jyutping",
      word: "Extension",
      desc: "Add Jyutping to Chinese text on web pages",
    },
    desc: "幫網頁漢字加註粵拼嘅瀏覽器擴充功能",
    licence: "BSD-2-Clause",
    url: "https://chromewebstore.google.com/detail/inject-jyutping/lfgpgjkjglogbndlkikjgbbfoiofbdjp?pli=1",
    links: [
      {
        url: "https://chromewebstore.google.com/detail/inject-jyutping/lfgpgjkjglogbndlkikjgbbfoiofbdjp?pli=1",
        label: "注入粵拼 Chrome 版",
        enLabel: "Chrome version",
      },
      {
        url: "https://addons.mozilla.org/en-US/firefox/addon/inject-jyutping/",
        label: "注入粵拼 Firefox 版",
        enLabel: "Firefox version",
      },
    ],
  },
  {
    cat: "粵拼",
    word: "標註",
    name: "ToJyutping",
    en: {
      displayName: "ToJyutping",
      word: "Software",
      desc: "Jyutping for Python and JavaScript",
    },
    desc: "Python 同 JavaScript 粵拼庫",
    licence: "BSD-2-Clause",
    url: "https://github.com/CanCLID/ToJyutping",
    links: [
      {
        url: "https://pypi.org/project/ToJyutping/",
        label: "ToJyutping（PyPI）",
        enLabel: "ToJyutping (PyPI)",
      },
      {
        url: "https://www.npmjs.com/package/to-jyutping",
        label: "to-jyutping（npm）",
        enLabel: "to-jyutping (npm)",
      },
    ],
    commands: ["pip install ToJyutping", "npm install to-jyutping"],
  },
  {
    cat: "粵拼",
    word: "字表",
    name: "jyutping-table",
    desc: "電腦用漢字粵語拼音表",
    licence: "CC0-1.0",
    url: "https://github.com/CanCLID/jyutping-table",
  },
  {
    cat: "粵拼",
    word: "處理",
    name: "python-jyutping",
    desc: "處理粵拼嘅 Python 程式庫",
    licence: "",
    url: "https://github.com/CanCLID/python-jyutping",
  },

  // 2. 輸入法
  {
    cat: "輸入法",
    word: "詞庫",
    name: "rime-cantonese",
    en: {
      displayName: "rime-cantonese",
      word: "Lexicon",
      desc: "Upstream lexicon for Rime’s Cantonese Jyutping scheme",
    },
    desc: "Rime 粵語拼音方案嘅上游詞表",
    licence: "CC-BY-4.0",
    url: "https://github.com/CanCLID/rime-cantonese-upstream",
  },
  {
    cat: "輸入法",
    word: "下載",
    name: "jyutping.net",
    en: {
      displayName: "jyutping.net",
      word: "Download",
      desc: "Download Cantonese Jyutping input methods",
    },
    desc: "粵語拼音輸入法下載網站",
    licence: "BSD-2-Clause",
    url: "https://jyutping.net",
  },
  {
    cat: "輸入法",
    word: "引擎",
    name: "yune",
    desc: "用 Rust 寫嘅拼音輸入法引擎，支援原生 ABI、WASM 同 CLI",
    licence: "MIT",
    url: "https://github.com/CanCLID/yune",
  },
  {
    cat: "輸入法",
    word: "兩分",
    name: "rime-loengfan",
    desc: "Rime 粵語兩分輸入方案",
    licence: "CC-BY-4.0",
    url: "https://github.com/CanCLID/rime-loengfan",
  },
  {
    cat: "輸入法",
    word: "補丁",
    name: "rime-cantonese-schemes",
    desc: "Rime 粵拼輸入法補丁，畀用其他拼音方案嘅人",
    licence: "LGPL-3.0",
    url: "https://github.com/CanCLID/rime-cantonese-schemes",
  },
  {
    cat: "輸入法",
    word: "元件",
    name: "rime-react",
    desc: "Rime 輸入法引擎嘅 React 元件",
    licence: "BSD-3-Clause",
    url: "https://github.com/CanCLID/rime-react",
  },

  // 3. AI 工具
  {
    cat: "AI 工具",
    word: "粵文",
    name: "canto-filter",
    en: {
      displayName: "canto-filter",
      word: "Classifier",
      desc: "Cantonese corpus filter (canto-filter)",
    },
    desc: "粵文語料篩選器（canto-filter）",
    licence: "MIT",
    url: "https://pypi.org/project/canto-filter/",
  },
  {
    cat: "AI 工具",
    word: "翻譯",
    name: "Google 翻譯",
    en: {
      displayName: "Google Translate",
      word: "Translation",
      desc: "Online machine translation to and from Cantonese",
    },
    desc: "支援粵語互譯嘅線上機器翻譯",
    licence: "",
    url: "https://translate.google.com/?hl=zh-TW&tab=TT&sl=en&tl=yue&text=What%20do%20we%20eat%20tonight%3F&op=translate",
  },
  {
    cat: "AI 工具",
    word: "分類",
    name: "cantonesedetect",
    desc: "六分類精細粵語文本特徵分類器",
    licence: "MIT",
    url: "https://github.com/CanCLID/cantonesedetect",
  },
  {
    cat: "AI 工具",
    word: "改錯",
    name: "typo-corrector",
    desc: "粵文錯別字自動修正器",
    licence: "MIT",
    url: "https://github.com/CanCLID/typo-corrector",
  },
  {
    cat: "AI 工具",
    word: "問答",
    name: "lingnaam-cantonese-cot-qa",
    desc: "粵語問答數據集，1.1 萬條，每條有問題、思考過程同答案",
    licence: "CC-BY-NC-4.0",
    url: "https://huggingface.co/datasets/CanCLID/lingnaam-cantonese-cot-qa",
  },
  {
    cat: "AI 工具",
    word: "文獻",
    name: "gzdd",
    desc: "中文文獻 PDF 數據集，約 5,560 份",
    licence: "CC0-1.0",
    url: "https://huggingface.co/datasets/CanCLID/gzdd",
  },
  {
    cat: "AI 工具",
    word: "目錄",
    name: "awesome-cantonese-nlp",
    desc: "粵語自然語言處理資源、數據集同工具索引",
    licence: "CC-BY-4.0",
    url: "https://github.com/CanCLID/awesome-cantonese-nlp",
  },

  // 4. 語音數據集
  {
    cat: "語音數據集",
    word: "語音合成",
    // The project’s own English title: https://canclid.github.io/zoengjyutgaai/ (also its BibTeX title).
    name: "張悦楷講古語音數據集",
    en: {
      displayName: "The Zoeng Jyut Gaai Story-telling Speech Dataset",
      word: "Text-to-Speech",
      desc: "Zoeng Jyut Gaai storytelling speech dataset",
    },
    desc: "張悦楷講古語音數據集",
    licence: "CC0",
    url: "https://canclid.github.io/zoengjyutgaai/",
  },
  {
    cat: "語音數據集",
    word: "語音識別",
    name: "Common Voice 粵語",
    en: {
      displayName: "Common Voice Cantonese Dataset",
      word: "Speech Recognition",
      desc: "Mozilla’s open Cantonese speech dataset",
    },
    desc: "Mozilla 開源粵語語音數據集",
    licence: "CC0-1.0",
    url: "https://commonvoice.mozilla.org/yue",
  },
  {
    cat: "語音數據集",
    word: "字幕",
    name: "srt-eval",
    desc: "將 SRT 字幕嘅 CER 同 WER 畫出嚟睇",
    licence: "",
    url: "https://huggingface.co/spaces/CanCLID/srt-eval",
  },
];
export const byName = (name: string) => projects.find((p) => p.name === name)!;

// What the site lists: the works on the four chapter panels, in the order they stand there. The panels and
// the index at the end of the scroll (index.astro), llms.txt, llms-full.txt and the structured data (seo.ts)
// all read this and list nothing else; the other entries above are kept for the day one of them is shown.
export const panelWorks: Record<Category, string[]> = {
  粵拼: ["jyutping.org", "inject-jyutping", "ToJyutping"],
  輸入法: ["rime-cantonese", "jyutping.net"],
  "AI 工具": ["canto-filter", "Google 翻譯"],
  語音數據集: ["張悦楷講古語音數據集", "Common Voice 粵語"],
};
export const shown: Project[] = categories.flatMap((cat) =>
  panelWorks[cat].map(byName),
);

/** Only displayed projects are required; hidden catalogue entries remain untranslated. */
export function assertEnglishProjects(items: readonly Project[] = shown): void {
  for (const project of items) {
    assertNonEmptyStrings({
      displayName: project.en?.displayName,
      word: project.en?.word,
      desc: project.en?.desc,
    }, `projects[${project.name}].en`);
    for (const [index, link] of (project.links ?? []).entries()) {
      assertNonEmptyStrings(link.enLabel, `projects[${project.name}].links[${index}].enLabel`);
    }
  }
}
