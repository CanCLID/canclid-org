// @ts-nocheck
// 遂溪醒獅: a troupe of three southern lions dancing to the drum on the Leizhou Peninsula.
//
// 獅舞（廣東醒獅）is on the first national list of intangible cultural heritage (2006, item Ⅲ-5), and
// 遂溪縣 is one of the three places in Guangdong that it was entered for (中國非物質文化遺產網,
// ihchina.cn/project_details/12871). What is drawn here is the dance on the ground (地獅) as a village
// troupe does it at a festival: two dancers to a lion, the drum, the cymbals, the 大頭佛 with his palm
// fan leading the lions on, and a 青 hung from a bamboo for the lion to rear up to (採青).
//
// The three lions go round the drum one behind another, led by the 大頭佛, and stop together at three
// stations a third of the round apart. At the first hangs the 青: the lion that has come to it turns out
// and rears up to it (企膊採青); the lion at the second goes down low and blinks (伏低、眨眼); the one at
// the third sits up and shakes its mane (抖毛). Then all walk on, so each lion takes each turn.
//
// Behind them, to the north, stands a row of 梅花樁: five poles, the tallest in the middle. 遂溪's troupes
// are known for the lion on the poles (樁獅; the two clips the page's owner sent are of 遂溪龍灣's). A
// fourth lion works them from end to end and back without coming down: a gathering and a leap over a
// pole (飛躍), up on its hind dancer on the tallest (企膊), a look down over the edge (探), a step down
// the far side, and a jump that turns it about on the last two poles (轉身) to come back.
//
// Each lion is a small rig of rigid parts, every one of them a `dynamic` part of the wash (scene/wash.ts):
//   root (where it stands, which way it faces, a hop)
//   ├─ the tail dancer's two legs
//   └─ torso: the cloth, turning about the tail dancer's waist (this is what rears up: 企膊)
//      ├─ the head dancer's two legs
//      ├─ tail
//      └─ head ── jaw, eyelids
// A lion is washed on its own, so that its stains travel with it; the drum, the players and the bamboo
// are one washed group that the lions are then added to.
import * as THREE from 'three';
import { RED, clamp, smooth, lerp, fineLines } from '../constants';

const BEAT = 2.3; // beats of the drum in a second
const LEG = 7.4; // seconds from one station to the next: 3.8 walking, the rest at the station
const RING = 0.09; // radius of the round the lions walk, the drum in the middle
const FIRST = Math.PI * 0.75; // where on the round the 青 hangs (x east, z south: this is the south-west)
const STEP = (Math.PI * 2) / 3;
const HIP = 0.024; // height of a dancer's waist
const SHOULDER = 0.054; // from the tail dancer's waist to the head dancer's
// The cloth (獅被): half length, half height, half width.
const BL = 0.039;
const BH = 0.0135;
const BW = 0.0155;
const TAU = Math.PI * 2;
// 抖毛: how fast the mane is shaken, in radians a second (2.4 shakes). It was 45 at first, seven shakes a
// second, and read as a fit, not a shake.
const SHAKE = 15;

// 梅花樁: five poles in a row from west to east, north of the round. Their tops are exactly one lion apart
// (SHOULDER, from one dancer's feet to the other's), so a lion stands with a dancer on each of two
// neighbours. Where the row stands was settled by three things: north-west of the drum is the head of
// 安鋪港 (an arc of seven poles round the north side had two of them in the water); the story's camera
// looks north-west, so a row that runs north-east is seen end on; and whatever stands east of the drum is
// behind the name of 湛江. There is no room at either end for the lion to come down and turn on the ground.
// All of that was settled for a view that looks north-west. That view is now the opening view of 「輸入法」
// (it was the second view of 「粵拼」 when the row was laid out, was dropped, and came back at the user's word):
// from there the row is seen as it was meant to be. The second view of 「粵拼」 now looks east-north-east
// (N68.5°E) and sees the same row about 22 degrees off end on; no turn of the whole troupe about its spot
// suits both views and keeps the row on land and clear of 湛江 (searched against landPolys).
const POLE_H = [0.02, 0.04, 0.058, 0.04, 0.02];
const POLE_LAST = POLE_H.length - 1;
const POLE_Z = -0.185; // north of the drum (z is south), clear of the lions on the round
const POLE_X = [0];
for (let k = 1; k < POLE_H.length; k++) {
  const dh = POLE_H[k] - POLE_H[k - 1];
  POLE_X.push(POLE_X[k - 1] + Math.sqrt(SHOULDER * SHOULDER - dh * dh));
}
{
  const shift = 0.1 - POLE_X[2]; // the tallest pole a little east of the drum's meridian
  for (let k = 0; k < POLE_X.length; k++) POLE_X[k] += shift;
}
// One pass along the poles, in seconds from its start. It begins with the jump that turns the lion about.
const PASS = 9.2;
const TURN_FROM = 0.3;
const TURN_TO = 1.2;
const HOPS = [
  // [take-off, landing, from pole, to pole (of the tail dancer, counted the way the lion is going), height of the hop]
  [2.2, 3.1, 0, 2, 0.03], // 飛躍: over a pole, the tail dancer on to the tallest
  [8.25, 8.85, 2, 3, 0.012],
];
const POLE_T0 = 5; // time 0 (the still scene) finds the lion up on the tallest pole

// A point of the cloth in the torso's frame, from a point of the unit sphere: the back rises towards the
// head and sags between the two dancers, the belly is shallow and the hem flares.
function clothAt(nx, ny, nz, puff = 1) {
  const up = Math.max(0, ny);
  const dn = Math.max(0, -ny);
  return [
    SHOULDER / 2 + nx * BL,
    0.005 + (up * BH - dn * BH * 0.85) * puff + 0.0045 * nx - 0.003 * (1 - nx * nx) * up,
    nz * BW * (1 + 0.14 * dn) * puff,
  ];
}

const turnTo = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

