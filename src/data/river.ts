// Geography of the 西江 scene, as longitude and latitude. `W` turns a position into scene units.
// The river courses and the coast are hand-smoothed and schematic: cities sit at their real
// coordinates, everything else is drawn to read well, not to scale. Edit the numbers here;
// the three.js scene (src/scripts/scene.ts) reads only `DATA` at the bottom of this file.

const COS = 0.9205; // cos(23°): keeps east-west distances true at this latitude
export const W = (lon: number, lat: number): [number, number] => [+((lon - 111.2) * COS).toFixed(4), +(-(lat - 22.9)).toFixed(4)];
type LL = [number, number];

/** 西江 main stem, 南寧 to the mouth and out to sea. */
export const STEM: LL[] = [[108.33, 22.81], [108.78, 22.7], [109.26, 22.69], [109.47, 22.95], [109.6, 23.1], [109.86, 23.27], [110.08, 23.4], [110.39, 23.54], [110.92, 23.38], [111.3, 23.47], [111.5, 23.43], [111.78, 23.15], [112.1, 23.08], [112.46, 23.05], [112.72, 23.06], [112.88, 22.88], [113.08, 22.6], [113.3, 22.36], [113.42, 22.12], [113.5, 21.92], [113.62, 21.6], [113.78, 21.2]];

/** Tributaries and other rivers, each from upstream to downstream. */
export const BRANCH: Record<string, LL[]> = {
  右江: [[107.6, 23.36], [107.75, 23.25], [108.0, 23.02], [108.33, 22.81]],
  左江: [[107.6, 22.3], [107.75, 22.42], [107.92, 22.63], [108.14, 22.8], [108.33, 22.81]],
  黔江: [[109.45, 24.6], [109.52, 24.05], [109.66, 23.62], [110.08, 23.4]],
  桂江: [[110.5, 24.6], [110.72, 24.05], [110.95, 23.8], [111.3, 23.47]],
  賀江: [[111.48, 24.66], [111.55, 24.41], [111.62, 24.05], [111.55, 23.7], [111.5, 23.43]],
  北江: [[113.55, 24.6], [113.42, 24.05], [113.05, 23.7], [112.9, 23.38], [112.74, 23.07]],
  珠江: [[112.74, 23.07], [112.95, 23.12], [113.12, 23.03], [113.27, 23.11], [113.47, 23.09], [113.63, 22.8]],
  東江: [[114.6, 23.7], [114.42, 23.1], [113.75, 23.04], [113.5, 23.06]],
  欽江: [[109.0, 22.45], [108.8, 22.2], [108.62, 21.98], [108.6, 21.78]],
  鑒江: [[111.05, 22.25], [110.95, 21.95], [110.92, 21.66], [110.8, 21.44]],
};

export const COAST: LL[][] = [
  [[107.6, 21.52], [108.2, 21.6], [108.45, 21.72], [108.6, 21.78], [108.85, 21.62], [109.12, 21.48], [109.4, 21.52], [109.6, 21.62], [109.78, 21.42], [109.72, 20.95]],
  [[110.28, 20.95], [110.42, 21.2], [110.55, 21.22], [110.8, 21.44], [111.1, 21.5], [111.55, 21.55], [111.98, 21.72], [112.45, 21.8], [112.95, 21.88], [113.25, 22.02], [113.42, 22.12]],
  [[113.42, 22.12], [113.52, 22.08], [113.55, 22.2], [113.6, 22.52], [113.63, 22.8]],
  [[113.63, 22.8], [113.86, 22.56], [114.08, 22.34], [114.14, 22.3], [114.3, 22.22], [114.45, 22.48], [114.62, 22.6]],
];

