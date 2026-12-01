// @ts-nocheck
import * as THREE from 'three';
import { RED, INK, GROUND, INDIGO, TIMBER, JADE_TILE, clamp, smooth, lerp, seeded } from '../constants';

// 桂南・桂東粵語走廊地標：梧州鶴崗山龍母聖像、南寧青秀山龍象塔、容縣經略台真武閣、崇左寧明左江花山岩畫、英國駐北海領事館舊址、賀州昭平黃姚古戲台
export function buildGwongsaiLandmarks(ctx) {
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
  // ---- VIGNETTE 1: 梧州桂江畔鶴崗山「龍母聖像」（三十八米貼金銅鑄聖像：圓形山頂觀景台與弧形白石欄杆 ＋ 前庭四足青銅方鼎香爐與雙寶塔熏爐 ＋ 方形黑曜花崗岩「金母寶座」 ＋ 五龍拱聖浮雕貼金圓座與探爪捧金珠 ＋ 四枚篆書方印與祥雲束腰 ＋ 圭形蔽膝、迎風飛揚廣袖、雙手當胸捧龍母寶印、百越金耳環與鳳冠寶髻）
  if (S.lungmouStatue) {
    const g = new THREE.Group();
    const matGoldLeaf = new THREE.MeshToonMaterial({ color: 0xe2b84a, ...toonOpts });
    const matGoldBright = new THREE.MeshToonMaterial({ color: 0xf4d26e, ...toonOpts });
    const matGoldDeep = new THREE.MeshToonMaterial({ color: 0xc5922c, ...toonOpts });
    const matBlackGranite = new THREE.MeshToonMaterial({ color: 0x1b1f26, ...toonOpts });
    const matBronzeDark = new THREE.MeshToonMaterial({ color: 0x5c422c, ...toonOpts });
    const matBronzeWarm = new THREE.MeshToonMaterial({ color: 0x8a5836, ...toonOpts });
    const matSealRed = new THREE.MeshToonMaterial({ color: 0xbe3826, ...toonOpts });
    const GOLD_LINE = 0x694a18;

    // 1. Circular Mountain-Top Viewing Plaza ("圓形山頂觀景廣場") + Curved White Stone Balustrades (Photo 1)
    const plazaLower = gungbatPart(new THREE.CylinderGeometry(0.120, 0.132, 0.008, 28), matPlinth, 24);
    plazaLower.position.y = 0.004;
    const plazaDeck = gungbatPart(new THREE.CylinderGeometry(0.114, 0.118, 0.006, 28), matPlinth, 24);
    plazaDeck.position.y = 0.011;
    g.add(plazaLower, plazaDeck);

    // Subtle concentric stone paving rings on the circular plaza (Photo 1)
    const plazaRingSegs = [];
    for (const pr of [0.068, 0.096]) {
      const ringPts = [];
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        ringPts.push([Math.sin(a) * pr, 0.0145, Math.cos(a) * pr]);
      }
      plazaRingSegs.push(ringPts);
    }
    g.add(fineLines(plazaRingSegs, INK, 0.28));

    // Curved white-marble perimeter balustrade leaving front viewing entrance open (Photo 1!)
    const railR = 0.111;
    const railTopPtsL = [];
    const railMidPtsL = [];
    const railPosts = 20;
    for (let i = 0; i <= railPosts; i++) {
      // Sweep from +0.34 rad (front-right) around back to 2*PI - 0.34 rad (front-left)
      const a = lerp(0.34, Math.PI * 2 - 0.34, i / railPosts);
      const rx = Math.sin(a) * railR;
      const rz = Math.cos(a) * railR;
      railTopPtsL.push([rx, 0.025, rz]);
      railMidPtsL.push([rx, 0.019, rz]);
      const post = gungbatPart(new THREE.BoxGeometry(0.0036, 0.013, 0.0036), matPlaster);
      post.position.set(rx, 0.0205, rz);
      post.rotation.y = a;
      g.add(post);
    }
    g.add(fineLines([railTopPtsL, railMidPtsL], INK, 0.62));

    // 2. Forecourt Bronze Worship Vessels ("前庭青銅四足方鼎香爐 ＋ 左右雙寶塔青銅熏爐", Photo 1!)
    const foreZ = 0.078;
    const censerGroup = new THREE.Group();
    for (const [lx, lz] of [[-0.012, -0.005], [0.012, -0.005], [-0.012, 0.005], [0.012, 0.005]]) {
      const leg = gungbatPart(new THREE.CylinderGeometry(0.0016, 0.0012, 0.009, 6), matBronzeDark, 24);
      leg.position.set(lx, 0.0185, foreZ + lz);
      censerGroup.add(leg);
    }
    const censerBody = gungbatPart(new THREE.BoxGeometry(0.028, 0.009, 0.013), matBronzeWarm);
    censerBody.position.set(0, 0.026, foreZ);
    const censerRoof = makeGungbatRoof(0.032, 0.017, 0.008, matBronzeDark);
    censerRoof.position.set(0, 0.0305, foreZ);
    censerGroup.add(censerBody, censerRoof);

    // Flanking Twin Multi-Tiered Bronze Pagoda Censers ("左右青銅寶塔熏爐", Photo 1)
    for (const px of [-0.033, 0.033]) {
      const pBase = gungbatPart(new THREE.CylinderGeometry(0.0058, 0.0070, 0.008, 6), matBronzeDark, 22);
      pBase.position.set(px, 0.018, foreZ);
      const pMid = gungbatPart(new THREE.CylinderGeometry(0.0046, 0.0056, 0.009, 6), matBronzeWarm, 22);
      pMid.position.set(px, 0.0265, foreZ);
      const pEave1 = gungbatPart(new THREE.ConeGeometry(0.0082, 0.0045, 6), matBronzeDark, 20);
      pEave1.position.set(px, 0.0235, foreZ);
      const pTop = gungbatPart(new THREE.CylinderGeometry(0.0032, 0.0042, 0.008, 6), matBronzeWarm, 22);
      pTop.position.set(px, 0.035, foreZ);
      const pEave2 = gungbatPart(new THREE.ConeGeometry(0.0068, 0.0042, 6), matBronzeDark, 20);
      pEave2.position.set(px, 0.032, foreZ);
      const pSpire = gungbatPart(new THREE.ConeGeometry(0.0038, 0.0085, 6), matBronzeDark, 20);
      pSpire.position.set(px, 0.042, foreZ);
      censerGroup.add(pBase, pMid, pEave1, pTop, pEave2, pSpire);
    }
    g.add(censerGroup);

    // 3. Square Stepped Polished Black-Granite Plinth ("方形黑曜花崗岩『金母寶座』基座", Photos 1 & 3!)
    const blkStep = gungbatPart(new THREE.BoxGeometry(0.098, 0.006, 0.092), matBlackGranite);
    blkStep.position.set(0, 0.017, 0);
    const blkMain = gungbatPart(new THREE.BoxGeometry(0.088, 0.017, 0.084), matBlackGranite);
    blkMain.position.set(0, 0.0285, 0);
    g.add(blkStep, blkMain);

    // Subtle engraved golden seal-script strokes ("金母寶座") & border panel on front of black granite plinth (Photo 3)
    const plinthInscr = [
      [[-0.038, 0.022, 0.0426], [0.038, 0.022, 0.0426], [0.038, 0.034, 0.0426], [-0.038, 0.034, 0.0426], [-0.038, 0.022, 0.0426]],
      [[-0.015, 0.025, 0.0428], [-0.015, 0.031, 0.0428]],
      [[-0.005, 0.025, 0.0428], [-0.005, 0.031, 0.0428]],
      [[0.005, 0.025, 0.0428], [0.005, 0.031, 0.0428]],
      [[0.015, 0.025, 0.0428], [0.015, 0.031, 0.0428]],
    ];
    g.add(fineLines(plinthInscr, 0x9b8650, 0.55));

    // 4. Carved Five-Dragon & Ruyi-Cloud Gilded Pedestal ("五龍拱聖浮雕貼金圓座 ＋ 探爪捧金珠 ＋ 四枚篆書方印", Photos 1, 2, 3!)
    const pedBaseY = 0.037;
    const pedDrumH = 0.036;
    const pedDrum = gungbatPart(new THREE.CylinderGeometry(0.038, 0.042, pedDrumH, 16), matGoldDeep, 24);
    pedDrum.position.y = pedBaseY + pedDrumH / 2;
    g.add(pedDrum);

    // Central vertical scroll-scepter pilaster between the two front dragons (Photos 2 & 3!)
    const centerScroll = gungbatPart(new THREE.CylinderGeometry(0.0038, 0.0034, 0.028, 8), matGoldLeaf, 24);
    centerScroll.position.set(0, pedBaseY + 0.016, 0.040);
    const scrollCap = gungbatPart(new THREE.CylinderGeometry(0.0046, 0.0046, 0.0045, 8), matGoldBright, 24);
    scrollCap.rotation.z = Math.PI / 2;
    scrollCap.position.set(0, pedBaseY + 0.028, 0.042);
    g.add(centerScroll, scrollCap);

    // 5 High-Relief Coiling Golden Dragons around the pedestal (front-left & front-right pair prominent in Photos 2 & 3!)
    const dragonAngles = [-0.40, 0.42, -1.28, 1.30, Math.PI];
    for (let d = 0; d < dragonAngles.length; d++) {
      const da = dragonAngles[d];
      const dir = d % 2 === 0 ? -1 : 1;
      // Sinuous coiling golden dragon body wrapping around drum
      const bodyCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.sin(da - dir * 0.42) * 0.041, pedBaseY + 0.006, Math.cos(da - dir * 0.42) * 0.041),
        new THREE.Vector3(Math.sin(da - dir * 0.18) * 0.044, pedBaseY + 0.015, Math.cos(da - dir * 0.18) * 0.044),
        new THREE.Vector3(Math.sin(da + dir * 0.04) * 0.043, pedBaseY + 0.008, Math.cos(da + dir * 0.04) * 0.043),
        new THREE.Vector3(Math.sin(da) * 0.045, pedBaseY + 0.023, Math.cos(da) * 0.045),
      ]);
      const dBody = gungbatPart(new THREE.TubeGeometry(bodyCurve, 12, 0.0048, 7, false), matGoldLeaf, 26);
      g.add(dBody);

      // Jutting sculpted golden dragon head with open jaws & swept-back golden mane (Photos 2 & 3!)
      const dHead = new THREE.Group();
      const upperJaw = gungbatPart(new THREE.BoxGeometry(0.0085, 0.0052, 0.0125), matGoldBright);
      upperJaw.position.set(0, 0.0022, 0.004);
      const lowerJaw = gungbatPart(new THREE.BoxGeometry(0.0072, 0.0032, 0.010), matGoldLeaf);
      lowerJaw.position.set(0, -0.0022, 0.003);
      lowerJaw.rotation.x = 0.24;
      // Swept-back golden mane & horns
      for (const mx of [-0.0032, 0.0032]) {
        const horn = gungbatPart(new THREE.ConeGeometry(0.0022, 0.010, 5), matGoldBright, 22);
        horn.rotation.x = -1.15;
        horn.rotation.z = mx * 45;
        horn.position.set(mx, 0.0052, -0.003);
        dHead.add(horn);
      }
      dHead.add(upperJaw, lowerJaw);
      dHead.position.set(Math.sin(da) * 0.044, pedBaseY + 0.025, Math.cos(da) * 0.044);
      dHead.rotation.y = da + dir * 0.22;
      g.add(dHead);
    }

    // Signature Outstretched Front-Left Dragon Forelimb & Talons Clutching the Gleaming Golden Pearl ("探爪捧金珠", Photos 1, 2, 3!!)
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.018, pedBaseY + 0.008, 0.040),
      new THREE.Vector3(-0.024, pedBaseY + 0.004, 0.047),
      new THREE.Vector3(-0.028, pedBaseY + 0.006, 0.053),
    ]);
    const pearlArm = gungbatPart(new THREE.TubeGeometry(armCurve, 8, 0.0038, 6, false), matGoldLeaf, 24);
    const dragonPearl = gungbatPart(new THREE.SphereGeometry(0.0070, 12, 12), matGoldBright, 28);
    dragonPearl.position.set(-0.029, pedBaseY + 0.0085, 0.055);
    const clawSegs = [];
    for (let c = 0; c < 4; c++) {
      const ca = -0.8 + c * 0.55;
      clawSegs.push([
        [-0.029 + Math.sin(ca) * 0.005, pedBaseY + 0.004, 0.055 + Math.cos(ca) * 0.005],
        [-0.029 + Math.sin(ca) * 0.0076, pedBaseY + 0.012, 0.055 + Math.cos(ca) * 0.0076],
      ]);
    }
    g.add(pearlArm, dragonPearl, fineLines(clawSegs, GOLD_LINE, 0.80));

    // Auspicious Ruyi Cloud Collar ("如意祥雲束腰") + 4 Front Square Seal-Script Tablets ("四枚篆書方印", Photos 2 & 3!)
    const cloudY = pedBaseY + pedDrumH + 0.003;
    for (let i = 0; i < 14; i++) {
      const ca = (i / 14) * Math.PI * 2;
      // Leave space on immediate front for the 4 square seal blocks
      if (Math.abs(Math.atan2(Math.sin(ca), Math.cos(ca))) < 0.55) continue;
      const lobe = gungbatPart(new THREE.SphereGeometry(0.0068, 8, 8), matGoldLeaf, 26);
      lobe.scale.set(1.25, 0.72, 0.85);
      lobe.position.set(Math.sin(ca) * 0.038, cloudY, Math.cos(ca) * 0.038);
      lobe.rotation.y = ca;
      g.add(lobe);
    }
    const sealTabSegs = [];
    for (const sx of [-0.021, -0.007, 0.007, 0.021]) {
      const tab = gungbatPart(new THREE.BoxGeometry(0.0112, 0.0102, 0.0065), matGoldBright);
      const tz = Math.sqrt(Math.max(0.0004, 0.040 * 0.040 - sx * sx));
      tab.position.set(sx, cloudY + 0.001, tz);
      tab.rotation.y = Math.asin(sx / 0.040);
      g.add(tab);
      // Tiny incised seal-script stroke motif inside each front square block
      sealTabSegs.push([
        [sx - 0.003, cloudY - 0.002, tz + 0.0036],
        [sx + 0.003, cloudY - 0.002, tz + 0.0036],
        [sx + 0.003, cloudY + 0.004, tz + 0.0036],
        [sx - 0.003, cloudY + 0.004, tz + 0.0036],
      ]);
    }
    g.add(fineLines(sealTabSegs, GOLD_LINE, 0.72));

    // Octagonal lotus-petal transition plinth immediately under the robe skirt hem (Photos 2 & 3)
    const robeStartY = cloudY + 0.006; // ~0.082
    const hemBase = gungbatPart(new THREE.CylinderGeometry(0.036, 0.041, 0.006, 8), matGoldLeaf, 22);
    hemBase.position.y = robeStartY;
    g.add(hemBase);

    // 5. Sculpted 38-Meter Gilded-Bronze Dragon Mother Figure ("三十八米貼金銅鑄龍母聖像", y = 0.084..0.312)
    // 5a. Custom Procedural 3D Flowing Ceremonial Robe ("曳地寬擺長裙與百越禮服衣身")
    const robeGeo = (() => {
      const nu = 36;
      const nv = 24;
      const positions = new Float32Array((nu + 1) * (nv + 1) * 3);
      const indices = [];
      const y0 = robeStartY + 0.002; // 0.084
      const y1 = 0.246;
      for (let j = 0; j <= nv; j++) {
        const v = j / nv;
        const y = lerp(y0, y1, v);
        // Bell-flared skirt tapering gracefully to high waist (v=0.56), widening to cloud-collar shoulders (v=0.90), closing to neck (v=1.0)
        let rx;
        let rz;
        if (v < 0.56) {
          const k = Math.pow(1 - v / 0.56, 1.48);
          rx = 0.0185 + 0.0205 * k;
          rz = 0.0145 + 0.0195 * k;
        } else if (v < 0.90) {
          const u = smooth((v - 0.56) / 0.34);
          rx = lerp(0.0185, 0.0255, u);
          rz = lerp(0.0145, 0.0158, u);
        } else {
          const u = smooth((v - 0.90) / 0.10);
          rx = lerp(0.0255, 0.0082, u);
          rz = lerp(0.0158, 0.0082, u);
        }

        for (let i = 0; i <= nu; i++) {
          const theta = (i / nu) * Math.PI * 2;
          const sinT = Math.sin(theta);
          const cosT = Math.cos(theta);
          // Subtle vertical drapery pleats strongest near skirt hem
          const pleat = (1 - smooth(v * 1.15)) * 0.0014 * Math.cos(theta * 8);
          // Slight windward drift to +X around mid-robe matching Photos 1, 2, 3
          const windShiftX = Math.sin(v * Math.PI) * 0.0022;
          const idx = (j * (nu + 1) + i) * 3;
          positions[idx + 0] = (rx + pleat) * sinT + windShiftX;
          positions[idx + 1] = y;
          positions[idx + 2] = (rz + pleat) * cosT;
        }
      }
      for (let j = 0; j < nv; j++) {
        for (let i = 0; i < nu; i++) {
          const a = j * (nu + 1) + i;
          const b = a + 1;
          const c = (j + 1) * (nu + 1) + i;
          const d = c + 1;
          indices.push(a, b, d, a, d, c);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    })();
    g.add(gungbatPart(robeGeo, matGoldLeaf, 28));

    // 5b. Tiered Cloud-Collar Shoulder Cape ("層疊百越披肩／雲肩", clearly visible on shoulders in Photos 2 & 3!)
    for (const side of [-1, 1]) {
      for (let tier = 0; tier < 2; tier++) {
        const cap = gungbatPart(new THREE.SphereGeometry(0.0115 - tier * 0.0015, 10, 8), matGoldBright, 26);
        cap.scale.set(1.15, 0.42, 1.18);
        cap.position.set(side * (0.020 + tier * 0.0015), 0.236 - tier * 0.009, 0.001);
        cap.rotation.z = -side * (0.36 + tier * 0.08);
        g.add(cap);
      }
    }

    // 5c. Asymmetric Wind-Billowing Wide Ceremonial Sleeves ("迎風飛揚寬袍大袖", signature S-curve silhouette on +X right side in Photos 1, 2, 3!!)
    // Viewer-Right (+X, Statue's Left) dramatic wind-swept wide sleeve wing:
    const rightSleeveShape = new THREE.Shape();
    rightSleeveShape.moveTo(0.018, 0.234);
    rightSleeveShape.bezierCurveTo(0.032, 0.224, 0.034, 0.200, 0.039, 0.184);
    rightSleeveShape.bezierCurveTo(0.048, 0.168, 0.049, 0.154, 0.038, 0.146); // Bold wind-billowed outer cuff lobe!
    rightSleeveShape.bezierCurveTo(0.030, 0.142, 0.024, 0.150, 0.021, 0.162);
    rightSleeveShape.bezierCurveTo(0.018, 0.182, 0.015, 0.208, 0.014, 0.228);
    rightSleeveShape.closePath();
    const rightSleeveGeo = new THREE.ExtrudeGeometry(rightSleeveShape, {
      depth: 0.013,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.0022,
      bevelThickness: 0.0022,
      curveSegments: 16,
    });
    rightSleeveGeo.translate(0, 0, -0.004);
    const rightSleeve = gungbatPart(rightSleeveGeo, matGoldLeaf, 26);
    rightSleeve.rotation.y = -0.14;
    // Recessed dark-gold inner cuff shadow on the wind-billowed right sleeve (Photos 2 & 3!)
    const rightCuffShadow = gungbatPart(new THREE.SphereGeometry(0.0068, 8, 8), matGoldDeep, 28);
    rightCuffShadow.scale.set(0.95, 1.35, 0.55);
    rightCuffShadow.position.set(0.035, 0.156, 0.005);
    g.add(rightSleeve, rightCuffShadow);

    // Viewer-Left (-X, Statue's Right) draped wide hanging sleeve:
    const leftSleeveShape = new THREE.Shape();
    leftSleeveShape.moveTo(-0.018, 0.234);
    leftSleeveShape.bezierCurveTo(-0.031, 0.222, -0.034, 0.196, -0.033, 0.172);
    leftSleeveShape.bezierCurveTo(-0.033, 0.154, -0.027, 0.146, -0.021, 0.152);
    leftSleeveShape.bezierCurveTo(-0.017, 0.166, -0.015, 0.198, -0.014, 0.228);
    leftSleeveShape.closePath();
    const leftSleeveGeo = new THREE.ExtrudeGeometry(leftSleeveShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.0020,
      bevelThickness: 0.0020,
      curveSegments: 14,
    });
    leftSleeveGeo.translate(0, 0, -0.003);
    const leftSleeve = gungbatPart(leftSleeveGeo, matGoldLeaf, 26);
    leftSleeve.rotation.y = 0.12;
    g.add(leftSleeve);

    // 5d. Pointed Front Ceremonial Apron Sash ("圭尖形蔽膝"), Ruyi Cord Knot ("胸前如意綬結"), & Diagonal Fluttering Ribbons ("迎風斜飄雙綬帶", Photos 1, 2, 3!)
    const sashShape = new THREE.Shape();
    sashShape.moveTo(-0.0055, 0.106);
    sashShape.lineTo(-0.0076, 0.016);
    sashShape.lineTo(0, 0); // Crisp V-pointed ceremonial tip ("圭尖")!
    sashShape.lineTo(0.0076, 0.016);
    sashShape.lineTo(0.0055, 0.106);
    sashShape.closePath();
    const sashGeo = new THREE.ExtrudeGeometry(sashShape, { depth: 0.0035, bevelEnabled: false });
    const frontSash = gungbatPart(sashGeo, matGoldBright, 22);
    // Tilt forward at bottom so it follows the bell-flared skirt slope cleanly!
    frontSash.position.set(0, 0.104, 0.0285);
    frontSash.rotation.x = -0.135;
    g.add(frontSash);

    // Sculpted Ruyi cord knot right beneath the hands (Photos 2 & 3)
    const jyujiKnot = gungbatPart(new THREE.TorusGeometry(0.0042, 0.0014, 6, 12), matGoldBright, 24);
    jyujiKnot.position.set(0, 0.198, 0.0185);
    g.add(jyujiKnot);

    // Two graceful wavy ribbons sweeping diagonally from beneath the hands toward lower-right (+X) across the skirt (Photos 1, 2, 3!!)
    const rib1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.002, 0.196, 0.0185),
      new THREE.Vector3(0.008, 0.172, 0.020),
      new THREE.Vector3(0.014, 0.146, 0.024),
      new THREE.Vector3(0.021, 0.124, 0.028),
      new THREE.Vector3(0.024, 0.112, 0.031),
    ]);
    const rib2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.001, 0.194, 0.0185),
      new THREE.Vector3(0.005, 0.166, 0.021),
      new THREE.Vector3(0.010, 0.138, 0.025),
      new THREE.Vector3(0.016, 0.114, 0.030),
      new THREE.Vector3(0.019, 0.102, 0.033),
    ]);
    g.add(
      gungbatPart(new THREE.TubeGeometry(rib1, 14, 0.0018, 5, false), matGoldBright, 26),
      gungbatPart(new THREE.TubeGeometry(rib2, 14, 0.0016, 5, false), matGoldLeaf, 26),
    );

    // 5e. Both Forearms & Clasped Hands Cradling the Cinnabar-and-Gold Imperial Seal at Chest ("雙手當胸捧龍母寶印", Photos 1, 2, 3!)
    for (const side of [-1, 1]) {
      const armPath = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.023, 0.226, 0.004),
        new THREE.Vector3(side * 0.024, 0.212, 0.013),
        new THREE.Vector3(side * 0.008, 0.213, 0.021),
      ]);
      g.add(gungbatPart(new THREE.TubeGeometry(armPath, 8, 0.0048, 7, false), matGoldLeaf, 26));
    }
    const handsClasped = gungbatPart(new THREE.BoxGeometry(0.017, 0.0055, 0.009), matGoldBright);
    handsClasped.position.set(0, 0.2135, 0.022);
    // Square Dragon Mother Imperial Seal ("龍母寶印") with warm cinnabar-red front face + crouching dragon knob on top!
    const sealBox = gungbatPart(new THREE.BoxGeometry(0.0124, 0.0105, 0.0105), matGoldBright);
    sealBox.position.set(0, 0.221, 0.0215);
    const sealFace = gungbatPart(new THREE.BoxGeometry(0.0092, 0.0078, 0.0016), matSealRed);
    sealFace.position.set(0, 0.221, 0.0268);
    const sealKnob = gungbatPart(new THREE.ConeGeometry(0.0030, 0.0065, 5), matGoldBright, 24);
    sealKnob.position.set(0, 0.229, 0.0215);
    g.add(handsClasped, sealBox, sealFace, sealKnob);

    // 5f. Columnar Neck, Dignified Serene Face, Open Circular Golden Hoop Earrings, & Pointed Baiyue Phoenix Coronet ("慈祥面容 ＋ 雙耳金環 ＋ 鳳冠寶髻", Photos 1, 2, 3!)
    const neck = gungbatPart(new THREE.CylinderGeometry(0.0068, 0.0078, 0.015, 12), matGoldLeaf, 26);
    neck.position.set(0, 0.251, 0.001);
    // Upper-chest torque necklace ("瓔珞項圈")
    const torque = gungbatPart(new THREE.TorusGeometry(0.0098, 0.0013, 6, 14, Math.PI), matGoldBright, 24);
    torque.rotation.x = Math.PI * 0.62;
    torque.position.set(0, 0.244, 0.004);
    g.add(neck, torque);

    // Sculpted serene oval head + subtle 3D nose bridge + auspicious earlobes
    const headY = 0.269;
    const head = gungbatPart(new THREE.SphereGeometry(0.0124, 16, 14), matGoldLeaf, 28);
    head.scale.set(0.86, 1.14, 0.92);
    head.position.set(0, headY, 0.0015);
    const nose = gungbatPart(new THREE.ConeGeometry(0.0020, 0.0065, 4), matGoldBright, 26);
    nose.position.set(0, headY - 0.0005, 0.0125);
    nose.rotation.x = -0.18;
    g.add(head, nose);

    // Auspicious ears + Open Circular Golden Hoop Earrings ("百越圓形金耳環", unmistakably silhouetted in Photos 2 & 3!!)
    for (const side of [-1, 1]) {
      const ear = gungbatPart(new THREE.SphereGeometry(0.0032, 6, 6), matGoldLeaf, 26);
      ear.scale.set(0.55, 1.35, 0.75);
      ear.position.set(side * 0.0108, headY - 0.001, 0.001);
      const hoop = gungbatPart(new THREE.TorusGeometry(0.0034, 0.00078, 6, 14), matGoldBright, 24);
      hoop.position.set(side * 0.0114, headY - 0.0072, 0.0015);
      hoop.rotation.y = side * 0.22;
      g.add(ear, hoop);
    }

    // Tiered Pointed Golden Baiyue Phoenix Coronet & Hair Chignon ("尖拱火焰鳳冠寶髻", Photos 1, 2, 3!)
    const chignon = gungbatPart(new THREE.SphereGeometry(0.0105, 12, 10), matGoldDeep, 26);
    chignon.scale.set(0.92, 1.05, 0.95);
    chignon.position.set(0, headY + 0.007, -0.002);
    const crownBand = gungbatPart(new THREE.CylinderGeometry(0.0112, 0.0116, 0.0065, 12), matGoldBright, 24);
    crownBand.position.set(0, headY + 0.011, 0.001);
    // Pointed front phoenix/lotus crown plate
    const crownShape = new THREE.Shape();
    crownShape.moveTo(-0.0105, 0);
    crownShape.quadraticCurveTo(-0.0095, 0.011, 0, 0.019);
    crownShape.quadraticCurveTo(0.0095, 0.011, 0.0105, 0);
    crownShape.closePath();
    const crownPlateGeo = new THREE.ExtrudeGeometry(crownShape, { depth: 0.0045, bevelEnabled: false, curveSegments: 10 });
    crownPlateGeo.translate(0, 0, -0.0022);
    const crownPlate = gungbatPart(crownPlateGeo, matGoldBright, 22);
    crownPlate.position.set(0, headY + 0.011, 0.006);
    crownPlate.rotation.x = -0.10;
    // Top pointed finial pin ("鳳冠尖頂寶簪", Photo 1, 2, 3!)
    const crownApex = gungbatPart(new THREE.ConeGeometry(0.0036, 0.012, 8), matGoldBright, 22);
    crownApex.position.set(0, headY + 0.028, 0.001);
    g.add(chignon, crownBand, crownPlate, crownApex);

    // Fine antique-bronze Gungbat linework for serene brows/eyes/lips, collar lapels & drapery folds
    const statueDetailLines = [
      // Serene arched eyebrows & downcast eyes
      [[-0.0062, headY + 0.0042, 0.0122], [-0.0038, headY + 0.0052, 0.0128], [-0.0016, headY + 0.0042, 0.0128]],
      [[0.0016, headY + 0.0042, 0.0128], [0.0038, headY + 0.0052, 0.0128], [0.0062, headY + 0.0042, 0.0122]],
      [[-0.0054, headY + 0.0022, 0.0124], [-0.0022, headY + 0.0020, 0.0129]],
      [[0.0022, headY + 0.0020, 0.0129], [0.0054, headY + 0.0022, 0.0124]],
      [[-0.0024, headY - 0.0048, 0.0122], [0, headY - 0.0052, 0.0126], [0.0024, headY - 0.0048, 0.0122]],
      // Crossed ceremonial collar lapels above the seal
      [[-0.0085, 0.244, 0.010], [-0.002, 0.231, 0.016]],
      [[0.0085, 0.244, 0.010], [0.002, 0.231, 0.016]],
      // Skirt border band near hem (Photos 2 & 3)
      [[-0.032, 0.094, 0.024], [-0.016, 0.094, 0.032], [0, 0.094, 0.035], [0.016, 0.094, 0.032], [0.032, 0.094, 0.024]],
    ];
    g.add(fineLines(statueDetailLines, GOLD_LINE, 0.78));

    // 6. Lush Hegang Hill Pines & Banyans framing the circular hilltop plaza (Photo 1!)
    for (const [tx, tz, sc, mode] of [
      [-0.122, -0.028, 1.02, 'pine'],
      [-0.104, 0.036, 0.90, 'banyan'],
      [0.124, -0.022, 0.98, 'banyan'],
      [0.106, 0.038, 0.88, 'banyan'],
      [0.008, -0.124, 0.94, 'pine'],
    ]) {
      const tr = makeGungbatTree(sc, mode);
      tr.position.set(tx, 0, tz);
      g.add(tr);
    }

    const placedStatue = standTown(g, S.lungmouStatue, -0.08, false);
    placedStatue.updateMatrixWorld(true);
    smokeSources.push(placedStatue.localToWorld(new THREE.Vector3(0, 0.038, foreZ)));
  }

  // ---- 南寧青秀山「龍象塔」（九層八角重簷水磨青灰磚塔：梅花間竹錯落真假券門 ＋ 九重密疊菱角牙子磚與雙層翠綠琉璃重簷 ＋ 高聳微凹翠綠琉璃攢尖塔頂 ＋ 螭首《重建龍象塔碑記》黑石碑與綠瓦涼亭）
  if (S.lungzoeng) {
    const g = new THREE.Group();
    const matLzBrick = new THREE.MeshToonMaterial({ map: TEX.lungzoengBrickTex, ...toonOpts });
    const matSawtooth = new THREE.MeshToonMaterial({ color: 0xa29c8e, ...toonOpts });
    const matEmeraldGlaze = new THREE.MeshToonMaterial({ color: 0x226e4e, ...toonOpts });
    const matEmeraldBright = new THREE.MeshToonMaterial({ color: 0x29805b, ...toonOpts });
    const matBlackStele = new THREE.MeshToonMaterial({ color: 0x1a1e24, ...toonOpts });

    // 1. Wooded Qingxiu Mountain Stone Terrace + Front Stairway (Photos 1, 4, 5, 6)
    const hillKnoll = gungbatPart(new THREE.CylinderGeometry(0.082, 0.105, 0.014, 12), matPlinth, 22);
    hillKnoll.position.y = 0.007;
    const octBase = gungbatPart(new THREE.CylinderGeometry(0.064, 0.067, 0.009, 8), matPlinth, 20);
    octBase.position.y = 0.0185;
    const frontSteps = gungbatPart(new THREE.BoxGeometry(0.036, 0.010, 0.022), matPlinth);
    frontSteps.position.set(0, 0.015, 0.068);
    g.add(hillKnoll, octBase, frontSteps);

    // Helper: Octagonal brick story rotated by `Math.PI / 4` on odd stories so open & blind arches alternate in a true checkerboard!
    function makeLzStory(rTop, rBot, h, isFirst, stIdx) {
      const geo = new THREE.CylinderGeometry(rTop, rBot, h, 8, 1, true);
      const uv = geo.attributes.uv;
      const v0 = isFirst ? 0.0 : 0.5;
      const v1 = isFirst ? 0.5 : 1.0;
      for (let i = 0; i < uv.count; i++) {
        uv.setY(i, lerp(v0, v1, uv.getY(i)));
      }
      const m = gungbatPart(geo, matLzBrick, 20);
      // Rotating an octagon by 45° (PI / 4) keeps all 8 corners aligned while shifting open vs blind arches by 1 face!
      if (stIdx % 2 === 1) m.rotation.y = Math.PI / 4;
      return m;
    }

    // Helper: Multi-course sawtooth brick corbelling + DOUBLE emerald-green glazed octagonal eaves ("疊澀菱角牙子磚＋雙層綠琉璃重簷")!
    function makeDoubleGreenEave(rInner, yBase) {
      const eg = new THREE.Group();
      const corbel1 = gungbatPart(new THREE.CylinderGeometry(rInner + 0.0045, rInner + 0.001, 0.0038, 8), matSawtooth, 20);
      corbel1.position.y = yBase + 0.0019;
      // Lower green-glazed octagonal eave
      const eaveLow = gungbatPart(new THREE.CylinderGeometry(rInner + 0.0035, rInner + 0.0108, 0.0038, 8), matEmeraldGlaze, 20);
      eaveLow.position.y = yBase + 0.0052;
      const corbel2 = gungbatPart(new THREE.CylinderGeometry(rInner + 0.0040, rInner + 0.0030, 0.0028, 8), matSawtooth, 20);
      corbel2.position.y = yBase + 0.0082;
      // Upper green-glazed octagonal eave ("重簷")
      const eaveHigh = gungbatPart(new THREE.CylinderGeometry(rInner + 0.0022, rInner + 0.0096, 0.0038, 8), matEmeraldBright, 20);
      eaveHigh.position.y = yBase + 0.0112;
      eg.add(corbel1, eaveLow, corbel2, eaveHigh);
      return eg;
    }

    // 2. 9 Tapering Octagonal Stories (1F to 9F, Photos 1, 2, 3, 5!)
    let curY = 0.023;
    for (let s = 0; s < 9; s++) {
      const t = s / 8;
      const rBot = lerp(0.056, 0.027, Math.pow(t, 0.92));
      const rTop = rBot - 0.0018;
      const h = s === 0 ? 0.038 : lerp(0.025, 0.014, t);

      const story = makeLzStory(rTop, rBot, h, s === 0, s);
      story.position.y = curY + h / 2;
      g.add(story);
      curY += h;
      g.add(makeDoubleGreenEave(rTop, curY));
      curY += 0.0130;
    }

    // 3. Signature Tall Concave Emerald-Green Glazed Octagonal Spire Roof + Steeple Finial (Photos 4 & 6!!)
    // Built as a 3-stage concave-flared emerald octagonal cone so it has that unmistakable steep pointed silhouette!
    const rBaseSpire = 0.032;
    const sp1 = gungbatPart(new THREE.CylinderGeometry(rBaseSpire * 0.58, rBaseSpire, 0.016, 8), matEmeraldGlaze, 18);
    sp1.position.y = curY + 0.008;
    const sp2 = gungbatPart(new THREE.CylinderGeometry(rBaseSpire * 0.26, rBaseSpire * 0.58, 0.018, 8), matEmeraldBright, 18);
    sp2.position.y = curY + 0.025;
    const sp3 = gungbatPart(new THREE.ConeGeometry(rBaseSpire * 0.26, 0.022, 8), matEmeraldBright, 18);
    sp3.position.y = curY + 0.045;
    const finialStem = fineLines([[[0, curY + 0.055, 0], [0, curY + 0.070, 0]]], INK, 0.92);
    const finialOrb = gungbatPart(new THREE.SphereGeometry(0.0036, 8, 8), matEmeraldGlaze, 26);
    finialOrb.position.y = curY + 0.060;
    g.add(sp1, sp2, sp3, finialStem, finialOrb);

    // 4. Foreground Black Marble Stele ("《重建龍象塔碑記》黑石螭首石碑", Photos 3 & 5) + Small Green-Glazed Pavilion (Photo 5) + Qingxiu Pines!
    const steleBase = gungbatPart(new THREE.BoxGeometry(0.024, 0.006, 0.012), matPlinth);
    steleBase.position.set(0.012, 0.017, 0.076);
    const steleTablet = gungbatPart(new THREE.BoxGeometry(0.020, 0.028, 0.005), matBlackStele);
    steleTablet.position.set(0.012, 0.034, 0.076);
    const steleDragonCap = gungbatPart(new THREE.CylinderGeometry(0.010, 0.012, 0.008, 6), matPlaster, 22);
    steleDragonCap.scale.set(1.1, 1, 0.5);
    steleDragonCap.position.set(0.012, 0.051, 0.076);
    g.add(steleBase, steleTablet, steleDragonCap);

    // Small 4-column emerald-glazed pavilion beside the pagoda terrace (Photo 5 bottom-left!)
    const pav = new THREE.Group();
    for (const [px, pz] of [[-0.012, -0.012], [0.012, -0.012], [-0.012, 0.012], [0.012, 0.012]]) {
      const pCol = fineLines([[[px, 0.014, pz], [px, 0.038, pz]]], TIMBER, 0.88);
      pav.add(pCol);
    }
    const pavRoof = gungbatPart(new THREE.ConeGeometry(0.024, 0.015, 4), matEmeraldBright, 18);
    pavRoof.rotation.y = Math.PI / 4;
    pavRoof.position.y = 0.045;
    pav.position.set(-0.068, 0, 0.036);
    g.add(pav);

    // Lush Qingxiu Mountain Pines & Banyans framing the base (Photos 4 & 6!)
    for (const [tx, tz, sc, mode] of [
      [-0.088, -0.018, 0.96, 'pine'],
      [0.086, 0.014, 0.94, 'banyan'],
      [-0.052, 0.068, 0.78, 'pine'],
      [0.062, -0.056, 0.90, 'banyan'],
    ]) {
      const tr = makeGungbatTree(sc, mode);
      tr.position.set(tx, 0.008, tz);
      g.add(tr);
    }

    standTown(g, S.lungzoeng, Math.PI / 8 + 0.12, false);
  }

  // ---- REBUILT ULTRA-FINE LANDMARK: 容縣「經略台真武閣」（赭紅砂岩斜坡經略台基 ＋ 一層二十根格木通透敞廳配白石柱礎 ＋ 三層三簷翠綠琉璃筒瓦歇山頂 ＋ 赭紅彩塑高翹飛簷角與正脊群仙寶珠 ＋ 三層外露槓桿斜撐挑樑奇觀 ＋ 紅底金字「真武閣」匾與綠瓦照壁）
  if (S.zanmou) {
    const g = new THREE.Group();
    const matRedBastion = new THREE.MeshToonMaterial({ color: 0xc45a43, ...toonOpts });
    const matIronwood = new THREE.MeshToonMaterial({ color: 0x26201c, ...toonOpts });
    const matEmeraldRoof = new THREE.MeshToonMaterial({ map: TEX.emeraldTileTex, ...toonOpts });
    const matTerraRidge = new THREE.MeshToonMaterial({ color: 0xc96246, ...toonOpts });
    const matGoldTip = new THREE.MeshToonMaterial({ color: 0xdfb042, ...toonOpts });
    const matCourtyardPave = new THREE.MeshToonMaterial({ color: 0xdfd6c5, ...toonOpts });

    // Helper: 4-sided concave-flared emerald-glazed hip roof skirt + 4 terracotta-and-gold upturned corner ridges!
    function makeFourSidedEmeraldEave(wTop, dTop, wBot, dBot, h, yBase) {
      const eg = new THREE.Group();
      // Build 2-stage concave-flared 4-sided frustum so the roof curves gracefully like real Chinese glazed tiles!
      const wMid = lerp(wTop, wBot, 0.56);
      const dMid = lerp(dTop, dBot, 0.56);
      const makeFrustum = (wt, dt, wb, db, y0, y1) => {
        const xt = wt / 2, zt = dt / 2, xb = wb / 2, zb = db / 2;
        const v = [
          [-xb, y0, -zb], [xb, y0, -zb], [xb, y0, zb], [-xb, y0, zb],
          [-xt, y1, -zt], [xt, y1, -zt], [xt, y1, zt], [-xt, y1, zt],
        ];
        const faces = [
          [3, 2, 6, 7], // +Z Front
          [2, 1, 5, 6], // +X Right
          [1, 0, 4, 5], // -Z Back
          [0, 3, 7, 4], // -X Left
        ];
        const pos = [];
        const uvs = [];
        for (const [a, b, c, d] of faces) {
          for (const [p0, p1, p2] of [[a, b, c], [a, c, d]]) {
            for (const k of [p0, p1, p2]) {
              pos.push(...v[k]);
              const isZ = Math.abs(v[a][2] - v[b][2]) < 1e-5;
              const uCoord = isZ ? v[k][0] * 14 : v[k][2] * 14;
              const vCoord = (v[k][1] - y0) / (y1 - y0);
              uvs.push(uCoord, vCoord);
            }
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.computeVertexNormals();
        return gungbatPart(geo, matEmeraldRoof, 16);
      };

      eg.add(makeFrustum(wMid, dMid, wBot, dBot, 0, h * 0.42));
      eg.add(makeFrustum(wTop, dTop, wMid, dMid, h * 0.42, h));

      // 4 Terracotta-Red Hip Ridges + Skyward-Curved Golden-Tipped Corner Horns ("四角赭紅彩塑飛翹脊角", Photos 1, 3, 4!)
      const hornSegs = [];
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const x0 = sx * (wTop / 2), z0 = sz * (dTop / 2);
          const x1 = sx * (wBot / 2), z1 = sz * (dBot / 2);
          const xTip = sx * (wBot / 2 + 0.011), zTip = sz * (dBot / 2 + 0.009);
          const ridgePts = [
            new THREE.Vector3(x0, h + 0.001, z0),
            new THREE.Vector3(lerp(x0, x1, 0.72), h * 0.24, lerp(z0, z1, 0.72)),
            new THREE.Vector3(x1, 0.001, z1),
            new THREE.Vector3(xTip, 0.013, zTip),
          ];
          eg.add(gungbatPart(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ridgePts), 10, 0.0020, 5, false), matTerraRidge, 28));
          const goldHorn = new THREE.Mesh(new THREE.ConeGeometry(0.0022, 0.008, 5), matGoldTip);
          goldHorn.position.set(xTip, 0.016, zTip);
          eg.add(goldHorn);
          hornSegs.push([[x1, 0.001, z1], [xTip, 0.015, zTip]]);
        }
      }
      eg.add(fineLines(hornSegs, INK, 0.85));
      eg.position.y = yBase;
      return eg;
    }

    // 1. Battered Terracotta-Red Sandstone "經略台" Platform + Paved Forecourt + "真武閣" Red Screen Wall (Photos 2 & 3!)
    const toiH = 0.036;
    const toiGeo = new THREE.CylinderGeometry(0.118, 0.132, toiH, 4);
    toiGeo.rotateY(Math.PI / 4);
    toiGeo.scale(1.18, 1, 0.90);
    const gingloekToi = gungbatPart(toiGeo, matRedBastion, 18);
    gingloekToi.position.set(-0.012, toiH / 2, 0);
    const paveTop = gungbatPart(new THREE.BoxGeometry(0.194, 0.004, 0.146), matCourtyardPave);
    paveTop.position.set(-0.012, toiH + 0.001, 0);
    // Forecourt terrace extension on the right/front + cinnabar screen wall with green glazed tiles (Photo 2!)
    const forecourt = gungbatPart(new THREE.BoxGeometry(0.095, toiH * 0.86, 0.115), matPlinth);
    forecourt.position.set(0.105, (toiH * 0.86) / 2, 0.018);
    const screenWall = gungbatPart(new THREE.BoxGeometry(0.062, 0.024, 0.007), matRedBastion);
    screenWall.position.set(0.112, toiH * 0.86 + 0.012, 0.068);
    const screenPlaque = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.011, 0.008), matPlaster);
    screenPlaque.position.set(0.112, toiH * 0.86 + 0.011, 0.068);
    const screenCap = gungbatPart(new THREE.BoxGeometry(0.066, 0.005, 0.011), matEmeraldRoof);
    screenCap.position.set(0.112, toiH * 0.86 + 0.026, 0.068);
    g.add(gingloekToi, paveTop, forecourt, screenWall, screenPlaque, screenCap);

    // 2. 1st Story: Completely Open-Air 20-Column Aged Ironwood Hall + White Drum Stone Bases + Timber Perimeter Rail (Photos 1, 3, 4!)
    const y1 = toiH + 0.003;
    const h1 = 0.046;
    const colXs = [-0.072, -0.042, -0.012, 0.018, 0.048]; // 4 bays wide centered at x = -0.012
    const colZs = [-0.046, -0.015, 0.015, 0.046];         // 3 bays deep
    for (let ix = 0; ix < colXs.length; ix++) {
      for (let iz = 0; iz < colZs.length; iz++) {
        const isEdge = ix === 0 || ix === colXs.length - 1 || iz === 0 || iz === colZs.length - 1;
        const isInnerFour = (ix === 1 || ix === 3) && (iz === 1 || iz === 2);
        if (!isEdge && !isInnerFour) continue;
        const cx = colXs[ix], cz = colZs[iz];
        const drumBase = new THREE.Mesh(new THREE.CylinderGeometry(0.0034, 0.0040, 0.005, 8), matPlaster);
        drumBase.position.set(cx, y1 + 0.0025, cz);
        const col = gungbatPart(new THREE.CylinderGeometry(0.0026, 0.0029, h1 - 0.005, 8), matIronwood, 28);
        col.position.set(cx, y1 + 0.005 + (h1 - 0.005) / 2, cz);
        g.add(drumBase, col);
      }
    }
    // Open-air wooden perimeter railings along left, right, and back of 1st floor (Photo 3!)
    const railSegs = [
      [[-0.072, y1 + 0.011, -0.046], [0.048, y1 + 0.011, -0.046]],
      [[-0.072, y1 + 0.011, -0.046], [-0.072, y1 + 0.011, 0.046]],
    ];
    g.add(fineLines(railSegs, TIMBER, 0.88));

    // Under-eave dark timber beam & Daugung bracket frieze on 1F
    const beam1 = gungbatPart(new THREE.BoxGeometry(0.130, 0.008, 0.098), matIronwood);
    beam1.position.set(-0.012, y1 + h1, 0);
    g.add(beam1);

    // 1st Eave (Wide Sweeping Emerald-Glazed Skirt!)
    const pavGroup = new THREE.Group();
    pavGroup.position.x = -0.012;
    pavGroup.add(makeFourSidedEmeraldEave(0.114, 0.084, 0.184, 0.142, 0.022, y1 + h1 + 0.002));

    // 3. 2nd Story: 5-Bay Dark Ironwood Walls with Open Windows + Cinnabar-and-Gold "真武閣" Plaque + Cantilever Brackets!
    const y2 = y1 + h1 + 0.022;
    const h2 = 0.032;
    const body2 = gungbatPart(new THREE.BoxGeometry(0.106, h2, 0.078), matIronwood);
    body2.position.y = y2 + h2 / 2;
    pavGroup.add(body2);

    // Cinnabar-red horizontal plaque "真武閣" centered under 2nd eave (Photos 1, 2, 4!)
    const zanmouPlaque = gungbatPart(new THREE.BoxGeometry(0.028, 0.009, 0.004), new THREE.MeshToonMaterial({ color: RED, ...toonOpts }));
    zanmouPlaque.position.set(0, y2 + h2 - 0.006, 0.041);
    pavGroup.add(zanmouPlaque);

    // 2nd Eave (Medium Sweeping Emerald-Glazed Skirt!)
    pavGroup.add(makeFourSidedEmeraldEave(0.088, 0.064, 0.148, 0.114, 0.019, y2 + h2));

    // 4. 3rd Story: Upper Dark-Timber Attic + Exposed Forest of Diagonal Lever Struts ("挑斡槓桿斜撐木柱", Photos 2 & 3!) + Hitsaan Hip-and-Gable Crown!
    const y3 = y2 + h2 + 0.018;
    const h3 = 0.026;
    const body3 = gungbatPart(new THREE.BoxGeometry(0.084, h3, 0.060), matIronwood);
    body3.position.y = y3 + h3 / 2;
    pavGroup.add(body3);

    // Iconic dense diagonal timber lever struts & hanging lotus posts under the 3rd eave (Photo 3!)
    const strutSegs = [];
    for (let sx = -0.038; sx <= 0.0385; sx += 0.0126) {
      for (const sz of [-1, 1]) {
        strutSegs.push([[sx, y3 + 0.006, sz * 0.030], [sx, y3 + h3 + 0.003, sz * 0.048]]);
      }
    }
    for (let sz = -0.024; sz <= 0.0245; sz += 0.012) {
      for (const sx of [-1, 1]) {
        strutSegs.push([[sx * 0.042, y3 + 0.006, sz], [sx * 0.060, y3 + h3 + 0.003, sz]]);
      }
    }
    pavGroup.add(fineLines(strutSegs, TIMBER, 0.90));

    // 3rd Roof: True Hitsaan Hip-and-Gable Crown (Lower 4-sided emerald skirt + upper pitched gable ridge + side timber gables + ornate ridge beasts & pearl!)
    const yRoof3 = y3 + h3;
    pavGroup.add(makeFourSidedEmeraldEave(0.072, 0.036, 0.128, 0.096, 0.015, yRoof3));
    const upperGable = makeGungbatRoof(0.076, 0.046, 0.018, matEmeraldRoof);
    upperGable.position.y = yRoof3 + 0.013;
    pavGroup.add(upperGable);

    // Ornate sculpted main ridge parapet + central flaming pearl + twin ciman dragon finials + lightning rods (Photos 1, 3, 4!)
    const mainRidgeY = yRoof3 + 0.032;
    const ornateCrest = gungbatPart(new THREE.BoxGeometry(0.066, 0.006, 0.004), matTerraRidge);
    ornateCrest.position.y = mainRidgeY + 0.002;
    const centerPearl = gungbatPart(new THREE.SphereGeometry(0.0036, 8, 8), matGoldTip, 26);
    centerPearl.position.y = mainRidgeY + 0.007;
    pavGroup.add(ornateCrest, centerPearl);
    const topRods = [
      [[-0.024, mainRidgeY, 0], [-0.024, mainRidgeY + 0.022, 0]],
      [[0.024, mainRidgeY, 0], [0.024, mainRidgeY + 0.022, 0]],
    ];
    pavGroup.add(fineLines(topRods, INK, 0.85));

    g.add(pavGroup);

    // Two manicured courtyard shrubs in front of 1st-story colonnade (Photos 1, 3, 4!) + lush trees around Jinglüetai
    for (const bx of [-0.056, 0.038]) {
      const bush = makeGungbatTree(0.52, 'banyan');
      bush.position.set(bx, toiH, 0.052);
      g.add(bush);
    }
    const backTree = makeGungbatTree(0.95, 'banyan');
    backTree.position.set(-0.125, 0, -0.028);
    const sideBanyan = makeGungbatTree(0.90, 'banyan');
    sideBanyan.position.set(0.135, 0, -0.042);
    g.add(backTree, sideBanyan);

    standTown(g, S.zanmou, 0.28);
  }

  // ---- REBUILT ULTRA-FINE LANDMARK 1: 崇左寧明「左江花山岩畫」（雕塑級前傾喀斯特絕壁 ＋ 512px 手繪古駱越雙羽冠首領與群舞蛙形人、太陽紋銅鼓岩畫 ＋ 臨江棧道竹筏與崖松）
  {
    const g = new THREE.Group();
    // The cliff of 花山 is yellow-brown limestone, grey only where the water has stained it (the user's
    // photographs): a warm buff for the painted face, a greyer one for the crags beside it. It was the cool
    // grey-blue of the other mountains.
    const matKarstRock = new THREE.MeshToonMaterial({ map: TEX.seonTex, color: 0xdcc48c, ...toonOpts });
    const matKarstCrag = new THREE.MeshToonMaterial({ map: TEX.seonTex, color: 0xcfc3a2, ...toonOpts });

    // Sculpted 3D overhanging karst cliff massif (28 x 18 procedural karst precipice — NOT a CAD cylinder!)
    function makeKarstMassif(w, h, d, seedOff = 0, mat = matKarstRock) {
      const segU = 26, segV = 16;
      const pos = [];
      const uvs = [];
      const idx = [];
      const crease = [];

      for (let iv = 0; iv <= segV; iv++) {
        const v = iv / segV; // 0 = river foot, 1 = jagged karst summit
        const crownEnv = v < 0.82 ? 1.0 : Math.cos(((v - 0.82) / 0.18) * Math.PI * 0.48);
        // Natural overhanging rock-shelter bulge ("上凸下凹天然岩廈") on front face
        const overhangZ = Math.sin(v * Math.PI * 0.92) * 0.018;

        for (let iu = 0; iu <= segU; iu++) {
          const u = iu / segU;
          const ang = u * Math.PI * 2;
          const isFront = Math.sin(ang) > 0.15;
          // Jagged multi-spired karst summit silhouette ("岜耀奇峰")
          const spire =
            1.0 +
            (v > 0.65
              ? (v - 0.65) *
                (0.55 * Math.sin(ang * 3 + seedOff) + 0.35 * Math.cos(ang * 5 + 1.2 + seedOff))
              : 0);
          // Stepped vertical karst flutes & strata ledges
          const flute = 1.0 - 0.12 * Math.abs(Math.sin(ang * 7 + v * 4 + seedOff)) * (1 - v * 0.4);
          const rx = (w * 0.5) * crownEnv * flute * (1 - v * 0.18);
          const rz = (d * 0.5) * crownEnv * flute * (1 - v * 0.22);

          const x = Math.cos(ang) * rx;
          const z = Math.sin(ang) * rz + (isFront ? overhangZ : 0);
          const y = v * h * spire;
          pos.push(x, y, z);
          uvs.push(u * 2.5, v * 2.0);

          if (iv > 1 && iv < segV - 1 && iu % 4 === 0 && v < 0.85) {
            crease.push([[x * 1.008, y, z * 1.008], [x * 0.98, y + h * 0.06, z * 0.98]]);
          }
        }
      }
      for (let iv = 0; iv < segV; iv++) {
        for (let iu = 0; iu < segU; iu++) {
          const a = iv * (segU + 1) + iu;
          const b = a + 1;
          const c = a + (segU + 1);
          const d0 = c + 1;
          idx.push(a, c, b, b, c, d0);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const grp = new THREE.Group();
      grp.add(new THREE.Mesh(geo, mat));
      grp.add(fineLines(crease, INK, 0.48));
      grp.userData.grid = { pos, segU, segV }; // for what is painted on the rock, below
      return grp;
    }

    const mainCliff = makeKarstMassif(0.22, 0.25, 0.13, 0.4);
    const leftPinnacle = makeKarstMassif(0.11, 0.18, 0.09, 2.1, matKarstCrag);
    leftPinnacle.position.set(-0.105, 0, -0.012);
    const rightCrag = makeKarstMassif(0.095, 0.14, 0.08, 4.3, matKarstCrag);
    rightCrag.position.set(0.102, 0, 0.008);
    g.add(mainCliff, leftPinnacle, rightCrag);

    // 岩畫：painted straight on the rock. The paintings of 花山 are on the bare face of the cliff, so the
    // picture (TEX.faasaanMuralTex, which has no ground of its own and fades out at its edges) is laid on
    // the cliff's own surface: the very vertices and triangles of the front of the massif, from near the
    // foot to under the spires, a hair proud of the rock. It was a curved panel of another colour standing
    // in front of the cliff, and read as a canvas hung on it.
    {
      const { pos, segU, segV } = mainCliff.userData.grid;
      const U0 = 1; // round the cliff: the front face is u from 0 to a half, sunwise from the east side
      const U1 = segU / 2 - 1;
      const V0 = 1; // up the cliff
      const V1 = segV - 3;
      const at = [];
      const uv = [];
      const tri = [];
      // Across, the picture is laid out by length along the rock (measured half way up), not by the angle
      // round the cliff: by the angle the middle of the face took half as much picture again as the sides,
      // and the figures there came out wide.
      const along = [0];
      const mid = Math.round((V0 + V1) / 2) * (segU + 1);
      for (let iu = U0 + 1; iu <= U1; iu++) {
        const k = (mid + iu) * 3;
        along.push(along[along.length - 1] + Math.hypot(pos[k] - pos[k - 3], pos[k + 2] - pos[k - 1]));
      }
      const span = along[along.length - 1];
      for (let iv = V0; iv <= V1; iv++) {
        for (let iu = U0; iu <= U1; iu++) {
          const k = (iv * (segU + 1) + iu) * 3;
          at.push(pos[k] * 1.004, pos[k + 1], pos[k + 2] * 1.004);
          uv.push(1 - along[iu - U0] / span, (iv - V0) / (V1 - V0)); // u runs from east to west, the picture from west to east
        }
      }
      const wide = U1 - U0 + 1;
      for (let iv = 0; iv < V1 - V0; iv++) {
        for (let iu = 0; iu < U1 - U0; iu++) {
          const a0 = iv * wide + iu;
          tri.push(a0, a0 + wide, a0 + 1, a0 + 1, a0 + wide, a0 + wide + 1); // as the massif's own triangles run
        }
      }
      const paintGeo = new THREE.BufferGeometry();
      paintGeo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
      paintGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      paintGeo.setIndex(tri);
      g.add(
        new THREE.Mesh(
          paintGeo,
          new THREE.MeshBasicMaterial({
            map: TEX.faasaanMuralTex,
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
          }),
        ),
      );
    }

    // Riverside karst boulders, wooden cliffside viewing walkway & bamboo raft at the foot of Huashan
    for (const [bx, bz, br] of [[-0.075, 0.072, 0.018], [0.068, 0.075, 0.015], [-0.025, 0.082, 0.012]]) {
      const rock = gungbatPart(new THREE.DodecahedronGeometry(br, 0), matPlinth, 20);
      rock.scale.set(1.3, 0.65, 1.0);
      rock.position.set(bx, br * 0.32, bz);
      g.add(rock);
    }
    const walkway = gungbatPart(new THREE.BoxGeometry(0.13, 0.004, 0.012), matTimber);
    walkway.position.set(0, 0.014, 0.076);
    g.add(walkway);

    // Cliff-top ancient Song pines & riverside banyan framing the karst precipice
    const topPine = makeGungbatTree(0.88, 'pine');
    topPine.position.set(0.022, 0.228, -0.005);
    const sidePine = makeGungbatTree(0.72, 'pine');
    sidePine.position.set(-0.102, 0.165, -0.010);
    const footBanyan = makeGungbatTree(0.88, 'banyan');
    footBanyan.position.set(0.125, 0, 0.038);
    g.add(topPine, sidePine, footBanyan);

    // 植被：the cliff rises out of woods by the river. Trees at its two ends, 木棉 in flower by the water as
    // in the user's photograph, scrub along its foot and on its ledges. Everything stands to the sides of
    // the painted face or lower than its lowest row: nothing may come between the painting and the reader.
    for (const [mode, sc, x, y, z, rotY] of [
      ['kapok', 0.8, -0.178, 0, 0.052, 0.4], // 江邊木棉
      ['kapok', 0.62, 0.176, 0, 0.074, 2.1],
      ['banyan', 0.7, -0.19, 0, -0.012, 1.2], // woods at the two ends
      ['banyan', 0.62, 0.184, 0, 0.012, -0.6],
      ['banyan', 0.4, -0.112, 0, 0.088, 0.3], // scrub at the foot
      ['banyan', 0.36, 0.106, 0, 0.092, -1.1],
      ['banyan', 0.34, 0.036, 0, 0.098, 2.4],
      ['banyan', 0.4, 0.104, 0.128, 0.006, 0.8], // and clinging to the ledges
      ['banyan', 0.36, -0.072, 0.2, 0.0, -0.4],
      ['banyan', 0.38, 0.078, 0.196, -0.012, 1.7],
    ]) {
      const t = makeGungbatTree(sc, mode);
      t.position.set(x, y, z);
      t.rotation.y = rotY;
      g.add(t);
    }

    standTown(g, S.faasaan, -0.14);
  }

  // ---- VIGNETTE 5: 北海近代外國領事機構「英國駐北海領事館舊址」（1885 年殖民地券廊式建築：深灰麻石勒腳高台與六級麻石台階 ＋ 左側六開間雙層真三維穿孔半圓券廊、正門雙聯中縫寬柱、弧形券線拱心石與孔雀綠琉璃寶瓶欄杆 ＋ 右側白色批盪實牆配上下四扇紅褐百葉木窗 ＋ 前庭黑石金字陳列館碑與修剪綠籬 ＋ 齒飾挑簷線腳與凹凸垛口女兒牆）
  if (S.bakhoiConsulate) {
    const g = new THREE.Group();
    const matStuccoWhite = new THREE.MeshToonMaterial({ map: TEX.plasterTex, color: 0xf4f3ee, ...toonOpts });
    const matTrimWhite = new THREE.MeshToonMaterial({ color: 0xfbfaf6, ...toonOpts });
    const matInnerShade = new THREE.MeshToonMaterial({ color: 0xd8d3c8, ...toonOpts });
    const matGraniteBase = new THREE.MeshToonMaterial({ color: 0x626870, ...toonOpts });
    const matStepStone = new THREE.MeshToonMaterial({ color: 0x8d939a, ...toonOpts });
    const matGreenBaluster = new THREE.MeshToonMaterial({ color: 0x246b56, ...toonOpts });
    const matMahoganyShutter = new THREE.MeshToonMaterial({ color: 0x5d2c1e, ...toonOpts });
    const matDarkDoor = new THREE.MeshToonMaterial({ color: 0x261812, ...toonOpts });
    const matBlackPlaque = new THREE.MeshToonMaterial({ color: 0x1c2128, ...toonOpts });
    const matHedgeGreen = new THREE.MeshToonMaterial({ color: 0x3f7042, ...toonOpts });
    const matRoofDeck = new THREE.MeshToonMaterial({ color: 0x7c8288, ...toonOpts });

    // Forecourt grey granite paving pad + full-width dark ash-grey granite basement plinth (y = 0..0.015)
    const forecourt = gungbatPart(new THREE.BoxGeometry(0.244, 0.0036, 0.128), matPlinth, 26);
    forecourt.position.set(0, 0.0018, 0.014);
    const plinth = gungbatPart(new THREE.BoxGeometry(0.218, 0.0114, 0.088), matGraniteBase, 24);
    plinth.position.set(0, 0.0036 + 0.0057, 0);
    g.add(forecourt, plinth);

    // Asymmetric facade geometry constants (Photos 1–4: Left 6-bay 2-story arched veranda + Right 2-window solid white wing!)
    const xLeft = -0.108;
    const xSplit = 0.0365;
    const xRight = 0.108;
    const zFront = 0.043;
    const zBack = -0.043;
    const yGnd = 0.015;
    const yMid = 0.0565;
    const yTop = 0.098;

    // 7 veranda pier centers bounding the 6 semicircular arched bays (Bay 3 between P3 & P4 = main entrance with coupled slotted piers!)
    const pierSpecs = [
      { x: -0.1035, w: 0.0064, coupled: false },
      { x: -0.0812, w: 0.0054, coupled: false },
      { x: -0.0592, w: 0.0054, coupled: false },
      { x: -0.0352, w: 0.0094, coupled: true }, // Left coupled slotted pier of main entrance
      { x: -0.0082, w: 0.0094, coupled: true }, // Right coupled slotted pier of main entrance
      { x: 0.0148, w: 0.0054, coupled: false },
      { x: 0.0352, w: 0.0058, coupled: false },
    ];
    const bays = [];
    for (let b = 0; b < 6; b++) {
      const x0 = pierSpecs[b].x + pierSpecs[b].w * 0.5;
      const x1 = pierSpecs[b + 1].x - pierSpecs[b + 1].w * 0.5;
      bays.push({ cx: (x0 + x1) * 0.5, r: (x1 - x0) * 0.5, isEntrance: b === 3 });
    }

    // 1. Perforated Front 2-Story 6-Arch Veranda Wall (true 3D ExtrudeGeometry with 12 semicircular arch cutouts!)
    const wallThick = 0.0058;
    const yImp1 = 0.0405;
    const yImp2 = 0.0815;
    const verandaSh = new THREE.Shape();
    verandaSh.moveTo(xLeft, yGnd);
    verandaSh.lineTo(xSplit, yGnd);
    verandaSh.lineTo(xSplit, yTop);
    verandaSh.lineTo(xLeft, yTop);
    verandaSh.closePath();

    for (const [yBase, yImp] of [[yGnd, yImp1], [yMid + 0.0018, yImp2]]) {
      for (const bay of bays) {
        const hole = new THREE.Path();
        hole.moveTo(bay.cx - bay.r, yBase + 0.0004);
        hole.lineTo(bay.cx + bay.r, yBase + 0.0004);
        hole.lineTo(bay.cx + bay.r, yImp);
        hole.absarc(bay.cx, yImp, bay.r, 0, Math.PI, false);
        hole.lineTo(bay.cx - bay.r, yBase + 0.0004);
        verandaSh.holes.push(hole);
      }
    }
    const verandaGeo = new THREE.ExtrudeGeometry(verandaSh, { depth: wallThick, bevelEnabled: false, curveSegments: 14 });
    verandaGeo.translate(0, 0, zFront - wallThick);
    g.add(gungbatPart(verandaGeo, matStuccoWhite, 24));

    // Left-end return wall with open side veranda arches (visible at far left of Photo 1!)
    const sideSh = new THREE.Shape();
    const zVerandaIn = 0.025;
    sideSh.moveTo(zVerandaIn + 0.0004, yGnd);
    sideSh.lineTo(zFront - wallThick - 0.0003, yGnd);
    sideSh.lineTo(zFront - wallThick - 0.0003, yTop);
    sideSh.lineTo(zVerandaIn + 0.0004, yTop);
    sideSh.closePath();
    for (const [yBase, yImp] of [[yGnd, yImp1], [yMid + 0.0018, yImp2]]) {
      const shole = new THREE.Path();
      const scz = (zVerandaIn + 0.0004 + zFront - wallThick) * 0.5;
      const sr = 0.0050;
      shole.moveTo(scz - sr, yBase + 0.0004);
      shole.lineTo(scz + sr, yBase + 0.0004);
      shole.lineTo(scz + sr, yImp);
      shole.absarc(scz, yImp, sr, 0, Math.PI, false);
      shole.closePath();
      sideSh.holes.push(shole);
    }
    const sideGeo = new THREE.ExtrudeGeometry(sideSh, { depth: 0.0052, bevelEnabled: false, curveSegments: 10 });
    sideGeo.rotateY(Math.PI / 2);
    sideGeo.translate(xLeft, 0, 0);
    g.add(gungbatPart(sideGeo, matStuccoWhite, 24));

    // Recessed shaded inner veranda core body (z = zBack .. zVerandaIn, leaving deep colonial corridor!) + floor slab
    const innerCoreH = yTop - yGnd - 0.0008;
    const innerCore = gungbatPart(
      new THREE.BoxGeometry(xSplit - xLeft - 0.0008, innerCoreH, zVerandaIn - zBack),
      matInnerShade,
      24,
    );
    innerCore.position.set((xLeft + xSplit) * 0.5, yGnd + innerCoreH * 0.5 + 0.0004, (zBack + zVerandaIn) * 0.5);
    const verandaFloor2 = gungbatPart(
      new THREE.BoxGeometry(xSplit - xLeft - 0.006, 0.0022, zFront - zVerandaIn - wallThick - 0.0006),
      matStuccoWhite,
      24,
    );
    verandaFloor2.position.set((xLeft + xSplit) * 0.5 + 0.002, yMid + 0.0008, (zVerandaIn + zFront - wallThick) * 0.5);
    g.add(innerCore, verandaFloor2);

    // Recessed mahogany French doors & main entrance portal inside the veranda shadow
    for (const [yDoor, hDoor] of [[yGnd + 0.015, 0.027], [yMid + 0.016, 0.026]]) {
      for (const bay of bays) {
        const isMainDoor = bay.isEntrance && yDoor < yMid;
        const doorMesh = gungbatPart(
          new THREE.BoxGeometry(isMainDoor ? 0.0135 : 0.0108, hDoor, 0.0020),
          isMainDoor ? matDarkDoor : matMahoganyShutter,
          24,
        );
        doorMesh.position.set(bay.cx, yDoor, zVerandaIn + 0.0012);
        g.add(doorMesh);
      }
    }

    // 2. Right 1/3 Flush Whitewashed Solid Wing + 4 Tall Reddish-Mahogany Louvered Windows (Photos 3 & 4!!)
    const rightWingW = xRight - xSplit - 0.0004;
    const rightWing = gungbatPart(
      new THREE.BoxGeometry(rightWingW, yTop - yGnd, zFront - zBack),
      matStuccoWhite,
      24,
    );
    rightWing.position.set(xSplit + 0.0004 + rightWingW * 0.5, (yGnd + yTop) * 0.5, 0);
    const roofSlab = gungbatPart(new THREE.BoxGeometry(0.214, 0.0024, 0.084), matRoofDeck, 24);
    roofSlab.position.set(0, yTop + 0.0013, 0);
    g.add(rightWing, roofSlab);

    const louverLines = [];
    for (const wx of [0.0585, 0.0865]) {
      for (const wy of [0.0345, 0.0770]) {
        const shutter = gungbatPart(new THREE.BoxGeometry(0.0148, 0.0235, 0.0022), matMahoganyShutter, 24);
        shutter.position.set(wx, wy, zFront + 0.0012);
        const sill = gungbatPart(new THREE.BoxGeometry(0.0168, 0.0020, 0.0030), matTrimWhite, 24);
        sill.position.set(wx, wy - 0.0128, zFront + 0.0016);
        g.add(shutter, sill);
        // Center vertical mullion & horizontal louver slats
        louverLines.push([[wx, wy - 0.011, zFront + 0.0025], [wx, wy + 0.011, zFront + 0.0025]]);
        for (let s = -3; s <= 3; s++) {
          louverLines.push([
            [wx - 0.0066, wy + s * 0.0028, zFront + 0.0025],
            [wx + 0.0066, wy + s * 0.0028, zFront + 0.0025],
          ]);
        }
      }
    }
    g.add(fineLines(louverLines, INK, 0.48));

    // 3. Raised Archivolts, Crown Keystones, Pier Capitals, Coupled Pier Vertical Slots & Bottle-Green Ceramic Balustrades!
    const slotLines = [];
    for (const [yFloor, yImp] of [[yGnd, yImp1], [yMid + 0.0018, yImp2]]) {
      // Pier impost capitals + coupled pier center vertical recess line (Photos 1 & 2!)
      for (const p of pierSpecs) {
        const cap = gungbatPart(new THREE.BoxGeometry(p.w + 0.0018, 0.0022, 0.0022), matTrimWhite, 24);
        cap.position.set(p.x, yImp - 0.0005, zFront + 0.0012);
        g.add(cap);
        if (p.coupled) {
          slotLines.push([[p.x, yFloor + 0.004, zFront + 0.0005], [p.x, yImp - 0.002, zFront + 0.0005]]);
        }
      }
      // Raised semicircular archivolt mouldings + projecting crown keystone on every arch!
      const archArcLines = [];
      for (const bay of bays) {
        const rTrim = bay.r + 0.0014;
        const arcPts = [];
        for (let k = 0; k <= 12; k++) {
          const a = (k / 12) * Math.PI;
          arcPts.push([bay.cx + Math.cos(a) * rTrim, yImp + Math.sin(a) * rTrim, zFront + 0.0008]);
        }
        archArcLines.push(arcPts);
        const keystone = gungbatPart(new THREE.BoxGeometry(0.0028, 0.0040, 0.0022), matTrimWhite, 24);
        keystone.position.set(bay.cx, yImp + bay.r + 0.0012, zFront + 0.0012);
        g.add(keystone);

        // Bottle-green glazed ceramic balusters (skip ground-floor Bay 3 entrance!)
        if (!(yFloor === yGnd && bay.isEntrance)) {
          const railW = bay.r * 1.96;
          const sillBar = gungbatPart(new THREE.BoxGeometry(railW, 0.0018, 0.0036), matTrimWhite, 24);
          sillBar.position.set(bay.cx, yFloor + 0.0012, zFront - wallThick * 0.5);
          const topBar = gungbatPart(new THREE.BoxGeometry(railW, 0.0020, 0.0040), matTrimWhite, 24);
          topBar.position.set(bay.cx, yFloor + 0.0094, zFront - wallThick * 0.5);
          g.add(sillBar, topBar);
          for (let nb = 0; nb < 4; nb++) {
            const bx = lerp(bay.cx - bay.r * 0.70, bay.cx + bay.r * 0.70, nb / 3);
            const bal = gungbatPart(new THREE.CylinderGeometry(0.0009, 0.0012, 0.0060, 6), matGreenBaluster, 26);
            bal.position.set(bx, yFloor + 0.0053, zFront - wallThick * 0.5);
            g.add(bal);
          }
        }
      }
      g.add(fineLines(archArcLines, INK, 0.45));
    }
    g.add(fineLines(slotLines, INK, 0.65));

    // 4. Full-Width Mid-Floor Cornice, Projecting Dentil Eaves Cornice & Stepped Slotted Parapet Merlons (Photos 1–4!!)
    const midBand = gungbatPart(new THREE.BoxGeometry(0.221, 0.0030, 0.091), matTrimWhite, 24);
    midBand.position.set(0, yMid, 0);
    const eaveCornice = gungbatPart(new THREE.BoxGeometry(0.224, 0.0036, 0.094), matTrimWhite, 24);
    eaveCornice.position.set(0, yTop + 0.0018, 0);
    const parapetBase = gungbatPart(new THREE.BoxGeometry(0.218, 0.0042, 0.088), matStuccoWhite, 24);
    parapetBase.position.set(0, yTop + 0.0058, 0);
    g.add(midBand, eaveCornice, parapetBase);

    // Stepped T-shaped roof parapet merlons ("凹凸字形女兒牆垛口") & connecting horizontal iron/stone tie bars
    const merlonXs = [-0.1035, -0.070, -0.0352, -0.0082, 0.025, 0.060, 0.098];
    const parapetBars = [];
    const merlonSlits = [];
    for (let m = 0; m < merlonXs.length; m++) {
      const mx = merlonXs[m];
      const merlonLow = gungbatPart(new THREE.BoxGeometry(0.0138, 0.0038, 0.0042), matStuccoWhite, 24);
      merlonLow.position.set(mx, yTop + 0.0099, zFront - 0.002);
      const merlonHigh = gungbatPart(new THREE.BoxGeometry(0.0082, 0.0032, 0.0040), matTrimWhite, 24);
      merlonHigh.position.set(mx, yTop + 0.0135, zFront - 0.002);
      g.add(merlonLow, merlonHigh);
      merlonSlits.push([[mx, yTop + 0.0088, zFront + 0.0005], [mx, yTop + 0.0138, zFront + 0.0005]]);
      if (m < merlonXs.length - 1) {
        parapetBars.push([
          [mx + 0.0072, yTop + 0.0108, zFront - 0.002],
          [merlonXs[m + 1] - 0.0072, yTop + 0.0108, zFront - 0.002],
        ]);
      }
    }
    g.add(fineLines(parapetBars, INK, 0.72), fineLines(merlonSlits, INK, 0.75));

    // 5. Forecourt 6-Step Granite Entrance Staircase, Black-and-Gold Monument Plaque, Clipped Hedges & Tropical Palm/Banyan!
    const stairCenterX = bays[3].cx; // -0.0217
    for (let st = 0; st < 5; st++) {
      const frac = st / 4;
      const stepW = lerp(0.032, 0.044, frac);
      const stepD = lerp(0.006, 0.022, frac);
      const stepMesh = gungbatPart(new THREE.BoxGeometry(stepW, 0.0022, stepD), matStepStone, 24);
      stepMesh.position.set(stairCenterX, 0.0138 - st * 0.0025, zFront + stepD * 0.5 + 0.0003);
      g.add(stepMesh);
    }

    // Slanted black-marble heritage monument plaque with two gold inscription lines right of the stairs (Photos 1–4!)
    const plaqueX = 0.014;
    const plaqueZ = zFront + 0.011;
    const blkSign = gungbatPart(new THREE.BoxGeometry(0.026, 0.0105, 0.0038), matBlackPlaque, 24);
    blkSign.position.set(plaqueX, 0.0088, plaqueZ);
    blkSign.rotation.x = -0.14;
    g.add(blkSign);
    g.add(
      fineLines(
        [
          [[plaqueX - 0.0095, 0.0108, plaqueZ + 0.0022], [plaqueX + 0.0095, 0.0108, plaqueZ + 0.0022]],
          [[plaqueX - 0.0065, 0.0076, plaqueZ + 0.0026], [plaqueX + 0.0065, 0.0076, plaqueZ + 0.0026]],
        ],
        0xebb944,
        0.92,
      ),
    );

    // Low grey-granite planter curbs + clipped boxwood hedges on far left & far right (Photos 1, 3, 4!)
    for (const [hx, hw] of [[-0.076, 0.056], [0.072, 0.062]]) {
      const curb = gungbatPart(new THREE.BoxGeometry(hw, 0.0032, 0.009), matStepStone, 24);
      curb.position.set(hx, 0.0052, zFront + 0.0055);
      const hedge = gungbatPart(new THREE.BoxGeometry(hw - 0.003, 0.0054, 0.007), matHedgeGreen, 24);
      hedge.position.set(hx, 0.0096, zFront + 0.0055);
      g.add(curb, hedge);
    }

    // Tall coastal palm & lush Lingnan banyan framing the left veranda corner (Photos 1, 3, 4!)
    const leftPalm = makeGungbatTree(0.95, 'palm');
    leftPalm.position.set(-0.126, 0, 0.022);
    const leftBanyan = makeGungbatTree(0.86, 'banyan');
    leftBanyan.position.set(-0.118, 0, -0.026);
    g.add(leftPalm, leftBanyan);

    // Orient south-southeast (+0.26 rad) so the asymmetric 6-arch veranda + 4-shutter white wing faces the rotated Beibu Gulf Shot 2 & Overview!
    standTown(g, S.bakhoiConsulate, 0.26);
  }

  // ---- VIGNETTE 6: 賀州昭平「黃姚古戲台」（明嘉靖始建・清乾隆重修凸字形古戲台：青白砂岩五格須彌座高台基 ＋ 前台四根朱紅圓木金柱配白底墨字長聯、紅蓮藻井天花、兩盞金穗大紅宮燈與兩側直櫺木欄杆 ＋ 中央『可以興』木屏風及左右『出將』『入相』青磚拱門 ＋ 歇山青灰筒瓦配翠綠琉璃滴水瓦當、四隻高翹白灰塑鰲魚飛角與雙紅獅戲綠珠鏤空博古花脊 ＋ 後台硬山青磚封火牆妝樓 ＋ 右側翠竹叢與青磚綠琉璃瓦『黃姚』古門樓）
  if (S.wongjiuStage) {
    const g = new THREE.Group();
    const matSquareStone = new THREE.MeshToonMaterial({ color: 0xd8d3c6, ...toonOpts });
    const matSeoineiBody = new THREE.MeshToonMaterial({ color: 0xbdb39b, ...toonOpts });
    const matSeoineiTrim = new THREE.MeshToonMaterial({ color: 0xcfc7b4, ...toonOpts });
    const matStageFloor = new THREE.MeshToonMaterial({ color: 0x5c4a3e, ...toonOpts });
    const matStageRedWood = new THREE.MeshToonMaterial({ color: 0x8d271e, ...toonOpts });
    const matScreenMahogany = new THREE.MeshToonMaterial({ color: 0x56231c, ...toonOpts });
    const matCoupletWhite = new THREE.MeshToonMaterial({ color: 0xf6f3ea, ...toonOpts });
    const matLimeSculpt = new THREE.MeshToonMaterial({ color: 0xf2eee3, ...toonOpts });
    const matEmeraldTrim = new THREE.MeshToonMaterial({ color: 0x1f7850, ...toonOpts });
    const matDarkFascia = new THREE.MeshToonMaterial({ color: 0x2c2623, ...toonOpts });
    const matLanternRed = new THREE.MeshToonMaterial({ color: 0xd6241b, ...toonOpts });
    const matTasselGold = new THREE.MeshToonMaterial({ color: 0xe6ba3c, ...toonOpts });
    const matBokguCoral = new THREE.MeshToonMaterial({ color: 0xcf6a4b, ...toonOpts });
    const matBambooCulm = new THREE.MeshToonMaterial({ color: 0x4b7d44, ...toonOpts });
    const matBambooLeaf = new THREE.MeshToonMaterial({ color: 0x3b6e38, ...toonOpts });

    const sx = -0.024; // Opera stage X center (leaving room on +X for bamboo grove & 「黃姚」 gatehouse!)

    // 1. Flagstone Opera Square ("青石板戲台廣場", y = 0..0.0036)
    const squarePad = gungbatPart(new THREE.BoxGeometry(0.268, 0.0036, 0.148), matSquareStone, 26);
    squarePad.position.set(0.010, 0.0018, 0.012);
    g.add(squarePad);

    const paveSegs = [];
    for (let px = -0.10; px <= 0.12; px += 0.036) {
      paveSegs.push([[px, 0.0040, -0.054], [px, 0.0040, 0.078]]);
    }
    for (let pz = 0.058; pz <= 0.078; pz += 0.010) {
      paveSegs.push([[-0.112, 0.0040, pz], [0.132, 0.0040, pz]]);
    }
    g.add(fineLines(paveSegs, INK, 0.22));

    // 2. High Ashlar Stone Seoinei Platform ("凸字形青白砂岩五格須彌座高台基", Photos 1, 2, 5, 6!)
    const yPadTop = 0.0036;
    const zStageFront = 0.055;
    const zStageSplit = 0.000;
    const zBackstageRear = -0.048;

    // Front Stage Seoinei base moulding (y = 0.0036..0.0080), recessed 5-bay dado (y = 0.0080..0.0262), upper cornice (y = 0.0262..0.0314)
    const seoineiFoot = gungbatPart(new THREE.BoxGeometry(0.142, 0.0044, 0.059), matSeoineiTrim, 24);
    seoineiFoot.position.set(sx, yPadTop + 0.0022, 0.0275);
    const seoineiDado = gungbatPart(new THREE.BoxGeometry(0.134, 0.0182, 0.053), matSeoineiBody, 24);
    seoineiDado.position.set(sx, 0.0080 + 0.0091, 0.0275);
    const seoineiCap = gungbatPart(new THREE.BoxGeometry(0.144, 0.0052, 0.060), matSeoineiTrim, 24);
    seoineiCap.position.set(sx, 0.0262 + 0.0026, 0.0275);
    const stageDeck = gungbatPart(new THREE.BoxGeometry(0.132, 0.0010, 0.052), matStageFloor, 26);
    stageDeck.position.set(sx, 0.0314 + 0.0006, 0.0275);
    g.add(seoineiFoot, seoineiDado, seoineiCap, stageDeck);

    // 5-panel vertical ashlar stone joints across the front Seoinei dado (Photo 1!)
    const dadoJoints = [];
    const zDadoLine = 0.0275 + 0.0265 + 0.0005;
    for (const jx of [-0.040, -0.013, 0.013, 0.040]) {
      dadoJoints.push([[sx + jx, 0.0086, zDadoLine], [sx + jx, 0.0258, zDadoLine]]);
    }
    g.add(fineLines(dadoJoints, INK, 0.46));

    // Rear Backstage Wider Plinth (offset 0.0020 behind front plinth so zero shared Z-plane!) + Left Stone Steps
    const rearPlinth = gungbatPart(new THREE.BoxGeometry(0.172, 0.0278, 0.045), matSeoineiBody, 24);
    rearPlinth.position.set(sx, yPadTop + 0.0139, -0.0255);
    g.add(rearPlinth);
    for (let st = 0; st < 4; st++) {
      const step = gungbatPart(new THREE.BoxGeometry(0.014, 0.0052, 0.016), matSquareStone, 24);
      step.position.set(sx - 0.079 - st * 0.0032, yPadTop + 0.0026 + (3 - st) * 0.0056, 0.012 + st * 0.005);
      g.add(step);
    }

    const yStage = 0.0326;
    const yEave = 0.0890;

    // 3. Backstage Hall ("後台青磚硬山妝樓、兩側封火翹角山牆、梢間紅褐木板窗與白底彩繪壁畫眉框", Photos 1, 2, 4, 5, 6, 7!)
    const backWallH = 0.0564;
    const backstageCore = gungbatPart(new THREE.BoxGeometry(0.168, backWallH, 0.043), matBrick, 24);
    backstageCore.position.set(sx, yStage + backWallH * 0.5, -0.0255);
    g.add(backstageCore);

    // Left & Right Stepped/Swept Ying-shan Blue-Brick Fire Gables ("硬山封火山牆與白灰翹角", Photos 2, 5, 6, 7!)
    const gableSh = new THREE.Shape();
    gableSh.moveTo(-0.048, yStage);
    gableSh.lineTo(-0.003, yStage);
    gableSh.lineTo(-0.003, yEave + 0.005);
    gableSh.quadraticCurveTo(-0.014, yEave + 0.013, -0.0255, yEave + 0.021);
    gableSh.quadraticCurveTo(-0.037, yEave + 0.013, -0.048, yEave + 0.005);
    gableSh.closePath();
    for (const side of [-1, 1]) {
      const gGeo = new THREE.ExtrudeGeometry(gableSh, { depth: 0.0046, bevelEnabled: false, curveSegments: 8 });
      gGeo.rotateY(Math.PI / 2);
      gGeo.translate(sx + side * 0.0846 - (side > 0 ? 0 : 0.0046), 0, 0);
      g.add(gungbatPart(gGeo, matBrick, 24));

      // White lime gable coping & twin upturned gable eaves horns ("封火山牆白灰脊與雙小翹角")
      for (const zTip of [-0.003, -0.048]) {
        const horn = gungbatPart(new THREE.ConeGeometry(0.0022, 0.0085, 4), matLimeSculpt, 24);
        horn.position.set(sx + side * 0.0868, yEave + 0.0095, zTip);
        horn.rotation.x = zTip > -0.025 ? 0.36 : -0.36;
        g.add(horn);
      }
    }

    // Backstage Transverse Ying-shan Grey-Tile Roof + Emerald Glazed Drip Trim (inset cleanly between the two brick fire gables!)
    const backRoof = makeGungbatRoof(0.155, 0.048, 0.019, matSlateRoof);
    backRoof.position.set(sx, yEave, -0.0255);
    const backGreenEave = gungbatPart(new THREE.BoxGeometry(0.165, 0.0018, 0.052), matEmeraldTrim, 24);
    backGreenEave.position.set(sx, yEave - 0.0014, -0.0255);
    g.add(backRoof, backGreenEave);

    // Partition Wall between Front Stage & Backstage:
    // - Center 6-panel mahogany screen ("中央紅褐六扇木屏風") + lattice transom + 「可以興」 dark-wood gold plaque (Photos 1, 4, 7!)
    // - Left 「出將」 & Right 「入相」 arched doorways in blue brick + outer mahogany shutter windows & painted mural friezes!
    const zPart = -0.0032; // cleanly proud of backstageCore (-0.0040)
    const screenW = 0.046;
    const screenH = 0.038;
    const centerScreen = gungbatPart(new THREE.BoxGeometry(screenW, screenH, 0.0022), matScreenMahogany, 24);
    centerScreen.position.set(sx, yStage + screenH * 0.5 + 0.0004, zPart);
    // 「可以興」 horizontal wooden plaque above the screen (Photo 1 & 7!)
    const hojihingPlaque = gungbatPart(new THREE.BoxGeometry(0.022, 0.0072, 0.0026), matDarkFascia, 24);
    hojihingPlaque.position.set(sx, yStage + 0.0445, zPart + 0.0006);
    g.add(centerScreen, hojihingPlaque);

    const screenLines = [];
    for (let p = -2; p <= 2; p++) {
      const px = sx + p * (screenW / 6);
      screenLines.push([[px, yStage + 0.001, zPart + 0.0014], [px, yStage + screenH, zPart + 0.0014]]);
    }
    screenLines.push([[sx - screenW * 0.48, yStage + 0.014, zPart + 0.0014], [sx + screenW * 0.48, yStage + 0.014, zPart + 0.0014]]);
    // Lattice transom grid flanking 「可以興」
    for (let lx = -0.021; lx <= 0.021; lx += 0.006) {
      if (Math.abs(lx) > 0.011) {
        screenLines.push([[sx + lx, yStage + 0.040, zPart + 0.0014], [sx + lx, yStage + 0.049, zPart + 0.0014]]);
      }
    }
    g.add(fineLines(screenLines, INK, 0.55));
    // Gold calligraphy strokes on 「可以興」 plaque
    g.add(
      fineLines(
        [
          [[sx - 0.0065, yStage + 0.0445, zPart + 0.0021], [sx - 0.0035, yStage + 0.0445, zPart + 0.0021]],
          [[sx - 0.0012, yStage + 0.0445, zPart + 0.0021], [sx + 0.0012, yStage + 0.0445, zPart + 0.0021]],
          [[sx + 0.0035, yStage + 0.0445, zPart + 0.0021], [sx + 0.0065, yStage + 0.0445, zPart + 0.0021]],
        ],
        0xe5b842,
        0.90,
      ),
    );

    // Left 「出將」 & Right 「入相」 arched doorways + outer shuttered wing windows & white mural friezes (Photos 1 & 4!)
    const archOutlineSegs = [];
    for (const side of [-1, 1]) {
      const doorX = sx + side * 0.0335;
      const doorPortal = gungbatPart(new THREE.BoxGeometry(0.012, 0.026, 0.0020), matDarkFascia, 24);
      doorPortal.position.set(doorX, yStage + 0.0135, zPart);
      const fanPlaque = gungbatPart(new THREE.BoxGeometry(0.011, 0.0046, 0.0022), matCoupletWhite, 24);
      fanPlaque.position.set(doorX, yStage + 0.0315, zPart + 0.0004);
      g.add(doorPortal, fanPlaque);

      const arcPts = [];
      for (let k = 0; k <= 10; k++) {
        const a = (k / 10) * Math.PI;
        arcPts.push([doorX + Math.cos(a) * 0.0068, yStage + 0.022 + Math.sin(a) * 0.0068, zPart + 0.0014]);
      }
      archOutlineSegs.push(arcPts);

      // Outer wing mahogany wooden window + whitewashed mural frieze above it (Photos 1, 2, 4, 6!)
      const winX = sx + side * 0.0565;
      const wingWin = gungbatPart(new THREE.BoxGeometry(0.019, 0.024, 0.0020), matScreenMahogany, 24);
      wingWin.position.set(winX, yStage + 0.0185, zPart);
      const muralFrieze = gungbatPart(new THREE.BoxGeometry(0.020, 0.011, 0.0020), matCoupletWhite, 24);
      muralFrieze.position.set(winX, yStage + 0.0395, zPart);
      g.add(wingWin, muralFrieze);
    }
    g.add(fineLines(archOutlineSegs, INK, 0.62));

    // 4. Front Stage 4 Crimson Round Timber Columns, Stone Drum Bases, White Couplets, Red Lanterns & Lotus Ceiling!
    const zColFront = 0.0475;
    const colXs = [sx - 0.058, sx - 0.024, sx + 0.024, sx + 0.058];
    const coupletInkSegs = [];

    for (let ci = 0; ci < colXs.length; ci++) {
      const cx = colXs[ci];
      const isInner = ci === 1 || ci === 2;
      // Pale octagonal stone column base ("白麻石八角柱礎")
      const drum = gungbatPart(new THREE.CylinderGeometry(0.0040, 0.0048, 0.0042, 8), matSeoineiTrim, 22);
      drum.position.set(cx, yStage + 0.0022, zColFront);
      // Crimson-red round timber column ("朱紅圓木金柱")
      const colH = yEave - (yStage + 0.0046);
      const col = gungbatPart(new THREE.CylinderGeometry(0.0028, 0.0031, colH, 10), matStageRedWood, 26);
      col.position.set(cx, yStage + 0.0046 + colH * 0.5, zColFront);
      g.add(drum, col);

      if (isInner) {
        // Signature crisp white vertical wooden couplet plaque ("白底墨字長聯木牌", Photos 1–7!!)
        const cBoard = gungbatPart(new THREE.BoxGeometry(0.0044, 0.035, 0.0014), matCoupletWhite, 24);
        const zBoard = zColFront + 0.0040;
        cBoard.position.set(cx, yStage + 0.0255, zBoard);
        g.add(cBoard);
        // Dashed vertical ink calligraphy characters down each white couplet board
        for (let ch = 0; ch < 7; ch++) {
          const cy = yStage + 0.040 - ch * 0.0046;
          coupletInkSegs.push([[cx - 0.0010, cy, zBoard + 0.0010], [cx + 0.0010, cy - 0.0018, zBoard + 0.0010]]);
        }

        // Big festive red palace lantern + golden tassel hanging under the front eave (Photos 1, 2, 3!)
        const lx = cx + (ci === 1 ? -0.002 : 0.002);
        const lz = zColFront + 0.0055;
        const ly = yEave - 0.0115;
        const lantern = gungbatPart(new THREE.SphereGeometry(0.0062, 10, 8), matLanternRed, 28);
        lantern.scale.set(1.18, 0.86, 1.18);
        lantern.position.set(lx, ly, lz);
        const capTop = gungbatPart(new THREE.CylinderGeometry(0.0028, 0.0032, 0.0014, 8), matTasselGold, 26);
        capTop.position.set(lx, ly + 0.0058, lz);
        const tassel = gungbatPart(new THREE.CylinderGeometry(0.0012, 0.0006, 0.0052, 6), matTasselGold, 26);
        tassel.position.set(lx, ly - 0.0076, lz);
        g.add(lantern, capTop, tassel);
      }
    }
    g.add(fineLines(coupletInkSegs, INK, 0.82));

    // Mid-depth side timber columns + crimson vertical-baluster stage railings ("兩側及梢間朱紅直櫺木欄杆", Photos 1, 2, 3, 6!)
    const railSegs = [];
    for (const side of [-1, 1]) {
      const rx = sx + side * 0.058;
      const midCol = gungbatPart(new THREE.CylinderGeometry(0.0025, 0.0028, yEave - yStage - 0.002, 8), matStageRedWood, 26);
      midCol.position.set(rx, (yStage + yEave) * 0.5, 0.022);
      g.add(midCol);

      // Side top & bottom railing bars (z = 0.002 .. 0.043)
      const sideBarTop = gungbatPart(new THREE.BoxGeometry(0.0024, 0.0020, 0.041), matStageRedWood, 24);
      sideBarTop.position.set(rx, yStage + 0.0125, 0.0225);
      const sideBarBot = gungbatPart(new THREE.BoxGeometry(0.0024, 0.0018, 0.041), matStageRedWood, 24);
      sideBarBot.position.set(rx, yStage + 0.0022, 0.0225);
      g.add(sideBarTop, sideBarBot);
      for (let bz = 0.005; bz <= 0.041; bz += 0.005) {
        railSegs.push([[rx, yStage + 0.003, bz], [rx, yStage + 0.012, bz]]);
      }

      // Front outer-bay short return railing ("梢間前欄杆", Photos 1 & 4!)
      const retW = 0.020;
      const retCx = rx - side * (retW * 0.5 + 0.004);
      const frontBarTop = gungbatPart(new THREE.BoxGeometry(retW, 0.0020, 0.0024), matStageRedWood, 24);
      frontBarTop.position.set(retCx, yStage + 0.0125, zColFront);
      g.add(frontBarTop);
      for (let k = -2; k <= 2; k++) {
        const bx = retCx + k * 0.0038;
        railSegs.push([[bx, yStage + 0.001, zColFront], [bx, yStage + 0.012, zColFront]]);
      }
    }
    g.add(fineLines(railSegs, 0x6c1c15, 0.78));

    // Coffered White-and-Cinnabar Painted Lotus Ceiling ("彩繪紅蓮藻井天花", Photos 1 & 3!) + Carved Front Tie-Beam
    const ceilPanel = gungbatPart(new THREE.BoxGeometry(0.114, 0.0016, 0.046), matCoupletWhite, 26);
    ceilPanel.position.set(sx, yEave - 0.0036, 0.0235);
    const lotusCore = gungbatPart(new THREE.CylinderGeometry(0.012, 0.012, 0.0010, 12), matLanternRed, 26);
    lotusCore.position.set(sx, yEave - 0.0052, 0.025);
    const frontTieBeam = gungbatPart(new THREE.BoxGeometry(0.124, 0.0052, 0.0042), matStageRedWood, 24);
    frontTieBeam.position.set(sx, yEave - 0.0032, zColFront);
    g.add(ceilPanel, lotusCore, frontTieBeam);

    // 5. Front Stage Hitsaan Grey-Tile Roof + Emerald Glazed Drip Rim + 4 Sweeping White Ao-Fish Corners + Bogu Lion-and-Pearl Ridge!
    const zRoofCenter = 0.026;
    const makeRoofFrustum = (wt, dt, wb, db, y0, y1, mat) => {
      const xt = wt / 2, zt = dt / 2, xb = wb / 2, zb = db / 2;
      const v = [
        [-xb, y0, -zb], [xb, y0, -zb], [xb, y0, zb], [-xb, y0, zb],
        [-xt, y1, -zt], [xt, y1, -zt], [xt, y1, zt], [-xt, y1, zt],
      ];
      const faces = [[3, 2, 6, 7], [2, 1, 5, 6], [1, 0, 4, 5], [0, 3, 7, 4]];
      const pos = [];
      const uvs = [];
      for (const [a, b, c, d] of faces) {
        for (const [p0, p1, p2] of [[a, b, c], [a, c, d]]) {
          for (const k of [p0, p1, p2]) {
            pos.push(...v[k]);
            const isZ = Math.abs(v[a][2] - v[b][2]) < 1e-5;
            uvs.push(isZ ? v[k][0] * 14 : v[k][2] * 14, (v[k][1] - y0) / Math.max(0.001, y1 - y0));
          }
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.computeVertexNormals();
      return gungbatPart(geo, mat, 22);
    };

    // Dark carved wood fascia + gleaming emerald-green glazed eave trim ("雕花封簷板＋翠綠琉璃滴水瓦當邊", Photos 2, 5, 6, 7!)
    const eaveFascia = gungbatPart(new THREE.BoxGeometry(0.148, 0.0028, 0.068), matDarkFascia, 24);
    eaveFascia.position.set(sx, yEave + 0.0014, zRoofCenter);
    const emeraldDrip = gungbatPart(new THREE.BoxGeometry(0.156, 0.0022, 0.075), matEmeraldTrim, 24);
    emeraldDrip.position.set(sx, yEave + 0.0042, zRoofCenter);
    g.add(eaveFascia, emeraldDrip);

    // 2-stage concave-flared Hitsaan grey cylinder-tile roof above the emerald drip rim (y = 0.0948..0.1155)
    const yR0 = yEave + 0.0056;
    const yR1 = yEave + 0.0150;
    const yR2 = yEave + 0.0255;
    const hitsaanLow = makeRoofFrustum(0.118, 0.044, 0.154, 0.074, yR0, yR1, matSlateRoof);
    hitsaanLow.position.set(sx, 0, zRoofCenter);
    const hitsaanHigh = makeRoofFrustum(0.088, 0.008, 0.118, 0.044, yR1, yR2, matSlateRoof);
    hitsaanHigh.position.set(sx, 0, zRoofCenter);
    g.add(hitsaanLow, hitsaanHigh);

    // 4 Sweeping White Lime-Sculpted Ao-Fish / Dragon-Tail Upturned Flying Corners ("四隻白灰塑高翹鰲魚飛簷翹角", Photos 1, 3, 4!!)
    const ngouHornSh = new THREE.Shape();
    ngouHornSh.moveTo(0, 0);
    ngouHornSh.quadraticCurveTo(0.010, 0.002, 0.017, 0.012);
    ngouHornSh.quadraticCurveTo(0.020, 0.019, 0.015, 0.021);
    ngouHornSh.quadraticCurveTo(0.012, 0.015, 0.013, 0.011);
    ngouHornSh.quadraticCurveTo(0.007, 0.005, 0, 0.0038);
    ngouHornSh.closePath();
    const ngouHornGeo = new THREE.ExtrudeGeometry(ngouHornSh, { depth: 0.0026, bevelEnabled: false, curveSegments: 8 });
    ngouHornGeo.translate(0, 0, -0.0013);

    const hipRibLines = [];
    for (const sxSign of [-1, 1]) {
      for (const szSign of [-1, 1]) {
        const cornerX = sx + sxSign * 0.075;
        const cornerZ = zRoofCenter + szSign * 0.035;
        const hornWrap = new THREE.Group();
        hornWrap.add(gungbatPart(ngouHornGeo, matLimeSculpt, 24));
        hornWrap.position.set(cornerX, yR0 - 0.0005, cornerZ);
        hornWrap.rotation.y = Math.atan2(-szSign * 0.48, sxSign * 0.88);
        g.add(hornWrap);

        // White lime hip-ridge rib ("垂脊／戧脊白灰帶") descending from main ridge ends to each upturned corner!
        hipRibLines.push([
          [sx + sxSign * 0.044, yR2 + 0.0008, zRoofCenter + szSign * 0.004],
          [sx + sxSign * 0.059, yR1 + 0.0010, zRoofCenter + szSign * 0.022],
          [cornerX, yR0 + 0.0015, cornerZ],
        ]);
      }
    }
    g.add(fineLines(hipRibLines, 0xf4f0e6, 0.92));

    // Central Ornate Lime-Sculpted Bogu Fretwork Main Ridge + Twin Red Lions & Green Pearl ("灰塑鏤空博古花脊＋雙紅獅戲綠珠", Photos 1, 3, 4!!)
    const yRidgeBase = yR2 + 0.0004;
    const bokguFrame = gungbatPart(new THREE.BoxGeometry(0.064, 0.0086, 0.0056), matLimeSculpt, 24);
    bokguFrame.position.set(sx, yRidgeBase + 0.0043, zRoofCenter);
    // Center white relief plaque + flanking polychrome coral relief panels
    const bokguMidPlaque = gungbatPart(new THREE.BoxGeometry(0.015, 0.0052, 0.0064), matCoupletWhite, 24);
    bokguMidPlaque.position.set(sx, yRidgeBase + 0.0044, zRoofCenter);
    const bokguLeftPanel = gungbatPart(new THREE.BoxGeometry(0.012, 0.0048, 0.0064), matBokguCoral, 24);
    bokguLeftPanel.position.set(sx - 0.016, yRidgeBase + 0.0044, zRoofCenter);
    const bokguRightPanel = gungbatPart(new THREE.BoxGeometry(0.012, 0.0048, 0.0064), matBokguCoral, 24);
    bokguRightPanel.position.set(sx + 0.016, yRidgeBase + 0.0044, zRoofCenter);
    g.add(bokguFrame, bokguMidPlaque, bokguLeftPanel, bokguRightPanel);

    // Open stepped fretwork scroll ends + twin upturned ridge horns ("夔龍回紋鏤空花牙＋正脊兩端小翹角")
    for (const side of [-1, 1]) {
      const fretEar = gungbatPart(new THREE.BoxGeometry(0.0085, 0.0062, 0.0044), matLimeSculpt, 24);
      fretEar.position.set(sx + side * 0.037, yRidgeBase + 0.0033, zRoofCenter);
      const ridgeHorn = gungbatPart(new THREE.ConeGeometry(0.0022, 0.0105, 4), matLimeSculpt, 24);
      ridgeHorn.position.set(sx + side * 0.044, yRidgeBase + 0.0058, zRoofCenter);
      ridgeHorn.rotation.z = -side * 0.34;
      g.add(fretEar, ridgeHorn);
    }

    // Crown centerpiece: Emerald-green glazed pearl flanked by two cinnabar-red guardian lions ("雙紅獅戲綠寶珠", Photos 1, 3, 4!)
    const yCrown = yRidgeBase + 0.0106;
    const greenPearl = gungbatPart(new THREE.SphereGeometry(0.0022, 8, 8), matEmeraldTrim, 26);
    greenPearl.position.set(sx, yCrown + 0.0008, zRoofCenter);
    for (const side of [-1, 1]) {
      const redLion = gungbatPart(new THREE.BoxGeometry(0.0030, 0.0044, 0.0032), matLanternRed, 24);
      redLion.position.set(sx + side * 0.0048, yCrown, zRoofCenter);
      g.add(redLion);
    }
    g.add(greenPearl);

    // 6. Right-Side Iconic 「黃姚」 Blue-Brick & Green-Glazed-Tile Gatehouse + Bamboo Grove & Ancient Camphor/Banyan (Photos 2, 3, 5!!)
    const gateGrp = new THREE.Group();
    for (const side of [-1, 1]) {
      const pier = gungbatPart(new THREE.BoxGeometry(0.013, 0.034, 0.012), matBrick, 24);
      pier.position.set(side * 0.0185, 0.017, 0);
      gateGrp.add(pier);
    }
    const gateUpper = gungbatPart(new THREE.BoxGeometry(0.050, 0.0216, 0.012), matBrick, 24);
    gateUpper.position.set(0, 0.0452, 0);
    gateGrp.add(gateUpper);

    // White stone lintel plaque inscribed 「黃姚」 (read right-to-left as in Photos 2, 3, 5!)
    const gatePlaque = gungbatPart(new THREE.BoxGeometry(0.024, 0.0092, 0.0020), matCoupletWhite, 24);
    gatePlaque.position.set(0, 0.044, 0.0072);
    const gateGreenRoof = gungbatPart(new THREE.BoxGeometry(0.052, 0.0040, 0.018), matEmeraldTrim, 24);
    gateGreenRoof.position.set(0, 0.0582, 0);
    gateGrp.add(gatePlaque, gateGreenRoof);

    // Curved green-glazed scroll ear turrets ("左右綠瓦雲耳柱頭", Photos 2, 3, 5!)
    for (const side of [-1, 1]) {
      const earPost = gungbatPart(new THREE.BoxGeometry(0.0075, 0.0090, 0.015), matBrick, 24);
      earPost.position.set(side * 0.0235, 0.0608, 0);
      const earCap = gungbatPart(new THREE.CylinderGeometry(0.0046, 0.0046, 0.016, 8), matEmeraldTrim, 22);
      earCap.rotation.x = Math.PI / 2;
      earCap.position.set(side * 0.0235, 0.0665, 0);
      gateGrp.add(earPost, earCap);
    }

    // Two crisp ink character glyphs 「黃」「姚」 on the gatehouse stone lintel
    gateGrp.add(
      fineLines(
        [
          [[-0.0075, 0.0455, 0.0085], [-0.0025, 0.0455, 0.0085]],
          [[-0.0050, 0.0475, 0.0085], [-0.0050, 0.0415, 0.0085]],
          [[0.0025, 0.0455, 0.0085], [0.0075, 0.0455, 0.0085]],
          [[0.0050, 0.0475, 0.0085], [0.0050, 0.0415, 0.0085]],
        ],
        INK,
        0.86,
      ),
    );

    // Small flanking blue-brick guardhouse on left & courtyard screen wall on right (Photos 2, 3, 5!)
    const guardRoom = gungbatPart(new THREE.BoxGeometry(0.022, 0.034, 0.014), matBrick, 24);
    guardRoom.position.set(-0.0365, 0.017, -0.001);
    const guardRoof = makeGungbatRoof(0.022, 0.016, 0.007, matSlateRoof);
    guardRoof.position.set(-0.0365, 0.0342, -0.001);
    const rightWall = gungbatPart(new THREE.BoxGeometry(0.024, 0.040, 0.008), matBrick, 24);
    rightWall.position.set(0.0375, 0.020, -0.001);
    const rightWallCap = gungbatPart(new THREE.BoxGeometry(0.026, 0.0032, 0.011), matEmeraldTrim, 24);
    rightWallCap.position.set(0.0375, 0.0418, -0.001);
    gateGrp.add(guardRoom, guardRoof, rightWall, rightWallCap);

    gateGrp.position.set(0.094, yPadTop + 0.0004, 0.006);
    gateGrp.rotation.y = -0.18;
    g.add(gateGrp);

    // Lush Huangyao Green Bamboo Grove ("戲台右側翠竹林", Photos 1, 2, 3, 5, 6!) + Ancient Camphor/Banyan on Left!
    const bambooGrp = new THREE.Group();
    const culmSpecs = [
      [0.048, -0.006, 0.098, 0.06],
      [0.056, 0.004, 0.108, 0.10],
      [0.064, -0.012, 0.092, -0.05],
      [0.052, -0.020, 0.104, 0.04],
      [0.068, -0.002, 0.088, 0.12],
    ];
    for (const [bx, bz, bh, lean] of culmSpecs) {
      const culm = gungbatPart(new THREE.CylinderGeometry(0.0011, 0.0016, bh, 6), matBambooCulm, 28);
      culm.position.set(bx, yPadTop + bh * 0.5, bz);
      culm.rotation.z = -lean;
      bambooGrp.add(culm);
      for (const fy of [0.68, 0.86, 1.0]) {
        const tuft = gungbatPart(new THREE.SphereGeometry(0.011 * (1.15 - fy * 0.25), 7, 6), matBambooLeaf, 28);
        tuft.scale.set(1.35, 0.62, 1.15);
        tuft.position.set(bx + lean * bh * fy * 0.8, yPadTop + bh * fy, bz);
        bambooGrp.add(tuft);
      }
    }
    g.add(bambooGrp);

    const leftCamphor = makeGungbatTree(0.96, 'banyan');
    leftCamphor.position.set(sx - 0.098, 0, 0.014);
    const backTree = makeGungbatTree(0.84, 'banyan');
    backTree.position.set(0.116, 0, -0.036);
    g.add(leftCamphor, backTree);

    // Orient south-southwest (-0.10 rad) so the 3/4 facade + 「黃姚」 gatehouse faces Chapter 2 ("輸入法") & Overview!
    standTown(g, S.wongjiuStage, -0.10);
  }
}
