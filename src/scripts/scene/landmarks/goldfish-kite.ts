// 陽江金魚紙鷂. The eyes bulge above a bowed bamboo frame; only the long fan
// of soft silk below the waist takes the travelling ripple.
import * as THREE from 'three';
import { seeded } from '../constants';

const WIDTH = 384;
const HEIGHT = 512;
const WAIST = 197;
export const GOLDFISH_TOW = new THREE.Vector3(0, 0.24, 0.17);

// Z profile in drawing coordinates. The middle rib and the two eye cups
// stand proud while the pectoral fins sweep back at their tips.
function surface(x: number, y: number) {
  const middle = (x - WIDTH / 2) / 104;
  if (y > WAIST) {
    const drop = (y - WAIST) / (HEIGHT - WAIST);
    return 0.025 * (1 - drop) - 0.045 * drop + 0.023 * drop * Math.cos(middle * 8);
  }
  const arch = (0.026 + 0.052 * Math.sin(Math.PI * y / WAIST)) * Math.exp(-middle * middle * 1.35);
  const eyeX = (Math.abs(x - 192) - 40) / 23;
  const eyeY = (y - 37) / 17;
  const eye = Math.max(0, 1 - eyeX * eyeX - eyeY * eyeY);
  return arch + 0.055 * eye * eye - 0.018 * Math.min(1, Math.abs(middle));
}

