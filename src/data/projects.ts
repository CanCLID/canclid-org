// Every project on the page. Only verified facts go here: names, descriptions and licences
// come from the repositories and dataset pages themselves. `word` is the two-character
// Cantonese word the page shows beside the project; its Jyutping is generated at build time.
export const categories = ['輸入', '粵拼', '文本', '語料'] as const;
export type Category = (typeof categories)[number];
export interface Project {
  cat: Category;
  word: string;
  name: string;
  desc: string;
  licence: string;
  url: string;
  commands?: string[];
}
export const github = "https://github.com/CanCLID";
export const huggingface = "https://huggingface.co/CanCLID";
export const projects: Project[] = [
  { cat: "輸入", word: "詞庫", name: "rime-cantonese", desc: "Rime 粵語拼音方案嘅上游詞表", licence: "CC-BY-4.0", url: "https://github.com/CanCLID/rime-cantonese-upstream" },
  { cat: "輸入", word: "下載", name: "jyutping.net", desc: "粵語拼音輸入法下載網站", licence: "BSD-2-Clause", url: "https://jyutping.net" },
  { cat: "輸入", word: "補丁", name: "rime-cantonese-schemes", desc: "Rime 粵拼輸入法補丁，畀用其他拼音方案嘅人", licence: "LGPL-3.0", url: "https://github.com/CanCLID/rime-cantonese-schemes" },
  { cat: "輸入", word: "元件", name: "rime-react", desc: "Rime 輸入法引擎嘅 React 元件", licence: "BSD-3-Clause", url: "https://github.com/CanCLID/rime-react" },
  { cat: "粵拼", word: "拼音", name: "jyutping.org", desc: "粵拼參考網站", licence: "MIT", url: "https://jyutping.org" },
  { cat: "粵拼", word: "標註", name: "ToJyutping", desc: "粵語拼音自動標註工具", licence: "BSD-2-Clause", url: "https://github.com/CanCLID/ToJyutping", commands: ["pip install ToJyutping", "npm install to-jyutping"] },
  { cat: "粵拼", word: "注音", name: "Inject Jyutping", desc: "喺網頁漢字上面加粵拼嘅瀏覽器擴充", licence: "BSD-2-Clause", url: "https://github.com/CanCLID/inject-jyutping" },
  { cat: "粵拼", word: "處理", name: "python-jyutping", desc: "處理粵拼嘅 Python 程式庫", licence: "", url: "https://github.com/CanCLID/python-jyutping" },
  { cat: "文本", word: "篩選", name: "canto-filter", desc: "粵文語料篩選器", licence: "MIT", url: "https://github.com/CanCLID/canto-filter" },
  { cat: "文本", word: "改錯", name: "typo-corrector", desc: "粵文錯別字自動修正器", licence: "MIT", url: "https://github.com/CanCLID/typo-corrector" },
  { cat: "文本", word: "字幕", name: "srt-eval", desc: "將 SRT 字幕嘅 CER 同 WER 畫出嚟睇", licence: "", url: "https://huggingface.co/spaces/CanCLID/srt-eval" },
  { cat: "語料", word: "講古", name: "zoengjyutgaai", desc: "張悦楷講古語音數據集", licence: "CC0", url: "https://canclid.github.io/zoengjyutgaai/" },
  { cat: "語料", word: "對話", name: "sentences", desc: "粵語對話語料", licence: "", url: "https://github.com/CanCLID/sentences" },
  { cat: "語料", word: "問答", name: "lingnaam-cantonese-cot-qa", desc: "粵語問答數據集，1.1 萬條，每條有問題、思考過程同答案", licence: "CC-BY-NC-4.0", url: "https://huggingface.co/datasets/CanCLID/lingnaam-cantonese-cot-qa" },
  { cat: "語料", word: "文獻", name: "gzdd", desc: "中文文獻 PDF 數據集，約 5,560 份", licence: "CC0-1.0", url: "https://huggingface.co/datasets/CanCLID/gzdd" },
];
export const byName = (name: string) => projects.find((p) => p.name === name)!;
