// @ts-nocheck
// 儋州東坡書院（海南儋州中和鎮）: the whole academy along its axis, drawn after the photographs the user
// supplied (README, 景點嘅出處).
//
// From the front (+z) to the back:
//   頭門     one storey, white walls, four weathered stone piers, a flat parapet (a pierced panel in the
//            middle, a scrolled panel at either side) with the tiled roof behind it, on a platform of dark
//            volcanic stone with steps; the stone tablet of the protected site stands to the right of the steps
//   蓮池     a walled pond of water lilies; white balustrades with red panels and green balusters
//   載酒亭   a pavilion of two roofs on a stone island in the pond, a bridge to it and another on from it
//   載酒堂   the long hall: an open front of stone columns before dark-red timber screens, white gables,
//            a lower wing at either end, grey-green tiles edged in green glaze
//   兩廡     a gallery down either side of the court behind, their colonnades facing each other
//   大殿     the rear hall, with a raised roof over its middle; two old trees in the court before it
// and a white wall with a tiled coping round the whole. Royal palms stand beside the pond, as in the
// photographs. Nothing is written on the plaques: they are too small to read, and a gold bar stands for the
// lettering.
//
// Every face that lies against another of a different colour is set a hair proud of it (doors on walls,
// panels on screens): see CLAUDE.md on faces in one plane.

import * as THREE from 'three';