export function buildSingsiTroupe(ctx) {
  const { S, toonOpts, matPlinth, matTimber, gungbatPart, standTown, lingnaamWash } = ctx;
  if (!S.singsi) return { updateSingsi() {} };

  const toon = (color) => new THREE.MeshToonMaterial({ color, ...toonOpts });
  const flat = (color) => new THREE.MeshBasicMaterial({ color });
  const put = (geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    return m;
  };
  const tube = (pts, r, closed = false) =>
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), closed),
      Math.max(8, pts.length * 3),
      r,
      5,
      closed,
    );

  const matFur = toon(0xf3f0e6); // 白毛：留白，暗面罩淡墨
  const matEye = flat(0xfbfaf5);
  const matInk = flat(0x14181f);
  const matMouth = toon(0xa8241b);
  const matSkin = toon(0xe9cfae);
  const matDark = toon(0x2b2f38);

  // ---- One lion ------------------------------------------------------------------------------------
  // Shared between the three: everything that does not depend on the colour of the coat.
  const clothGeo = new THREE.SphereGeometry(1, 18, 12);
  {
    const pos = clothGeo.attributes.position;
    const nor = clothGeo.attributes.normal;
    const n = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const nx = pos.getX(i);
      const ny = pos.getY(i);
      const nz = pos.getZ(i);
      const [x, y, z] = clothAt(nx, ny, nz);
      pos.setXYZ(i, x, y, z);
      n.set(nx / BL, ny / BH, nz / BW).normalize(); // the ellipsoid's own normal: smooth across the seam
      nor.setXYZ(i, n.x, n.y, n.z);
    }
  }
  // 毛邊：five rows of fur over the back, each a little wavy, a crest along the spine and a roll round the hem
  const furGeos = [-0.7, -0.38, -0.06, 0.26, 0.56].map((row) => {
    const pts = [];
    for (let k = 0; k <= 16; k++) {
      const a = lerp(-0.36, Math.PI + 0.36, k / 16);
      const nx = row + 0.05 * Math.sin(a * 7);
      const r = Math.sqrt(1 - nx * nx);
      pts.push(clothAt(nx, r * Math.sin(a), r * Math.cos(a), 1.04));
    }
    return tube(pts, 0.002);
  });
  {
    const spine = [];
    for (let k = 0; k <= 8; k++) {
      const nx = lerp(-0.93, 0.7, k / 8);
      spine.push(clothAt(nx, Math.sqrt(1 - nx * nx), 0, 1.05));
    }
    furGeos.push(tube(spine, 0.0023));
    const hem = [];
    for (let k = 0; k < 14; k++) {
      const b = (k / 14) * TAU;
      hem.push(clothAt(0.875 * Math.cos(b), -0.5, 0.875 * Math.sin(b), 1.05));
    }
    furGeos.push(tube(hem, 0.0026, true));
  }
  const trouserGeo = new THREE.CylinderGeometry(0.0052, 0.0044, 0.019, 7);
  const cuffGeo = new THREE.TorusGeometry(0.0052, 0.0016, 5, 9);
  cuffGeo.rotateX(Math.PI / 2);
  const shoeGeo = new THREE.BoxGeometry(0.0085, 0.0034, 0.0052);
  const skullGeo = new THREE.SphereGeometry(0.018, 14, 10);
  const browGeo = new THREE.SphereGeometry(0.0105, 10, 8);
  const hornGeo = new THREE.ConeGeometry(0.0032, 0.01, 6);
  const muzzleGeo = new THREE.SphereGeometry(0.01, 12, 8);
  const roofGeo = new THREE.SphereGeometry(0.0088, 10, 6);
  const noseGeo = new THREE.SphereGeometry(0.004, 8, 6);
  const eyeGeo = new THREE.SphereGeometry(0.0062, 10, 8);
  const pupilGeo = new THREE.SphereGeometry(0.0031, 8, 6);
  const earGeo = new THREE.SphereGeometry(0.0058, 8, 6);
  const pomGeo = new THREE.SphereGeometry(0.0033, 8, 6);
  const lidGeo = new THREE.SphereGeometry(0.0069, 9, 4, 0, TAU, 0, Math.PI / 2);
  const jawGeo = new THREE.SphereGeometry(0.0105, 12, 8);
  const tongueGeo = new THREE.SphereGeometry(0.0088, 10, 6);
  const beardGeo = new THREE.ConeGeometry(0.0062, 0.013, 7);
  const tailGeo = new THREE.SphereGeometry(0.0048, 8, 6);
  const tuftGeo = new THREE.SphereGeometry(0.004, 8, 6);
  const lipGeo = tube(
    [
      [0.012, -0.0035, -0.0152],
      [0.02, -0.003, -0.009],
      [0.0236, -0.0028, 0],
      [0.02, -0.003, 0.009],
      [0.012, -0.0035, 0.0152],
    ],
    0.0022,
  );
  const browFurGeos = [-1, 1].map((s) =>
    tube(
      [
        [0.0105, 0.0125, s * 0.003],
        [0.015, 0.0132, s * 0.0095],
        [0.0095, 0.0105, s * 0.0165],
      ],
      0.0021,
    ),
  );
  const ruffGeo = (() => {
    const pts = [];
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TAU;
      pts.push([-0.0125, 0.002 + 0.0149 * Math.sin(a), 0.0172 * Math.cos(a)]);
    }
    return tube(pts, 0.0029, true);
  })();

  function makeLion({ coat, beard, trim }) {
    const matCoat = toon(coat);
    const matBeard = toon(beard);
    const matTrim = toon(trim);
    const matPom = flat(trim);

    const root = new THREE.Group();
    const torso = new THREE.Group();
    torso.position.set(-SHOULDER / 2, HIP, 0);
    root.add(torso);
    torso.add(new THREE.Mesh(clothGeo, matCoat));
    for (const g of furGeos) torso.add(new THREE.Mesh(g, matFur));

    const makeLeg = (parent, x, y, side) => {
      const leg = new THREE.Group();
      leg.position.set(x, y, side * 0.0085);
      leg.add(
        put(trouserGeo, matCoat, 0, -0.0095, 0),
        put(cuffGeo, matFur, 0, -0.0072, 0),
        put(cuffGeo, matFur, 0, -0.0168, 0),
        put(shoeGeo, matInk, 0.0018, -0.0212, 0),
      );
      parent.add(leg);
      return { g: leg, side };
    };
    // diagonal pairs step together
    const hind = [makeLeg(root, -SHOULDER / 2, HIP, -1), makeLeg(root, -SHOULDER / 2, HIP, 1)];
    const fore = [makeLeg(torso, SHOULDER, 0, -1), makeLeg(torso, SHOULDER, 0, 1)];

    const tail = new THREE.Group();
    tail.position.set(-0.006, 0.009, 0);
    const stem = put(tailGeo, matCoat, -0.005, 0.003, 0);
    stem.scale.set(1.7, 0.8, 0.8);
    tail.add(stem, put(tuftGeo, matFur, -0.0125, 0.0065, 0));
    torso.add(tail);

    // 獅頭：高額、獨角、大眼、闊口、頸後一圈毛
    const head = new THREE.Group();
    head.position.set(0.07, 0.016, 0);
    const skull = put(skullGeo, matCoat, 0, 0.002, 0);
    skull.scale.set(1, 0.94, 1.1);
    const horn = put(hornGeo, matTrim, 0.004, 0.0265, 0);
    horn.rotation.z = -0.3;
    const muzzle = put(muzzleGeo, matCoat, 0.013, -0.006, 0);
    muzzle.scale.set(1, 0.42, 1.5);
    const roof = put(roofGeo, matMouth, 0.0135, -0.0098, 0);
    roof.scale.set(1, 0.25, 1.5);
    head.add(
      skull,
      put(browGeo, matCoat, 0.0065, 0.0135, 0),
      horn,
      muzzle,
      roof,
      put(lipGeo, matFur),
      put(noseGeo, matTrim, 0.0205, -0.0005, 0),
      put(ruffGeo, matFur),
    );
    for (const s of [-1, 1]) {
      const ear = put(earGeo, matCoat, -0.0035, 0.0115, s * 0.0195);
      ear.scale.set(0.55, 1, 0.85);
      head.add(
        put(eyeGeo, matEye, 0.0128, 0.0058, s * 0.0095),
        put(pupilGeo, matInk, 0.0178, 0.0056, s * 0.01),
        put(browFurGeos[s < 0 ? 0 : 1], matFur),
        ear,
        put(pomGeo, matPom, 0.0115, 0.0235, s * 0.0068),
      );
    }
    torso.add(head);

    const jaw = new THREE.Group();
    jaw.position.set(0.0035, -0.0108, 0);
    const bowl = put(jawGeo, matCoat, 0.0095, -0.0022, 0);
    bowl.scale.set(1, 0.4, 1.35);
    const tongue = put(tongueGeo, matMouth, 0.0095, 0.0006, 0);
    tongue.scale.set(1, 0.22, 1.3);
    const whiskers = put(beardGeo, matBeard, 0.015, -0.0085, 0);
    whiskers.rotation.z = Math.PI;
    whiskers.scale.z = 1.7;
    jaw.add(bowl, tongue, whiskers);
    head.add(jaw);

    const lids = new THREE.Group();
    lids.position.set(0.0128, 0.0058, 0);
    lids.add(put(lidGeo, matCoat, 0, 0, -0.0095), put(lidGeo, matCoat, 0, 0, 0.0095));
    head.add(lids);

    lingnaamWash(root, {
      pool: false,
      mist: false,
      dynamic: [torso, head, jaw, lids, tail, ...hind.map((l) => l.g), ...fore.map((l) => l.g)],
    });
    return { root, torso, head, jaw, lids, tail, hind, fore };
  }

  // ---- The troupe ------------------------------------------------------------------------------------
  const troupe = new THREE.Group();
  troupe.scale.setScalar(1.6); // a lion is about as long as a dragon boat
  // 地塘：the wash turns this slab into a soft pool for the troupe to stand in
  const floor = put(new THREE.BoxGeometry(0.25, 0.004, 0.25), matPlinth, 0, 0.002, 0);
  troupe.add(floor);

  // Two legs, a little apart. They were one dark post under each figure, and the user asked why the man in
  // green had only one leg. Stout ones, set as wide as the body allows: in the story's view a leg is some
  // four pixels across, and thinner legs with less between them ran together into one pale line.
  const legGeo = (h, r) => new THREE.CylinderGeometry(r, r * 1.1, h, 6);
  // A player of the band, in the troupe's dress: black trousers and cloth shoes, a jacket that is broad at
  // the shoulders with a row of knot buttons down the front, a sash and a headband in the troupe's other
  // colour (trim), a face. +z is his front.
  const HEAD_AT = 0.0455;
  const HEAD = 0.0056;
  const clothShoeGeo = new THREE.BoxGeometry(0.0052, 0.0024, 0.0078);
  const makeFigure = (shirt, trim, x, z, facing) => {
    const f = new THREE.Group();
    const face = (r, mat, az, el, sx = 1, sy = 1, sz = 1) => {
      const m = put(new THREE.SphereGeometry(r, 6, 4), mat, HEAD * Math.sin(az) * Math.cos(el), HEAD_AT + HEAD * Math.sin(el), HEAD * Math.cos(az) * Math.cos(el));
      m.rotation.y = az;
      m.scale.set(sx, sy, sz);
      return m;
    };
    f.add(
      put(legGeo(0.022, 0.0022), matDark, -0.0032, 0.011, 0),
      put(legGeo(0.022, 0.0022), matDark, 0.0032, 0.011, 0),
      put(clothShoeGeo, matInk, -0.0032, 0.001, 0.0014), // the soles a hair under the ends of the legs: no two faces in one plane
      put(clothShoeGeo, matInk, 0.0032, 0.001, 0.0014),
      // the jacket: its hem is sunk a little over the legs, its neck ends inside the head
      put(
        new THREE.LatheGeometry(
          [
            [0.0051, 0.021],
            [0.0055, 0.0235],
            [0.0052, 0.03],
            [0.006, 0.0358],
            [0.0048, 0.0388],
            [0.003, 0.0402],
          ].map(([r, y]) => new THREE.Vector2(r, y)),
          9,
        ),
        shirt,
      ),
      put(new THREE.TorusGeometry(0.0055, 0.001, 4, 10).rotateX(Math.PI / 2), trim, 0, 0.0245, 0), // 腰帶
      put(new THREE.SphereGeometry(0.0014, 5, 4), trim, -0.0036, 0.0245, 0.0046), // its knot
      put(new THREE.SphereGeometry(HEAD, 10, 7), matSkin, 0, HEAD_AT, 0),
      put(new THREE.SphereGeometry(0.0059, 8, 4, 0, TAU, 0, Math.PI * 0.45), matInk, 0, 0.0462, 0), // hair
      put(new THREE.TorusGeometry(0.0056, 0.0007, 4, 10).rotateX(Math.PI / 2), trim, 0, 0.0468, 0), // 頭巾, under the edge of the hair
      face(0.00085, matInk, -0.42, 0.02),
      face(0.00085, matInk, 0.42, 0.02),
      face(0.001, matSkin, 0, -0.1, 1, 1, 1.3), // nose
      face(0.0011, matCheek, 0, -0.42, 1.5, 0.5, 0.4), // mouth
      face(0.0012, matSkin, -1.5, -0.05, 0.6, 1.2, 0.9), // ears
      face(0.0012, matSkin, 1.5, -0.05, 0.6, 1.2, 0.9),
    );
    for (const by of [0.0272, 0.0306, 0.034]) f.add(put(new THREE.SphereGeometry(0.0006, 4, 3), trim, 0, by, by > 0.033 ? 0.0059 : 0.0053)); // 盤扣
    f.position.set(x, 0, z);
    f.rotation.y = facing;
    return f;
  };
  const matShirt = toon(0xd83224);
  const matYellowShirt = toon(0xf2c230);
  const matBrass = toon(0xebb944);
  const matStick = toon(0xd89c4a);
  const matCheek = toon(0xe5705f);
  // An arm reaches forward (+z) from the shoulder it turns about: the sleeve to the elbow, the bare forearm
  // (it starts a little inside the sleeve: no two faces in one plane) and the fist. 0.0152 long.
  const ARM = 0.0152;
  const sleeveGeo = new THREE.CylinderGeometry(0.0016, 0.002, 0.0072, 6).rotateX(Math.PI / 2).translate(0, 0, 0.0036);
  const forearmGeo = new THREE.CylinderGeometry(0.0012, 0.0014, 0.0078, 5).rotateX(Math.PI / 2).translate(0, 0, 0.0107);
  const fistGeo = new THREE.SphereGeometry(0.0017, 6, 5);
  const armParts = (shirt) => [new THREE.Mesh(sleeveGeo, shirt), new THREE.Mesh(forearmGeo, matSkin), put(fistGeo, matSkin, 0, 0, ARM)];

  // 獅鼓：a red barrel on a timber stand in the middle of the round, the drummer behind it
  const band = new THREE.Group();
  band.position.set(0, 0, 0.008);
  band.rotation.y = -0.18; // facing south: half way between the story's two cameras, one to the south-east (the opening view of 「輸入法」) and one to the west-south-west (the second view of 「粵拼」)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) band.add(put(new THREE.BoxGeometry(0.0028, 0.0076, 0.0028), matTimber, sx * 0.0105, 0.0038, sz * 0.0105));
  }
  const drumRest = gungbatPart(new THREE.BoxGeometry(0.027, 0.0026, 0.027), matTimber);
  drumRest.position.y = 0.0083;
  const barrel = gungbatPart(
    new THREE.LatheGeometry(
      [
        [0.0132, 0],
        [0.0166, 0.006],
        [0.0174, 0.011],
        [0.0168, 0.017],
        [0.0152, 0.022],
      ].map(([r, y]) => new THREE.Vector2(r, y)),
      14,
    ),
    toon(RED),
    30,
  );
  barrel.position.y = 0.0098;
  band.add(drumRest, barrel, put(new THREE.CylinderGeometry(0.0151, 0.0151, 0.0016, 14), toon(0xf0e6ce), 0, 0.0324, 0));
  const drummer = makeFigure(matShirt, matYellowShirt, 0, -0.024, 0);
  const sticks = [-1, 1].map((s) => {
    const arm = new THREE.Group();
    arm.position.set(s * 0.0066, 0.0368, 0.002);
    const stick = put(new THREE.CylinderGeometry(0.0007, 0.001, 0.0125, 5), matStick, 0, 0.0005, 0.0188); // 鼓棍, the thick end in the fist
    stick.rotation.x = Math.PI / 2;
    arm.add(...armParts(matShirt), stick, put(new THREE.SphereGeometry(0.0013, 5, 4), matStick, 0, 0.0005, 0.0252)); // and its round head
    drummer.add(arm);
    return arm;
  });
  band.add(drummer);

  // 鈸：one cymbal held still, the other brought down on it. A cymbal is a dished plate with a boss in the
  // middle and a red cloth through the boss to hold it by; up is the side the cloth is on.
  const makeCymbal = (up) => {
    const c = new THREE.Group();
    c.add(
      new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0058, 0.0009, 12), matBrass),
      put(new THREE.SphereGeometry(0.0022, 7, 4, 0, TAU, 0, Math.PI / 2), matBrass, 0, 0.0003, 0),
      put(new THREE.SphereGeometry(0.0011, 5, 4), toon(RED), 0, 0.0026, 0),
    );
    c.scale.y = up;
    return c;
  };
  const cymbalist = makeFigure(matYellowShirt, matShirt, 0.031, -0.014, -0.35);
  const held = makeCymbal(-1); // low in the left hand, its face up and the cloth underneath
  held.position.set(0, 0.0292, 0.0185);
  // the arm that holds it: from the left shoulder down to the cloth under the plate
  const hold = new THREE.Group();
  hold.position.set(-0.0064, 0.0368, 0.002);
  hold.lookAt(-0.0012, 0.0262, 0.0178); // before it is given a parent, so this is in the figure's own frame
  hold.scale.z = Math.hypot(0.0052, 0.0106, 0.0158) / ARM;
  hold.add(...armParts(matYellowShirt));
  // the arm that strikes turns at the right shoulder (updateSingsi); in it, the arm reaches in to the cloth of its plate
  const clash = new THREE.Group();
  clash.position.set(0.0064, 0.0375, 0.002);
  const struck = makeCymbal(1);
  struck.position.set(-0.0064, -0.0012, 0.0165);
  const reach = new THREE.Group();
  reach.lookAt(-0.0058, 0.0016, 0.0165);
  reach.scale.z = Math.hypot(0.0058, 0.0016, 0.0165) / ARM;
  reach.add(...armParts(matYellowShirt));
  clash.add(reach, struck);
  cymbalist.add(held, hold, clash);
  band.add(cymbalist);
  troupe.add(band);

  // 大頭佛：笑面大頭、手執葵扇，行喺頭獅前面引獅。A big laughing mask (long ears, rosy cheeks, a topknot)
  // that nods and looks about on the neck, a belly under a green robe tied with a red sash, the palm-leaf
  // fan in the right hand and the left arm swinging, cloth shoes on the feet. +z is his front, so his
  // right is -x. Every part that turns is a group of its own, listed in `dynamic` below.
  const matRobe = toon(0x2e8b57);
  const matMask = toon(0xf0b9a6);
  const matSash = toon(RED);
  const buddha = new THREE.Group();
  // he walks, so each leg hangs from its hip and swings (updateSingsi); the hips are inside the robe
  const buddhaLegs = [-1, 1].map((s) => {
    const leg = new THREE.Group();
    leg.position.set(s * 0.0042, 0.018, 0);
    leg.add(
      put(legGeo(0.018, 0.0027), matDark, 0, -0.009, 0),
      put(new THREE.BoxGeometry(0.0062, 0.0026, 0.0088), matInk, 0, -0.017, 0.0018), // 布鞋, toes forward; its sole a hair below the end of the leg: no two faces in one plane
    );
    buddha.add(leg);
    return leg;
  });
  // 袍：narrow at the shoulders, out over the belly, in again to the hem. Everything round it is stretched
  // forward with it (BELLY), so the sash and the hem lie on the cloth.
  const BELLY = 1.1;
  const round = (m) => {
    m.scale.z = BELLY;
    return m;
  };
  buddha.add(
    round(
      put(
        new THREE.LatheGeometry(
          [
            [0.0064, 0.0165],
            [0.0076, 0.019],
            [0.0081, 0.0245],
            [0.0077, 0.0295],
            [0.0062, 0.0345],
            [0.0044, 0.038],
          ].map(([r, y]) => new THREE.Vector2(r, y)),
          12,
        ),
        matRobe,
      ),
    ),
    round(put(new THREE.TorusGeometry(0.0081, 0.0013, 5, 12).rotateX(Math.PI / 2), matSash, 0, 0.0245, 0)), // 腰帶
    round(put(new THREE.TorusGeometry(0.0066, 0.0008, 4, 12).rotateX(Math.PI / 2), toon(0xebb944), 0, 0.0172, 0)), // 金邊袍腳
    put(new THREE.SphereGeometry(0.0019, 6, 5), matSash, 0.003, 0.0245, 0.0092), // the knot, and the two ends of the sash hanging from it
  );
  for (const [x, lean] of [[0.0021, 0.16], [0.0041, -0.2]]) {
    const end = put(new THREE.BoxGeometry(0.0015, 0.0062, 0.0008), matSash, x, 0.0211, 0.0096);
    end.rotation.set(-0.12, 0, lean);
    buddha.add(end);
  }

  // The mask, in its own frame on the neck. az is round the head from the front, el up from its middle.
  const mask = new THREE.Group();
  mask.position.set(0, 0.0372, 0);
  const HEAD_R = 0.0098;
  const HEAD_Y = 0.0086;
  const onFace = (r, mat, az, el, sx, sy, sz) => {
    const m = put(new THREE.SphereGeometry(r, 7, 5), mat, HEAD_R * Math.sin(az) * Math.cos(el), HEAD_Y + HEAD_R * Math.sin(el), HEAD_R * Math.cos(az) * Math.cos(el));
    m.rotation.y = az; // its own z points out of the head
    m.scale.set(sx, sy, sz);
    return m;
  };
  const smile = put(new THREE.TorusGeometry(0.004, 0.0007, 4, 10, Math.PI), matSash, 0, HEAD_Y - 0.0018, 0.0087);
  smile.rotation.z = Math.PI; // the half ring hangs: a laughing mouth
  mask.add(
    put(new THREE.SphereGeometry(HEAD_R, 14, 10), matMask, 0, HEAD_Y, 0),
    put(new THREE.SphereGeometry(0.0026, 6, 5), matInk, 0, HEAD_Y + HEAD_R + 0.0009, 0), // 髻
    smile,
    onFace(0.0017, matMask, 0, 0.03, 1, 0.9, 0.9), // nose
  );
  for (const s of [-1, 1]) {
    mask.add(
      onFace(0.0027, matMask, s * 1.52, -0.06, 0.55, 1.4, 0.9), // long ears
      onFace(0.0027, matCheek, s * 0.62, -0.13, 1, 1, 0.35), // 紅面珠
      onFace(0.0015, matInk, s * 0.36, 0.2, 1.5, 0.55, 0.5), // eyes narrowed with laughing
      onFace(0.0015, matInk, s * 0.38, 0.42, 1.7, 0.32, 0.4), // brows
    );
  }
  buddha.add(mask);

  // Arms: a wide sleeve that reaches forward (+z) from the shoulder it turns about, the hand at its cuff.
  const wideSleeveGeo = new THREE.CylinderGeometry(0.0033, 0.0024, 0.0125, 6).rotateX(Math.PI / 2).translate(0, 0, 0.00625);
  const handGeo = new THREE.SphereGeometry(0.0021, 6, 5);
  const makeArm = (s) => {
    const arm = new THREE.Group();
    arm.position.set(s * 0.0066, 0.0345, 0.0012);
    arm.add(new THREE.Mesh(wideSleeveGeo, matRobe), put(handGeo, matSkin, 0, 0, 0.0135));
    buddha.add(arm);
    return arm;
  };
  const armL = makeArm(1);
  const fan = makeArm(-1); // the right arm, with the fan
  // 葵扇：the leaf stands on edge in the hand, a little taller than wide, on a short stem, its ribs spread from the stem
  const LEAF_Y = 0.0098;
  const LEAF_Z = 0.015;
  const leaf = put(new THREE.CylinderGeometry(0.0074, 0.0074, 0.0007, 14), toon(0xdcc693), 0, LEAF_Y, LEAF_Z);
  leaf.rotation.z = Math.PI / 2;
  leaf.scale.x = 1.12; // its own x stands upright once it is turned on edge
  const ribs = [];
  for (const side of [-1, 1]) {
    for (const a of [-1.0, -0.5, 0, 0.5, 1.0]) {
      ribs.push([[side * 0.0006, LEAF_Y - 0.0068, LEAF_Z], [side * 0.0006, LEAF_Y + 0.0076 * Math.cos(a), LEAF_Z + 0.0068 * Math.sin(a)]]);
    }
  }
  fan.add(leaf, put(new THREE.CylinderGeometry(0.0006, 0.0006, 0.0105, 4), matStick, 0, 0.0046, LEAF_Z), fineLines(ribs, 0x8a6f3a, 0.8));
  troupe.add(buddha);

  // 採青：a bamboo leaning in over the first station, the 青 (a lettuce) and a red packet hanging from its tip
  const out = [Math.cos(FIRST), Math.sin(FIRST)];
  const greens = new THREE.Group();
  greens.position.set(out[0] * (RING + 0.071), 0, out[1] * (RING + 0.071));
  greens.rotation.y = -FIRST; // its own +x points out from the middle of the round
  const bamboo = put(new THREE.CylinderGeometry(0.0013, 0.0019, 0.152, 5), toon(0x8f9a4c), -0.013, 0.075, 0);
  bamboo.rotation.z = 0.17;
  const lettuce = put(new THREE.SphereGeometry(0.0074, 9, 7), toon(0x4f9a4a), -0.027, 0.122, 0);
  lettuce.scale.set(1, 0.82, 1);
  greens.add(
    bamboo,
    lettuce,
    put(new THREE.BoxGeometry(0.0042, 0.0062, 0.0012), flat(RED), -0.027, 0.1105, 0),
    fineLines([[[-0.0258, 0.15, 0], [-0.027, 0.127, 0]]]),
  );
  troupe.add(greens);

  // 梅花樁：red poles with a green top to stand on, their feet in the ground, and the mats laid under them
  const matPole = toon(0xb5241a);
  const matPoleTop = toon(0x1f7a5f);
  const poleTopGeo = new THREE.CylinderGeometry(0.0078, 0.0066, 0.0022, 10);
  for (let k = 0; k < POLE_H.length; k++) {
    const h = POLE_H[k];
    // the shaft ends inside the top, not flush with its underside: no two faces in one plane
    troupe.add(put(new THREE.CylinderGeometry(0.0031, 0.0038, h - 0.0008, 6), matPole, POLE_X[k], (h - 0.0008) / 2, POLE_Z), put(poleTopGeo, matPoleTop, POLE_X[k], h - 0.0011, POLE_Z));
  }
  const matMat = toon(0xc23a2c);
  for (const k of [0.5, 1.5, 2.5, 3.5]) {
    troupe.add(put(new THREE.BoxGeometry(0.046, 0.0026, 0.03), matMat, lerp(POLE_X[Math.floor(k)], POLE_X[Math.ceil(k)], 0.5), 0.0013, POLE_Z + 0.002));
  }

  lingnaamWash(troupe, { ground: floor, pad: 1.3, mist: false, dynamic: [...sticks, clash, buddha, ...buddhaLegs, mask, armL, fan] });

  // 三頭獅：紅、黃、藍，一頭跟一頭
  const lions = [
    { coat: 0xb5241a, beard: 0x1b1e24, trim: 0xebb944 },
    { coat: 0xe6a412, beard: 0xf3f0e6, trim: RED },
    { coat: 0x224f7e, beard: 0xf3f0e6, trim: RED },
  ].map((spec) => {
    const lion = makeLion(spec);
    troupe.add(lion.root);
    return lion;
  });

  // 樁獅：綠獅，喺梅花樁上面
  const poleLion = makeLion({ coat: 0x23805f, beard: 0xf3f0e6, trim: 0xebb944 });
  troupe.add(poleLion.root);

  standTown(troupe, S.singsi, 0, false);

  // Where the leg of the round stands at a given time: which leg it is, and how far into it.
  // Time 0 falls in the middle of a stop, so that the still scene (reduced motion) shows all three turns.
  const legAt = (time) => {
    const u = time / LEG + 0.72;
    const n = Math.floor(u);
    return [n, (u - n) * LEG];
  };
  const ringAt = (n, tt, i) => FIRST + STEP * ((((i + n) % 3) + 3) % 3 - 1 + smooth(clamp(tt / 3.8)));

  function poseLion(L, i, time, beat) {
    const [n, tt] = legAt(time);
    const station = (((i + n) % 3) + 3) % 3; // the station this lion is walking to, then stops at
    const during = (a, b, ramp) => smooth(clamp((tt - a) / ramp)) * (1 - smooth(clamp((tt - b + ramp) / ramp)));
    const stop = during(3.6, 7.25, 0.55);
    const rear = station === 0 ? stop : 0; // 企膊採青
    const crouch = station === 1 ? stop : 0; // 伏低
    const sit = station === 2 ? stop : 0; // 坐低抖毛
    const shake = station === 2 ? during(4.4, 6.4, 0.45) : 0;
    const walk = Math.sin(Math.PI * clamp(tt / 3.8));
    const ang = ringAt(n, tt, i);
    const x = RING * Math.cos(ang);
    const z = RING * Math.sin(ang);
    // +x of the lion is its nose: along the round while it walks; at a stop it turns out from the drum,
    // right round for the 青 and part of the way otherwise
    const yaw = turnTo(Math.atan2(-Math.cos(ang), -Math.sin(ang)), Math.atan2(-Math.sin(ang), Math.cos(ang)), rear * 0.9 + crouch * 0.4 + sit * 0.55);
    const hop =
      (station === 0 ? 0.007 * Math.sin(Math.PI * clamp((tt - 3.6) / 0.55)) : 0) +
      0.003 * Math.sin(Math.PI * clamp((tt - 6.95) / 0.4)) +
      0.0018 * walk * Math.abs(Math.sin(beat / 2));
    L.root.position.set(x, hop, z);
    L.root.rotation.y = yaw + shake * 0.05 * Math.sin(time * SHAKE - 1.2);

    const pitch = rear * 0.98 + sit * 0.34 - crouch * 0.2 + (1 - rear) * 0.035 * Math.sin(beat);
    const waist = HIP - crouch * 0.0085 - sit * 0.007 - (1 - rear) * 0.0016 * (0.5 - 0.5 * Math.cos(beat));
    L.torso.position.y = waist;
    L.torso.rotation.set(shake * 0.12 * Math.sin(time * SHAKE - 0.6) + walk * 0.05 * Math.sin(beat / 2), 0, pitch);

    // 馬步：legs shorten as the waist comes down, swing and lift in diagonal pairs
    const stride = (0.3 + 0.7 * walk) * (1 - 0.7 * crouch) * (1 - 0.6 * rear) * (1 - 0.8 * sit);
    const shoulderY = waist + SHOULDER * Math.sin(pitch);
    const tuck = Math.max(rear, sit * 0.5); // the head dancer is off the ground
    for (let k = 0; k < 2; k++) {
      const h = L.hind[k];
      const f = L.fore[k];
      const sh = beat / 2 + (k ? Math.PI : 0);
      const sf = sh + Math.PI;
      h.g.position.y = waist;
      h.g.rotation.set(-h.side * (0.26 * rear + 0.18 * crouch + 0.3 * sit), 0, stride * 0.45 * Math.sin(sh));
      h.g.scale.y = clamp(waist / HIP, 0.4, 1) - stride * 0.2 * Math.max(0, Math.cos(sh));
      f.g.rotation.set(-f.side * 0.16 * crouch, 0, -pitch + tuck * 0.55 + stride * 0.45 * Math.sin(sf));
      f.g.scale.y = lerp(clamp(shoulderY / HIP, 0.4, 1), 0.8, tuck) - stride * 0.2 * Math.max(0, Math.cos(sf));
    }

    // 擺頭、開口、眨眼、擺尾
    const own = i * 2.1; // so that the three do not move as one
    const sway = lerp(0.42 * Math.sin(beat / 2 + own), 0.62 * Math.sin(time * 2.3 + own), crouch);
    L.head.rotation.set(
      0.18 * Math.sin(beat / 2 + 1.1 + own) * (1 - crouch) * (1 - shake) + shake * 0.4 * Math.sin(time * SHAKE),
      sway * (1 - 0.35 * rear) + rear * 0.3 * Math.sin(time * 1.7),
      -rear * 0.7 - sit * 0.2 + crouch * 0.12 + 0.09 * Math.sin(beat),
    );
    L.jaw.rotation.z = -(0.06 + 0.36 * Math.pow(Math.max(0, Math.sin(beat + own)), 2) * (1 - 0.7 * crouch) + rear * 0.42 + shake * 0.3);
    const bt = (((time * 0.41 + i * 0.37) % 1) + 1) % 1;
    const blink = Math.max(1 - clamp(Math.abs(bt - 0.05) / 0.04), crouch * (1 - clamp(Math.abs(bt - 0.55) / 0.04)));
    L.lids.rotation.z = lerp(1.2, -0.6, smooth(blink));
    L.tail.rotation.set(0, 0.6 * Math.sin(beat * 0.75 + own), 0.2 + 0.15 * Math.sin(beat));
  }

  // ---- The lion on the poles ----
  // Where a dancer is who is on the way from one pole to another (u from 0 to 1), a hop high.
  const spotA = new THREE.Vector3();
  const spotB = new THREE.Vector3();
  const spot = (i0, i1, u, lift, out) =>
    out.set(lerp(POLE_X[i0], POLE_X[i1], u), lerp(POLE_H[i0], POLE_H[i1], u) + lift * Math.sin(Math.PI * u), POLE_Z);

  function posePoleLion(L, time, beat) {
    const T = time + POLE_T0;
    const pass = Math.floor(T / PASS);
    const tt = T - pass * PASS;
    const dir = ((pass % 2) + 2) % 2 === 0 ? 1 : -1; // west to east, then back
    const at = (i) => (dir > 0 ? i : POLE_LAST - i); // a pole counted the way the lion is going
    const during = (a, b, ramp) => smooth(clamp((tt - a) / ramp)) * (1 - smooth(clamp((tt - b + ramp) / ramp)));

    // which hop this is, or where it stands between two
    let from = 0;
    let to = 0;
    let u = 0;
    let lift = 0;
    let squash = Math.max(1 - clamp(Math.abs(tt - TURN_FROM) / 0.16), 1 - clamp(Math.abs(tt - TURN_TO) / 0.2), 1 - clamp(tt / 0.2));
    for (const hop of HOPS) {
      squash = Math.max(squash, 1 - clamp(Math.abs(tt - hop[0]) / 0.16), 1 - clamp(Math.abs(tt - hop[1]) / 0.2));
      if (tt >= hop[1]) from = to = hop[3];
      else if (tt > hop[0]) {
        from = hop[2];
        to = hop[3];
        u = (tt - hop[0]) / (hop[1] - hop[0]);
        lift = hop[4];
      }
    }
    const gather = during(1.45, 2.25, 0.3); // 蓄勢
    const rear = during(3.45, 6.75, 0.6); // 企膊
    const peer = during(6.7, 8.2, 0.45); // 探

    // The tail dancer's spot and the head dancer's, one pole ahead of it.
    spot(at(from), at(to), u, lift, spotA);
    spot(at(from + 1), at(to + 1), u, lift, spotB);
    let air = Math.sin(Math.PI * u) * clamp(lift / 0.03); // 1 at the top of the leap, less in a hop
    let yaw = dir > 0 ? 0 : Math.PI; // +x of the lion is its nose
    let slope = Math.atan2(spotB.y - spotA.y, Math.abs(spotB.x - spotA.x));
    let footY = spotA.y;
    // 轉身: the pass opens with a jump that turns the lion about on the two end poles. The two dancers
    // change poles, so the lion comes down sloping the other way.
    const w = clamp((tt - TURN_FROM) / (TURN_TO - TURN_FROM));
    if (w < 1) {
      const e = smooth(w);
      const up = Math.sin(Math.PI * w);
      const was = POLE_H[at(1)]; // where the tail dancer stood before the turn: on the head dancer's pole
      yaw -= dir * Math.PI * (1 - e);
      footY = lerp(was, spotA.y, e) + 0.022 * up;
      slope = lerp(-slope, slope, e);
      air = Math.max(air, up * 0.8);
    }
    // the root is half a lion ahead of the tail dancer's feet, at their height
    L.root.position.set(spotA.x + dir * (SHOULDER / 2), footY, POLE_Z);
    L.root.rotation.y = yaw;

    const crouch = Math.max(gather, 0.45 * squash * (1 - air), 0.5 * peer);
    const waist = HIP - 0.0085 * crouch;
    const pitch = lerp(slope, 1.22, rear) - 0.1 * gather + 0.14 * air * (w < 1 ? 0 : 1) + 0.02 * Math.sin(beat) * (1 - air);
    L.torso.position.y = waist;
    L.torso.rotation.set(0.05 * Math.sin(beat / 2) * (1 - rear), 0, pitch);

    // legs: straight under each dancer on its pole, drawn up in the air, the head dancer's off altogether in 企膊
    const stand = clamp(waist / HIP, 0.4, 1) * (1 - 0.26 * air);
    for (let k = 0; k < 2; k++) {
      const h = L.hind[k];
      const f = L.fore[k];
      h.g.position.y = waist;
      h.g.rotation.set(-h.side * (0.12 * crouch + 0.2 * rear), 0, -0.55 * air);
      h.g.scale.y = stand;
      f.g.rotation.set(-f.side * 0.1 * crouch, 0, -pitch + rear * 0.55 + 0.5 * air);
      f.g.scale.y = lerp(stand, 0.8, rear);
    }

    // head: looks about from the top, hangs over the edge in 探, up and open-mouthed in the leap
    const look = lerp(0.3 * Math.sin(beat / 2), 0.55 * Math.sin(time * 1.5), Math.max(rear, peer));
    L.head.rotation.set(
      0.12 * Math.sin(beat / 2 + 1.1) * (1 - peer),
      look,
      -rear * 0.85 - peer * 0.5 + gather * 0.15 + air * 0.2 + 0.07 * Math.sin(beat),
    );
    L.jaw.rotation.z = -(0.06 + 0.3 * Math.pow(Math.max(0, Math.sin(beat)), 2) * (1 - peer) + 0.4 * Math.max(rear, air));
    const bt = (((time * 0.37 + 0.2) % 1) + 1) % 1;
    const blink = Math.max(1 - clamp(Math.abs(bt - 0.05) / 0.04), peer * (1 - clamp(Math.abs(bt - 0.55) / 0.04)));
    L.lids.rotation.z = lerp(1.2, -0.6, smooth(blink));
    L.tail.rotation.set(0, 0.6 * Math.sin(beat * 0.75 + 1), 0.2 + 0.15 * Math.sin(beat) + 0.3 * air);
  }

  // time stands still under prefers-reduced-motion: the troupe is then held in the pose of time 0, with
  // the red lion reared up to the 青, the yellow one down low, the blue one sitting up and the green one
  // up on its hind dancer on the tallest pole.
  function updateSingsi(time) {
    const beat = time * BEAT * TAU;
    for (let i = 0; i < lions.length; i++) poseLion(lions[i], i, time, beat);
    posePoleLion(poleLion, time, beat);
    sticks[0].rotation.x = 0.2 - 0.5 * Math.max(0, Math.sin(beat)); // 0.2 is the stick on the hide
    sticks[1].rotation.x = 0.2 - 0.5 * Math.max(0, -Math.sin(beat));
    clash.rotation.x = 0.42 * (0.5 - 0.5 * Math.cos(beat));
    // 引獅：a little way ahead of the first lion on the round, turned back to face it
    const [n, tt] = legAt(time);
    const lead = ringAt(n, tt, 0);
    const at = lead + 1.05 + 0.05 * Math.sin(time * 0.8);
    const bx = (RING + 0.01) * Math.cos(at);
    const bz = (RING + 0.01) * Math.sin(at);
    buddha.position.set(bx, 0.0016 * Math.abs(Math.sin(beat / 2)), bz);
    buddha.rotation.set(0, Math.atan2(RING * Math.cos(lead) - bx, RING * Math.sin(lead) - bz) + 0.35 * Math.sin(time * 0.9), 0.14 * Math.sin(beat / 2));
    fan.rotation.x = -0.5 + 0.5 * Math.sin(beat);
    const stride = 0.5 * Math.sin(beat / 2 + 0.7); // a step to each sway of his body; part way through one at time 0
    buddhaLegs[0].rotation.x = stride;
    buddhaLegs[1].rotation.x = -stride;
    armL.rotation.x = 1.25 + 0.7 * stride; // down by his side, back as the left leg comes forward
    mask.rotation.set(0.07 * Math.sin(beat / 2 + 1.1), 0.32 * Math.sin(time * 1.1 + 0.5), 0.1 * Math.sin(beat / 2 + 0.4)); // 搖頭晃腦, about one sway a second
  }
  updateSingsi(0);

  return { updateSingsi };
}
