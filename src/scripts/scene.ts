// @ts-nocheck
// 西江: the river system drawn in three.js and driven by the page's scroll.
// The page works without this file's canvas: if WebGL is missing, the flat map stays and the chapters still turn.
import * as THREE from 'three';
import { DATA } from '../data/river';

const RED = 0xc83422, INK = 0x12151c, GROUND = 0xf5f5f5, GRID = 0xe2e4e7, BLUE = 0x2a5f8f, GREEN = 0x1f7a5f, LEAF = 0x4a9a80;
const S = DATA.scenery;
const stage = document.querySelector('.stage');
const pin = document.querySelector('.pin');
const canvas = document.querySelector('.gl');
const labelBox = document.querySelector('.labels');
const panels = [...document.querySelectorAll('.panel')];
const hero = document.querySelector('.hero');
const marks = [...document.querySelectorAll('.mark')];
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const v3 = ([x, z], y = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);

// ---- chapters: which part of the scroll shows which panel
const CH = DATA.chapters; // [{from, to}]
let progress = 0;
function readScroll() {
  const r = stage.getBoundingClientRect();
  const span = r.height - window.innerHeight;
  progress = span > 0 ? clamp(-r.top / span) : 0;
}
function turnPages() {
  hero.classList.toggle('off', progress > CH[0].from - 0.03);
  let active = -1;
  CH.forEach((c, i) => { const on = progress >= c.from && progress < c.to + (i === CH.length - 1 ? 0.01 : 0); panels[i].classList.toggle('on', on); if (on) active = i; });
  marks.forEach((m, i) => { m.classList.toggle('on', i === active); m.classList.toggle('done', i < active || (active === -1 && progress > 0.5)); });
}
for (const [i, m] of marks.entries()) m.addEventListener('click', () => {
  const r = stage.getBoundingClientRect();
  const span = r.height - window.innerHeight;
  window.scrollTo({ top: window.scrollY + r.top + span * (CH[i].from + 0.02), behavior: still ? 'auto' : 'smooth' });
});

// ---- the scene
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }

