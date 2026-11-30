// @ts-nocheck
import * as THREE from 'three';
import { RED, INK, GROUND, INDIGO, TIMBER, JADE_TILE, clamp, smooth, lerp, seeded } from '../constants';

// 廣州省城與四邑僑鄉地標：西關陳家祠（陳氏書院）、廣東諮議局舊址、廣州塔、開平錦江里瑞石樓
export function buildGwongzauSeijapLandmarks(ctx) {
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
  // 陳家祠 is in landmarks/cangaaci.ts.

  // ---- VIGNETTE 3: 廣州「廣東諮議局舊址」（嚴格按衛星圖與歷史原照還原：前出突出矩形四白柱愛奧尼式三角形山花正門門廳与門前石階雙古炮 ＋ 正門後方展開之半圓弧形五開間兩層連續拱廊與扇形東西兩翼 ＋ 北側階梯式平直後座 ＋ 中央圓形大穹頂與透空細柱燈籠頂采光小圓亭）
  if (S.zijiguk) {
    const g = new THREE.Group();
    // Cool-balanced porcelain whites counteract lingnaamWash's warm pigment-bleed so the entire building reads as crisp, pure neoclassical WHITE (zero yellow cast!)
    const matPureWhite = new THREE.MeshToonMaterial({ color: 0xf7faff, ...toonOpts });
    const matWarmWall = new THREE.MeshToonMaterial({ color: 0xf0f5fc, ...toonOpts });
    const matPorchShadow = new THREE.MeshToonMaterial({ color: 0x1c2634, ...toonOpts });
    const matLoggiaShadow = new THREE.MeshToonMaterial({ color: 0x283546, ...toonOpts });
    const matFanRoof = new THREE.MeshToonMaterial({ color: 0xc8d3df, ...toonOpts });
    const matSaucerDome = new THREE.MeshToonMaterial({ color: 0xf5f9ff, ...toonOpts });
    const matCoolGranite = new THREE.MeshToonMaterial({ color: 0xd8e0e8, ...toonOpts });
    const matPlaqueWood = new THREE.MeshToonMaterial({ color: 0x5a2820, ...toonOpts });
    const matIron = new THREE.MeshToonMaterial({ color: 0x202630, ...toonOpts });

    // Subtle ground wash anchor pad under the fan-shaped footprint
    const groundPad = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.002, 0.22), matCoolGranite);
    groundPad.position.set(0, 0.001, 0.010);
    g.add(groundPad);

    const bodyY0 = 0.010;
    const bodyH = 0.086;
    const arcCenterZ = -0.020;
    const R_OUT = 0.108; // Front curved wall radius: at ±23° (x = ±0.042), z = +0.0795 (well BEHIND the projecting portico z = +0.124!)
    const R_IN = 0.097;

    // Helper: Convert world (wx, wz) into Shape (sx, sy) for ExtrudeGeometry + rotateX(-PI/2) -> (wx, y, wz)
    const makePlanExtrude = (ptsXZ, height, yBottom, mat, edgeAngle = 22) => {
      const sh = new THREE.Shape();
      ptsXZ.forEach(([wx, wz], idx) => {
        if (idx === 0) sh.moveTo(wx, -wz);
        else sh.lineTo(wx, -wz);
      });
      sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: height, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      const mesh = gungbatPart(geo, mat, edgeAngle);
      mesh.position.y = yBottom;
      return mesh;
    };

    // 1. Satellite-Exact Fan-Shaped Auditorium Body BEHIND the Front Portico ("正門後方展開之扇形圓弧主樓與北側階梯後座", Photo 2 & Satellite Photo 3!)
    // inset pulls the straight walls of the wings and the rear block inwards (the arcs stay at rArc): the
    // dark core uses it so that it never shares a wall plane with the white masonry around it. Two faces
    // in one plane fight for every pixel and the wall flickers as the camera moves.
    const buildFanOutline = (rArc, pad = 0, inset = 0) => {
      const w = pad - inset;
      const wr = pad * 0.4 - inset;
      const pts = [];
      // Start at front-left junction behind left portico side-wall (ang = -0.38) -> sweep left curved arcade to ang = -1.32
      for (let i = 0; i <= 12; i++) {
        const ang = lerp(-0.38, -1.32, i / 12);
        pts.push([Math.sin(ang) * (rArc + pad), arcCenterZ + Math.cos(ang) * (rArc + pad)]);
      }
      // Left 1-bay flat end pavilion + outward-flaring trapezoidal west fan wing (Satellite Photo 3!)
      pts.push(
        [-(0.120 + w), 0.006 + w * 0.3],
        [-(0.128 + w), -(0.072 + w)],
        [-(0.042 + wr), -(0.078 + w)],
        [-(0.042 + wr), -(0.096 + w)], // Stepped north central rear projection (top of Satellite Photo 3!)
        [0.042 + wr, -(0.096 + w)],
        [0.042 + wr, -(0.078 + w)],
        [0.128 + w, -(0.072 + w)],
        [0.120 + w, 0.006 + w * 0.3],
      );
      // Right curved arcade from ang = +1.32 back to front-right junction behind right portico side-wall (ang = +0.38)
      for (let i = 0; i <= 12; i++) {
        const ang = lerp(1.32, 0.38, i / 12);
        pts.push([Math.sin(ang) * (rArc + pad), arcCenterZ + Math.cos(ang) * (rArc + pad)]);
      }
      return pts;
    };

    // Fan granite base plinth + inner recessed dark core for the 2-story curved arched loggia
    g.add(makePlanExtrude(buildFanOutline(R_OUT, 0.004), bodyY0, 0, matCoolGranite, 26));
    g.add(makePlanExtrude(buildFanOutline(R_IN, 0, 0.004), bodyH - 0.002, bodyY0 + 0.001, matLoggiaShadow, 28));

    // Solid side & rear masonry walls for the trapezoidal fan wings & north rear block (leaving the curved front-side arcades open!)
    const rearSolidPts = [
      [-0.104, 0.007],
      [-0.120, 0.006],
      [-0.128, -0.072],
      [-0.042, -0.078],
      [-0.042, -0.096],
      [0.042, -0.096],
      [0.042, -0.078],
      [0.128, -0.072],
      [0.120, 0.006],
      [0.104, 0.007],
      [0.094, -0.015],
      [-0.094, -0.015],
    ];
    g.add(makePlanExtrude(rearSolidPts, bodyH, bodyY0, matWarmWall, 22));

    // 2. Curved Two-Story 5-Bay Continuous Arched Loggia on Left & Right Behind the Portico ("正門左右後方各五開間雙層圓拱廊", Photo 2!)
    const archSegs = [];
    for (const side of [-1, 1]) {
      // 6 radial white pilasters framing 5 arched bays on each curved flank (ang = 0.40 .. 1.30)
      for (let p = 0; p <= 5; p++) {
        const ang = side * (0.40 + p * 0.18);
        const pil = gungbatPart(new THREE.BoxGeometry(0.0068, bodyH, 0.013), matWarmWall);
        pil.position.set(Math.sin(ang) * (R_OUT - 0.004), bodyY0 + bodyH / 2, arcCenterZ + Math.cos(ang) * (R_OUT - 0.004));
        pil.rotation.y = ang;
        g.add(pil);
      }
      // 5 curved two-story Roman-arch spandrels & crisp arch outlines per side
      for (let b = 0; b < 5; b++) {
        const ang = side * (0.49 + b * 0.18);
        for (const [spY, spH, archBaseY] of [
          [bodyY0 + 0.041, 0.010, bodyY0 + 0.026],
          [bodyY0 + 0.081, 0.010, bodyY0 + 0.067],
        ]) {
          const spandrel = gungbatPart(new THREE.BoxGeometry(0.0175, spH, 0.011), matWarmWall);
          spandrel.position.set(Math.sin(ang) * (R_OUT - 0.004), spY, arcCenterZ + Math.cos(ang) * (R_OUT - 0.004));
          spandrel.rotation.y = ang;
          g.add(spandrel);

          const aPts = [];
          for (let k = 0; k <= 6; k++) {
            const th = (k / 6) * Math.PI;
            const lx = Math.cos(th) * 0.0066;
            const ly = archBaseY + Math.sin(th) * 0.0095;
            const wx = Math.sin(ang) * (R_OUT + 0.0022) + Math.cos(ang) * lx;
            const wz = arcCenterZ + Math.cos(ang) * (R_OUT + 0.0022) - Math.sin(ang) * lx;
            aPts.push([wx, ly, wz]);
          }
          archSegs.push(aPts);
        }
      }
      // Mid-floor belt course & white rooftop balustrade parapet ONLY along the left & right curved flanks (never crossing front of portico!)
      for (const [beltY, beltH] of [
        [bodyY0 + 0.044, 0.0045],
        [bodyY0 + bodyH + 0.0045, 0.0085],
      ]) {
        const thetaStart = side < 0 ? -1.33 : 0.39;
        const belt = gungbatPart(
          new THREE.CylinderGeometry(R_OUT + 0.002, R_OUT + 0.002, beltH, 14, 1, true, thetaStart, 0.94),
          matPureWhite,
          24,
        );
        belt.position.set(0, beltY, arcCenterZ);
        g.add(belt);
      }
    }
    g.add(fineLines(archSegs, INK, 0.80));

    // Dark brownish-slate Fan Roof Deck + White Parapet Rim + 4 Radial Roof Seams (matching Satellite Photo 3!)
    g.add(makePlanExtrude(buildFanOutline(R_OUT, 0.001), 0.005, bodyY0 + bodyH, matFanRoof, 24));
    const roofSeamY = bodyY0 + bodyH + 0.0065;
    const roofSeams = [
      [[-0.054, roofSeamY, -0.016], [-0.122, roofSeamY, -0.010]],
      [[0.054, roofSeamY, -0.016], [0.122, roofSeamY, -0.010]],
      [[-0.042, roofSeamY, -0.048], [-0.126, roofSeamY, -0.071]],
      [[0.042, roofSeamY, -0.048], [0.126, roofSeamY, -0.071]],
    ];
    g.add(fineLines(roofSeams, 0x7b8896, 0.72));

    // 3. PROJECTING Rectangular Neoclassical Front Entrance Portico ("突出於圓弧前方之正門矩形門廳與四條純白愛奧尼式巨柱", Photos 1, 2, 3!!)
    // Projects forward from z = +0.072 (junction with fan arc) out to z = +0.124!
    const portW = 0.096;
    const portZBack = 0.072;
    const portZFront = 0.124;
    const portDepth = portZFront - portZBack; // 0.052 deep rectangular projection!
    const portZMid = (portZBack + portZFront) / 2; // +0.098

    // Portico granite podium + 5-step wide front staircase + 2 flanking Qing iron cannons on stone pedestals (Photo 1!)
    const portPodium = gungbatPart(new THREE.BoxGeometry(portW + 0.006, bodyY0, portDepth + 0.006), matCoolGranite);
    portPodium.position.set(0, bodyY0 / 2, portZMid);
    g.add(portPodium);

    for (let st = 0; st < 4; st++) {
      const step = gungbatPart(
        new THREE.BoxGeometry(0.068 - st * 0.002, 0.0026, 0.018 - st * 0.0038),
        matCoolGranite,
      );
      step.position.set(0, 0.0013 + st * 0.0024, portZFront + 0.010 - st * 0.002);
      g.add(step);
    }

    for (const sx of [-0.044, 0.044]) {
      const pedBase = gungbatPart(new THREE.BoxGeometry(0.020, 0.008, 0.022), matCoolGranite);
      pedBase.position.set(sx, 0.004, portZFront + 0.011);
      const pedMount = gungbatPart(new THREE.BoxGeometry(0.012, 0.007, 0.015), matCoolGranite);
      pedMount.position.set(sx, 0.011, portZFront + 0.010);
      const barrel = gungbatPart(new THREE.CylinderGeometry(0.0024, 0.0042, 0.026, 8), matIron, 28);
      barrel.rotation.x = Math.PI * 0.38;
      barrel.rotation.z = sx < 0 ? 0.18 : -0.18;
      barrel.position.set(sx, 0.017, portZFront + 0.013);
      g.add(pedBase, pedMount, barrel);
    }

    // Deep Dark Recessed Two-Story Porch Interior ("深凹暗影雙層門廊", z = 0.088 .. 0.114) so the 4 white columns pop with dramatic contrast!
    const porchShadowBox = new THREE.Mesh(
      new THREE.BoxGeometry(portW - 0.028, bodyH - 0.004, 0.028),
      matPorchShadow,
    );
    porchShadowBox.position.set(0, bodyY0 + bodyH / 2, 0.098);
    // Rear wall behind porch + central cream/timber double entrance portal + 2nd-floor white balcony balustrade behind the 4 columns (Photo 1!)
    const porchRearWall = gungbatPart(new THREE.BoxGeometry(portW - 0.024, bodyH, 0.014), matWarmWall);
    porchRearWall.position.set(0, bodyY0 + bodyH / 2, 0.080);
    const mainDoorFrame = gungbatPart(new THREE.BoxGeometry(0.020, 0.034, 0.004), matPureWhite);
    mainDoorFrame.position.set(0, bodyY0 + 0.018, 0.089);
    const mainDoorDark = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.026, 0.005), matPorchShadow);
    mainDoorDark.position.set(0, bodyY0 + 0.015, 0.090);
    const secondFloorBalcony = gungbatPart(new THREE.BoxGeometry(portW - 0.032, 0.0085, 0.010), matPureWhite);
    secondFloorBalcony.position.set(0, bodyY0 + bodyH * 0.49, 0.109);
    const balconySign = gungbatPart(new THREE.BoxGeometry(0.018, 0.0048, 0.003), matPlaqueWood);
    balconySign.position.set(0, bodyY0 + bodyH * 0.56, 0.113);
    g.add(porchShadowBox, porchRearWall, mainDoorFrame, mainDoorDark, secondFloorBalcony, balconySign);

    // Two Solid White Flanking Corner Piers ("正門左右寬厚白色方壁墩", Photo 1 & Photo 2!) + Mahogany Museum Plaques
    const pierW = 0.017;
    for (const side of [-1, 1]) {
      const px = side * (portW / 2 - pierW / 2); // ±0.0395
      const pier = gungbatPart(new THREE.BoxGeometry(pierW, bodyH, portDepth), matPureWhite);
      pier.position.set(px, bodyY0 + bodyH / 2, portZMid);
      const plaque = gungbatPart(new THREE.BoxGeometry(0.011, 0.009, 0.0025), matPlaqueWood);
      plaque.position.set(px, bodyY0 + 0.020, portZFront + 0.0012);
      g.add(pier, plaque);
    }

    // THE FOUR TALL PURE-WHITE IONIC COLUMNS ("正門前排四條高聳純白愛奧尼式巨柱", Photos 1, 2, 3!!)
    // Placed right at the front plane (z = +0.1205), completely proud of the dark recessed porch & balcony!
    const colZ = portZFront - 0.0035; // +0.1205
    const colOutlineSegs = [];
    for (const cx of [-0.0235, -0.0078, 0.0078, 0.0235]) {
      // Stepped Attic square plinth & torus base
      const cBase = gungbatPart(new THREE.BoxGeometry(0.0096, 0.0055, 0.0096), matPureWhite);
      cBase.position.set(cx, bodyY0 + 0.0028, colZ);
      // Full two-story pure-white cylindrical shaft with classical entasis taper
      const shaftH = bodyH - 0.011;
      const cShaft = gungbatPart(new THREE.CylinderGeometry(0.0039, 0.0046, shaftH, 12), matPureWhite, 32);
      cShaft.position.set(cx, bodyY0 + bodyH / 2, colZ);
      // Ionic Capital with twin front volute scrolls ("愛奧尼式雙渦卷柱頭", Photo 1!)
      const cCap = gungbatPart(new THREE.BoxGeometry(0.0108, 0.0052, 0.0088), matPureWhite);
      cCap.position.set(cx, bodyY0 + bodyH - 0.003, colZ);
      for (const vs of [-1, 1]) {
        const volute = gungbatPart(new THREE.CylinderGeometry(0.0022, 0.0022, 0.0092, 8), matPureWhite, 28);
        volute.rotation.x = Math.PI / 2;
        volute.position.set(cx + vs * 0.0044, bodyY0 + bodyH - 0.0038, colZ);
        g.add(volute);
      }
      g.add(cBase, cShaft, cCap);
      // Subtle crisp vertical silhouette lines along left/right edges of each white column so all 4 columns read unmistakably at every zoom!
      colOutlineSegs.push(
        [[cx - 0.0044, bodyY0 + 0.005, colZ + 0.001], [cx - 0.0040, bodyY0 + bodyH - 0.005, colZ + 0.001]],
        [[cx + 0.0044, bodyY0 + 0.005, colZ + 0.001], [cx + 0.0040, bodyY0 + bodyH - 0.005, colZ + 0.001]],
      );
    }
    g.add(fineLines(colOutlineSegs, INK, 0.55));

    // Classical Dentil Entablature + Low-Pitched Triangular Pediment + Pitched Portico Gable Roof (Photos 1, 2, 3!)
    const entabY = bodyY0 + bodyH;
    const entab = gungbatPart(new THREE.BoxGeometry(portW + 0.006, 0.0075, portDepth + 0.008), matPureWhite);
    entab.position.set(0, entabY + 0.0038, portZMid + 0.001);
    g.add(entab);

    const pedW = portW + 0.010;
    const pedH = 0.028;
    const pedSh = new THREE.Shape([
      new THREE.Vector2(-pedW / 2, 0),
      new THREE.Vector2(pedW / 2, 0),
      new THREE.Vector2(0, pedH),
    ]);
    // Pitched dark-slate gable roof extending from front pediment back into the fan roof (Satellite Photo 3 bottom!)
    const gableDepth = portDepth + 0.0065; // ends where the white pediment front begins: the two must not share a face
    const gableGeo = new THREE.ExtrudeGeometry(pedSh, { depth: gableDepth, bevelEnabled: false });
    const gableRoof = gungbatPart(gableGeo, matFanRoof, 18);
    gableRoof.position.set(0, entabY + 0.0075, portZBack - 0.006);

    // Crisp pure-white front triangular pediment cornice & recessed tympanum ("三角形齒飾山花", Photos 1 & 2!)
    const pedFront = gungbatPart(new THREE.ExtrudeGeometry(pedSh, { depth: 0.0055, bevelEnabled: false }), matPureWhite, 18);
    pedFront.position.set(0, entabY + 0.0075, portZFront + 0.0005);
    const tympSh = new THREE.Shape([
      new THREE.Vector2(-pedW * 0.40, 0.0028),
      new THREE.Vector2(pedW * 0.40, 0.0028),
      new THREE.Vector2(0, pedH * 0.78),
    ]);
    const tympanum = gungbatPart(new THREE.ExtrudeGeometry(tympSh, { depth: 0.0025, bevelEnabled: false }), matWarmWall, 18);
    tympanum.position.set(0, entabY + 0.0075, portZFront + 0.0045);
    // East-west ridge crest line on top of the projecting portico roof (clearly seen in Satellite Photo 3!)
    const portRidgeLine = fineLines(
      [[[0, entabY + 0.008 + pedH, portZBack - 0.005], [0, entabY + 0.008 + pedH, portZFront + 0.005]]],
      0x7b8896,
      0.75,
    );
    g.add(gableRoof, pedFront, tympanum, portRidgeLine);

    // 4. Central Low Saucer Dome + Slender Open-Columned Lantern Cupola BEHIND the Portico Pediment (Photos 2 & 3!!)
    const domeCenterZ = -0.016;
    const domeRingY = bodyY0 + bodyH + 0.005;
    const domeR = 0.055;
    // Low circular white curb ring (no tall drum — matching Photo 2 & Satellite Photo 3!)
    const domeCurb = gungbatPart(new THREE.CylinderGeometry(domeR + 0.003, domeR + 0.004, 0.006, 24), matPureWhite, 25);
    domeCurb.position.set(0, domeRingY + 0.003, domeCenterZ);
    g.add(domeCurb);

    const domeGeo = new THREE.SphereGeometry(domeR, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.46);
    domeGeo.scale(1, 0.68, 1); // Authentic low saucer-hemisphere profile seen in Photo 2!
    const domeMesh = gungbatPart(domeGeo, matSaucerDome, 28);
    domeMesh.position.set(0, domeRingY + 0.005, domeCenterZ);
    g.add(domeMesh);

    const domeTopY = domeRingY + 0.005 + domeR * 0.68;
    const ribSegs = [];
    for (let r = 0; r < 8; r++) {
      const ra = (r / 8) * Math.PI * 2;
      const pts = [];
      for (let s = 0; s <= 8; s++) {
        const phi = (s / 8) * Math.PI * 0.43 + 0.06;
        const rr = (domeR + 0.001) * Math.sin(phi);
        const yy = domeRingY + 0.005 + domeR * 0.68 * Math.cos(phi);
        pts.push([Math.sin(ra) * rr, yy, domeCenterZ + Math.cos(ra) * rr]);
      }
      ribSegs.push(pts);
    }
    g.add(fineLines(ribSegs, 0x6b7a8c, 0.46));

    // Open-Columned White Lantern Cupola ("穹頂正中透空細柱圓頂采光亭", Photo 2!)
    const cupBase = gungbatPart(new THREE.CylinderGeometry(0.0135, 0.0145, 0.0055, 14), matPureWhite, 25);
    cupBase.position.set(0, domeTopY + 0.001, domeCenterZ);
    g.add(cupBase);
    for (let cIdx = 0; cIdx < 6; cIdx++) {
      const ca = (cIdx / 6) * Math.PI * 2;
      const colPost = gungbatPart(new THREE.CylinderGeometry(0.0011, 0.0012, 0.018, 6), matPureWhite, 28);
      colPost.position.set(Math.sin(ca) * 0.010, domeTopY + 0.0125, domeCenterZ + Math.cos(ca) * 0.010);
      g.add(colPost);
    }
    const cupCap = gungbatPart(
      new THREE.SphereGeometry(0.012, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
      matSaucerDome,
      26,
    );
    cupCap.position.set(0, domeTopY + 0.021, domeCenterZ);
    const finial = fineLines([[[0, domeTopY + 0.033, domeCenterZ], [0, domeTopY + 0.041, domeCenterZ]]], INK, 0.9);
    g.add(cupCap, finial);

    // 5. Flanking Courtyard Red Kapok & Banyan Trees set cleanly back beside the fan wings (matching Satellite Photo 3!)
    const leftKapok = makeGungbatTree(1.06, 'kapok');
    leftKapok.position.set(-0.158, 0, -0.012);
    const rightBanyan = makeGungbatTree(0.88, 'banyan');
    rightBanyan.position.set(0.156, 0, -0.018);
    g.add(leftKapok, rightBanyan);

    lingnaamWash(g, { ground: groundPad, pad: 1.35 });
    standTown(g, S.zijiguk, -0.12, false);
  }

  // ---- VIGNETTE 4: 開平錦江里「開平第一樓・瑞石樓」（九層鋼筋混凝土碉樓之王：五層雕花壁柱交替窗楣塔身 ＋ 四角蓮瓣牛腿與燕子窩羅馬柱連拱外廊 ＋「瑞石樓」巴洛克山花 ＋ 四角拜占庭圓頂涼亭 ＋ 八角重簷望樓與雙層覆缽寶珠頂）
  {
    const g = new THREE.Group();
    const matSeoisekWall = new THREE.MeshToonMaterial({ map: TEX.seoisekWallTex, ...toonOpts });
    const matSeoisekStone = new THREE.MeshToonMaterial({ color: 0xded7c8, ...toonOpts });
    const matCorniceDark = new THREE.MeshToonMaterial({ color: 0x878073, ...toonOpts });
    const matWarmDome = new THREE.MeshToonMaterial({ color: 0xb59b78, ...toonOpts });
    const matLoggiaDark = new THREE.MeshToonMaterial({ color: 0x262320, ...toonOpts });

    const shaftW = 0.094;
    const shaftD = 0.088;
    const shaftH = 0.175; // Stories 1 to 5

    // 1. Stories 1–5 Main Fortress Shaft with 512px Hand-Painted Alternating-Pediment Facade + 5 Projecting Stone Cornice Belts!
    const plinth = gungbatPart(new THREE.BoxGeometry(shaftW + 0.010, 0.008, shaftD + 0.010), matPlinth);
    plinth.position.y = 0.004;
    const shaft = gungbatPart(new THREE.BoxGeometry(shaftW, shaftH, shaftD), matSeoisekWall);
    shaft.position.y = 0.006 + shaftH / 2;
    g.add(plinth, shaft);

    for (const cy of [0.038, 0.073, 0.108, 0.143, 0.179]) {
      const belt = gungbatPart(new THREE.BoxGeometry(shaftW + 0.007, 0.0045, shaftD + 0.007), matCorniceDark);
      belt.position.y = cy;
      g.add(belt);
    }

    // 2. Four Fluted Lotus/Trumpet Corner Corbels at Top of 5F ("四角巨型菊花瓣仰蓮承托牛腿", Photos 1 & 2!)
    const cX = shaftW / 2 + 0.002;
    const cZ = shaftD / 2 + 0.002;
    const corners = [[-cX, -cZ], [cX, -cZ], [-cX, cZ], [cX, cZ]];
    for (const [kx, kz] of corners) {
      const corbel = gungbatPart(new THREE.CylinderGeometry(0.019, 0.007, 0.018, 12), matSeoisekStone, 22);
      corbel.position.set(kx, 0.170, kz);
      const turBase = gungbatPart(new THREE.CylinderGeometry(0.021, 0.019, 0.013, 14), matSeoisekStone, 24);
      turBase.position.set(kx, 0.185, kz);
      const turRim = gungbatPart(new THREE.CylinderGeometry(0.0225, 0.0225, 0.0035, 14), matCorniceDark, 24);
      turRim.position.set(kx, 0.179, kz);
      g.add(corbel, turBase, turRim);
    }

    // 3. 6th Story: Cantilevered Defensive Parapet + Open 4-Bay Roman Column Arcade + Bossed Frieze + Front "瑞石樓" Baroque Gable!
    const y6 = 0.180;
    const par6 = gungbatPart(new THREE.BoxGeometry(shaftW + 0.014, 0.012, shaftD + 0.014), matSeoisekStone);
    par6.position.y = y6 + 0.006;
    const core6 = new THREE.Mesh(new THREE.BoxGeometry(shaftW - 0.014, 0.032, shaftD - 0.014), matLoggiaDark);
    core6.position.y = y6 + 0.012 + 0.016;
    g.add(par6, core6);

    // Slender Roman colonnade columns around all 4 sides of 6F + around the 4 circular corner watchtowers!
    const colY = y6 + 0.012 + 0.014;
    const colH = 0.028;
    for (const sideSgn of [-1, 1]) {
      for (const t of [-0.026, -0.009, 0.009, 0.026]) {
        const cFrontBack = gungbatPart(new THREE.CylinderGeometry(0.0019, 0.0022, colH, 8), matSeoisekStone, 28);
        cFrontBack.position.set(t, colY, sideSgn * (shaftD / 2 + 0.004));
        const cLeftRight = gungbatPart(new THREE.CylinderGeometry(0.0019, 0.0022, colH, 8), matSeoisekStone, 28);
        cLeftRight.position.set(sideSgn * (shaftW / 2 + 0.004), colY, t * 0.92);
        g.add(cFrontBack, cLeftRight);
      }
    }
    for (const [kx, kz] of corners) {
      for (let a = 0; a < 4; a++) {
        const ang = (a / 4) * Math.PI * 2 + Math.PI / 4;
        const tc = gungbatPart(new THREE.CylinderGeometry(0.0018, 0.0021, colH, 8), matSeoisekStone, 28);
        tc.position.set(kx + Math.cos(ang) * 0.0155, colY, kz + Math.sin(ang) * 0.0155);
        g.add(tc);
      }
      // Carved lotus-boss entablature ring around each corner bartizan
      const bossRing = gungbatPart(new THREE.CylinderGeometry(0.020, 0.020, 0.007, 14), matSeoisekStone, 24);
      bossRing.position.set(kx, y6 + 0.043, kz);
      g.add(bossRing);
    }

    const frieze6 = gungbatPart(new THREE.BoxGeometry(shaftW + 0.014, 0.008, shaftD + 0.014), matSeoisekStone);
    frieze6.position.y = y6 + 0.044;
    const cornice6 = gungbatPart(new THREE.BoxGeometry(shaftW + 0.018, 0.0035, shaftD + 0.018), matCorniceDark);
    cornice6.position.y = y6 + 0.049;
    g.add(frieze6, cornice6);

    // Ornate Front "瑞石樓" Nameplate Frieze + Baroque Scrolled Open Pediment Gable (Photo 2!)
    const plaqueBoard = gungbatPart(new THREE.BoxGeometry(0.046, 0.010, 0.005), matSeoisekStone);
    plaqueBoard.position.set(0, y6 + 0.054, shaftD / 2 + 0.006);
    const gableSh = new THREE.Shape([
      new THREE.Vector2(-0.022, 0),
      new THREE.Vector2(0.022, 0),
      new THREE.Vector2(0, 0.019),
    ]);
    const gablePed = gungbatPart(new THREE.ExtrudeGeometry(gableSh, { depth: 0.004, bevelEnabled: false }), matSeoisekStone, 18);
    gablePed.position.set(0, y6 + 0.059, shaftD / 2 + 0.004);
    g.add(plaqueBoard, gablePed);

    // 4. 7th Story: 4 Pierced Byzantine Domed Corner Watchtower Pavilions ("四角開窗拜占庭圓頂角亭") + Stepped-Back Terrace!
    const y7 = y6 + 0.050;
    for (const [kx, kz] of corners) {
      const drum7 = gungbatPart(new THREE.CylinderGeometry(0.0145, 0.0155, 0.011, 12), matSeoisekStone, 24);
      drum7.position.set(kx, y7 + 0.0055, kz);
      const winBand = new THREE.Mesh(new THREE.CylinderGeometry(0.0148, 0.0148, 0.005, 12), matLoggiaDark);
      winBand.position.set(kx, y7 + 0.006, kz);
      const cDome = gungbatPart(
        new THREE.SphereGeometry(0.0152, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
        matWarmDome,
        26,
      );
      cDome.position.set(kx, y7 + 0.011, kz);
      const fin = fineLines([[[kx, y7 + 0.026, kz], [kx, y7 + 0.032, kz]]], INK, 0.88);
      g.add(drum7, winBand, cDome, fin);
    }

    const terrace7 = gungbatPart(new THREE.BoxGeometry(0.074, 0.016, 0.068), matSeoisekStone);
    terrace7.position.y = y7 + 0.008;
    const terraceRim = gungbatPart(new THREE.BoxGeometry(0.078, 0.0035, 0.072), matCorniceDark);
    terraceRim.position.y = y7 + 0.017;
    g.add(terrace7, terraceRim);

    // 5. 8th & 9th Stories: Chamfered/Octagonal Belvedere Pavilion + Clerestory Drum + Double-Tiered Imperial Cupola & Orb Finial!
    const y8 = y7 + 0.018;
    const belv8 = gungbatPart(new THREE.CylinderGeometry(0.026, 0.027, 0.028, 8), matSeoisekStone, 20);
    belv8.rotation.y = Math.PI / 8;
    belv8.position.y = y8 + 0.014;
    // Lattice arched windows on 4 cardinal faces of 8F
    for (const [wx, wz, ry] of [[0, 0.0252, 0], [0, -0.0252, 0], [0.0252, 0, Math.PI / 2], [-0.0252, 0, Math.PI / 2]]) {
      const w8 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.016, 0.003), matLoggiaDark);
      w8.position.set(wx, y8 + 0.014, wz);
      w8.rotation.y = ry;
      g.add(w8);
    }
    const roof8 = gungbatPart(new THREE.ConeGeometry(0.032, 0.010, 8), matWarmDome, 20);
    roof8.rotation.y = Math.PI / 8;
    roof8.position.y = y8 + 0.033;
    g.add(belv8, roof8);

    // 9th Story Clerestory Drum + Hemispherical Cupola Dome + Crowning Orb ("第九層圓頂與寶珠頂剎", Photo 2!)
    const y9 = y8 + 0.037;
    const drum9 = gungbatPart(new THREE.CylinderGeometry(0.0135, 0.0145, 0.009, 12), matLoggiaDark, 24);
    drum9.position.y = y9 + 0.0045;
    const rim9 = gungbatPart(new THREE.CylinderGeometry(0.0165, 0.0165, 0.0025, 14), matCorniceDark, 24);
    rim9.position.y = y9 + 0.009;
    const topDome = gungbatPart(
      new THREE.SphereGeometry(0.0155, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
      matWarmDome,
      26,
    );
    topDome.position.y = y9 + 0.0095;
    const topOrb = gungbatPart(new THREE.SphereGeometry(0.0042, 10, 8), matWarmDome, 28);
    topOrb.position.y = y9 + 0.027;
    g.add(drum9, rim9, topDome, topOrb);

    // 6. Jinjiangli Village Ancestral Brick House + Tropical Fan Palm (Photo 1!) & Ancient Banyan
    const annex = gungbatPart(new THREE.BoxGeometry(0.078, 0.056, 0.066), matBrick);
    annex.position.set(0.094, 0.028, 0.012);
    const annexRoof = makeGungbatRoof(0.082, 0.070, 0.024, matSlateRoof);
    annexRoof.position.set(0.094, 0.056, 0.012);

    const palm = new THREE.Group();
    const pTrunk = gungbatPart(new THREE.CylinderGeometry(0.0024, 0.0040, 0.145, 6), matTimber);
    pTrunk.position.y = 0.0725;
    pTrunk.rotation.z = 0.06;
    const pFrond = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: TEX.palmTex, transparent: true, alphaTest: 0.10, depthWrite: false }),
    );
    pFrond.position.set(-0.004, 0.150, 0);
    pFrond.scale.set(0.084, 0.078, 1);
    palm.add(pTrunk, pFrond);
    palm.position.set(0.064, 0, 0.062);

    const tree = makeGungbatTree(0.92, 'banyan');
    tree.position.set(-0.084, 0, 0.036);
    const waterPineTree = makeGungbatTree(0.96, 'waterpine');
    waterPineTree.position.set(-0.078, 0, -0.052);
    g.add(annex, annexRoof, palm, tree, waterPineTree);

    standTown(g, S.diulau, 0.32, true);
  }

  // ---- 廣州「廣州塔（小蠻腰）」（雙曲拋物面24柱斜交網格塔身 ＋ 內收斜切橢圓頂面與16顆紅白摩天輪球艙 ＋ 四段式真實塔尖：下段四角斜撐鋼桁架、488米外挑圓形觀景平台環、中段交叉鋼構桁架與上段紅白相間七節遞收天線尖杆）
  {
    const g = new THREE.Group();
    const matTowerWhite = new THREE.MeshToonMaterial({ color: 0xf6f8fb, ...toonOpts });
    const matCoreConcrete = new THREE.MeshToonMaterial({ color: 0xe6eaef, ...toonOpts });
    const matSkyPod = new THREE.MeshToonMaterial({ map: TEX.glassCurtainTex, ...toonOpts });
    const matAviationRed = new THREE.MeshToonMaterial({ color: 0xd8281c, ...toonOpts });
    const matAviationWhite = new THREE.MeshToonMaterial({ color: 0xfafcff, ...toonOpts });

    // 1. Curved Two-Tier White Riverside Plaza Podium ("珠江畔二層流線觀景底座")
    const pod1 = gungbatPart(new THREE.CylinderGeometry(0.064, 0.072, 0.011, 24), matTowerWhite, 25);
    pod1.scale.set(1.18, 1, 0.92);
    pod1.position.y = 0.0055;
    const pod2 = gungbatPart(new THREE.CylinderGeometry(0.049, 0.056, 0.011, 24), matTowerWhite, 25);
    pod2.scale.set(1.12, 1, 0.88);
    pod2.position.y = 0.0165;
    g.add(pod1, pod2);

    // 2. Slender Inner Concrete Core + 4 Enclosed Glass Sky-Pod Observation Zones inside the Lattice!
    const H = 0.37;
    const yBase = 0.021;
    const coreShaft = gungbatPart(new THREE.CylinderGeometry(0.0096, 0.0138, H - 0.008, 16), matCoreConcrete, 28);
    coreShaft.position.y = yBase + (H - 0.008) / 2;
    g.add(coreShaft);

    // Exact Canton Tower elliptical hyperboloid generator: bottom ellipse + twisted top ellipse!
    const RX0 = 0.046, RZ0 = 0.036;
    const RX1 = 0.029, RZ1 = 0.0225;
    const TWIST = 2.38; // ~136° hyperboloid waist twist -> creates authentic slender "小蠻腰" waist!
    const TILT_Y = 0.0135; // sloped elliptical roof deck (higher on +X, lower on -X)!

    const waistPoint = (a0, t, twistAmt = TWIST) => {
      const p0x = Math.cos(a0) * RX0;
      const p0z = Math.sin(a0) * RZ0;
      const a1 = a0 + twistAmt;
      const p1x = Math.cos(a1) * RX1;
      const p1z = Math.sin(a1) * RZ1;
      const topY = yBase + H + Math.cos(a1) * TILT_Y;
      return [lerp(p0x, p1x, t), lerp(yBase, topY, t), lerp(p0z, p1z, t)];
    };

    // 4 Interior Glazed Sky-Pod Drum Zones visible inside the hyperboloid steel mesh!
    for (const [tMid, podH] of [[0.18, 0.024], [0.42, 0.020], [0.72, 0.025], [0.89, 0.026]]) {
      const sample = waistPoint(0, tMid);
      const rZone = Math.hypot(sample[0], sample[2]) * 0.83;
      const zone = gungbatPart(new THREE.CylinderGeometry(rZone, rZone * 0.98, podH, 18), matSkyPod, 26);
      zone.position.y = yBase + tMid * H;
      g.add(zone);
    }

    // 3. True Woven Bidirectional Hyperboloid Steel Diagrid (24 primary columns + 12 counter-spirals + 22 elliptical waist rings!)
    const primarySegs = [];
    const secondarySegs = [];
    const N_COLS = 24;
    for (let i = 0; i < N_COLS; i++) {
      const a0 = (i / N_COLS) * Math.PI * 2;
      primarySegs.push([waistPoint(a0, 0, TWIST), waistPoint(a0, 1, TWIST)]);
      if (i % 2 === 0) {
        const pts = [];
        for (let s = 0; s <= 14; s++) {
          const t = s / 14;
          pts.push(waistPoint(a0 - t * TWIST * 1.65, t, TWIST));
        }
        secondarySegs.push(pts);
      }
    }
    const N_RINGS = 22;
    for (let r = 1; r <= N_RINGS; r++) {
      const t = r / N_RINGS;
      const ringPts = [];
      for (let k = 0; k <= 28; k++) {
        ringPts.push(waistPoint((k / 28) * Math.PI * 2, t, TWIST));
      }
      if (r === N_RINGS || r % 3 === 0) primarySegs.push(ringPts);
      else secondarySegs.push(ringPts);
    }
    g.add(fineLines(primarySegs, 0x2c3642, 0.86));
    g.add(fineLines(secondarySegs, 0x5c6876, 0.56));

    // 4. Flush Recessed Sloped Elliptical Roof Deck + 16 Red-and-White Bubble Tram Cabins ON the Rim Track (Photos 2 & 3!)
    // Positive +Math.atan2(TILT_Y, RX1) tilts +X upward & -X downward, matching `topY = yBase + H + cos(a1) * TILT_Y` 100% flush (no overhanging saucer!)
    const deckGeo = new THREE.CylinderGeometry(RX1 * 0.93, RX1 * 0.92, 0.0045, 24);
    deckGeo.scale(1, 1, RZ1 / RX1);
    const topDeck = gungbatPart(deckGeo, matTowerWhite, 26);
    topDeck.position.y = yBase + H - 0.002;
    topDeck.rotation.z = Math.atan2(TILT_Y, RX1);
    g.add(topDeck);

    for (let b = 0; b < 16; b++) {
      const ba = (b / 16) * Math.PI * 2;
      const [bx, by, bz] = waistPoint(ba - TWIST, 1.0, TWIST);
      const cabin = new THREE.Mesh(
        new THREE.SphereGeometry(0.0024, 8, 8),
        b % 2 === 0 ? matAviationRed : matAviationWhite,
      );
      cabin.scale.set(1.05, 0.88, 1.05);
      cabin.position.set(bx * 0.93, by + 0.0022, bz * 0.93);
      g.add(cabin);
    }

    // 5. Authentic 4-Stage Canton Tower 150m Antenna Mast & Red-and-White Striped Spire (Photos 2 & 3!!)
    const mastBaseY = yBase + H;
    const mastLatticeSegs = [];

    // Helper: Open square X-braced steel lattice mast section between y0 and y1 (tapering from hw0 to hw1)
    const addSquareLatticeMast = (y0, y1, hw0, hw1, tiers) => {
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (const [sx, sz] of corners) {
        mastLatticeSegs.push([[sx * hw0, y0, sz * hw0], [sx * hw1, y1, sz * hw1]]);
      }
      for (let t = 0; t < tiers; t++) {
        const u0 = t / tiers;
        const u1 = (t + 1) / tiers;
        const ya = lerp(y0, y1, u0), yb = lerp(y0, y1, u1);
        const wa = lerp(hw0, hw1, u0), wb = lerp(hw0, hw1, u1);
        // Horizontal square frame + X-diagonal bracing on all 4 faces!
        for (let c = 0; c < 4; c++) {
          const [ax, az] = corners[c];
          const [bx, bz] = corners[(c + 1) % 4];
          mastLatticeSegs.push(
            [[ax * wb, yb, az * wb], [bx * wb, yb, bz * wb]],
            [[ax * wa, ya, az * wa], [bx * wb, yb, bz * wb]],
            [[bx * wa, ya, bz * wa], [ax * wb, yb, az * wb]],
          );
        }
      }
    };

    // Stage 1 (450m–488m): Lower Tapering White Steel Truss Mast + Inner Shaft + Sky-Drop Vertical Rails (Photo 3!)
    const hStage1 = 0.036;
    const lowerCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0022, 0.0032, hStage1 + 0.008, 8),
      matTowerWhite,
    );
    lowerCore.position.y = mastBaseY + (hStage1 - 0.008) / 2;
    g.add(lowerCore);
    addSquareLatticeMast(mastBaseY - 0.003, mastBaseY + hStage1, 0.0046, 0.0034, 4);
    // Left & right Sky-Drop vertical guide rails ("極速雲霄速降導軌", Photo 3!)
    for (const side of [-1, 1]) {
      mastLatticeSegs.push([
        [side * 0.0052, mastBaseY - 0.001, 0],
        [side * 0.0042, mastBaseY + hStage1 - 0.001, 0],
      ]);
    }

    // Stage 2 (488m): Prominent Cantilevered Circular Observation Deck Ring ("488米外挑圓盤攝影觀景平台", Photos 2 & 3!!)
    const y488 = mastBaseY + hStage1;
    const deck488 = gungbatPart(new THREE.CylinderGeometry(0.0078, 0.0062, 0.0030, 16), matTowerWhite, 26);
    deck488.position.y = y488 + 0.0015;
    const rail488Pts = [];
    for (let k = 0; k <= 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      rail488Pts.push([Math.cos(a) * 0.0080, y488 + 0.0038, Math.sin(a) * 0.0080]);
    }
    mastLatticeSegs.push(rail488Pts);
    g.add(deck488);

    // Stage 3 (488m–530m): Mid-Upper Slender Square X-Braced Steel Lattice Section + Intermediate & Top Collars (Photos 2 & 3!)
    const yMidTop = y488 + 0.036;
    const midCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0015, 0.0020, 0.036, 8),
      matTowerWhite,
    );
    midCore.position.y = y488 + 0.003 + 0.018;
    g.add(midCore);
    addSquareLatticeMast(y488 + 0.003, yMidTop, 0.0028, 0.0021, 4);

    // Intermediate ring collar & top lattice transition collar (Photo 2!)
    for (const [cy, cr] of [[y488 + 0.016, 0.0036], [yMidTop, 0.0030]]) {
      const colRing = new THREE.Mesh(new THREE.CylinderGeometry(cr, cr * 0.92, 0.0020, 12), matTowerWhite);
      colRing.position.y = cy;
      g.add(colRing);
    }
    g.add(fineLines(mastLatticeSegs, 0x38424e, 0.78));

    // Stage 4 (530m–600m): Upper Telescoping Red-and-White Aviation-Striped Broadcast Pole ("上段紅白相間七節遞收天線尖杆", Photo 2!!)
    const stripeBands = [
      [0.000, 0.0085, 0.00175, true, false],
      [0.0085, 0.0170, 0.00168, false, false],
      [0.0170, 0.0255, 0.00160, true, true],   // Step-in flange ring #1 (seen in Photo 2!)
      [0.0255, 0.0340, 0.00128, false, false],
      [0.0340, 0.0420, 0.00118, true, true],   // Step-in flange ring #2 (seen in Photo 2!)
      [0.0420, 0.0495, 0.00090, false, false],
      [0.0495, 0.0570, 0.00076, true, false],
    ];
    for (const [b0, b1, rad, isRed, hasFlange] of stripeBands) {
      const segH = b1 - b0;
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(rad * 0.94, rad, segH, 8),
        isRed ? matAviationRed : matAviationWhite,
      );
      seg.position.y = yMidTop + b0 + segH / 2;
      g.add(seg);
      if (hasFlange) {
        const flange = new THREE.Mesh(
          new THREE.CylinderGeometry(rad * 1.38, rad * 1.38, 0.0012, 10),
          matAviationRed,
        );
        flange.position.y = yMidTop + b1;
        g.add(flange);
      }
    }
    // Razor-sharp lightning rod needle & cross-dipole tip at 600m apex (Photo 2 top!)
    const tipBaseY = yMidTop + 0.0570;
    g.add(
      fineLines(
        [
          [[0, tipBaseY, 0], [0, tipBaseY + 0.009, 0]],
          [[-0.0018, tipBaseY + 0.0035, 0], [0.0018, tipBaseY + 0.0035, 0]],
        ],
        0xc8281c,
        0.92,
      ),
    );

    const towerKapokL = makeGungbatTree(0.95, 'kapok');
    towerKapokL.position.set(-0.086, 0, 0.036);
    const towerWaterPine = makeGungbatTree(0.94, 'waterpine');
    towerWaterPine.position.set(0.086, 0, -0.032);
    const towerBanyan = makeGungbatTree(0.84, 'banyan');
    towerBanyan.position.set(0.072, 0, 0.044);
    g.add(towerKapokL, towerWaterPine, towerBanyan);

    standTown(g, S.tower, 0.15);
  }
}
