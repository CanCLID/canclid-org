// @ts-nocheck
import * as THREE from 'three';
import { RED, INK, GROUND, INDIGO, TIMBER, JADE_TILE, clamp, smooth, lerp, seeded } from '../constants';

// 珠江口伶仃洋與港澳深地標：澳門大三巴牌坊、港珠澳大橋、深圳南頭古城門、香港嗇色園黃大仙祠與天星小輪
export function buildEstuaryLandmarks(ctx) {
  const {
    scene,
    TEX,
    S,
    FS,
    toonOpts,
    matBrick,
    matPlaster,
    matSlateRoof,
    matJadeRoof,
    matPlinth,
    matTimber,
    gungbatPart,
    fineLines,
    makeGungbatRoof,
    makeGungbatTree,
    makeShopBanner,
    standTown,
    lingnaamWash,
    smokeSources,
    swayingFlags,
  } = ctx;
  // ---- REBUILT ULTRA-FINE LANDMARK 2: 澳門「大三巴牌坊」（五層花崗岩石雕巴洛克立面：三真透空拱門 ＋ 十柱雙層古典柱列 ＋ 四聖銅像龕與聖母龕 ＋ 渦卷山花翼與六座石雕方尖碑 ＋ 68級寬闊石階與後壁支撐柱）
  {
    const g = new THREE.Group();
    const matStPaulStone = new THREE.MeshToonMaterial({ map: TEX.stPaulGraniteTex, ...toonOpts });
    const matCarvedTrim = new THREE.MeshToonMaterial({ color: 0xebe7de, ...toonOpts });
    const matBronzeStatue = new THREE.MeshToonMaterial({ color: 0x4b4234, ...toonOpts });
    const matNicheShadow = new THREE.MeshToonMaterial({ color: 0x282d34, ...toonOpts });

    // 1. Grand 68-Step Macau Granite Staircase + Forecourt Terrace + Carved Stone Balustrades
    const stairTerrace = gungbatPart(new THREE.BoxGeometry(0.224, 0.018, 0.056), matPlinth);
    stairTerrace.position.set(0, 0.009, 0.002);
    g.add(stairTerrace);
    for (let st = 0; st < 7; st++) {
      const t = st / 6;
      const stepW = lerp(0.196, 0.220, t);
      const step = gungbatPart(new THREE.BoxGeometry(stepW, 0.003, 0.010), matPlinth);
      step.position.set(0, lerp(0.017, 0.0015, t), lerp(0.032, 0.082, t));
      g.add(step);
    }
    for (const sx of [-0.104, 0.104]) {
      const railPts = [new THREE.Vector3(sx * 0.94, 0.025, 0.030), new THREE.Vector3(sx, 0.010, 0.084)];
      g.add(gungbatPart(new THREE.TubeGeometry(new THREE.LineCurve3(railPts[0], railPts[1]), 4, 0.0032, 6, false), matCarvedTrim, 25));
    }

    const wallZ = 0.0;
    const wallD = 0.018;
    const baseY = 0.018;

    // 2. Tier 1 (Ground Story: True Pierced Granite Wall with 3 Open Through-Portals + 10 Projecting Ionic Columns!)
    const t1W = 0.204, t1H = 0.064;
    const t1Sh = new THREE.Shape();
    t1Sh.moveTo(-t1W / 2, 0);
    // Cut out left portal, central arched Mater Dei portal, and right portal so sky shows right through!
    const portals = [
      [-0.060, 0.022, 0.038, false],
      [0.0, 0.028, 0.046, true],
      [0.060, 0.022, 0.038, false],
    ];
    for (const [px, pw, ph, arched] of portals) {
      t1Sh.lineTo(px - pw / 2, 0);
      if (arched) {
        t1Sh.lineTo(px - pw / 2, ph - pw / 2);
        t1Sh.absarc(px, ph - pw / 2, pw / 2, Math.PI, 0, true);
      } else {
        t1Sh.lineTo(px - pw / 2, ph);
        t1Sh.lineTo(px + pw / 2, ph);
      }
      t1Sh.lineTo(px + pw / 2, 0);
    }
    t1Sh.lineTo(t1W / 2, 0);
    t1Sh.lineTo(t1W / 2, t1H);
    t1Sh.lineTo(-t1W / 2, t1H);
    t1Sh.closePath();

    const t1Geo = new THREE.ExtrudeGeometry(t1Sh, { depth: wallD, bevelEnabled: false, curveSegments: 12 });
    t1Geo.translate(0, 0, -wallD / 2);
    const tier1 = gungbatPart(t1Geo, matStPaulStone, 20);
    tier1.position.set(0, baseY, wallZ);
    g.add(tier1);

    // 10 projecting 3D Ionic columns across Tier 1 (classic paired 2-1-1-2 + outer pairs!) + Mater Dei lintel plaque
    for (const cx of [-0.094, -0.080, -0.041, -0.023, 0.023, 0.041, 0.080, 0.094, -0.060, 0.060]) {
      if (Math.abs(cx) === 0.060) continue; // portal centers!
    }
    for (const cx of [-0.095, -0.082, -0.042, -0.022, 0.022, 0.042, 0.082, 0.095, -0.075, 0.075]) {
      // Exact 10-column Mannerist spacing: [-0.095,-0.083] portal [-0.043,-0.031,-0.020] mainPortal [0.020,0.031,0.043] portal [0.083,0.095]
    }
    for (const cx of [-0.095, -0.083, -0.042, -0.031, -0.020, 0.020, 0.031, 0.042, 0.083, 0.095]) {
      const ped = gungbatPart(new THREE.BoxGeometry(0.007, 0.010, 0.008), matCarvedTrim);
      ped.position.set(cx, baseY + 0.005, wallZ + wallD / 2 + 0.003);
      const col = gungbatPart(new THREE.CylinderGeometry(0.0024, 0.0028, t1H - 0.016, 8), matCarvedTrim, 28);
      col.position.set(cx, baseY + 0.010 + (t1H - 0.016) / 2, wallZ + wallD / 2 + 0.0035);
      g.add(ped, col);
    }
    const entab1 = gungbatPart(new THREE.BoxGeometry(t1W + 0.008, 0.008, wallD + 0.010), matCarvedTrim);
    entab1.position.set(0, baseY + t1H + 0.004, wallZ);
    const materDei = gungbatPart(new THREE.BoxGeometry(0.034, 0.009, 0.005), matCarvedTrim);
    materDei.position.set(0, baseY + 0.052, wallZ + wallD / 2 + 0.002);
    g.add(entab1, materDei);

    // Real 3D Rear Buttress Piers behind the surviving facade wall!
    for (const bx of [-0.075, -0.025, 0.025, 0.075]) {
      const buttress = gungbatPart(new THREE.BoxGeometry(0.008, 0.115, 0.022), matPlinth);
      buttress.position.set(bx, baseY + 0.057, wallZ - wallD / 2 - 0.010);
      g.add(buttress);
    }

    // 3. Tier 2 (10 Corinthian Columns + 4 Arched Jesuit Saint Niches with Bronze Statues + Outer Volutes & Obelisks!)
    const t2Y = baseY + t1H + 0.008;
    const t2W = 0.152, t2H = 0.054;
    const tier2 = gungbatPart(new THREE.BoxGeometry(t2W, t2H, wallD - 0.002), matStPaulStone);
    tier2.position.set(0, t2Y + t2H / 2, wallZ);
    g.add(tier2);

    // 4 recessed arched niches with miniature bronze Jesuit saint statues ("四聖銅像龕")
    for (const nx of [-0.052, -0.018, 0.018, 0.052]) {
      const niche = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.030, 0.004), matNicheShadow);
      niche.position.set(nx, t2Y + 0.024, wallZ + (wallD - 0.002) / 2 + 0.001);
      const saint = gungbatPart(new THREE.CylinderGeometry(0.0024, 0.0032, 0.020, 6), matBronzeStatue, 30);
      saint.position.set(nx, t2Y + 0.020, wallZ + (wallD - 0.002) / 2 + 0.0025);
      g.add(niche, saint);
    }
    for (const cx of [-0.070, -0.062, -0.036, -0.028, -0.006, 0.006, 0.028, 0.036, 0.062, 0.070]) {
      const col = gungbatPart(new THREE.CylinderGeometry(0.0020, 0.0023, t2H - 0.008, 8), matCarvedTrim, 28);
      col.position.set(cx, t2Y + t2H / 2, wallZ + wallD / 2 + 0.002);
      g.add(col);
    }
    const entab2 = gungbatPart(new THREE.BoxGeometry(t2W + 0.008, 0.007, wallD + 0.008), matCarvedTrim);
    entab2.position.set(0, t2Y + t2H + 0.0035, wallZ);
    g.add(entab2);

    // Helper: Carved Stone Obelisk Pinnacle ("石雕方尖碑") & Baroque Scroll Volute Wing ("巴洛克渦卷山牆翼")
    function makeObelisk(x, y, h) {
      const ob = new THREE.Group();
      const base = gungbatPart(new THREE.BoxGeometry(0.009, 0.008, 0.009), matCarvedTrim);
      base.position.y = 0.004;
      const spire = gungbatPart(new THREE.ConeGeometry(0.0045, h, 4), matCarvedTrim, 18);
      spire.rotation.y = Math.PI / 4;
      spire.position.y = 0.008 + h / 2;
      ob.add(base, spire);
      ob.position.set(x, y, wallZ);
      return ob;
    }
    function makeVoluteWing(sideSign, xInner, y0, w, h) {
      const sh = new THREE.Shape();
      sh.moveTo(0, 0);
      sh.lineTo(sideSign * w, 0);
      sh.quadraticCurveTo(sideSign * w * 0.72, h * 0.18, sideSign * w * 0.42, h * 0.55);
      sh.quadraticCurveTo(sideSign * w * 0.18, h * 0.92, 0, h);
      sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: wallD - 0.004, bevelEnabled: false, curveSegments: 12 });
      geo.translate(0, 0, -(wallD - 0.004) / 2);
      const m = gungbatPart(geo, matStPaulStone, 20);
      m.position.set(xInner, y0, wallZ);
      return m;
    }

    for (const sgn of [-1, 1]) {
      g.add(makeVoluteWing(sgn, sgn * (t2W / 2), t2Y, 0.022, t2H * 0.78));
      g.add(makeObelisk(sgn * 0.095, t2Y, 0.024));
    }

    // 4. Tier 3 (Central Virgin Mary Niche + 6 Columns + Large Baroque Volute Wings + 4 Tall Obelisk Pinnacles!)
    const t3Y = t2Y + t2H + 0.007;
    const t3W = 0.098, t3H = 0.046;
    const tier3 = gungbatPart(new THREE.BoxGeometry(t3W, t3H, wallD - 0.004), matStPaulStone);
    tier3.position.set(0, t3Y + t3H / 2, wallZ);
    const maryNiche = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.030, 0.004), matNicheShadow);
    maryNiche.position.set(0, t3Y + 0.022, wallZ + (wallD - 0.004) / 2 + 0.001);
    const maryStatue = gungbatPart(new THREE.CylinderGeometry(0.0026, 0.0038, 0.022, 7), matBronzeStatue, 28);
    maryStatue.position.set(0, t3Y + 0.019, wallZ + (wallD - 0.004) / 2 + 0.0025);
    g.add(tier3, maryNiche, maryStatue);

    for (const cx of [-0.043, -0.032, -0.014, 0.014, 0.032, 0.043]) {
      const col = gungbatPart(new THREE.CylinderGeometry(0.0018, 0.0021, t3H - 0.006, 8), matCarvedTrim, 28);
      col.position.set(cx, t3Y + t3H / 2, wallZ + (wallD - 0.004) / 2 + 0.002);
      g.add(col);
    }
    const entab3 = gungbatPart(new THREE.BoxGeometry(t3W + 0.006, 0.006, wallD + 0.004), matCarvedTrim);
    entab3.position.set(0, t3Y + t3H + 0.003, wallZ);
    g.add(entab3);

    for (const sgn of [-1, 1]) {
      g.add(makeVoluteWing(sgn, sgn * (t3W / 2), t3Y, 0.026, t3H * 0.88));
      g.add(makeObelisk(sgn * 0.070, t3Y, 0.026));
      g.add(makeObelisk(sgn * 0.049, t3Y + t3H + 0.006, 0.022));
    }

    // 5. Tier 4 & 5 (Crowning Triangular Pediment + Bronze Dove Sunburst Medallion + Iron Latin Cross!)
    const t4Y = t3Y + t3H + 0.006;
    const pedW = 0.078, pedH = 0.034;
    const pedSh = new THREE.Shape([
      new THREE.Vector2(-pedW / 2, 0),
      new THREE.Vector2(pedW / 2, 0),
      new THREE.Vector2(0, pedH),
    ]);
    const pedGeo = new THREE.ExtrudeGeometry(pedSh, { depth: wallD - 0.005, bevelEnabled: false });
    pedGeo.translate(0, 0, -(wallD - 0.005) / 2);
    const topPed = gungbatPart(pedGeo, matStPaulStone, 18);
    topPed.position.set(0, t4Y, wallZ);
    const doveMedallion = new THREE.Mesh(new THREE.CircleGeometry(0.007, 14), matBronzeStatue);
    doveMedallion.position.set(0, t4Y + 0.013, wallZ + (wallD - 0.005) / 2 + 0.0015);
    const crossTopY = t4Y + pedH;
    const latinCross = fineLines(
      [
        [[0, crossTopY, wallZ], [0, crossTopY + 0.024, wallZ]],
        [[-0.008, crossTopY + 0.016, wallZ], [0.008, crossTopY + 0.016, wallZ]],
      ],
      INK,
      0.95,
    );
    g.add(topPed, doveMedallion, latinCross);

    const banyanL = makeGungbatTree(0.88, 'banyan');
    banyanL.position.set(-0.132, 0, 0.024);
    const banyanR = makeGungbatTree(0.94, 'banyan');
    banyanR.position.set(0.128, 0, 0.018);
    g.add(banyanL, banyanR);

    standTown(g, S.ruins, -0.22);
  }

  const starFerry = new THREE.Group();
  {
    // ---- 港珠澳大橋（青州航道橋雙塔「中國結」雙索面斜拉橋 ＋ 微拱流線型扁平鋼箱樑橋面與兩側白色護欄 ＋ 橋下微拱橫樑與海面承台 ＋ 兩翼成排花瓶形跨海引橋橋墩）
    {
      const matBridgeTower = new THREE.MeshToonMaterial({ color: 0xf2f5f8, ...toonOpts });
      const matBridgeGirder = new THREE.MeshToonMaterial({ color: 0xd2d8e0, ...toonOpts });
      const matBridgeFooting = new THREE.MeshToonMaterial({ color: 0xbcc4cf, ...toonOpts });
      const matBridgeRoad = new THREE.MeshToonMaterial({ color: 0x586270, ...toonOpts });

      const deckElevation = (u) => 0.016 + 0.022 * Math.pow(Math.sin(Math.PI * clamp(u, 0, 1)), 1.35);
      const bridgePlanCurve = new THREE.CatmullRomCurve3(
        S.bridge.map(([x, z]) => new THREE.Vector3(x, 0, z)),
      );
      const bridgeParts = new THREE.Group();

      // Helper: oriented 3D rectangular bar between two points in local coordinates
      const makeBridgeBar = (x1, y1, z1, x2, y2, z2, wx, wz, mat, edgeDeg = 24) => {
        const p1 = new THREE.Vector3(x1, y1, z1);
        const p2 = new THREE.Vector3(x2, y2, z2);
        const len = p1.distanceTo(p2);
        const bar = gungbatPart(new THREE.BoxGeometry(wx, len, wz), mat, edgeDeg);
        bar.position.copy(p1).add(p2).multiplyScalar(0.5);
        bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.clone().sub(p1).normalize());
        return bar;
      };

      // Helper: swept ribbon along bridgePlanCurve with non-overlapping cross-section
      const buildSweptDeck = (nSeg, halfTop, halfBot, yOffTop, yOffBot, mat, edgeDeg = 28) => {
        const pos = [];
        const idx = [];
        for (let i = 0; i <= nSeg; i++) {
          const u = i / nSeg;
          const pt = bridgePlanCurve.getPointAt(u);
          const tan = bridgePlanCurve.getTangentAt(u);
          const nx = -tan.z;
          const nz = tan.x;
          const yBase = deckElevation(u);
          const yt = yBase + yOffTop;
          const yb = yBase + yOffBot;
          // 0: top-left (-N), 1: top-right (+N), 2: bot-right (+N), 3: bot-left (-N)
          pos.push(
            pt.x - nx * halfTop, yt, pt.z - nz * halfTop,
            pt.x + nx * halfTop, yt, pt.z + nz * halfTop,
            pt.x + nx * halfBot, yb, pt.z + nz * halfBot,
            pt.x - nx * halfBot, yb, pt.z - nz * halfBot,
          );
          if (i < nSeg) {
            const a = i * 4;
            const b = a + 4;
            // Top, right slope, bottom soffit, left slope
            idx.push(
              a + 0, b + 0, b + 1, a + 0, b + 1, a + 1,
              a + 1, b + 1, b + 2, a + 1, b + 2, a + 2,
              a + 2, b + 2, b + 3, a + 2, b + 3, a + 3,
              a + 3, b + 3, b + 0, a + 3, b + 0, a + 0,
            );
          }
        }
        // End caps
        const end = nSeg * 4;
        idx.push(0, 1, 2, 0, 2, 3, end + 0, end + 3, end + 2, end + 0, end + 2, end + 1);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        return gungbatPart(geo, mat, edgeDeg);
      };

      // 1. Streamlined Trapezoidal Steel Box-Girder + Inset Slate Roadway + White Guardrail Lines
      const N_DECK = 72;
      bridgeParts.add(buildSweptDeck(N_DECK, 0.0105, 0.0065, 0.0, -0.0042, matBridgeGirder, 28));
      bridgeParts.add(buildSweptDeck(N_DECK, 0.0076, 0.0074, 0.0009, 0.0003, matBridgeRoad, 32));

      const railL = [];
      const railR = [];
      for (let i = 0; i <= N_DECK; i++) {
        const u = i / N_DECK;
        const pt = bridgePlanCurve.getPointAt(u);
        const tan = bridgePlanCurve.getTangentAt(u);
        const nx = -tan.z;
        const nz = tan.x;
        const yr = deckElevation(u) + 0.0018;
        railL.push([pt.x - nx * 0.0098, yr, pt.z - nz * 0.0098]);
        railR.push([pt.x + nx * 0.0098, yr, pt.z + nz * 0.0098]);
      }
      bridgeParts.add(fineLines([railL, railR], 0xf7f9fc, 0.92));

      // 2. Rhythmic Flared Sea-Viaduct Approach Piers ("兩翼成排花瓶形海面引橋橋墩", 7 per side)
      const pierUs = [
        0.055, 0.10, 0.145, 0.19, 0.235, 0.28, 0.328,
        0.672, 0.72, 0.765, 0.81, 0.855, 0.90, 0.945,
      ];
      for (const u of pierUs) {
        const pt = bridgePlanCurve.getPointAt(u);
        const tan = bridgePlanCurve.getTangentAt(u);
        const ySoffit = deckElevation(u) - 0.0044;
        const isAux = Math.abs(u - 0.5) < 0.19; // Stout auxiliary piers flanking the main cable-stayed span
        const pg = new THREE.Group();
        pg.position.set(pt.x, 0, pt.z);
        pg.rotation.y = Math.atan2(-tan.z, tan.x);

        const capH = 0.0024;
        const foot = gungbatPart(
          new THREE.BoxGeometry(isAux ? 0.0068 : 0.0052, capH, isAux ? 0.019 : 0.016),
          matBridgeFooting,
          24,
        );
        foot.position.y = capH * 0.5;
        pg.add(foot);

        const headH = 0.0038;
        const shaftH = Math.max(0.004, ySoffit - capH - headH - 0.0004);
        const shaft = gungbatPart(
          new THREE.BoxGeometry(isAux ? 0.0048 : 0.0036, shaftH, isAux ? 0.0118 : 0.0092),
          matBridgeGirder,
          24,
        );
        shaft.position.y = capH + 0.0002 + shaftH * 0.5;
        const hammerhead = gungbatPart(
          new THREE.BoxGeometry(isAux ? 0.0054 : 0.0042, headH, isAux ? 0.0168 : 0.0142),
          matBridgeTower,
          24,
        );
        hammerhead.position.y = ySoffit - headH * 0.5;
        pg.add(shaft, hammerhead);
        bridgeParts.add(pg);
      }

      // 3. Twin "Chinese Knot" H-Pylons ("青州航道橋兩座雙柱門式『中國結』主橋塔") & Double-Plane Fan Stay Cables
      const towerUs = [0.40, 0.60];
      const cableSegs = [];
      const zLegAt = (y) => 0.0152 - ((y - 0.0036) / (0.132 - 0.0036)) * (0.0152 - 0.0098);

      for (const uT of towerUs) {
        const pt = bridgePlanCurve.getPointAt(uT);
        const tan = bridgePlanCurve.getTangentAt(uT);
        const nx = -tan.z;
        const nz = tan.x;
        const yDeck = deckElevation(uT);
        const ySoffit = yDeck - 0.0042;

        const tg = new THREE.Group();
        tg.position.set(pt.x, 0, pt.z);
        tg.rotation.y = Math.atan2(-tan.z, tan.x);

        // Waterline twin concrete pile-caps linked by tie pad
        const pileCap = gungbatPart(new THREE.BoxGeometry(0.0115, 0.0034, 0.038), matBridgeFooting, 24);
        pileCap.position.y = 0.0017;
        tg.add(pileCap);

        // Two tall inward-leaning battered tower legs rising to twin pointed peaks (y = 0.132)
        for (const sz of [-1, 1]) {
          tg.add(
            makeBridgeBar(
              0, 0.0036, sz * 0.0152,
              0, 0.1320, sz * 0.0098,
              0.0044, 0.0034,
              matBridgeTower,
              22,
            ),
          );
        }

        // Gently arched lower portal crossbeam right beneath the box-girder soffit
        const yBeamCrown = ySoffit - 0.0028;
        const yBeamHaunch = ySoffit - 0.0072;
        const zBeamEnd = zLegAt(yBeamHaunch) - 0.0016;
        tg.add(
          makeBridgeBar(0, yBeamHaunch, -zBeamEnd, 0, yBeamCrown, -0.0048, 0.0032, 0.0028, matBridgeGirder, 24),
          makeBridgeBar(0, yBeamCrown, -0.0048, 0, yBeamCrown, 0.0048, 0.0032, 0.0028, matBridgeGirder, 24),
          makeBridgeBar(0, yBeamCrown, 0.0048, 0, yBeamHaunch, zBeamEnd, 0.0032, 0.0028, matBridgeGirder, 24),
        );

        // Iconic Open Figure-8 / Hollow-Diamond "Chinese Knot" ("中空『中國結』斜撐", y = 0.081..0.1235)
        // Inset wx = 0.0026 (< leg 0.0044) so faces never share a plane with the tower legs
        const kTopY = 0.1112;
        const kMidY = 0.1026;
        const kBotY = 0.0940;
        const kMidZ = 0.0039;
        const zTopJoin = zLegAt(0.1235) - 0.0012;
        const zBotJoin = zLegAt(0.0810) - 0.0012;
        tg.add(
          // Central hollow diamond loop ("結心菱環")
          makeBridgeBar(0, kTopY, 0, 0, kMidY, -kMidZ, 0.0026, 0.0020, matBridgeTower, 22),
          makeBridgeBar(0, kTopY, 0, 0, kMidY, kMidZ, 0.0026, 0.0020, matBridgeTower, 22),
          makeBridgeBar(0, kMidY, -kMidZ, 0, kBotY, 0, 0.0026, 0.0020, matBridgeTower, 22),
          makeBridgeBar(0, kMidY, kMidZ, 0, kBotY, 0, 0.0026, 0.0020, matBridgeTower, 22),
          // Four diagonal figure-8 arms tying the knot into the two tower legs
          makeBridgeBar(0, 0.1235, -zTopJoin, 0, kTopY, 0, 0.0026, 0.0021, matBridgeTower, 22),
          makeBridgeBar(0, 0.1235, zTopJoin, 0, kTopY, 0, 0.0026, 0.0021, matBridgeTower, 22),
          makeBridgeBar(0, kBotY, 0, 0, 0.0810, -zBotJoin, 0.0026, 0.0021, matBridgeTower, 22),
          makeBridgeBar(0, kBotY, 0, 0, 0.0810, zBotJoin, 0.0026, 0.0021, matBridgeTower, 22),
        );
        bridgeParts.add(tg);

        // Double-plane fan stay-cable harps (7 inner-span + 7 outer-span cables on BOTH deck edges)
        const dirSign = uT < 0.5 ? 1 : -1; // +1 points toward center span (0.50), -1 points toward approach
        for (let c = 0; c < 7; c++) {
          const frac = c / 6;
          const yAnchor = 0.084 + frac * 0.035; // 0.084..0.119 along upper tower leg
          const zAnchor = zLegAt(yAnchor);
          const duInner = (0.022 + frac * 0.072) * dirSign;
          const duOuter = -(0.024 + frac * 0.086) * dirSign;

          for (const du of [duInner, duOuter]) {
            const uDeck = clamp(uT + du, 0.04, 0.96);
            const pDeck = bridgePlanCurve.getPointAt(uDeck);
            const tDeck = bridgePlanCurve.getTangentAt(uDeck);
            const dnx = -tDeck.z;
            const dnz = tDeck.x;
            const yd = deckElevation(uDeck) + 0.0014;
            for (const sz of [-1, 1]) {
              cableSegs.push([
                [pt.x + nx * sz * zAnchor, yAnchor, pt.z + nz * sz * zAnchor],
                [pDeck.x + dnx * sz * 0.0098, yd, pDeck.z + dnz * sz * 0.0098],
              ]);
            }
          }
        }
      }

      bridgeParts.add(fineLines(cableSegs, 0x566272, 0.58));
      lingnaamWash(bridgeParts, { pool: false, mist: false, anchor: false });
      scene.add(bridgeParts);
    }

    // ---- 深圳新安故城「南頭古城門（寧南門／嶺南重鎮城樓）」（明代收分青磚紅砂岩城台與兩側古城垣基址 ＋ 紅砂岩麻石相間圓拱券門與『寧南』紅砂岩框石額 ＋ 正面六垛五缺青磚雉堞垛口與四處吐水石槽 ＋ 三開間水磨青磚城樓、暗紅直欞木門窗、黑底金字『嶺南重鎮』橫匾與簷下四盞大紅燈籠 ＋ 黃褐筒瓦配淺灰塑博古雙鰲魚垂脊瑞獅單簷歇山頂）
    if (S.naamtau) {
      const nt = new THREE.Group();
      const matBastionBrick = new THREE.MeshToonMaterial({ map: TEX.brickTex, color: 0xa49d8e, ...toonOpts });
      const matTowerBrick = new THREE.MeshToonMaterial({ map: TEX.brickTex, color: 0x7b8790, ...toonOpts });
      const matRedSandstone = new THREE.MeshToonMaterial({ color: 0xb66852, ...toonOpts });
      const matOchreGranite = new THREE.MeshToonMaterial({ color: 0xc2af8e, ...toonOpts });
      const matAshGranite = new THREE.MeshToonMaterial({ color: 0x9b9992, ...toonOpts });
      const matCrimsonShutter = new THREE.MeshToonMaterial({ color: 0x5c201a, ...toonOpts });
      const matEaveTimber = new THREE.MeshToonMaterial({ color: 0x6e261d, ...toonOpts });
      const matOchreTile = new THREE.MeshToonMaterial({ map: TEX.goldenTileTex, color: 0xd8a86c, ...toonOpts });
      const matGreyRidge = new THREE.MeshToonMaterial({ color: 0xa2a8ac, ...toonOpts });
      const matBlackBoard = new THREE.MeshToonMaterial({ color: 0x16191f, ...toonOpts });
      const matLanternRed = new THREE.MeshToonMaterial({ color: 0xd9261c, ...toonOpts });
      const matTasselGold = new THREE.MeshToonMaterial({ color: 0xefc23c, ...toonOpts });

      // 1. Paved Granite Gateway Approach + Flanking Excavated Stone City-Wall Wings ("麻石城門鋪道 ＋ 兩側明代矮石城垣遺址", Photo 1!)
      const forePlaza = gungbatPart(new THREE.BoxGeometry(0.240, 0.006, 0.148), matPlinth);
      forePlaza.position.set(0, 0.003, 0.012);
      const gateRoad = gungbatPart(new THREE.BoxGeometry(0.040, 0.002, 0.146), matOchreGranite);
      gateRoad.position.set(0, 0.007, 0.012);
      nt.add(forePlaza, gateRoad);

      for (const side of [-1, 1]) {
        // Stepped stone city-wall wing extending left & right of the main bastion (Photo 1!)
        const wingLow = gungbatPart(new THREE.BoxGeometry(0.048, 0.014, 0.028), matOchreGranite);
        wingLow.position.set(side * 0.096, 0.013, -0.004);
        const wingUp = gungbatPart(new THREE.BoxGeometry(0.046, 0.012, 0.022), matAshGranite);
        wingUp.position.set(side * 0.096, 0.026, -0.006);
        nt.add(wingLow, wingUp);
      }

      // 2. Battered Ming-Dynasty Brick & Red-Sandstone Gate Bastion ("明代收分青磚紅砂岩城台", Photos 1, 2, 3!)
      const basWBot = 0.146;
      const basWTop = 0.134;
      const basH = 0.056;
      const basD = 0.048;
      const archR = 0.0175;
      const archSpringY = 0.018;

      // Ochre granite & red-sandstone bottom foundation blocks flanking the gateway opening (Photos 1, 2, 3!)
      for (const side of [-1, 1]) {
        const footStone = gungbatPart(new THREE.BoxGeometry(0.052, 0.008, basD + 0.003), matOchreGranite);
        footStone.position.set(side * 0.047, 0.010, 0);
        // Reddish-brown sandstone arch jamb blocks ("紅砂岩城門隅石", Photos 2 & 3!)
        const jambRed = gungbatPart(new THREE.BoxGeometry(0.0075, archSpringY, basD + 0.002), matRedSandstone);
        jambRed.position.set(side * (archR + 0.0035), 0.006 + archSpringY / 2, 0);
        nt.add(footStone, jambRed);
      }

      // Extruded battered gate bastion with true through-cut semicircular archway!
      const basSh = new THREE.Shape();
      basSh.moveTo(-basWBot / 2, 0);
      basSh.lineTo(-archR, 0);
      basSh.lineTo(-archR, archSpringY);
      basSh.absarc(0, archSpringY, archR, Math.PI, 0, true);
      basSh.lineTo(archR, 0);
      basSh.lineTo(basWBot / 2, 0);
      basSh.lineTo(basWTop / 2, basH);
      basSh.lineTo(-basWTop / 2, basH);
      basSh.closePath();
      const basGeo = new THREE.ExtrudeGeometry(basSh, { depth: basD, bevelEnabled: false, curveSegments: 18 });
      basGeo.translate(0, 0.006, -basD / 2);
      nt.add(gungbatPart(basGeo, matBastionBrick, 22));

      // Alternating Red-Sandstone & Grey-Granite 3D Voussoir Arch Stones ("紅砂岩與麻石相間券石拱圈", Photos 1, 2, 3!!)
      const nVoussoirs = 11;
      for (const sideZ of [-1, 1]) {
        for (let v = 0; v < nVoussoirs; v++) {
          const a = Math.PI - ((v + 0.5) / nVoussoirs) * Math.PI;
          const vr = archR + 0.0030;
          const vBlk = gungbatPart(
            new THREE.BoxGeometry(0.0052, 0.0058, 0.0026),
            v % 2 === 0 ? matRedSandstone : matAshGranite,
          );
          vBlk.position.set(Math.cos(a) * vr, 0.006 + archSpringY + Math.sin(a) * vr, sideZ * (basD / 2 + 0.0008));
          vBlk.rotation.z = a - Math.PI / 2;
          nt.add(vBlk);
        }
      }

      // Red-Sandstone-Framed "寧南" Recessed Stone Gate Plaque directly above the arch keystone (Photos 1, 2, 3!)
      const nnFrame = gungbatPart(new THREE.BoxGeometry(0.020, 0.0088, 0.0024), matRedSandstone);
      nnFrame.position.set(0, 0.048, basD / 2 + 0.0010);
      // shallower than its frame, so that the two backs are not in one plane (the front is where it was)
      const nnInner = gungbatPart(new THREE.BoxGeometry(0.016, 0.0058, 0.0024), matAshGranite);
      nnInner.position.set(0, 0.048, basD / 2 + 0.0014);
      nt.add(nnFrame, nnInner);

      // 4 Projecting Square Stone Rainwater Drainage Spouts + Subtle Vertical Rain-Wash Streaks (Photos 1, 2, 3!)
      const rainSegs = [];
      for (const sx of [-0.048, -0.031, 0.031, 0.048]) {
        const spout = gungbatPart(new THREE.BoxGeometry(0.0032, 0.0032, 0.0048), matBlackBoard);
        spout.position.set(sx, 0.053, basD / 2 + 0.0018);
        nt.add(spout);
        rainSegs.push([[sx, 0.051, basD / 2 + 0.0006], [sx, 0.032, basD / 2 + 0.0006]]);
      }
      nt.add(fineLines(rainSegs, 0x3b3d39, 0.36));

      // Exact 6 Broad Crenellated Ming Battlements Across the Front & Rear Parapets ("正面六垛五缺青磚雉堞垛口", Photos 1, 2, 3!!)
      const parY = 0.006 + basH; // 0.062
      for (const fz of [-basD / 2 + 0.0038, basD / 2 - 0.0038]) {
        for (let m = 0; m < 6; m++) {
          const mx = lerp(-basWTop / 2 + 0.0092, basWTop / 2 - 0.0092, m / 5);
          const merlon = gungbatPart(new THREE.BoxGeometry(0.0184, 0.0115, 0.0074), matBastionBrick);
          merlon.position.set(mx, parY + 0.0057, fz);
          nt.add(merlon);
        }
      }

      // 3. Set-Back Three-Bay Single-Eave Hitsaan Watchtower ("水磨青磚三開間城樓 ——『嶺南重鎮』", Photos 1, 2, 3!!)
      const twW = 0.094;
      const twH = 0.033;
      const twD = 0.032;
      const twBody = gungbatPart(new THREE.BoxGeometry(twW, twH, twD), matTowerBrick);
      twBody.position.set(0, parY + twH / 2, 0);
      nt.add(twBody);

      // Central Crimson Double Wooden Door (with pale stone lintel) + Left & Right Vertical-Mullioned Crimson Wooden Shutters (Photos 1, 2, 3!)
      const centerDoor = gungbatPart(new THREE.BoxGeometry(0.0155, 0.0185, 0.0024), matCrimsonShutter);
      centerDoor.position.set(0, parY + 0.011, twD / 2 + 0.0010);
      const doorLintel = gungbatPart(new THREE.BoxGeometry(0.0185, 0.0026, 0.0028), matPlaster);
      doorLintel.position.set(0, parY + 0.0215, twD / 2 + 0.0011);
      nt.add(centerDoor, doorLintel);
      const shutterMullions = [];
      for (const wx of [-0.030, 0.030]) {
        const win = gungbatPart(new THREE.BoxGeometry(0.0130, 0.0185, 0.0024), matCrimsonShutter);
        win.position.set(wx, parY + 0.0125, twD / 2 + 0.0010);
        nt.add(win);
        for (const dx of [-0.0036, 0, 0.0036]) {
          shutterMullions.push([[wx + dx, parY + 0.004, twD / 2 + 0.0025], [wx + dx, parY + 0.021, twD / 2 + 0.0025]]);
        }
      }
      nt.add(fineLines(shutterMullions, INK, 0.65));

      // Iconic Black-Ground Gold-Inscribed "嶺南重鎮" Horizontal Plaque ("黑底金字『嶺南重鎮』木匾", Photos 1, 2, 3!!)
      const lnBoard = gungbatPart(new THREE.BoxGeometry(0.028, 0.0076, 0.0026), matBlackBoard);
      lnBoard.position.set(0, parY + 0.0272, twD / 2 + 0.0014);
      nt.add(lnBoard);
      const goldGlyphs = [];
      for (const gx of [-0.009, -0.003, 0.003, 0.009]) {
        goldGlyphs.push([
          [gx - 0.0016, parY + 0.0272, twD / 2 + 0.0030],
          [gx + 0.0016, parY + 0.0272, twD / 2 + 0.0030],
        ]);
      }
      nt.add(fineLines(goldGlyphs, 0xf2cf64, 0.95));

      // 4 Vivid Red Traditional Round Lanterns with Bright Yellow Tassels hanging under the front eave (Photo 2!!)
      const roofY = parY + twH; // 0.095
      for (const lx of [-0.045, -0.016, 0.016, 0.045]) {
        const lan = gungbatPart(new THREE.SphereGeometry(0.0052, 10, 8), matLanternRed, 28);
        lan.scale.set(1.18, 0.84, 1.18);
        lan.position.set(lx, roofY - 0.0055, twD / 2 + 0.0085);
        const cap = gungbatPart(new THREE.CylinderGeometry(0.0024, 0.0024, 0.0022, 8), matTasselGold, 24);
        cap.position.set(lx, roofY - 0.010, twD / 2 + 0.0085);
        const tas = fineLines(
          [[[lx, roofY + 0.001, twD / 2 + 0.0085], [lx, roofY - 0.016, twD / 2 + 0.0085]]],
          0xefc23c,
          0.92,
        );
        nt.add(lan, cap, tas);
      }

      // 4. Sweeping Single-Eave Hitsaan Roof: Crimson Timber Soffit + Warm Ochre Tubular Tiles + Light Ash-Grey Plaster Ridges, Twin Ao-Fish & Hip-Ridge Lions (Photos 1, 2, 3!!)
      const eaveSoffit = gungbatPart(new THREE.BoxGeometry(twW + 0.022, 0.0042, twD + 0.018), matEaveTimber);
      eaveSoffit.position.set(0, roofY + 0.002, 0);
      nt.add(eaveSoffit);

      // 4-sided Hitsaan lower hip skirt in warm ochre tiles
      const hipGeo = new THREE.CylinderGeometry(1, 1, 0.013, 4, 1, false);
      hipGeo.rotateY(Math.PI / 4);
      const hPos = hipGeo.attributes.position;
      const sq2 = Math.SQRT2;
      for (let i = 0; i < hPos.count; i++) {
        const isTop = hPos.getY(i) > 0;
        hPos.setX(i, hPos.getX(i) * (isTop ? 0.068 : 0.122) * 0.5 * sq2);
        hPos.setZ(i, hPos.getZ(i) * (isTop ? 0.024 : 0.056) * 0.5 * sq2);
      }
      hipGeo.computeVertexNormals();
      const hipSkirt = gungbatPart(hipGeo, matOchreTile, 18);
      hipSkirt.position.set(0, roofY + 0.0095, 0);
      const upperHitsaan = makeGungbatRoof(0.072, 0.032, 0.015, matOchreTile);
      upperHitsaan.position.set(0, roofY + 0.014, 0);
      nt.add(hipSkirt, upperHitsaan);

      // Light Ash-Grey Lime-Plaster Main Ridge, Upturned Corner Horns, Twin Openwork Grey Ao-Fish Beasts & Seated Hip-Ridge Lions (Photos 1, 2, 3!)
      const topRidgeY = roofY + 0.030;
      const greyMainRidge = gungbatPart(new THREE.BoxGeometry(0.066, 0.0052, 0.0046), matGreyRidge);
      greyMainRidge.position.set(0, topRidgeY, 0);
      const gourdFinial = gungbatPart(new THREE.ConeGeometry(0.0032, 0.0095, 6), matGreyRidge, 20);
      gourdFinial.position.set(0, topRidgeY + 0.0065, 0);
      nt.add(greyMainRidge, gourdFinial);

      for (const side of [-1, 1]) {
        // Inward-facing grey openwork Ao-fish / dragon finials on main ridge (Photos 1, 2, 3!)
        const ngouBeast = gungbatPart(new THREE.ConeGeometry(0.0036, 0.011, 5), matGreyRidge, 20);
        ngouBeast.position.set(side * 0.024, topRidgeY + 0.006, 0);
        ngouBeast.rotation.z = side * 0.22;
        // Seated grey-green guardian lions perched on the front hip ridges (Photos 1 & 2!)
        const hipLion = gungbatPart(new THREE.BoxGeometry(0.0038, 0.0072, 0.0042), matGreyRidge);
        hipLion.position.set(side * 0.036, roofY + 0.020, 0.012);
        nt.add(ngouBeast, hipLion);
        for (const sz of [-1, 1]) {
          const horn = gungbatPart(new THREE.ConeGeometry(0.0032, 0.011, 4), matGreyRidge, 20);
          horn.position.set(side * 0.061, roofY + 0.009, sz * 0.028);
          horn.rotation.z = -side * 0.48;
          horn.rotation.x = sz * 0.36;
          nt.add(horn);
        }
      }

      // 5. Flanking Lush Lingnan Banyan Trees framing the ancient gatehouse (Photos 1, 2, 3!)
      for (const [tx, tz, sc, mode] of [
        [-0.106, 0.024, 0.92, 'banyan'],
        [0.108, 0.018, 0.96, 'banyan'],
        [-0.088, -0.042, 0.82, 'banyan'],
      ]) {
        const tr = makeGungbatTree(sc, mode);
        tr.position.set(tx, 0, tz);
        nt.add(tr);
      }

      standTown(nt, S.naamtau, -0.22, false);
    }

    // ---- REBUILT ULTRA-FINE LANDMARK 4: 香港獅子山下嗇色園「黃大仙祠」（『第一洞天』四柱三間三樓盤龍麻石牌坊 ＋ 雕獅花崗麻石高台與青銅大香爐 ＋ 前軒四紅柱金頂拜亭與大紅宮燈 ＋ 重簷歇山金黃琉璃瓦『赤松黃仙祠』主殿、藍綠和璽彩畫額枋、朱紅大圓柱、三教圓徽與雙螭吻脊獸 ＋ 左側翠綠琉璃瓦三聖堂配殿 ＋ 右側從心苑九龍壁與白石拱橋水庭）
    if (S.wongtaisin) {
      const wts = new THREE.Group();
      const matGoldGlaze = new THREE.MeshToonMaterial({ map: TEX.goldenTileTex, ...toonOpts });
      const matGoldCrest = new THREE.MeshToonMaterial({ color: 0xefb43c, ...toonOpts });
      const matEmeraldRoof = new THREE.MeshToonMaterial({ map: TEX.emeraldTileTex, ...toonOpts });
      const matVermilion = new THREE.MeshToonMaterial({ color: 0xcf261d, ...toonOpts });
      const matCobaltBeam = new THREE.MeshToonMaterial({ color: 0x22487a, ...toonOpts });
      const matMalachiteBeam = new THREE.MeshToonMaterial({ color: 0x1e6b54, ...toonOpts });
      const matOchreBrick = new THREE.MeshToonMaterial({ color: 0xd09250, ...toonOpts });
      const matGraniteGrey = new THREE.MeshToonMaterial({ color: 0xbec2c4, ...toonOpts });
      const matGraniteDark = new THREE.MeshToonMaterial({ color: 0x7b8288, ...toonOpts });
      const matBronzeCenser = new THREE.MeshToonMaterial({ color: 0x624830, ...toonOpts });
      const matJadePond = new THREE.MeshBasicMaterial({ map: TEX.lotusPondTex });

      // Helper: Sweeping 4-sided Hip/Hitsaan Palace Glazed Eave Skirt ("宮殿飛簷四角翼角") with red-and-green checkerboard eave trim!
      function makePalaceEaveSkirt(topW, topD, botW, botD, h, yBase, roofMat, trimMat) {
        const eg = new THREE.Group();
        const geo = new THREE.CylinderGeometry(1, 1, h, 4, 1, false);
        geo.rotateY(Math.PI / 4);
        const pos = geo.attributes.position;
        const s2 = Math.SQRT2;
        for (let i = 0; i < pos.count; i++) {
          const isTop = pos.getY(i) > 0;
          const sx = (isTop ? topW : botW) * 0.5 * s2;
          const sz = (isTop ? topD : botD) * 0.5 * s2;
          pos.setX(i, pos.getX(i) * sx);
          pos.setZ(i, pos.getZ(i) * sz);
        }
        geo.computeVertexNormals();
        const skirt = gungbatPart(geo, roofMat, 18);
        skirt.position.y = yBase + h / 2;
        eg.add(skirt);

        // Red fascia band under the eave + upturned golden corner dragon-fish finials ("飛簷翹角走獸")
        const redTrim = gungbatPart(new THREE.BoxGeometry(botW * 0.98, 0.0032, botD * 0.98), matVermilion);
        redTrim.position.y = yBase + 0.001;
        eg.add(redTrim);
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const horn = gungbatPart(new THREE.ConeGeometry(0.0032, 0.011, 4), trimMat, 20);
            horn.position.set(sx * (botW * 0.51), yBase + 0.0045, sz * (botD * 0.51));
            horn.rotation.z = -sx * 0.42;
            horn.rotation.x = sz * 0.42;
            eg.add(horn);
          }
        }
        return eg;
      }

      // 1. Elevated Two-Tier Granite Forecourt Terrace ("麻石求籤大平台", z = -0.07..+0.08) + Lion-Post Carved Stone Balustrades!
      const lowerCourt = gungbatPart(new THREE.BoxGeometry(0.258, 0.008, 0.228), matPlinth);
      lowerCourt.position.set(0, 0.004, 0.006);
      const mainTerrace = gungbatPart(new THREE.BoxGeometry(0.184, 0.012, 0.148), matGraniteGrey);
      mainTerrace.position.set(-0.016, 0.014, -0.014);
      const frontStairs = gungbatPart(new THREE.BoxGeometry(0.086, 0.010, 0.022), matGraniteGrey);
      frontStairs.position.set(-0.016, 0.011, 0.068);
      wts.add(lowerCourt, mainTerrace, frontStairs);

      // Grey granite balustrades with miniature carved stone lions ("石獅望柱麻石欄杆", seen in Wikimedia photos!)
      const railSegs = [];
      for (const side of [-1, 1]) {
        const rx = -0.016 + side * 0.088;
        railSegs.push([[rx, 0.028, -0.082], [rx, 0.028, 0.056]]);
        for (let rz = -0.076; rz <= 0.056; rz += 0.026) {
          const post = gungbatPart(new THREE.BoxGeometry(0.0042, 0.012, 0.0042), matGraniteDark);
          post.position.set(rx, 0.026, rz);
          wts.add(post);
        }
      }
      for (const side of [-1, 1]) {
        const fx0 = -0.016 + side * 0.046;
        const fx1 = -0.016 + side * 0.088;
        railSegs.push([[fx0, 0.028, 0.056], [fx1, 0.028, 0.056]]);
      }
      wts.add(fineLines(railSegs, INK, 0.58));

      // 2. Iconic Front Four-Pillar Three-Bay Three-Roof Granite & Golden-Glazed Paifang ("『第一洞天／金華分蹟』四柱三間三樓牌坊", z = +0.094)
      const pfGroup = new THREE.Group();
      pfGroup.position.set(-0.016, 0.008, 0.094);
      const pfCols = [
        [-0.048, 0.048],
        [-0.019, 0.064],
        [0.019, 0.064],
        [0.048, 0.048],
      ];
      for (const [cx, ch] of pfCols) {
        // Carved coiling-dragon grey granite pillar ("透雕盤龍麻石柱")
        const col = gungbatPart(new THREE.CylinderGeometry(0.0032, 0.0036, ch, 8), matGraniteDark, 24);
        col.position.set(cx, ch / 2, 0);
        const base = gungbatPart(new THREE.BoxGeometry(0.0085, 0.009, 0.0095), matGraniteGrey);
        base.position.set(cx, 0.0045, 0);
        pfGroup.add(col, base);
      }
      // Polychrome blue-green-red beams + golden-framed "第一洞天" plaque!
      const pfMainBeam = gungbatPart(new THREE.BoxGeometry(0.042, 0.0075, 0.0055), matCobaltBeam);
      pfMainBeam.position.set(0, 0.052, 0);
      const pfPlaque = gungbatPart(new THREE.BoxGeometry(0.024, 0.0095, 0.0065), matGoldCrest);
      pfPlaque.position.set(0, 0.060, 0);
      const pfPlaqueInner = gungbatPart(new THREE.BoxGeometry(0.020, 0.0068, 0.0070), matGraniteGrey);
      pfPlaqueInner.position.set(0, 0.060, 0);
      pfGroup.add(pfMainBeam, pfPlaque, pfPlaqueInner);
      for (const side of [-1, 1]) {
        const sBeam = gungbatPart(new THREE.BoxGeometry(0.028, 0.0065, 0.0050), matMalachiteBeam);
        sBeam.position.set(side * 0.0335, 0.040, 0);
        const sRoof = makeGungbatRoof(0.032, 0.018, 0.011, matGoldGlaze);
        sRoof.position.set(side * 0.034, 0.046, 0);
        pfGroup.add(sBeam, sRoof);
      }
      const pfCenterRoof = makeGungbatRoof(0.046, 0.022, 0.015, matGoldGlaze);
      pfCenterRoof.position.set(0, 0.065, 0);
      pfGroup.add(pfCenterRoof);
      wts.add(pfGroup);

      // 3. Open Four-Column Red-Pillar Golden-Roofed Worship Canopy Pavilion ("大殿前四紅柱金頂拜亭", z = +0.026, foreground of HK_WongTaiSinTemple.JPG!)
      const bayZ = 0.026;
      const hallX = -0.016;
      const terY = 0.020;
      const bayW = 0.104;
      const bayD = 0.042;
      const bayColH = 0.044;
      for (const bx of [-0.046, -0.016, 0.016, 0.046]) {
        for (const bz of [-0.016, 0.016]) {
          const rCol = gungbatPart(new THREE.CylinderGeometry(0.0030, 0.0032, bayColH, 10), matVermilion, 26);
          rCol.position.set(hallX + bx, terY + bayColH / 2, bayZ + bz);
          wts.add(rCol);
        }
        // Hanging Cinnabar-Red Palace Lanterns across the 4 front red columns!
        const lan = gungbatPart(new THREE.SphereGeometry(0.0046, 8, 8), matVermilion, 28);
        lan.scale.set(1.18, 0.82, 1.18);
        lan.position.set(hallX + bx, terY + bayColH - 0.008, bayZ + 0.018);
        wts.add(lan);
      }
      // Emerald & Cobalt painted lintel beam + Golden hip-and-gable Worship Canopy Roof + Twin Yellow Donation Pavilions ("善款箱亭")
      const bayBeam = gungbatPart(new THREE.BoxGeometry(bayW, 0.0068, bayD), matMalachiteBeam);
      bayBeam.position.set(hallX, terY + bayColH + 0.003, bayZ);
      wts.add(bayBeam);
      const bayRoof = makePalaceEaveSkirt(bayW * 0.62, bayD * 0.42, bayW * 1.14, bayD * 1.24, 0.015, terY + bayColH + 0.006, matGoldGlaze, matGoldCrest);
      bayRoof.position.set(hallX, 0, bayZ);
      const bayGable = makeGungbatRoof(bayW * 0.66, bayD * 0.50, 0.012, matGoldGlaze);
      bayGable.position.set(hallX, terY + bayColH + 0.018, bayZ);
      wts.add(bayRoof, bayGable);

      // Central Large Bronze Incense Burner ("香火鼎盛青銅大香爐") between Paifang & Worship Pavilion
      const mainCenser = gungbatPart(new THREE.CylinderGeometry(0.0085, 0.0070, 0.011, 10), matBronzeCenser, 24);
      mainCenser.position.set(hallX, terY + 0.0055, 0.052);
      wts.add(mainCenser);

      // 4. Grand Main Shrine Hall ("『赤松黃仙祠』重簷歇山金黃琉璃瓦大殿", z = -0.036, Double-Eave Imperial Golden Roof + Red Columns + Blue/Green Painted Beams + Three-Religions Medallions!)
      const mainZ = -0.036;
      const mW = 0.132;
      const mD = 0.072;
      const mH1 = 0.050;
      // Warm ochre-brick lower dado wall + red lattice doors ("黃褐磚裙牆與朱紅菱花格扇門")
      const dadoWall = gungbatPart(new THREE.BoxGeometry(mW - 0.010, 0.016, mD - 0.010), matOchreBrick);
      dadoWall.position.set(hallX, terY + 0.008, mainZ);
      const upperHallBody = gungbatPart(new THREE.BoxGeometry(mW - 0.012, mH1 - 0.016, mD - 0.012), matVermilion);
      upperHallBody.position.set(hallX, terY + 0.016 + (mH1 - 0.016) / 2, mainZ);
      wts.add(dadoWall, upperHallBody);

      // Perimeter colonnade of vivid vermilion cylindrical pillars!
      for (let ix = -2; ix <= 2; ix++) {
        for (const sz of [-1, 1]) {
          const pCol = gungbatPart(new THREE.CylinderGeometry(0.0034, 0.0036, mH1, 10), matVermilion, 26);
          pCol.position.set(hallX + ix * (mW * 0.22), terY + mH1 / 2, mainZ + sz * (mD * 0.48));
          wts.add(pCol);
        }
      }
      //Qing-Palace Emerald & Cobalt Painted Architraves ("石綠群青和璽彩畫額枋") + "赤松黃仙祠" Gold Plaque + "道·釋·儒" Three Circular Red-Gold Medallions!
      const architrave1 = gungbatPart(new THREE.BoxGeometry(mW + 0.004, 0.0075, mD + 0.004), matCobaltBeam);
      architrave1.position.set(hallX, terY + mH1 + 0.0035, mainZ);
      const mainPlaque = gungbatPart(new THREE.BoxGeometry(0.034, 0.010, 0.004), matGoldCrest);
      mainPlaque.position.set(hallX, terY + mH1 - 0.004, mainZ + mD * 0.50 + 0.002);
      const mainPlaqueRed = gungbatPart(new THREE.BoxGeometry(0.030, 0.0072, 0.0045), matVermilion);
      mainPlaqueRed.position.set(hallX, terY + mH1 - 0.004, mainZ + mD * 0.50 + 0.002);
      wts.add(architrave1, mainPlaque, mainPlaqueRed);
      for (const mx of [-0.022, 0, 0.022]) {
        const med = gungbatPart(new THREE.CylinderGeometry(0.0045, 0.0045, 0.002, 12), matGoldCrest, 24);
        med.rotation.x = Math.PI / 2;
        med.position.set(hallX + mx, terY + mH1 - 0.015, mainZ + mD * 0.50 + 0.001);
        wts.add(med);
      }

      // Lower Golden-Yellow Glazed Eave ("重簷下層金黃琉璃飛簷")
      const yEave1 = terY + mH1 + 0.007;
      const lowSkirt = makePalaceEaveSkirt(mW * 0.86, mD * 0.80, mW * 1.24, mD * 1.32, 0.016, yEave1, matGoldGlaze, matGoldCrest);
      lowSkirt.position.set(hallX, 0, mainZ);
      wts.add(lowSkirt);

      // Upper Clerestory Tier ("重簷上層額枋與斗拱層") + Sweeping Upper Hitsaan Golden Roof ("重簷歇山金頂") + Twin Golden Ciman Dragon Finials ("正脊雙螭吻")!
      const h2 = 0.020;
      const y2 = yEave1 + 0.014;
      const body2 = gungbatPart(new THREE.BoxGeometry(mW * 0.82, h2, mD * 0.72), matMalachiteBeam);
      body2.position.set(hallX, y2 + h2 / 2, mainZ);
      const goldBand2 = gungbatPart(new THREE.BoxGeometry(mW * 0.84, 0.0045, mD * 0.74), matGoldCrest);
      goldBand2.position.set(hallX, y2 + h2 * 0.65, mainZ);
      wts.add(body2, goldBand2);

      const yEave2 = y2 + h2;
      const upSkirt = makePalaceEaveSkirt(mW * 0.56, mD * 0.36, mW * 1.08, mD * 1.12, 0.016, yEave2, matGoldGlaze, matGoldCrest);
      upSkirt.position.set(hallX, 0, mainZ);
      const upHitsaan = makeGungbatRoof(mW * 0.60, mD * 0.44, 0.020, matGoldGlaze);
      upHitsaan.position.set(hallX, yEave2 + 0.013, mainZ);
      wts.add(upSkirt, upHitsaan);

      // Golden main ridge beam + twin sculpted Ciman dragon-fish finials ("金黃琉璃螭吻脊獸") + central flaming gourd pearl!
      const topRidgeY = yEave2 + 0.034;
      const mainGoldRidge = gungbatPart(new THREE.BoxGeometry(mW * 0.62, 0.0055, 0.0055), matGoldCrest);
      mainGoldRidge.position.set(hallX, topRidgeY, mainZ);
      const gourdPearl = gungbatPart(new THREE.SphereGeometry(0.0042, 8, 8), matGoldCrest, 26);
      gourdPearl.position.set(hallX, topRidgeY + 0.006, mainZ);
      wts.add(mainGoldRidge, gourdPearl);
      for (const side of [-1, 1]) {
        const ciman = gungbatPart(new THREE.ConeGeometry(0.0045, 0.014, 5), matGoldCrest, 20);
        ciman.position.set(hallX + side * (mW * 0.31), topRidgeY + 0.005, mainZ);
        ciman.rotation.z = -side * 0.32;
        wts.add(ciman);
      }

      // 5. Flanking Emerald-Green Glazed Side Hall ("三聖堂／麟閣翠綠琉璃瓦配殿" on West -X) + Good Wish Garden ("從心苑：九龍壁、白石拱橋與綠瓦水榭" on East +X)!
      // West Emerald-Roofed Side Hall (contrasting vibrant emerald tiles beside the golden Main Shrine, seen in Confucian_Hall_01.jpg!)
      const sideHall = gungbatPart(new THREE.BoxGeometry(0.044, 0.036, 0.052), matOchreBrick);
      sideHall.position.set(-0.088, terY + 0.018, -0.024);
      const sideBeam = gungbatPart(new THREE.BoxGeometry(0.048, 0.005, 0.056), matCobaltBeam);
      sideBeam.position.set(-0.088, terY + 0.038, -0.024);
      const sideGreenRoof = makeGungbatRoof(0.050, 0.058, 0.020, matEmeraldRoof);
      sideGreenRoof.position.set(-0.088, terY + 0.040, -0.024);
      wts.add(sideHall, sideBeam, sideGreenRoof);

      // East Good Wish Garden ("從心苑"): Emerald Pond + White Stone Arch Bridge + Nine-Dragon Screen Wall ("九龍壁") + Green Hexagonal Pavilion!
      const gardenX = 0.086;
      const pond = new THREE.Mesh(new THREE.PlaneGeometry(0.062, 0.076), matJadePond);
      pond.rotation.x = -Math.PI / 2;
      pond.position.set(gardenX, 0.009, 0.008);
      // Curved white-granite arch bridge across the pond (HK_Good_Wish_Garden.jpg!)
      const brCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(gardenX - 0.028, 0.010, 0.012),
        new THREE.Vector3(gardenX, 0.019, 0.012),
        new THREE.Vector3(gardenX + 0.028, 0.010, 0.012),
      ]);
      const gardenBridge = gungbatPart(new THREE.TubeGeometry(brCurve, 12, 0.0038, 6, false), matPlaster, 24);
      // Nine-Dragon Relief Screen Wall ("九龍壁", HK_Wong_Tai_Sin_Temple_Interior1.jpg!)
      const nineDragonWall = gungbatPart(new THREE.BoxGeometry(0.054, 0.026, 0.006), matGraniteDark);
      nineDragonWall.position.set(gardenX, 0.021, -0.042);
      const nineDragonCap = makeGungbatRoof(0.058, 0.012, 0.008, matGoldGlaze);
      nineDragonCap.position.set(gardenX, 0.034, -0.042);
      // Emerald-glazed hexagonal garden pavilion ("盂香亭／從心苑水亭")
      const gPav = new THREE.Group();
      gPav.position.set(gardenX + 0.012, 0.008, -0.012);
      const gpCols = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        gpCols.push([[Math.sin(a) * 0.012, 0, Math.cos(a) * 0.012], [Math.sin(a) * 0.012, 0.026, Math.cos(a) * 0.012]]);
      }
      const gpRoof = gungbatPart(new THREE.ConeGeometry(0.021, 0.016, 6), matEmeraldRoof, 18);
      gpRoof.position.y = 0.034;
      gPav.add(fineLines(gpCols, RED, 0.90), gpRoof);
      wts.add(pond, gardenBridge, nineDragonWall, nineDragonCap, gPav);

      // Lush Lion Rock Foothill Pines & Banyans framing the temple sanctuary
      for (const [tx, tz, sc, mode] of [
        [-0.122, -0.048, 0.98, 'banyan'],
        [0.122, -0.056, 0.92, 'pine'],
        [-0.118, 0.052, 0.88, 'banyan'],
      ]) {
        const tr = makeGungbatTree(sc, mode);
        tr.position.set(tx, 0, tz);
        wts.add(tr);
      }

      const wtsWrap = new THREE.Group();
      wts.scale.setScalar(0.68);
      wtsWrap.add(wts);
      const placedWts = standTown(wtsWrap, S.wongtaisin, -0.18, false);
      placedWts.updateMatrixWorld(true);
      smokeSources.push(wts.localToWorld(new THREE.Vector3(hallX, terY + 0.020, 0.052)));
    }

    // ---- LANDMARK 5: 香港中環「中銀大廈（Bank of China Tower）」（貝聿銘設計：灰麻花崗岩方正基座 ＋ 四束節節高升直角三角水晶玻璃柱體與 45° 斜切天窗頂面 ＋ 純白銀鋁合金巨型 X 形斜撐外骨骼框架 ＋ 頂部開放式斜撐鋼架與一高一低雙天線尖塔）
    if (S.boctower) {
      const boc = new THREE.Group();
      // Cool porcelain silver-white structural truss & multi-faceted sky-reflective blue-silver glass
      const matBocFrame = new THREE.MeshToonMaterial({ color: 0xf4f8ff, ...toonOpts });
      const matBocGlass = new THREE.MeshToonMaterial({ color: 0x517a94, ...toonOpts });
      const matBocSkylight = new THREE.MeshToonMaterial({ color: 0x80aac2, ...toonOpts });
      const matBocBaseStone = new THREE.MeshToonMaterial({ color: 0xc8ccd0, ...toonOpts });
      const matBocBaseWin = new THREE.MeshToonMaterial({ color: 0x263846, ...toonOpts });

      const a = 0.0145; // half-width of square base
      const yBase = 0.012;
      const M = 0.027; // height of 1 structural X-brace module (367m total height = 0.61x Canton Tower!)

      // 1. Grey Granite Square Base Podium ("中環花園道花崗岩方正基座") with recessed perimeter window bays
      const basePlinth = gungbatPart(new THREE.BoxGeometry(a * 2.28, 0.004, a * 2.28), matPlinth);
      basePlinth.position.y = 0.002;
      const podium = gungbatPart(new THREE.BoxGeometry(a * 2.04, yBase - 0.004, a * 2.04), matBocBaseStone);
      podium.position.y = 0.004 + (yBase - 0.004) / 2;
      boc.add(basePlinth, podium);

      for (let k = -2; k <= 2; k++) {
        const off = k * (a * 0.36);
        const wZ = new THREE.Mesh(new THREE.BoxGeometry(a * 0.24, 0.0065, a * 2.06), matBocBaseWin);
        wZ.position.set(off, 0.009, 0);
        const wX = new THREE.Mesh(new THREE.BoxGeometry(a * 2.06, 0.0065, a * 0.24), matBocBaseWin);
        wX.position.set(0, 0.009, off);
        boc.add(wZ, wX);
      }

      // Helper: Flat-shaded non-indexed right-triangular prism with slanted triangular skylight roof
      // Base vertices p0, p1, p2 must be ordered counter-clockwise when viewed from +Y above!
      function addCrystalPrism(p0, p1, p2, h0, h1, h2) {
        const sidePos = [];
        const edges = [
          [p0, p1, h0, h1],
          [p1, p2, h1, h2],
          [p2, p0, h2, h0],
        ];
        for (const [u, v, hu, hv] of edges) {
          // Two triangles per vertical quad: (u,yBase)->(v,yBase)->(v,hv) and (u,yBase)->(v,hv)->(u,hu)
          sidePos.push(
            u[0], yBase, u[1],
            v[0], yBase, v[1],
            v[0], hv,    v[1],
            u[0], yBase, u[1],
            v[0], hv,    v[1],
            u[0], hu,    u[1],
          );
        }
        const sideGeo = new THREE.BufferGeometry();
        sideGeo.setAttribute('position', new THREE.Float32BufferAttribute(sidePos, 3));
        sideGeo.computeVertexNormals();
        boc.add(new THREE.Mesh(sideGeo, matBocGlass));

        // Slanted triangular skylight roof facet
        const roofPos = new Float32Array([
          p0[0], h0, p0[1],
          p1[0], h1, p1[1],
          p2[0], h2, p2[1],
        ]);
        const roofGeo = new THREE.BufferGeometry();
        roofGeo.setAttribute('position', new THREE.BufferAttribute(roofPos, 3));
        roofGeo.computeVertexNormals();
        boc.add(new THREE.Mesh(roofGeo, matBocSkylight));
      }

      // Helper: 3D cylindrical silver-white structural truss member between 3D points A and B
      const upAxis = new THREE.Vector3(0, 1, 0);
      function addStrut(ax, ay, az, bx, by, bz, r = 0.00105) {
        const va = new THREE.Vector3(ax, ay, az);
        const vb = new THREE.Vector3(bx, by, bz);
        const diff = vb.clone().sub(va);
        const len = diff.length();
        if (len < 1e-5) return;
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), matBocFrame);
        m.position.copy(va).addScaledVector(diff, 0.5);
        m.quaternion.setFromUnitVectors(upAxis, diff.normalize());
        boc.add(m);
      }

      // 2. Four Stepped Right-Triangular Crystalline Quadrants ("四束節節高升竹筍三角稜柱")
      // CCW order from +Y above: SW(-a,+a) -> SE(+a,+a) -> NE(+a,-a) -> NW(-a,-a), Center C(0,0)
      const SW = [-a, a];
      const SE = [a, a];
      const NE = [a, -a];
      const NW = [-a, -a];
      const C = [0, 0];

      // Q1 (Front/South): 1M outer corners -> 2M at C
      const hQ1_SW = yBase + 1.0 * M, hQ1_SE = yBase + 1.0 * M, hQ1_C = yBase + 2.0 * M;
      addCrystalPrism(SW, SE, C, hQ1_SW, hQ1_SE, hQ1_C);

      // Q2 (Right/East): 2M outer corners -> 3M at C
      const hQ2_SE = yBase + 2.0 * M, hQ2_NE = yBase + 2.0 * M, hQ2_C = yBase + 3.0 * M;
      addCrystalPrism(SE, NE, C, hQ2_SE, hQ2_NE, hQ2_C);

      // Q3 (Left/West): 3M outer corners -> 4M at C
      const hQ3_NW = yBase + 3.0 * M, hQ3_SW = yBase + 3.0 * M, hQ3_C = yBase + 4.0 * M;
      addCrystalPrism(NW, SW, C, hQ3_NW, hQ3_SW, hQ3_C);

      // Q4 (Apex/North): 4M at NE, 4.25M at NW -> 5.15M razor-sharp summit peak at C!
      const hQ4_NE = yBase + 4.0 * M, hQ4_NW = yBase + 4.25 * M, hQ4_C = yBase + 5.15 * M;
      addCrystalPrism(NE, NW, C, hQ4_NE, hQ4_NW, hQ4_C);

      // 3. Signature Silver-White Exoskeleton Mega-Truss Columns, Chords & Giant X/K Diagonal Braces!
      // Vertical corner & central spine megacolumns
      addStrut(SW[0], yBase, SW[1], SW[0], hQ3_SW, SW[1], 0.00125);
      addStrut(SE[0], yBase, SE[1], SE[0], hQ2_SE, SE[1], 0.00125);
      addStrut(NE[0], yBase, NE[1], NE[0], hQ4_NE, NE[1], 0.00125);
      addStrut(NW[0], yBase, NW[1], NW[0], hQ4_NW, NW[1], 0.00125);
      addStrut(0, hQ1_C, 0, 0, hQ4_C, 0, 0.00130);

      // Sloped triangular skylight roof perimeter & ridge chords
      for (const [p0, p1, p2, h0, h1, h2] of [
        [SW, SE, C, hQ1_SW, hQ1_SE, hQ1_C],
        [SE, NE, C, hQ2_SE, hQ2_NE, hQ2_C],
        [NW, SW, C, hQ3_NW, hQ3_SW, hQ3_C],
        [NE, NW, C, hQ4_NE, hQ4_NW, hQ4_C],
      ]) {
        addStrut(p0[0], h0, p0[1], p1[0], h1, p1[1], 0.00110);
        addStrut(p1[0], h1, p1[1], p2[0], h2, p2[1], 0.00115);
        addStrut(p2[0], h2, p2[1], p0[0], h0, p0[1], 0.00115);
        // Center skylight rib bisecting each sloped glass triangle (cf. photos!)
        addStrut((p0[0] + p1[0]) * 0.5, (h0 + h1) * 0.5, (p0[1] + p1[1]) * 0.5, p2[0], h2, p2[1], 0.00075);
      }

      // Helper: Add giant structural X-braces + horizontal module tie-beams across an exterior wall from A to B
      function addFaceXBraces(A, B, nMods) {
        for (let m = 0; m < nMods; m++) {
          const y0 = yBase + m * M;
          const y1 = yBase + (m + 1) * M;
          addStrut(A[0], y0, A[1], B[0], y0, B[1], 0.00095);
          addStrut(A[0], y0, A[1], B[0], y1, B[1], 0.00105);
          addStrut(B[0], y0, B[1], A[0], y1, A[1], 0.00105);
        }
      }
      addFaceXBraces(SW, SE, 1); // South face (1 module)
      addFaceXBraces(SE, NE, 2); // East face (2 modules)
      addFaceXBraces(NW, SW, 3); // West face (3 modules)
      addFaceXBraces(NE, NW, 4); // North face (4 modules)

      // Exposed upper inner diagonal walls meeting central spine C (signature zig-zag triangles in boc_0.jpg!)
      // Upper SW-C wall (from Q1 roof up to Q3 roof)
      addStrut(SW[0], hQ1_SW, SW[1], 0, yBase + 3.0 * M, 0, 0.00100);
      addStrut(0, hQ1_C, 0, SW[0], hQ3_SW, SW[1], 0.00100);
      addStrut(SW[0], yBase + 2.0 * M, SW[1], 0, hQ1_C, 0, 0.00090);
      // Upper SE-C wall (from Q1 roof up to Q2 roof)
      addStrut(SE[0], hQ1_SE, SE[1], 0, hQ2_C, 0, 0.00100);
      addStrut(0, hQ1_C, 0, SE[0], hQ2_SE, SE[1], 0.00100);
      // Upper NE-C wall (from Q2 roof up to Q4 roof)
      addStrut(NE[0], hQ2_NE, NE[1], 0, yBase + 4.0 * M, 0, 0.00100);
      addStrut(0, hQ2_C, 0, NE[0], hQ4_NE, NE[1], 0.00100);
      addStrut(NE[0], yBase + 3.0 * M, NE[1], 0, yBase + 3.0 * M, 0, 0.00090);
      // Upper NW-C wall (from Q3 roof up to Q4 roof)
      addStrut(NW[0], hQ3_NW, NW[1], 0, hQ4_C, 0, 0.00100);
      addStrut(0, hQ3_C, 0, NW[0], hQ4_NW, NW[1], 0.00100);

      // Delicate silver curtain-wall window grid pinstripes on visible faces
      const mullionSegs = [];
      for (let f = 1; f < 16; f++) {
        const y = yBase + f * (M * 0.25);
        if (y < hQ3_SW) mullionSegs.push([[NW[0] - 0.0004, y, NW[1]], [SW[0] - 0.0004, y, SW[1]]]);
        if (y < hQ2_SE) mullionSegs.push([[SE[0] + 0.0004, y, SE[1]], [NE[0] + 0.0004, y, NE[1]]]);
        if (y < hQ1_SW) mullionSegs.push([[SW[0], y, SW[1] + 0.0004], [SE[0], y, SE[1] + 0.0004]]);
      }
      boc.add(fineLines(mullionSegs, 0xd8e8f4, 0.34));

      // 4. Summit Open Steel Space-Frame Cradle + Twin Asymmetric Spire Masts ("頂部斜撐三角鋼架與一高一低雙天線長針", 367.4m!)
      const m1x = 0.0015, m1z = -0.0015;
      const m2x = -0.0048, m2z = 0.0032;
      const cradleY = hQ4_C + 0.009;
      // Main taller antenna mast (right/center) + secondary shorter companion mast (left)
      addStrut(m1x, hQ4_C - 0.006, m1z, m1x, hQ4_C + 0.052, m1z, 0.00072);
      addStrut(m2x, hQ4_C - 0.010, m2z, m2x, hQ4_C + 0.036, m2z, 0.00062);
      // Open triangular truss cradle linking the twin masts at the summit (cf. boc_0.jpg!)
      addStrut(m2x, cradleY, m2z, m1x, cradleY + 0.003, m1z, 0.00075);
      addStrut(m2x, cradleY - 0.008, m2z, m1x, cradleY + 0.003, m1z, 0.00070);
      addStrut(m2x, cradleY, m2z, m1x, hQ4_C - 0.002, m1z, 0.00070);

      // Garden Road banyan tree at foot of podium + 1.58x landmark wrapper so BOC Tower stands tall & legible
      const bocWrap = new THREE.Group();
      boc.scale.setScalar(1.58);
      bocWrap.add(boc);
      const hkTree = makeGungbatTree(0.62, 'banyan');
      hkTree.position.set(-a * 1.58 * 1.38, 0, a * 1.58 * 0.85);
      bocWrap.add(hkTree);

      // Rotate slightly (-0.42 rad) so the stepped bamboo-shoot facets & twin masts display their iconic 3/4 profile!
      standTown(bocWrap, S.boctower, -0.42, false);
    }

    // Upgraded Double-Deck Green-and-Ivory Hong Kong Star Ferry ("雙層綠白船身天星小輪")
    const hullSh = new THREE.Shape();
    hullSh.moveTo(-0.048, 0);
    hullSh.quadraticCurveTo(0, 0.017, 0.048, 0);
    hullSh.quadraticCurveTo(0, -0.017, -0.048, 0);
    const hullGeo = new THREE.ExtrudeGeometry(hullSh, { depth: 0.011, bevelEnabled: false, curveSegments: 12 });
    hullGeo.rotateX(-Math.PI / 2);
    const lowerDeck = gungbatPart(new THREE.BoxGeometry(0.056, 0.011, 0.022), matJadeRoof);
    lowerDeck.position.y = 0.016;
    const upperDeck = gungbatPart(new THREE.BoxGeometry(0.048, 0.010, 0.019), matPlaster);
    upperDeck.position.y = 0.0265;
    const canopyRoof = gungbatPart(new THREE.BoxGeometry(0.052, 0.003, 0.021), matJadeRoof);
    canopyRoof.position.y = 0.033;
    const funnel = gungbatPart(new THREE.CylinderGeometry(0.0032, 0.0036, 0.014, 8), matJadeRoof, 26);
    funnel.position.y = 0.040;
    starFerry.add(gungbatPart(hullGeo, matJadeRoof), lowerDeck, upperDeck, canopyRoof, funnel);
    starFerry.scale.setScalar(FS);
    lingnaamWash(starFerry, { pool: false, mist: false, foot: false });
    scene.add(starFerry);
  }
  return { starFerry };
}
