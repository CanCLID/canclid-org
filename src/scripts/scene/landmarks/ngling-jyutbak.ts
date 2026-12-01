// @ts-nocheck
import * as THREE from 'three';
import { RED, INK, GROUND, INDIGO, TIMBER, JADE_TILE, clamp, smooth, lerp, seeded } from '../constants';

// 五嶺北界・粵北北江・順德水鄉地標：大庾嶺梅關古道、韶關南華寺靈照塔、順德清暉園
export function buildNglingJyutbakLandmarks(ctx) {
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
  // 五嶺大庾嶺（梅嶺）「梅關古道」（嚴格對照實景還原：張九齡鑿山開道深切峽谷斜層理石壁與兩側亂石護坡矮牆 ＋ 向上攀升過關之橫檻條石夾鵝卵石古驛道與路側排水石溝 ＋ 明代平頂無垛口前後雙重中空青磚關牆：北門紅字石額『南粵雄關』配外崖嵌入式圓首巨碑紅字『梅嶺』、南門微凸平頂四方穿孔胸牆配紅字石額『嶺南第一關』與門旁青石長聯碑刻 ＋ 兩門灰白花崗條石門礎護角、關城中空平台登城石級與崖頂垂蔭古梅翠竹）
  if (S.muigwaan) {
    const g = new THREE.Group();
    const matCobble = new THREE.MeshToonMaterial({ color: 0xb6b0a2, ...toonOpts });
    const matStepGranite = new THREE.MeshToonMaterial({ color: 0x9c988d, ...toonOpts });
    const matRubbleWall = new THREE.MeshToonMaterial({ color: 0x6e6a5c, ...toonOpts });
    const matPassBrick = new THREE.MeshToonMaterial({ map: TEX.brickTex, color: 0x676d72, ...toonOpts });
    const matBrickDark = new THREE.MeshToonMaterial({ color: 0x484f55, ...toonOpts });
    const matJambGranite = new THREE.MeshToonMaterial({ color: 0xcad0d4, ...toonOpts });
    const matPlaqueSlate = new THREE.MeshToonMaterial({ color: 0x2c3238, ...toonOpts });
    const matSteleGrey = new THREE.MeshToonMaterial({ color: 0x767874, ...toonOpts });
    const matCliffDark = new THREE.MeshToonMaterial({ color: 0x3b5358, ...toonOpts });
    const matCliffMoss = new THREE.MeshToonMaterial({ color: 0x4c665d, ...toonOpts });
    const matFernGreen = new THREE.MeshToonMaterial({ color: 0x386b3c, ...toonOpts });

    // Elevation profile of the ancient post road: climbs up from both approaches (±0.146) to the saddle summit (z = 0, y = 0.020)
    const roadYAt = (z) => {
      const u = clamp(Math.abs(z) / 0.146, 0, 1);
      return 0.002 + 0.018 * (1 - u * u * (1.15 - 0.15 * u));
    };
    const roadXAt = (z) => 0.005 * Math.sin((z / 0.146) * Math.PI * 0.65);

    // 1. Sloped Stepped River-Cobblestone & Stone-Riser Ancient Post Road ("橫檻青石級夾鵝卵石古驛道 ＋ 路側排水石溝", Photos 1–4!)
    const N_SEG = 40;
    const halfRoadW = 0.0150;
    const roadPos = new Float32Array((N_SEG + 1) * 2 * 3);
    const roadIdx = [];
    const curbL = [];
    const curbR = [];
    const gutterL = [];
    const gutterR = [];
    const stepRisers = [];
    const cobbleJoints = [];

    for (let i = 0; i <= N_SEG; i++) {
      const z = lerp(-0.146, 0.146, i / N_SEG);
      const cx = roadXAt(z);
      const y = roadYAt(z);
      const lx = cx - halfRoadW;
      const rx = cx + halfRoadW;
      roadPos[i * 6 + 0] = lx;
      roadPos[i * 6 + 1] = y;
      roadPos[i * 6 + 2] = z;
      roadPos[i * 6 + 3] = rx;
      roadPos[i * 6 + 4] = y;
      roadPos[i * 6 + 5] = z;

      curbL.push([lx + 0.0012, y + 0.0010, z]);
      curbR.push([rx - 0.0012, y + 0.0010, z]);
      if (Math.abs(z) > 0.024) {
        gutterL.push([lx - 0.0022, y + 0.0006, z]);
        gutterR.push([rx + 0.0022, y + 0.0006, z]);
      }
      // Broad transverse stone step risers along the sloped approaches (Photo 4!)
      if (Math.abs(z) > 0.018) {
        stepRisers.push([[lx + 0.0008, y + 0.0011, z], [rx - 0.0008, y + 0.0011, z]]);
      }
      // Irregular cobblestone & flagstone longitudinal joints
      if (i < N_SEG && i % 2 === 0) {
        const zNext = lerp(-0.146, 0.146, (i + 1) / N_SEG);
        const yNext = roadYAt(zNext);
        const cxNext = roadXAt(zNext);
        for (const off of [-0.0075, -0.0015, 0.0055]) {
          cobbleJoints.push([
            [cx + off, y + 0.0009, z],
            [cxNext + off * 0.85, yNext + 0.0009, zNext],
          ]);
        }
      }
      if (i < N_SEG) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        roadIdx.push(a, c, b, b, c, d);
      }
    }
    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.BufferAttribute(roadPos, 3));
    roadGeo.setIndex(roadIdx);
    roadGeo.computeVertexNormals();
    g.add(
      new THREE.Mesh(roadGeo, matCobble),
      fineLines([curbL, curbR], INK, 0.62),
      fineLines([gutterL, gutterR], 0x454a4e, 0.48),
      fineLines(stepRisers, 0x565249, 0.56),
      fineLines(cobbleJoints, 0x7c7669, 0.30),
    );

    // Granite threshold curb slabs at the North & South arch entrances (Photos 1 & 3!)
    for (const tz of [-0.024, 0.024]) {
      const thresh = gungbatPart(new THREE.BoxGeometry(0.031, 0.0022, 0.0046), matStepGranite, 24);
      thresh.position.set(roadXAt(tz), roadYAt(tz) + 0.0014, tz);
      g.add(thresh);
    }

    // 2. Authentic Roofless Double-Walled Ming Blue-Brick Pass Enclosure ("前後雙重中空無頂平頂青磚關城", Photos 1, 2, 3!!)
    const yPassFloor = 0.020;
    const archR = 0.0156;
    const ySpring = yPassFloor + 0.0175; // 0.0375 -> arch crown at 0.0531
    const wallThick = 0.0115;

    // 2A. Northern Gate Wall (facing -Z Jiangxi Dayu, Photos 1 & 2 foreground: flat top, extended East/+X wing, no battlements!)
    const zNorthOut = -0.0215;
    const yNorthTop = 0.0695;
    const northSh = new THREE.Shape();
    northSh.moveTo(-0.043, yPassFloor - 0.003);
    northSh.lineTo(-archR, yPassFloor - 0.003);
    northSh.lineTo(-archR, ySpring);
    northSh.absarc(0, ySpring, archR, Math.PI, 0, true);
    northSh.lineTo(archR, yPassFloor - 0.003);
    northSh.lineTo(0.054, yPassFloor - 0.003); // Extended brick wing onto left/East rock ledge in Photo 1!
    northSh.lineTo(0.054, yNorthTop);
    northSh.lineTo(-0.043, yNorthTop);
    northSh.closePath();
    const northGeo = new THREE.ExtrudeGeometry(northSh, { depth: wallThick, bevelEnabled: false, curveSegments: 16 });
    northGeo.translate(0, 0, zNorthOut);
    g.add(gungbatPart(northGeo, matPassBrick, 22));

    // Flat weathered brick parapet coping along top of Northern Wall (Photo 1 & 2)
    const northCoping = gungbatPart(new THREE.BoxGeometry(0.098, 0.0020, wallThick + 0.0012), matBrickDark, 24);
    northCoping.position.set(0.0055, yNorthTop + 0.0011, zNorthOut + wallThick * 0.5);
    g.add(northCoping);

    // 2B. Southern Gate Wall (facing +Z Guangdong Nanxiong, Photo 2 rear & Photo 3: slightly raised center step + 4 square through-holes!)
    const zSouthIn = 0.0100; // Leaves a true 0.020m hollow roofless courtyard between North & South walls!
    const ySouthWing = 0.0695;
    const ySouthMid = 0.0732;
    const southSh = new THREE.Shape();
    southSh.moveTo(-0.044, yPassFloor - 0.003);
    southSh.lineTo(-archR, yPassFloor - 0.003);
    southSh.lineTo(-archR, ySpring);
    southSh.absarc(0, ySpring, archR, Math.PI, 0, true);
    southSh.lineTo(archR, yPassFloor - 0.003);
    southSh.lineTo(0.044, yPassFloor - 0.003);
    southSh.lineTo(0.044, ySouthWing);
    southSh.lineTo(0.013, ySouthWing);
    southSh.lineTo(0.013, ySouthMid);
    southSh.lineTo(-0.013, ySouthMid);
    southSh.lineTo(-0.013, ySouthWing);
    southSh.lineTo(-0.044, ySouthWing);
    southSh.closePath();

    // 4 signature square beam/lookout holes pierced through upper Southern Wall (Photos 2, 3, 4!)
    for (const hx of [-0.0265, -0.0185, 0.0185, 0.0265]) {
      const sqHole = new THREE.Path();
      const hw = 0.0021;
      const hy = 0.0646;
      sqHole.moveTo(hx - hw, hy - hw);
      sqHole.lineTo(hx + hw, hy - hw);
      sqHole.lineTo(hx + hw, hy + hw);
      sqHole.lineTo(hx - hw, hy + hw);
      sqHole.closePath();
      southSh.holes.push(sqHole);
    }
    const southGeo = new THREE.ExtrudeGeometry(southSh, { depth: wallThick, bevelEnabled: false, curveSegments: 16 });
    southGeo.translate(0, 0, zSouthIn);
    g.add(gungbatPart(southGeo, matPassBrick, 22));

    // 2C. Hollow Courtyard Connecting Side Walls + Right-Side (-X) Narrow Access Stairs (Photo 2 bird's-eye view!!)
    const innerSpanZ = zSouthIn - (zNorthOut + wallThick) - 0.0008; // 0.0192, cleanly inset!
    for (const sideX of [-1, 1]) {
      const sideWall = gungbatPart(new THREE.BoxGeometry(0.012, 0.046, innerSpanZ), matPassBrick, 24);
      sideWall.position.set(sideX * 0.036, yPassFloor + 0.023, 0);
      const sideParapet = gungbatPart(new THREE.BoxGeometry(0.0052, 0.0055, innerSpanZ + wallThick * 1.8), matBrickDark, 24);
      sideParapet.position.set(sideX * 0.0405, 0.0708, 0);
      g.add(sideWall, sideParapet);
    }
    // Stepped brick/stone ramp climbing inside the West (-X, viewer's right in Photo 2!) wall of the hollow enclosure
    for (let st = 0; st < 5; st++) {
      const stepBlk = gungbatPart(new THREE.BoxGeometry(0.0068, 0.0032, 0.0034), matStepGranite, 24);
      stepBlk.position.set(-0.0265, 0.053 + st * 0.0034, -0.0075 + st * 0.0036);
      g.add(stepBlk);
    }

    // 2D. Double-Ringed Brick Voussoirs + Pale-Grey Granite Lower Jamb Stones + Plaques & Side Couplet Steles!
    const archRings = [];
    for (const fz of [zNorthOut - 0.0006, zSouthIn + wallThick + 0.0006]) {
      for (const rOff of [0.0016, 0.0044]) {
        const ring = [];
        for (let k = 0; k <= 16; k++) {
          const a = Math.PI - (k / 16) * Math.PI;
          ring.push([Math.cos(a) * (archR + rOff), ySpring + Math.sin(a) * (archR + rOff), fz]);
        }
        archRings.push(ring);
      }
      // Pale-grey vertical granite corner jamb blocks ("左右灰白花崗條石門礎護角", Photos 1 & 3!)
      for (const sideX of [-1, 1]) {
        const jamb = gungbatPart(new THREE.BoxGeometry(0.0048, 0.0168, 0.0032), matJambGranite, 24);
        jamb.position.set(sideX * (archR + 0.0022), yPassFloor + 0.0088, fz + (fz < 0 ? 0.0012 : -0.0012));
        g.add(jamb);
      }
    }
    g.add(fineLines(archRings, INK, 0.72));

    // North Plaque: Dark bluestone with 4 bold cinnabar-red characters 「南粵雄關」 (Photos 1 & 2!)
    const zNorthPlaque = zNorthOut - 0.0012;
    const northPlaque = gungbatPart(new THREE.BoxGeometry(0.025, 0.0076, 0.0018), matPlaqueSlate, 24);
    northPlaque.position.set(0, 0.0605, zNorthPlaque);
    g.add(northPlaque);
    const northGlyphs = [];
    for (const gx of [-0.0084, -0.0028, 0.0028, 0.0084]) {
      northGlyphs.push(
        [[gx - 0.0015, 0.0618, zNorthPlaque - 0.0012], [gx + 0.0015, 0.0618, zNorthPlaque - 0.0012]],
        [[gx, 0.0626, zNorthPlaque - 0.0012], [gx, 0.0584, zNorthPlaque - 0.0012]],
      );
    }
    g.add(fineLines(northGlyphs, RED, 0.96));

    // South Plaque: Dark bluestone with 5 cinnabar-red characters 「嶺南第一關」 + sprouting green ferns + 2 vertical bluestone couplet steles (Photo 3!!)
    const zSouthPlaque = zSouthIn + wallThick + 0.0012;
    const southPlaque = gungbatPart(new THREE.BoxGeometry(0.026, 0.0076, 0.0018), matPlaqueSlate, 24);
    southPlaque.position.set(0, 0.0605, zSouthPlaque);
    g.add(southPlaque);
    const southGlyphs = [];
    for (const gx of [-0.0092, -0.0046, 0.0, 0.0046, 0.0092]) {
      southGlyphs.push(
        [[gx - 0.0012, 0.0616, zSouthPlaque + 0.0012], [gx + 0.0012, 0.0616, zSouthPlaque + 0.0012]],
        [[gx, 0.0625, zSouthPlaque + 0.0012], [gx, 0.0585, zSouthPlaque + 0.0012]],
      );
    }
    g.add(fineLines(southGlyphs, RED, 0.96));

    // Green fern tufts along the southern plaque sill (Photo 3!)
    for (const fx of [-0.007, 0.0, 0.008]) {
      const fern = gungbatPart(new THREE.SphereGeometry(0.0028, 6, 5), matFernGreen, 28);
      fern.scale.set(1.5, 0.7, 0.9);
      fern.position.set(fx, 0.0558, zSouthPlaque + 0.0008);
      g.add(fern);
    }

    // Two vertical inlaid bluestone couplet tablets flanking the Southern Arch ("梅止行人渴 / 關防暴客來", Photo 3!)
    const coupletGlyphs = [];
    for (const sideX of [-1, 1]) {
      const cTab = gungbatPart(new THREE.BoxGeometry(0.0042, 0.0175, 0.0016), matPlaqueSlate, 24);
      cTab.position.set(sideX * 0.0235, 0.0435, zSouthPlaque);
      g.add(cTab);
      for (let row = 0; row < 5; row++) {
        const cy = 0.050 - row * 0.0032;
        coupletGlyphs.push([
          [sideX * 0.0235 - 0.0009, cy, zSouthPlaque + 0.0011],
          [sideX * 0.0235 + 0.0009, cy, zSouthPlaque + 0.0011],
        ]);
      }
    }
    g.add(fineLines(coupletGlyphs, 0xc8c4b8, 0.72));

    // 3. Steep Chiselled Sedimentary Gorge Cliffs & Sloped Rubble Retaining Walls ("兩側劈削斜層理石壁 ＋ 亂石護坡矮牆", Photos 1–4!!)
    // West (-X, right side when looking South in Photos 1 & 2) & East (+X, left side when looking South in Photos 1 & 2)
    const strataLines = [];
    for (const sideX of [-1, 1]) {
      // Main high chiselled gorge cliff tightly abutting the brick gate walls
      const cliffCore = gungbatPart(new THREE.BoxGeometry(0.046, 0.078, 0.092), matCliffDark, 20);
      cliffCore.position.set(sideX * 0.068, 0.040, -0.002);
      cliffCore.rotation.z = sideX * 0.09; // Natural tilted sedimentary bedding!
      const cliffPeak = gungbatPart(new THREE.ConeGeometry(0.036, 0.048, 6), matCliffMoss, 18);
      cliffPeak.scale.set(0.95, 1.0, 1.35);
      cliffPeak.position.set(sideX * 0.074, 0.092, -0.004);
      cliffPeak.rotation.y = sideX * 0.35;

      // North & South flanking rock shoulders narrowing the gorge entrance
      const cragNorth = gungbatPart(new THREE.BoxGeometry(0.036, 0.056, 0.048), matCliffMoss, 20);
      cragNorth.position.set(sideX * 0.054, 0.029, -0.058);
      cragNorth.rotation.y = -sideX * 0.14;
      cragNorth.rotation.z = sideX * 0.12;
      const cragSouth = gungbatPart(new THREE.BoxGeometry(0.036, 0.054, 0.048), matCliffMoss, 20);
      cragSouth.position.set(sideX * 0.054, 0.028, 0.058);
      cragSouth.rotation.y = sideX * 0.14;
      cragSouth.rotation.z = sideX * 0.12;
      g.add(cliffCore, cliffPeak, cragNorth, cragSouth);

      // Diagonal chiselled sedimentary rock-cleavage lines along inner gorge faces
      const innerFaceX = sideX * 0.033;
      for (const sz of [-0.065, -0.042, 0.038, 0.062]) {
        strataLines.push([
          [innerFaceX, 0.016, sz - 0.008],
          [innerFaceX + sideX * 0.004, 0.048, sz + 0.008],
        ]);
      }

      // Sloped dry-laid rubble stone retaining walls lining the North & South road trenches (Photos 1 & 4!!)
      for (const dirZ of [-1, 1]) {
        // Leave space on West-North (-X, -Z) right at z = -0.048 for the recessed 「梅嶺」 cliff stele!
        const zStart = sideX < 0 && dirZ < 0 ? -0.074 : dirZ * 0.072;
        const zEnd = dirZ * 0.132;
        const zMid = (zStart + zEnd) * 0.5;
        const wallLen = Math.abs(zEnd - zStart);
        const rubble = gungbatPart(new THREE.BoxGeometry(0.012, 0.022, wallLen), matRubbleWall, 22);
        rubble.position.set(sideX * 0.0255, roadYAt(zMid) + 0.010, zMid);
        rubble.rotation.x = dirZ * 0.11;
        rubble.rotation.z = sideX * 0.14;
        g.add(rubble);
      }
    }
    g.add(fineLines(strataLines, INK, 0.46));

    // 4. Iconic Tall Round-Topped 「梅嶺」 Cinnabar-Red Cliff Stele ("北門外右側岩壁鑲嵌圓首巨碑紅字『梅嶺』", Photos 1 & 2!!)
    // Placed on the West (-X) cliff face at z = -0.047 (viewer's RIGHT when looking South at 「南粵雄關」, exact match to Photos 1 & 2!)
    const steleSh = new THREE.Shape();
    const stW = 0.0072;
    const stStraightH = 0.024;
    steleSh.moveTo(-stW, 0);
    steleSh.lineTo(stW, 0);
    steleSh.lineTo(stW, stStraightH);
    steleSh.absarc(0, stStraightH, stW, 0, Math.PI, false);
    steleSh.closePath();
    const steleGeo = new THREE.ExtrudeGeometry(steleSh, { depth: 0.0038, bevelEnabled: false, curveSegments: 12 });
    steleGeo.rotateY(Math.PI / 2); // Extruded toward +X (facing inward across the post road!)
    const steleGrp = new THREE.Group();
    steleGrp.add(gungbatPart(steleGeo, matSteleGrey, 22));

    // Bold cinnabar-red calligraphy strokes for 「梅」(upper) and 「嶺」(lower) on the +X face (x = 0.0044)
    const sxFace = 0.0044;
    steleGrp.add(
      fineLines(
        [
          // 「梅」
          [[sxFace, 0.0265, -0.0042], [sxFace, 0.0175, -0.0042]],
          [[sxFace, 0.0242, -0.0056], [sxFace, 0.0242, -0.0020]],
          [[sxFace, 0.0255, -0.0008], [sxFace, 0.0255, 0.0045]],
          [[sxFace, 0.0222, -0.0012], [sxFace, 0.0180, 0.0042]],
          [[sxFace, 0.0180, 0.0042], [sxFace, 0.0228, 0.0044]],
          [[sxFace, 0.0204, -0.0015], [sxFace, 0.0204, 0.0048]],
          // 「嶺」
          [[sxFace, 0.0148, -0.0038], [sxFace, 0.0148, 0.0038]],
          [[sxFace, 0.0160, 0.0000], [sxFace, 0.0132, 0.0000]],
          [[sxFace, 0.0120, -0.0042], [sxFace, 0.0048, -0.0042]],
          [[sxFace, 0.0118, 0.0002], [sxFace, 0.0118, 0.0046]],
          [[sxFace, 0.0098, 0.0004], [sxFace, 0.0055, 0.0044]],
          [[sxFace, 0.0055, 0.0044], [sxFace, 0.0098, 0.0044]],
        ],
        RED,
        0.98,
      ),
    );
    steleGrp.position.set(-0.0325, roadYAt(-0.047) + 0.0015, -0.047);
    steleGrp.rotation.y = 0.24; // Angled slightly North-East so it faces both overhead/North-looking-South & road viewers!
    g.add(steleGrp);

    // Low stone curb blocks at the foot of the 「梅嶺」 stele (Photos 1 & 2!)
    for (const cz of [-0.036, -0.047, -0.059]) {
      const curbBlk = gungbatPart(new THREE.BoxGeometry(0.0052, 0.0036, 0.0088), matStepGranite, 24);
      curbBlk.position.set(-0.022, roadYAt(cz) + 0.0022, cz);
      g.add(curbBlk);
    }

    // 5. Overhanging Cliff-Top Plum Trees & Gorge Greenery ("崖頂垂蔭古梅與翠竹蒼木", planted high on the cliffs so the road & both arches stay completely clear!)
    for (const [tx, ty, tz, sc, mode] of [
      [-0.072, 0.076, -0.032, 0.86, 'plum'],
      [0.074, 0.076, -0.026, 0.84, 'plum'],
      [-0.068, 0.072, 0.036, 0.82, 'banyan'],
      [0.070, 0.074, 0.032, 0.86, 'plum'],
      [-0.056, 0.052, 0.074, 0.76, 'pine'],
      [0.056, 0.052, -0.076, 0.78, 'plum'],
    ]) {
      const tr = makeGungbatTree(sc, mode);
      tr.position.set(tx, ty, tz);
      g.add(tr);
    }

    // Align (-0.20 rad) perpendicular to the WSW–ENE strike of 大庾嶺 so the chiselled gorge bridges the mountain saddle!
    standTown(g, S.muigwaan, -0.20, false);
  }

  // 韶關曹溪「南華寺靈照塔」（五層八角樓閣式磚塔：素白灰牆配朱紅倚柱券門與鵝黃細邊 ＋ 五重疊澀黃綠琉璃腰簷 ＋ 八角攢尖飛翹脊飾與寶葫蘆塔剎 ＋ 青石雕花欄杆與綠瓦配殿）
  if (S.lingziu) {
    const g = new THREE.Group();
    const matPagodaWall = new THREE.MeshToonMaterial({ map: TEX.lingziuWallTex, ...toonOpts });
    const matOchreEave = new THREE.MeshToonMaterial({ color: 0xd8a63c, ...toonOpts });
    const matStoneRail = new THREE.MeshToonMaterial({ color: 0x768980, ...toonOpts });
    const matLotusBase = new THREE.MeshToonMaterial({ color: 0x8e3324, ...toonOpts });
    const matGoldGourd = new THREE.MeshToonMaterial({ color: 0xdfb042, ...toonOpts });

    // Helper: Octagonal prism with UV v mapped cleanly to [v0, v1] of lingziuWallTex
    function makeOctStory(rTop, rBot, h, v0, v1) {
      const geo = new THREE.CylinderGeometry(rTop, rBot, h, 8, 1, true);
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setY(i, lerp(v0, v1, uv.getY(i)));
      }
      return gungbatPart(geo, matPagodaWall, 20);
    }

    // Helper: 2-tier corbelled octagonal glazed-tile eave ("疊澀鵝黃牙子磚 ＋ 翠綠琉璃瓦簷")
    function makeOctEave(rInner, yBase) {
      const eg = new THREE.Group();
      const corbel = gungbatPart(new THREE.CylinderGeometry(rInner + 0.0055, rInner + 0.001, 0.0045, 8), matOchreEave, 20);
      corbel.position.y = yBase + 0.0022;
      const skirt = gungbatPart(new THREE.CylinderGeometry(rInner + 0.0035, rInner + 0.0115, 0.0060, 8), matJadeRoof, 20);
      skirt.position.y = yBase + 0.0072;
      eg.add(corbel, skirt);
      return eg;
    }

    // 1. Two-tier octagonal stone Sumeru pedestal ("八角青石須彌座")
    const base1 = gungbatPart(new THREE.CylinderGeometry(0.068, 0.071, 0.008, 8), matPlinth, 20);
    base1.position.y = 0.004;
    const base2 = gungbatPart(new THREE.CylinderGeometry(0.060, 0.063, 0.008, 8), matPlinth, 20);
    base2.position.y = 0.012;
    g.add(base1, base2);

    // 2. Five Tapering Octagonal Stories + Five Corbelled Glazed-Tile Eaves (Photos 1, 2, 3!)
    const stories = [
      { rBot: 0.056, rTop: 0.054, h: 0.056, v0: 0.0, v1: 0.5 }, // 1F (tall two-register ground story)
      { rBot: 0.050, rTop: 0.048, h: 0.036, v0: 0.5, v1: 1.0 }, // 2F
      { rBot: 0.045, rTop: 0.043, h: 0.033, v0: 0.5, v1: 1.0 }, // 3F
      { rBot: 0.040, rTop: 0.038, h: 0.030, v0: 0.5, v1: 1.0 }, // 4F
      { rBot: 0.035, rTop: 0.033, h: 0.027, v0: 0.5, v1: 1.0 }, // 5F
    ];

    let curY = 0.016;
    for (const st of stories) {
      const body = makeOctStory(st.rTop, st.rBot, st.h, st.v0, st.v1);
      body.position.y = curY + st.h / 2;
      g.add(body);
      curY += st.h;
      g.add(makeOctEave(st.rTop, curY));
      curY += 0.0102;
    }

    // 3. Top Octagonal Glazed-Tile Pyramid Roof + 8 Upturned Corner Ridge Beasts ("八角攢尖頂與飛翹脊獸") + Gourd Steeple ("覆缽寶葫蘆塔剎")
    const topCapH = 0.015;
    const topRoof = gungbatPart(new THREE.ConeGeometry(0.040, topCapH, 8), matJadeRoof, 18);
    topRoof.position.y = curY + topCapH / 2 - 0.001;
    g.add(topRoof);

    // 8 upturned corner ridge crests silhouetted at the 5th-story eave corners (Photos 1, 2, 3!)
    const ridgeCrestSegs = [];
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2;
      const sx = Math.sin(ang);
      const cz = Math.cos(ang);
      ridgeCrestSegs.push([
        [sx * 0.014, curY + topCapH * 0.72, cz * 0.014],
        [sx * 0.038, curY + 0.001, cz * 0.038],
        [sx * 0.043, curY + 0.010, cz * 0.043],
      ]);
    }
    g.add(fineLines(ridgeCrestSegs, INK, 0.88));

    // Reddish-brown inverted lotus bowl ("覆缽露盤") + golden-bronze double-bulb gourd steeple ("寶葫蘆塔剎")
    const steepleY = curY + topCapH - 0.002;
    const bowl = gungbatPart(new THREE.SphereGeometry(0.013, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), matLotusBase, 26);
    bowl.scale.set(1, 0.72, 1);
    bowl.position.y = steepleY;
    const gourdLow = gungbatPart(new THREE.SphereGeometry(0.0068, 10, 8), matGoldGourd, 28);
    gourdLow.position.y = steepleY + 0.012;
    const gourdHigh = gungbatPart(new THREE.SphereGeometry(0.0050, 10, 8), matGoldGourd, 28);
    gourdHigh.scale.set(1, 1.25, 1);
    gourdHigh.position.y = steepleY + 0.021;
    g.add(bowl, gourdLow, gourdHigh);

    // 4. Carved Green-Stone Courtyard Balustrade ("青石雕花欄杆", Photo 3) + Adjacent Green-Glazed Temple Side Hall + Caoxi Pines
    const railWall = gungbatPart(new THREE.BoxGeometry(0.118, 0.015, 0.005), matStoneRail);
    railWall.position.set(0, 0.0075, 0.078);
    g.add(railWall);
    for (const px of [-0.056, -0.028, 0, 0.028, 0.056]) {
      const post = gungbatPart(new THREE.BoxGeometry(0.006, 0.022, 0.007), matStoneRail);
      post.position.set(px, 0.011, 0.078);
      g.add(post);
    }

    const sideHall = gungbatPart(new THREE.BoxGeometry(0.076, 0.048, 0.058), matPlaster);
    sideHall.position.set(0.092, 0.024, -0.022);
    const sideRoof = makeGungbatRoof(0.084, 0.064, 0.022, matJadeRoof);
    sideRoof.position.set(0.092, 0.048, -0.022);
    const pineLeft = makeGungbatTree(0.92, 'pine');
    pineLeft.position.set(-0.086, 0, 0.032);
    const banyanFront = makeGungbatTree(0.76, 'banyan');
    banyanFront.position.set(0.068, 0, 0.048);
    // Famous 500-year-old Caoxi Ancient Glyptostrobus swamp cypresses ("南華寺卓錫泉千年古水松")!
    const coukaiWaterPine1 = makeGungbatTree(1.12, 'waterpine');
    coukaiWaterPine1.position.set(-0.074, 0, -0.054);
    const coukaiWaterPine2 = makeGungbatTree(0.94, 'waterpine');
    coukaiWaterPine2.position.set(0.036, 0, -0.068);
    g.add(sideHall, sideRoof, pineLeft, banyanFront, coukaiWaterPine1, coukaiWaterPine2);

    standTown(g, S.lingziu, Math.PI / 8 + 0.16, false);
  }

  // ---- VIGNETTE 2: 佛山順德「清暉園」（嶺南四大名園微縮水庭：八角壁裂池與石灣陶塑九龍戲珠噴泉 ＋ 高聳內凹重簷八角留芬閣／半月亭 ＋ 波浪瓦脊三孔漏窗水廊 ＋ 碧溪草堂臨水荷花榭 ＋ 六角飛翹角亭 ＋ 鳳來峰英石假山）
  if (S.cingfai) {
    const g = new THREE.Group();
    const matPondWater = new THREE.MeshBasicMaterial({ map: TEX.lotusPondTex });
    const matRedCol = new THREE.MeshToonMaterial({ color: 0x7c2920, ...toonOpts });
    const matManchuGlass = new THREE.MeshToonMaterial({ color: 0x3b685e, ...toonOpts });
    const matSekwaanGlaze = new THREE.MeshToonMaterial({ color: 0x9c3626, ...toonOpts });
    const matWarmTile = new THREE.MeshToonMaterial({ map: TEX.slateRoofTex, color: 0xd8cfc2, ...toonOpts });

    // 1. Garden Courtyard Stone Foundation + Recessed Emerald Lotus Pond (West) & Octagonal Dragon Pool (East/Front)
    const deck = gungbatPart(new THREE.BoxGeometry(0.285, 0.010, 0.225), matPlinth);
    deck.position.set(0, 0.005, 0);
    g.add(deck);

    // West/Central Emerald Lotus Square Pond ("荷花大方池", Photos 2, 4, 5, 6)
    const lotusWater = new THREE.Mesh(new THREE.PlaneGeometry(0.145, 0.145), matPondWater);
    lotusWater.rotation.x = -Math.PI / 2;
    lotusWater.position.set(-0.052, 0.0108, 0.018);
    const pondCurb = fineLines(
      [[[-0.125, 0.012, -0.055], [0.020, 0.012, -0.055], [0.020, 0.012, 0.090], [-0.125, 0.012, 0.090], [-0.125, 0.012, -0.055]]],
      INK,
      0.75,
    );
    g.add(lotusWater, pondCurb);

    // Front-Right Octagonal Pool ("八角壁裂池") + Carved Stone Balustrade + Sekwaan "九龍戲珠" Dragon Fountain (Photos 1 & 3!)
    const octX = 0.068, octZ = 0.048, octR = 0.048;
    const octPoolWater = new THREE.Mesh(new THREE.CircleGeometry(octR - 0.003, 8), matPondWater);
    octPoolWater.rotation.x = -Math.PI / 2;
    octPoolWater.position.set(octX, 0.011, octZ);
    const octRail = gungbatPart(new THREE.CylinderGeometry(octR, octR, 0.011, 8, 1, true), matPlaster, 18);
    octRail.position.set(octX, 0.0155, octZ);
    g.add(octPoolWater, octRail);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      const post = gungbatPart(new THREE.BoxGeometry(0.0045, 0.016, 0.0045), matPlaster);
      post.position.set(octX + Math.sin(a) * octR, 0.018, octZ + Math.cos(a) * octR);
      g.add(post);
    }
    // Sekwaan ceramic Dragon-Playing-Pearl central fountain + 4 surrounding crimson dragon-carp sculptures in pool!
    const ftnBasin = gungbatPart(new THREE.CylinderGeometry(0.016, 0.012, 0.008, 12), matPlinth, 24);
    ftnBasin.position.set(octX, 0.015, octZ);
    const ftnPillar = gungbatPart(new THREE.CylinderGeometry(0.0055, 0.0085, 0.032, 8), matManchuGlass, 24);
    ftnPillar.position.set(octX, 0.033, octZ);
    const dragonHorns = gungbatPart(new THREE.CylinderGeometry(0.012, 0.005, 0.007, 6), matSekwaanGlaze, 24);
    dragonHorns.position.set(octX, 0.030, octZ);
    const redPearl = new THREE.Mesh(new THREE.SphereGeometry(0.0052, 10, 10), new THREE.MeshBasicMaterial({ color: RED }));
    redPearl.position.set(octX, 0.052, octZ);
    g.add(ftnBasin, ftnPillar, dragonHorns, redPearl);
    for (const [dx, dz] of [[-0.022, -0.018], [0.022, -0.018], [-0.022, 0.020], [0.022, 0.020]]) {
      const carp = gungbatPart(new THREE.ConeGeometry(0.0045, 0.013, 6), matSekwaanGlaze, 24);
      carp.position.set(octX + dx, 0.017, octZ + dz);
      g.add(carp);
    }

    // 2. Centerpiece Steep-Spired Double-Eave Octagonal Pavilion ("留芬閣／半月亭", Photos 1 & 3!)
    {
      const pav = new THREE.Group();
      const r1 = 0.042;
      // Ground floor octagonal Manchurian stained-glass lattice core + 8 crimson columns + hanging red lanterns
      const core1 = gungbatPart(new THREE.CylinderGeometry(r1 * 0.76, r1 * 0.76, 0.042, 8), matTimber, 20);
      core1.position.y = 0.031;
      pav.add(core1);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const col = gungbatPart(new THREE.CylinderGeometry(0.0022, 0.0024, 0.044, 6), matRedCol, 28);
        col.position.set(Math.sin(a) * r1 * 0.92, 0.032, Math.cos(a) * r1 * 0.92);
        pav.add(col);
        if (k % 2 === 0) {
          const lant = new THREE.Mesh(new THREE.SphereGeometry(0.0038, 8, 8), new THREE.MeshBasicMaterial({ color: RED }));
          lant.scale.y = 1.25;
          lant.position.set(Math.sin(a) * (r1 + 0.006), 0.049, Math.cos(a) * (r1 + 0.006));
          pav.add(lant);
        }
      }
      // Flaring lower octagonal grey-tile eave
      const eave1 = gungbatPart(new THREE.CylinderGeometry(r1 * 0.72, r1 * 1.22, 0.016, 8), matWarmTile, 18);
      eave1.position.y = 0.060;
      // 2nd-story octagonal Manchurian clerestory window band (Photos 1 & 3!)
      const clerestory = gungbatPart(new THREE.CylinderGeometry(r1 * 0.68, r1 * 0.68, 0.018, 8), matManchuGlass, 20);
      clerestory.position.y = 0.075;
      // High-spired concave conical upper roof ("高聳內凹攢尖筒瓦頂", Photos 1 & 3!)
      const spLow = gungbatPart(new THREE.CylinderGeometry(r1 * 0.42, r1 * 0.98, 0.022, 8), matWarmTile, 18);
      spLow.position.y = 0.094;
      const spMid = gungbatPart(new THREE.CylinderGeometry(r1 * 0.16, r1 * 0.42, 0.026, 8), matWarmTile, 18);
      spMid.position.y = 0.118;
      const spTop = gungbatPart(new THREE.ConeGeometry(r1 * 0.16, 0.024, 8), matWarmTile, 18);
      spTop.position.y = 0.143;
      const finial = gungbatPart(new THREE.SphereGeometry(0.0042, 8, 8), matPlaster, 26);
      finial.position.y = 0.156;
      pav.add(eave1, clerestory, spLow, spMid, spTop, finial);
      pav.position.set(0.066, 0, -0.046);
      g.add(pav);
    }

    // 3. Signature Undulating Wave-Crested Pierced-Window Bridge Wall ("波浪瓦脊三孔漏窗水廊", Photos 2, 5, 7!)
    {
      const ww = 0.118, wh = 0.036;
      const wSh = new THREE.Shape();
      wSh.moveTo(-ww / 2, 0);
      wSh.lineTo(ww / 2, 0);
      // Sinusoidal 3-crest wave top edge!
      for (let i = 24; i >= 0; i--) {
        const u = i / 24;
        const x = lerp(-ww / 2, ww / 2, u);
        const y = wh + Math.sin(u * Math.PI * 3) * 0.008;
        wSh.lineTo(x, y);
      }
      wSh.closePath();
      // Pierce 3 large arched viewing windows right through the grey-brick garden wall!
      for (const hx of [-0.036, 0, 0.036]) {
        const hole = new THREE.Path();
        hole.moveTo(hx - 0.011, 0.008);
        hole.lineTo(hx + 0.011, 0.008);
        hole.absarc(hx, 0.018, 0.011, 0, Math.PI, false);
        hole.closePath();
        wSh.holes.push(hole);
      }
      const wallGeo = new THREE.ExtrudeGeometry(wSh, { depth: 0.008, bevelEnabled: false, curveSegments: 10 });
      wallGeo.translate(0, 0, -0.004);
      const waveWall = gungbatPart(wallGeo, matBrick, 20);
      waveWall.position.set(-0.048, 0.011, -0.022);
      g.add(waveWall);

      // Wave-shaped golden-brown glazed tile coping ridge along the undulating crest + green ceramic lattice strips!
      const crestPts = [];
      for (let i = 0; i <= 24; i++) {
        const u = i / 24;
        crestPts.push(new THREE.Vector3(-0.048 + lerp(-ww / 2, ww / 2, u), 0.011 + wh + Math.sin(u * Math.PI * 3) * 0.008 + 0.0015, -0.022));
      }
      g.add(gungbatPart(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(crestPts), 24, 0.0026, 6, false), matWarmTile, 26));
      for (const gx of [-0.018, 0.018]) {
        const lattice = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.020, 0.009), matJadeRoof);
        lattice.position.set(-0.048 + gx, 0.028, -0.022);
        g.add(lattice);
      }
    }

    // 4. Cantilevered Waterside Lotus Hall ("碧溪草堂／澄漪水榭", Photo 4) on West Bank + Red Lanterns
    {
      const hall = new THREE.Group();
      const platform = gungbatPart(new THREE.BoxGeometry(0.062, 0.005, 0.082), matTimber);
      platform.position.y = 0.014;
      const body = gungbatPart(new THREE.BoxGeometry(0.052, 0.042, 0.072), matTimber);
      body.position.y = 0.037;
      const roof = makeGungbatRoof(0.074, 0.058, 0.026, matSlateRoof);
      roof.rotation.y = Math.PI / 2;
      roof.position.y = 0.058;
      // Overhanging dark wooden lotus-pond railing + two glowing red lanterns (Photo 4!)
      const rail = gungbatPart(new THREE.BoxGeometry(0.004, 0.011, 0.078), matTimber);
      rail.position.set(0.029, 0.021, 0);
      for (const lz of [-0.028, 0.028]) {
        const lant = new THREE.Mesh(new THREE.SphereGeometry(0.0048, 8, 8), new THREE.MeshBasicMaterial({ color: RED }));
        lant.scale.y = 1.25;
        lant.position.set(0.030, 0.052, lz);
        hall.add(lant);
      }
      hall.add(platform, body, roof, rail);
      hall.position.set(-0.112, 0, 0.032);
      g.add(hall);
    }

    // 5. Double-Eave Upturned-Horn Hexagonal Pavilion ("重簷六角飛翹角亭", Photos 6 & 8!) on South-West/Center Bank
    {
      const hex = new THREE.Group();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const col = gungbatPart(new THREE.CylinderGeometry(0.0018, 0.0020, 0.038, 6), matRedCol, 28);
        col.position.set(Math.sin(a) * 0.020, 0.030, Math.cos(a) * 0.020);
        hex.add(col);
      }
      const e1 = gungbatPart(new THREE.CylinderGeometry(0.016, 0.030, 0.010, 6), matSlateRoof, 18);
      e1.position.y = 0.052;
      const neck = gungbatPart(new THREE.CylinderGeometry(0.015, 0.015, 0.014, 6), matRedCol, 20);
      neck.position.y = 0.063;
      const e2 = gungbatPart(new THREE.ConeGeometry(0.028, 0.020, 6), matSlateRoof, 18);
      e2.position.y = 0.079;
      // Dramatic skyward-flared Lingnan eave horns ("高翹飛簷角", Photo 8!)
      const hornSegs = [];
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const sx = Math.sin(a), cz = Math.cos(a);
        hornSegs.push(
          [[sx * 0.024, 0.049, cz * 0.024], [sx * 0.035, 0.059, cz * 0.035]],
          [[sx * 0.022, 0.071, cz * 0.022], [sx * 0.033, 0.084, cz * 0.033]],
        );
      }
      hex.add(e1, neck, e2, fineLines(hornSegs, INK, 0.90));
      hex.position.set(-0.018, 0, 0.078);
      g.add(hex);
    }

    // 6. Northern "鳳來峰" Ying-Stone Karst Rockery Peak + Enclosing Blue-Brick Gallery Wall + Lush Garden Trees (Photos 1, 3, 5, 9!)
    for (const [rx, ry, rz, rw, rh] of [
      [-0.062, 0.048, -0.072, 0.026, 0.078],
      [-0.038, 0.036, -0.068, 0.022, 0.056],
      [-0.084, 0.032, -0.064, 0.020, 0.048],
    ]) {
      const crag = gungbatPart(new THREE.DodecahedronGeometry(rw, 0), matPlinth, 18);
      crag.scale.set(1.0, rh / rw, 0.85);
      crag.position.set(rx, ry, rz);
      g.add(crag);
    }
    const backGallery = gungbatPart(new THREE.BoxGeometry(0.265, 0.032, 0.014), matBrick);
    backGallery.position.set(0, 0.026, -0.098);
    const backRoof = makeGungbatRoof(0.268, 0.020, 0.012, matSlateRoof);
    backRoof.position.set(0, 0.042, -0.098);
    g.add(backGallery, backRoof);

    // Lush Lingnan water-garden banyans & Shunde Glyptostrobus swamp cypress ("順德水鄉細葉榕與水松")
    const tr1 = makeGungbatTree(0.88, 'banyan');
    tr1.position.set(-0.118, 0.008, -0.058);
    const tr2 = makeGungbatTree(0.84, 'banyan');
    tr2.position.set(0.125, 0.008, -0.042);
    const tr3 = makeGungbatTree(0.94, 'waterpine');
    tr3.position.set(0.128, 0.008, 0.068);
    g.add(tr1, tr2, tr3);

    lingnaamWash(g, {
      ground: deck,
      mist: [
        [-0.050, 0.016, 0.122, 0.230, 0.052],
        [0.100, 0.020, 0.096, 0.150, 0.042],
        [-0.140, 0.024, -0.020, 0.110, 0.040],
      ],
    });
    standTown(g, S.cingfai, -0.26, false);
  }
}