if (!renderer) {
  document.documentElement.classList.add('nogl');
  const loop = () => { readScroll(); turnPages(); };
  window.addEventListener('scroll', loop, { passive: true }); window.addEventListener('resize', loop); loop();
} else {
  document.documentElement.classList.add('gl-on');
  renderer.setClearColor(GROUND, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 60);

  // graticule: one line every half degree, the only thing drawn on the ground itself
  {
    const pts = [];
    for (const [a, b] of DATA.grid) pts.push(v3(a, -0.002), v3(b, -0.002));
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: GRID })));
  }
  // on tall screens the camera stands further back, so every mark is drawn heavier
  const fat = pin.clientWidth / pin.clientHeight < 0.9 ? 1.8 : 1;
  const curveOf = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => v3(p)), false, 'centripetal', 0.5);
  const line = (curve, color, opacity, n = 160) => {
    const m = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(n)), new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }));
    scene.add(m); return m;
  };
  for (const c of DATA.coast) line(curveOf(c), BLUE, 0.55, 120);

  // the sea: a pale blue field south of the coast, with points that bob on it
  for (const poly of S.sea) {
    const g = new THREE.ShapeGeometry(new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)))); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0.11, depthWrite: false })); m.position.y = -0.004; scene.add(m);
  }
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9fbdb1, 0.78));
  { const sun = new THREE.DirectionalLight(0xffffff, 0.42); sun.position.set(-2.2, 3, 1.6); scene.add(sun); }

  // round sprite for the flowing points
  const dot = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();

  // a kapok flower, five petals, for the points that float down the main stem
  const flower = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const g = c.getContext('2d'); g.translate(48, 48);
    for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * Math.PI * 2 / 5); g.fillStyle = i % 2 ? '#c83422' : '#d9482f'; g.beginPath(); g.ellipse(0, -24, 13, 22, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
    g.fillStyle = '#7d1d12'; g.beginPath(); g.arc(0, 0, 10, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f3c9a8'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(Math.cos(i) * 5, Math.sin(i) * 5, 1.6, 0, Math.PI * 2); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();

  // a stream: samples along the course, and points that ride them downstream
  const streams = [];
  function stream(pts, { color, count, spread, size, speed, opacity, tex = dot }) {
    const curve = curveOf(pts);
    const N = Math.max(200, Math.round(curve.getLength() * 260));
    const samples = curve.getSpacedPoints(N);
    const normals = samples.map((p, i) => { const a = samples[Math.max(0, i - 1)], b = samples[Math.min(N, i + 1)]; const t = b.clone().sub(a).normalize(); return new THREE.Vector3(-t.z, 0, t.x); });
    const pos = new Float32Array(count * 3);
    const seed = Array.from({ length: count }, () => ({ phase: Math.random(), off: (Math.random() + Math.random() - 1) * spread, v: speed * (0.7 + Math.random() * 0.6), lift: Math.random() * 0.004 }));
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color, size, sizeAttenuation: true, map: tex, alphaTest: 0.35, transparent: true, opacity, depthWrite: false });
    const points = new THREE.Points(geo, mat); points.frustumCulled = false; scene.add(points);
    const s = { curve, samples, normals, pos, seed, geo, N, length: curve.getLength() };
    streams.push(s); return s;
  }
  function ride(s, time) {
    const { samples, normals, pos, seed, N } = s;
    for (let i = 0; i < seed.length; i++) {
      const k = seed[i]; const u = (((k.phase + time * k.v / s.length) % 1) + 1) % 1; const j = Math.min(N - 1, Math.floor(u * N));
      const p = samples[j], n = normals[j];
      pos[i * 3] = p.x + n.x * k.off; pos[i * 3 + 1] = 0.004 + k.lift; pos[i * 3 + 2] = p.z + n.z * k.off;
    }
    s.geo.attributes.position.needsUpdate = true;
  }

  const stem = stream(DATA.stem, { color: 0xffffff, count: 520, spread: 0.03 * fat, size: 0.03 * fat, speed: 0.1, opacity: 1, tex: flower });
  stream(DATA.stem, { color: 0xffffff, count: 240, spread: 0.034 * fat, size: 0.044 * fat, speed: 0.085, opacity: 1, tex: flower });
  stream(DATA.stem, { color: 0xffffff, count: 90, spread: 0.03 * fat, size: 0.062 * fat, speed: 0.07, opacity: 1, tex: flower });
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(stem.curve, 500, 0.0046 * fat, 6, false), new THREE.MeshBasicMaterial({ color: RED })));
  for (const b of DATA.branches) {
    const s = stream(b, { color: BLUE, count: Math.round(70 + 60 * b.length / 4), spread: 0.006 * fat, size: 0.011 * fat, speed: 0.07, opacity: 0.8 });
    line(s.curve, BLUE, 0.85);
  }
  streams.forEach((s) => ride(s, 0));

  // cities: a mark on the ground and a label in the page
  const labels = [];
  for (const c of DATA.cities) {
    const p = v3([c.x, c.z], 0.003);
    const mesh = c.m
      ? new THREE.Mesh(new THREE.CircleGeometry(0.022 * fat, 28), new THREE.MeshBasicMaterial({ color: RED }))
      : new THREE.Mesh(new THREE.RingGeometry(0.012 * fat, 0.018 * fat, 28), new THREE.MeshBasicMaterial({ color: INK }));
    mesh.rotation.x = -Math.PI / 2; mesh.position.copy(p); scene.add(mesh);
    if (!c.m) { const fill = new THREE.Mesh(new THREE.CircleGeometry(0.012 * fat, 24), new THREE.MeshBasicMaterial({ color: GROUND })); fill.rotation.x = -Math.PI / 2; fill.position.copy(p).setY(0.0035); scene.add(fill); }
    const el = labelBox.querySelector(`[data-c="${c.n}"]`);
    labels.push({ el, p, rank: c.r });
  }
  for (const r of [...DATA.rivers, ...DATA.peaks]) labels.push({ el: labelBox.querySelector(`[data-c="${r.n}"]`), p: v3([r.x, r.z], 0), rank: 3 });
  for (const r of S.labels) labels.push({ el: labelBox.querySelector(`[data-c="${r.n}"]`), p: v3([r.x, r.z], r.y * (fat > 1 ? 0.85 : 0.62)), rank: 4 });

  // ---- scenery: hills in green, and the old and new sights of the region in line. Each rises as the reader comes near.
  const FACE = Math.atan2(-1.15, 1.25);
  const FS = fat > 1 ? 0.85 : 0.62; // the sights are drawn far larger than life; this keeps them from crowding the river
  const feats = [];
  const art = (segs, color = INK) => {
    const pts = []; for (const sg of segs) for (let i = 0; i < sg.length - 1; i++) pts.push(new THREE.Vector3(...sg[i]), new THREE.Vector3(...sg[i + 1]));
    return new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true }));
  };
  const arc = (cx, cy, r, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0]; });
  const box = (x, y, w, h) => [[x, y, 0], [x + w, y, 0], [x + w, y + h, 0], [x, y + h, 0], [x, y, 0]];
  const stand = (obj, at, turn = FACE) => { const g = new THREE.Group(); g.add(obj); g.position.copy(v3(at)); g.rotation.y = turn; g.scale.setScalar(FS); scene.add(g); feats.push({ obj: g, p: g.position, g: 1, mats: [] }); return g; };
  const fade = (g) => { const f = feats[feats.length - 1]; g.traverse((o) => { if (o.material) { o.material.transparent = true; f.mats.push([o.material, o.material.opacity]); } }); };

  { // 騎樓: an arcaded street front, four bays
    const sg = [];
    for (let i = 0; i < 4; i++) { const x = i * 0.085 - 0.17; sg.push([[x, 0, 0], [x, 0.24, 0]], arc(x + 0.0425, 0.075, 0.033, Math.PI, 0), [[x + 0.0095, 0, 0], [x + 0.0095, 0.075, 0]], [[x + 0.0755, 0, 0], [x + 0.0755, 0.075, 0]], box(x + 0.014, 0.15, 0.02, 0.05), box(x + 0.051, 0.15, 0.02, 0.05)); }
    sg.push([[0.17, 0, 0], [0.17, 0.24, 0]], [[-0.17, 0.125, 0], [0.17, 0.125, 0]], [[-0.17, 0.24, 0], [0.17, 0.24, 0]], [[-0.17, 0.225, 0], [0.17, 0.225, 0]], [[-0.045, 0.24, 0], [0, 0.268, 0], [0.045, 0.24, 0]], [[-0.18, 0, 0], [0.18, 0, 0]]);
    fade(stand(art(sg), S.qilou));
  }
  { // 開平碉樓: a watchtower with a loggia and a dome
    const sg = [box(-0.036, 0, 0.072, 0.2), box(-0.01, 0.04, 0.02, 0.03), box(-0.01, 0.095, 0.02, 0.03), box(-0.01, 0.15, 0.02, 0.03), box(-0.05, 0.2, 0.1, 0.05), arc(-0.03, 0.212, 0.011, Math.PI, 0, 6), arc(0, 0.212, 0.011, Math.PI, 0, 6), arc(0.03, 0.212, 0.011, Math.PI, 0, 6), arc(0, 0.25, 0.034, Math.PI, 0), [[0, 0.284, 0], [0, 0.305, 0]]];
    fade(stand(art(sg), S.diaolou));
  }
  { // 大三巴: the standing church front
    const sg = [box(-0.1, 0, 0.2, 0.07), box(-0.013, 0, 0.026, 0.048), box(-0.073, 0, 0.022, 0.04), box(0.051, 0, 0.022, 0.04), box(-0.1, 0.07, 0.2, 0.06), box(-0.012, 0.082, 0.024, 0.034), box(-0.07, 0.082, 0.02, 0.034), box(0.05, 0.082, 0.02, 0.034),
      box(-0.075, 0.13, 0.15, 0.05), box(-0.045, 0.18, 0.09, 0.045), [[-0.045, 0.225, 0], [0, 0.266, 0], [0.045, 0.225, 0]], [[0, 0.266, 0], [0, 0.292, 0]], [[-0.008, 0.281, 0], [0.008, 0.281, 0]], [[-0.04, 0, 0], [-0.04, 0.13, 0]], [[0.04, 0, 0], [0.04, 0.13, 0]]];
    fade(stand(art(sg), S.ruins));
  }
  { // 廣州塔: twisted lattice between two ellipses
    const sg = [], N = 26, H = 0.5, lo = [], hi = [];
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; lo.push([Math.cos(a) * 0.066, 0, Math.sin(a) * 0.05]); hi.push([Math.cos(a + 2.1) * 0.046, H, Math.sin(a + 2.1) * 0.036]); }
    for (let i = 0; i < N; i++) sg.push([lo[i], hi[i]]);
    sg.push(lo, hi, [[0, H, 0], [0, H + 0.14, 0]]);
    fade(stand(art(sg), S.tower, 0));
  }
  { // the towers on the harbour, as boxes in line
    const g = new THREE.Group();
    for (const [x, z, w, h] of [[-0.09, 0, 0.035, 0.2], [-0.045, 0.02, 0.03, 0.3], [0, -0.01, 0.04, 0.24], [0.045, 0.015, 0.028, 0.36], [0.085, -0.005, 0.034, 0.17], [0.125, 0.02, 0.03, 0.26], [-0.13, 0.015, 0.03, 0.13]]) {
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, w)), new THREE.LineBasicMaterial({ color: INK, transparent: true })); e.position.set(x, h / 2, z); g.add(e);
    }
    g.add(art([[[0.045, 0.36, 0.015], [0.045, 0.43, 0.015]]]));
    fade(stand(g, S.skyline));
  }
  { // 港珠澳大橋: a line across the mouth with two cable towers
    const pts = S.bridge.map((q) => [q[0], 0.014, q[1]]), sg = [pts];
    for (const q of pts) sg.push([[q[0], 0, q[2]], [q[0], 0.014, q[2]]]);
    for (const q of [pts[1], pts[3]]) sg.push([[q[0], 0.014, q[2]], [q[0], 0.085, q[2]]], [[q[0] - 0.05, 0.014, q[2]], [q[0], 0.085, q[2]], [q[0] + 0.05, 0.014, q[2]]]);
    const a = art(sg); scene.add(a); feats.push({ obj: a, p: new THREE.Vector3(pts[2][0], 0, pts[2][2]), g: 1, mats: [[a.material, 1]] });
  }
  { // 木棉: bare branches with red flowers at the tips
    for (const at of S.kapok) {
      const tips = [[-0.05, 0.13, 0.01], [0.055, 0.14, -0.01], [-0.025, 0.17, -0.02], [0.03, 0.18, 0.02], [0, 0.2, 0], [-0.065, 0.1, -0.015], [0.07, 0.105, 0.015]];
      const g = new THREE.Group(); g.add(art([[[0, 0, 0], [0, 0.12, 0]], ...tips.map((q, i) => [[0, 0.06 + (i % 3) * 0.025, 0], q])]));
      const pg = new THREE.BufferGeometry().setFromPoints(tips.map((q) => new THREE.Vector3(...q)));
      g.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.05 * fat, map: flower, alphaTest: 0.35, transparent: true, depthWrite: false })));
      fade(stand(g, at));
    }
  }
  { // 荔枝: a small orchard, green with red fruit
    const g = new THREE.Group(), fruit = [];
    for (const [x, z, r] of [[0, 0, 0.04], [0.07, 0.02, 0.034], [-0.065, 0.015, 0.036], [0.03, -0.06, 0.03], [-0.035, -0.055, 0.032], [0.1, -0.04, 0.028]]) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), new THREE.MeshLambertMaterial({ color: LEAF, flatShading: true })); m.position.set(x, r * 0.9, z); g.add(m);
      for (let i = 0; i < 4; i++) fruit.push(new THREE.Vector3(x + (Math.random() - 0.5) * r * 1.5, r * (0.9 + Math.random() * 0.9), z + r * 0.8));
    }
    g.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(fruit), new THREE.PointsMaterial({ color: RED, size: 0.014 * fat, map: dot, alphaTest: 0.5, transparent: true, depthWrite: false })));
    fade(stand(g, S.lychee, 0));
  }
  // hills
  const hills = S.hills.map(([x, z, h, r, tint]) => ({ p: v3([x, z]), h, r, tint, g: 1 }));
  const coneGeo = new THREE.ConeGeometry(1, 1, 6); coneGeo.translate(0, 0.5, 0);
  const hillMesh = new THREE.InstancedMesh(coneGeo, new THREE.MeshLambertMaterial({ flatShading: true }), hills.length);
  { const a = new THREE.Color(GREEN), b = new THREE.Color(LEAF), c = new THREE.Color(); hills.forEach((h, i) => hillMesh.setColorAt(i, c.lerpColors(a, b, h.tint * 0.55))); }
  hillMesh.frustumCulled = false; scene.add(hillMesh);
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), sc = new THREE.Vector3();
  // waves
  const waves = new Float32Array(S.waves.length * 3);
  const waveGeo = new THREE.BufferGeometry(); waveGeo.setAttribute('position', new THREE.BufferAttribute(waves, 3));
  scene.add(new THREE.Points(waveGeo, new THREE.PointsMaterial({ color: BLUE, size: 0.012 * fat, map: dot, alphaTest: 0.5, transparent: true, opacity: 0.55, depthWrite: false })));
  // 龍舟: three boats racing up the reach past 佛山 and 廣州
  const lane = curveOf(DATA.branches[S.boats]);
  const boats = [0, 1, 2].map((i) => {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.008, 0.013), new THREE.MeshBasicMaterial({ color: i === 1 ? GREEN : RED })); hull.position.y = 0.008; g.add(hull);
    g.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 7 }, (_, k) => new THREE.Vector3(-0.042 + k * 0.014, 0.02, 0))), new THREE.PointsMaterial({ color: INK, size: 0.011 * fat, map: dot, alphaTest: 0.5, transparent: true, depthWrite: false })));
    g.scale.setScalar(fat > 1 ? 1 : 0.72); scene.add(g); return { g, lead: i * 0.04, side: (i - 1) * 0.016 };
  });
  const near = (p, reach, soft) => Math.max(smooth(wide), smooth(clamp((reach - p.distanceTo(look)) / soft)));
  function scenery(dt, time) {
    const ease = still ? 1 : Math.min(1, dt * 3.5);
    for (const f of feats) {
      f.g += (near(f.p, 1.75, 0.8) - f.g) * ease; f.obj.scale.y = Math.max(0.001, f.g) * (f.obj.scale.x || 1);
      for (const [m, o] of f.mats) m.opacity = o * clamp(f.g * 1.4);
    }
    for (let i = 0; i < hills.length; i++) {
      const h = hills[i]; h.g += (near(h.p, 1.9, 0.9) - h.g) * ease;
      m4.compose(h.p, q0, sc.set(h.r, Math.max(0.0005, h.h * h.g), h.r)); hillMesh.setMatrixAt(i, m4);
    }
    hillMesh.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < S.waves.length; i++) { const w = S.waves[i]; waves[i * 3] = w[0] + Math.sin(time * 0.5 + w[2] * 40) * 0.02; waves[i * 3 + 1] = 0.002; waves[i * 3 + 2] = w[1] + Math.cos(time * 0.4 + w[2] * 31) * 0.008; }
    waveGeo.attributes.position.needsUpdate = true;
    for (const b of boats) {
      const u = 0.22 + ((time * 0.012 + b.lead) % 0.5); const at = lane.getPointAt(u), ahead = lane.getPointAt(Math.min(1, u + 0.01));
      const dir = ahead.clone().sub(at).normalize();
      b.g.position.set(at.x - dir.z * b.side, 0, at.z + dir.x * b.side); b.g.rotation.y = Math.atan2(-dir.z, dir.x);
      b.g.visible = near(b.g.position, 1.6, 0.5) > 0.5;
    }
  }

  // camera: an overview, then a run downstream, then out to sea
  const KEY = DATA.keys.map((k) => ({ p: k.p, look: v3(k.look), off: new THREE.Vector3(...k.off) }));
  const goalLook = new THREE.Vector3(), goalPos = new THREE.Vector3(), look = new THREE.Vector3(), tmp = new THREE.Vector3();
  let wide = 1; // 1 = the whole basin in view
  const wideOf = (p) => clamp(1 - (p - KEY[1].p) / (KEY[2].p - KEY[1].p));
  function aim(p) {
    let i = 0; while (i < KEY.length - 2 && p > KEY[i + 1].p) i++;
    const a = KEY[i], b = KEY[i + 1]; const t = smooth(clamp((p - a.p) / (b.p - a.p)));
    goalLook.lerpVectors(a.look, b.look, t);
    tmp.lerpVectors(a.off, b.off, t);
    const portrait = camera.aspect < 0.9;
    if (portrait) tmp.multiplyScalar(1 + (0.9 - camera.aspect) * (1.3 + 0.9 * wideOf(p)));
    goalPos.copy(goalLook).add(tmp);
    wide = wideOf(p);
  }
  let W = 0, H = 0, shift = NaN;
  // keep the river clear of the text: to the right on wide screens; on tall ones below the title, then above the panel
  function frameView() {
    if (W / H >= 0.9) { if (shift !== -1) { camera.setViewOffset(W, H, -W * 0.17, H * 0.02, W, H); shift = -1; } return; }
    const y = Math.round(H * (0.24 - 0.5 * smooth(wide)));
    if (y !== shift) { camera.setViewOffset(W, H, 0, y, W, H); shift = y; }
  }
  function size() {
    W = pin.clientWidth; H = pin.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(W, H, false);
    camera.aspect = W / H;
    shift = NaN;
    frameView(); camera.updateProjectionMatrix();
  }
  function place() {
    const zoomed = wide < 0.35;
    labelBox.classList.toggle('near', zoomed);
    for (const l of labels) {
      if (!l.el) continue;
      tmp.copy(l.p).project(camera);
      const x = (tmp.x * 0.5 + 0.5) * W, y = (-tmp.y * 0.5 + 0.5) * H;
      const inside = tmp.z < 1 && x > -40 && x < W + 40 && y > 40 && y < H + 20;
      let o = 0;
      if (inside) {
        if (l.rank === 4) o = zoomed ? clamp(1.35 - l.p.distanceTo(look) / 0.95) : 0;
        else if (l.rank === 3) o = zoomed ? clamp(1.25 - l.p.distanceTo(look) / 1.1) * 0.9 : 0;
        else if (l.rank === 2) o = zoomed ? clamp(1.5 - l.p.distanceTo(look) / 1.2) : 0;
        else o = zoomed ? clamp(1.6 - l.p.distanceTo(look) / 1.5) : 1;
      }
      l.el.style.opacity = o.toFixed(3);
      if (o > 0) l.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    }
  }
  let first = true, last = performance.now(), time = 0;
  function frame(now) {
    const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
    readScroll(); turnPages(); aim(progress); frameView();
    const k = first || still ? 1 : 1 - Math.pow(0.0015, dt); first = false;
    camera.position.lerp(goalPos, k); look.lerp(goalLook, k); camera.lookAt(look);
    if (!still) { time += dt; for (const s of streams) ride(s, time); }
    scenery(dt, time);
    renderer.render(scene, camera); place();
    requestAnimationFrame(frame);
  }
  window.addEventListener('resize', size); size();
  readScroll(); aim(progress); camera.position.copy(goalPos); look.copy(goalLook); camera.lookAt(look);
  requestAnimationFrame(frame);
}

// ---- the live converter in the 粵拼 chapter (CanCLID's own to-jyutping, fetched when first used)
{
  const cv = document.getElementById('cv-in'), out = document.getElementById('cv-out');
  const punct = { '，': ',', '。': '.', '？': '?', '！': '!', '、': ',', '：': ':', '；': ';' };
  let lib; // CanCLID's own to-jyutping, fetched the first time someone types
  const render = () => {
    const nodes = [];
    for (const [ch, jp] of lib.getJyutpingList(cv.value)) {
      if (jp) { const one = jp.split(' ')[0]; const s = document.createElement('span'); s.className = 'sy'; s.append(one.slice(0, -1)); const t = document.createElement('b'); t.textContent = one.slice(-1); s.append(t); nodes.push(s); }
      else if (ch.trim()) { const p = document.createElement('span'); p.className = 'cvp'; p.textContent = punct[ch] || ch; nodes.push(p); }
    }
    out.replaceChildren(...nodes);
  };
  if (cv) cv.addEventListener('input', async () => { lib ??= (await import('to-jyutping')).default; render(); });
}