export function buildDungboAcademy(ctx) {
  const { TEX, S, toonOpts, matPlaster, matSlateRoof, matPlinth, gungbatPart, fineLines, makeGungbatRoof, makeGungbatTree, standTown } = ctx;
  if (!S.dungbo) return;

  const toon = (color) => new THREE.MeshToonMaterial({ color, ...toonOpts });
  const matStone = toon(0xc6c4bb); // weathered piers and parapet
  const matBasalt = toon(0x3d4046); // 火山石 platforms and steps
  const matIslandStone = toon(0x6f7170);
  const matTile = new THREE.MeshToonMaterial({ map: TEX.slateRoofTex, color: 0xdcebe1, ...toonOpts }); // grey-green tiles
  const matPaleTile = new THREE.MeshToonMaterial({ map: TEX.slateRoofTex, color: 0xf2efe6, ...toonOpts }); // the rear hall's, weathered pale
  const matGlaze = toon(0x2f7d5b); // 綠琉璃剪邊, balusters
  const matRedWood = toon(0x642a22);
  const matDark = toon(0x221b19); // doorways, lattices
  const matLattice = toon(0x8d9a96); // the pale glazed lattices of 載酒堂
  const matRedPanel = toon(0xc7665a);
  const matYellowPanel = toon(0xd9b23c);
  const matGold = toon(0xd8b24a);
  const matPlaque = toon(0x4f1c1a);
  const matHedge = toon(0x2f7a5a);
  const matWater = new THREE.MeshBasicMaterial({ map: TEX.lotusPondTex }); // the wash turns this into a soft pool

  const g = new THREE.Group();
  const box = (w, h, d, mat, x, y, z) => {
    const p = gungbatPart(new THREE.BoxGeometry(w, h, d), mat);
    p.position.set(x, y, z);
    g.add(p);
    return p;
  };
  const column = (r, h, mat, x, y0, z, sides = 8) => {
    const p = gungbatPart(new THREE.CylinderGeometry(r, r * 1.08, h, sides), mat);
    p.position.set(x, y0 + h / 2, z);
    g.add(p);
    return p;
  };
  // A roof with its ridge along x (the kit's), or turned to run along z.
  const roof = (w, d, h, mat, x, y, z, alongZ = false) => {
    const r = makeGungbatRoof(w, d, h, mat);
    r.position.set(x, y, z);
    if (alongZ) r.rotation.y = Math.PI / 2;
    g.add(r);
    return r;
  };
  // The triangle of wall under a gable, at the end of a roof whose ridge runs along x.
  const gable = (halfSpan, h, mat, x, y, z) => {
    const sh = new THREE.Shape();
    sh.moveTo(-halfSpan, 0);
    sh.lineTo(halfSpan, 0);
    sh.quadraticCurveTo(halfSpan * 0.4, h * 0.42, 0, h);
    sh.quadraticCurveTo(-halfSpan * 0.4, h * 0.42, -halfSpan, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.003, bevelEnabled: false, curveSegments: 6 });
    geo.translate(0, 0, -0.0015);
    geo.rotateY(Math.PI / 2);
    const p = gungbatPart(geo, mat);
    p.position.set(x, y, z);
    g.add(p);
  };
  // Steps up to a platform, coming forward (+z) from its front edge at z0.
  const steps = (w, top, z0, n, x = 0) => {
    for (let k = 1; k <= n; k++) {
      const h = top * (1 - k / (n + 1));
      box(w, h, 0.0052, matBasalt, x, h / 2, z0 + 0.0052 * (k - 0.5));
    }
  };
  // A balustrade from a to b on the ground plan, at height y0: white rail, green balusters, coloured panels.
  const balustrade = (ax, az, bx, bz, y0, panelMat, panels) => {
    const len = Math.hypot(bx - ax, bz - az);
    const alongX = Math.abs(bx - ax) > Math.abs(bz - az);
    const cx = (ax + bx) / 2;
    const cz = (az + bz) / 2;
    const size = (l, t) => (alongX ? [l, t] : [t, l]);
    box(...[size(len, 0.0036)[0], 0.0022, size(len, 0.0036)[1]], matPlaster, cx, y0 + 0.0011, cz); // foot
    box(...[size(len, 0.0022)[0], 0.0042, size(len, 0.0022)[1]], matGlaze, cx, y0 + 0.0043, cz); // balusters
    box(...[size(len, 0.004)[0], 0.0018, size(len, 0.004)[1]], matPlaster, cx, y0 + 0.0073, cz); // rail
    for (let k = 0; k < panels; k++) {
      const t = (k + 0.5) / panels;
      box(...[size(len / panels * 0.42, 0.0031)[0], 0.0041, size(len / panels * 0.42, 0.0031)[1]], panelMat, ax + (bx - ax) * t, y0 + 0.00425, az + (bz - az) * t);
    }
  };

  // 地台：the wash takes this slab away and leaves a pale pool for the academy to stand in
  box(0.286, 0.004, 0.42, matPlinth, 0, 0.002, -0.005);

  // ---- 頭門 -------------------------------------------------------------------------------------------
  const GZ = 0.158; // the gate hall's middle; the front wall of the compound runs through it
  const GP = 0.012; // its platform
  box(0.13, GP, 0.06, matBasalt, 0, GP / 2, GZ);
  steps(0.04, GP, GZ + 0.03, 4);
  for (const s of [-1, 1]) {
    // 垂帶：the sloping cheeks of the steps
    const cheek = box(0.0058, 0.0036, 0.025, matBasalt, s * 0.0232, GP * 0.5, GZ + 0.0405);
    cheek.rotation.x = Math.atan2(GP, 0.021);
  }
  const GW = 0.034; // wall height
  box(0.112, GW, 0.044, matPlaster, 0, GP + GW / 2, GZ);
  const GF = GZ + 0.022; // its front face
  for (const x of [-0.0535, -0.0185, 0.0185, 0.0535]) {
    box(0.0068, GW + 0.004, 0.0068, matStone, x, GP + (GW + 0.004) / 2, GF + 0.0012); // piers
    box(0.0058, 0.014, 0.0058, matStone, x, GP + GW + 0.011, GF + 0.0012); // their posts in the parapet
  }
  box(0.1165, 0.0046, 0.009, matStone, 0, GP + GW + 0.0023, GF - 0.0005); // the beam the parapet stands on
  // parapet: the pierced panel in the middle, a scrolled one at either side that rises towards the middle
  box(0.0312, 0.0098, 0.0034, matStone, 0, GP + GW + 0.0095, GF + 0.001);
  for (let k = -3; k <= 3; k++) box(0.0019, 0.0044, 0.0008, matDark, k * 0.0041, GP + GW + 0.0096, GF + 0.0031); // its openings
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.lineTo(0.029, 0);
    sh.lineTo(0.029, 0.0066);
    sh.quadraticCurveTo(0.016, 0.0074, 0.008, 0.0118);
    sh.quadraticCurveTo(0.003, 0.0136, 0, 0.0112);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.0034, bevelEnabled: false, curveSegments: 8 });
    const wing = gungbatPart(geo, matStone);
    wing.scale.x = s; // the scroll is at the inner end on both sides
    wing.position.set(s * 0.0217, GP + GW + 0.0046, GF - 0.0007);
    g.add(wing);
    const scroll = gungbatPart(new THREE.TorusGeometry(0.0021, 0.0006, 4, 10, Math.PI * 1.5), matDark);
    scroll.position.set(s * 0.0262, GP + GW + 0.0122, GF + 0.0031);
    scroll.rotation.z = s > 0 ? 0.4 : Math.PI - 0.4;
    g.add(scroll);
  }
  // the doorway, the plaque over it, the lattice windows and the slatted vents under the beam
  box(0.0215, 0.0275, 0.0012, matRedWood, 0, GP + 0.01375, GF + 0.0006);
  box(0.0155, 0.0245, 0.0012, matDark, 0, GP + 0.01225, GF + 0.0013);
  box(0.0225, 0.0056, 0.0014, matPlaque, 0, GP + 0.0308, GF + 0.0021);
  box(0.0145, 0.0019, 0.0006, matGold, 0, GP + 0.0308, GF + 0.003);
  for (const s of [-1, 1]) {
    box(0.0158, 0.0142, 0.0012, matDark, s * 0.0362, GP + 0.0178, GF + 0.0006);
    box(0.0285, 0.0046, 0.0012, matDark, s * 0.0362, GP + 0.0312, GF + 0.0006);
  }
  box(0.0155, 0.0245, 0.0012, matDark, 0, GP + 0.01225, GZ - 0.0226); // the way through, at the back
  roof(0.11, 0.043, 0.0135, matSlateRoof, 0, GP + GW + 0.0012, GZ - 0.001);
  // 文物保護單位石碑, to the right of the steps
  box(0.0165, 0.0036, 0.0082, matBasalt, 0.047, 0.0018, GZ + 0.044);
  box(0.0132, 0.0118, 0.003, matIslandStone, 0.047, 0.0095, GZ + 0.044);
  box(0.0078, 0.0015, 0.0006, matGold, 0.047, 0.0116, GZ + 0.0458);

  // ---- 圍牆 -------------------------------------------------------------------------------------------
  const WX = 0.137;
  const WB = -0.204; // the back wall
  const wall = (w, d, x, z) => {
    box(w, 0.021, d, matPlaster, x, 0.0105, z);
    box(w + (w > d ? 0 : 0.0022), 0.0016, d + (w > d ? 0.0022 : 0), matGlaze, x, 0.0218, z); // the green-tiled coping
  };
  for (const s of [-1, 1]) {
    wall(WX - 0.062, 0.0046, s * (0.062 + (WX - 0.062) / 2), GZ);
    wall(0.0046, GZ - WB, s * WX, (GZ + WB) / 2);
  }
  wall(WX * 2, 0.0046, 0, WB);

  // ---- 蓮池、載酒亭 -----------------------------------------------------------------------------------
  const PZ = 0.066; // the middle of the pond
  const PX = 0.078; // its half width
  const PD = 0.046; // its half depth
  const water = new THREE.Mesh(new THREE.PlaneGeometry(PX * 2, PD * 2), matWater);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.0046, PZ);
  g.add(water);
  const GAP = 0.0125; // half the width left open for a bridge
  for (const s of [-1, 1]) {
    balustrade(-PX, PZ + s * PD, -GAP, PZ + s * PD, 0.004, matRedPanel, 3);
    balustrade(GAP, PZ + s * PD, PX, PZ + s * PD, 0.004, matRedPanel, 3);
    balustrade(s * PX, PZ - PD, s * PX, PZ + PD, 0.004, matRedPanel, 4);
  }
  const IY = 0.0115; // the island's top
  const IH = 0.027; // its half size
  box(IH * 2, IY, IH * 2, matIslandStone, 0, IY / 2, PZ);
  for (const s of [-1, 1]) {
    // a bridge at the front and one at the back, their sides in yellow panels as before 載酒堂
    const bz = PZ + s * (IH + (PD - IH) / 2);
    box(GAP * 2 - 0.003, 0.0034, PD - IH + 0.004, matIslandStone, 0, IY - 0.0017, bz);
    box(0.0058, 0.0042, 0.0006, matDark, 0, 0.0056, bz); // the arch under it, seen from neither end: a dark mouth on the water
    for (const t of [-1, 1]) balustrade(t * (GAP - 0.0006), bz - (PD - IH) / 2, t * (GAP - 0.0006), bz + (PD - IH) / 2, IY, matYellowPanel, 1);
    // the island's own balustrade, open where the bridges land
    balustrade(-IH + 0.0012, PZ + s * (IH - 0.0012), -GAP, PZ + s * (IH - 0.0012), IY, matRedPanel, 1);
    balustrade(GAP, PZ + s * (IH - 0.0012), IH - 0.0012, PZ + s * (IH - 0.0012), IY, matRedPanel, 1);
    balustrade(s * (IH - 0.0012), PZ - IH + 0.0012, s * (IH - 0.0012), PZ + IH - 0.0012, IY, matRedPanel, 2);
  }
  // 載酒亭：twelve posts round the outside under the lower roof, four within that carry the upper one
  const POST = 0.0245;
  for (const a of [-0.0195, -0.0065, 0.0065, 0.0195]) {
    for (const b of [-0.0195, -0.0065, 0.0065, 0.0195]) {
      if (Math.abs(a) < 0.01 && Math.abs(b) < 0.01) column(0.0013, POST + 0.0125, matRedWood, a * 1.25, IY, PZ + b * 1.25);
      else column(0.0014, POST, matRedWood, a, IY, PZ + b);
    }
  }
  // a roof of four slopes: flat faces, not a rounded cone
  const hip = (halfEave, halfTop, h, mat, y) => {
    const geo = new THREE.CylinderGeometry(halfTop * Math.SQRT2, halfEave * Math.SQRT2, h, 4, 1).toNonIndexed();
    geo.rotateY(Math.PI / 4);
    geo.computeVertexNormals();
    const p = gungbatPart(geo, mat, 30);
    p.position.set(0, y + h / 2, PZ);
    g.add(p);
  };
  const E1 = IY + POST; // the lower eave
  hip(0.0335, 0.0125, 0.0105, matTile, E1);
  for (const s of [-1, 1]) {
    box(0.0675, 0.0015, 0.0018, matGlaze, 0, E1 + 0.0002, PZ + s * 0.0333); // 綠琉璃剪邊
    box(0.0018, 0.0015, 0.0675, matGlaze, s * 0.0333, E1 + 0.0003, PZ);
    for (const t of [-1, 1]) {
      // 翹角：the corners of the eave turn up
      const tip = gungbatPart(new THREE.ConeGeometry(0.0016, 0.0062, 4), matStone);
      tip.position.set(s * 0.0338, E1 + 0.0026, PZ + t * 0.0338);
      tip.rotation.set(t * 0.75, 0, -s * 0.75);
      g.add(tip);
    }
  }
  box(0.027, 0.0064, 0.021, matRedWood, 0, E1 + 0.0105 + 0.0022, PZ); // the upper storey between the roofs
  const E2 = E1 + 0.0105 + 0.0052;
  hip(0.0205, 0.0125, 0.0042, matTile, E2); // its skirt
  roof(0.0285, 0.0205, 0.0088, matTile, 0, E2 + 0.004, PZ);
  for (const s of [-1, 1]) {
    gable(0.0098, 0.0072, matPlaster, s * 0.0138, E2 + 0.004, PZ);
    const fin = gungbatPart(new THREE.ConeGeometry(0.0013, 0.0052, 4), matStone); // 脊尾
    fin.position.set(s * 0.0158, E2 + 0.0143, PZ);
    fin.rotation.z = -s * 0.5;
    g.add(fin);
  }

  // ---- 載酒堂 -----------------------------------------------------------------------------------------
  const HZ = -0.047; // the hall's middle
  const HP = 0.012;
  const HW = 0.034;
  box(0.204, HP, 0.074, matBasalt, 0, HP / 2, HZ);
  steps(0.036, HP, HZ + 0.037, 3);
  for (const s of [-1, 1]) {
    box(0.05, 0.0042, 0.0085, matHedge, s * 0.05, 0.0021, HZ + 0.0465); // the clipped beds before the platform
  }
  box(0.132, HW, 0.04, matPlaster, 0, HP + HW / 2, HZ - 0.008); // back and end walls
  const HS = HZ + 0.0128; // the timber screen, set back under the eave
  box(0.1275, HW - 0.001, 0.0018, matRedWood, 0, HP + (HW - 0.001) / 2, HS);
  box(0.016, 0.0265, 0.0008, matDark, 0, HP + 0.01325, HS + 0.0012); // the middle doors stand open
  for (const s of [-1, 1]) {
    box(0.0105, 0.0235, 0.0008, matLattice, s * 0.0218, HP + 0.0142, HS + 0.0012);
    box(0.0185, 0.0165, 0.0008, matLattice, s * 0.0478, HP + 0.0198, HS + 0.0012);
    box(0.0205, 0.0098, 0.0008, matPlaster, s * 0.0478, HP + 0.0049, HS + 0.0013); // the white dado of the end bays
  }
  for (const x of [-0.0628, -0.0355, -0.0125, 0.0125, 0.0355, 0.0628]) column(0.0019, HW, matStone, x, HP, HZ + 0.0262);
  box(0.0205, 0.0048, 0.001, matPlaque, 0, HP + HW - 0.0036, HZ + 0.0268);
  box(0.0135, 0.0017, 0.0005, matGold, 0, HP + HW - 0.0036, HZ + 0.0276);
  roof(0.134, 0.064, 0.0215, matTile, 0, HP + HW, HZ + 0.001);
  for (const s of [-1, 1]) {
    gable(0.0305, 0.0178, matPlaster, s * 0.0662, HP + HW, HZ + 0.001);
    box(0.139, 0.0016, 0.0019, matGlaze, 0, HP + HW - 0.0026, HZ + 0.001 + s * 0.0368); // green edge to the eaves
    // 耳房：a lower wing at either end
    const wx = s * 0.0842;
    box(0.031, 0.0275, 0.0365, matPlaster, wx, HP + 0.01375, HZ - 0.006);
    box(0.0072, 0.0092, 0.0008, matDark, wx, HP + 0.0172, HZ + 0.0127);
    roof(0.031, 0.047, 0.0148, matTile, wx, HP + 0.0275, HZ - 0.005);
    gable(0.0218, 0.0118, matPlaster, wx + s * 0.0168, HP + 0.0275, HZ - 0.005);
  }

  // ---- 兩廡 -------------------------------------------------------------------------------------------
  const CZ = -0.142; // the middle of the court behind the hall, lengthways
  for (const s of [-1, 1]) {
    const x = s * 0.1085;
    box(0.04, 0.006, 0.112, matBasalt, x, 0.003, CZ);
    box(0.0195, 0.0225, 0.106, matPlaster, x + s * 0.008, 0.006 + 0.01125, CZ); // the outer wall and rooms
    for (const z of [-0.042, -0.014, 0.014, 0.042]) {
      column(0.0015, 0.0225, matStone, x - s * 0.0152, 0.006, CZ + z); // the colonnade faces the court
      box(0.0008, 0.0148, 0.0092, matDark, x - s * 0.0022, 0.006 + 0.0074, CZ + z); // a door behind each bay
    }
    roof(0.11, 0.0385, 0.0128, matTile, x, 0.006 + 0.0225, CZ, true);
  }

  // ---- 大殿 -------------------------------------------------------------------------------------------
  const DZ = -0.168;
  const DP = 0.013;
  const DW = 0.036;
  box(0.126, DP, 0.058, matBasalt, 0, DP / 2, DZ);
  steps(0.03, DP, DZ + 0.029, 3);
  box(0.108, DW, 0.035, matPlaster, 0, DP + DW / 2, DZ - 0.0065);
  const DS = DZ + 0.0118;
  box(0.1035, DW - 0.001, 0.0018, matRedWood, 0, DP + (DW - 0.001) / 2, DS);
  for (const x of [-0.044, -0.022, 0, 0.022, 0.044]) {
    box(0.0125, x === 0 ? 0.0275 : 0.0215, 0.0008, x === 0 ? matDark : matGold, x, DP + (x === 0 ? 0.01375 : 0.0152), DS + 0.0012); // gilt panels, the middle doors open
  }
  for (const x of [-0.0475, -0.0165, 0.0165, 0.0475]) column(0.002, DW, matStone, x, DP, DZ + 0.0225);
  roof(0.114, 0.057, 0.0165, matPaleTile, 0, DP + DW, DZ + 0.0005);
  for (const s of [-1, 1]) gable(0.0272, 0.0138, matPlaster, s * 0.0562, DP + DW, DZ + 0.0005);
  // the roof over the middle stands higher: a low storey rises through the first roof
  box(0.066, 0.0155, 0.0215, matRedWood, 0, DP + DW + 0.0132, DZ + 0.0005);
  roof(0.074, 0.0355, 0.0125, matPaleTile, 0, DP + DW + 0.0208, DZ + 0.0005);
  for (const s of [-1, 1]) gable(0.0168, 0.0102, matPlaster, s * 0.0362, DP + DW + 0.0208, DZ + 0.0005);

  // ---- 樹 ---------------------------------------------------------------------------------------------
  for (const [mode, sc, x, z, rotY] of [
    ['banyan', 0.7, -0.05, -0.104, 0.4], // the two old trees of the court before 大殿
    ['banyan', 0.66, 0.053, -0.1, 2.3],
    ['palm', 0.92, -0.109, 0.052, 0], // 大王椰 by the pond
    ['palm', 0.84, 0.111, 0.012, 0],
    ['coconut', 0.86, 0.118, 0.19, 1.9], // outside the wall, at the front
    ['banyan', 0.82, -0.108, 0.196, -0.7],
    ['banyan', 0.72, -0.072, -0.222, 1.1], // and the woods behind
    ['banyan', 0.68, 0.082, -0.224, -2.0],
  ]) {
    const t = makeGungbatTree(sc, mode);
    t.position.set(x, 0, z);
    t.rotation.y = rotY;
    g.add(t);
  }

  // Turned so that the gate looks south-west, towards the camera of the second view of 「粵拼」 (which looks
  // east-north-east). Where it stands and this turn were found together against the land of the map and
  // that view's frame: see CULTURE in data/river.ts before changing either.
  standTown(g, S.dungbo, -0.7, false);
}
