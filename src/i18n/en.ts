import type { PageMessages } from "./types";
import { yue } from "./yue";
import { preservedContent } from "./preserved-content";
import { assertMatchingTranslationKeys, assertNonEmptyStrings } from "./validate";
import { englishName as n } from "../data/english-names";

const names = (...keys: string[]) => keys.map(n).join(", ");
const at = (place: string, sight: string) => `${n(sight)}, ${n(place)}`;
const reach = (...places: string[]) => places.join(" · ");

export const en = {
    skip: "Skip to main content",
    home: "home",
    chapterNav: "Chapters",
    overview: "Start",
    externalNav: "External links",
    projects: "Projects",
    switchLanguage: "Read this page in Cantonese",
    mapDescription: `An ink-wash scroll map of the ${n("西江")} and ${n("嶺南")}: from the ${n("五嶺")} (${names("越城嶺", "都龐嶺", "萌渚嶺", "騎田嶺", "大庾嶺")}) in the north, west to ${names("百色", "海防", "崇左", "南寧")}; following the ${n("西江")} through ${names("貴港", "桂平", "鬱林", "容縣", "梧州", "賀州", "羅定", "德慶", "雲浮", "肇慶")} and ${n("羚羊峽")}; joining the ${n("北江")} from ${names("韶關", "清遠")} and the ${n("東江")} from ${n("惠州")}; reaching ${names("廣州", "佛山", "順德", "江門")}, the ${n("四邑")}, ${names("深圳", "珠海", "澳門", "香港")}; and looking south towards ${names("茂名", "湛江")} and ${n("儋州")} on ${n("海南")}.`,
    headlineLabel: "We are the team building modern Cantonese technology standards and the infrastructure behind them",
    headlineIntro: "We are the team building",
    headlineFirst: "Modern Cantonese",
    headlineSecond: "Technology Standards",
    headlineEnd: "and the infrastructure behind them",
    lede: "We build infrastructure for modern Cantonese: Jyutping lexicons, online dictionaries, input methods, NLP tools, AI corpora, speech datasets, and so forth.",
    scroll: "Scroll down",
    expand: "Expand",
    collapse: "Collapse",
    translateAlt: "Google Translate translating “Cantonese” from English into Cantonese, with a Jyutping reading underneath.",
    audioPlay: "Play original audio sample",
    audioPause: "Pause original audio sample",
    audioProgress: "Original audio sample playback position",
    audioGloss: "The heroes of the world today are you, my lord, and me.",
    playKeys: "W A S D: move · Q E: rotate · Wheel: zoom · Esc: return to the scroll",
    playGo: "Explore the map!",
    playBack: "Return to the scroll",
    allHeading: "Everything we build is open source",
    moreStart: "Find all our other repositories and datasets on",
    moreJoin: "and",
    moreEnd: ".",
    contact: "Contact us",
    worldwide: "Our team is based around the world",
    memberCities: "Cities where our members live",
    loading: {
        title: "Along the West River",
        initial: "Loading the map and animation",
        renderer: "Preparing the ink textures",
        textures: "Drawing the mountains and rivers",
        terrain: "Adding trees and landmarks",
        landmarks: "Preparing the animation",
        built: "Opening the scroll",
        ready: "The map is ready",
        slow: "The map is taking a little longer. You can read on.",
        skip: "View static page",
        enter: "Explore the map",
        preview: "Loading screen preview",
        replay: "Replay preview",
        exitPreview: "Exit preview",
    },
    typing: {
        heading: "Typing in Jyutping is this simple",
        play: "Resume typing demo",
        pause: "Pause typing demo",
        replay: "Replay typing demo",
        steps: ["Jyutping", "Easy to learn", "Learn in half an hour"],
    },
    flatMapLabel: `Ink-wash map of the ${n("西江")} and ${n("嶺南")}`,
    chapters: [
        {
            zh: "Jyutping",
            nav: "Jyutping",
            seal: preservedContent.seals[0],
            reach: reach(at("崇左", "花山岩畫"), at("南寧", "龍象塔"), n("英國駐北海領事館"), at("湛江", "法國公使署"), at("儋州", "東坡書院")),
            say: "Jyutping is a foundation of Cantonese language technology. We maintain the Jyutping reference website and provide tools for converting Chinese characters to Jyutping and learning it.",
            cat: "粵拼",
        },
        {
            zh: "Input Methods",
            nav: "Input",
            seal: preservedContent.seals[1],
            reach: reach(at("容縣", "真武閣"), at("梧州", "龍母聖像"), at("賀州", "黃姚古戲台"), at("德慶", "悅城龍母廟"), at("肇慶", "披雲樓")),
            say: "Jyutping input is the primary way to type written Cantonese. We founded and maintain rime-cantonese, the most widely used Jyutping input lexicon. It powers Sogou Jyutping, Gboard Jyutping and Linux’s built-in Jyutping keyboards. We also helped bring Jyutping to Apple’s built-in macOS and iOS keyboards.",
            cat: "輸入法",
        },
        {
            zh: "AI Tools",
            nav: "AI",
            seal: preservedContent.seals[2],
            reach: reach(n("梅關古道"), at("韶關", "南華寺"), at("順德", "清暉園")),
            say: "We created and maintain canto-filter, a classifier for identifying written Cantonese. It helped Google Translate find enough pre-training text to ",
            sayLink: {
                text: "add Cantonese in 2024",
                url: "https://blog.google/products-and-platforms/products/translate/google-translate-new-languages-2024/",
            },
            sayTail: ". Its language detection also uses canto-filter to distinguish Cantonese from Chinese. Our team helped make Google Translate’s Cantonese support possible.",
            cat: "AI 工具",
        },
        {
            zh: "Speech Datasets",
            nav: "Speech",
            seal: preservedContent.seals[3],
            reach: reach(n("陳氏書院"), n("廣東諮議局"), n("廣州塔"), at("開平", "瑞石樓"), `Bank of China buildings in ${n("香港")} and ${n("澳門")}`),
            say: "We are the founding and development team behind the Cantonese component of the Common Voice speech dataset. Common Voice is a benchmark dataset for today’s speech AI, underpinning technologies such as Cantonese subtitles on YouTube and Cantonese voice conversations in ChatGPT and Gemini. We also developed the Zoeng Jyut Gaai speech dataset, currently the largest, highest-quality and most widely used Cantonese speech dataset.",
            cat: "語音數據集",
        },
    ],
} satisfies PageMessages;

assertNonEmptyStrings(en, "en");
assertMatchingTranslationKeys(yue, en, "en");
