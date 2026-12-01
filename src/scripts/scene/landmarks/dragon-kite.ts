// 龍頭蜈蚣風箏: a hooped paper head tows a train of separate round sails.
// The little vanes at each end of a cross-spar steady its cell.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Point = [number, number, number];
const crimson = 0xb52f26, scarlet = 0xd84b32, jade = 0x237e62, gold = 0xe9ad47;
const ivory = 0xffefc5, ink = 0x302d29;
const CELL_COUNT = 16;
const HEAD_KNOT: Point = [-.065, -.079, .010];
const colouredPaper = () => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

function tint(g: THREE.BufferGeometry, pigment: number) {
  const color = new THREE.Color(pigment);
  const n = g.getAttribute('position').count;
  const values = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) color.toArray(values, 3 * i);
  g.setAttribute('color', new THREE.BufferAttribute(values, 3));
  // All the small paper forms share a single coloured mesh.
  g.deleteAttribute('uv');
  return g;
}

// Taper each bend of a horn, beard or antenna independently. The ends of the
// whiskers come to a point, unlike the bamboo hoops under the dragon's eyes.
function stroke(points: Point[], radii: number[], pigment: number, sides = 6) {
  const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const steps = (points.length - 1) * 2;
  const frames = path.computeFrenetFrames(steps, false);
  const positions: number[] = [], indices: number[] = [];
  const p = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const t = path.getUtoTmapping(u, 0);
    const centre = path.getPoint(t);
    const f = t * (radii.length - 1);
    const j = Math.min(radii.length - 2, Math.floor(f));
    const radius = THREE.MathUtils.lerp(radii[j], radii[j + 1], f - j);
    for (let s = 0; s < sides; s++) {
      const angle = s * 2 * Math.PI / sides;
      p.copy(centre).addScaledVector(frames.normals[i], radius * Math.cos(angle))
        .addScaledVector(frames.binormals[i], radius * Math.sin(angle));
      positions.push(p.x, p.y, p.z);
      const a = i * sides + s, b = i * sides + (s + 1) % sides;
      if (i < steps) indices.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return tint(geo, pigment);
}

function makeHead() {
  const paper: THREE.BufferGeometry[] = [];
  const oval = (at: Point, radii: Point, pigment: number, tilt = 0) => {
    const shell = new THREE.SphereGeometry(1, 12, 8);
    shell.scale(...radii).rotateZ(tilt).translate(...at);
    paper.push(tint(shell, pigment));
  };
  const brush = (points: Point[], radii: number[], pigment: number, sides?: number) =>
    paper.push(stroke(points, radii, pigment, sides));

  oval([.026, .006, 0], [.061, .058, .052], crimson);
  oval([-.014, .011, 0], [.054, .053, .055], scarlet);
  // Dark throat behind a clear gap between the upturned snout and the red chin.
  oval([-.020, -.021, 0], [.033, .031, .039], 0x703229);
  oval([-.057, -.040, 0], [.050, .013, .037], crimson, .17);
  oval([-.067, -.034, 0], [.036, .006, .028], 0xed836d, .17);
  oval([-.062, .004, 0], [.053, .020, .040], scarlet, -.08);
  oval([-.095, .013, 0], [.022, .022, .036], crimson);
  for (const side of [-1, 1]) {
    const z = (v: number) => side * v;
    // The two legs of the flying bridle pass under the head hoop to one knot.
    brush([[-.010, -.022, z(.044)], HEAD_KNOT], [.0017, .0014], 0x826748, 4);
    // Flame-like paper scales around the neck. The broad green bases overlap;
    // gold and turquoise points separate against the sky.
    for (let i = 0; i < 5; i++) {
      const ang = Math.PI * (.10 + .20 * i);
      const dy = Math.cos(ang), dx = Math.sin(ang);
      const root: Point = [.025 + .029 * dx, -.003 + .041 * dy, z(.035)];
      const middle: Point = [root[0] + dx * .021, root[1] + dy * .019, z(.044)];
      const tip: Point = [root[0] + .021 + dx * .039, root[1] + dy * .050, z(.044 + .014 * dx)];
      brush([root, middle, tip], [.016, .012, .0005], i % 2 ? jade : 0x4e9a62, 5);
      brush([[root[0]-.004, root[1], z(.047)], [middle[0]-.002, middle[1], z(.056)],
        [tip[0]-.009, tip[1], z(.057)]], [.007, .005, .0005], i % 2 ? gold : 0xaac26b, 5);
    }
    // Paired pronged antlers and a smaller, folded red ear just beneath each.
    brush([[.008, .042, z(.032)], [.014, .085, z(.044)], [.040, .118, z(.054)],
      [.043, .139, z(.061)]], [.009, .006, .004, .0005], gold);
    brush([[.019, .090, z(.046)], [.006, .101, z(.052)], [.007, .116, z(.056)]],
      [.0045, .003, .0005], 0xc9913d);
    brush([[.027, .043, z(.043)], [.044, .072, z(.055)], [.047, .084, z(.066)]],
      [.015, .011, .001], crimson);
    brush([[.024, .047, z(.049)], [.041, .066, z(.060)], [.046, .079, z(.066)]],
      [.005, .005, .0005], gold);
    // The rings and highlight sit on the domed eyes on both sides of the head.
    oval([-.027, .032, z(.044)], [.032, .032, .022], 0x754532);
    oval([-.029, .033, z(.051)], [.028, .027, .019], ivory);
    oval([-.035, .033, z(.065)], [.017, .019, .008], 0xb77b35);
    oval([-.039, .033, z(.070)], [.011, .014, .005], ink);
    oval([-.042, .039, z(.074)], [.0041, .0044, .002], 0xfffae3);
    brush([[-.055, .047, z(.048)], [-.043, .061, z(.046)], [-.018, .063, z(.045)],
      [.013, .071, z(.044)]], [.002, .007, .008, .0006], jade);
    brush([[-.053, .052, z(.050)], [-.038, .063, z(.049)], [-.019, .065, z(.047)]],
      [.001, .0028, .0006], 0xacc76b);
    oval([-.100, .019, z(.029)], [.010, .007, .005], gold, -.2);
    oval([-.103, .020, z(.032)], [.0058, .0041, .003], ink, -.2);
    brush([[-.113, .001, z(.022)], [-.097, -.005, z(.031)], [-.063, -.008, z(.038)],
      [-.033, -.004, z(.046)]], [.002, .0035, .0035, .001], gold);
    for (const x of [-.088, -.060]) {
      brush([[x, -.008, z(.031)], [x + .0007, -.017, z(.032)], [x + .004, -.022, z(.032)]],
        [.0043, .0031, .0003], ivory);
    }
    brush([[-.101, -.041, z(.022)], [-.103, -.034, z(.024)], [-.102, -.027, z(.024)]],
      [.004, .0025, .0004], ivory);
    // Long fine flyaway whisker above the lip, forked paper beard below the chin.
    brush([[-.091, .004, z(.032)], [-.104, -.001, z(.051)], [-.127, .010, z(.058)],
      [-.144, .001, z(.057)], [-.144, -.007, z(.056)]], [.0030, .0024, .0020, .0015, .00035], gold);
    brush([[-.068, -.047, z(.013)], [-.057, -.071, z(.020)], [-.032, -.099, z(.033)],
      [-.024, -.124, z(.022)]], [.0054, .0062, .0032, .0004], crimson, 5);
    brush([[-.054, -.045, z(.022)], [-.047, -.075, z(.030)], [-.015, -.098, z(.038)]],
      [.004, .004, .0004], scarlet, 5);
    brush([[-.027, -.009, z(.048)], [-.012, -.013, z(.050)], [.009, -.003, z(.050)]],
      [.0013, .0033, .0005], gold);
    // Painted cloud curls sweep back from the eyes over the cheek.
    brush([[-.008, .012, z(.052)], [.007, .019, z(.055)], [.022, .030, z(.051)],
      [.032, .029, z(.052)], [.029, .020, z(.057)]], [.001, .0045, .0055, .0033, .0004], jade, 5);
    brush([[.004, -.001, z(.053)], [.017, .008, z(.056)], [.029, .012, z(.056)]],
      [.0007, .0028, .0005], gold, 5);
    oval([.035, .000, z(.052)], [.005, .004, .0018], scarlet);
  }
  // A little brush of gold over the brow marks out the centre ridge.
  brush([[-.060, .028, 0], [-.038, .054, 0], [-.002, .065, 0], [.019, .062, 0]],
    [.003, .006, .005, .001], gold);
  const head = new THREE.Mesh(mergeGeometries(paper)!, colouredPaper());
  head.name = 'dragon-kite-head';
  head.rotation.y = .36; // the nose and far brow are both visible from the south
  return head;
}

function cellPainting() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  // Short strokes soften the edges of the three bright bands, like the dyed
  // paper cells in the outdoor kites. The circular edge is real geometry.
  const red = ctx.createLinearGradient(18, 10, 99, 121);
  red.addColorStop(0, '#e75b38');
  red.addColorStop(.55, '#cf3a2a');
  red.addColorStop(1, '#ae3229');
  ctx.fillStyle = red;
  ctx.fillRect(0, 0, 128, 128);
  function patch(d: string, colour: string) {
    ctx.fillStyle = colour;
    ctx.fill(new Path2D(d));
  }
  patch('M0 0H128V18Q104 12 78 30T29 44Q13 44 0 39Z', '#e9ae42');
  patch('M0 0H128V11Q99 7 75 23T25 38Q10 38 0 32Z', '#278260');
  patch('M0 0H109Q88 7 66 17T22 25L0 21Z', '#365e79');
  patch('M0 108Q23 112 49 96T95 80Q116 77 128 83V128H0Z', '#f3c34e');
  patch('M0 120Q21 126 48 112Q33 126 17 129H0Z', '#e49c3b');
  ctx.strokeStyle = 'rgba(255,246,199,.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke(new Path2D('M10 47Q39 56 72 34 M62 98Q86 81 114 84'));
  ctx.strokeStyle = '#8d5038';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(64, 64, 62.8, 0, 2*Math.PI); ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// The cells cup gently into the wind. They always have a circular silhouette
// when viewed face on, including in the gaps between the stabilising vanes.
function roundCell() {
  const sides = 20, rings = 2;
  const points = [0, 0, .16], uvs = [.5, .5], indices: number[] = [];
  for (let r = 1; r <= rings; r++) {
    const radius = r / rings;
    for (let i = 0; i < sides; i++) {
      const a = 2 * Math.PI * i / sides;
      const x = radius * Math.cos(a), y = radius * Math.sin(a);
      points.push(x, y, .16 * (1 - radius * radius));
      uvs.push(.5 + .49*x, .5 + .49*y);
      const here = 1 + (r-1)*sides + i;
      const next = 1 + (r-1)*sides + (i+1)%sides;
      if (r === 1) indices.push(0, here, next);
      else indices.push(here-sides, here, next, here-sides, next, next-sides);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function stabilisers() {
  const parts = [stroke([[-1.65,.03,-.10], [0,-.03,-.03], [1.65,.03,-.10]],
    [.022,.027,.022], 0x906a44, 5)];
  for (const sign of [-1,1]) {
    const flag = new THREE.BufferGeometry();
    flag.setAttribute('position', new THREE.Float32BufferAttribute([
      sign*1.53,.03,-.09, sign*1.7,.05,-.09, sign*1.77,-.24,-.19, sign*1.67,-.22,-.13,
    ], 3));
    flag.setIndex([0,1,2,0,2,3]);
    flag.computeVertexNormals();
    parts.push(tint(flag, crimson));
  }
  return mergeGeometries(parts)!;
}

export function makeDragonKite() {
  const model = new THREE.Group();
  const head = makeHead();
  const cells = new THREE.InstancedMesh(roundCell(), new THREE.MeshLambertMaterial({
    map: cellPainting(), side: THREE.DoubleSide,
  }), CELL_COUNT);
  cells.name = 'dragon-kite-cells';
  // The last paper discs can be narrower than a CSS pixel in the phone overview.
  // Give each a round pick volume that follows the same instance transform as the paper.
  const cellTargets = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.5), cells.material, CELL_COUNT);
  cellTargets.instanceMatrix = cells.instanceMatrix;
  cellTargets.visible = false;
  const vanes = new THREE.InstancedMesh(stabilisers(), colouredPaper(), CELL_COUNT);
  const knots = new THREE.BufferAttribute(new Float32Array((CELL_COUNT + 1) * 3), 3);
  knots.setUsage(THREE.DynamicDrawUsage);
  const thread = new THREE.Line(
    new THREE.BufferGeometry().setAttribute('position', knots),
    new THREE.LineBasicMaterial({ color: 0x986d49, transparent: true, opacity: .78 }),
  );
  knots.setXYZ(0, .045, .009, -.012);
  // Fixed conservative bounds also let three cull it without a per-frame scan.
  const envelope = new THREE.Sphere(new THREE.Vector3(.52, .24, 0), .70);
  cells.boundingSphere = envelope;
  cellTargets.boundingSphere = envelope;
  vanes.boundingSphere = envelope;
  thread.geometry.boundingSphere = envelope;
  cells.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  vanes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  model.add(head, cells, vanes, thread, cellTargets);
  const pose = new THREE.Object3D();
  function update(time: number) {
    for (let i = 0; i < CELL_COUNT; i++) {
      const u = i / (CELL_COUNT - 1);
      const along = 1 - Math.pow(1-u, 1.28);
      const x = .142 + .858*along;
      const wave = 5.8*x - .85*time;
      pose.position.set(x,
        .39*x - .09*x*x*x + .073*Math.sin(2*Math.PI*x-.42) + x*.085*Math.sin(wave),
        .025 + .075*Math.sin(4.2*x) + x*.058*Math.cos(wave));
      pose.rotation.set(-.44 + .14*Math.sin(wave), -.38 + .19*Math.cos(wave), -.83 + .15*Math.cos(wave+.3), 'YXZ');
      pose.scale.setScalar(.042 * (1 - .68 * u));
      pose.updateMatrix();
      cells.setMatrixAt(i, pose.matrix);
      vanes.setMatrixAt(i, pose.matrix);
      knots.setXYZ(i+1, pose.position.x, pose.position.y, pose.position.z);
    }
    cells.instanceMatrix.needsUpdate = true;
    vanes.instanceMatrix.needsUpdate = true;
    knots.needsUpdate = true;
  }
  update(0);
  head.updateMatrix();
  const tow = new THREE.Vector3(...HEAD_KNOT).applyMatrix4(head.matrix);
  return { model, update, tow, targets: [head, cellTargets] };
}
