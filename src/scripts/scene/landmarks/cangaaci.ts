// @ts-nocheck
// 廣州陳家祠（陳氏書院）: drawn after the aerial and front views the user supplied (README, 景點嘅出處).
//
// What those show, and what is built here:
//   三進三路   nine halls in three rows and three columns, the middle column the widest and the middle hall
//              (聚賢堂) the largest, with a stone terrace (月台) before it
//   庭院       wide courts between the rows, as deep as the halls themselves, with shrubs in them
//   青雲巷     a lane between the columns, a roofed walk (連廊) running down each from the first row to the last
//   兩廂       a long low wing down either side of the whole
//   屋頂       grey-black tiles; along every ridge a tall crest of 石灣 pottery, dark with flecks of green, ochre,
//              blue and red, 鰲魚 rearing at the ends of the great ones; the sloping ridges of the gables banded
//              in red with a lion at the foot of each
//   牆         grey brick on a low dado of pale granite
//   頭門       a porch of granite columns and beams, black doors with the door gods, red couplets and two red
//              lanterns, steps, and the two stone lions on their tall pedestals; clipped hedges on the forecourt
// The pottery and plaster of the ridges cannot be drawn at this size: the crest is a dark bar with a row of
// small blocks of uneven height standing on it, which is the look of the thing from the air.
//
// Every face that lies against another of a different colour is set a hair proud of it: see CLAUDE.md on faces
// in one plane.

import * as THREE from 'three';

