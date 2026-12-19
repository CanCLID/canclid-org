// Geography of the 西江 & 嶺南 pseudo-3D Gungbat scroll, as longitude and latitude.
// - Coastlines & islands: 1:10m Natural Earth (`./coastline`)
// - West River main stem (166 pts) & 40 major/secondary tributaries + Pearl River Delta waterways: `./hydrography`
// - 63 cities across 邕潯、勾漏、欽廉、廣府、四邑、香山、高陽、吳化 dialect corridors.
import { LAND_POLYS, COAST_STROKES } from './coastline.ts';
import { STEM_LL, BRANCHES_LL, PINCH_AT } from './hydrography.ts';

const COS = 0.9205; // cos(23°): keeps east-west distances true at this latitude
export const W = (lon: number, lat: number): [number, number] => [
  +((lon - 111.2) * COS).toFixed(4),
  +(-(lat - 22.9)).toFixed(4),
];
export type LL = [number, number];

export const STEM: LL[] = STEM_LL;

export const BRANCH: Record<string, LL[]> = Object.fromEntries(
  BRANCHES_LL.map((b) => [b.name, b.pts]),
);

export const COAST = COAST_STROKES;

/**
 * City markers across Lingnan and the Beibu Gulf:
 * - rank 1: Metropolitan & prefecture-level Cantonese hubs (shown in overview + zoomed)
 * - rank 2: Major river-confluence & dialect-corridor cities (shown as camera approaches)
 * - rank 3: Historic riverside Cantonese county towns (shown at close scroll range)
 */
export const CITY = [
  // ---- 桂西／桂南／桂東南：右江、左江、邕江、鬱江、潯江、北流河（繡江）、南流江、欽廉海岸 ----
  { n: '百色', en: "Pak-shik", lon: 106.63, lat: 23.89, member: false, rank: 1 },
  { n: '憑祥', en: "Pingsiang", lon: 106.76, lat: 22.10, member: false, rank: 2 },
  { n: '崇左', en: "Sungzo", lon: 107.36, lat: 22.40, member: false, rank: 1 },
  { n: '南寧', en: "Nanning", lon: 108.33, lat: 22.81, member: true, rank: 1 },
  { n: '東興', en: "Tong-hing", lon: 107.97, lat: 21.55, member: false, rank: 2 },
  { n: '防城港', en: "Fongsinggong", lon: 108.35, lat: 21.69, member: false, rank: 2 },
  { n: '欽州', en: "Yamchow", lon: 108.64, lat: 21.97, member: false, rank: 1 },
  { n: '北海', en: "Pakhoi", lon: 109.12, lat: 21.48, member: false, rank: 1 },
  { n: '合浦', en: "Hoppo", lon: 109.20, lat: 21.67, member: false, rank: 3 },
  { n: '橫州', en: "Hengchow", lon: 109.26, lat: 22.69, member: false, rank: 2 },
  { n: '貴港', en: "Kweihsien", lon: 109.60, lat: 23.10, member: false, rank: 1 },
  { n: '博白', en: "Pokpak", lon: 109.97, lat: 22.27, member: false, rank: 3 },
  { n: '桂平', en: "Kwaiping", lon: 110.08, lat: 23.40, member: false, rank: 1 },
  { n: '鬱林', en: "Watlam", lon: 110.16, lat: 22.63, member: false, rank: 1 },
  { n: '北流', en: "Paklow", lon: 110.35, lat: 22.71, member: false, rank: 2 },
  { n: '平南', en: "Pingnam", lon: 110.39, lat: 23.54, member: false, rank: 3 },
  { n: '容縣', en: "Jungyün", lon: 110.56, lat: 22.86, member: false, rank: 2 },
  { n: '藤縣', en: "Tengyün", lon: 110.91, lat: 23.38, member: false, rank: 2 },
  { n: '梧州', en: "Wuchow", lon: 111.29, lat: 23.48, member: true, rank: 1 },
  { n: '賀州', en: "Patpo", lon: 111.55, lat: 24.41, member: false, rank: 1 },

  // ---- 西江中游走廊（封開、鬱南、羅定、德慶、雲浮、新興、綏江懷集廣寧四會、肇慶） ----
  { n: '封開', en: "Funghoi", lon: 111.50, lat: 23.43, member: false, rank: 2 },
  { n: '鬱南', en: "Yunam", lon: 111.53, lat: 23.24, member: false, rank: 3 },
  { n: '羅定', en: "Loting", lon: 111.57, lat: 22.77, member: false, rank: 1 },
  { n: '德慶', en: "Takhing", lon: 111.78, lat: 23.15, member: false, rank: 2 },
  { n: '雲浮', en: "Wanfow", lon: 112.04, lat: 22.93, member: false, rank: 1 },
  { n: '懷集', en: "Waitsap", lon: 112.18, lat: 23.92, member: false, rank: 3 },
  { n: '新興', en: "Sunhing", lon: 112.23, lat: 22.70, member: false, rank: 3 },
  { n: '廣寧', en: "Kwongning", lon: 112.44, lat: 23.63, member: false, rank: 3 },
  { n: '肇慶', en: "Shiuhing", lon: 112.46, lat: 23.05, member: false, rank: 1 },
  { n: '四會', en: "Szewui", lon: 112.70, lat: 23.34, member: false, rank: 2 },

  // ---- 北江與東江走廊（樂昌、韶關、英德、清遠、增城、惠州） ----
  { n: '清遠', en: "Tsing Yuen", lon: 113.06, lat: 23.68, member: false, rank: 1 },
  { n: '英德', en: "Ying Tak", lon: 113.40, lat: 24.18, member: false, rank: 3 },
  { n: '樂昌', en: "Lokchong", lon: 113.35, lat: 25.13, member: false, rank: 2 },
  { n: '韶關', en: "Shiu Kwan", lon: 113.55, lat: 24.80, member: false, rank: 1 },
  { n: '增城', en: "Tsangsheng", lon: 113.83, lat: 23.29, member: false, rank: 3 },
  { n: '惠州', en: "Waichow", lon: 114.41, lat: 23.09, member: false, rank: 2 },

  // ---- 珠江三角洲與四邑水網（三水、佛山、順德、廣州、番禺、東莞、深圳、鶴山、江門、開平、台山、恩平、中山、珠海、澳門、香港） ----
  { n: '三水', en: "Samshui", lon: 112.88, lat: 23.16, member: false, rank: 3 },
  { n: '佛山', en: "Fatshan", lon: 113.04, lat: 22.99, member: false, rank: 1 },
  { n: '順德', en: "Shuntak", lon: 113.28, lat: 22.82, member: false, rank: 2 },
  { n: '廣州', en: "Canton", lon: 113.25, lat: 23.11, member: true, rank: 1 },
  { n: '番禺', en: "Punyü", lon: 113.36, lat: 22.92, member: false, rank: 3 },
  { n: '東莞', en: "Tungkun", lon: 113.80, lat: 23.04, member: false, rank: 1 },
  { n: '深圳', en: "Shumchün", lon: 114.06, lat: 22.54, member: false, rank: 1 },
  { n: '恩平', en: "Yanping", lon: 112.31, lat: 22.19, member: false, rank: 3 },
  { n: '開平', en: "Hoiping", lon: 112.69, lat: 22.38, member: false, rank: 2 },
  { n: '台山', en: "Toishan", lon: 112.79, lat: 22.25, member: false, rank: 2 },
  { n: '鶴山', en: "Hokshan", lon: 112.96, lat: 22.77, member: false, rank: 3 },
  { n: '江門', en: "Kongmoon", lon: 113.08, lat: 22.58, member: false, rank: 1 },
  { n: '中山', en: "Chungshan", lon: 113.38, lat: 22.52, member: false, rank: 1 },
  { n: '珠海', en: "Zyuhoi", lon: 113.56, lat: 22.27, member: false, rank: 1 },
  { n: '澳門', en: "Macao", lon: 113.55, lat: 22.18, member: false, rank: 1 },
  { n: '香港', en: "Hong Kong", lon: 114.16, lat: 22.28, member: true, rank: 1 },

  // ---- 粵西高陽片、吳化片走廊（陽春、陽江、信宜、高州、化州、茂名、吳川、廉江、湛江） ----
  { n: '陽春', en: "Yeungchun", lon: 111.79, lat: 22.17, member: false, rank: 3 },
  { n: '陽江', en: "Yeungkong", lon: 111.98, lat: 21.86, member: false, rank: 1 },
  { n: '信宜', en: "Sunyi", lon: 110.95, lat: 22.35, member: false, rank: 2 },
  { n: '高州', en: "Kochow", lon: 110.85, lat: 21.92, member: false, rank: 2 },
  { n: '茂名', en: "Moming", lon: 110.92, lat: 21.66, member: false, rank: 1 },
  { n: '化州', en: "Fachow", lon: 110.64, lat: 21.66, member: false, rank: 3 },
  { n: '吳川', en: "Ngchun", lon: 110.78, lat: 21.43, member: false, rank: 3 },
  { n: '廉江', en: "Limkong", lon: 110.28, lat: 21.65, member: false, rank: 3 },
  { n: '湛江', en: "Tsamkong", lon: 110.35, lat: 21.28, member: true, rank: 1 },

  // ---- 海南島與北部灣西岸歷史粵僑港埠（海南儋州、越南海防） ----
  { n: '儋州', en: "Tamchow", lon: 109.48, lat: 19.76, member: false, rank: 1 },
  { n: '海防', en: "Haiphong", lon: 106.68, lat: 20.85, member: false, rank: 1 },
];

