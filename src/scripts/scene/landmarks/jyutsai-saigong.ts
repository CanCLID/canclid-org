// @ts-nocheck
import * as THREE from 'three';
import { RED, INK, GROUND, INDIGO, TIMBER, JADE_TILE, clamp, smooth, lerp, seeded } from '../constants';

// 粵西與西江中游地標：湛江廣州灣法國公使署舊址、德慶悅城龍母祖廟、肇慶宋城牆與披雲樓
export function buildJyutsaiSaigongLandmarks(ctx) {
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
  // 德慶西江北岸「悅城龍母祖廟」（嶺南古建築三瑰寶之一：『龍光入覲』四柱三間五樓密疊石斗拱花崗岩牌坊與條石欄柵廣場 ＋ 天井左右雙層六角石塔香爐與青銅鼎爐 ＋ 透雕蟠龍石柱、金漆木雕簷板、大紅宮燈三開間山門殿 ＋ 翠綠琉璃筒瓦、雙弧鑊耳封火牆與石灣陶塑雙龍戲珠博古花脊 ＋ 後進正殿與重簷六角琉璃亭）
  if (S.lungmou) {
    const g = new THREE.Group();
    const matBuffStone = new THREE.MeshToonMaterial({ color: 0xe6dcc2, ...toonOpts });
    const matDarkBracket = new THREE.MeshToonMaterial({ color: 0x464139, ...toonOpts });
    const matEmeraldGlaze = new THREE.MeshToonMaterial({ map: TEX.emeraldTileTex, ...toonOpts });
    const matEmeraldCrest = new THREE.MeshToonMaterial({ color: 0x227050, ...toonOpts });
    const matGildedWood = new THREE.MeshToonMaterial({ color: 0xdeb242, ...toonOpts });
    const matSekwaanCoral = new THREE.MeshToonMaterial({ color: 0xd48662, ...toonOpts });
    const matSekwaanDark = new THREE.MeshToonMaterial({ color: 0x323d46, ...toonOpts });
    const matLanternRed = new THREE.MeshToonMaterial({ color: 0xd4281e, ...toonOpts });
    const matCoupletRed = new THREE.MeshToonMaterial({ color: 0xbe3424, ...toonOpts });
    const matOchreGlaze = new THREE.MeshToonMaterial({ color: 0xd88428, ...toonOpts });
    const matDarkDoor = new THREE.MeshToonMaterial({ color: 0x1e1816, ...toonOpts });

    // Helper 1: Multi-tier Honeycombed Stone Daugung Roof ("密疊石雕斗拱樓頂", Photo 1!) for the 5-roof Paailau
    function makePaailauDaugungRoof(cx, yBase, w, d) {
      const rg = new THREE.Group();
      // Dark recessed core + 2 stepped tiers of projecting cream-granite bracket blocks ("五踩／七踩石斗拱")
      const core = gungbatPart(new THREE.BoxGeometry(w * 0.88, 0.011, d * 0.72), matDarkBracket);
      core.position.set(cx, yBase + 0.0055, 0);
      rg.add(core);
      for (let row = 0; row < 2; row++) {
        const rw = w * (0.92 + row * 0.08);
        const rd = d * (0.84 + row * 0.16);
        const ry = yBase + 0.003 + row * 0.0052;
        const nBlocks = Math.max(4, Math.round(rw / 0.0065));
        for (let b = 0; b < nBlocks; b++) {
          const bx = cx - rw / 2 + ((b + 0.5) / nBlocks) * rw;
          const blk = gungbatPart(new THREE.BoxGeometry(0.0038, 0.0038, rd), matBuffStone);
          blk.position.set(bx, ry, 0);
          rg.add(blk);
        }
      }
      // Stone eave slab + ridge beam + twin upturned stone corner beasts ("石雕鰲魚／瑞獸吻")
      const slab = gungbatPart(new THREE.BoxGeometry(w * 1.08, 0.0042, d * 1.12), matBuffStone);
      slab.position.set(cx, yBase + 0.0125, 0);
      const ridge = gungbatPart(new THREE.BoxGeometry(w * 0.96, 0.0035, 0.005), matBuffStone);
      ridge.position.set(cx, yBase + 0.016, 0);
      rg.add(slab, ridge);
      for (const side of [-1, 1]) {
        const beast = gungbatPart(new THREE.ConeGeometry(0.0028, 0.0075, 4), matBuffStone, 22);
        beast.position.set(cx + side * (w * 0.50), yBase + 0.019, 0);
        beast.rotation.z = -side * 0.35;
        rg.add(beast);
      }
      return rg;
    }

    // Helper 2: Deqing Yuecheng Emerald-Glazed Roof + Stepped Double-Arc Wok-Ear Gables ("雙弧鑊耳封火牆") + Sekwaan Ceramic Twin-Dragon Ridge ("石灣陶塑雙龍戲珠博古花脊", Photos 2, 4, 5, 6!!)
    function makeJyutsingHallRoof(w, d, h, yBase, cz) {
      const hg = new THREE.Group();
      const roofMesh = makeGungbatRoof(w, d, h, matEmeraldGlaze);
      roofMesh.position.set(0, yBase, cz);
      hg.add(roofMesh);

      // Left & Right Stepped Double-Arc Wok-Ear Fire Gables ("左右雙弧鑊耳山牆", Photos 2, 4, 5, 6!)
      const earSh = new THREE.Shape();
      const hd = d * 0.54;
      earSh.moveTo(-hd, 0);
      earSh.lineTo(-hd, h * 0.35);
      // Outer lower round ear
      earSh.absarc(-hd * 0.62, h * 0.48, hd * 0.22, Math.PI * 0.85, Math.PI * 0.05, true);
      // Inner tall central wok-ear ("高聳大鑊耳") rising proudly above roof ridge!
      earSh.absarc(0, h * 0.82, hd * 0.28, Math.PI * 0.92, Math.PI * 0.08, true);
      // Symmetric rear lower round ear
      earSh.absarc(hd * 0.62, h * 0.48, hd * 0.22, Math.PI * 0.95, Math.PI * 0.15, true);
      earSh.lineTo(hd, 0);
      earSh.closePath();
      const earGeo = new THREE.ExtrudeGeometry(earSh, { depth: 0.0055, bevelEnabled: false, curveSegments: 12 });
      earGeo.rotateY(Math.PI / 2);
      for (const side of [-1, 1]) {
        const earWall = gungbatPart(earGeo, matSekwaanDark, 22);
        earWall.position.set(side * (w * 0.52) - 0.0027, yBase, cz);
        // Crisp white lime coping arc trace on top of wok-ear
        const limeArc = fineLines(
          [[
            [side * (w * 0.52), yBase + h * 0.55, cz + hd * 0.55],
            [side * (w * 0.52), yBase + h * 1.12, cz + hd * 0.18],
            [side * (w * 0.52), yBase + h * 1.14, cz],
            [side * (w * 0.52), yBase + h * 1.12, cz - hd * 0.18],
            [side * (w * 0.52), yBase + h * 0.55, cz - hd * 0.55],
          ]],
          0xf4f1ea,
          0.85,
        );
        hg.add(earWall, limeArc);
      }

      // Multi-Layer Polychrome Sekwaan Ceramic Figurine Ridge ("石灣陶塑人物故事花脊 ＋ 博古脊", Photos 2, 4, 5, 6!)
      const ry = yBase + h + 0.003;
      const coralBand = gungbatPart(new THREE.BoxGeometry(w * 0.92, 0.0052, 0.0065), matSekwaanCoral);
      coralBand.position.set(0, ry + 0.002, cz);
      const bokguBand = gungbatPart(new THREE.BoxGeometry(w * 0.88, 0.0058, 0.0052), matSekwaanDark);
      bokguBand.position.set(0, ry + 0.0072, cz);
      hg.add(coralBand, bokguBand);

      // Vertical ceramic pavilion blocks along the openwork ridge
      const nCrests = 9;
      for (let i = 0; i < nCrests; i++) {
        const kx = lerp(-w * 0.40, w * 0.40, i / (nCrests - 1));
        const niche = gungbatPart(new THREE.BoxGeometry(0.0045, 0.0055, 0.0062), i % 2 === 0 ? matGildedWood : matPlaster);
        niche.position.set(kx, ry + 0.008, cz);
        hg.add(niche);
      }

      // Central Ceramic Treasure Pagoda Finial ("鎮脊寶塔") + Flanking Undulating Twin Ceramic Dragons ("雙龍戲珠陶塑脊飾") + Outer Green Ao-Fish Finials ("雙鰲魚", Photos 2, 5, 6!!)
      const centerPagoda = gungbatPart(new THREE.ConeGeometry(0.0040, 0.015, 6), matEmeraldCrest, 20);
      centerPagoda.position.set(0, ry + 0.0175, cz);
      hg.add(centerPagoda);

      for (const side of [-1, 1]) {
        // Sinuous undulating ceramic ridge dragon facing the central treasure pagoda!
        const drgCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.008, ry + 0.013, cz),
          new THREE.Vector3(side * 0.016, ry + 0.017, cz),
          new THREE.Vector3(side * 0.024, ry + 0.012, cz),
          new THREE.Vector3(side * 0.032, ry + 0.018, cz),
        ]);
        const drgMesh = gungbatPart(new THREE.TubeGeometry(drgCurve, 10, 0.0017, 5, false), matEmeraldCrest, 24);
        // Outer upturned emerald Ao-fish finial ("鰲魚吻")
        const ngouFish = gungbatPart(new THREE.ConeGeometry(0.0030, 0.011, 5), matEmeraldCrest, 22);
        ngouFish.position.set(side * (w * 0.36), ry + 0.015, cz);
        ngouFish.rotation.z = -side * 0.25;
        hg.add(drgMesh, ngouFish);
      }
      return hg;
    }

    // 1. Wide Granite Riverside Forecourt Plaza + Ceremonial Axis Walkway ("悅城水口花崗岩大廣場與中軸神道", Photos 1 & 3)
    const plaza = gungbatPart(new THREE.BoxGeometry(0.242, 0.008, 0.236), matPlinth);
    plaza.position.set(0, 0.004, 0.004);
    const sacredWalk = gungbatPart(new THREE.BoxGeometry(0.044, 0.0016, 0.140), matPlaster);
    sacredWalk.position.set(0, 0.0088, 0.050);
    g.add(plaza, sacredWalk);

    // 2. Iconic Four-Pillar Three-Bay Five-Roof Carved Granite Paailau ("『龍光入覲』四柱三間五樓石牌坊", z = +0.088, Photos 1 & 3!!)
    const paailauZ = 0.088;
    const pGroup = new THREE.Group();
    pGroup.position.set(0, 0.008, paailauZ);

    // 3-step granite Paailau podium
    const pStep = gungbatPart(new THREE.BoxGeometry(0.126, 0.005, 0.022), matPlinth);
    pStep.position.y = 0.0025;
    pGroup.add(pStep);

    // 4 Square Carved Granite Pillars + Drum Buttress Stones ("抱鼓夾桿石") + Outer Stone Lions + Red Engraved Couplets (Photo 1!)
    const colSpecs = [
      [-0.054, 0.054],
      [-0.021, 0.080],
      [0.021, 0.080],
      [0.054, 0.054],
    ];
    const coupletSegs = [];
    for (const [cx, ch] of colSpecs) {
      const col = gungbatPart(new THREE.BoxGeometry(0.0068, ch, 0.0068), matBuffStone);
      col.position.set(cx, 0.005 + ch / 2, 0);
      const drumF = gungbatPart(new THREE.BoxGeometry(0.0042, 0.015, 0.016), matBuffStone);
      drumF.position.set(cx, 0.0125, 0);
      pGroup.add(col, drumF);
      // Cinnabar-red engraved couplet strokes down each granite pillar face
      coupletSegs.push([[cx, 0.016, 0.0038], [cx, ch - 0.004, 0.0038]]);
    }
    for (const sx of [-0.059, 0.059]) {
      const pLion = gungbatPart(new THREE.BoxGeometry(0.0065, 0.010, 0.0085), matPlinth);
      pLion.position.set(sx, 0.010, 0.009);
      pGroup.add(pLion);
    }

    // 3 Inscribed Granite Lintel Beams ("龍光入覲" center, "靈水迴瀾" left, "旗山聳翠" right, Photo 1!)
    const mainLintel = gungbatPart(new THREE.BoxGeometry(0.044, 0.011, 0.0058), matBuffStone);
    mainLintel.position.set(0, 0.066, 0);
    const dragonTie = gungbatPart(new THREE.BoxGeometry(0.038, 0.0045, 0.0045), matBuffStone);
    dragonTie.position.set(0, 0.057, 0);
    pGroup.add(mainLintel, dragonTie);
    // 4 cinnabar-red calligraphy glyph strokes for "龍光入覲"
    for (const gx of [-0.012, -0.004, 0.004, 0.012]) {
      coupletSegs.push([[gx - 0.0018, 0.066, 0.0033], [gx + 0.0018, 0.066, 0.0033]]);
    }
    for (const side of [-1, 1]) {
      const sideLintel = gungbatPart(new THREE.BoxGeometry(0.030, 0.0095, 0.0052), matBuffStone);
      sideLintel.position.set(side * 0.0375, 0.046, 0);
      pGroup.add(sideLintel);
      for (const gx of [-0.008, -0.0025, 0.0025, 0.008]) {
        coupletSegs.push([[side * 0.0375 + gx, 0.045, 0.0030], [side * 0.0375 + gx, 0.0475, 0.0030]]);
      }
    }
    pGroup.add(fineLines(coupletSegs, RED, 0.85));

    // Upper Vertical "龍母祖廟" Stone Tablet + Pierced Stone Lattice Panels + 5 Stepped Daugung Stone Roofs + Gourd Finial (Photo 1!!)
    const upperTower = gungbatPart(new THREE.BoxGeometry(0.030, 0.024, 0.006), matBuffStone);
    upperTower.position.set(0, 0.088, 0);
    const redTablet = gungbatPart(new THREE.BoxGeometry(0.0095, 0.018, 0.007), matCoupletRed);
    redTablet.position.set(0, 0.088, 0);
    const innerTablet = gungbatPart(new THREE.BoxGeometry(0.0068, 0.015, 0.0074), matBuffStone);
    innerTablet.position.set(0, 0.088, 0);
    pGroup.add(upperTower, redTablet, innerTablet);

    // 5 Stepped Stone Daugung Roofs: 2 outer low (y=0.054), 2 mid flanking (y=0.076), 1 tall central crown (y=0.100)
    pGroup.add(
      makePaailauDaugungRoof(-0.039, 0.054, 0.035, 0.018),
      makePaailauDaugungRoof(0.039, 0.054, 0.035, 0.018),
      makePaailauDaugungRoof(-0.025, 0.076, 0.026, 0.018),
      makePaailauDaugungRoof(0.025, 0.076, 0.026, 0.018),
      makePaailauDaugungRoof(0, 0.100, 0.044, 0.020),
    );
    // Small red-gold "聖旨" plaque on top dougong + carved stone treasure-vase finial ("寶瓶頂", Photo 1!)
    const edictPlaque = gungbatPart(new THREE.BoxGeometry(0.0055, 0.0085, 0.016), matCoupletRed);
    edictPlaque.position.set(0, 0.106, 0);
    const vaseFinial = gungbatPart(new THREE.CylinderGeometry(0.0022, 0.0034, 0.010, 8), matBuffStone, 24);
    vaseFinial.position.set(0, 0.122, 0);
    const vaseOrb = gungbatPart(new THREE.SphereGeometry(0.0028, 8, 8), matBuffStone, 26);
    vaseOrb.position.set(0, 0.128, 0);
    pGroup.add(edictPlaque, vaseFinial, vaseOrb);

    // Flanking Slatted Granite Railing Fences & Carved Arched Side Portals ("左右條石欄柵與石雕拱門", Photo 3!!)
    const fenceSegs = [];
    for (const side of [-1, 1]) {
      // Top & bottom granite fence rails from outer Paailau pillar (0.056) to ±0.114
      const railBar = gungbatPart(new THREE.BoxGeometry(0.056, 0.0028, 0.0035), matBuffStone);
      railBar.position.set(side * 0.085, 0.020, 0);
      // Carved stone arched side portal at x = ±0.094 (Photo 3!)
      const sideArchL = gungbatPart(new THREE.BoxGeometry(0.004, 0.030, 0.0045), matBuffStone);
      sideArchL.position.set(side * 0.086, 0.015, 0);
      const sideArchR = gungbatPart(new THREE.BoxGeometry(0.004, 0.030, 0.0045), matBuffStone);
      sideArchR.position.set(side * 0.102, 0.015, 0);
      const sideArchCap = gungbatPart(new THREE.BoxGeometry(0.020, 0.0065, 0.0055), matBuffStone);
      sideArchCap.position.set(side * 0.094, 0.032, 0);
      pGroup.add(railBar, sideArchL, sideArchR, sideArchCap);

      for (let fx = 0.060; fx <= 0.112; fx += 0.0048) {
        if (fx > 0.087 && fx < 0.101) continue; // Keep arched side gateway open!
        fenceSegs.push([[side * fx, 0.002, 0], [side * fx, 0.020, 0]]);
      }
    }
    pGroup.add(fineLines(fenceSegs, INK, 0.55));
    g.add(pGroup);

    // 3. Forecourt Twin Multi-Tiered Stone Pagoda Incense Burners ("左右雙層六角石塔香爐", Photo 4!) & Bronze Tripod Censers (Photo 1)
    for (const sx of [-0.054, 0.054]) {
      const curb = gungbatPart(new THREE.BoxGeometry(0.022, 0.008, 0.022), matSekwaanDark);
      curb.position.set(sx, 0.012, 0.056);
      const base = gungbatPart(new THREE.CylinderGeometry(0.0075, 0.0092, 0.009, 6), matPlinth, 22);
      base.position.set(sx, 0.0205, 0.056);
      const ch1 = gungbatPart(new THREE.CylinderGeometry(0.0062, 0.0070, 0.010, 6), matPlaster, 22);
      ch1.position.set(sx, 0.030, 0.056);
      const ev1 = gungbatPart(new THREE.ConeGeometry(0.0105, 0.0055, 6), matPlinth, 20);
      ev1.position.set(sx, 0.027, 0.056);
      const ch2 = gungbatPart(new THREE.CylinderGeometry(0.0046, 0.0056, 0.009, 6), matPlaster, 22);
      ch2.position.set(sx, 0.039, 0.056);
      const ev2 = gungbatPart(new THREE.ConeGeometry(0.0088, 0.0050, 6), matPlinth, 20);
      ev2.position.set(sx, 0.036, 0.056);
      const tip = gungbatPart(new THREE.ConeGeometry(0.0045, 0.011, 6), matPlinth, 20);
      tip.position.set(sx, 0.048, 0.056);
      g.add(curb, base, ch1, ev1, ch2, ev2, tip);
    }
    for (const bx of [-0.024, 0, 0.024]) {
      const tripod = gungbatPart(new THREE.CylinderGeometry(0.0052, 0.0040, 0.0075, 8), matSekwaanDark, 24);
      tripod.position.set(bx, 0.012, 0.058);
      g.add(tripod);
    }

    // 4. Mountain Gate Hall ("山門殿", z = +0.004): 5-Step Granite Platform + Guardian Stone Lions + Hollow-Carved Coiling-Dragon Stone Pillars + Red Lanterns + Gilded Wood Eave Frieze + Wok-Ear & Sekwaan Twin-Dragon Roof (Photos 2, 4, 5, 6!!)
    const gateZ = 0.004;
    const gatePodium = gungbatPart(new THREE.BoxGeometry(0.162, 0.010, 0.062), matPlinth);
    gatePodium.position.set(0, 0.013, gateZ);
    const gateSteps = gungbatPart(new THREE.BoxGeometry(0.094, 0.007, 0.014), matPlinth);
    gateSteps.position.set(0, 0.0115, gateZ + 0.036);
    g.add(gatePodium, gateSteps);

    // Pair of seated buff-stone guardian lions flanking the Mountain Gate steps (Photos 2, 4, 5, 6!)
    for (const lx of [-0.054, 0.054]) {
      const lPed = gungbatPart(new THREE.BoxGeometry(0.010, 0.006, 0.012), matBuffStone);
      lPed.position.set(lx, 0.016, gateZ + 0.036);
      const lBody = gungbatPart(new THREE.SphereGeometry(0.0056, 8, 8), matBuffStone, 26);
      lBody.scale.set(0.85, 1.35, 1.05);
      lBody.position.set(lx, 0.024, gateZ + 0.036);
      g.add(lPed, lBody);
    }

    // Recessed grey-brick Mountain Gate hall body (leaving deep front portico open!) + central crimson doorway & couplets
    const gateWall = gungbatPart(new THREE.BoxGeometry(0.156, 0.044, 0.042), matBrick);
    gateWall.position.set(0, 0.040, gateZ - 0.008);
    const gateDoorFrame = gungbatPart(new THREE.BoxGeometry(0.026, 0.032, 0.004), matCoupletRed);
    gateDoorFrame.position.set(0, 0.034, gateZ + 0.0135);
    // shallower than the frame it sits in, so that the two backs are not in one plane (the front is where it was)
    const gateDoorVoid = gungbatPart(new THREE.BoxGeometry(0.020, 0.028, 0.0038), matDarkDoor);
    gateDoorVoid.position.set(0, 0.033, gateZ + 0.0142);
    const gateNamePlaque = gungbatPart(new THREE.BoxGeometry(0.008, 0.011, 0.0045), matDarkBracket);
    gateNamePlaque.position.set(0, 0.055, gateZ + 0.014);
    for (const cx of [-0.016, 0.016]) {
      const doorCouplet = gungbatPart(new THREE.BoxGeometry(0.0042, 0.028, 0.0042), matCoupletRed);
      doorCouplet.position.set(cx, 0.034, gateZ + 0.0136);
      g.add(doorCouplet);
    }
    g.add(gateWall, gateDoorFrame, gateDoorVoid, gateNamePlaque);

    // Front Portico Colonnade (z = gateZ + 0.026):
    // - Inner pair of square couplet stone columns (x = ±0.023)
    // - Outer pair of famous Hollow-Carved Coiling-Dragon Stone Pillars ("透雕蟠龍石柱", x = ±0.051) + carved stone beams + white stone side balustrades
    // - Two glowing Cinnabar-Red Palace Lanterns ("大紅宮燈", x = ±0.037, Photos 2, 4, 5, 6!!)
    const porticoZ = gateZ + 0.026;
    for (const side of [-1, 1]) {
      // Inner square stone column with red couplet banner
      const inCol = gungbatPart(new THREE.BoxGeometry(0.0052, 0.042, 0.0052), matBuffStone);
      inCol.position.set(side * 0.023, 0.039, porticoZ);
      const inRed = gungbatPart(new THREE.BoxGeometry(0.0032, 0.032, 0.0056), matCoupletRed);
      inRed.position.set(side * 0.023, 0.039, porticoZ);

      // Outer Coiling-Dragon Granite Pillar ("透雕蟠龍石柱") wrapped in a 3D helical stone dragon!
      const drgShaft = gungbatPart(new THREE.CylinderGeometry(0.0028, 0.0030, 0.042, 8), matBuffStone, 24);
      drgShaft.position.set(side * 0.051, 0.039, porticoZ);
      const spiralPts = [];
      for (let k = 0; k <= 16; k++) {
        const u = k / 16;
        const ang = u * Math.PI * 4.5 * side;
        spiralPts.push(
          new THREE.Vector3(
            side * 0.051 + Math.sin(ang) * 0.0036,
            0.022 + u * 0.033,
            porticoZ + Math.cos(ang) * 0.0036,
          ),
        );
      }
      const spiralDragon = gungbatPart(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPts), 18, 0.0011, 5, false),
        matBuffStone,
        26,
      );

      // Carved stone lintel beam + miniature stone lion on beam + outer white stone balustrade (Photos 2, 5, 6!)
      const stoneBeam = gungbatPart(new THREE.BoxGeometry(0.054, 0.0036, 0.0040), matBuffStone);
      stoneBeam.position.set(side * 0.049, 0.054, porticoZ);
      const sideWhiteRail = gungbatPart(new THREE.BoxGeometry(0.022, 0.012, 0.0032), matPlaster);
      sideWhiteRail.position.set(side * 0.064, 0.024, porticoZ);

      // Glowing Cinnabar-Red Palace Lantern ("大紅宮燈") with gold rims & red tassel!
      const lantern = gungbatPart(new THREE.SphereGeometry(0.0058, 10, 8), matLanternRed, 28);
      lantern.scale.set(1.15, 0.85, 1.15);
      lantern.position.set(side * 0.037, 0.044, porticoZ - 0.003);
      const lanternCap = gungbatPart(new THREE.CylinderGeometry(0.0032, 0.0032, 0.0025, 8), matGildedWood, 24);
      lanternCap.position.set(side * 0.037, 0.049, porticoZ - 0.003);
      const tassel = fineLines(
        [[[side * 0.037, 0.054, porticoZ - 0.003], [side * 0.037, 0.034, porticoZ - 0.003]]],
        RED,
        0.90,
      );

      g.add(inCol, inRed, drgShaft, spiralDragon, stoneBeam, sideWhiteRail, lantern, lanternCap, tassel);
    }

    // Continuous Gleaming Gilded Wood-Carving Fascia Band ("通長金漆木雕簷板／花板", Photos 2, 4, 5, 6!!)
    const gildedFrieze = gungbatPart(new THREE.BoxGeometry(0.158, 0.0062, 0.0048), matGildedWood);
    gildedFrieze.position.set(0, 0.060, porticoZ + 0.002);
    g.add(gildedFrieze);

    // Mountain Gate Emerald-Glazed Roof + Wok-Ear Gables + Sekwaan Ceramic Twin-Dragon Ridge!
    g.add(makeJyutsingHallRoof(0.158, 0.064, 0.026, 0.062, gateZ + 0.003));

    // 5. Inner Incense Courtyard & Taller Rear Main Hall ("後進龍母正殿", z = -0.068) + East Double-Eave Hexagonal Pavilion (Photos 1 & 3!)
    const mainZ = -0.068;
    const mainPodium = gungbatPart(new THREE.BoxGeometry(0.172, 0.014, 0.072), matPlinth);
    mainPodium.position.set(0, 0.015, mainZ);
    const mainHall = gungbatPart(new THREE.BoxGeometry(0.164, 0.054, 0.062), matBrick);
    mainHall.position.set(0, 0.049, mainZ);
    const mainGildedFrieze = gungbatPart(new THREE.BoxGeometry(0.166, 0.0062, 0.0048), matGildedWood);
    mainGildedFrieze.position.set(0, 0.074, mainZ + 0.031);
    g.add(mainPodium, mainHall, mainGildedFrieze);
    g.add(makeJyutsingHallRoof(0.166, 0.070, 0.030, 0.076, mainZ));

    // Side enclosing courtyard cloister walls ("東西青磚廊廡") linking Mountain Gate & Main Hall
    for (const side of [-1, 1]) {
      const wingWall = gungbatPart(new THREE.BoxGeometry(0.016, 0.042, 0.056), matBrick);
      wingWall.position.set(side * 0.076, 0.029, -0.032);
      const wingRoof = gungbatPart(new THREE.BoxGeometry(0.020, 0.005, 0.058), matEmeraldGlaze);
      wingRoof.position.set(side * 0.076, 0.052, -0.032);
      g.add(wingWall, wingRoof);
    }

    // East Side Double-Eave Glazed Hexagonal Pavilion ("東側重簷六角琉璃亭", visible at right of Photos 1 & 3!)
    const hexPav = new THREE.Group();
    hexPav.position.set(0.100, 0.008, -0.016);
    const hexBase = gungbatPart(new THREE.CylinderGeometry(0.018, 0.020, 0.006, 6), matPlinth, 20);
    hexBase.position.y = 0.003;
    const hexCols = [];
    for (let i = 0; i < 6; i++) {
      const ha = (i / 6) * Math.PI * 2;
      hexCols.push([[Math.sin(ha) * 0.014, 0.006, Math.cos(ha) * 0.014], [Math.sin(ha) * 0.014, 0.032, Math.cos(ha) * 0.014]]);
    }
    const hexEave1 = gungbatPart(new THREE.ConeGeometry(0.024, 0.012, 6), matOchreGlaze, 18);
    hexEave1.position.y = 0.037;
    const hexNeck = gungbatPart(new THREE.CylinderGeometry(0.011, 0.012, 0.010, 6), matLanternRed, 20);
    hexNeck.position.y = 0.045;
    const hexEave2 = gungbatPart(new THREE.ConeGeometry(0.019, 0.016, 6), matOchreGlaze, 18);
    hexEave2.position.y = 0.056;
    hexPav.add(hexBase, fineLines(hexCols, RED, 0.88), hexEave1, hexNeck, hexEave2);
    g.add(hexPav);

    // Lush Ancient Lingnan Banyan Trees ("五龍護廟古榕") framing Longmu Ancestral Temple
    for (const [tx, tz, sc, mode] of [
      [-0.102, 0.022, 1.04, 'banyan'],
      [-0.098, -0.052, 0.92, 'banyan'],
      [0.098, -0.078, 0.90, 'banyan'],
    ]) {
      const tr = makeGungbatTree(sc, mode);
      tr.position.set(tx, 0, tz);
      g.add(tr);
    }

    const placedLungmou = standTown(g, S.lungmou, -0.14, false);
    placedLungmou.updateMatrixWorld(true);
    smokeSources.push(placedLungmou.localToWorld(new THREE.Vector3(0, 0.028, 0.056)));
  }

  // 湛江霞山「廣州灣法國公使署舊址」（鵝黃色外牆配純白隅石 ＋ 圓弧轉角二層前樓 ＋ 雙白方柱門廊與八字弧形花崗岩大石階 ＋ 屋頂四角小柱方形鐘樓 ＋ 海濱蒲葵樹）
  if (S.legation) {
    const g = new THREE.Group();
    const matFrenchCream = new THREE.MeshToonMaterial({ color: 0xf2e4a6, ...toonOpts });
    const matWhiteQuoin = new THREE.MeshToonMaterial({ color: 0xfaf9f5, ...toonOpts });
    const matOchreBaluster = new THREE.MeshToonMaterial({ color: 0xd9b658, ...toonOpts });
    const matShutter = new THREE.MeshToonMaterial({ color: 0x35241b, ...toonOpts });
    const matGranite = new THREE.MeshToonMaterial({ color: 0x8f99a3, ...toonOpts });

    const baseH = 0.016;
    const f1H = 0.048;
    const f2H = 0.048;
    const totalWallH = f1H + f2H; // 0.096

    // 1. Raised Grey Granite Basement Plinth under longitudinal hall & front wings
    const rearPlinth = gungbatPart(new THREE.BoxGeometry(0.156, baseH, 0.148), matGranite);
    rearPlinth.position.set(0, baseH / 2, -0.016);
    const frontWingPlinth = gungbatPart(new THREE.BoxGeometry(0.188, baseH, 0.056), matGranite);
    frontWingPlinth.position.set(0, baseH / 2, 0.040);
    g.add(rearPlinth, frontWingPlinth);

    // 2. Longitudinal Two-Story Main Rectangular Wing (Photos 3, 5, 6)
    const mainBlock = gungbatPart(new THREE.BoxGeometry(0.150, totalWallH, 0.136), matFrenchCream);
    mainBlock.position.set(0, baseH + totalWallH / 2, -0.018);
    const mainRoof = gungbatPart(new THREE.BoxGeometry(0.154, 0.005, 0.140), matPlinth);
    mainRoof.position.set(0, baseH + totalWallH + 0.0025, -0.018);
    g.add(mainBlock, mainRoof);

    // Side pilasters, louvered shutter windows with white triangular pediments, & cantilevered 2nd-floor side balconies
    const pedTri = new THREE.Shape([
      new THREE.Vector2(-0.011, 0),
      new THREE.Vector2(0.011, 0),
      new THREE.Vector2(0, 0.007),
    ]);
    const sidePedGeo = new THREE.ExtrudeGeometry(pedTri, { depth: 0.003, bevelEnabled: false });

    for (const sideSign of [-1, 1]) {
      const sx = sideSign * 0.0755;
      // White corner & bay pilasters along side elevation
      // the rear one wraps the corner by a millimetre: flush with the north wall, its back shared that wall's plane
      for (const pz of [-0.083, -0.050, -0.018, 0.014]) {
        const pil = gungbatPart(new THREE.BoxGeometry(0.004, totalWallH + 0.002, 0.008), matWhiteQuoin);
        pil.position.set(sx, baseH + totalWallH / 2, pz);
        g.add(pil);
      }
      // Side louvered windows + white triangular pediments on 1F & 2F
      for (const wz of [-0.066, -0.034, -0.002]) {
        for (const wy of [baseH + 0.024, baseH + f1H + 0.024]) {
          const win = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.024, 0.015), matShutter);
          win.position.set(sx, wy, wz);
          const ped = new THREE.Mesh(sidePedGeo, matWhiteQuoin);
          ped.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
          ped.position.set(sx + sideSign * 0.001, wy + 0.013, wz);
          g.add(win, ped);
        }
      }
      // Cantilevered 2nd-floor side balcony with warm ochre balusters (Photos 3, 5, 6)
      const sideBalcSlab = gungbatPart(new THREE.BoxGeometry(0.014, 0.004, 0.058), matWhiteQuoin);
      sideBalcSlab.position.set(sx + sideSign * 0.006, baseH + f1H + 0.001, -0.034);
      const sideBalcRail = gungbatPart(new THREE.BoxGeometry(0.012, 0.008, 0.056), matOchreBaluster);
      sideBalcRail.position.set(sx + sideSign * 0.006, baseH + f1H + 0.007, -0.034);
      g.add(sideBalcSlab, sideBalcRail);

      // Rooftop balustrade along longitudinal sides
      const roofParapet = gungbatPart(new THREE.BoxGeometry(0.005, 0.009, 0.136), matOchreBaluster);
      roofParapet.position.set(sideSign * 0.074, baseH + totalWallH + 0.009, -0.018);
      const roofTopRail = gungbatPart(new THREE.BoxGeometry(0.007, 0.003, 0.138), matWhiteQuoin);
      roofTopRail.position.set(sideSign * 0.074, baseH + totalWallH + 0.0145, -0.018);
      g.add(roofParapet, roofTopRail);
    }

    // 3. Ground-Floor Stepped-Out Front Side Wings + 2nd-Floor Open Balustrade Terraces (Photos 1, 2, 7)
    for (const sideSign of [-1, 1]) {
      const wx = sideSign * 0.074;
      const wing1F = gungbatPart(new THREE.BoxGeometry(0.036, f1H, 0.050), matFrenchCream);
      wing1F.position.set(wx, baseH + f1H / 2, 0.040);
      const quoinOut = gungbatPart(new THREE.BoxGeometry(0.007, f1H + 0.002, 0.007), matWhiteQuoin);
      quoinOut.position.set(sideSign * 0.090, baseH + f1H / 2, 0.063);
      const fWin = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.025, 0.003), matShutter);
      fWin.position.set(wx + sideSign * 0.003, baseH + 0.024, 0.0655);
      const fPed = new THREE.Mesh(sidePedGeo, matWhiteQuoin);
      fPed.position.set(wx + sideSign * 0.003, baseH + 0.038, 0.0645);
      // 2nd-floor terrace balustrade atop 1F wing
      const terRail = gungbatPart(new THREE.BoxGeometry(0.034, 0.009, 0.048), matOchreBaluster);
      terRail.position.set(wx, baseH + f1H + 0.005, 0.040);
      const terCap = gungbatPart(new THREE.BoxGeometry(0.038, 0.003, 0.052), matWhiteQuoin);
      terCap.position.set(wx, baseH + f1H + 0.011, 0.040);
      g.add(wing1F, quoinOut, fWin, fPed, terRail, terCap);
    }

    // 4. Signature Central Two-Story Rounded-Corner Front Pavilion ("正立面兩側圓弧轉角二層主體", Photos 1, 2, 3, 7!)
    const pavH = totalWallH + 0.008; // slightly taller front crown (0.104)
    const drumR = 0.028;
    for (const sideSign of [-1, 1]) {
      const drum = gungbatPart(new THREE.CylinderGeometry(drumR, drumR, pavH, 18), matFrenchCream, 26);
      drum.position.set(sideSign * 0.038, baseH + pavH / 2, 0.052);
      // Curved ochre-and-white rooftop balustrade wrapping around the rounded corners!
      const cBal = gungbatPart(
        new THREE.CylinderGeometry(drumR - 0.001, drumR - 0.001, 0.009, 16, 1, true, sideSign < 0 ? -Math.PI * 0.65 : -Math.PI * 0.05, Math.PI * 0.70),
        matOchreBaluster,
        26,
      );
      cBal.position.set(sideSign * 0.038, baseH + pavH + 0.005, 0.052);
      const cCap = gungbatPart(
        new THREE.CylinderGeometry(drumR + 0.002, drumR + 0.002, 0.003, 16, 1, false, sideSign < 0 ? -Math.PI * 0.65 : -Math.PI * 0.05, Math.PI * 0.70),
        matWhiteQuoin,
        26,
      );
      cCap.position.set(sideSign * 0.038, baseH + pavH + 0.011, 0.052);
      g.add(drum, cBal, cCap);
    }
    const pavCenter = gungbatPart(new THREE.BoxGeometry(0.076, pavH, 0.056), matFrenchCream);
    pavCenter.position.set(0, baseH + pavH / 2, 0.052);
    g.add(pavCenter);

    // Crisp white rusticated quoin pilasters framing the center face & mid/top belt cornices
    for (const qx of [-0.036, 0.036]) {
      for (let q = 0; q < 9; q++) {
        const qBlk = new THREE.Mesh(new THREE.BoxGeometry(0.0085, 0.0085, 0.004), matWhiteQuoin);
        qBlk.position.set(qx, baseH + 0.006 + q * 0.0112, 0.081);
        g.add(qBlk);
      }
    }
    const midBelt = gungbatPart(new THREE.BoxGeometry(0.136, 0.005, 0.060), matWhiteQuoin);
    midBelt.position.set(0, baseH + f1H, 0.052);
    const topCornice = gungbatPart(new THREE.BoxGeometry(0.136, 0.005, 0.060), matWhiteQuoin);
    topCornice.position.set(0, baseH + pavH, 0.052);
    // Front straight rooftop balustrade right below the clock tower
    const frontRoofBal = gungbatPart(new THREE.BoxGeometry(0.074, 0.009, 0.005), matOchreBaluster);
    frontRoofBal.position.set(0, baseH + pavH + 0.005, 0.078);
    const frontRoofCap = gungbatPart(new THREE.BoxGeometry(0.078, 0.003, 0.007), matWhiteQuoin);
    frontRoofCap.position.set(0, baseH + pavH + 0.011, 0.078);
    g.add(midBelt, topCornice, frontRoofBal, frontRoofCap);

    // 3-part dark louvered French doors/windows on 2F & 1F entrance portal
    for (const [wx, ww] of [[-0.020, 0.011], [0, 0.018], [0.020, 0.011]]) {
      const w2 = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.026, 0.003), matShutter);
      w2.position.set(wx, baseH + f1H + 0.024, 0.0805);
      const w1 = new THREE.Mesh(new THREE.BoxGeometry(ww, wx === 0 ? 0.036 : 0.028, 0.003), matShutter);
      w1.position.set(wx, baseH + (wx === 0 ? 0.018 : 0.022), 0.0805);
      g.add(w2, w1);
    }

    // 5. Projecting Square-Pillar Front Porch + 2nd-Floor Ochre-Baluster Balcony (Photos 1, 2, 7)
    const porchZ = 0.100;
    const porchW = 0.076;
    for (const px of [-0.033, 0.033]) {
      const pillar = gungbatPart(new THREE.BoxGeometry(0.0085, f1H + 0.004, 0.0085), matWhiteQuoin);
      pillar.position.set(px, baseH + (f1H + 0.004) / 2, porchZ + 0.014);
      g.add(pillar);
    }
    const porchCeiling = gungbatPart(new THREE.BoxGeometry(porchW, 0.006, 0.038), matWhiteQuoin);
    porchCeiling.position.set(0, baseH + f1H + 0.004, porchZ);
    const porchBal = gungbatPart(new THREE.BoxGeometry(porchW - 0.006, 0.009, 0.034), matOchreBaluster);
    porchBal.position.set(0, baseH + f1H + 0.011, porchZ);
    const porchRail = gungbatPart(new THREE.BoxGeometry(porchW + 0.002, 0.003, 0.038), matWhiteQuoin);
    porchRail.position.set(0, baseH + f1H + 0.017, porchZ);
    for (const px of [-0.035, 0.035]) {
      const post = gungbatPart(new THREE.BoxGeometry(0.007, 0.013, 0.007), matWhiteQuoin);
      post.position.set(px, baseH + f1H + 0.013, porchZ + 0.015);
      g.add(post);
    }
    g.add(porchCeiling, porchBal, porchRail);

    // 6. Flaring Trumpet-Curved Grand Granite Staircase + Sweeping Balustrades ("八字外撇弧形花崗岩大石階", Photos 1 & 7!)
    const STAIR_N = 6;
    for (let s = 0; s < STAIR_N; s++) {
      const t = s / (STAIR_N - 1); // 0 = top at porch, 1 = bottom at courtyard
      const sw = lerp(0.066, 0.108, Math.pow(t, 1.25));
      const sy = lerp(baseH - 0.0015, 0.0015, t);
      const sz = lerp(porchZ + 0.020, porchZ + 0.060, t);
      const step = gungbatPart(new THREE.BoxGeometry(sw, 0.003, 0.009), matGranite);
      step.position.set(0, sy, sz);
      g.add(step);
    }
    // Sweeping flared left & right stair balustrades ending in scrolled stone newel piers
    for (const sideSign of [-1, 1]) {
      const railPts = [];
      for (let k = 0; k <= 6; k++) {
        const t = k / 6;
        const rx = sideSign * lerp(0.034, 0.057, Math.pow(t, 1.35));
        const ry = lerp(baseH + 0.012, 0.012, t);
        const rz = lerp(porchZ + 0.018, porchZ + 0.062, t);
        railPts.push(new THREE.Vector3(rx, ry, rz));
        if (k < 6) {
          const balBlk = new THREE.Mesh(new THREE.BoxGeometry(0.0045, 0.009, 0.007), matOchreBaluster);
          balBlk.position.set(rx, ry - 0.005, rz + 0.003);
          g.add(balBlk);
        }
      }
      const railCurve = new THREE.CatmullRomCurve3(railPts);
      g.add(gungbatPart(new THREE.TubeGeometry(railCurve, 12, 0.0028, 6, false), matWhiteQuoin, 28));
      const newel = gungbatPart(new THREE.CylinderGeometry(0.0055, 0.006, 0.014, 10), matWhiteQuoin, 26);
      newel.position.set(sideSign * 0.058, 0.007, porchZ + 0.063);
      g.add(newel);
    }

    // 7. Signature Rooftop Square Clock Tower + 4 Corner Colonnettes + Circular Clock Dials + Spire!
    const ctBaseY = baseH + pavH + 0.004;
    const ctZ = 0.054;
    const ctW = 0.036;
    const ctH = 0.038;

    const ctPedestal = gungbatPart(new THREE.BoxGeometry(ctW + 0.008, 0.008, ctW + 0.008), matWhiteQuoin);
    ctPedestal.position.set(0, ctBaseY + 0.004, ctZ);
    const ctBody = gungbatPart(new THREE.BoxGeometry(ctW, ctH, ctW), matFrenchCream);
    ctBody.position.set(0, ctBaseY + 0.008 + ctH / 2, ctZ);
    const ctCornice = gungbatPart(new THREE.BoxGeometry(ctW + 0.010, 0.005, ctW + 0.010), matWhiteQuoin);
    ctCornice.position.set(0, ctBaseY + 0.008 + ctH + 0.0025, ctZ);
    g.add(ctPedestal, ctBody, ctCornice);

    // 4 slender white corner colonnettes & pinnacle finials on the clock tower (Photos 1, 2, 6, 7!)
    for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const col = gungbatPart(new THREE.CylinderGeometry(0.0024, 0.0026, ctH + 0.014, 8), matWhiteQuoin, 28);
      col.position.set(cx * (ctW / 2 + 0.002), ctBaseY + 0.008 + ctH / 2 + 0.005, ctZ + cz * (ctW / 2 + 0.002));
      const fin = gungbatPart(new THREE.ConeGeometry(0.0032, 0.008, 6), matWhiteQuoin, 28);
      fin.position.set(cx * (ctW / 2 + 0.002), ctBaseY + 0.008 + ctH + 0.015, ctZ + cz * (ctW / 2 + 0.002));
      g.add(col, fin);
    }

    // Circular Clock Dials + Hands on all 4 faces of the clock tower!
    const dialMat = new THREE.MeshBasicMaterial({ color: 0xeef3f4 });
    const dialRimMat = new THREE.MeshBasicMaterial({ color: 0x465866 });
    const dialY = ctBaseY + 0.008 + ctH * 0.54;
    const handSegs = [];
    for (const [nx, nz, rotY] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) {
      const rim = new THREE.Mesh(new THREE.CircleGeometry(0.0095, 16), dialRimMat);
      rim.position.set(nx * (ctW / 2 + 0.0008), dialY, ctZ + nz * (ctW / 2 + 0.0008));
      rim.rotation.y = rotY;
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.0078, 16), dialMat);
      face.position.set(nx * (ctW / 2 + 0.0012), dialY, ctZ + nz * (ctW / 2 + 0.0012));
      face.rotation.y = rotY;
      g.add(rim, face);
      // 10:10 clock hands!
      const offD = ctW / 2 + 0.0018;
      if (nz !== 0) {
        handSegs.push(
          [[0, dialY, ctZ + nz * offD], [-0.0038, dialY + 0.0032, ctZ + nz * offD]],
          [[0, dialY, ctZ + nz * offD], [0.0046, dialY + 0.0042, ctZ + nz * offD]],
        );
      } else {
        handSegs.push(
          [[nx * offD, dialY, ctZ], [nx * offD, dialY + 0.0032, ctZ - 0.0038]],
          [[nx * offD, dialY, ctZ], [nx * offD, dialY + 0.0042, ctZ + 0.0046]],
        );
      }
    }
    g.add(fineLines(handSegs, INK, 0.92));

    // Curved white bell-dome cap + tall lightning needle spire!
    const capY = ctBaseY + 0.008 + ctH + 0.005;
    const bellCap = gungbatPart(new THREE.SphereGeometry(0.019, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48), matWhiteQuoin, 26);
    bellCap.scale.set(1, 0.78, 1);
    bellCap.position.set(0, capY, ctZ);
    const spire = fineLines([[[0, capY + 0.014, ctZ], [0, capY + 0.036, ctZ]]], INK, 0.92);
    g.add(bellCap, spire);

    standTown(g, S.legation, -0.36, false);

    // The palms that stood round its walls are gone from the model. There were seven: their crowns grew
    // into the building, and four of them stood in the sea, because the building (drawn far larger than
    // life) reaches out over the bay on three sides. The palms of this shore are now the two groves by
    // 湛江 in data/river.ts (tropicalGroves), set apart from the walls and on land.
  }

  // ---- 肇慶端州古城西北高台「披雲樓與宋代青磚古城牆」（嚴格對照實景與館藏比例模型還原：外坡兩級亂毛石護坡擋土牆與青草護坡帶 ＋ 蜿蜒延伸宋代收分青磚古城牆段、凸出梯形馬面敵台、中央高聳包磚石墩台（夾宋明紅磚修補肌理與四道毛石扶壁）、青磚鋪砌城牆馬道、三級圭形階梯雉堞垛口配瞭望方孔、內側女牆、六組四聯紅燈籠燈柱、城頭古鐵炮、青磚值房與城垣古榕 ＋ 麻石須彌座與前後五級踏道 ＋ 宋式通體朱紅木構明三層重簷歇山配十字抱廈與重疊翼角橙金琉璃瓦樓閣：一層副階周匝十六朱紅圓柱、前後歇山抱廈龜頭屋與藍底金框豎匾，二三層平坐紅欄白芯卍字欞格迴廊、重昂斗栱、三層簷下白底黑字『嶺表南來第一州／披雲樓』橫匾及十字山花歇山大屋頂配四角風鐸）
  if (S.peiwan) {
    const g = new THREE.Group();

    // Authentic Zhaoqing Song City Wall & Piyun Tower Material Palette
    const matRubbleLow = new THREE.MeshToonMaterial({ color: 0x887f6e, ...toonOpts });
    const matRubbleUp = new THREE.MeshToonMaterial({ color: 0x787060, ...toonOpts });
    const matCopingStone = new THREE.MeshToonMaterial({ color: 0xb7b0a0, ...toonOpts });
    const matBermGrass = new THREE.MeshToonMaterial({ color: 0x587a48, ...toonOpts });
    const matSungBrick = new THREE.MeshToonMaterial({ map: TEX.brickTex, color: 0x727980, ...toonOpts });
    const matWingBrick = new THREE.MeshToonMaterial({ map: TEX.brickTex, color: 0x687077, ...toonOpts });
    const matMaaminBrick = new THREE.MeshToonMaterial({ map: TEX.brickTex, color: 0x5c646b, ...toonOpts });
    const matRepairBrick = new THREE.MeshToonMaterial({ color: 0xa26652, ...toonOpts });
    const matRampartPave = new THREE.MeshToonMaterial({ color: 0xa6a39b, ...toonOpts });
    const matMerlonBrick = new THREE.MeshToonMaterial({ color: 0x626970, ...toonOpts });
    const matLoopholeDark = new THREE.MeshToonMaterial({ color: 0x22262b, ...toonOpts });
    const matIronCannon = new THREE.MeshToonMaterial({ color: 0x2e3136, ...toonOpts });

    // Song-Style Crimson Timber & Terracotta-Gold Glazed Tile Palette
    const matSeoineiGranite = new THREE.MeshToonMaterial({ color: 0xcbc7bd, ...toonOpts });
    const matStepGranite = new THREE.MeshToonMaterial({ color: 0xb5b1a5, ...toonOpts });
    const matSungCrimson = new THREE.MeshToonMaterial({ color: 0x8e211b, ...toonOpts });
    const matDaugungCrimson = new THREE.MeshToonMaterial({ color: 0x6d1814, ...toonOpts });
    const matHallCrimson = new THREE.MeshToonMaterial({ color: 0x7a1c17, ...toonOpts });
    const matPortalDark = new THREE.MeshToonMaterial({ color: 0x241312, ...toonOpts });
    const matFretWhite = new THREE.MeshToonMaterial({ color: 0xefeae0, ...toonOpts });
    const matPeiwanTile = new THREE.MeshToonMaterial({ map: TEX.goldenTileTex, color: 0xd96b2c, ...toonOpts });
    const matPeiwanRidge = new THREE.MeshToonMaterial({ color: 0xe2823c, ...toonOpts });
    const matBluePlaque = new THREE.MeshToonMaterial({ color: 0x1f5f96, ...toonOpts });
    const matGoldRim = new THREE.MeshToonMaterial({ color: 0xe2b64a, ...toonOpts });
    const matPlaqueFrame = new THREE.MeshToonMaterial({ color: 0x4c1310, ...toonOpts });
    const matWhiteBoard = new THREE.MeshToonMaterial({ color: 0xf3f0e6, ...toonOpts });
    const matLanternRed = new THREE.MeshToonMaterial({ color: 0xd9261c, ...toonOpts });

    // Helper A: 4-sided battered frustum box (inward-sloping Song/Ming masonry or concave tile eave)
    function makeBatteredFrustum(wTop, dTop, wBot, dBot, y0, y1, cx, cz, mat, edgeAngle = 18) {
      const xt = wTop / 2, zt = dTop / 2, xb = wBot / 2, zb = dBot / 2;
      const v = [
        [cx - xb, y0, cz - zb], [cx + xb, y0, cz - zb], [cx + xb, y0, cz + zb], [cx - xb, y0, cz + zb],
        [cx - xt, y1, cz - zt], [cx + xt, y1, cz - zt], [cx + xt, y1, cz + zt], [cx - xt, y1, cz + zt],
      ];
      const quads = [
        [3, 2, 6, 7], // +Z Front
        [2, 1, 5, 6], // +X Right
        [1, 0, 4, 5], // -Z Back
        [0, 3, 7, 4], // -X Left
        [7, 6, 5, 4], // +Y Top
      ];
      const pos = [];
      const uvs = [];
      for (let qi = 0; qi < quads.length; qi++) {
        const [a, b, c, d] = quads[qi];
        for (const [p0, p1, p2] of [[a, b, c], [a, c, d]]) {
          for (const k of [p0, p1, p2]) {
            pos.push(...v[k]);
            if (qi === 4) {
              uvs.push((v[k][0] - cx) * 10, (v[k][2] - cz) * 10);
            } else {
              const alongX = qi === 0 || qi === 2;
              uvs.push((alongX ? v[k][0] : v[k][2]) * 12, (v[k][1] - y0) * 18);
            }
          }
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.computeVertexNormals();
      return gungbatPart(geo, mat, edgeAngle);
    }

    // Helper B: Battered sweeping Song city-wall segment between (x0, z0) and (x1, z1)
    function makeCityWallSegment(x0, z0, x1, z1, thBot, thTop, y0, y1, mat) {
      const dx = x1 - x0, dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      const nx = -dz / len, nz = dx / len; // +Z outward normal when going -X -> +X
      const hb = thBot / 2, ht = thTop / 2;
      const v = [
        [x0 - nx * hb, y0, z0 - nz * hb], // 0: start inner bot
        [x1 - nx * hb, y0, z1 - nz * hb], // 1: end inner bot
        [x1 + nx * hb, y0, z1 + nz * hb], // 2: end outer bot
        [x0 + nx * hb, y0, z0 + nz * hb], // 3: start outer bot
        [x0 - nx * ht, y1, z0 - nz * ht], // 4: start inner top
        [x1 - nx * ht, y1, z1 - nz * ht], // 5: end inner top
        [x1 + nx * ht, y1, z1 + nz * ht], // 6: end outer top
        [x0 + nx * ht, y1, z0 + nz * ht], // 7: start outer top
      ];
      const quads = [
        [3, 2, 6, 7], // Outer battered face
        [1, 0, 4, 5], // Inner battered face
        [0, 3, 7, 4], // Start cap
        [2, 1, 5, 6], // End cap
        [7, 6, 5, 4], // Top deck
      ];
      const pos = [];
      const uvs = [];
      for (let qi = 0; qi < quads.length; qi++) {
        const [a, b, c, d] = quads[qi];
        for (const [p0, p1, p2] of [[a, b, c], [a, c, d]]) {
          for (const k of [p0, p1, p2]) {
            pos.push(...v[k]);
            uvs.push(v[k][0] * 12 + v[k][2] * 6, (v[k][1] - y0) * 18);
          }
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.computeVertexNormals();
      return gungbatPart(geo, mat, 20);
    }

    // Helper C: Authentic Zhaoqing Song/Ming Stepped Crenellated Merlon ("三級階梯式青磚雉堞垛口配瞭望方孔", Photos 4 & 5!)
    function makeSteppedMerlon(x, yBase, z, rotY = 0) {
      const mg = new THREE.Group();
      const low = gungbatPart(new THREE.BoxGeometry(0.0124, 0.0046, 0.0044), matMerlonBrick, 22);
      low.position.y = 0.0023;
      const mid = gungbatPart(new THREE.BoxGeometry(0.0086, 0.0030, 0.0042), matMerlonBrick, 22);
      mid.position.y = 0.0061;
      const cap = gungbatPart(new THREE.BoxGeometry(0.0048, 0.0022, 0.0040), matMerlonBrick, 22);
      cap.position.y = 0.0087;
      // Tiny dark peephole slot proud of the front & back faces (zero coplanar overlap)
      const hole = new THREE.Mesh(new THREE.BoxGeometry(0.0020, 0.0020, 0.0056), matLoopholeDark);
      hole.position.y = 0.0038;
      mg.add(low, mid, cap, hole);
      mg.position.set(x, yBase, z);
      mg.rotation.y = rotY;
      return mg;
    }

    // Helper D: Zhaoqing Rampart 4-Lantern Festive Pole ("城垣四聯紅燈籠燈柱", Photos 1, 3, 4, 5, 9!)
    function makeFourLanternPole(x, yBase, z) {
      const lg = new THREE.Group();
      const poleH = 0.030;
      lg.add(
        fineLines(
          [
            [[0, 0, 0], [0, poleH, 0]],
            [[-0.0056, poleH - 0.0035, 0], [0.0056, poleH - 0.0035, 0]],
          ],
          INK,
          0.86,
        ),
      );
      for (const sx of [-0.0048, 0.0048]) {
        for (const ly of [poleH - 0.0072, poleH - 0.0132]) {
          const lan = new THREE.Mesh(new THREE.SphereGeometry(0.0024, 7, 6), matLanternRed);
          lan.scale.set(1.15, 0.82, 1.15);
          lan.position.set(sx, ly, 0);
          lg.add(lan);
        }
      }
      lg.position.set(x, yBase, z);
      return lg;
    }

    // Helper E: Concave-Flared 4-Sided Song Glazed Roof Skirt + Upturned Flying Corner Ridges & Hanging Bronze Wind-Bells
    function makeSungConcaveSkirt(wTop, dTop, wBot, dBot, h, yBase, cz, withBells = true) {
      const sg = new THREE.Group();
      const wMid = lerp(wTop, wBot, 0.58);
      const dMid = lerp(dTop, dBot, 0.58);
      sg.add(makeBatteredFrustum(wMid, dMid, wBot, dBot, 0, h * 0.42, 0, 0, matPeiwanTile, 16));
      sg.add(makeBatteredFrustum(wTop, dTop, wMid, dMid, h * 0.42, h, 0, 0, matPeiwanTile, 16));

      const bellSegs = [];
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const x0 = sx * (wTop / 2), z0 = sz * (dTop / 2);
          const x1 = sx * (wBot / 2), z1 = sz * (dBot / 2);
          const xTip = sx * (wBot / 2 + 0.0095), zTip = sz * (dBot / 2 + 0.0080);
          const ridgeCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(x0, h + 0.0012, z0),
            new THREE.Vector3(lerp(x0, x1, 0.72), h * 0.25, lerp(z0, z1, 0.72)),
            new THREE.Vector3(x1, 0.0012, z1),
            new THREE.Vector3(xTip, 0.0095, zTip),
          ]);
          sg.add(gungbatPart(new THREE.TubeGeometry(ridgeCurve, 9, 0.0016, 5, false), matPeiwanRidge, 28));
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.0019, 0.0065, 5), matPeiwanRidge);
          horn.position.set(xTip, 0.0122, zTip);
          sg.add(horn);
          if (withBells) {
            bellSegs.push([[xTip * 0.96, 0.0068, zTip * 0.96], [xTip * 0.96, 0.0012, zTip * 0.96]]);
          }
        }
      }
      if (bellSegs.length) sg.add(fineLines(bellSegs, INK, 0.78));
      sg.position.set(0, yBase, cz);
      return sg;
    }

    // Helper F: Song-Style Projecting Gabled Pouhaa ("歇山抱廈／十字山花", Photos 1, 2, 7, 9, 10!)
    // Oriented with ridge along Z (`alongZ = true` for front/rear Pouhaa) or along X (`alongZ = false` for main Hitsaan ridge)
    function makeSungHitsaanGable(spanW, depthL, h, cx, yBase, cz, alongZ = true) {
      const bg = new THREE.Group();
      const sh = new THREE.Shape();
      const hw = spanW * 0.54;
      sh.moveTo(-hw, 0);
      sh.quadraticCurveTo(-hw * 0.44, h * 0.44, 0, h);
      sh.quadraticCurveTo(hw * 0.44, h * 0.44, hw, 0);
      sh.lineTo(hw * 0.84, -0.0032);
      sh.quadraticCurveTo(0, h * 0.74, -hw * 0.84, -0.0032);
      sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: depthL, bevelEnabled: false, curveSegments: 10 });
      geo.translate(0, 0, -depthL / 2);
      if (!alongZ) geo.rotateY(Math.PI / 2);
      bg.add(gungbatPart(geo, matPeiwanTile, 20));

      // Recessed crimson triangular Saanfaa screen ("朱紅懸魚惹草山花板") inset safely inside the gable ends!
      const triSh = new THREE.Shape();
      triSh.moveTo(-hw * 0.68, 0.0008);
      triSh.lineTo(0, h * 0.76);
      triSh.lineTo(hw * 0.68, 0.0008);
      triSh.closePath();
      const triGeo = new THREE.ExtrudeGeometry(triSh, { depth: depthL * 0.82, bevelEnabled: false });
      triGeo.translate(0, 0, -(depthL * 0.82) / 2);
      if (!alongZ) triGeo.rotateY(Math.PI / 2);
      bg.add(gungbatPart(triGeo, matDaugungCrimson, 24));

      // Terracotta-gold ridge beam + Ciman finials at ridge ends
      const rLen = depthL + 0.003;
      const ridgeBox = alongZ
        ? new THREE.BoxGeometry(0.0038, 0.0036, rLen)
        : new THREE.BoxGeometry(rLen, 0.0036, 0.0038);
      const ridge = gungbatPart(ridgeBox, matPeiwanRidge, 22);
      ridge.position.y = h + 0.0018;
      bg.add(ridge);

      for (const s of [-1, 1]) {
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.0021, 0.0062, 5), matPeiwanRidge);
        if (alongZ) {
          fin.position.set(0, h + 0.0046, s * (rLen * 0.46));
          fin.rotation.x = -s * 0.22;
        } else {
          fin.position.set(s * (rLen * 0.46), h + 0.0046, 0);
          fin.rotation.z = s * 0.22;
        }
        bg.add(fin);
      }

      bg.position.set(cx, yBase, cz);
      return bg;
    }

    // Helper G: Song Cantilevered Pengzo Balcony with Crimson Railings & White Swastika-Fretwork Panels ("平坐紅欄白芯卍字欞格", Photos 2, 4, 7!)
    function makeSungPengzoBalcony(w, d, yBase, cz) {
      const pg = new THREE.Group();
      // Supporting dark-crimson Pengzo bracket cushion + wider crimson floor deck
      const cushion = gungbatPart(new THREE.BoxGeometry(w - 0.008, 0.0036, d - 0.008), matDaugungCrimson);
      cushion.position.set(0, yBase + 0.0018, cz);
      const deck = gungbatPart(new THREE.BoxGeometry(w, 0.0030, d), matSungCrimson);
      deck.position.set(0, yBase + 0.0051, cz);
      pg.add(cushion, deck);

      const railBaseY = yBase + 0.0066;
      const railH = 0.0082;
      const hw = w / 2 - 0.0022;
      const hd = d / 2 - 0.0022;

      // Top crimson handrail bars along all 4 sides
      for (const sz of [-1, 1]) {
        const barZ = gungbatPart(new THREE.BoxGeometry(w - 0.002, 0.0018, 0.0022), matSungCrimson);
        barZ.position.set(0, railBaseY + railH, cz + sz * hd);
        // White fretwork strip recessed by 0.0014 inside the rail plane so zero coplanar faces!
        const whitePanelZ = gungbatPart(new THREE.BoxGeometry(w - 0.012, 0.0044, 0.0014), matFretWhite);
        whitePanelZ.position.set(0, railBaseY + 0.0034, cz + sz * (hd - 0.0016));
        pg.add(barZ, whitePanelZ);
      }
      for (const sx of [-1, 1]) {
        const barX = gungbatPart(new THREE.BoxGeometry(0.0022, 0.0018, d - 0.006), matSungCrimson);
        barX.position.set(sx * hw, railBaseY + railH, cz);
        const whitePanelX = gungbatPart(new THREE.BoxGeometry(0.0014, 0.0044, d - 0.012), matFretWhite);
        whitePanelX.position.set(sx * (hw - 0.0016), railBaseY + 0.0034, cz);
        pg.add(barX, whitePanelX);
      }

      // Corner & bay crimson望柱 (baluster posts)
      const nPostsX = 5;
      for (let i = 0; i < nPostsX; i++) {
        const px = lerp(-hw, hw, i / (nPostsX - 1));
        for (const sz of [-1, 1]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.0024, railH + 0.0032, 0.0026), matSungCrimson);
          post.position.set(px, railBaseY + (railH + 0.0032) / 2, cz + sz * hd);
          pg.add(post);
        }
      }
      for (const pz of [-hd * 0.34, hd * 0.34]) {
        for (const sx of [-1, 1]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.0026, railH + 0.0032, 0.0024), matSungCrimson);
          post.position.set(sx * hw, railBaseY + (railH + 0.0032) / 2, cz + pz);
          pg.add(post);
        }
      }
      return pg;
    }

    // =========================================================================
    // 1. TWO-TIER STEPPED RUBBLE-STONE RETAINING TERRACES ("外坡腳兩級毛石護坡擋土牆", Photos 1 & 3!)
    // =========================================================================
    g.add(makeBatteredFrustum(0.268, 0.024, 0.278, 0.028, 0.000, 0.0125, 0, 0.056, matRubbleLow, 20));
    const cope1 = gungbatPart(new THREE.BoxGeometry(0.270, 0.0018, 0.025), matCopingStone);
    cope1.position.set(0, 0.0134, 0.056);
    const grass1 = gungbatPart(new THREE.BoxGeometry(0.252, 0.0014, 0.014), matBermGrass);
    grass1.position.set(0, 0.0150, 0.058);
    g.add(cope1, grass1);

    g.add(makeBatteredFrustum(0.208, 0.022, 0.218, 0.026, 0.0125, 0.0255, 0, 0.039, matRubbleUp, 20));
    const cope2 = gungbatPart(new THREE.BoxGeometry(0.210, 0.0018, 0.023), matCopingStone);
    cope2.position.set(0, 0.0264, 0.039);
    const grass2 = gungbatPart(new THREE.BoxGeometry(0.194, 0.0014, 0.012), matBermGrass);
    grass2.position.set(0, 0.0280, 0.041);
    g.add(cope2, grass2);

    // Polygonal rubble-stone mortar lines across both retaining walls (Photos 1 & 3)
    const rubbleJoints = [];
    for (let rx = -0.124; rx <= 0.125; rx += 0.016) {
      rubbleJoints.push(
        [[rx, 0.002, 0.0706], [rx + 0.004, 0.012, 0.0686]],
        [[rx - 0.006, 0.0065, 0.0696], [rx + 0.008, 0.0072, 0.0695]],
      );
      if (Math.abs(rx) <= 0.096) {
        rubbleJoints.push(
          [[rx, 0.014, 0.0526], [rx - 0.003, 0.025, 0.0506]],
          [[rx - 0.005, 0.0195, 0.0516], [rx + 0.007, 0.0202, 0.0515]],
        );
      }
    }
    g.add(fineLines(rubbleJoints, 0x4b463d, 0.46));

    // =========================================================================
    // 2. SWEEPING ZHAOQING SONG CITY WALL ("宋代收分青磚古城牆段 ＋ 中央墩台 ＋ 馬面敵台 ＋ 馬道雉堞", Photos 1–9!)
    // =========================================================================
    const basCz = -0.008;
    const yBastionTop = 0.0560;
    // Central high battered bastion platform under Piyun Tower
    g.add(makeBatteredFrustum(0.144, 0.084, 0.162, 0.100, 0.000, yBastionTop, 0, basCz, matSungBrick, 18));

    // 4 Battered stone buttress ribs + warm Song/Ming red-brick repair patch on front bastion wall (Photos 1 & 3!)
    for (const bx of [-0.052, -0.022, 0.018, 0.048]) {
      g.add(makeBatteredFrustum(0.0065, 0.0045, 0.0105, 0.0075, 0.026, 0.0535, bx, 0.0365, matRubbleUp, 20));
    }
    const redPatch = makeBatteredFrustum(0.034, 0.0035, 0.036, 0.0055, 0.030, 0.0525, 0.002, 0.0362, matRepairBrick, 22);
    const basStringcourse = gungbatPart(new THREE.BoxGeometry(0.147, 0.0022, 0.087), matCopingStone);
    basStringcourse.position.set(0, yBastionTop - 0.0010, basCz);
    const basDeckPave = gungbatPart(new THREE.BoxGeometry(0.140, 0.0020, 0.080), matRampartPave);
    basDeckPave.position.set(0, yBastionTop + 0.0010, basCz);
    g.add(redPatch, basStringcourse, basDeckPave);

    // Left (-X) & Right (+X) Sweeping Song City-Wall Rampart Wings (extending wide across Duanzhou, gently curving backward at the ends!)
    const yWingIn = 0.0495;
    const yWingOut = 0.0465;
    for (const side of [-1, 1]) {
      // Inner rampart wing adjoining the central bastion (|x|: 0.068 -> 0.128)
      const xA = side * 0.068, zA = -0.010;
      const xB = side * 0.128, zB = -0.015;
      if (side < 0) {
        g.add(makeCityWallSegment(xB, zB, xA, zA, 0.052, 0.040, 0.000, yWingIn, matWingBrick));
      } else {
        g.add(makeCityWallSegment(xA, zA, xB, zB, 0.052, 0.040, 0.000, yWingIn, matWingBrick));
      }

      // Outer angled rampart wing wrapping the Duanzhou NW bend (|x|: 0.124 -> 0.178)
      const xC = side * 0.124, zC = -0.0148;
      const xD = side * 0.178, zD = -0.031;
      if (side < 0) {
        g.add(makeCityWallSegment(xD, zD, xC, zC, 0.048, 0.037, 0.000, yWingOut, matSungBrick));
      } else {
        g.add(makeCityWallSegment(xC, zC, xD, zD, 0.048, 0.037, 0.000, yWingOut, matSungBrick));
      }

      // Protruding battered trapezoidal Maamin buttress turret ("城牆馬面敵台", Photos 5, 7, 8!)
      g.add(makeBatteredFrustum(0.022, 0.014, 0.028, 0.020, 0.000, yWingIn - 0.0015, side * 0.112, 0.009, matMaaminBrick, 18));
      // Inner-wall battered brick buttress (Photo 7!)
      g.add(makeBatteredFrustum(0.018, 0.010, 0.023, 0.015, 0.000, yWingIn - 0.0025, side * 0.098, -0.033, matMaaminBrick, 18));

      // Paved grey-brick Maadou rampart walk ("城牆馬道", Photo 9!) + 3 stone steps up onto central bastion
      const paveIn = gungbatPart(new THREE.BoxGeometry(0.054, 0.0016, 0.033), matRampartPave);
      paveIn.position.set(side * 0.099, yWingIn + 0.0008, -0.0125);
      paveIn.rotation.y = side * 0.083;
      const paveOut = gungbatPart(new THREE.BoxGeometry(0.050, 0.0016, 0.030), matRampartPave);
      paveOut.position.set(side * 0.152, yWingOut + 0.0008, -0.0232);
      paveOut.rotation.y = side * 0.29;
      g.add(paveIn, paveOut);

      for (let st = 0; st < 3; st++) {
        const step = gungbatPart(new THREE.BoxGeometry(0.0042, 0.0022, 0.026), matStepGranite);
        step.position.set(side * (0.075 - st * 0.0038), yWingIn + 0.0020 + st * 0.0022, -0.011);
        g.add(step);
      }

      // Inner low grey-brick parapet ("內側女牆", Photo 7!) along the -Z side of each wing
      const inPar1 = gungbatPart(new THREE.BoxGeometry(0.054, 0.0068, 0.0038), matMerlonBrick);
      inPar1.position.set(side * 0.099, yWingIn + 0.0034, -0.030);
      inPar1.rotation.y = side * 0.083;
      const inPar2 = gungbatPart(new THREE.BoxGeometry(0.052, 0.0068, 0.0038), matMerlonBrick);
      inPar2.position.set(side * 0.152, yWingOut + 0.0034, -0.039);
      inPar2.rotation.y = side * 0.29;
      g.add(inPar1, inPar2);

      // Outer Stepped Song/Ming Merlons ("圭形階梯雉堞垛口", Photos 4 & 5!) along the rampart wings
      for (let m = 0; m < 3; m++) {
        const u = (m + 0.5) / 3;
        const mx = lerp(side * 0.076, side * 0.122, u);
        const mz = lerp(0.007, 0.003, u);
        g.add(makeSteppedMerlon(mx, yWingIn, mz, side * 0.083));
      }
      for (let m = 0; m < 3; m++) {
        const u = (m + 0.5) / 3;
        const mx = lerp(side * 0.132, side * 0.173, u);
        const mz = lerp(0.001, -0.013, u);
        g.add(makeSteppedMerlon(mx, yWingOut, mz, side * 0.29));
      }
    }

    // Stepped Merlons along the front (+Z) & rear (-Z) parapets of the Central Bastion
    const yDeck = yBastionTop + 0.0020; // 0.0580
    for (let m = 0; m < 8; m++) {
      const mx = lerp(-0.063, 0.063, m / 7);
      g.add(makeSteppedMerlon(mx, yBastionTop, basCz + 0.0395, 0));
      if (Math.abs(mx) > 0.022) {
        g.add(makeSteppedMerlon(mx, yBastionTop, basCz - 0.0395, 0));
      }
    }

    // 6 Festive 4-Lantern Poles lining the Zhaoqing Song City Wall (Photos 1, 3, 4, 5, 9!)
    for (const [lx, ly, lz] of [
      [-0.148, yWingOut + 0.0016, -0.012],
      [-0.102, yWingIn + 0.0016, 0.002],
      [-0.058, yDeck, 0.025],
      [0.058, yDeck, 0.025],
      [0.102, yWingIn + 0.0016, 0.002],
      [0.148, yWingOut + 0.0016, -0.012],
    ]) {
      g.add(makeFourLanternPole(lx, ly, lz));
    }

    // Antique Cast-Iron Rampart Cannon on Stone Pedestal ("城頭古鐵炮", Photo 9 left!)
    const canBase = gungbatPart(new THREE.BoxGeometry(0.012, 0.0045, 0.0085), matStepGranite);
    canBase.position.set(-0.060, yDeck + 0.0023, 0.012);
    const canBarrel = gungbatPart(new THREE.CylinderGeometry(0.0018, 0.0028, 0.016, 8), matIronCannon, 26);
    canBarrel.rotation.x = Math.PI * 0.43;
    canBarrel.rotation.z = 0.18;
    canBarrel.position.set(-0.060, yDeck + 0.0062, 0.014);
    g.add(canBase, canBarrel);

    // Small Crenelated Grey-Brick Rampart Guardhouse ("城上青磚值房配紅框拱窗", Photo 9 right!)
    const ghX = 0.098, ghZ = -0.020, ghY = yWingIn + 0.0016;
    const ghBody = gungbatPart(new THREE.BoxGeometry(0.026, 0.016, 0.014), matSungBrick);
    ghBody.position.set(ghX, ghY + 0.0080, ghZ);
    const ghCope = gungbatPart(new THREE.BoxGeometry(0.0276, 0.0022, 0.0156), matMerlonBrick);
    ghCope.position.set(ghX, ghY + 0.0171, ghZ);
    g.add(ghBody, ghCope);
    for (const wx of [-0.006, 0.006]) {
      const ghWin = new THREE.Mesh(new THREE.BoxGeometry(0.0044, 0.0066, 0.0016), matSungCrimson);
      ghWin.position.set(ghX + wx, ghY + 0.0078, ghZ + 0.0079);
      g.add(ghWin);
    }

    // =========================================================================
    // 3. THREE-STOREY SONG-STYLE CRIMSON PIYUN TOWER ("三層朱紅木構重簷歇山配十字抱廈披雲樓", Photos 1, 2, 3, 4, 7, 9, 10!)
    // =========================================================================
    const twCz = basCz - 0.002; // -0.010

    // 3A. Light-Grey Granite Seoinei Plinth ("淺灰麻石須彌台基") + Front & Rear 5-Step Granite Staircases ("麻石踏道", Photo 2!)
    const seoineiH = 0.0105;
    const seoineiLow = gungbatPart(new THREE.BoxGeometry(0.114, 0.0034, 0.074), matSeoineiGranite);
    seoineiLow.position.set(0, yDeck + 0.0017, twCz);
    const seoineiWaist = gungbatPart(new THREE.BoxGeometry(0.109, 0.0036, 0.069), matStepGranite);
    seoineiWaist.position.set(0, yDeck + 0.0052, twCz);
    const seoineiCap = gungbatPart(new THREE.BoxGeometry(0.115, 0.0035, 0.075), matSeoineiGranite);
    seoineiCap.position.set(0, yDeck + 0.0088, twCz);
    g.add(seoineiLow, seoineiWaist, seoineiCap);

    for (const sz of [-1, 1]) {
      for (let st = 0; st < 4; st++) {
        const stD = 0.011 - st * 0.0022;
        const step = gungbatPart(new THREE.BoxGeometry(0.024, 0.0024, stD), matStepGranite);
        step.position.set(0, yDeck + 0.0012 + st * 0.0024, twCz + sz * (0.0375 + stD * 0.5));
        g.add(step);
      }
      for (const sx of [-1, 1]) {
        const cheek = gungbatPart(new THREE.BoxGeometry(0.0030, 0.0042, 0.012), matSeoineiGranite);
        cheek.position.set(sx * 0.0138, yDeck + 0.0048, twCz + sz * 0.042);
        cheek.rotation.x = sz * 0.42;
        g.add(cheek);
      }
    }

    // 3B. 1st Storey: 16 Round Song-Crimson Columns ("副階周匝朱紅圓柱"), Crimson Lattice Doors, Massive Song Daugung & Compound Pouhaa Eaves!
    const y1 = yDeck + seoineiH; // 0.0685
    const h1 = 0.0340;
    const hall1 = gungbatPart(new THREE.BoxGeometry(0.074, h1 - 0.004, 0.046), matHallCrimson);
    hall1.position.set(0, y1 + (h1 - 0.004) / 2, twCz);
    g.add(hall1);

    // Recessed dark central portal on +Z & -Z + lattice mullion ink hairlines on side bays (Photo 2!)
    const door1Mullions = [];
    for (const sz of [-1, 1]) {
      const portal = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.021, 0.0018), matPortalDark);
      portal.position.set(0, y1 + 0.0108, twCz + sz * (0.023 + 0.0011));
      g.add(portal);
      for (const bx of [-0.022, 0.022]) {
        for (const dx of [-0.004, 0, 0.004]) {
          door1Mullions.push([
            [bx + dx, y1 + 0.002, twCz + sz * 0.0242],
            [bx + dx, y1 + 0.024, twCz + sz * 0.0242],
          ]);
        }
      }
    }
    g.add(fineLines(door1Mullions, INK, 0.58));

    // Perimeter ring of 16 crimson round columns on pale stone drum bases
    const col1Xs = [-0.046, -0.027, -0.009, 0.009, 0.027, 0.046];
    const col1Zs = [-0.029, -0.010, 0.010, 0.029];
    for (let ix = 0; ix < col1Xs.length; ix++) {
      for (let iz = 0; iz < col1Zs.length; iz++) {
        if (ix > 0 && ix < col1Xs.length - 1 && iz > 0 && iz < col1Zs.length - 1) continue;
        const cx = col1Xs[ix], cz = twCz + col1Zs[iz];
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0034, 0.0034, 8), matSeoineiGranite);
        drum.position.set(cx, y1 + 0.0017, cz);
        const col = gungbatPart(new THREE.CylinderGeometry(0.0022, 0.0024, h1 - 0.007, 8), matSungCrimson, 28);
        col.position.set(cx, y1 + 0.0034 + (h1 - 0.007) / 2, cz);
        g.add(drum, col);
      }
    }

    // Layered Song crimson architrave & projecting Daugung brackets ("宋式重昂七踩朱紅斗栱", Photo 2!)
    const arch1 = gungbatPart(new THREE.BoxGeometry(0.098, 0.0042, 0.064), matSungCrimson);
    arch1.position.set(0, y1 + h1 - 0.0048, twCz);
    const dau1Core = gungbatPart(new THREE.BoxGeometry(0.104, 0.0046, 0.070), matDaugungCrimson);
    dau1Core.position.set(0, y1 + h1 - 0.0002, twCz);
    g.add(arch1, dau1Core);
    for (let bx = -0.045; bx <= 0.0451; bx += 0.01125) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.0032, 0.0042, 0.076), matSungCrimson);
      arm.position.set(bx, y1 + h1 + 0.0006, twCz);
      g.add(arm);
    }

    // 1F Compound Terracotta-Gold Roof: Flanking Double Corner Wing Eaves ("四角重疊翼角子簷") + Main Skirt + Front/Rear Gabled Pouhaa ("前後歇山抱廈龜頭屋", Photos 2 & 10!)
    const yRoof1 = y1 + h1 + 0.0015; // 0.1040
    for (const sx of [-1, 1]) {
      const subWing = new THREE.Group();
      subWing.position.set(sx * 0.025, 0, 0);
      subWing.add(makeSungConcaveSkirt(0.042, 0.044, 0.088, 0.078, 0.0105, yRoof1 - 0.0042, twCz, true));
      g.add(subWing);
    }
    g.add(makeSungConcaveSkirt(0.082, 0.052, 0.124, 0.086, 0.0145, yRoof1, twCz, true));

    // Front (+Z) & Rear (-Z) 1F Projecting Gabled Pouhaa + Iconic Vertical Blue Gold-Rimmed Plaque ("藍底金框豎匾", Photos 2, 7, 9!)
    for (const sz of [-1, 1]) {
      g.add(makeSungHitsaanGable(0.044, 0.024, 0.0135, 0, yRoof1 + 0.0022, twCz + sz * 0.036, true));
      const bRim = gungbatPart(new THREE.BoxGeometry(0.0074, 0.0094, 0.0018), matGoldRim, 24);
      bRim.position.set(0, yRoof1 - 0.0028, twCz + sz * 0.0425);
      const bFace = new THREE.Mesh(new THREE.BoxGeometry(0.0052, 0.0072, 0.0014), matBluePlaque);
      bFace.position.set(0, yRoof1 - 0.0028, twCz + sz * 0.0436);
      g.add(bRim, bFace);
    }

    // 3C. 2nd Storey: Pengzo Crimson-and-White-Fretwork Balcony + Set-Back Crimson Hall + Compound 2F Song Eaves!
    const y2 = yRoof1 + 0.0135; // 0.1175
    const h2 = 0.0285;
    g.add(makeSungPengzoBalcony(0.088, 0.058, y2, twCz));

    const hall2 = gungbatPart(new THREE.BoxGeometry(0.066, h2 - 0.006, 0.042), matHallCrimson);
    hall2.position.set(0, y2 + 0.005 + (h2 - 0.006) / 2, twCz);
    const dau2Core = gungbatPart(new THREE.BoxGeometry(0.078, 0.0044, 0.052), matDaugungCrimson);
    dau2Core.position.set(0, y2 + h2, twCz);
    g.add(hall2, dau2Core);

    for (const cx of [-0.031, -0.011, 0.011, 0.031]) {
      for (const sz of [-1, 1]) {
        const col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0019, 0.0021, h2 - 0.008, 8), matSungCrimson);
        col2.position.set(cx, y2 + 0.006 + (h2 - 0.008) / 2, twCz + sz * 0.0222);
        g.add(col2);
      }
      const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.0028, 0.0038, 0.058), matSungCrimson);
      arm2.position.set(cx, y2 + h2 + 0.0006, twCz);
      g.add(arm2);
    }

    const yRoof2 = y2 + h2 + 0.0015; // 0.1475
    for (const sx of [-1, 1]) {
      const subWing2 = new THREE.Group();
      subWing2.position.set(sx * 0.020, 0, 0);
      subWing2.add(makeSungConcaveSkirt(0.036, 0.036, 0.076, 0.066, 0.0095, yRoof2 - 0.0036, twCz, true));
      g.add(subWing2);
    }
    g.add(makeSungConcaveSkirt(0.068, 0.044, 0.110, 0.076, 0.0135, yRoof2, twCz, true));
    for (const sz of [-1, 1]) {
      g.add(makeSungHitsaanGable(0.034, 0.018, 0.0098, 0, yRoof2 + 0.0024, twCz + sz * 0.030, true));
    }

    // 3D. 3rd Storey: Upper Pengzo Balcony + White Horizontal Plaques ("嶺表南來第一州" / "披雲樓") + Diagonal Flying Rafters + Cruciform Hitsaan Crown!
    const y3 = yRoof2 + 0.0125; // 0.1600
    const h3 = 0.0270;
    g.add(makeSungPengzoBalcony(0.074, 0.048, y3, twCz));

    const hall3 = gungbatPart(new THREE.BoxGeometry(0.056, h3 - 0.005, 0.036), matHallCrimson);
    hall3.position.set(0, y3 + 0.005 + (h3 - 0.005) / 2, twCz);
    const dau3Core = gungbatPart(new THREE.BoxGeometry(0.066, 0.0044, 0.044), matDaugungCrimson);
    dau3Core.position.set(0, y3 + h3, twCz);
    g.add(hall3, dau3Core);

    for (const cx of [-0.026, -0.009, 0.009, 0.026]) {
      for (const sz of [-1, 1]) {
        const col3 = new THREE.Mesh(new THREE.CylinderGeometry(0.0017, 0.0019, h3 - 0.008, 8), matSungCrimson);
        col3.position.set(cx, y3 + 0.006 + (h3 - 0.008) / 2, twCz + sz * 0.0192);
        g.add(col3);
      }
    }

    // Radiating Song corner flying rafters ("翼角飛椽／陽馬", clearly visible under 3F eaves in Photos 2 & 3!)
    const rafterSegs = [];
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          const t = k / 2;
          rafterSegs.push([
            [sx * (0.026 - t * 0.006), y3 + h3 - 0.002, twCz + sz * (0.016 + t * 0.004)],
            [sx * (0.046 - t * 0.008), y3 + h3 + 0.003, twCz + sz * (0.030 + t * 0.005)],
          ]);
        }
      }
    }
    g.add(fineLines(rafterSegs, 0x6e1915, 0.86));

    // Famous White Horizontal Plaques under the 3F eaves ("嶺表南來第一州" & "披雲樓", Photos 2, 7, 9, 10!)
    const plaqueGlyphs = [];
    for (const sz of [-1, 1]) {
      const pFrame = gungbatPart(new THREE.BoxGeometry(0.024, 0.0068, 0.0018), matPlaqueFrame, 24);
      pFrame.position.set(0, y3 + h3 - 0.0048, twCz + sz * 0.0216);
      const pBoard = new THREE.Mesh(new THREE.BoxGeometry(0.021, 0.0048, 0.0014), matWhiteBoard);
      pBoard.position.set(0, y3 + h3 - 0.0048, twCz + sz * 0.0228);
      g.add(pFrame, pBoard);

      const nChars = sz > 0 ? 7 : 3;
      for (let c = 0; c < nChars; c++) {
        const gx = lerp(-0.0082, 0.0082, nChars === 1 ? 0.5 : c / (nChars - 1));
        plaqueGlyphs.push([
          [gx, y3 + h3 - 0.0062, twCz + sz * 0.0238],
          [gx, y3 + h3 - 0.0034, twCz + sz * 0.0238],
        ]);
      }
    }
    g.add(fineLines(plaqueGlyphs, INK, 0.90));

    // 3F Grand Song Hitsaan Roof + Front & Rear Cross-Gables ("宋式重簷歇山頂配前後十字山花", Photos 1, 2, 4, 7, 9, 10!)
    const yRoof3 = y3 + h3 + 0.0015; // 0.1885
    g.add(makeSungConcaveSkirt(0.058, 0.034, 0.104, 0.072, 0.0145, yRoof3, twCz, true));
    // Main E-W Hitsaan Gable Roof
    g.add(makeSungHitsaanGable(0.038, 0.062, 0.0165, 0, yRoof3 + 0.0128, twCz, false));
    // Front (+Z) & Rear (-Z) Intersecting Central Cross-Gables (set 0.0012 lower so ridges & faces never share a plane!)
    for (const sz of [-1, 1]) {
      g.add(makeSungHitsaanGable(0.032, 0.020, 0.0142, 0, yRoof3 + 0.0116, twCz + sz * 0.016, true));
    }

    // Central Golden-Terracotta Spire Finial + Twin Lightning Rods (Photos 1, 2, 7!)
    const topY = yRoof3 + 0.0295;
    const spirePearl = gungbatPart(new THREE.ConeGeometry(0.0024, 0.0068, 6), matGoldRim, 22);
    spirePearl.position.set(0, topY + 0.0040, twCz);
    g.add(
      spirePearl,
      fineLines(
        [
          [[0, topY + 0.006, twCz], [0, topY + 0.016, twCz]],
          [[-0.030, topY, twCz], [-0.030, topY + 0.012, twCz]],
          [[0.030, topY, twCz], [0.030, topY + 0.012, twCz]],
        ],
        INK,
        0.82,
      ),
    );

    // =========================================================================
    // 4. LUSH ANCIENT BANYAN TREES ALONG THE INNER SONG CITY WALL ("城垣古榕", Photos 4, 7, 9!)
    // =========================================================================
    for (const [tx, tz, sc, rot] of [
      [0.082, -0.062, 1.04, 0.4],
      [-0.086, -0.058, 0.94, -0.6],
      [0.156, -0.058, 0.84, 1.2],
    ]) {
      const tr = makeGungbatTree(sc, 'banyan');
      tr.position.set(tx, 0, tz);
      tr.rotation.y = rot;
      g.add(tr);
    }

    standTown(g, S.peiwan, -0.16, false);
  }
}