/** rank 2 cities are labelled only when the camera is close. */
export const CITY = [
  { n: "南寧", lon: 108.33, lat: 22.81, member: true, rank: 1 },
  { n: "欽州", lon: 108.62, lat: 21.98, member: false, rank: 1 },
  { n: "貴港", lon: 109.6, lat: 23.1, member: false, rank: 1 },
  { n: "桂平", lon: 110.08, lat: 23.4, member: false, rank: 1 },
  { n: "梧州", lon: 111.3, lat: 23.47, member: false, rank: 1 },
  { n: "賀州", lon: 111.55, lat: 24.41, member: false, rank: 1 },
  { n: "湛江", lon: 110.36, lat: 21.27, member: false, rank: 1 },
  { n: "茂名", lon: 110.92, lat: 21.66, member: false, rank: 1 },
  { n: "肇慶", lon: 112.46, lat: 23.05, member: false, rank: 1 },
  { n: "佛山", lon: 113.12, lat: 23.03, member: false, rank: 2 },
  { n: "廣州", lon: 113.27, lat: 23.11, member: true, rank: 1 },
  { n: "東莞", lon: 113.75, lat: 23.04, member: false, rank: 2 },
  { n: "江門", lon: 113.08, lat: 22.6, member: false, rank: 2 },
  { n: "澳門", lon: 113.55, lat: 22.2, member: false, rank: 1 },
  { n: "香港", lon: 114.14, lat: 22.3, member: true, rank: 1 },
];
export const RIVER = [{ n: "邕江", lon: 108.8, lat: 22.7 }, { n: "郁江", lon: 109.35, lat: 22.82 }, { n: "潯江", lon: 110.64, lat: 23.47 }, { n: "西江", lon: 111.95, lat: 23.11 }, { n: "桂江", lon: 110.88, lat: 23.86 }, { n: "賀江", lon: 111.6, lat: 23.92 }, { n: "北江", lon: 113.02, lat: 23.7 }, { n: "東江", lon: 114.4, lat: 23.28 }, { n: "珠江", lon: 113.52, lat: 22.95 }];
export const PEAKS = [{ n: "十萬大山", lon: 108.12, lat: 21.9 }, { n: "大瑤山", lon: 110.08, lat: 24.08 }, { n: "雲開大山", lon: 111.2, lat: 22.6 }];

/** Sights drawn in the scene. `y` is the height of the label above the ground, in scene units. */
export const CULTURE = [
  { n: "騎樓", lon: 111.37, lat: 23.57, y: 0.27 },
  { n: "七星巖", lon: 112.52, lat: 23.155, y: 0.12 },
  { n: "龍舟", lon: 113.2, lat: 23.075, y: 0.05 },
  { n: "廣州塔", lon: 113.37, lat: 23.05, y: 0.66 },
  { n: "木棉", lon: 113.22, lat: 23.21, y: 0.2 },
  { n: "開平碉樓", lon: 112.8, lat: 22.45, y: 0.3 },
  { n: "港珠澳大橋", lon: 113.76, lat: 22.21, y: 0.09 },
  { n: "大三巴", lon: 113.49, lat: 22.27, y: 0.31 },
  { n: "荔枝", lon: 110.99, lat: 21.79, y: 0.1 },
];

/** Scroll ranges (0 to 1 of the pinned stage) for the five chapters. */
export const CHAPTERS = [{"from": 0.14, "to": 0.32}, {"from": 0.32, "to": 0.5}, {"from": 0.5, "to": 0.64}, {"from": 0.64, "to": 0.8}, {"from": 0.8, "to": 1.0}];

const at = (name: string): LL => { const c = CITY.find((x) => x.n === name)!; return [c.lon, c.lat]; };
const FOLLOW = [-1.15, 1.15, 1.25];
/** Camera keyframes: scroll position, the point looked at, and the camera's offset from it. */
const KEYS = [
  { p: 0.0, look: W(111.15, 22.62), off: [0, 10.6, 6.6] },
  { p: 0.1, look: W(111.15, 22.62), off: [0, 10.6, 6.6] },
  { p: 0.17, look: W(...at('南寧')), off: FOLLOW },
  { p: 0.3, look: W(...at('貴港')), off: FOLLOW },
  { p: 0.4, look: W(...at('桂平')), off: FOLLOW },
  { p: 0.5, look: W(...at('梧州')), off: FOLLOW },
  { p: 0.64, look: W(...at('肇慶')), off: FOLLOW },
  { p: 0.78, look: W(113.22, 23.02), off: FOLLOW },
  { p: 0.9, look: W(113.62, 22.38), off: [-0.95, 2.0, 1.9] },
  { p: 1.0, look: W(113.75, 22.15), off: [-1.0, 3.2, 2.9] },
];

