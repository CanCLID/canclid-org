// 陽江靈芝風箏. The sounding bow stands proud of the spar. Below it the silk leaves
// a crescent of open sky between the two cheeks of the sail and the lingzhi.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { seeded } from '../constants';

const HEIGHT = 480;
const CENTRE = 192;
const PAPER = { left: 48, right: 336, top: 27, bottom: 469 };
export const KITE_TOW = new THREE.Vector3(0, 0.08, 0.15);

// The little rods and the painting share the same bent surface. The spine bows
// towards the viewer; both wings and the foot fall back from it.
function surfaceZ(x: number, y: number) {
  const fromSpine = Math.min(1, Math.abs(x - CENTRE) / 140);
  const billow = Math.sin(Math.PI * y / HEIGHT);
  return billow * (0.055 - 0.078 * fromSpine * fromSpine);
}

function point(x: number, y: number, lift = 0) {
  return new THREE.Vector3((x - CENTRE) / HEIGHT, 0.5 - y / HEIGHT, surfaceZ(x, y) + lift);
}

function paintSilk() {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(canvas.width / (PAPER.right - PAPER.left), canvas.height / (PAPER.bottom - PAPER.top));
  ctx.translate(-PAPER.left, -PAPER.top);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const ink = '#493f34';
  const vermilion = '#b94230';
  function paint(d: string, colour: string | CanvasGradient, outline?: string, weight = 1) {
    const path = new Path2D(d);
    ctx.fillStyle = colour;
    ctx.fill(path, 'evenodd');
    if (outline) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = weight;
      ctx.stroke(path);
    }
    return path;
  }
  function line(d: string, colour: string, weight: number) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = weight;
    ctx.stroke(new Path2D(d));
  }

  const paper = ctx.createRadialGradient(194, 88, 7, 187, 167, 157);
  paper.addColorStop(0, '#fffae9');
  paper.addColorStop(0.58, '#f5ecd1');
  paper.addColorStop(1, '#dbcea8');
  const canopy = paint(
    'M192 36 C126 34 65 84 60 143 C56 175 70 199 94 201 C119 204 135 185 147 164 ' +
    'C161 140 172 136 192 136 C212 136 227 144 238 165 C249 186 266 204 290 201 ' +
    'C314 199 328 175 324 145 C319 86 261 37 192 36 Z',
    paper, '#796b50', 3.5,
  );
  ctx.save();
  ctx.clip(canopy);
  // Pigment dries unevenly on the silk. Paint the variation once into the map
  // so the mip chain resolves it to a quiet ivory when the kite flies far off.
  const rnd = seeded(31461);
  for (let i = 0; i < 36; i++) {
    const x = 55 + rnd() * 275, y = 35 + rnd() * 165, r = 5 + rnd() * 22;
    const water = ctx.createRadialGradient(x, y, 0, x, y, r);
    water.addColorStop(0, 'rgba(169,144,96,.10)');
    water.addColorStop(1, 'rgba(169,144,96,0)');
    ctx.fillStyle = water;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  // The White Lady's sleeves and scarf stream behind her as she reaches for the herb.
  line('M112 145 C98 145 92 133 100 130 C111 126 119 137 124 130 C133 118 123 107 132 98 ' +
    'C146 85 141 79 139 76 M142 123 C161 116 148 102 157 94 C168 84 177 91 178 77',
    '#b5594d', 3);
  line('M136 125 C150 121 144 108 153 103 C163 96 170 98 172 90', '#418578', 2.2);
  paint('M114 138 C123 136 126 128 127 121 Q130 116 135 119 L139 117 Q147 100 159 96 ' +
    'Q160 101 157 106 Q165 106 166 102 Q169 114 157 125 Q168 124 166 120 ' +
    'Q172 133 152 135 Q143 137 136 146 Q128 147 122 144 L114 146 Z', '#d8a245', ink, 1.7);
  paint('M125 137 Q132 132 132 122 L136 124 Q134 139 128 143 L126 150 Q119 155 112 151 ' +
    'Q121 149 123 143 Z', '#c65136', ink, 1.2);
  line('M138 133 Q146 123 153 121 M142 130 Q147 116 155 109 M122 147 Q128 146 132 139', '#8a5831', 1);
  paint('M135 121 Q141 116 143 109 L150 105 Q146 115 137 125Z', '#fff0af');
  line('M138 139 Q146 142 153 134 Q158 130 163 132 M151 136 Q158 138 161 135', '#4d867a', 1.5);
  paint('M104 139 Q100 134 106 130 Q110 126 116 130 Q121 135 115 142 L110 145 L106 144 Z',
    '#f3cc96', ink, 1.2);
  paint('M102 136 Q96 134 101 129 Q104 127 105 129 Q101 123 107 121 Q114 121 112 127 ' +
    'Q122 126 121 135 L118 140 L116 135 Q112 130 107 131 Z', '#343b37');
  line('M108 128 Q113 128 117 132', '#b54031', 2.2);
  line('M105 126 Q100 121 103 118 M103 124 Q97 123 99 119', '#c99b4e', 1.5);
  line('M105 136 q2 -1 4 0 m-5 3 2 1 m1 2 2 0', ink, .9);
  paint('M119 140 Q124 140 126 146 Q122 155 110 157 Q112 152 110 150 Q114 149 119 140 Z',
    '#ece9d2', '#4a6f66', 1.3);
  line('M112 155 Q106 158 101 161 M98 166 Q102 160 104 158', '#a47b4d', 1.8);
  paint('M94 163 Q91 157 96 158 Q98 151 102 154 Q107 153 107 158 Q107 161 102 161 Q98 165 94 163Z',
    vermilion, '#784439');
  line('M105 139 l2 0', ink, 1.2);

  // Small mountain, pine and pavilion vignettes fill the opposite lobe of the silk.
  paint('M215 99 Q228 89 234 77 L240 84 L247 68 Q255 65 258 82 L266 78 Q275 87 282 91 ' +
    'Q260 86 252 96 Q232 90 215 99Z', '#a1b0a2');
  paint('M233 99 L249 76 L246 91 L255 85 L253 93 Q264 86 269 87 L258 98Z', '#718b78');
  line('M217 104 Q234 96 244 100 M246 104 Q258 99 269 101', '#9d9f89', 1.2);
  paint('M247 163 Q255 152 264 152 Q278 149 283 137 L289 144 L297 139 L304 146 L311 150 ' +
    'Q295 153 290 158 Q275 161 267 159 Z', '#83a08a');
  line('M264 152 Q276 145 276 129 Q272 123 273 111 M275 135 Q282 128 284 121 ' +
    'M275 129 Q270 123 264 123', '#514d3e', 2.6);
  for (const [x, y, w] of [[273, 112, 12], [269, 118, 16], [279, 120, 12], [262, 124, 13], [285, 122, 15]]) {
    paint(`M${x-w} ${y+2} q${w*0.5} -3 ${w*0.72} -6 l3 1 4 -3 4 4 4 1 ` +
      `q${w*0.6} 5 ${w*0.2} 3 q-6 -1 -10 1Z`, '#426b58');
  }
  paint('M258 150 L268 145 L278 148 L269 151 Z', '#924831', ink);
  line('M262 151 l0 5 m7 -7 -1 6 m6 -7 0 5 M254 159 Q266 155 275 156 M274 161 L289 158', '#64523c', 1.5);
  line('M252 167 Q268 163 278 165 M284 161 Q294 157 299 159', '#92a092', 1.1);
  line('M239 91 l4 -8 m-3 14 6 -8 m17 5 5 -3 M287 149 q2 -5 5 -7 m-4 9 8 -4', '#597767', .9);

  // The long fold along the spine shows through the silk.
  line('M192 37 Q195 92 192 135', 'rgba(132,99,59,.55)', 2.3);
  ctx.restore();

  const shoots = ctx.createLinearGradient(108, 253, 277, 268);
  shoots.addColorStop(0, '#2e6858');
  shoots.addColorStop(0.45, '#72864a');
  shoots.addColorStop(1, '#338169');
  for (const sign of [1, -1]) {
    ctx.save();
    ctx.translate(CENTRE, 0);
    ctx.scale(sign, 1);
    paint('M0 429 C23 394 46 317 55 278 C61 254 79 267 87 250 Q91 243 86 240 ' +
      'Q82 246 73 244 Q54 241 49 251 C38 288 36 317 24 355 Q14 393 0 421Z',
      shoots, '#315948', 2);
    line('M48 272 Q54 245 70 249 Q80 251 86 244', '#b5bd73', 2.1);
    paint('M8 397 Q19 338 43 343 Q49 345 51 336 Q49 331 46 335 Q41 338 37 336 ' +
      'Q21 332 16 355Z', '#628750', '#345d49', 1.3);
    ctx.restore();
  }

  // The two round eyelets belong to the lingzhi cutout; sky is visible through them.
  const cinnabar = ctx.createLinearGradient(148, 211, 218, 292);
  cinnabar.addColorStop(0, '#cb5f4c');
  cinnabar.addColorStop(0.47, '#c7392d');
  cinnabar.addColorStop(1, '#a92f29');
  const fungus = 'M192 191 C203 191 210 205 205 214 C219 204 228 218 225 225 ' +
    'C246 232 243 261 221 265 C208 268 196 258 199 247 C189 259 174 269 177 286 ' +
    'C180 303 216 319 212 347 Q210 365 197 378 Q208 360 205 348 ' +
    'C206 328 166 308 162 290 Q157 271 171 258 C151 272 135 253 140 237 ' +
    'Q143 225 155 223 C154 210 165 205 178 214 Q173 200 183 193 Q187 190 192 191Z ' +
    'M157 240 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0Z M211 242 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0Z';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#e0c595';
  ctx.stroke(new Path2D(fungus));
  paint(fungus, cinnabar, '#8f4434', 1.4);
  line('M144 238 Q145 228 157 228 Q156 215 168 215 M181 203 Q186 191 197 197 ' +
    'M207 217 Q220 210 221 223 M181 266 Q167 282 174 295', '#e99567', 2.1);
  paint('M167 184 Q173 177 181 183 Q184 188 189 187 Q183 189 178 186 Q172 185 166 190Z ' +
    'M195 187 Q202 181 207 184 L218 190 Q219 183 211 181 Q204 177 195 183Z', '#4e7653');

  // A little running deer at the foot of the spine, as on the standing kite.
  paint('M188 434 Q193 427 202 428 L209 430 L215 427 Q215 432 209 434 L198 441 ' +
    'L193 449 L199 452 L198 454 L189 451 L191 443 Q183 445 178 441 L173 444 L171 454 ' +
    'L168 455 L169 442 L174 436 L170 427 L166 428 L164 426 L169 423 ' +
    'Q175 419 177 431 Q180 438 188 434Z', '#9c663d', '#664f36', 1);
  line('M171 424 Q169 419 165 417 l-2 -5 M169 421 l0 -6 M173 423 l-1 -8 3 -4', '#6b5940', 1.2);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export function makeLingzhiKite(): THREE.Group {
  const kite = new THREE.Group();
  const { left, right, top, bottom } = PAPER;
  const silk = new THREE.PlaneGeometry((right - left) / HEIGHT, (bottom - top) / HEIGHT, 12, 16);
  const uv = silk.getAttribute('uv');
  const pos = silk.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = left + (right - left) * uv.getX(i);
    const y = bottom - (bottom - top) * uv.getY(i);
    const p = point(x, y);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  silk.computeVertexNormals();
  const skin = new THREE.MeshLambertMaterial({
    map: paintSilk(), side: THREE.DoubleSide, alphaTest: 0.12, alphaToCoverage: true,
  });
  kite.add(new THREE.Mesh(silk, skin));

  // All the rattan, the rim, the reed and its taut bridle form a single draw.
  const parts: THREE.BufferGeometry[] = [];
  function rod(curve: THREE.Curve<THREE.Vector3>, radius: number, pigment: number, steps = 1) {
    const g = new THREE.TubeGeometry(curve, steps, radius, 5, false);
    const n = g.getAttribute('position').count;
    const colour = new THREE.Color(pigment);
    const colours = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) colour.toArray(colours, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    parts.push(g);
  }
  const cane = 0x85683d, binding = 0x705146;
  const back = (x: number, y: number) => point(x, y, -0.010);
  const bend = (points: THREE.Vector3[], radius: number, colour: number) =>
    rod(new THREE.CatmullRomCurve3(points), radius, colour, points.length * 3);
  const straight = (a: THREE.Vector3, b: THREE.Vector3, radius: number, colour: number) =>
    rod(new THREE.LineCurve3(a, b), radius, colour);
  bend([back(192, 28), back(192, 135), back(192, 245), back(192, 385), back(192, 479)], .0036, cane);
  bend([[60, 144], [78, 195], [120, 225], [165, 241], [192, 245],
    [219, 241], [264, 225], [306, 195], [324, 144]].map(([x, y]) => back(x, y)), .0031, cane);

  const bow = (x: number) => point(x, 33 - 8 * Math.pow((x - CENTRE) / CENTRE, 2), 0.008);
  bend([bow(0), bow(83), bow(192), bow(301), bow(384)], .0047, cane);
  // Silk lashings hold the bow to the spine and the raised reed to its two bridges.
  for (const x of [8, 75, 185, 190, 195, 200, 307, 376]) {
    straight(bow(x - 1.8), bow(x + 1.8), .0061, x < 175 || x > 210 ? binding : 0x88412f);
  }
  const reedEnd = (x: number) => point(x, 2, 0.019);
  for (const sign of [1, -1]) {
    const fromEnd = (n: number) => sign > 0 ? n : 384 - n;
    straight(bow(fromEnd(3)), reedEnd(fromEnd(19)), .0021, cane);
    straight(reedEnd(fromEnd(19)), bow(fromEnd(31)), .0021, cane);
  }
  straight(reedEnd(19), reedEnd(365), .0021, 0x665641);

  // These two lengths meet the flying line ahead of the loaded spine.
  straight(back(192, 35), KITE_TOW, .0018, binding);
  straight(KITE_TOW, back(192, 323), .0018, binding);
  const frame = mergeGeometries(parts)!;
  kite.add(new THREE.Mesh(frame, new THREE.MeshLambertMaterial({ vertexColors: true })));
  return kite;
}
