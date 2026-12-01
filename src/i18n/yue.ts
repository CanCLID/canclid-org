import type { PageMessages } from "./types";
import { assertNonEmptyStrings } from "./validate";
import { preservedContent } from "./preserved-content";

// Original Cantonese copy, kept unchanged when the shared page was extracted.
export const yue = {
  skip: "跳去主要內容",
  home: "主頁",
  switchLanguage: "用英文閱讀呢頁",
  chapterNav: "章節",
  overview: "總覽",
  externalNav: "外部連結",
  projects: "項目",
  mapDescription:
    "西江與嶺南水墨長卷地圖：北起五嶺（越城嶺、都龐嶺、萌渚嶺、騎田嶺、大庾嶺），西連百色、海防、崇左、南寧，順西江經貴港、桂平、鬱林、容縣、梧州、賀州、羅定、德慶、雲浮、肇慶出羚羊峽，匯合韶關清遠北江與惠州東江，直抵廣州、佛山、順德、江門四邑、深圳、珠海、澳門、香港，南望茂名、湛江與海南儋州。",
  headlineLabel: "我哋係現代粵語技術標準基礎設施建設團隊",
  headlineIntro: "我哋係",
  headlineFirst: "現代粵語",
  headlineSecond: "技術標準",
  headlineEnd: "基礎設施建設團隊",
  lede: "我哋致力於粵語現代化所需嘅基礎設施建設，包括粵拼字庫詞庫、電子辭典、輸入法、NLP 工具、AI 語料庫、粵文同粵語語音數據集等等。",
  scroll: "向下滾動",
  expand: "展開",
  collapse: "收埋",
  translateAlt:
    "Google 翻譯嘅畫面：由英文譯去粵語，「Cantonese」譯做「廣州話」，下面有粵拼 gwong2zau1 waa2。",
  audioPlay: "播放原聲樣本",
  audioPause: "暫停原聲樣本",
  audioProgress: "原聲樣本播放進度",
  audioGloss: preservedContent.audioQuote.text,
  playKeys: "W A S D 平移・Q E 旋轉・滾輪放大縮細・Esc 返回長卷",
  playGo: "我想玩呢幅地圖！",
  playBack: "返回長卷",
  allHeading: "我哋嘅成果全部開源",
  moreStart: "仲有好多，去",
  moreJoin: "同",
  moreEnd: "睇晒",
  contact: "聯絡我哋",
  worldwide: "我哋團隊分佈喺世界各地",
  memberCities: "成員所在城市",
  loading: {
    title: "西江長卷",
    initial: "正在載入地圖同動畫",
    renderer: "正在準備水墨紋理",
    textures: "正在鋪開山川",
    terrain: "正在添上草木同建築",
    landmarks: "正在準備動畫",
    built: "即將展開",
    ready: "地圖準備好喇",
    slow: "地圖載入需時，可以先睇內容",
    skip: "先睇靜態版",
    enter: "展開地圖",
    preview: "載入畫面預覽",
    replay: "重播預覽",
    exitPreview: "退出預覽",
  },
  typing: {
    heading: "粵拼打字就咁簡單",
    play: "繼續示範",
    pause: "暫停示範",
    replay: "重播打字示範",
    steps: ["粵語拼音", "好易學", "半個鐘就學得識"],
  },
  flatMapLabel: "西江與嶺南水墨示意圖",
  chapters: [
    {
      zh: "粵拼",
      nav: "粵拼",
      seal: preservedContent.seals[0],
      reach:
        "崇左花山岩畫・南寧龍象塔・英國駐北海領事館・湛江法國公使署・儋州東坡書院",
      say: "粵語拼音係技術建設嘅基礎。我哋團隊維護粵拼標準參考網站，並提供漢字粵拼轉換工具同學習工具。",
      cat: "粵拼",
    },
    {
      zh: "輸入法",
      nav: "輸入法",
      seal: preservedContent.seals[1],
      reach:
        "容縣真武閣・梧州龍母聖像・賀州黃姚古戲台・德慶悅城龍母廟・肇慶披雲樓",
      say: "粵拼輸入法係書寫粵文第一途徑，我哋係 rime-cantonese 嘅創始同維護團隊。rime-cantonese 係最廣泛使用嘅粵拼輸入法碼表，係搜狗粵拼、Gboard 粵拼、Linux 系統內置粵拼鍵盤背後嘅輸入法碼表。我哋團隊亦推動咗蘋果公司喺 macOS 同 iOS 系統內置鍵盤中加入粵拼。",
      cat: "輸入法",
    },
    {
      zh: "AI 工具",
      nav: "AI 工具",
      seal: preservedContent.seals[2],
      reach: "梅關古道・韶關南華寺・順德清暉園",
      say: "我哋團隊係粵文篩選分類器 canto-filter 嘅創始同維護人。canto-filter 幫 Google 翻譯揾到足量嘅預訓練語料，谷歌翻譯因而",
      sayLink: {
        text: "喺 2024 年開始支援粵語",
        url: "https://blog.google/products-and-platforms/products/translate/google-translate-new-languages-2024/",
      },
      sayTail:
        "，同時「自動偵查語言」功能背後亦用 canto-filter 來區分粵文中文。我哋團隊就係 Google 翻譯支援粵語嘅幕後推手。",
      cat: "AI 工具",
    },
    {
      zh: "語音數據集",
      nav: "語音數據集",
      seal: preservedContent.seals[3],
      reach: "陳氏書院・廣東諮議局・廣州塔・開平瑞石樓・港澳中銀大廈",
      say: "我哋係 Common Voice 語音數據集粵語分區嘅發起同開發團隊。Common Voice 係當今語音 AI 技術嘅基準數據集，係 YouTube 粵文字幕、ChatGPT 同 Gemini 粵語語音對話能力等等嘅技術基礎。我哋仲開發咗張悦楷語音數據集，係當前最大、最優質、使用最廣泛嘅粵語語音數據集。",
      cat: "語音數據集",
    },
  ],
} satisfies PageMessages;

assertNonEmptyStrings(yue, "yue");