function paintFish() {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d')!;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const ink = '#624c3b';
  const fill = (d: string, pigment: string | CanvasGradient, edge?: string, width = 1.5) => {
    const path = new Path2D(d);
    ctx.fillStyle = pigment;
    ctx.fill(path);
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = width;
      ctx.stroke(path);
    }
    return path;
  };
  const brush = (d: string, pigment: string, width: number) => {
    ctx.lineWidth = width;
    ctx.strokeStyle = pigment;
    ctx.stroke(new Path2D(d));
  };
  const tailWash = ctx.createLinearGradient(130, 195, 187, 498);
  tailWash.addColorStop(0, '#287c59');
  tailWash.addColorStop(0.37, '#51a875');
  tailWash.addColorStop(0.67, '#8bbd91');
  tailWash.addColorStop(1, 'rgba(185,214,183,.64)');
  const tail = fill(
    'M187 184 C164 204 111 203 77 247 C46 287 43 348 37 389 Q31 443 16 480 ' +
    'C34 484 67 468 81 441 L103 366 C101 395 91 450 76 492 Q111 492 131 458 ' +
    'Q146 418 155 390 Q147 452 141 486 Q160 506 179 499 C200 485 211 421 211 393 ' +
    'C219 426 218 466 207 488 Q238 497 256 472 Q265 454 258 403 ' +
    'C277 431 283 477 298 488 Q331 487 337 474 C321 450 322 415 313 377 ' +
    'C333 405 341 436 365 450 C361 422 345 376 338 339 C323 277 302 237 260 214 ' +
    'C233 199 209 198 199 184 Z',
    tailWash, '#5a8264', 1.6,
  );
  ctx.save();
  ctx.clip(tail);
  const ribTips = [[18, 480], [57, 478], [81, 492], [115, 487], [141, 493], [167, 504],
    [211, 492], [242, 495], [283, 494], [330, 481], [364, 454]];
  for (const [tip, foot] of ribTips) {
    const width = tip - 192;
    const path = `M192 190 C${192 + width * .55} 223 ${192 + width * .83} 313 ${192 + width * .88} 367 Q${192 + width * .94} 444 ${tip} ${foot}`;
    brush(path, 'rgba(44,108,75,.78)', 1.6);
    ctx.save();
    ctx.translate(2.5, 0);
    brush(path, 'rgba(245,231,167,.40)', 2.8);
    ctx.restore();
  }
  // Paint and water settle fuller on alternate silk folds, then wash out towards the foot.
  const water = seeded(8113);
  for (let i = 0; i < 38; i++) {
    const x = 35 + 314 * water(), y = 235 + 263 * water(), r = 8 + 24 * water();
    const bloom = ctx.createRadialGradient(x, y, 0, x, y, r);
    bloom.addColorStop(0, i % 3 === 0 ? 'rgba(240,234,177,.22)' : 'rgba(61,145,116,.19)');
    bloom.addColorStop(1, 'rgba(230,238,202,0)');
    ctx.fillStyle = bloom;
    ctx.fillRect(x-r, y-r, 2*r, 2*r);
  }
  ctx.restore();

  // A pair of small pelvic fins sits under the larger curved paper wings.
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(192, 0);
    ctx.scale(side, 1);
    fill('M52 142 Q102 139 151 168 Q119 178 77 173 Q63 163 41 161 Z', '#e4dcac', '#936a4d');
    for (let i = 0; i < 4; i++) {
      brush(`M54 149 Q${81+i*5} 151 ${85+i*12} ${171-i}`, '#8b9063', 1.4);
    }
    const finWash = ctx.createLinearGradient(48, 62, 131, 148);
    finWash.addColorStop(0, '#87b68a');
    finWash.addColorStop(0.45, '#d2daa3');
    finWash.addColorStop(1, 'rgba(250,243,214,.85)');
    const fin = fill('M37 61 Q91 50 119 79 C147 104 150 143 152 161 Q119 167 85 146 Q56 133 39 145 Z',
      finWash, '#8c6551', 2.9);
    ctx.clip(fin);
    brush('M38 62 Q101 48 125 87', '#a7503d', 2);
    for (let i = 0; i < 6; i++) {
      brush(`M45 ${65+i*2} Q${99-i*4} ${56+i*7} ${142-i*9} ${100+i*6}`, '#778e64', 1.8);
    }
    brush('M145 141 Q134 153 113 149', '#c58e76', 1.6);
    ctx.restore();
  }

  const gold = ctx.createLinearGradient(104, 0, 267, 0);
  gold.addColorStop(0, '#ead9a2');
  gold.addColorStop(0.26, '#e6bc5d');
  gold.addColorStop(0.50, '#368b68');
  gold.addColorStop(0.65, '#8eb96f');
  gold.addColorStop(1, '#f4dca2');
  const belly = fill('M157 64 Q192 52 226 61 C240 82 255 106 265 135 Q265 148 235 164 ' +
    'Q212 174 201 195 Q191 203 181 195 Q174 181 158 174 Q135 166 120 155 Q112 150 114 140 ' +
    'Q123 111 137 89 Z', gold, ink, 2.8);
  ctx.save();
  ctx.clip(belly);
  for (let row = 0; row < 11; row++) {
    for (let col = 0; col < 12; col++) {
      const x = 101 + col * 16 + (row % 2) * 8;
      const y = 69 + row * 11 - Math.abs(x - 192) * 0.11;
      brush(`M${x} ${y} q8 12 16 0`, '#8c563c', 1.7);
      brush(`M${x+2} ${y+2} q4 5 7 5`, '#f4dc9e', 1.4);
    }
  }
  ctx.restore();
  fill('M191 71 C190 100 180 129 189 178 L194 191 Q206 150 211 115 Q211 90 191 71Z',
    '#d3dbac', '#48795b', 1.8);
  brush('M192 77 Q203 104 194 145 L192 186 M196 89 L202 111 M195 100 L201 121', '#649478', 1.6);

  const head = ctx.createLinearGradient(190, 13, 189, 80);
  head.addColorStop(0, '#258d7a');
  head.addColorStop(.52, '#8fc89b');
  head.addColorStop(1, '#eee0ac');
  fill('M144 40 Q151 18 174 15 Q192 7 212 15 Q235 16 241 41 Q235 55 224 60 ' +
    'Q219 75 205 78 Q194 81 188 72 Q177 82 162 76 Q150 69 151 57 Z', head, ink, 2.5);
  fill('M169 16 Q190 5 214 15 Q209 29 191 30 Q176 28 169 16Z', '#e6be50', '#7e8750', 1.5);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(192, 0);
    ctx.scale(side, 1);
    const eye = ctx.createRadialGradient(45, 30, 2, 41, 37, 23);
    eye.addColorStop(0, '#f3b454');
    eye.addColorStop(.60, '#da7540');
    eye.addColorStop(1, '#b64535');
    fill('M18 34 Q18 22 33 20 Q51 16 60 27 Q69 40 57 49 Q42 60 25 51 Q17 47 18 34Z', eye, '#80583d', 2);
    fill('M35 32 Q40 23 51 25 Q61 27 60 34 Q57 41 47 42 Q34 42 35 32Z', '#fcf1cf', '#b48153', 1.2);
    fill('M43 30 Q48 25 54 28 Q59 32 53 36 Q46 40 42 36 Q39 33 43 30Z', '#303e38');
    fill('M49 28 q3 -2 5 0 q1 3 -2 3 q-3 1 -3 -3Z', '#fff5df');
    brush('M24 48 Q34 55 47 50', '#f4b56a', 1.4);
    ctx.restore();
  }
  fill('M182 55 Q191 48 202 53 Q198 60 188 60 Q184 59 182 55 Z', '#487f60', '#617656', 1.3);
  brush('M186 54 Q191 52 196 53', '#e6d9a2', 1.8);
  brush('M153 62 Q166 73 177 67 M201 68 Q215 74 225 63 M185 70 Q190 73 195 69', '#9c7c55', 1.4);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function point(x: number, y: number, offset = 0) {
  return new THREE.Vector3((x-WIDTH/2) / HEIGHT, .5-y/HEIGHT, surface(x, y) + offset);
}