export const RIVER = [
  { n: '左江', en: "Tso-kiang", lon: 107.68, lat: 22.55 },
  { n: '右江', en: "Yu Kiang", lon: 107.62, lat: 23.18 },
  { n: '邕江', en: "Yung River", lon: 108.78, lat: 22.68 },
  { n: '欽江', en: "Yam Kiang", lon: 108.88, lat: 22.20 },
  { n: '南流江', en: "Lien-kiang", lon: 109.68, lat: 21.96 },
  { n: '紅水河', en: "Hung-shui River", lon: 108.95, lat: 23.95 },
  { n: '柳江', en: "Liu-kiang", lon: 109.42, lat: 24.30 },
  { n: '黔江', en: "Kien-kiang", lon: 109.82, lat: 23.62 },
  { n: '鬱江', en: "Yuh-kiang", lon: 109.82, lat: 23.22 },
  { n: '潯江', en: "Hsün Chiang", lon: 110.64, lat: 23.48 },
  { n: '北流河', en: "Yung-kiang", lon: 110.72, lat: 23.06 },
  { n: '桂江', en: "Kwei-kiang", lon: 110.92, lat: 23.96 },
  { n: '賀江', en: "Ho Chiang", lon: 111.66, lat: 23.95 },
  { n: '羅定江', en: "Nan Chiang", lon: 111.66, lat: 22.92 },
  { n: '西江', en: "West River", lon: 112.08, lat: 23.09 },
  { n: '新興江', en: "Hsin Hsing Chiang", lon: 112.30, lat: 22.85 },
  { n: '綏江', en: "Sui Chiang", lon: 112.52, lat: 23.52 },
  { n: '北江', en: "North River", lon: 113.18, lat: 23.95 },
  { n: '連江', en: "Linkiang", lon: 112.78, lat: 24.36 },
  { n: '東江', en: "East River", lon: 114.18, lat: 23.22 },
  { n: '潭江', en: "Tam Kiang", lon: 112.52, lat: 22.29 },
  { n: '漠陽江', en: "Makyeung Ho", lon: 111.84, lat: 22.04 },
  { n: '鑒江', en: "Kam Kiang", lon: 110.76, lat: 21.78 },
  { n: '磨刀門', en: "Moto Mun", lon: 113.42, lat: 22.12 },
  { n: '伶仃洋', en: "Lingding Sea", lon: 113.78, lat: 22.42 },
];

export interface PeakSpec {
  n: string;
  en: string;
  lon: number;
  lat: number;
  y: number;
  ngling?: boolean;
  major?: boolean;
}

/**
 * Geographically verified summits of the Five Ridges ("五嶺" — northern boundary between 嶺南 & 嶺北)
 * and the major interior mountain ranges of Lingnan ("嶺南名山大川").
 */
export const PEAKS: PeakSpec[] = [
  // ---- 五嶺（嶺南與嶺北天然分界長城，自西向東：越城嶺、都龐嶺、萌渚嶺、騎田嶺、大庾嶺） ----
  { n: '越城嶺', en: "Yüehchengling", lon: 110.36, lat: 25.68, y: 0.38, ngling: true, major: true }, // 貓兒山 2142m（華南第一峰，五嶺最西一嶺）
  { n: '都龐嶺', en: "Tupangling", lon: 111.31, lat: 25.51, y: 0.34, ngling: true, major: true }, // 韭菜嶺 2009m
  { n: '萌渚嶺', en: "Mengchuling", lon: 111.88, lat: 25.04, y: 0.32, ngling: true, major: true }, // 馬塘頂 1787m／姑婆山 1844m
  { n: '騎田嶺', en: "Ketin Ridge", lon: 112.95, lat: 25.52, y: 0.33, ngling: true, major: true }, // 騎田嶺 1570m—南嶺石坑崆 1902m
  { n: '大庾嶺', en: "Ta-yu-ling", lon: 114.02, lat: 25.29, y: 0.30, ngling: true, major: true }, // 梅嶺（毗鄰梅關古道）

  // ---- 嶺南主要名山（嚴格按真實經緯度與流域分水嶺定位） ----
  { n: '十萬大山', en: "Shep-man Shan", lon: 107.88, lat: 21.92, y: 0.25, major: true }, // 蒔良嶺 1462m
  { n: '大明山', en: "Daaiming Mountain", lon: 108.50, lat: 23.48, y: 0.25, major: true },   // 龍頭山 1760m
  { n: '六萬大山', en: "Lukmaan Mountains", lon: 109.64, lat: 22.56, y: 0.20 },              // 1118m
  { n: '大容山', en: "Daaijung Mountain", lon: 110.22, lat: 22.89, y: 0.22 },                // 1275m
  { n: '大瑤山', en: "Daaijiu Mountains", lon: 110.12, lat: 24.06, y: 0.31, major: true },   // 聖堂山 1979m
  { n: '雲開大山', en: "Wanhoi Mountains", lon: 111.22, lat: 22.32, y: 0.28, major: true }, // 大田頂 1704m（粵西第一峰）
  { n: '雲霧山', en: "Wanmou Mountain", lon: 111.60, lat: 22.42, y: 0.22 },                // 1140m
  { n: '天露山', en: "Tinlou Mountain", lon: 112.26, lat: 22.46, y: 0.21 },                // 1251m
  { n: '鼎湖山', en: "Ting Wu Shan", lon: 112.55, lat: 23.21, y: 0.23, major: true },   // 1000m
  { n: '羚羊峽', en: "Ling Yung Hap", lon: 112.60, lat: 23.12, y: 0.14 },
  { n: '西樵山', en: "Sai-tsiu Hills", lon: 112.97, lat: 22.94, y: 0.15 },                // 344m（珠江三角洲古火山丘）
  { n: '丹霞山', en: "Tan Ha Hill", lon: 113.74, lat: 25.03, y: 0.23, major: true },   // 619m
  { n: '九連山', en: "Kau-lin San", lon: 114.48, lat: 24.53, y: 0.26, major: true },   // 1430m
  { n: '羅浮山', en: "Lo Fou Shan", lon: 114.08, lat: 23.31, y: 0.24, major: true },   // 飛雲頂 1296m（嶺南第一山）
  { n: '白雲山', en: "White Cloud Hills", lon: 113.28, lat: 23.28, y: 0.14 },                // 摩星嶺 382m
  { n: '五桂山', en: "Nggwai Mountain", lon: 113.45, lat: 22.40, y: 0.15 },                // 531m
  { n: '大帽山', en: "Tai Mo Shan", lon: 114.13, lat: 22.41, y: 0.18 },                // 957m（香港最高峰）
  { n: '五指山', en: "Five-Finger Mountain", lon: 109.70, lat: 18.90, y: 0.27, major: true },   // 1867m（海南島第一峰）
];