export function buildCangaaci(ctx) {
  const { TEX, S, toonOpts, matPlinth, gungbatPart, makeGungbatTree, standTown } = ctx;
  if (!S.cangaaci) return;

  const toon = (color) => new THREE.MeshToonMaterial({ color, ...toonOpts });
  const matTile = new THREE.MeshToonMaterial({ map: TEX.slateRoofTex, color: 0x625f5d, ...toonOpts }); // 灰黑瓦
  const matBrick = new THREE.MeshToonMaterial({ map: TEX.brickTex, color: 0x8e9193, ...toonOpts }); // 青磚
  const matGranite = toon(0xe4dfd2);
  const matCrest = toon(0x2b2d31);
  const matDoor = toon(0x1c1919);
  const matRed = toon(0xcf2f22);
  const matTerra = toon(0xb9502f);
  const matOchre = toon(0xd59a3a);
  const matJade = toon(0x2f7d5b);
  const matCobalt = toon(0x2b56a0);
  const matShrub = toon(0x3f7f4f);
  const matHedge = toon(0x9fb040);
  const CREST = [matCrest, matJade, matCrest, matOchre, matCrest, matCobalt, matCrest, matTerra];

  const g = new THREE.Group();
  const box = (w, h, d, mat, x, y, z) => {
    const p = gungbatPart(new THREE.BoxGeometry(w, h, d), mat);
    p.position.set(x, y, z);
    g.add(p);
    return p;
  };
  const ball = (r, mat, x, y, z, sy = 1) => {
    const p = gungbatPart(new THREE.SphereGeometry(r, 7, 5), mat, 30);
    p.position.set(x, y, z);
    p.scale.y = sy;
    g.add(p);
    return p;
  };
  const F = 0.004; // the level of the paving

  // A tiled roof with its ridge along x: the same curved shell as the kit's makeGungbatRoof(), without the
  // pale plaster beam the kit lays along the ridge. Here every ridge is dark and carries a crest of its own.
  const makeGungbatRoof = (w, d, h, mat) => {
    const sh = new THREE.Shape();
    const hw = d * 0.58;
    sh.moveTo(-hw, 0);
    sh.quadraticCurveTo(-hw * 0.45, h * 0.42, 0, h);
    sh.quadraticCurveTo(hw * 0.45, h * 0.42, hw, 0);
    sh.lineTo(hw * 0.88, -0.005);
    sh.quadraticCurveTo(0, h * 0.78, -hw * 0.88, -0.005);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: w * 1.08, bevelEnabled: false, curveSegments: 12 });
    geo.rotateY(Math.PI / 2);
    geo.translate(-(w * 1.08) / 2, 0, 0);
    return gungbatPart(geo, mat, 22);
  };

  // The wall under a gable: the kit's roof is a curved shell, open underneath at its two ends.
  const gable = (halfSpan, h, x, y, z, alongZ = false) => {
    const sh = new THREE.Shape();
    sh.moveTo(-halfSpan, 0);
    sh.lineTo(halfSpan, 0);
    sh.quadraticCurveTo(halfSpan * 0.4, h * 0.42, 0, h);
    sh.quadraticCurveTo(-halfSpan * 0.4, h * 0.42, -halfSpan, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.0026, bevelEnabled: false, curveSegments: 6 });
    geo.translate(0, 0, -0.0013);
    if (!alongZ) geo.rotateY(Math.PI / 2);
    const p = gungbatPart(geo, matBrick);
    p.position.set(x, y, z);
    g.add(p);
  };

  // 瓦脊: the crest along a ridge that runs along x. big: one of the great halls, with 鰲魚 and a jewel.
  const crest = (cx, y, cz, len, big) => {
    const baseH = big ? 0.0034 : 0.0026;
    box(len, baseH, 0.0024, matCrest, cx, y + baseH / 2 - 0.0004, cz);
    const n = Math.max(4, Math.round(len / 0.0078));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n - 0.5;
      const mid = 1 - Math.abs(t) * 1.3; // the figures stand taller towards the middle
      const h = (big ? 0.0048 : 0.0034) * (0.55 + 0.55 * mid) * (k % 2 ? 1 : 0.7);
      box((len / n) * 0.6, h, 0.0017, CREST[(k * 3 + (big ? 1 : 0)) % CREST.length], cx + t * len * 0.95, y + baseH - 0.0006 + h / 2, cz);
    }
    if (!big) return;
    for (const s of [-1, 1]) {
      const fish = gungbatPart(new THREE.ConeGeometry(0.0017, 0.0086, 5), matJade, 30); // 鰲魚, tail up
      fish.position.set(cx + s * len * 0.3, y + baseH + 0.0058, cz);
      fish.rotation.z = s * 0.42;
      g.add(fish);
    }
    ball(0.0019, matOchre, cx, y + baseH + 0.0052, cz); // 寶珠
  };
  // 垂脊: the sloping ridges at one end of a roof, with their red band and the lion at the foot of each.
  const hips = (x, y, cz, halfSpan, roofH, s) => {
    const L = Math.hypot(halfSpan, roofH);
    const ang = Math.atan2(roofH, halfSpan);
    for (const f of [-1, 1]) {
      const bar = box(0.0027, 0.0024, L * 0.9, matCrest, x, y + roofH * 0.5 + 0.0012, cz + f * halfSpan * 0.5);
      bar.rotation.x = f * ang;
      const band = box(0.0011, 0.0017, L * 0.84, matTerra, x + s * 0.0017, y + roofH * 0.5 + 0.0009, cz + f * halfSpan * 0.5);
      band.rotation.x = f * ang;
      ball(0.0017, matOchre, x, y + 0.0028, cz + f * halfSpan * 0.96, 1.25); // 垂脊獅
    }
  };

  // A hall with its ridge along x. porch / back: how far the front and the back wall stand in under the eaves.
  const hall = (cx, cz, w, d, wallH, roofH, { big = false, porch = 0, back = 0 } = {}) => {
    const bd = d - porch - back;
    const bz = cz + (back - porch) / 2;
    box(w, 0.005, bd, matGranite, cx, F + 0.0025, bz); // 白麻石牆裙
    box(w - 0.0016, wallH - 0.005, bd - 0.0016, matBrick, cx, F + 0.005 + (wallH - 0.005) / 2, bz);
    const r = makeGungbatRoof(w, d, roofH, matTile);
    r.position.set(cx, F + wallH, cz);
    g.add(r);
    const half = d * 0.58;
    for (const s of [-1, 1]) {
      gable(d * 0.5, roofH * 0.9, cx + s * (w / 2 - 0.002), F + wallH, cz);
      hips(cx + s * (w * 0.54 - 0.0016), F + wallH, cz, half, roofH, s);
    }
    crest(cx, F + wallH + roofH, cz, w * 0.94, big);
    return { front: bz + bd / 2, backFace: bz - bd / 2, top: F + wallH };
  };

  // 地台：the wash takes this slab away and leaves a pale pool for the whole hall and its forecourt to stand in
  box(0.276, 0.004, 0.292, matPlinth, 0, 0.002, 0.004);

  // ---- 三進三路 ---------------------------------------------------------------------------------------
  const XS = 0.0745; // the side columns
  const Z1 = 0.076; // 首進
  const Z2 = -0.014; // 中進
  const Z3 = -0.102; // 後進
  const gate = hall(0, Z1, 0.084, 0.038, 0.027, 0.0165, { big: true, porch: 0.0105 });
  hall(-XS, Z1, 0.046, 0.034, 0.023, 0.013);
  hall(XS, Z1, 0.046, 0.034, 0.023, 0.013);
  const main = hall(0, Z2, 0.084, 0.05, 0.031, 0.0205, { big: true, porch: 0.012, back: 0.006 }); // 聚賢堂
  hall(-XS, Z2, 0.046, 0.042, 0.025, 0.015, { porch: 0.007 });
  hall(XS, Z2, 0.046, 0.042, 0.025, 0.015, { porch: 0.007 });
  const rear = hall(0, Z3, 0.084, 0.042, 0.028, 0.0175, { big: true, porch: 0.009 });
  hall(-XS, Z3, 0.046, 0.038, 0.023, 0.0135, { porch: 0.006 });
  hall(XS, Z3, 0.046, 0.038, 0.023, 0.0135, { porch: 0.006 });

  // ---- 頭門 -------------------------------------------------------------------------------------------
  const GF = gate.front; // the wall behind the porch
  const GC = Z1 + 0.019 - 0.0016; // the line of the porch columns, just inside the eave
  for (const x of [-0.037, -0.0135, 0.0135, 0.037]) box(0.0032, 0.027, 0.0032, matGranite, x, F + 0.0135, GC);
  for (const s of [-1, 1]) {
    box(0.0205, 0.0026, 0.0026, matGranite, s * 0.02525, F + 0.0195, GC); // 石樑
    box(0.0048, 0.0024, 0.0026, matGranite, s * 0.02525, F + 0.0228, GC); // and the carved bracket on it
    box(0.0034, 0.0195, 0.0009, matRed, s * 0.0102, F + 0.0125, GF + 0.0007); // 對聯
    ball(0.0031, matRed, s * 0.02525, F + 0.0148, GC - 0.0045, 0.82); // 燈籠
    box(0.0008, 0.0024, 0.0008, matOchre, s * 0.02525, F + 0.0112, GC - 0.0045); // its tassel
    // 門神: a figure in colour on each black leaf
    box(0.0034, 0.0118, 0.0006, s < 0 ? matJade : matTerra, s * 0.0037, F + 0.0105, GF + 0.0014);
    box(0.0022, 0.0034, 0.0005, matOchre, s * 0.0037, F + 0.0178, GF + 0.0017);
    // 石獅 on their tall pedestals, on the forecourt
    box(0.0078, 0.0118, 0.0078, matGranite, s * 0.0465, F + 0.0059, GC + 0.021);
    ball(0.0041, matGranite, s * 0.0465, F + 0.0152, GC + 0.021, 1.3);
    ball(0.0024, matGranite, s * 0.0465, F + 0.0208, GC + 0.0222);
  }
  box(0.0166, 0.0225, 0.0009, matDoor, 0, F + 0.01125, GF + 0.0007); // 大門
  box(0.0185, 0.0036, 0.0011, matCobalt, 0, F + 0.0244, GF + 0.0008); // 門額
  for (let k = 1; k <= 3; k++) box(0.076, F * 0.25 * (4 - k), 0.0034, matGranite, 0, (F * 0.25 * (4 - k)) / 2, GC + 0.0018 + 0.0034 * k); // 石階
  // the side halls of the first row: an arched side door under a small plaque
  for (const s of [-1, 1]) {
    const fz = Z1 + 0.017;
    box(0.0086, 0.0142, 0.0008, matDoor, s * XS, F + 0.0071, fz + 0.0002);
    ball(0.0043, matDoor, s * XS, F + 0.0142, fz - 0.0034, 1).scale.set(1, 1, 0.9);
    box(0.012, 0.0032, 0.0008, matGranite, s * XS, F + 0.0199, fz + 0.0003);
  }
  // 青雲巷門樓: a small gate at the head of each lane
  for (const s of [-1, 1]) {
    const x = s * 0.0468;
    box(0.0088, 0.0195, 0.0052, matBrick, x, F + 0.00975, Z1 + 0.0125);
    box(0.0046, 0.0118, 0.0008, matDoor, x, F + 0.0059, Z1 + 0.0153);
    box(0.0106, 0.0024, 0.0072, matTile, x, F + 0.0207, Z1 + 0.0125);
    box(0.0092, 0.0024, 0.0018, s < 0 ? matJade : matOchre, x, F + 0.0229, Z1 + 0.0125);
  }

  // ---- 聚賢堂月台 -------------------------------------------------------------------------------------
  const TZ = main.front + 0.0165; // out before the hall, into the first court
  box(0.052, 0.0046, 0.021, matGranite, 0, F + 0.0023, TZ);
  for (const s of [-1, 1]) {
    box(0.0014, 0.0042, 0.021, matGranite, s * 0.0253, F + 0.0067, TZ); // 石欄
    box(0.0195, 0.0042, 0.0014, matGranite, s * 0.0162, F + 0.0067, TZ + 0.0098);
    box(0.0176, 0.0026, 0.0008, matCrest, s * 0.0162, F + 0.0064, TZ + 0.0107); // the ironwork in the balustrade
  }
  for (let k = 1; k <= 2; k++) box(0.0125, 0.0046 * (1 - k / 3), 0.003, matGranite, 0, F + (0.0046 * (1 - k / 3)) / 2, TZ + 0.0105 + 0.003 * (k - 0.5));
  // its open front: columns under the eave, the hall dark within
  for (const x of [-0.037, -0.0185, 0, 0.0185, 0.037]) box(0.003, 0.031, 0.003, matGranite, x, F + 0.0155, Z2 + 0.025 - 0.0018);
  box(0.07, 0.022, 0.0008, matDoor, 0, F + 0.016, main.front + 0.0006);
  for (const x of [-0.037, -0.0125, 0.0125, 0.037]) box(0.003, 0.028, 0.003, matGranite, x, F + 0.014, Z3 + 0.021 - 0.0018);
  box(0.066, 0.019, 0.0008, matDoor, 0, F + 0.0145, rear.front + 0.0006);

  // ---- 青雲巷連廊 -------------------------------------------------------------------------------------
  // A roofed walk down each lane, from the back of the first row to the front of the last, on a row of posts.
  const laneFrom = Z1 - 0.019;
  const laneTo = Z3 + 0.021;
  for (const s of [-1, 1]) {
    const x = s * 0.0468;
    const len = laneFrom - laneTo;
    const walk = makeGungbatRoof(len, 0.0088, 0.0046, matTile);
    walk.position.set(x, F + 0.0165, (laneFrom + laneTo) / 2);
    walk.rotation.y = Math.PI / 2;
    g.add(walk);
    box(0.0016, 0.0019, len * 0.98, matCrest, x, F + 0.0222, (laneFrom + laneTo) / 2); // its ridge
    for (let k = 0; k <= 9; k++) {
      const z = laneFrom - (len * k) / 9;
      box(0.0015, 0.0165, 0.0015, matGranite, x - 0.0032, F + 0.00825, z);
      box(0.0015, 0.0165, 0.0015, matGranite, x + 0.0032, F + 0.00825, z);
    }
  }

  // ---- 兩廂 -------------------------------------------------------------------------------------------
  const WX = 0.1195;
  const WZ0 = Z1 + 0.017;
  const WZ1 = Z3 - 0.019;
  for (const s of [-1, 1]) {
    const len = WZ0 - WZ1;
    const zc = (WZ0 + WZ1) / 2;
    box(0.022, 0.005, len, matGranite, s * WX, F + 0.0025, zc);
    box(0.0204, 0.014, len - 0.0016, matBrick, s * WX, F + 0.012, zc);
    const r = makeGungbatRoof(len, 0.0235, 0.0105, matTile);
    r.position.set(s * WX, F + 0.019, zc);
    r.rotation.y = Math.PI / 2;
    g.add(r);
    box(0.0019, 0.0022, len * 0.97, matCrest, s * WX, F + 0.0305, zc);
    for (const z of [WZ0 - 0.002, WZ1 + 0.002]) gable(0.01175, 0.0095, s * WX, F + 0.019, z, true);
    // the gable that faces the forecourt: a door, a plaque, and a touch of colour at its head
    box(0.0058, 0.0105, 0.0008, matDoor, s * WX, F + 0.00525, WZ0 + 0.0004);
    box(0.0042, 0.0026, 0.0012, matTerra, s * WX, F + 0.0282, WZ0 - 0.0012);
    // doors on to the side courts
    for (const z of [0.03, -0.058]) box(0.0008, 0.0098, 0.0072, matDoor, s * (WX - 0.0113), F + 0.0049, z);
  }

  // ---- 庭院 -------------------------------------------------------------------------------------------
  // Shrubs and potted trees in the courts, clear of the terrace and of the walks.
  for (const [x, z, r] of [
    [-0.03, 0.045, 0.0038], [0.03, 0.045, 0.0038], [-0.036, 0.022, 0.0032], [0.036, 0.022, 0.0032], // the first court, either side of 月台
    [-0.022, -0.058, 0.0036], [0.022, -0.058, 0.0036], [0, -0.066, 0.003], // the second court
    [-0.082, 0.038, 0.0052], [-0.066, 0.028, 0.0034], [0.08, 0.036, 0.0046], [0.066, 0.044, 0.0032], // the side courts
    [-0.076, -0.056, 0.0044], [0.074, -0.06, 0.0048], [0.086, -0.05, 0.003],
  ]) {
    box(0.0012, r * 1.1, 0.0012, matCrest, x, F + r * 0.55, z);
    ball(r, matShrub, x, F + r * 1.5, z, 0.9);
  }

  // ---- 前廣場 -----------------------------------------------------------------------------------------
  for (const [x, w] of [[-0.1, 0.034], [-0.062, 0.026], [0.062, 0.026], [0.1, 0.034]]) box(w, 0.0034, 0.0058, matHedge, x, F + 0.0017, 0.128);
  for (const [mode, sc, x, z] of [
    // none before the gate: a crown there hides the front from the south, where every view of it is taken
    ['banyan', 0.74, -0.158, -0.01],
    ['banyan', 0.78, 0.158, -0.03],
    ['kapok', 0.84, -0.166, -0.128],
    ['banyan', 0.72, 0.146, -0.128],
  ]) {
    const t = makeGungbatTree(sc, mode);
    t.position.set(x, 0, z);
    g.add(t);
  }

  // The hall is deeper than the model it replaced (its courts are as deep as its halls), and 珠江 runs by
  // only 0.10 map units south of its spot: the whole is set back to the north by this much, so that the
  // forecourt ends where the old one did, clear of the river and of 佛山's banyan.
  g.position.z = -0.028;
  standTown(g, S.cangaaci, -0.1, false);
}