export function makeGoldfishKite() {
  const model = new THREE.Group();
  const sheet = new THREE.PlaneGeometry(WIDTH / HEIGHT, 1, 28, 40);
  const pos = sheet.getAttribute('position');
  const uv = sheet.getAttribute('uv');
  const waveSin = new Float32Array(pos.count * 3), waveCos = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = uv.getX(i) * WIDTH, y = (1 - uv.getY(i)) * HEIGHT;
    const p = point(x, y);
    pos.setXYZ(i, p.x, p.y, p.z);
    const drop = Math.max(0, (y-WAIST) / (HEIGHT-WAIST));
    const swing = drop * drop;
    const phase = 3.8 * drop + (x-WIDTH/2) / WIDTH * 1.2;
    waveSin[i*3] = 0.080 * swing * Math.sin(phase);
    waveCos[i*3] = 0.080 * swing * Math.cos(phase);
    waveSin[i*3+2] = 0.105 * swing * Math.cos(phase);
    waveCos[i*3+2] = -0.105 * swing * Math.sin(phase);
  }
  sheet.computeVertexNormals();
  sheet.morphTargetsRelative = true;
  sheet.morphAttributes.position = [new THREE.BufferAttribute(waveSin, 3), new THREE.BufferAttribute(waveCos, 3)];
  const skin = new THREE.Mesh(sheet, new THREE.MeshLambertMaterial({
    map: paintFish(), side: THREE.DoubleSide, transparent: true, depthWrite: false,
    alphaTest: 0.12, forceSinglePass: true,
  }));
  model.add(skin);

  // Thin bamboo ribs on the far side and the two cords to the bridle. Keep them
  // in one draw and stop the spine at the waist so the tail can fly loose.
  const segments: THREE.Vector3[] = [];
  function rib(points: THREE.Vector3[]) {
    for (let i = 1; i < points.length; i++) segments.push(points[i-1], points[i]);
  }
  const back = (x: number, y: number) => point(x, y, -0.012);
  rib([back(192,14), back(192,60), back(192,108), back(192,158), back(192,193)]);
  rib([back(42,157), back(54,110), back(70,84), back(103,66), back(149,65),
    back(192,71), back(235,65), back(281,66), back(314,84), back(330,110), back(342,157)]);
  rib([back(192,64), GOLDFISH_TOW, back(192,151)]);
  const frame = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segments),
    new THREE.LineBasicMaterial({ color: 0x856646, transparent: true, opacity: 0.90 }));
  model.add(frame);

  function update(time: number) {
    const phase = time * 1.8;
    skin.morphTargetInfluences![0] = Math.cos(phase);
    skin.morphTargetInfluences![1] = Math.sin(phase);
  }
  update(0);
  return { model, update };
}