/** Five-Ridges watershed boundary trace separating 嶺南 (south) from 嶺北 (north). */
export const NGLING_BOUNDARY: LL[] = [
  [109.82, 25.22],
  [110.12, 25.46],
  [110.36, 25.68], // 越城嶺（五嶺之首）
  [110.74, 25.50], // 湘桂走廊靈渠鞍部
  [111.12, 25.28],
  [111.31, 25.51], // 都龐嶺
  [111.58, 25.12],
  [111.88, 25.04], // 萌渚嶺
  [112.38, 25.18],
  [112.95, 25.52], // 騎田嶺
  [113.54, 25.34],
  [114.02, 25.29], // 大庾嶺西峰
  [114.34, 25.32], // 梅關古道隘口
  [114.68, 25.44], // 大庾嶺東峰
  [114.96, 25.52],
];

const KITE_FIELD = { lon: 111.9873, lat: 21.8642 }; // 陽江鴛鴦湖畔南國風箏場 (WGS84)

export const CULTURE = [
  { id: 'faasaan', n: '花山岩畫', en: "Faasaan Rock Art", lon: 107.18, lat: 22.26, y: 0.25 },
  { id: 'lungzoeng', n: '龍象塔', en: "Lungzoeng Pagoda", lon: 108.42, lat: 22.77, y: 0.34 },
  { id: 'bakhoiConsulate', n: '英國駐北海領事館', en: "British Consulate, Pakhoi", lon: 109.28, lat: 21.53, y: 0.20 },
  { id: 'zanmou', n: '經略台真武閣', en: "Gingloek Terrace and Zanmou Pavilion", lon: 110.58, lat: 22.92, y: 0.25 },
  { id: 'lungmouStatue', n: '龍母聖像', en: "Dragon Mother Statue", lon: 111.34, lat: 23.55, y: 0.33 },
  { id: 'wongjiuStage', n: '黃姚古戲台', en: "Wongjiu Old Opera Stage", lon: 111.43, lat: 24.33, y: 0.19 },
  { id: 'lungmou', n: '悅城龍母廟', en: "Dragon Mother Temple, Yut Sing", lon: 112.05, lat: 23.14, y: 0.22 },
  { id: 'lychee', n: '荔枝', en: "Lychee", lon: 111.05, lat: 21.86, y: 0.15 },
  // 畫嘅係細葉榕（Ficus microcarpa）：板根、橫枝、垂落地嘅氣根（榕鬚）。大葉榕（黃葛樹）冇噉嘅榕鬚，所以個名寫明細葉榕。
  { id: 'banyan', n: '細葉榕', en: "Chinese Banyan", lon: 113.06, lat: 22.46, y: 0.20 },
  { id: 'legation', n: '法國公使署', en: "French Administrator's Residence", lon: 110.44, lat: 21.18, y: 0.23 },
  // 遂溪縣城（遂城）喺 110.25°E 21.38°N，喺望西北嗰個鏡頭（而家係「輸入法」嘅開頭鏡頭）入面啱啱匿咗喺湛江個城名後面，所以隊獅企喺縣城西南、
  // 縣境中部（遂溪由遂城向西去到北部灣）。獅舞（廣東醒獅）2006 年列入第一批國家級非物質文化遺產，遂溪縣係申報地之一。
  { id: 'singsi', n: '遂溪醒獅', en: "Suikai Lion Dance", lon: 110.02, lat: 21.26, y: 0.27 },
  { id: 'lingzhiKite', n: '陽江靈芝風箏', en: "Yeungkong Lingzhi Kite", ...KITE_FIELD, y: 0.25 },
  { id: 'dragonKite', n: '陽江龍串風箏', en: "Yeungkong Dragon Kite", ...KITE_FIELD, y: 0.25 },
  { id: 'goldfishKite', n: '陽江金魚風箏', en: "Yeungkong Goldfish Kite", ...KITE_FIELD, y: 0.25 },
  { id: 'muigwaan', n: '梅關古道', en: "Mei Pass Old Road", lon: 114.34, lat: 25.32, y: 0.22 },
  // 東坡書院喺儋州中和鎮東郊（中和鎮約 109.35°E 19.74°N；書院本身嘅精確座標未查到）。成個書院畫得比實際大好多，
  // 企喺原位嘅話西邊伸咗出儋州灣、東邊冚住「儋州」個城名。所以企喺南面最近、成座（電腦、手機兩個比例）都喺陸地、
  // 又離開個城名嘅位置，用 landPolys 驗過；轉向喺 landmarks/dungbo.ts（頭門向西南，對住「粵拼」第二個鏡頭）。
  // 位置、轉向同嗰個鏡頭係一齊揀嘅：書院要成個喺畫面入面（右下角）。改其中一樣之前要三樣一齊再驗。
  { id: 'dungbo', n: '東坡書院', en: "Dungbo Academy", lon: 109.31, lat: 19.56, y: 0.2 },
  { id: 'lingziu', n: '南華寺靈照塔', en: "Lingziu Pagoda, Nam Wa Temple", lon: 113.66, lat: 24.54, y: 0.27 },
  { id: 'peiwan', n: '披雲樓', en: "Peiwan Tower", lon: 112.456, lat: 23.102, y: 0.25 },
  { id: 'cingfai', n: '清暉園', en: "Cingfai Garden", lon: 113.19, lat: 22.91, y: 0.22 },
  { id: 'waterpine', n: '水松', en: "Swamp Cypress", lon: 113.10, lat: 22.80, y: 0.20 },
  { id: 'boats', n: '龍舟', en: "Dragon Boat", lon: 112.97, lat: 22.81, y: 0.08 },
  { id: 'hungtausyun', n: '紅頭船', en: "Red-headed Junk", lon: 113.74, lat: 22.34, y: 0.12 },
  // 天星小輪：個名跟住隻船行（scene/vessels.ts 每格話畀 scene/labels.ts 知隻船喺邊），呢度嘅經緯度只係航線中點（同下面 `ferry` 一樣）。
  { id: 'tinsing', n: '天星小輪', en: "Star Ferry", lon: 114.056, lat: 22.238, y: 0.1 },
  { id: 'cangaaci', n: '陳家祠', en: "Chun-Ka-Chie Temple", lon: 113.05, lat: 23.16, y: 0.21 },
  { id: 'zijiguk', n: '廣東諮議局', en: "Kwangtung Provincial Assembly", lon: 113.48, lat: 23.18, y: 0.25 },
  { id: 'kapok', n: '紅棉', en: "Cotton Tree", lon: 113.66, lat: 23.23, y: 0.22 },
  { id: 'tower', n: '廣州塔', en: "Canton Tower", lon: 113.36, lat: 22.99, y: 0.50 },
  { id: 'diulau', n: '瑞石樓', en: "Seoisek Tower", lon: 112.62, lat: 22.31, y: 0.32 },
  { id: 'ruins', n: '大三巴', en: "Ruins of St. Paul's", lon: 113.49, lat: 22.23, y: 0.26 },
  { id: 'bridge', n: '港珠澳大橋', en: "Hong Kong–Zyuhoi–Macao Bridge", lon: 113.72, lat: 22.25, y: 0.14 },
  { id: 'naamtau', n: '南頭古城門', en: "Nam Tau Old City Gate", lon: 113.92, lat: 22.54, y: 0.22 },
  { id: 'wongtaisin', n: '黃大仙祠', en: "Wong Tai Sin Temple", lon: 114.122, lat: 22.378, y: 0.16 },
  { id: 'boctower', n: '中銀大廈', en: "Bank of China Tower", lon: 114.242, lat: 22.228, y: 0.36 },
];

