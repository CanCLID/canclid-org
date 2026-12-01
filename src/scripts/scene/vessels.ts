// @ts-nocheck
// Classic Cantonese Three-Mast Red-Headed Junks (廣式三桅紅頭戎克船) & Lingnan Racing Dragon Boats (傳統大龍舟).
import * as THREE from 'three';
import { RED, INK, TIMBER, clamp, smooth, curveOf, fineLines } from './constants';

export function createVesselSystem(ctx, { starFerry }) {
  const {
    scene,
    TEX,
    S,
    fat,
    toonOpts,
    matJadeRoof,
    gungbatPart,
    swayingFlags,
    lingnaamWash,
  } = ctx;

  // ---- 5. Classic Cantonese Three-Mast Red-Headed Junks ("經典廣式三桅紅頭戎克船") + Intricate Lingnan Racing Dragon Boats ("精雕嶺南傳統大龍舟")!
  const matJunkRedBow = new THREE.MeshToonMaterial({ color: 0xc83020, ...toonOpts });
  const matJunkWhiteBelly = new THREE.MeshToonMaterial({ color: 0xf2eee4, ...toonOpts });
  const matJunkTeak = new THREE.MeshToonMaterial({ color: 0x462d1e, ...toonOpts });
  const matJunkGreenRail = new THREE.MeshToonMaterial({ color: 0x24624c, ...toonOpts });
  const matBambooMat = new THREE.MeshToonMaterial({ color: 0xcab07c, ...toonOpts });
  const matSailRed = new THREE.MeshBasicMaterial({ map: TEX.sailTex, side: THREE.DoubleSide });

  // Helper: Fan-shaped curved Chinese battened lug-sail ("竹骨扇形平衡硬帆", matching Duk Ling & 1880 Guangzhou junks!)
  function makeBattenedLugSail(w, h, camber = 0.008, tiltZ = 0) {
    const sg = new THREE.Group();
    const sh = new THREE.Shape();
    sh.moveTo(-w * 0.42, 0);
    sh.lineTo(w * 0.52, -h * 0.04);
    sh.quadraticCurveTo(w * 0.58, h * 0.48, w * 0.14, h * 0.98);
    sh.lineTo(-w * 0.34, h * 0.72);
    sh.closePath();
    const sGeo = new THREE.ShapeGeometry(sh, 10);
    // Normalize UVs across bounding box + add 3D wind-bellied camber!
    const pos = sGeo.attributes.position;
    const uv = sGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const u = clamp((px + w * 0.44) / (w * 1.02));
      const v = clamp((py + h * 0.05) / (h * 1.05));
      uv.setXY(i, u, v);
      pos.setZ(i, Math.sin(u * Math.PI) * camber * (0.4 + 0.6 * Math.sin(v * Math.PI)));
    }
    sGeo.computeVertexNormals();
    sg.add(new THREE.Mesh(sGeo, matSailRed));
    sg.rotation.z = tiltZ;
    return sg;
  }

  function makeRedHeadJunk(scale = 1) {
    const g = new THREE.Group();

    // 1. White-Lime Lower Waterline Hull ("白肚防蠹船底")
    const bellySh = new THREE.Shape();
    bellySh.moveTo(-0.064, 0);
    bellySh.quadraticCurveTo(-0.010, 0.017, 0.062, 0.008);
    bellySh.lineTo(0.066, 0);
    bellySh.lineTo(0.062, -0.008);
    bellySh.quadraticCurveTo(-0.010, -0.017, -0.064, 0);
    const bellyGeo = new THREE.ExtrudeGeometry(bellySh, { depth: 0.006, bevelEnabled: false, curveSegments: 12 });
    bellyGeo.rotateX(-Math.PI / 2);
    const whiteBelly = gungbatPart(bellyGeo, matJunkWhiteBelly, 24);
    whiteBelly.position.y = 0.001;

    // 2. Dark Oiled Teak Mid-Hull ("坤甸樟木船身") + Green-Stripe Waist Rail ("青龍線")
    const hullSh = new THREE.Shape();
    hullSh.moveTo(-0.070, 0);
    hullSh.quadraticCurveTo(-0.008, 0.020, 0.066, 0.010);
    hullSh.lineTo(0.070, 0);
    hullSh.lineTo(0.066, -0.010);
    hullSh.quadraticCurveTo(-0.008, -0.020, -0.070, 0);
    const hullGeo = new THREE.ExtrudeGeometry(hullSh, { depth: 0.011, bevelEnabled: false, curveSegments: 12 });
    hullGeo.rotateX(-Math.PI / 2);
    const midHull = gungbatPart(hullGeo, matJunkTeak, 22);
    midHull.position.y = 0.0065;

    const greenStrake = fineLines(
      [
        [[-0.066, 0.014, 0.016], [0.000, 0.014, 0.0195], [0.058, 0.015, 0.011]],
        [[-0.066, 0.014, -0.016], [0.000, 0.014, -0.0195], [0.058, 0.015, -0.011]],
      ],
      0x2e8264,
      0.90,
    );
    g.add(whiteBelly, midHull, greenStrake);

    // 3. Signature Upturned Vermilion-Red Bow ("朱漆『紅頭』昂首船艏" at +X) + Protruding Painted Ship Eyes ("雙龍目／雞公眼")!
    const bowSh = new THREE.Shape();
    bowSh.moveTo(0.040, 0);
    bowSh.lineTo(0.068, 0.011);
    bowSh.lineTo(0.078, 0.007); // Flat Chinese transom bow ("平頭闊艏")!
    bowSh.lineTo(0.078, -0.007);
    bowSh.lineTo(0.068, -0.011);
    bowSh.lineTo(0.040, 0);
    const bowGeo = new THREE.ExtrudeGeometry(bowSh, { depth: 0.012, bevelEnabled: false });
    bowGeo.rotateX(-Math.PI / 2);
    const redBow = gungbatPart(bowGeo, matJunkRedBow, 20);
    redBow.position.set(0, 0.013, 0);
    redBow.rotation.z = 0.16; // Sweeps proudly upward at the bow!
    g.add(redBow);

    for (const sz of [-1, 1]) {
      const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 8, 8), matJunkWhiteBelly);
      eyeWhite.scale.set(1.2, 0.9, 0.55);
      eyeWhite.position.set(0.064, 0.019, sz * 0.0102);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0014, 6, 6), new THREE.MeshBasicMaterial({ color: INK }));
      pupil.position.set(0.065, 0.019, sz * 0.0115);
      g.add(eyeWhite, pupil);
    }

    // 4. High-Stepped Stern Poop Castle ("高聳船尾樓" at -X) + Midship Arched Bamboo Deck Canopy ("中艙竹篷") + Stern Rudder
    const midCabinGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.036, 8, 1, false, 0, Math.PI);
    midCabinGeo.rotateZ(Math.PI / 2);
    const midCabin = gungbatPart(midCabinGeo, matBambooMat, 22);
    midCabin.position.set(-0.006, 0.017, 0);

    const poopDeck = gungbatPart(new THREE.BoxGeometry(0.032, 0.015, 0.022), matJunkTeak);
    poopDeck.position.set(-0.052, 0.021, 0);
    poopDeck.rotation.z = -0.14; // Cantilevered upward toward stern!
    const poopRoof = gungbatPart(new THREE.BoxGeometry(0.034, 0.003, 0.024), matBambooMat);
    poopRoof.position.set(-0.053, 0.0295, 0);
    poopRoof.rotation.z = -0.14;
    const sternRudder = gungbatPart(new THREE.BoxGeometry(0.010, 0.018, 0.002), matJunkRedBow);
    sternRudder.position.set(-0.072, 0.012, 0);
    sternRudder.rotation.z = 0.25;
    g.add(midCabin, poopDeck, poopRoof, sternRudder);

    // 5. Classic Three-Mast Rig ("三桅扇形硬帆：前傾頭桅、高聳主桅、船尾樓尾桅" + Red Masthead Pennant & Rigging!)
    // Mainmast (tallest, amidships)
    const mainMast = gungbatPart(new THREE.CylinderGeometry(0.0016, 0.0024, 0.108, 6), matJunkTeak, 26);
    mainMast.position.set(0.008, 0.060, 0);
    mainMast.rotation.z = -0.04;
    const mainSail = makeBattenedLugSail(0.062, 0.084, 0.010, -0.04);
    mainSail.position.set(0.004, 0.024, 0.002);
    mainSail.rotation.y = 0.22;

    // Foremast (raked forward over the red bow, matching Duk Ling & Guangzhou junks!)
    const foreMast = gungbatPart(new THREE.CylinderGeometry(0.0012, 0.0018, 0.072, 6), matJunkTeak, 26);
    foreMast.position.set(0.050, 0.046, 0);
    foreMast.rotation.z = -0.18;
    const foreSail = makeBattenedLugSail(0.036, 0.052, 0.007, -0.16);
    foreSail.position.set(0.052, 0.022, 0.002);
    foreSail.rotation.y = 0.26;

    // Mizzenmast (aft on the raised poop castle)
    const mizMast = gungbatPart(new THREE.CylinderGeometry(0.0011, 0.0016, 0.056, 6), matJunkTeak, 26);
    mizMast.position.set(-0.054, 0.050, 0);
    mizMast.rotation.z = 0.08;
    const mizSail = makeBattenedLugSail(0.028, 0.040, 0.005, 0.08);
    mizSail.position.set(-0.056, 0.031, 0.001);
    mizSail.rotation.y = 0.18;

    // Masthead cinnabar wind pennant + rigging stays
    const pennant = new THREE.Mesh(
      new THREE.PlaneGeometry(0.016, 0.0045),
      new THREE.MeshBasicMaterial({ color: RED, side: THREE.DoubleSide }),
    );
    pennant.position.set(0.001, 0.114, 0);
    swayingFlags.push(pennant);
    const rigging = fineLines(
      [
        [[0.010, 0.112, 0], [0.068, 0.020, 0]],
        [[0.010, 0.112, 0], [-0.052, 0.076, 0]],
        [[0.056, 0.080, 0], [0.076, 0.021, 0]],
      ],
      INK,
      0.48,
    );

    g.add(mainMast, mainSail, foreMast, foreSail, mizMast, mizSail, pennant, rigging);
    g.scale.setScalar(scale * (fat > 1 ? 1.05 : 0.88));
    lingnaamWash(g, { pool: false, mist: false, foot: false, dynamic: [pennant] });
    scene.add(g);
    return g;
  }

  // Red-Headed Junks sailing via Sanshui -> Guangzhou (珠江・黃埔・虎門) -> Lingdingyang -> Macao & Hong Kong out to sea!
  const junkTrunk = curveOf(S.junkRoute);
  // How many, and where each sets off, is `riverJunks` in data/river.ts (three: the user found six too many).
  const riverJunks = S.riverJunks.map((phase, idx) => ({
    mesh: makeRedHeadJunk(idx % 2 ? 0.88 : 1.02),
    phase,
    speed: 0.0072 + idx * 0.0011,
    side: (idx % 2 ? 1 : -1) * 0.015,
  }));

  // Ocean-going Red-Headed Junk cruising past Macao & Hong Kong into the South China Sea!
  const seaJunkLanes = (S.seaJunks || []).map((pts, idx) => ({
    mesh: makeRedHeadJunk(idx === 0 ? 1.08 : 0.96),
    curve: curveOf(pts),
    phase: 0.3 + idx * 0.45, // not 0: at time 0 (all there is under reduced motion) it would be caught half way round its turn
    speed: 0.020 + idx * 0.005,
  }));

  // Intricate Traditional Lingnan Racing Dragon Boats ("精雕嶺南傳統坤甸木大龍舟：沿西江肇慶—佛山—江門段競渡")
  const boatLane = curveOf(S.dragonBoatRoute);
  const matRedDragon = new THREE.MeshToonMaterial({ color: RED, ...toonOpts });
  const matDarkIronwood = new THREE.MeshToonMaterial({ color: 0x2a1c16, ...toonOpts });
  const matGoldTrim = new THREE.MeshToonMaterial({ color: 0xebb944, ...toonOpts });
  const matDrumHide = new THREE.MeshToonMaterial({ color: 0xf0e6ce, ...toonOpts });
  const matPaddleWood = new THREE.MeshToonMaterial({ color: 0xd89c4a, ...toonOpts });
  const jerseyMats = [
    new THREE.MeshToonMaterial({ color: 0xf2c230, ...toonOpts }), // 黃衫扒丁
    new THREE.MeshToonMaterial({ color: 0xd83224, ...toonOpts }), // 紅衫扒丁
    new THREE.MeshToonMaterial({ color: 0xf4f2ec, ...toonOpts }), // 白衫扒丁
  ];

  const boats = [0, 1, 2].map((i) => {
    const g = new THREE.Group();
    const hullMat = i === 0 ? matDarkIronwood : i === 1 ? matRedDragon : matJadeRoof;

    // 1. Sleek Sheer-Curved Long Kun-Dian Wood Hull ("修長翹首坤甸木龍船身", length ~0.148) + Gold Gunwale Trim
    const bSh = new THREE.Shape();
    bSh.moveTo(-0.072, 0);
    bSh.quadraticCurveTo(-0.020, 0.0085, 0.072, 0);
    bSh.quadraticCurveTo(-0.020, -0.0085, -0.072, 0);
    const hullGeo = new THREE.ExtrudeGeometry(bSh, { depth: 0.0075, bevelEnabled: false, curveSegments: 14 });
    hullGeo.rotateX(-Math.PI / 2);
    // Gentle sheer lift toward bow (+X) and stern (-X)
    const hp = hullGeo.attributes.position;
    for (let v = 0; v < hp.count; v++) {
      const x = hp.getX(v);
      hp.setY(v, hp.getY(v) + Math.pow(Math.abs(x) / 0.072, 2.2) * 0.0055);
    }
    hullGeo.computeVertexNormals();
    const hull = gungbatPart(hullGeo, hullMat, 22);
    hull.position.y = 0.002;
    const goldGunwale = fineLines(
      [
        [[-0.068, 0.011, 0.005], [0, 0.0095, 0.0082], [0.068, 0.011, 0.005]],
        [[-0.068, 0.011, -0.005], [0, 0.0095, -0.0082], [0.068, 0.011, -0.005]],
      ],
      0xebb944,
      0.90,
    );
    g.add(hull, goldGunwale);

    // 2. Sculpted Polychrome Dragon Head ("彩繪昂首龍頭 ＋ 雙角黑髯 ＋ 鴻運紅繡球 ＋ 採青禾苗" at +X = +0.072..+0.088)
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.064, 0.008, 0),
      new THREE.Vector3(0.073, 0.016, 0),
      new THREE.Vector3(0.078, 0.024, 0),
    ]);
    const neck = gungbatPart(new THREE.TubeGeometry(neckCurve, 8, 0.0030, 6, false), matRedDragon, 24);
    const snout = gungbatPart(new THREE.BoxGeometry(0.011, 0.0048, 0.0055), matGoldTrim);
    snout.position.set(0.082, 0.025, 0);
    const jaw = gungbatPart(new THREE.BoxGeometry(0.009, 0.0026, 0.0046), matRedDragon);
    jaw.position.set(0.081, 0.0205, 0);
    jaw.rotation.z = -0.26;
    // Red silk pom-pom ("紅絨繡球") & black dragon beard tassel ("黑龍髯") + antlers & green rice shoots!
    const pomPom = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 7, 7), new THREE.MeshBasicMaterial({ color: RED }));
    pomPom.position.set(0.084, 0.019, 0);
    const headExtras = fineLines(
      [
        [[0.082, 0.018, 0], [0.081, 0.007, 0]], // Black dragon beard hanging to water!
        [[0.077, 0.027, 0.002], [0.071, 0.035, 0.004]], // Left antler horn
        [[0.077, 0.027, -0.002], [0.071, 0.035, -0.004]], // Right antler horn
      ],
      INK,
      0.92,
    );
    const greenRiceShoots = fineLines(
      [[[0.079, 0.027, 0], [0.083, 0.036, 0.002]], [[0.079, 0.027, 0], [0.081, 0.037, -0.002]]],
      0x2e8b57,
      0.95,
    );
    g.add(neck, snout, jaw, pomPom, headExtras, greenRiceShoots);

    // 3. High-Swept Carved Scaled Dragon Tail ("高翹雕鱗龍尾" at -X) + Standing Steersman with Long Sweep Oar ("掌舵梢公")
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.064, 0.008, 0),
      new THREE.Vector3(-0.075, 0.017, 0),
      new THREE.Vector3(-0.084, 0.028, 0),
    ]);
    const tail = gungbatPart(new THREE.TubeGeometry(tailCurve, 8, 0.0024, 6, false), matGoldTrim, 24);
    const tailPlume = gungbatPart(new THREE.ConeGeometry(0.0038, 0.010, 5), matRedDragon, 20);
    tailPlume.position.set(-0.086, 0.031, 0);
    tailPlume.rotation.z = 0.55;
    const steersman = gungbatPart(new THREE.CylinderGeometry(0.0022, 0.0026, 0.013, 6), jerseyMats[0], 26);
    steersman.position.set(-0.058, 0.015, 0);
    const steerHead = new THREE.Mesh(new THREE.SphereGeometry(0.0022, 6, 6), matDrumHide);
    steerHead.position.set(-0.058, 0.023, 0);
    const sweepOar = fineLines([[[-0.058, 0.016, 0], [-0.088, 0.002, 0.012]]], TIMBER, 0.90);
    g.add(tail, tailPlume, steersman, steerHead, sweepOar);

    // 4. Centerpiece Dragon Boat Drum ("朱紅大龍船鼓"), Standing Drummer, Brass Gong ("大銅鑼"), Tiered Silk Umbrella ("七彩羅傘") & Swallowtail Centipede Flag ("百足帥旗")!
    const drumBarrel = gungbatPart(new THREE.CylinderGeometry(0.0046, 0.0046, 0.0068, 10), matDrumHide, 24);
    drumBarrel.position.set(0.008, 0.013, 0);
    const drumStand = gungbatPart(new THREE.BoxGeometry(0.007, 0.006, 0.007), matRedDragon);
    drumStand.position.set(0.008, 0.009, 0);
    const drummer = gungbatPart(new THREE.CylinderGeometry(0.0023, 0.0026, 0.014, 6), jerseyMats[(i + 1) % 3], 26);
    drummer.position.set(0.016, 0.0155, 0);
    const drummerHead = new THREE.Mesh(new THREE.SphereGeometry(0.0022, 6, 6), matDrumHide);
    drummerHead.position.set(0.016, 0.024, 0);
    // Brass Gong ("銅鑼") right behind the drum
    const brassGong = gungbatPart(new THREE.CylinderGeometry(0.0040, 0.0040, 0.0012, 10), matGoldTrim, 24);
    brassGong.rotation.z = Math.PI / 2;
    brassGong.position.set(-0.005, 0.015, 0);
    g.add(drumBarrel, drumStand, drummer, drummerHead, brassGong);

    // Tiered Emerald-and-Cinnabar Ceremonial Umbrella ("嶺南龍船羅傘" at x = -0.018, seen in Dragon_boat_-_Cantonese.JPG!)
    const umbPole = fineLines([[[-0.018, 0.008, 0], [-0.018, 0.044, 0]]], TIMBER, 0.92);
    const umbCanopy1 = gungbatPart(new THREE.CylinderGeometry(0.0055, 0.0072, 0.006, 8), matJadeRoof, 22);
    umbCanopy1.position.set(-0.018, 0.036, 0);
    const umbValance = gungbatPart(new THREE.CylinderGeometry(0.0072, 0.0074, 0.0045, 8), matRedDragon, 22);
    umbValance.position.set(-0.018, 0.031, 0);
    const umbTop = gungbatPart(new THREE.ConeGeometry(0.0062, 0.0055, 8), matGoldTrim, 20);
    umbTop.position.set(-0.018, 0.041, 0);
    g.add(umbPole, umbCanopy1, umbValance, umbTop);

    // Tall Bamboo Pole & Fluttering White-and-Red Centipede Command Banner ("白底紅牙百足帥旗" at x = -0.034)
    const flagPole = fineLines([[[-0.034, 0.008, 0], [-0.034, 0.056, 0]]], TIMBER, 0.90);
    const bannerGeo = new THREE.PlaneGeometry(0.012, 0.032, 1, 3);
    bannerGeo.translate(-0.006, -0.015, 0);
    const bannerMesh = new THREE.Mesh(
      bannerGeo,
      new THREE.MeshBasicMaterial({ color: i === 1 ? 0xfaf7f0 : RED, side: THREE.DoubleSide }),
    );
    bannerMesh.position.set(-0.034, 0.054, 0);
    swayingFlags.push(bannerMesh);
    g.add(flagPole, bannerMesh);

    // 5. 14 Seated Paddlers in Two Synchronized Rows + Animated Wooden Paddles ("雙排扒丁與揮橈木槳") + V-Wake Foam!
    const paddleGroups = [];
    const seatXs = [-0.048, -0.040, -0.026, 0.025, 0.034, 0.043, 0.052];
    for (let k = 0; k < seatXs.length; k++) {
      const px = seatXs[k];
      for (const sz of [-1, 1]) {
        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0021, 0.0085, 5), jerseyMats[i]);
        torso.position.set(px, 0.0115, sz * 0.0036);
        const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.0018, 5, 5), matDrumHide);
        pHead.position.set(px + 0.0008, 0.017, sz * 0.0036);
        g.add(torso, pHead);

        // Pivoted wooden paddle ("龍船橈") animated during rowing stroke!
        const pPivot = new THREE.Group();
        pPivot.position.set(px, 0.012, sz * 0.0055);
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.0010, 0.015, 0.0010), matPaddleWood);
        shaft.position.y = -0.005;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.0028, 0.0065, 0.0008), matRedDragon);
        blade.position.y = -0.012;
        pPivot.add(shaft, blade);
        pPivot.rotation.x = sz * 0.58;
        g.add(pPivot);
        paddleGroups.push({ pivot: pPivot, sz, idx: k });
      }
    }

    const wake = fineLines(
      [
        [[0.072, 0.002, 0.004], [-0.095, 0.002, 0.024]],
        [[0.072, 0.002, -0.004], [-0.095, 0.002, -0.024]],
      ],
      0xf8fafc,
      0.72,
    );
    g.add(wake);

    const boatSides = [-0.009, 0.008, -0.006];
    g.scale.setScalar(fat > 1 ? 1.08 : 0.92);
    lingnaamWash(g, { pool: false, mist: false, foot: false, dynamic: [bannerMesh, ...paddleGroups.map((pd) => pd.pivot)] });
    scene.add(g);
    return { g, lead: i * 0.31, side: boatSides[i], paddles: paddleGroups };
  });


  const boatPositions = boats.map(() => [0, 0]);
  const hungtausyunPositions = Array.from(
    { length: riverJunks.length + seaJunkLanes.length },
    () => [0, 0],
  );

  // A junk on the river route sails it from end to end and then starts again at the top. It used to
  // vanish off Hong Kong, in the middle of the picture, and stand at the top all at once. Now the route
  // runs on out to sea (the last points of JUNK_ROUTE_LL in data/river.ts) and the junk thins away over
  // that stretch, still sailing (漸隱); at the top it comes up out of the paper as it sets off (漸現).
  // Both are lengths of the route, as a share of it: about 0.4 and 0.55 map units, 4 to 8 seconds.
  const FADE_IN = 0.045;
  const FADE_OUT = 0.06;
  const TURN = 0.09; // of a leg, each side of the end of the lane: the sea junk takes about 9 s to come about
  const fadeTo = (mesh, v) => (mesh.userData.setFade ? mesh.userData.setFade(v) : (mesh.visible = v > 0.5)); // no setFade under ?nowash

  const ferryPosition = [S.ferry[0], S.ferry[1]];
  function updateVessels(time, near, still, syncBoatHitbox) {
    let jIdx = 0;
    for (const jk of riverJunks) {
      const u = ((jk.phase + time * jk.speed) % 0.95) / 0.95; // the whole route, 0 to 1
      const at = junkTrunk.getPointAt(u);
      const from = Math.min(u, 0.992); // heading over a short chord, which steadies it through the bends
      const dir = junkTrunk.getPointAt(from + 0.008).sub(junkTrunk.getPointAt(from)).normalize();
      const jx = at.x - dir.z * jk.side;
      const jz = at.z + dir.x * jk.side;
      jk.mesh.position.set(jx, 0.002, jz);
      jk.mesh.rotation.y = Math.atan2(-dir.z, dir.x);
      // nothing fades where nothing moves (reduced motion): a junk caught half gone would stay half gone
      const fade = still ? 1 : smooth(clamp(u / FADE_IN)) * smooth(clamp((1 - u) / FADE_OUT));
      fadeTo(jk.mesh, fade);
      hungtausyunPositions[jIdx][0] = fade > 0.3 ? jx : 1e4; // too faint to be pointed at: its hit box is put out of reach
      hungtausyunPositions[jIdx][1] = jz;
      jIdx++;
    }
    for (const sj of seaJunkLanes) {
      // Out along the lane and back. It slows to a stop at either end and comes about (掉頭) there,
      // swinging a little wide, where it used to flip end for end between one frame and the next.
      const leg = (sj.phase + time * sj.speed) % 2;
      const u = clamp(0.5 - 0.5 * Math.cos(Math.PI * leg), 0.01, 0.99);
      const q = (leg + TURN) % 2;
      const turn =
        q < 2 * TURN ? Math.PI * (1 + smooth(q / (2 * TURN))) : q < 1 ? 0 : q < 1 + 2 * TURN ? Math.PI * smooth((q - 1) / (2 * TURN)) : Math.PI;
      const at = sj.curve.getPointAt(u);
      const dir = sj.curve.getTangentAt(u);
      const wide = 0.016 * Math.sin(turn);
      sj.mesh.position.set(at.x - dir.z * wide, 0.001, at.z + dir.x * wide);
      sj.mesh.rotation.y = Math.atan2(-dir.z, dir.x) + turn;
      hungtausyunPositions[jIdx][0] = sj.mesh.position.x;
      hungtausyunPositions[jIdx][1] = sj.mesh.position.z;
      jIdx++;
    }
    for (let i = 0; i < boats.length; i++) {
      const b = boats[i];
      const run = (time * 0.015 + b.lead) % 0.93;
      const u = 0.03 + run;
      const at = boatLane.getPointAt(u);
      const ahead = boatLane.getPointAt(Math.min(1, u + 0.010));
      const dir = ahead.clone().sub(at).normalize();
      const bx = at.x - dir.z * b.side;
      const bz = at.z + dir.x * b.side;
      b.g.position.set(bx, 0, bz);
      b.g.rotation.y = Math.atan2(-dir.z, dir.x);
      // 漸現漸隱, as for the junks. At the two ends of the lane, where a boat used to jump from the finish
      // back to the start (4 s in, 5 s out); and with distance, where it used to go out all at once as
      // the camera drew away (over the same band of distance it used to be cut off in the middle of).
      const nearness = near(b.g.position, 2.55, 0.68);
      const fade = still
        ? nearness > 0.2 ? 1 : 0
        : smooth(clamp(run / 0.06)) * smooth(clamp((0.93 - run) / 0.075)) * smooth(clamp((nearness - 0.05) / 0.3));
      fadeTo(b.g, fade);
      boatPositions[i][0] = fade > 0.3 ? bx : 1e4; // too faint to be pointed at
      boatPositions[i][1] = bz;
      if (!still && b.g.visible && b.paddles) {
        const stroke = Math.sin(time * 8.2 + b.lead * 12) * 0.48;
        for (const pd of b.paddles) {
          pd.pivot.rotation.z = stroke;
        }
      }
    }
    if (starFerry) {
      // 天星小輪 is double-ended: it goes over and comes back without ever turning round, so it keeps one
      // heading, the line of its run, and only slides along it (slowest at the two piers). It used to be
      // spun half a turn between one frame and the next each time it set off again.
      const run = Math.sin(time * 0.34);
      ferryPosition[0] = S.ferry[0] + S.ferryRun[0] * run;
      ferryPosition[1] = S.ferry[1] + S.ferryRun[1] * run;
      starFerry.position.set(ferryPosition[0], 0.001, ferryPosition[1]);
      starFerry.rotation.y = Math.atan2(-S.ferryRun[1], S.ferryRun[0]);
    }
    if (syncBoatHitbox) {
      syncBoatHitbox(boatPositions, hungtausyunPositions, starFerry ? ferryPosition : null); // the names follow what sails
    }
  }

  return { updateVessels };
}
