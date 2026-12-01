// Shared-face check (同面檢查), a development aid: open the dev server with ?coplanar.
// Two parts of a model must never have faces lying in the same plane, one over the other, in different
// colours. The depth buffer cannot tell them apart, so every pixel goes to whichever rounds nearer, the
// answer changes with the slightest move of the camera, and the wall flickers while the page scrolls
// (it looks fine in a still). The usual way to make one is to build a dark core and a wall around it
// from the same outline. This finds them when a sight is baked and lists them in the console, worst
// first, with the colours of the two parts and where the face is in the model's own coordinates.

import * as THREE from 'three';

const TOUCH = 6e-5; // planes closer than this, in model units, cannot be told apart at chapter distance
const SMALL = 2e-7; // overlaps smaller than this (model units squared) are not worth a line

type Tri = { n: THREE.Vector3; d: number; front: number; corners: THREE.Vector3[]; u: THREE.Vector3; v: THREE.Vector3; bucket: number };
type FaceMaterial = THREE.Material & {
  uniforms?: { uColor?: { value: THREE.Color } };
  color?: THREE.Color;
};
type FaceBucket = {
  material: FaceMaterial;
  parts: { geo: THREE.BufferGeometry; m: THREE.Matrix4 }[];
};

const hex = (m: FaceMaterial) => {
  const c = m.uniforms?.uColor?.value ?? m.color;
  return c?.isColor ? '#' + c.getHexString() : m.type;
};

// The part of polygon p (2D points) that lies inside triangle t, and its area.
function overlapArea(p: number[][], t: number[][]) {
  const turn = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]);
  let poly = p;
  for (let e = 0; e < 3 && poly.length; e++) {
    const a = t[e];
    const b = t[(e + 1) % 3];
    const side = (q: number[]) => ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) * turn;
    const out: number[][] = [];
    for (let i = 0; i < poly.length; i++) {
      const q = poly[i];
      const r = poly[(i + 1) % poly.length];
      const sq = side(q);
      const sr = side(r);
      if (sq >= 0) out.push(q);
      if (sq >= 0 !== sr >= 0) {
        const k = sq / (sq - sr);
        out.push([q[0] + (r[0] - q[0]) * k, q[1] + (r[1] - q[1]) * k]);
      }
    }
    poly = out;
  }
  let area = 0;
  for (let i = 0; i < poly.length; i++) {
    const q = poly[i];
    const r = poly[(i + 1) % poly.length];
    area += q[0] * r[1] - r[0] * q[1];
  }
  return Math.abs(area) / 2;
}

// buckets: [{ material, parts: [{ geo, m }] }], the opaque parts of one sight as bakeWash() holds them.
export function reportSharedFaces(group: THREE.Object3D, buckets: FaceBucket[]) {
  const bins = new Map<string, Tri[]>();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  buckets.forEach((bk, bi) => {
    for (const { geo, m } of bk.parts) {
      const pos = geo.attributes.position;
      const idx = geo.index;
      const flip = m.determinant() < 0 ? -1 : 1;
      const count = idx ? idx.count : pos.count;
      for (let i = 0; i + 2 < count; i += 3) {
        a.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(m);
        b.fromBufferAttribute(pos, idx ? idx.getX(i + 1) : i + 1).applyMatrix4(m);
        c.fromBufferAttribute(pos, idx ? idx.getX(i + 2) : i + 2).applyMatrix4(m);
        const n = ab.subVectors(b, a).cross(ac.subVectors(c, a)).clone();
        if (n.length() < 1e-10) continue;
        n.normalize();
        // one name for a plane whichever way the face looks: the largest component of the normal is positive
        const big = Math.abs(n.x) >= Math.abs(n.y) && Math.abs(n.x) >= Math.abs(n.z) ? n.x : Math.abs(n.y) >= Math.abs(n.z) ? n.y : n.z;
        const sign = big < 0 ? -1 : 1;
        n.multiplyScalar(sign);
        const key = `${Math.round(n.x * 200)},${Math.round(n.y * 200)},${Math.round(n.z * 200)}`;
        // a frame in the plane to flatten the triangle into
        const u = new THREE.Vector3(Math.abs(n.x) < 0.9 ? 1 : 0, Math.abs(n.x) < 0.9 ? 0 : 1, 0).cross(n).normalize();
        const v = new THREE.Vector3().crossVectors(n, u);
        if (!bins.has(key)) bins.set(key, []);
        bins.get(key)!.push({ n, d: n.dot(a), front: sign * flip, corners: [a.clone(), b.clone(), c.clone()], u, v, bucket: bi });
      }
    }
  });

  const found = new Map<string, { area: number; where: THREE.Vector3; n: THREE.Vector3; pair: string }>();
  const looks = (t: Tri) => t.n.clone().multiplyScalar(t.front);
  for (const tris of bins.values()) {
    tris.sort((p, q) => p.d - q.d);
    for (let i = 0; i < tris.length; i++) {
      const p = tris[i];
      for (let j = i + 1; j < tris.length && tris[j].d - p.d < TOUCH; j++) {
        const q = tris[j];
        if (q.bucket === p.bucket) continue;
        const mp = buckets[p.bucket].material;
        const mq = buckets[q.bucket].material;
        // faces looking opposite ways hide one another unless one of them is drawn on both sides
        if (p.front !== q.front && mp.side !== THREE.DoubleSide && mq.side !== THREE.DoubleSide) continue;
        if (p.n.dot(q.n) < 0.999999) continue;
        if (hex(mp) === hex(mq)) continue; // the same colour twice does not show
        if (p.front === q.front && p.n.y * p.front < -0.3) continue; // both look down: the camera is never below
        // both flattened into p's frame: it is the same plane
        const flat = (t: Tri) => t.corners.map((x) => [x.dot(p.u), x.dot(p.v)]);
        const area = overlapArea(flat(p), flat(q));
        if (area < SMALL) continue;
        const lo = Math.min(p.bucket, q.bucket);
        const hi = Math.max(p.bucket, q.bucket);
        const key = `${lo}:${hi}:${Math.round(p.n.x * 20)},${Math.round(p.n.y * 20)},${Math.round(p.n.z * 20)}:${Math.round(p.d * 2000)}`;
        const f = found.get(key);
        if (f) f.area += area;
        else found.set(key, { area, where: p.corners[0].clone().add(p.corners[1]).add(p.corners[2]).divideScalar(3), n: looks(p), pair: `${hex(buckets[lo].material)} / ${hex(buckets[hi].material)}` });
      }
    }
  }
  if (!found.size) return;
  const rows = [...found.values()]
    .sort((p, q) => q.area - p.area)
    .map((f) => ({
      colours: f.pair,
      area: +f.area.toExponential(2),
      facing: f.n.toArray().map((x) => +x.toFixed(2)).join(' '),
      at: f.where.toArray().map((x) => +x.toFixed(4)).join(' '),
    }));
  const total = rows.reduce((s, r) => s + r.area, 0);
  // The sight is usually not standing in its place yet, so its position is read a moment later.
  ((window as any).__sharedFaces ||= []).push({ group, total, rows });
  setTimeout(() => {
    const w = group.getWorldPosition(new THREE.Vector3());
    console.warn(`shared faces: sight at x ${w.x.toFixed(3)}, z ${w.z.toFixed(3)}: ${rows.length} planes, ${total.toExponential(2)} model units squared`);
    console.table(rows.slice(0, 12));
  }, 3000);
}