// `places` are the cities and ranges a chapter's own copy names (`say` and `reach` in index.astro), spelt as in
// CITY and PEAKS. The index at the end of the scroll uses them: point at a chapter there (or scroll through
// it) and these names stay on the whole map while every other name thins out (`setStretch()` in scene/labels.ts).
// rest: a stretch inside a chapter where the camera is travelling and the panel steps aside; the chapter
// stays the current one in the header all the while (scene/ui.ts).
export const CHAPTERS: { from: number; to: number; side: 'left' | 'right'; places: string[]; rest?: [number, number] }[] = [
  // 1. 粵拼（崇左花山＋南寧龍象塔 → 北部灣英國駐北海領事館＋湛江法國公使署＋海防＋儋州）
  { from: 0.09, to: 0.25, side: 'left' as const, places: ['百色', '崇左', '南寧', '欽州', '北海', '茂名', '湛江', '儋州', '海防'] },
  // 2. 輸入法（橫跨兩鏡：由東南望北部灣（北海・湛江・遂溪醒獅） → 梧州龍母聖像・容縣真武閣・賀州黃姚古戲台・德慶悅城龍母廟）
  { from: 0.27, to: 0.405, side: 'right' as const, places: ['容縣', '桂平', '梧州', '賀州', '封開', '羅定', '德慶', '雲浮', '肇慶'] },
  // 3. AI 工具（橫跨兩鏡：肇慶披雲樓・羚羊峽・佛山・廣州・順德清暉園近景 → 旋過廣州向北 → 梅關古道＋韶關南華寺靈照塔向南俯瞰全嶺南）。
  // 頭一個鏡頭（肇慶、佛山、廣州近景）以前係「輸入法」嘅第三個鏡頭，用戶叫撥咗過嚟：呢章嘅文案本身就講佛山同順德清暉園。
  // 兩個鏡頭之間嗰段長過場（拉遠到廣州、旋去諮議局側面、再向北去韶關），面板一路留喺度。以前呢段有 rest: [0.5, 0.62]，
  // 面板會收埋、到咗韶關先再出返嚟；用戶話唔好消失，要一直保持住（2026-11-30）。rest 呢個機制仲喺度，而家冇章節用。
  { from: 0.42, to: 0.71, side: 'left' as const, places: ['越城嶺', '都龐嶺', '萌渚嶺', '騎田嶺', '大庾嶺', '韶關', '清遠', '佛山', '順德'] },
  // 4. 語音數據集（廣州陳家祠＋廣東諮議局＋廣州塔＋四邑開平瑞石樓＋港澳深中銀大廈與黃大仙祠）
  { from: 0.78, to: 0.89, side: 'right' as const, places: ['廣州', '江門', '開平', '香港', '澳門', '深圳'] },
];

const at = (name: string): LL => {
  const c = CITY.find((x) => x.n === name)!;
  return [c.lon, c.lat];
};
const atW = (name: string): [number, number] => W(...at(name));

export interface CameraKey {
  p: number;
  look: [number, number];
  off: [number, number, number];
  shift: number;
  fov?: number;
  lookY?: number;
  /**
   * The same key on a phone held upright, where it differs (scene/camera.ts). There the map is a tall strip
   * between the header and the chapter's sheet, a little wider than a third of what a desktop shows: a view
   * framed for a wide window puts its sights off the two sides and fills the strip with what lay between them.
   */
  m?: { look?: [number, number]; off?: [number, number, number]; fov?: number };
  /** Optional DJI-style drone Point-of-Interest (POI) polar orbit to the next keyframe (`center` = focal `[x, z]`). */
  orbit?: {
    center: [number, number];
    dir?: 'cw' | 'ccw' | 'short';
    /** Normalized progress (0..1) inside this segment at which `look` begins panning from `a.look` to `b.look` while continuing to rotate. */
    panFrom?: number;
    radiusPull?: number;
    focusWeight?: number;
  };
}

