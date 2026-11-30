// @ts-nocheck
// Shared 3D Gungbat building primitives, Lingnan flora (細葉榕・水松・熱帶椰葵芭蕉・紅棉・古梅・荔枝),
// falling kapok petals, incense/cooking smoke & flying bird flocks.
import * as THREE from 'three';
import { DATA } from '../../data/river';
import {
  RED,
  INK,
  INDIGO,
  TIMBER,
  JADE_TILE,
  TELE_MUL,
  clamp,
  smooth,
  lerp,
  seeded,
  fineLines,
} from './constants';

export function createGungbatKit({ scene, TEX, S, fat, lingnaamWash }) {
  const kapokTreeNodes = [];
  const FS = fat > 1 ? 0.92 : 0.74;
  const feats = [];
  const smokeSources = [];
  const swayingFlags = [];

  const toonOpts = { gradientMap: TEX.celRamp, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
  const matBrick = new THREE.MeshToonMaterial({ map: TEX.brickTex, ...toonOpts });
  const matPlaster = new THREE.MeshToonMaterial({ map: TEX.plasterTex, ...toonOpts });
  const matSlateRoof = new THREE.MeshToonMaterial({ map: TEX.slateRoofTex, ...toonOpts });
  const matJadeRoof = new THREE.MeshToonMaterial({ map: TEX.jadeRoofTex, ...toonOpts });
  const matPlinth = new THREE.MeshToonMaterial({ color: 0xcbd2d8, ...toonOpts });
  const matTimber = new THREE.MeshToonMaterial({ color: TIMBER, ...toonOpts });
  const matInkLine = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.88 });

  function gungbatPart(geo, mat, edgeAngle = 15) {
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(geo, mat));
    grp.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, edgeAngle), matInkLine));
    return grp;
  }

  function makeGungbatRoof(w, d, h, roofMat = matSlateRoof) {
    const grp = new THREE.Group();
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
    grp.add(gungbatPart(geo, roofMat, 22));

    const ridgeBeam = gungbatPart(new THREE.BoxGeometry(w * 1.10, 0.007, 0.008), matPlaster);
    ridgeBeam.position.y = h + 0.002;
    grp.add(ridgeBeam);
    return grp;
  }

  // 2.5D Hybrid Lingnan Flora:
  // - 'banyan': 嶺南細葉榕 Ficus microcarpa（盤根板根粗幹、橫展大枝、垂地榕鬚氣根、濃蔭寬闊傘蓋冠）；地圖上面個名都係「細葉榕」
  // - 'waterpine': 嶺南孑遺活化石水松 Glyptostrobus pensilis（柱槽狀膨大板根基部、環繞屈膝狀呼吸根、高聳筆直樹幹與四層寶塔形羽狀冠）
  // - 'coconut': 湛江雷州熱帶彎幹羽葉椰子樹（海風弧形環紋幹、金青椰子果簇、雙層羽狀椰葉冠）
  // - 'palm': 熱帶大王椰子／海濱蒲葵（筆直灰白幹、翠綠假莖與扇羽葉冠）
  // - 'banana': 熱帶闊葉芭蕉／旅人蕉叢
  // - 'pine' / 'kapok' / 'plum' / 'lychee'
  const matWaterPineBark = new THREE.MeshToonMaterial({ color: 0x5c3c2a, ...toonOpts });
  const matCoconutBark = new THREE.MeshToonMaterial({ color: 0x7c6e5c, ...toonOpts });
  const matCrownshaft = new THREE.MeshToonMaterial({ color: 0x467c48, ...toonOpts });
  const matCoconutFruit = new THREE.MeshToonMaterial({ color: 0x8ea034, ...toonOpts });
  const matBananaLeaf = new THREE.MeshToonMaterial({ color: 0x45884b, side: THREE.DoubleSide, ...toonOpts });

  function makeBananaClump(scale = 1) {
    const g = new THREE.Group();
    const stemH = 0.024 * scale;
    const stem = gungbatPart(new THREE.CylinderGeometry(0.0028 * scale, 0.0042 * scale, stemH, 6), matCrownshaft, 28);
    stem.position.y = stemH * 0.5;
    g.add(stem);
    const bladeSh = new THREE.Shape();
    bladeSh.moveTo(0, 0);
    bladeSh.quadraticCurveTo(0.007 * scale, 0.018 * scale, 0.005 * scale, 0.040 * scale);
    bladeSh.quadraticCurveTo(0, 0.046 * scale, -0.005 * scale, 0.040 * scale);
    bladeSh.quadraticCurveTo(-0.007 * scale, 0.018 * scale, 0, 0);
    const bladeGeo = new THREE.ShapeGeometry(bladeSh, 6);
    bladeGeo.rotateX(Math.PI * 0.34);
    for (let i = 0; i < 6; i++) {
      const wrap = new THREE.Group();
      const leaf = new THREE.Mesh(bladeGeo, matBananaLeaf);
      leaf.position.y = stemH * 0.85;
      wrap.add(leaf);
      wrap.rotation.y = (i / 6) * Math.PI * 2 + (i % 2) * 0.18;
      g.add(wrap);
    }
    return g;
  }

  function makeGungbatTree(scale = 1, mode = 'banyan') {
    const g = new THREE.Group();

    if (mode === 'banana') {
      return makeBananaClump(scale);
    }

    if (mode === 'coconut') {
      // Tropical Leizhou Curved Coconut Palm ("湛江雷州海濱彎幹椰子樹")
      const h = 0.140 * scale;
      const leanX = 0.028 * scale;
      const cCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(leanX * 0.38, h * 0.34, 0.004 * scale),
        new THREE.Vector3(leanX * 0.82, h * 0.72, 0.002 * scale),
        new THREE.Vector3(leanX, h, 0),
      ]);
      const cTrunk = gungbatPart(new THREE.TubeGeometry(cCurve, 10, 0.0030 * scale, 6, false), matCoconutBark, 28);
      const rootBulb = gungbatPart(new THREE.CylinderGeometry(0.0036 * scale, 0.0062 * scale, 0.016 * scale, 6), matCoconutBark, 26);
      rootBulb.position.y = 0.008 * scale;
      g.add(cTrunk, rootBulb);
      // Cluster of 3 golden-green coconuts beneath the frond crown
      for (let k = 0; k < 3; k++) {
        const ca = (k / 3) * Math.PI * 2 + 0.4;
        const nut = gungbatPart(new THREE.SphereGeometry(0.0038 * scale, 7, 7), matCoconutFruit, 28);
        nut.position.set(leanX + Math.cos(ca) * 0.0042 * scale, h - 0.004 * scale, Math.sin(ca) * 0.0042 * scale);
        g.add(nut);
      }
      for (const [ox, oy, oz, sz] of [
        [leanX, h + 0.008 * scale, 0, 0.104 * scale],
        [leanX + 0.008 * scale, h + 0.002 * scale, 0.006 * scale, 0.082 * scale],
      ]) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.coconutTex, transparent: true, alphaTest: 0.08, depthWrite: false }));
        sp.position.set(ox, oy, oz);
        sp.scale.set(sz, sz * 0.86, 1);
        g.add(sp);
      }
      return g;
    }

    if (mode === 'palm') {
      // Tall Royal / Fan Palm ("大王椰子／海濱蒲葵")
      const h = 0.134 * scale;
      const pTrunk = gungbatPart(new THREE.CylinderGeometry(0.0026 * scale, 0.0046 * scale, h * 0.84, 7), matCoconutBark, 26);
      pTrunk.position.y = h * 0.42;
      const shaft = gungbatPart(new THREE.CylinderGeometry(0.0024 * scale, 0.0028 * scale, h * 0.18, 7), matCrownshaft, 26);
      shaft.position.y = h * 0.91;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.palmTex, transparent: true, alphaTest: 0.08, depthWrite: false }));
      sp.position.set(0, h + 0.006 * scale, 0);
      sp.scale.set(0.090 * scale, 0.084 * scale, 1);
      g.add(pTrunk, shaft, sp);
      return g;
    }

    if (mode === 'waterpine') {
      // Lingnan Endemic Relict Glyptostrobus pensilis ("嶺南水松：柱槽狀膨大板根樹基 ＋ 屈膝狀呼吸根 ＋ 四層寶塔羽葉冠")
      const trunkH = 0.122 * scale;
      // 1) Swollen fluted buttress lower trunk ("柱槽狀膨大基部")
      const buttressBase = gungbatPart(
        new THREE.CylinderGeometry(0.0046 * scale, 0.0132 * scale, trunkH * 0.28, 8),
        matWaterPineBark,
        24,
      );
      buttressBase.position.y = trunkH * 0.14;
      for (let b = 0; b < 4; b++) {
        const ba = (b / 4) * Math.PI * 2 + 0.35;
        const fin = gungbatPart(new THREE.ConeGeometry(0.0042 * scale, trunkH * 0.26, 4), matWaterPineBark, 24);
        fin.position.set(Math.cos(ba) * 0.0075 * scale, trunkH * 0.13, Math.sin(ba) * 0.0075 * scale);
        fin.rotation.z = -Math.cos(ba) * 0.22;
        fin.rotation.x = Math.sin(ba) * 0.22;
        g.add(fin);
      }
      // 2) Straight tall tapering spire trunk
      const shaft = gungbatPart(
        new THREE.CylinderGeometry(0.0018 * scale, 0.0048 * scale, trunkH * 0.80, 7),
        matWaterPineBark,
        26,
      );
      shaft.position.y = trunkH * 0.62;
      g.add(buttressBase, shaft);

      // 3) Signature knee-like pneumatophores ("屈膝狀呼吸根") emerging around the wetland root zone!
      for (let k = 0; k < 6; k++) {
        const ka = (k / 6) * Math.PI * 2 + (k % 2) * 0.28;
        const kr = (0.016 + (k % 3) * 0.0045) * scale;
        const kh = (0.0085 + (k % 2) * 0.0035) * scale;
        const knee = gungbatPart(new THREE.CylinderGeometry(0.0016 * scale, 0.0024 * scale, kh, 5), matWaterPineBark, 26);
        knee.position.set(Math.cos(ka) * kr, kh * 0.5, Math.sin(ka) * kr);
        knee.rotation.z = (k % 2 ? 1 : -1) * 0.08;
        g.add(knee);
      }

      // 4) Symmetrical 4-tier pagoda/conical feathery crown ("寶塔形分層羽狀樹冠")
      const wpTiers = [
        [0, trunkH * 0.50, 0, 0.080 * scale, 0.56],
        [0.003 * scale, trunkH * 0.70, 0, 0.066 * scale, 0.60],
        [-0.002 * scale, trunkH * 0.88, 0, 0.050 * scale, 0.66],
        [0, trunkH * 1.04, 0, 0.035 * scale, 0.78],
      ];
      for (const [px, py, pz, sz, aspect] of wpTiers) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.waterPineTex, transparent: true, alphaTest: 0.08, depthWrite: false }));
        sp.position.set(px, py, pz);
        sp.scale.set(sz, sz * aspect, 1);
        g.add(sp);
      }
      return g;
    }

    if (mode === 'banyan') {
      // Iconic Cantonese Ficus microcarpa ("嶺南細葉榕／大榕樹：盤根板根粗幹、橫展大枝、垂地氣根榕鬚、寬闊濃蔭傘蓋")
      const trunkH = 0.074 * scale;
      const rootBase = gungbatPart(new THREE.CylinderGeometry(0.0058 * scale, 0.0135 * scale, trunkH * 0.36, 7), matTimber, 24);
      rootBase.position.y = trunkH * 0.18;
      const trunk = gungbatPart(new THREE.CylinderGeometry(0.0042 * scale, 0.0072 * scale, trunkH * 0.72, 7), matTimber, 24);
      trunk.position.y = trunkH * 0.54;
      trunk.rotation.z = 0.06;
      g.add(rootBase, trunk);

      // Spreading gnarled lateral boughs + hanging aerial root beards ("垂地榕鬚氣根")!
      const limbAndBeardSegs = [
        // 3 spreading main boughs
        [[0, trunkH * 0.68, 0], [-0.042 * scale, trunkH * 0.86, 0.014 * scale]],
        [[0, trunkH * 0.70, 0], [0.044 * scale, trunkH * 0.88, -0.012 * scale]],
        [[0, trunkH * 0.72, 0], [0.006 * scale, trunkH * 0.92, 0.030 * scale]],
        // Hanging aerial roots ("氣根／榕鬚") dropping from lateral limbs toward ground
        [[-0.034 * scale, trunkH * 0.82, 0.012 * scale], [-0.036 * scale, 0.006 * scale, 0.013 * scale]],
        [[-0.022 * scale, trunkH * 0.78, 0.008 * scale], [-0.023 * scale, 0.012 * scale, 0.009 * scale]],
        [[0.036 * scale, trunkH * 0.84, -0.010 * scale], [0.038 * scale, 0.005 * scale, -0.010 * scale]],
        [[0.024 * scale, trunkH * 0.80, -0.006 * scale], [0.025 * scale, 0.014 * scale, -0.006 * scale]],
        [[0.006 * scale, trunkH * 0.85, 0.025 * scale], [0.007 * scale, 0.010 * scale, 0.026 * scale]],
      ];
      g.add(fineLines(limbAndBeardSegs, TIMBER, 0.78));

      const banyanPuffs = [
        [0, trunkH * 1.06, 0, 0.112 * scale, 0.66],
        [-0.044 * scale, trunkH * 0.90, 0.016 * scale, 0.086 * scale, 0.68],
        [0.046 * scale, trunkH * 0.92, -0.014 * scale, 0.088 * scale, 0.68],
        [-0.016 * scale, trunkH * 0.96, -0.026 * scale, 0.078 * scale, 0.68],
        [0.018 * scale, trunkH * 0.94, 0.028 * scale, 0.078 * scale, 0.68],
      ];
      for (const [px, py, pz, sz, aspect] of banyanPuffs) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.banyanLeafTex, transparent: true, alphaTest: 0.08, depthWrite: false }));
        sp.position.set(px, py, pz);
        sp.scale.set(sz, sz * aspect, 1);
        g.add(sp);
      }
      return g;
    }

    const trunkH = 0.080 * scale;
    const trunk = gungbatPart(new THREE.CylinderGeometry(0.003 * scale, 0.008 * scale, trunkH, 6), matTimber);
    trunk.position.y = trunkH * 0.5;
    trunk.rotation.z = 0.09;
    g.add(trunk);

    const tex =
      mode === 'pine'
        ? TEX.pineTex
        : mode === 'kapok'
          ? TEX.kapokClusterTex
          : mode === 'plum'
            ? TEX.plumBlossomTex
            : mode === 'lychee'
              ? TEX.lycheeLeafTex
              : TEX.banyanLeafTex;
    const puffs = [
      [0, trunkH * 1.06, 0, 0.092 * scale],
      [-0.034 * scale, trunkH * 0.90, 0.020 * scale, 0.070 * scale],
      [0.036 * scale, trunkH * 0.94, -0.016 * scale, 0.074 * scale],
    ];
    for (const [px, py, pz, sz] of puffs) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.10, depthWrite: false }));
      sp.position.set(px, py, pz);
      sp.scale.set(sz, sz * 0.80, 1);
      g.add(sp);
    }
    if (mode === 'kapok') {
      const crown = new THREE.Object3D();
      crown.position.set(0, trunkH * 1.02, 0);
      g.add(crown);
      kapokTreeNodes.push({ tree: g, crown, scale, isMountain: false });
    }
    return g;
  }


  function makeShopBanner(x, y, z, colorHex = INDIGO) {
    const grp = new THREE.Group();
    const pole = fineLines([[[0, 0, 0], [0.028, 0.006, 0]]], TIMBER, 0.9);
    const flagGeo = new THREE.PlaneGeometry(0.016, 0.036, 1, 3);
    flagGeo.translate(0.022, -0.016, 0);
    const flag = new THREE.Mesh(
      flagGeo,
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
    );
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 8), new THREE.MeshBasicMaterial({ color: RED }));
    lantern.scale.y = 1.25;
    lantern.position.set(0.010, -0.006, 0);
    grp.add(pole, flag, lantern);
    grp.position.set(x, y, z);
    swayingFlags.push(flag);
    return grp;
  }

  function standTown(obj, at, rotY = -0.30, hasSmoke = false) {
    lingnaamWash(obj);
    const g = new THREE.Group();
    g.add(obj);
    g.position.set(at[0], 0.002, at[1]);
    g.rotation.y = rotY;
    g.scale.setScalar(FS);
    scene.add(g);
    const mats = [];
    g.traverse((o) => {
      if ((o.isSprite || o.userData.fades) && o.material) mats.push([o.material, o.material.opacity]); // sprites, and crowns the wash has folded together
    });
    feats.push({ obj: g, p: g.position, g: 1, mats });
    if (hasSmoke) smokeSources.push(new THREE.Vector3(at[0], 0.14 * FS, at[1]));
    return g;
  }


  function populateMountainTrees(treeAnchors) {
    // One group for all of them, so their trunks are washed and baked together (a few draw calls, not hundreds).
    const mountainTrees = new THREE.Group();
    treeAnchors.slice(0, 78).forEach(([tx, ty, tz, sc, seedIdx]) => {
      let mode;
      if (tz > 1.08) {
        mode = seedIdx % 3 === 0 ? 'coconut' : seedIdx % 3 === 1 ? 'palm' : 'banyan';
      } else if (tz < -1.05 || ty > 0.145) {
        mode = seedIdx % 3 === 0 ? 'banyan' : 'pine';
      } else {
        mode = seedIdx % 4 === 0 ? 'pine' : 'banyan';
      }
      const t = makeGungbatTree(sc * (fat > 1 ? 1.05 : 0.88), mode);
      t.position.set(tx, ty - 0.008, tz);
      mountainTrees.add(t);
    });
    scene.add(mountainTrees);
    lingnaamWash(mountainTrees, { pool: false, mist: false, foot: false, anchor: false });
  }

  function populateFloraGroves() {
  for (const at of S.kapok) standTown(makeGungbatTree(1.20, 'kapok'), at, 0);

  // 珠江三角洲基圍與西江・北江水網特色孑遺植物——「嶺南水松林」（Glyptostrobus pensilis：柱槽板根＋屈膝呼吸根＋寶塔羽冠）
  if (S.waterPines) {
    S.waterPines.forEach((at, idx) => {
      const wpGrove = new THREE.Group();
      const w1 = makeGungbatTree(1.12, 'waterpine');
      const w2 = makeGungbatTree(0.92, 'waterpine');
      w2.position.set(0.054, 0, 0.024);
      const w3 = makeGungbatTree(0.78, 'waterpine');
      w3.position.set(-0.048, 0, 0.018);
      wpGrove.add(w1, w2, w3);
      standTown(wpGrove, at, idx * 0.65);
    });
  }

  // 嶺南沿江村頭與埠頭「大榕樹／獨木成林細葉榕群」（含江門新會天馬河「小鳥天堂」古榕洲）
  if (S.banyans) {
    S.banyans.forEach((at, idx) => {
      const byGrove = new THREE.Group();
      if (idx === 0) {
        // 新會「小鳥天堂」獨木成林巨型古榕洲
        const mainBanyan = makeGungbatTree(1.28, 'banyan');
        const eastWing = makeGungbatTree(0.96, 'banyan');
        eastWing.position.set(0.062, 0, 0.018);
        const westWing = makeGungbatTree(0.92, 'banyan');
        westWing.position.set(-0.058, 0, -0.016);
        byGrove.add(mainBanyan, eastWing, westWing);
      } else {
        const b1 = makeGungbatTree(1.10, 'banyan');
        const b2 = makeGungbatTree(0.84, 'banyan');
        b2.position.set(0.052, 0, 0.022);
        byGrove.add(b1, b2);
      }
      standTown(byGrove, at, idx * 0.9);
    });
  }

  // 湛江與雷州半島、北部灣海岸「熱帶椰林・大王椰子蒲葵・芭蕉群落」（純熱帶海濱植物，絕無木棉）
  if (S.tropicalGroves) {
    S.tropicalGroves.forEach((at, idx) => {
      const trop = new THREE.Group();
      const c1 = makeGungbatTree(1.12, 'coconut');
      c1.rotation.y = idx * 1.1;
      const c2 = makeGungbatTree(0.92, 'coconut');
      c2.position.set(-0.056, 0, 0.026);
      c2.rotation.y = idx * 1.1 + 2.2;
      const p1 = makeGungbatTree(0.96, 'palm');
      p1.position.set(0.052, 0, -0.022);
      const bn = makeGungbatTree(0.95, 'banana');
      bn.position.set(0.018, 0, 0.036);
      trop.add(...[c1, c2, p1, bn].slice(0, at[3] ?? 4)); // a place may bring its own turn and number of trees, where the land is narrow (data/river.ts)
      standTown(trop, at, at[2] ?? idx * 0.5);
    });
  }

  // 嶺南荔枝：高州根子嗰個果園三棵，其餘產地各兩棵
  (S.lychees || [S.lychee]).forEach((at, idx) => {
    const orchard = new THREE.Group();
    const t1 = makeGungbatTree(idx ? 1.02 : 1.12, 'lychee');
    const t2 = makeGungbatTree(0.90, 'lychee');
    t2.position.set(0.075, 0, 0.032);
    orchard.add(t1, t2);
    if (idx === 0) {
      const t3 = makeGungbatTree(0.86, 'lychee');
      t3.position.set(-0.068, 0, 0.024);
      orchard.add(t3);
    }
    standTown(orchard, at, idx * 0.8);
  });
  }

  function finalizeAtmosphere() {
    const kapokPetalTex = TEX.kapokPetalTex;
  // ---- 4b. 3D Falling & Breeze-Drifting Red Kapok Blossoms from Mountain & Courtyard Trees!
  scene.updateMatrixWorld(true);
  const kapokEmitters = kapokTreeNodes.map((n) => {
    const cw = n.crown.getWorldPosition(new THREE.Vector3());
    const bw = n.tree.getWorldPosition(new THREE.Vector3());
    let feat = null;
    let p = n.tree.parent;
    while (p) {
      const hit = feats.find((f) => f.obj === p);
      if (hit) {
        feat = hit;
        break;
      }
      p = p.parent;
    }
    const groundY = n.isMountain ? Math.max(0.004, bw.y * 0.28) : 0.004;
    return {
      x: cw.x,
      z: cw.z,
      groundY,
      riseY: Math.max(0.055, cw.y - groundY),
      spread: (n.isMountain ? 0.036 : 0.028) * n.scale,
      feat,
    };
  });

  const PETALS_PER_TREE = 11;
  const totalFallingPetals = kapokEmitters.length * PETALS_PER_TREE;
  const kapokPos = new Float32Array(totalFallingPetals * 3);
  const kapokData = new Float32Array(totalFallingPetals * 4); // (alpha, angle, sizeFactor, poseIdx)
  const kapokSeeds = Array.from({ length: totalFallingPetals }, (_, idx) => {
    const rnd = seeded(9100 + idx * 17);
    // Favour side-shuttlecock & goblet cup poses (1 & 2) alongside 3/4 open blossoms (0 & 3)
    const posePick = rnd();
    const pose = posePick < 0.34 ? 1 : posePick < 0.60 ? 2 : posePick < 0.82 ? 0 : 3;
    const isCup = pose === 1 || pose === 2;
    return {
      emitterIdx: Math.floor(idx / PETALS_PER_TREE),
      phase: rnd(),
      speed: 0.072 + rnd() * 0.046,
      ox: (rnd() - 0.5) * 2,
      oz: (rnd() - 0.5) * 2,
      swayFreq: 1.15 + rnd() * 0.95,
      swayPhase: rnd() * Math.PI * 2,
      spinBase: isCup ? (rnd() - 0.5) * 0.52 : rnd() * Math.PI * 2,
      spinVel: isCup ? (rnd() - 0.5) * 0.45 : (rnd() - 0.5) * 1.15,
      restTilt: (rnd() - 0.5) * 0.85,
      sz: 1.06 + rnd() * 0.52,
      pose,
      isCup,
    };
  });

  const kapokFallGeo = new THREE.BufferGeometry();
  kapokFallGeo.setAttribute('position', new THREE.BufferAttribute(kapokPos, 3));
  kapokFallGeo.setAttribute('aData', new THREE.BufferAttribute(kapokData, 4));

  const kapokFallScale = { value: 580 * TELE_MUL * fat };
  const kapokFallMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uMap: { value: kapokPetalTex },
      uScale: kapokFallScale,
    },
    vertexShader: `
      attribute vec4 aData;
      uniform float uScale;
      varying float vAlpha;
      varying float vAngle;
      varying float vPose;
      void main() {
        vAlpha = aData.x;
        vAngle = aData.y;
        vPose = aData.w;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aData.z * (uScale / max(0.25, -mvPosition.z));
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      varying float vAlpha;
      varying float vAngle;
      varying float vPose;
      void main() {
        if (vAlpha < 0.02) discard;
        // Flip gl_PointCoord.y so vAngle == 0 keeps heavy dark calyx cup downward & petals upward
        vec2 uv = vec2(gl_PointCoord.x - 0.5, 0.5 - gl_PointCoord.y);
        float c = cos(vAngle), s = sin(vAngle);
        vec2 ruv = vec2(c * uv.x - s * uv.y, s * uv.x + c * uv.y) + 0.5;
        if (ruv.x < 0.02 || ruv.x > 0.98 || ruv.y < 0.02 || ruv.y > 0.98) discard;
        float idx = floor(vPose + 0.5);
        vec2 cell = vec2(mod(idx, 2.0) * 0.5, (1.0 - floor(idx * 0.5)) * 0.5);
        vec4 tex = texture2D(uMap, cell + ruv * 0.5);
        if (tex.a < 0.02) discard;
        gl_FragColor = vec4(tex.rgb, tex.a * vAlpha);
        #include <colorspace_fragment>
      }
    `,
  });
  const kapokFallPoints = new THREE.Points(kapokFallGeo, kapokFallMat);
  kapokFallPoints.frustumCulled = false;
  scene.add(kapokFallPoints);

  function updateFallingKapok(time) {
    for (let i = 0; i < totalFallingPetals; i++) {
      const s = kapokSeeds[i];
      const em = kapokEmitters[s.emitterIdx];
      const gScale = em.feat ? clamp(em.feat.g, 0, 1) : 1;
      if (gScale < 0.18) {
        kapokData[i * 4 + 0] = 0;
        continue;
      }
      const age = (s.phase + time * s.speed) % 1;
      // Whole heavy kapok blossom falls shuttlecock-style during 0..0.78, then rests on ground ("落紅滿階") during 0.78..1.0
      const fallT = clamp(age / 0.78, 0, 1);
      const airFlutter = Math.sin(fallT * Math.PI);
      const breezeX = fallT * 0.044 + Math.sin(time * s.swayFreq + s.swayPhase) * 0.015 * airFlutter;
      const breezeZ = fallT * 0.020 + Math.cos(time * s.swayFreq * 0.85 + s.swayPhase) * 0.012 * airFlutter;

      const startY = em.groundY + em.riseY * gScale * (0.86 + 0.14 * s.oz);
      const wy = lerp(startY, em.groundY, Math.pow(fallT, 1.12)) + Math.sin(fallT * Math.PI * 2 + s.swayPhase) * 0.004 * (1 - fallT);

      kapokPos[i * 3 + 0] = em.x + s.ox * em.spread + breezeX;
      kapokPos[i * 3 + 1] = wy;
      kapokPos[i * 3 + 2] = em.z + s.oz * em.spread + breezeZ;

      const fadeIn = smooth(clamp(age / 0.12));
      const fadeOut = 1 - smooth(clamp((age - 0.82) / 0.18));
      kapokData[i * 4 + 0] = fadeIn * fadeOut * 0.96 * gScale;
      if (s.isCup) {
        const rock = Math.sin(time * s.swayFreq * 1.45 + s.swayPhase) * 0.28 * (1 - fallT);
        const groundLean = smooth(clamp((age - 0.75) / 0.08)) * s.restTilt;
        kapokData[i * 4 + 1] = s.spinBase + rock + groundLean;
      } else {
        kapokData[i * 4 + 1] = s.spinBase + (age < 0.78 ? time * s.spinVel : 0.78 * (s.spinVel / s.speed));
      }
      kapokData[i * 4 + 2] = s.sz;
      kapokData[i * 4 + 3] = s.pose;
    }
    kapokFallGeo.attributes.position.needsUpdate = true;
    kapokFallGeo.attributes.aData.needsUpdate = true;
  }
  updateFallingKapok(0);

  // Cooking Smoke
  const puffsPerSource = 7;
  const totalSmoke = smokeSources.length * puffsPerSource;
  const smokePos = new Float32Array(totalSmoke * 3);
  const smokeGeo = new THREE.BufferGeometry();
  smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));
  const smokePts = new THREE.Points(
    smokeGeo,
    new THREE.PointsMaterial({
      map: TEX.smokeTex,
      size: 0.075 * fat * TELE_MUL,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  );
  smokePts.frustumCulled = false;
  scene.add(smokePts);

  function updateCookingSmoke(time) {
    let idx = 0;
    for (let s = 0; s < smokeSources.length; s++) {
      const src = smokeSources[s];
      for (let p = 0; p < puffsPerSource; p++) {
        const age = (time * 0.22 + p / puffsPerSource + s * 0.31) % 1;
        smokePos[idx * 3 + 0] = src.x + age * 0.065 + Math.sin(time * 0.9 + p + s) * 0.014 * age;
        smokePos[idx * 3 + 1] = src.y + age * 0.19;
        smokePos[idx * 3 + 2] = src.z - age * 0.025;
        idx++;
      }
    }
    smokeGeo.attributes.position.needsUpdate = true;
  }
  updateCookingSmoke(0);

  const birdFlocks = [];
  for (const [bx, bz] of S.birds) {
    const flock = new THREE.Group();
    const segs = [];
    for (const [ox, oy, oz] of [[0, 0, 0], [-0.035, 0.014, 0.015], [0.038, 0.018, -0.012], [-0.068, 0.028, 0.028]]) {
      segs.push([[ox - 0.011, oy + 0.005, oz], [ox, oy, oz]], [[ox, oy, oz], [ox + 0.011, oy + 0.005, oz]]);
    }
    flock.add(fineLines(segs, INK, 0.72));
    flock.position.set(bx, 0.22, bz);
    scene.add(flock);
    birdFlocks.push({ flock, baseX: bx, baseZ: bz });
  }

    return {
      kapokFallScale,
      updateFallingKapok,
      updateCookingSmoke,
      birdFlocks,
    };
  }

  const ctx = {
    scene,
    TEX,
    S,
    DATA,
    FS,
    fat,
    JADE_TILE,
    toonOpts,
    matBrick,
    matPlaster,
    matSlateRoof,
    matJadeRoof,
    matPlinth,
    matTimber,
    matInkLine,
    gungbatPart,
    fineLines,
    makeGungbatRoof,
    makeGungbatTree,
    makeBananaClump,
    makeShopBanner,
    standTown,
    lingnaamWash,
    feats,
    smokeSources,
    swayingFlags,
    kapokTreeNodes,
  };

  return {
    ctx,
    populateMountainTrees,
    populateFloraGroves,
    finalizeAtmosphere,
  };
}