// a seeded generator, so hills and waves stay where they are from one build to the next
function seeded(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rnd = seeded(11);
const between = (a: number, b: number) => a + (b - a) * rnd();
/** A cluster of hills inside a longitude/latitude box: [x, z, height, radius, tint]. */
function blob(lon0: number, lon1: number, lat0: number, lat1: number, n: number, h: LL = [0.05, 0.12], r: LL = [0.035, 0.07]) {
  return Array.from({ length: n }, () => [...W(between(lon0, lon1), between(lat0, lat1)), +between(...h).toFixed(3), +between(...r).toFixed(3), +rnd().toFixed(2)]);
}
const HILLS = [
  ...blob(107.85, 108.4, 21.72, 22.05, 9), // 十萬大山
  ...blob(109.85, 110.3, 23.85, 24.3, 12), // 大瑤山
  ...blob(110.9, 111.5, 22.3, 22.9, 15), // 雲開大山
  ...blob(110.4, 113.7, 24.45, 24.78, 28, [0.07, 0.16]), // the ranges to the north
  ...blob(110.55, 110.95, 24.05, 24.42, 11, [0.12, 0.22], [0.02, 0.034]), // karst peaks along 桂江
  ...blob(113.9, 114.2, 23.25, 23.45, 5),
  ...blob(113.29, 113.37, 23.22, 23.3, 2), // 白雲山
  ...blob(112.47, 112.57, 23.12, 23.19, 7, [0.05, 0.09], [0.014, 0.022]), // 七星巖
  ...blob(113.88, 113.98, 22.22, 22.27, 2, [0.04, 0.07], [0.02, 0.03]),
  ...blob(114.12, 114.26, 22.38, 22.45, 3, [0.04, 0.08], [0.02, 0.035]),
];
/** The sea, as two polygons south of the coast. */
const SEA: LL[][] = [
  [...COAST[0], [109.72, 20.6], [107.3, 20.6], [107.3, 21.52]],
  [[110.28, 20.6], ...COAST[1], ...COAST[2].slice(1), ...COAST[3].slice(1), [115.3, 22.6], [115.3, 20.6]],
];
const inside = ([x, y]: LL, poly: LL[]) => {
  let hit = false;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % poly.length];
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) hit = !hit;
  }
  return hit;
};
const WAVES: number[][] = [];
while (WAVES.length < 280) {
  const q: LL = [between(107.4, 115.2), between(20.7, 22.75)];
  if (SEA.some((s) => inside(q, s))) WAVES.push([...W(...q), +rnd().toFixed(2)]);
}
const sight = (name: string) => { const c = CULTURE.find((x) => x.n === name)!; return W(c.lon, c.lat); };
const grid: [number, number][][] = [];
for (let lon = 107.5; lon <= 115.01; lon += 0.5) grid.push([W(lon, 20.9), W(lon, 24.8)]);
for (let lat = 21.0; lat <= 24.51; lat += 0.5) grid.push([W(107.4, lat), W(115.0, lat)]);

export const DATA = {
  stem: STEM.map((p) => W(...p)),
  branches: Object.values(BRANCH).map((b) => b.map((p) => W(...p))),
  coast: COAST.map((c) => c.map((p) => W(...p))),
  cities: CITY.map((c) => ({ n: c.n, x: W(c.lon, c.lat)[0], z: W(c.lon, c.lat)[1], m: c.member, r: c.rank })),
  rivers: RIVER.map((r) => ({ n: r.n, x: W(r.lon, r.lat)[0], z: W(r.lon, r.lat)[1] })),
  peaks: PEAKS.map((r) => ({ n: r.n, x: W(r.lon, r.lat)[0], z: W(r.lon, r.lat)[1] })),
  grid,
  keys: KEYS,
  chapters: CHAPTERS,
  scenery: {
    hills: HILLS,
    sea: SEA.map((s) => s.map((p) => W(...p))),
    waves: WAVES,
    qilou: sight('騎樓'),
    tower: sight('廣州塔'),
    diaolou: sight('開平碉樓'),
    ruins: sight('大三巴'),
    lychee: sight('荔枝'),
    skyline: W(114.21, 22.37),
    kapok: [W(113.22, 23.21), W(113.31, 23.235), W(113.04, 23.13), W(112.3, 23.12), W(111.18, 23.56)],
    bridge: [W(113.94, 22.29), W(113.86, 22.24), W(113.76, 22.21), W(113.66, 22.21), W(113.585, 22.215)],
    boats: Object.keys(BRANCH).indexOf('珠江'),
    labels: CULTURE.map((c) => ({ n: c.n, x: W(c.lon, c.lat)[0], z: W(c.lon, c.lat)[1], y: c.y })),
  },
};