// `m` 係同一個鏡頭喺直揸手機上面嘅版本（2026-11-30，用 iPhone SE 375x667 校，另外睇過 320x568 同 390x844）。
// 手機上面地圖係導航欄同章節卡片中間嗰條直條，闊度得桌面嘅三分一多啲：為闊視窗構圖嘅鏡頭，景物會走晒去
// 兩邊出面，中間淨係得返海。用戶擔心嘅就係呢樣（「手機屏幕下我哋原先啲鏡頭可能要重新定」）。各個鏡頭點改：
//  ・開卷同收卷嘅全景：望嘅位向東移咗 1.04 度（111.90°E）。手機條直條闊度裝唔晒由南寧到香港成幅圖，本來對住中間
//    （110.86°E）嘅話廣州喺最右邊度、珠三角切咗出去；用戶話要向東移少少先睇到珠三角。而家右邊係廣州、珠海同珠江口，
//    左邊到湛江、鬱林為止，南寧同北海喺畫面外面（佢哋喺「粵拼」同「輸入法」嘅鏡頭有自己嘅位）。
//  ・粵拼鏡頭一：由憑祥、崇左慢慢向東望南寧；章頭向西多少少，窄屏都顯示得晒憑祥個名。
//  ・粵拼鏡頭二：連方向都轉咗，由南偏西望北偏東（N25°E，桌面係 N68.5°E），等湛江（醒獅、公使署）喺上面、
//    儋州東坡書院喺下面，啱直條。桌面嗰個方向兩樣嘢一左一右，手機度一係入唔晒，一係中間全部係海。
//  ・輸入法鏡頭一：望嘅位向東移，北海領事館同湛江醒獅、公使署都入鏡。
//  ・AI 工具鏡頭二：望嘅位向東北移，大庾嶺梅關古道同韶關喺下面，廣州喺上面。
//  ・語音數據集：成章慢慢由西搖去東（開平碉樓、廣州 → 伶仃洋、珠海 → 香港、深圳），因為珠三角闊過條直條，
//    一個定鏡放唔晒呢章提到嘅景物。
// 梧州同佛山、廣州近景兩個鏡頭喺手機度本身就啱，冇另外寫。加新鏡頭嗰陣記得喺手機尺寸睇一次。
const KEYS: CameraKey[] = [
  // 開卷全景總覽（43° 古畫平遠斜俯角＋動態右移鋪滿右側畫幅，完整納入北界五嶺、西岸海防至南端海南島儋州）
  { p: 0.00, look: W(110.86, 23.10), off: [0.0, 7.12, 7.52], shift: -0.142, fov: 12.5, m: { look: W(111.90, 23.10) } },
  { p: 0.06, look: W(110.84, 23.08), off: [0.0, 6.96, 7.36], shift: -0.142, fov: 12.5, m: { look: W(111.88, 23.08) } },
  // 第 1 章「粵拼」鏡頭一（左側面板，地圖右置）：精確對齊 Google Earth 33.3° 斜俯角與 N41°E（西南向東北）視角
  { p: 0.10, look: W(108.38, 22.26), off: [-1.95, 1.95, 2.24], shift: -0.165, fov: 34, m: { look: W(107.55, 22.45) } },
  { p: 0.15, look: W(108.48, 22.34), off: [-1.86, 1.86, 2.14], shift: -0.165, fov: 34, m: { look: W(107.95, 22.50) } },
  // 第 1 章鏡頭二（全卷第二個鏡頭）：由北部灣西南面望向東北偏東（N68.5°E）、俯角 32.6°。方向同俯角係照用戶畀嘅
  // Google Earth 截圖擬合出嚟嘅（用 12 個城市喺截圖入面嘅位置，誤差係畫面高度嘅 1.2%）：左邊北海，中間湛江、茂名，
  // 上面梧州，右邊海口，右下儋州。用戶畀過兩張截圖：第一張俯角 38.2°，佢話想個鏡頭抬高少少，第二張就係而家呢個。
  //
  // 同截圖唔同嘅地方：截圖係成個視窗，但頁面左邊有章節面板。所以呢個鏡頭同鏡頭一一樣用 shift，將畫面擺喺面板右邊
  // 嗰片位（camera.ts 會跟視窗闊度自動置中、窄視窗自動拉遠），再拉遠到 3.94 個地圖單位（截圖係 3.03），等北海同
  // 儋州東坡書院兩樣都喺畫面入面：1920x961、1440x900、1366x768 都計過。唔用 shift 嘅話，1440 闊嘅視窗北海會入咗面板下面，
  // 拉幾遠都救唔返。以前呢個鏡頭係望西北（N45°W）嘅，儋州喺畫面左下角外面。
  { p: 0.20, look: W(109.91, 20.80), off: [-3.52, 2.42, 1.39], shift: -0.165, fov: 34, m: { look: W(109.97, 20.42), off: [-1.35, 2.05, 2.90] } },
  { p: 0.24, look: W(109.93, 20.79), off: [-3.485, 2.396, 1.376], shift: -0.165, fov: 34, m: { look: W(109.99, 20.41), off: [-1.34, 2.03, 2.87] } },
  // 第 2 章「輸入法」開頭鏡頭（全卷第三個鏡頭）：由東南望向西北（N45°W）、俯角 34°——正中北海同英國領事館，右邊湛江
  // 法國公使署、遂溪醒獅同雷州半島，左下海南儋州；左上角（海防、崇左、南寧）喺呢章嘅面板下面。呢個本來係「粵拼」嘅
  // 第二個鏡頭，嗰度改咗望東北偏東之後冇咗；用戶叫加返做「輸入法」嘅開頭，擺喺望梧州嗰個鏡頭前面，數值同以前一樣。
  // 遂溪隊醒獅同湛江啲椰樹當初就係對住呢個鏡頭擺嘅（梅花樁打斜 45°、樹唔遮獅）。
  // 位係由梧州嗰個鏡頭度勻出嚟嘅：嗰個鏡頭以前由 0.29 停到 0.39，而家停 0.355 到 0.395，成卷長度同其他鏡頭都冇變。
  { p: 0.285, look: W(109.58, 21.18), off: [1.96, 1.86, 1.94], shift: 0.00, fov: 34, m: { look: W(109.85, 21.22) } },
  { p: 0.32, look: W(109.54, 21.22), off: [1.90, 1.80, 1.88], shift: 0.00, fov: 34, m: { look: W(109.82, 21.25) } },
  // 第 2 章鏡頭二（全卷第四個鏡頭）：精確對齊 Google Earth 42° 斜俯角與 N5°E 視角——正中梧州與龍母聖像，左見桂平・藤縣・容縣真武閣，右見封開・羅定・德慶悅城龍母廟・雲浮・肇慶
  { p: 0.355, look: W(111.29, 23.60), off: [-0.23, 2.38, 2.64], shift: 0.00, fov: 36 },
  { p: 0.395, look: W(111.38, 23.56), off: [-0.22, 2.28, 2.53], shift: 0.00, fov: 36 },
  // 第 3 章「AI 工具」鏡頭一（全卷第五個鏡頭；以前係第 2 章「輸入法」嘅第三個鏡頭）：42° 斜俯角與東南向西北近景視角——見肇慶披雲樓・鼎湖山與羚羊峽出口，正上見三江匯於三水，中下鋪開佛山・廣州與順德清暉園
  { p: 0.43, look: W(113.04, 23.09), off: [0.86, 1.13, 0.88], shift: 0.00, fov: 40 },
  { p: 0.48, look: W(113.02, 23.12), off: [0.83, 1.09, 0.86], shift: 0.00, fov: 40 },
  // 三段式連貫過場運鏡（羚羊峽 → 廣州落定 → 旋至諮議局側面 → 邊旋轉邊向北平移至韶關）：
  // (1) p=0.48→0.525：保持原東南朝向唔轉動，先平穩拉遠升空並將視角中心落定喺廣州；
  // (2) p=0.525→0.561（panFrom=0.36）：鎖定廣州為中心緩和逆時針旋轉至廣東諮議局正東側面（約 84°–87°）；
  // (3) p=0.561→0.625：唔停頓旋轉，由諮議局側面開始一邊繼續旋轉至北偏西 10.7° 向南偏東俯瞰角、一邊同步向北平移拉遠至韶關與梅關古道！
  {
    p: 0.525,
    look: atW('廣州'),
    off: [1.46, 2.08, 1.56],
    shift: 0.00,
    fov: 40,
    orbit: { center: at('廣州'), dir: 'ccw', panFrom: 0.36, radiusPull: 0.04, focusWeight: 1.0 },
  },
  { p: 0.625, look: W(113.24, 24.06), off: [-0.72, 3.18, -3.82], shift: 0.00, fov: 40, m: { look: W(113.75, 24.50) } },
  {
    p: 0.70,
    look: W(113.22, 24.02),
    off: [-0.70, 3.10, -3.72],
    shift: 0.00,
    fov: 40,
    m: { look: W(113.73, 24.46) },
    orbit: { center: at('廣州'), dir: 'cw', radiusPull: 0.10, focusWeight: 0.90 },
  },
  // 第 4 章「語音數據集」（全卷第六個鏡頭）：41.5° 仰高斜視珠三角與四邑港澳深全景，視角中心向東北微調以騰出右上方留白安放文字卡片
  { p: 0.78, look: W(113.53, 22.83), off: [0.11, 1.69, 1.90], shift: 0.00, fov: 36, m: { look: W(113.00, 22.62) } },
  { p: 0.89, look: W(113.55, 22.81), off: [0.11, 1.63, 1.86], shift: 0.00, fov: 36, m: { look: W(113.90, 22.45) } },
  // 收卷歸源（最尾一鏡・「項目」）：由珠三角拉遠升空回到開卷全嶺南總覽構圖，鏡頭完全落定後於左欄浮現卷尾項目索引（四張卡片上面嘅項目）。
  { p: 0.99, look: W(110.86, 23.10), off: [0.0, 7.12, 7.52], shift: -0.142, fov: 12.5, m: { look: W(111.90, 23.10) } },
  { p: 1.00, look: W(110.86, 23.10), off: [0.0, 7.12, 7.52], shift: -0.142, fov: 12.5, m: { look: W(111.90, 23.10) } },
];

export interface RidgeSpec {
  spine: LL[];
  w: number;
  h: number;
  peaks: number;
  ink: number;
}

/**
 * Geographically Accurate 3D Gungbat Mountain Ranges ("五嶺北障 ＋ 嶺南名山龍脈"):
 * Every spine follows its real-world WGS84 strike, summit position, and true watershed divide!
 */
