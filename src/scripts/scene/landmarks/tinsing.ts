// @ts-nocheck
import * as THREE from 'three';

// 天星小輪 (the Star Ferry of Victoria Harbour), after the four photographs the user supplied on 2026-11-30.
// What makes the boat itself, and is modelled:
//  - a double-ended hull, the same at bow and stern (it never turns round: it goes over and comes back), deep
//    green with a black line at the water and a rust-brown rubbing strake along the sheer, old tyres hung
//    amidships as fenders;
//  - the lower deck open between stanchions in the middle, a gangway door amidships, and plated in green with
//    square openings towards the two ends;
//  - the upper deck white: plated, with a row of windows, round the two ends (a wheelhouse at each) and open
//    in the middle, and a row of white lifebuoys hung along its whole length, which is how one knows the boat
//    from across the harbour;
//  - a flat white roof with red-and-white life rafts along its edges, one cream funnel with a black top and a
//    black star on either side, and a signal mast at each end.
// It was a hull with two boxes, a roof and a funnel, all of them the green of a tiled roof.
// Lengthways along x, like the hull it replaces; scene/vessels.ts sails it.
export function buildStarFerry(ctx) {
  const { toonOpts, gungbatPart } = ctx;
  const g = new THREE.Group();
  const paint = (color) => new THREE.MeshToonMaterial({ color, ...toonOpts });
  const GREEN = paint(0x1f7a5f);
  const WHITE = paint(0xf6f3ea);
  const BUOY = paint(0xfdfcf8);
  const CREAM = paint(0xefe5cb);
  const BLACK = paint(0x1b1f25);
  // The decks seen from outside, and the panes: what is under a roof at noon. A basic material, which the wash
  // lays evenly; as a lit one the side towards the sun came out pale grey, a deck with the lamps on. Where a
  // deck is open it is a curtain of this just inside the rail on either side, each low and thin enough to be
  // one touch of the brush: one block of it filling the deck was a body to the wash, swept and streaked, and
  // came out mid grey.
  const SHADE = new THREE.MeshBasicMaterial({ color: 0x26363b });
  const RED = paint(0xc83422);
  const RUST = paint(0x7b4b33);

  const A = 0.066; // half the length
  const B = 0.0172; // half the beam
  // Half the breadth at a point along the hull, u from -1 (one end) to 1 (the other): full amidships, then
  // rounding in to a blunt end, the two ends alike.
  const half = (u) => B * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 3.2)), 0.6);
  // The sheer: the deck's edge rises towards the two ends.
  const sheer = (x) => 0.0044 * Math.pow(Math.min(1, Math.abs(x) / A), 2.2);

  // The outline of the hull in plan between two points of its length (the whole of it by default), as a shape
  // for extruding upwards. sx, sz: drawn smaller or larger about the middle. inner: a hole of that much of
  // the breadth, which leaves a strip along each side.
  const plan = (sx = 1, sz = 1, u0 = -1, u1 = 1, inner = 0) => {
    const N = 34;
    const trace = (target, k) => {
      for (let i = 0; i <= N; i++) {
        const u = u0 + ((u1 - u0) * i) / N;
        target[i === 0 ? 'moveTo' : 'lineTo'](A * sx * u, half(u) * sz * k);
      }
      for (let i = N; i >= 0; i--) {
        const u = u0 + ((u1 - u0) * i) / N;
        target.lineTo(A * sx * u, -half(u) * sz * k);
      }
      target.closePath();
    };
    const sh = new THREE.Shape();
    trace(sh, 1);
    if (inner) {
      const hole = new THREE.Path();
      trace(hole, inner);
      sh.holes.push(hole);
    }
    return sh;
  };
  // A strip along one side only, between two points of the length and two shares of the breadth: a curtain
  // standing just inside the rail.
  const strip = (side, szOut, szIn, u0, u1, sx = 1) => {
    const N = 24;
    const sh = new THREE.Shape();
    for (let i = 0; i <= N; i++) {
      const u = u0 + ((u1 - u0) * i) / N;
      sh[i === 0 ? 'moveTo' : 'lineTo'](A * sx * u, half(u) * szOut * side);
    }
    for (let i = N; i >= 0; i--) {
      const u = u0 + ((u1 - u0) * i) / N;
      sh.lineTo(A * sx * u, half(u) * szIn * side);
    }
    sh.closePath();
    return sh;
  };
  // A slab of that outline from y0 to y1. rise: 'top' lifts its upper face along the sheer, 'all' the whole of it.
  const slab = (shape, y0, y1, mat, rise = '') => {
    const geo = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, y0, 0);
    if (rise) {
      const p = geo.attributes.position;
      const mid = (y0 + y1) / 2;
      for (let i = 0; i < p.count; i++) {
        if (rise === 'all' || p.getY(i) > mid) p.setY(i, p.getY(i) + sheer(p.getX(i)));
      }
      geo.computeVertexNormals();
    }
    return gungbatPart(geo, mat, 28);
  };
  // A point on the side of the boat: where it is, and which way is outwards there.
  const onSide = (u, side, sx = 1, sz = 1) => {
    const e = 0.004;
    const tx = A * sx * 2 * e;
    const tz = (half(Math.min(1, u + e)) - half(Math.max(-1, u - e))) * sz * side;
    const len = Math.hypot(tx, tz) || 1;
    const nx = (-tz / len) * side;
    const nz = (tx / len) * side;
    return { x: A * sx * u, z: half(u) * sz * side, nx, nz, turn: Math.atan2(nx, nz) };
  };
  // Something set against the side at that point, facing outwards, `out` proud of the plating.
  const against = (part, u, side, y, sx, sz, out = 0) => {
    const s = onSide(u, side, sx, sz);
    part.position.set(s.x + s.nx * out, y, s.z + s.nz * out);
    part.rotation.y = s.turn;
    g.add(part);
  };
  const box = (w, h, d, mat) => gungbatPart(new THREE.BoxGeometry(w, h, d), mat);

  // ---- the hull, with the bulwark of the lower deck in one piece with it
  const DECK = 0.0118; // the top of the bulwark amidships
  g.add(slab(plan(), -0.0015, DECK, GREEN, 'top'));
  g.add(slab(plan(1.004, 1.03), -0.0016, 0.0017, BLACK)); // the line at the water
  g.add(slab(plan(1.006, 1.045), 0.0084, 0.0096, RUST, 'all')); // the rubbing strake
  // old tyres for fenders, two pairs a side about the gangway
  for (const side of [-1, 1]) {
    for (const u of [-0.2, -0.105, 0.105, 0.2]) {
      against(gungbatPart(new THREE.TorusGeometry(0.0017, 0.0007, 5, 10), BLACK), u, side, 0.0052, 1, 1, 0.00075);
    }
  }

  // ---- the lower deck
  const UP = 0.0222; // the underside of the upper deck
  const END_L = 0.6; // from here to each end the side is plated
  for (const side of [-1, 1]) g.add(slab(strip(side, 0.9, 0.84, -END_L - 0.02, END_L + 0.02), DECK - 0.001, UP + 0.0004, SHADE)); // the shade inside (up into the floor over it)
  for (const end of [-1, 1]) {
    const [u0, u1] = end < 0 ? [-1, -END_L] : [END_L, 1];
    g.add(slab(plan(0.985, 0.985, u0, u1), 0.01, UP, GREEN));
    for (const side of [-1, 1]) {
      for (const u of [0.67, 0.77, 0.865]) {
        against(box(0.0056, 0.0044, 0.0006, SHADE), u * end, side, 0.0186, 0.985, 0.985, 0.0001);
      }
    }
  }
  for (const side of [-1, 1]) {
    against(box(0.0112, UP - DECK + 0.0006, 0.0008, GREEN), 0, side, (UP + DECK) / 2, 0.985, 0.985); // the gangway door
    for (const u of [0.135, 0.21, 0.285, 0.36, 0.435, 0.51]) {
      for (const e of [-1, 1]) against(box(0.0008, UP - DECK + 0.0006, 0.0008, GREEN), u * e, side, (UP + DECK) / 2, 0.985, 0.985);
    }
  }

  // ---- the upper deck
  const FLOOR = 0.0236;
  const ROOF = 0.0322;
  const USX = 0.955; // it stops a little short of the two ends of the hull
  g.add(slab(plan(0.965, 1.035), UP, FLOOR, WHITE)); // its floor, seen as a white edge
  const END_U = 0.56; // from here to each end it is plated and glazed: a wheelhouse at each end
  for (const side of [-1, 1]) g.add(slab(strip(side, 0.9, 0.84, -END_U - 0.02, END_U + 0.02, USX), FLOOR - 0.0004, ROOF + 0.0005, SHADE)); // the shade inside (up into the roof)
  for (const end of [-1, 1]) {
    const [u0, u1] = end < 0 ? [-1, -END_U] : [END_U, 1];
    g.add(slab(plan(USX, 0.99, u0, u1), FLOOR - 0.0002, ROOF, WHITE));
    for (const side of [-1, 1]) {
      for (const u of [0.605, 0.685, 0.765, 0.845, 0.915, 0.965]) {
        against(box(u > 0.9 ? 0.0034 : 0.0042, 0.0034, 0.0006, SHADE), u * end, side, 0.0291, USX, 0.99, 0.0001);
      }
    }
  }
  // the middle is open: a rail, and stanchions up to the roof
  g.add(slab(plan(USX, 0.99, -END_U - 0.01, END_U + 0.01, 0.93), 0.0262, 0.0268, WHITE));
  for (const side of [-1, 1]) {
    for (const u of [-0.49, -0.42, -0.35, -0.28, -0.21, -0.14, -0.07, 0, 0.07, 0.14, 0.21, 0.28, 0.35, 0.42, 0.49]) {
      against(box(0.0007, ROOF - FLOOR + 0.0004, 0.0007, WHITE), u, side, (ROOF + FLOOR) / 2, USX, 0.975);
    }
    // the lifebuoys, end to end: on the rail in the middle, on the plating at the ends
    for (let i = -12; i <= 12; i++) {
      against(gungbatPart(new THREE.TorusGeometry(0.00155, 0.00056, 5, 10), BUOY), i * 0.0745, side, 0.02505, USX, 0.99, 0.0007);
    }
  }

  // ---- the roof and what stands on it
  const TOP = 0.0338;
  g.add(slab(plan(0.975, 1.075), ROOF - 0.0002, TOP, WHITE));
  for (const side of [-1, 1]) {
    for (const x of [-0.041, -0.0285, -0.016, 0.016, 0.0285, 0.041]) {
      // a life raft: white, with three red bands
      const raft = new THREE.Group();
      raft.add(box(0.0092, 0.0015, 0.0036, WHITE));
      for (const bx of [-0.003, 0, 0.003]) {
        const band = box(0.0014, 0.0017, 0.0038, RED);
        band.position.x = bx;
        raft.add(band);
      }
      raft.position.set(x, TOP + 0.00075, side * 0.0126);
      g.add(raft);
    }
  }
  for (const x of [-0.0125, 0.0125]) {
    const light = box(0.0085, 0.0013, 0.0058, WHITE); // a skylight fore and aft of the funnel
    light.position.set(x, TOP + 0.00065, 0);
    g.add(light);
  }
  // the funnel: cream, a black top, a black star on either side
  const FUNNEL_H = 0.0112;
  const funnel = gungbatPart(new THREE.CylinderGeometry(0.004, 0.0043, FUNNEL_H, 16), CREAM, 40);
  funnel.scale.x = 1.3;
  funnel.position.y = TOP + FUNNEL_H / 2 - 0.0002;
  const cap = gungbatPart(new THREE.CylinderGeometry(0.0042, 0.00415, 0.0034, 16), BLACK, 40);
  cap.scale.x = 1.3;
  cap.position.y = TOP + FUNNEL_H + 0.0012;
  g.add(funnel, cap);
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.00085 : 0.0021;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    star[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  star.closePath();
  for (const side of [-1, 1]) {
    const s = new THREE.Mesh(new THREE.ShapeGeometry(star), BLACK);
    s.position.set(0, TOP + FUNNEL_H * 0.48, side * 0.00432);
    if (side < 0) s.rotation.y = Math.PI;
    g.add(s);
  }
  // a signal mast towards each end, with a yard
  for (const x of [-0.045, 0.045]) {
    const mast = gungbatPart(new THREE.CylinderGeometry(0.00034, 0.0005, 0.0235, 6), WHITE, 40);
    mast.position.set(x, TOP + 0.0235 / 2, 0);
    const yard = gungbatPart(new THREE.CylinderGeometry(0.00028, 0.00028, 0.0092, 5), WHITE, 40);
    yard.rotation.x = Math.PI / 2;
    yard.position.set(x, TOP + 0.0165, 0);
    g.add(mast, yard);
  }
  return g;
}