const RIDGES_LL: RidgeSpec[] = [
  // ==== 一、五嶺北障（嶺南與嶺北天然分界長城：越城嶺 · 都龐嶺 · 萌渚嶺 · 騎田嶺 · 大庾嶺） ====
  // 桂北黔南遠山餘脈（九萬大山—駕橋嶺，襯托西段天際）
  { spine: [[108.15, 25.18], [108.75, 25.32], [109.32, 25.24]], w: 0.26, h: 0.27, peaks: 4, ink: 0.54 },
  { spine: [[109.48, 25.14], [109.76, 25.28], [109.98, 25.24]], w: 0.20, h: 0.25, peaks: 3, ink: 0.56 },
  // 1. 越城嶺（興安／資源／全州，主峰貓兒山 2142m 華南第一峰，湘江與漓江分水嶺：主脊＋老山界西翼雙脈並峙）
  { spine: [[109.96, 25.18], [110.16, 25.44], [110.36, 25.68], [110.62, 25.92]], w: 0.26, h: 0.39, peaks: 5, ink: 0.92 },
  { spine: [[109.86, 25.38], [110.10, 25.62], [110.28, 25.82]], w: 0.18, h: 0.31, peaks: 3, ink: 0.85 },
  // 2. 都龐嶺（灌陽／恭城／江永，主峰韭菜嶺 2009m，桂江與瀟水分水嶺）
  { spine: [[111.02, 25.04], [111.18, 25.28], [111.31, 25.51], [111.48, 25.74]], w: 0.22, h: 0.35, peaks: 4, ink: 0.88 },
  // 3. 萌渚嶺—姑婆山（賀州富川／鍾山／江華，馬塘頂 1787m、姑婆山 1844m，賀江北源屏障）
  { spine: [[111.54, 24.62], [111.72, 24.86], [111.90, 25.05], [112.22, 25.22]], w: 0.22, h: 0.33, peaks: 4, ink: 0.88 },
  // 4. 騎田嶺與南嶺瑤山（郴州／宜章／樂昌／乳源，騎田嶺 1570m 連綿廣東第一峰石坑崆 1902m）
  { spine: [[112.60, 25.24], [112.92, 25.52], [113.20, 25.60], [113.46, 25.44]], w: 0.22, h: 0.34, peaks: 4, ink: 0.88 },
  { spine: [[112.64, 24.92], [112.99, 24.95], [113.26, 25.02]], w: 0.18, h: 0.32, peaks: 3, ink: 0.85 }, // 南嶺石坑崆
  // 5. 大庾嶺／梅嶺（南雄—大庾交界，於 114.34°E, 25.32°N 留出真實梅關古道山口鞍部！）
  { spine: [[113.76, 25.18], [114.02, 25.29], [114.25, 25.31]], w: 0.18, h: 0.30, peaks: 3, ink: 0.88 }, // 大庾嶺西段（帽子峰）
  { spine: [[114.43, 25.33], [114.68, 25.44], [114.96, 25.52]], w: 0.19, h: 0.30, peaks: 3, ink: 0.88 }, // 大庾嶺東段（梅嶺東峰）

  // ==== 二、桂南・桂中・桂東名山與喀斯特峰林 ====
  // 十萬大山（防城／上思／寧明，蒔良嶺 1462m，明江與北部灣諸河分水嶺）
  { spine: [[107.46, 21.75], [107.88, 21.92], [108.28, 22.08]], w: 0.20, h: 0.26, peaks: 4, ink: 0.82 },
  // 大新—崇左左江北岸喀斯特峰叢
  { spine: [[107.14, 22.60], [107.44, 22.75], [107.74, 22.83]], w: 0.14, h: 0.25, peaks: 4, ink: 0.82 },
  // 大明山（武鳴／馬山／上林，龍頭山 1760m，北西—南東走向）
  { spine: [[108.34, 23.64], [108.50, 23.48], [108.68, 23.32]], w: 0.18, h: 0.26, peaks: 3, ink: 0.78 },
  // 六萬大山（欽州浦北—鬱林交界，欽江與南流江分水嶺）
  { spine: [[109.42, 22.34], [109.64, 22.56], [109.82, 22.74]], w: 0.14, h: 0.20, peaks: 3, ink: 0.72 },
  // 大容山—勾漏山（鬱林北流北側，鬱江與南流江／北流河分水嶺）
  { spine: [[110.02, 22.84], [110.22, 22.89], [110.44, 22.96]], w: 0.14, h: 0.22, peaks: 3, ink: 0.76 },
  // 大瑤山（金秀，聖堂山 1979m，黔江／柳江與蒙江／桂江分水嶺）
  { spine: [[109.88, 23.86], [110.12, 24.06], [110.34, 24.28]], w: 0.20, h: 0.32, peaks: 4, ink: 0.86 },
  // 桂林—陽朔漓江兩岸峰林與海洋山（1908m）
  { spine: [[110.30, 24.48], [110.36, 24.78], [110.24, 25.08]], w: 0.10, h: 0.30, peaks: 5, ink: 0.86 },
  { spine: [[110.68, 24.90], [110.76, 25.16], [110.84, 25.38]], w: 0.12, h: 0.29, peaks: 4, ink: 0.82 },
  { spine: [[111.02, 23.88], [111.18, 24.12], [111.32, 24.34]], w: 0.13, h: 0.23, peaks: 3, ink: 0.72 }, // 桂江與賀江分水嶺

  // ==== 三、粵西三大山脈（雲開大山 · 雲霧山 · 天露山） ====
  // 雲開大山主峰大田頂（信宜／高州，1704m 粵西第一峰）及北延岑溪—容縣山脊
  { spine: [[111.15, 22.14], [111.24, 22.32], [111.38, 22.52]], w: 0.17, h: 0.29, peaks: 3, ink: 0.84 },
  { spine: [[110.72, 22.52], [110.96, 22.68], [111.20, 22.88]], w: 0.15, h: 0.25, peaks: 3, ink: 0.78 },
  // 雲霧山（陽春／羅定／信宜，大雲霧山 1140m，羅定江與漠陽江分水嶺）
  { spine: [[111.46, 22.24], [111.60, 22.42], [111.76, 22.60]], w: 0.14, h: 0.22, peaks: 3, ink: 0.74 },
  // 天露山（新興／開平／恩平，1251m，新興江與潭江／漠陽江分水嶺）
  { spine: [[112.04, 22.32], [112.26, 22.46], [112.44, 22.58]], w: 0.13, h: 0.21, peaks: 3, ink: 0.74 },

  // ==== 四、粵北與粵東北名山（丹霞山 · 連山 · 九連山 · 青雲山 · 羅浮山） ====
  // 連山—陽山喀斯特峰叢（賀江／綏江與連江分水嶺）
  { spine: [[111.95, 24.30], [112.14, 24.52], [112.28, 24.68]], w: 0.15, h: 0.26, peaks: 3, ink: 0.76 },
  { spine: [[112.36, 23.95], [112.58, 24.10], [112.78, 23.98]], w: 0.15, h: 0.24, peaks: 3, ink: 0.72 },
  // 丹霞山（韶關仁化，619m 赤壁丹崖，武江與湞江北側）
  { spine: [[113.64, 24.98], [113.74, 25.03], [113.86, 25.06]], w: 0.11, h: 0.24, peaks: 3, ink: 0.84 },
  // 九連山（連平／和平，1430m，北江與東江分水嶺）
  { spine: [[114.22, 24.36], [114.48, 24.53], [114.76, 24.66]], w: 0.18, h: 0.27, peaks: 3, ink: 0.78 },
  // 青雲山—滑石山（翁源／新豐／佛岡，1246m）
  { spine: [[113.78, 24.08], [114.04, 24.16], [114.26, 24.12]], w: 0.15, h: 0.22, peaks: 3, ink: 0.72 },
  // 羅浮山（博羅／增城，飛雲頂 1296m「嶺南第一山」，增江與東江北岸）及粵東蓮花山脈餘脈
  { spine: [[113.97, 23.27], [114.08, 23.31], [114.24, 23.34]], w: 0.14, h: 0.25, peaks: 3, ink: 0.82 },
  { spine: [[114.78, 22.94], [115.04, 23.12], [115.26, 23.28]], w: 0.15, h: 0.21, peaks: 3, ink: 0.54 }, // 粵東蓮花山脈（自然收束東緣留白）

  // ==== 五、西江羚羊峽與珠江三角洲名山（鼎湖山 · 爛柯山 · 西樵山 · 白雲山 · 圭峰山 · 五桂山 · 梧桐山 · 大帽山 · 太平山 · 鳳凰山） ====
  { spine: [[112.48, 23.17], [112.55, 23.21], [112.66, 23.19]], w: 0.10, h: 0.24, peaks: 3, ink: 0.88 }, // 鼎湖山—羚羊峽北岸
  { spine: [[112.51, 22.99], [112.60, 22.96], [112.70, 22.99]], w: 0.10, h: 0.22, peaks: 3, ink: 0.86 }, // 爛柯山—羚羊峽南岸
  { spine: [[112.68, 22.66], [112.77, 22.70], [112.85, 22.73]], w: 0.08, h: 0.16, peaks: 2, ink: 0.72 }, // 高明皂幕山（805m）
  { spine: [[112.93, 22.92], [112.97, 22.94], [113.01, 22.92]], w: 0.055, h: 0.14, peaks: 2, ink: 0.78 }, // 南海西樵山（344m）
  { spine: [[113.24, 23.25], [113.28, 23.28], [113.34, 23.26]], w: 0.07, h: 0.13, peaks: 2, ink: 0.74 }, // 廣州白雲山（382m）
  { spine: [[112.96, 22.54], [113.01, 22.57], [113.05, 22.54]], w: 0.068, h: 0.14, peaks: 2, ink: 0.72 }, // 新會圭峰山（545m）
  { spine: [[113.37, 22.36], [113.45, 22.40], [113.53, 22.37]], w: 0.08, h: 0.15, peaks: 2, ink: 0.74 }, // 中山五桂山（531m）
  { spine: [[114.18, 22.61], [114.24, 22.60], [114.31, 22.59]], w: 0.075, h: 0.18, peaks: 2, ink: 0.78 }, // 深圳梧桐山（944m）
  { spine: [[113.88, 22.23], [113.93, 22.26], [113.99, 22.28]], w: 0.068, h: 0.18, peaks: 2, ink: 0.82 }, // 大嶼山鳳凰山（934m）
  { spine: [[114.07, 22.49], [114.14, 22.50], [114.21, 22.48]], w: 0.054, h: 0.16, peaks: 3, ink: 0.80 }, // 新界北大帽山—八仙嶺（退於九龍黃大仙祠北後平川之外）
  { spine: [[114.125, 22.268], [114.165, 22.262]], w: 0.034, h: 0.11, peaks: 2, ink: 0.50 }, // 港島西太平山（避開東側中銀大廈）
  // 海南島中部名山（五指山 1867m—黎母山，襯托海南儋州南側山勢）
  { spine: [[109.38, 18.84], [109.70, 18.92], [110.02, 19.12]], w: 0.20, h: 0.27, peaks: 4, ink: 0.80 },

  // ==== 地勢：名山之間嘅矮山 (the lie of the land between the named ranges) ====
  // A few low ranges, so that the ground between the painted ones is not all bare paper. They are not
  // named and carry no label. Where they stand is measured, not chosen by eye: NOAA's ETOPO1 relief
  // model (1 arc-minute; Amante and Eakins 2009), searched for the uplands that stand highest above
  // their own valleys, have no painted range on them, and are clear of every river, city and sight.
  // The spine follows the highest ground of each. Low and pale beside the named ranges (h about a
  // third, ink 0.50, which also means no flanking crags, trees or cloud). Keep them few.
  { spine: [[113.41, 24.48], [113.27, 24.48], [113.10, 24.57], [112.83, 24.59]], w: 0.095, h: 0.155, peaks: 3, ink: 0.50 }, // stands 480 m above its valleys, top about 915 m
  { spine: [[112.46, 24.45], [112.37, 24.33], [112.26, 24.23]], w: 0.09, h: 0.165, peaks: 3, ink: 0.50 }, // 550 m, top about 985 m
  { spine: [[107.54, 24.57], [107.76, 24.32], [107.74, 24.20], [107.76, 24.04]], w: 0.12, h: 0.15, peaks: 3, ink: 0.50 }, // 410 m, top about 885 m
  { spine: [[113.93, 23.74], [113.84, 23.67], [113.84, 23.60]], w: 0.09, h: 0.12, peaks: 2, ink: 0.50 }, // 385 m, top about 705 m
  { spine: [[111.94, 23.55], [111.93, 23.42], [111.80, 23.38]], w: 0.085, h: 0.105, peaks: 2, ink: 0.50 }, // 320 m, top about 605 m
  { spine: [[111.52, 21.88], [111.42, 21.86], [111.32, 21.83]], w: 0.08, h: 0.12, peaks: 2, ink: 0.50 }, // 345 m, top about 715 m (the upland is 17 km across: the spine is drawn a little longer)
  { spine: [[109.25, 19.11], [109.17, 19.08], [108.97, 18.80], [108.88, 18.74]], w: 0.105, h: 0.16, peaks: 3, ink: 0.50 }, // 495 m, top about 950 m
];

const sight = (id: string) => {
  const c = CULTURE.find((x) => x.id === id)!;
  return W(c.lon, c.lat);
};

// 龍舟航道：由德慶悅城・肇慶順西江幹流經羚羊峽、三水、佛山（西樵・九江・龍江）至江門及磨刀門水道，唔經廣州城區水道
const DRAGON_BOAT_LL: LL[] = STEM_LL.slice(
  STEM_LL.findIndex(([lon]) => lon >= 112.00),
  STEM_LL.findIndex(([lon, lat]) => lon >= 113.34 && lat <= 22.26) + 1,
);

// 紅頭船主航道：由西江至三水思賢滘轉入珠江水道，直經廣州、黃埔、虎門出伶仃洋，再經澳門與香港外海出南海（唔由江門出海）
const ZYUGONG_LL = BRANCHES_LL.find((b) => b.name === '珠江')!.pts;
const JUNK_ROUTE_LL: LL[] = [
  ...STEM_LL.slice(0, STEM_LL.findIndex(([lon]) => lon > 112.80)),
  ...ZYUGONG_LL,
  [113.755, 22.44],
  [113.742, 22.34],
  [113.722, 22.25],
  [113.732, 22.14],
  [113.920, 22.12],
  [114.120, 22.13],
  [114.300, 22.11],
  [114.440, 22.06],
  // 出南海：過咗香港之後繼續向東南開出外海，隻船喺呢段慢慢淡出（scene/vessels.ts），唔會喺香港對開突然冇咗
  [114.610, 21.97],
  [114.790, 21.86],
];

export const DATA = {
  bounds: {
    x0: W(105.95, 22.9)[0],
    x1: W(115.35, 22.9)[0],
    z0: W(111.2, 24.9)[1],
    z1: W(111.2, 18.05)[1],
  },
  pinchAt: PINCH_AT,
  landPolys: LAND_POLYS.map((poly) => poly.map((p) => W(...p))),
  coast: COAST_STROKES.map((c) => c.map((p) => W(...p))),
  stem: STEM.map((p) => W(...p)),
  branches: BRANCHES_LL.map((b) => ({
    name: b.name,
    tier: b.tier,
    estuary: b.estuary,
    pts: b.pts.map((p) => W(...p)),
  })),
  ridges: RIDGES_LL.map((r) => ({
    pts: r.spine.map((p) => W(...p)),
    w: r.w,
    h: r.h,
    peaks: r.peaks,
    ink: r.ink,
  })),
  cities: CITY.map((c) => ({ n: c.n, x: W(c.lon, c.lat)[0], z: W(c.lon, c.lat)[1], m: c.member, r: c.rank })),
  rivers: RIVER.map((r) => ({ n: r.n, x: W(r.lon, r.lat)[0], z: W(r.lon, r.lat)[1] })),
  peaks: PEAKS.map((r) => ({
    n: r.n,
    x: W(r.lon, r.lat)[0],
    z: W(r.lon, r.lat)[1],
    y: r.y,
    ngling: Boolean(r.ngling),
    major: Boolean(r.major),
  })),
  nglingBoundary: NGLING_BOUNDARY.map((p) => W(...p)),
  keys: KEYS,
  chapters: CHAPTERS,
  scenery: {
    birds: [W(109.85, 23.22), W(112.10, 23.12), W(113.62, 22.42)],
    faasaan: sight('faasaan'),
    lungzoeng: sight('lungzoeng'),
    bakhoiConsulate: sight('bakhoiConsulate'),
    zanmou: sight('zanmou'),
    lungmouStatue: sight('lungmouStatue'),
    wongjiuStage: sight('wongjiuStage'),
    lungmou: sight('lungmou'),
    lychee: sight('lychee'),
    legation: sight('legation'),
    singsi: sight('singsi'),
    kiteField: sight('lingzhiKite'),
    muigwaan: sight('muigwaan'),
    dungbo: sight('dungbo'),
    lingziu: sight('lingziu'),
    peiwan: sight('peiwan'),
    cingfai: sight('cingfai'),
    cangaaci: sight('cangaaci'),
    zijiguk: sight('zijiguk'),
    tower: sight('tower'),
    diulau: sight('diulau'),
    ruins: sight('ruins'),
    naamtau: sight('naamtau'),
    wongtaisin: sight('wongtaisin'),
    boctower: sight('boctower'),
    // 天星小輪：`ferry` 係佢條航線嘅中點，`ferryRun` 係由中點去東北面（尖沙咀）嗰頭嘅半程，另一頭（中環）就係相反方向。
    // 真嘅航線係尖沙咀去中環，東北—西南向，得一公里幾；幅圖上面維港得一格闊，隻船又同其他景物一樣畫到大過真實好多，
    // 所以條航線擺咗喺維港西口對出嗰片水（西九龍同港島西之間），方向照真嘅。以前中點喺 114.16°E 22.29°N，
    // 即係維港本身：隻船坐正喺「香港」個紅點同陸地上面，東邊一半行入九龍。
    ferry: W(114.056, 22.238),
    ferryRun: [0.020, -0.020] as [number, number],
    junkRoute: JUNK_ROUTE_LL.map((p) => W(...p)),
    // 喺主航道上面行嘅紅頭船：每隻一個數，係佢開波嗰陣喺航道上面嘅位置（0 = 南寧，0.95 = 香港外海淡出嘅盡頭）。
    // 三隻：貴港—桂平、鬱南—德慶、廣州—伶仃洋，每個章節嘅鏡頭大約見到一隻；連埋外海嗰隻（seaJunks）一共四隻。
    // 以前係六隻，用戶話太多，三四隻就夠：唔好加返。
    riverJunks: [0.285, 0.55, 0.78],
    dragonBoatRoute: DRAGON_BOAT_LL.map((p) => W(...p)),
    seaJunks: [
      [W(113.62, 22.14), W(113.90, 22.11), W(114.18, 22.13), W(114.40, 22.08)],
    ],
    kapok: [
      W(113.66, 23.23), // 廣州越秀／東山紅棉（英雄樹）
      W(111.24, 23.54), // 梧州鴛鴦江紅棉
      W(108.36, 22.85), // 南寧邕江紅棉
    ],
    waterPines: [
      W(113.10, 22.80), // 順德／南海九江桑基魚塘水松林
      W(113.34, 22.72), // 番禺萬頃沙／中山民眾基圍水松林
      W(113.02, 22.58), // 江門蓬江／新會水網水松林
      W(112.78, 22.24), // 台山潭江濕地水松林
      W(112.64, 23.06), // 肇慶高要／鼎湖西江水松林
      W(113.22, 23.01), // 廣州花地／海珠濕地水松
      W(113.08, 23.62), // 清遠北江洲渚水松
      W(113.31, 22.37), // 珠海斗門六鄉竹洲：磨刀門水道江心島嘅連片水松林
    ],
    // Lychee country, the first being the orchard the 荔枝 label was made for. Each is a district known for
    // the fruit; the trees stand a little way off the town's own mark.
    lychees: [
      W(111.05, 21.86), // 茂名高州根子（貢園）
      W(113.90, 23.34), // 廣州增城（掛綠）
      W(113.59, 23.55), // 廣州從化
      W(113.88, 22.92), // 東莞（莞荔：大嶺山、大朗一帶）
      W(109.29, 22.42), // 欽州靈山（靈山香荔）
      W(110.42, 22.63), // 玉林北流
      W(110.21, 23.22), // 貴港桂平麻垌
    ],
    banyans: [
      W(113.06, 22.46), // 江門新會天馬河「小鳥天堂」獨木成林古榕
      W(112.97, 23.02), // 佛山東平河古榕埠頭
      W(113.38, 22.52), // 中山岐江古榕
      W(112.39, 23.02), // 肇慶高要西江古榕埠頭
      W(111.62, 22.82), // 羅定瀧江古榕
      W(110.15, 22.66), // 鬱林南流江古榕
      W(109.64, 23.12), // 貴港鬱江古榕埠頭
      W(109.98, 23.42), // 桂平潯江古榕
      W(108.66, 21.95), // 欽州欽江古榕
      W(107.42, 22.42), // 崇左左江古榕
      // 以下係村頭、埠頭常見嘅細葉榕，示意用，唔係指某一棵名木
      W(112.03, 21.90), // 陽江
      W(114.36, 23.05), // 惠州
      W(110.96, 23.33), // 藤縣
      W(109.31, 22.66), // 橫州
      W(112.65, 23.38), // 四會
      W(110.90, 22.39), // 信宜
    ],
    tropicalGroves: [
      // 椰樹同村口榕樹一樣，代表雷州半島、北部灣同瓊北海邊到處都有嘅椰林，唔係指某一個名勝。
      // 一個位可以帶多兩個數：成叢樹轉幾多（弧度），同埋種幾多棵（唔寫就四棵）。陸地窄嘅地方要用。
      //
      // 湛江兩叢係圍住法國公使署嘅。座樓畫得比實際大好多，成座冚住咗霞山海濱同埋個海灣，所以椰樹企唔到喺真實嘅
      // 霞山海濱（110.41°E）：以前喺 110.39°E 21.24°N 嗰叢生咗入座樓度，喺 110.56°E 21.04°N 嗰叢四棵有三棵喺海度。
      // 而家兩叢嘅位置係用地圖嘅陸地（landPolys）逐棵驗過，兩個比例（電腦、手機）都係：喺陸地、離水邊同座樓嘅牆
      // 都有距離。座樓西面嘅陸地放唔到高樹：「粵拼」第二個鏡頭由西南偏西望過嚟，嗰度嘅樹會擋住座樓；「輸入法」開頭嗰個鏡頭
      // 由東南望過嚟，嗰度嘅樹冠就會遮住遂溪隊醒獅。改位之前，兩個鏡頭都要再睇過。
      [...W(110.56, 21.31), -1.2], // 湛江灣東岸（坡頭一帶），喺座樓右邊
      [...W(110.35, 21.02), -0.3, 3], // 東海島。個島喺圖上面好細，放唔落四棵
      W(110.16, 20.78), // 雷州半島熱帶椰葵林
      W(110.18, 20.36), // 徐聞海安天南椰林
      W(109.88, 20.92), // 雷州西岸流沙灣椰林
      W(109.15, 21.45), // 北海銀灘熱帶椰林
      // 儋州洋浦／新英灣嗰叢（109.45°E 19.68°N）冇咗：嗰度而家企咗東坡書院，書院自己有大王椰同椰樹（landmarks/dungbo.ts）。
      [...W(110.28, 19.96), 3.5], // 海南瓊北熱帶椰林。轉向寫明，等前面加減一叢都唔會令佢郁
    ],
    bridge: [W(113.868, 22.264), W(113.795, 22.255), W(113.722, 22.252), W(113.648, 22.230), W(113.575, 22.206)],
    boats: BRANCHES_LL.findIndex((b) => b.name === '珠江'),
    labels: CULTURE.map((c) => ({ id: c.id, n: c.n, x: W(c.lon, c.lat)[0], z: W(c.lon, c.lat)[1], y: c.y })),
  },
};
