// @ts-nocheck
// The sea and the coast, as a Lingnan School wash (海同岸：嶺南畫派暈染).
// The land is bare paper; the water is what gets painted. Colour is laid deepest against the shore,
// carried out to sea until the brush runs dry, and the open sea is left blank (留白). Inside the wash:
// pigment that has collected against the land (積色), back-runs where clear water was dropped into the
// damp colour (撞水), the lie of a broad brush and the gaps it skips (筆觸、飛白), and pigment settling
// into the tooth of the paper (顆粒). The coast itself is the hard, dark edge a wash dries to where it
// met dry paper, with an ink line laid over it only in places (提線), swelling and breaking off.
//
// Three things are drawn, all of them in two draw calls:
// - buildSea() paints the wash on a grid of the map that leaves out the squares with no water in them;
// - the coast is one ribbon along every shoreline, a few screen pixels wide at any zoom.
// Both lay transparent pigment over what is there (the wash multiplies; the ribbon keeps the darker of
// itself and what is under it, so where it folds over itself in a narrow inlet it does not double up).
// Both are drawn before anything else, straight on to the bare paper, so that the feet of the mountains
// (scene/terrain.ts), which thin out to nothing, have the sea to thin out over.

import * as THREE from 'three';
import { DATA } from '../../data/river';
import { GROUND, clamp, seeded } from './constants';

// ---- a small tile of noise that repeats without a seam, one kind in each channel ----
// R, G: soft blotches (where the wash was wetter; back-runs).  B: the tooth of the paper.
// A: long east-west streaks (the lie of a broad brush).
function makeWashTile() {
  const N = 256;
  const rnd = seeded(5521);
  const layer = (px: number, py: number) => {
    const lat = new Float32Array(px * py);
    for (let i = 0; i < lat.length; i++) lat[i] = rnd();
    const out = new Float32Array(N * N);
    for (let y = 0; y < N; y++) {
      const v = (y / N) * py;
      const iy = Math.floor(v);
      let fy = v - iy;
      fy = fy * fy * (3 - 2 * fy);
      const y0 = (iy % py) * px;
      const y1 = ((iy + 1) % py) * px;
      for (let x = 0; x < N; x++) {
        const u = (x / N) * px;
        const ix = Math.floor(u);
        let fx = u - ix;
        fx = fx * fx * (3 - 2 * fx);
        const x0 = ix % px;
        const x1 = (ix + 1) % px;
        const a = lat[y0 + x0] + (lat[y0 + x1] - lat[y0 + x0]) * fx;
        const b = lat[y1 + x0] + (lat[y1 + x1] - lat[y1 + x0]) * fx;
        out[y * N + x] = a + (b - a) * fy;
      }
    }
    return out;
  };
  // Octaves added up, then spread so that every value from 0 to 1 covers the same area: a threshold of
  // 0.8 in the shader then means "the top fifth of the sea", whatever the noise.
  const field = (px: number, py: number, octaves: number, gain: number) => {
    const sum = new Float32Array(N * N);
    let amp = 1;
    for (let o = 0; o < octaves; o++) {
      const l = layer(Math.min(N / 2, px << o), Math.min(N / 2, py << o));
      for (let i = 0; i < sum.length; i++) sum[i] += l[i] * amp;
      amp *= gain;
    }
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < sum.length; i++) {
      if (sum[i] < lo) lo = sum[i];
      if (sum[i] > hi) hi = sum[i];
    }
    const BINS = 1024;
    const hist = new Float32Array(BINS);
    const bin = (v: number) => Math.min(BINS - 1, Math.floor(((v - lo) / (hi - lo)) * BINS));
    for (let i = 0; i < sum.length; i++) hist[bin(sum[i])]++;
    let acc = 0;
    for (let b = 0; b < BINS; b++) {
      acc += hist[b];
      hist[b] = acc / sum.length;
    }
    for (let i = 0; i < sum.length; i++) sum[i] = hist[bin(sum[i])];
    return sum;
  };
  const ch = [field(4, 4, 4, 0.5), field(5, 5, 4, 0.5), field(40, 40, 2, 0.6), field(3, 40, 3, 0.55)];
  const data = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) for (let c = 0; c < 4; c++) data[i * 4 + c] = Math.round(ch[c][i] * 255);
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

// Three passes of a box blur come to a Gaussian of about r + 0.5 texels. Beyond the edge of the map the
// last texel carries on.
function blur(src: Float32Array, w: number, h: number, r: number) {
  const a = Float32Array.from(src);
  const b = new Float32Array(w * h);
  const win = 2 * r + 1;
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) {
      const row = y * w;
      let acc = 0;
      for (let k = -r; k <= r; k++) acc += a[row + Math.min(w - 1, Math.max(0, k))];
      for (let x = 0; x < w; x++) {
        b[row + x] = acc / win;
        acc += a[row + Math.min(w - 1, x + r + 1)] - a[row + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let k = -r; k <= r; k++) acc += b[Math.min(h - 1, Math.max(0, k)) * w + x];
      for (let y = 0; y < h; y++) {
        a[y * w + x] = acc / win;
        acc += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x];
      }
    }
  }
  return a;
}

export function buildSea({ scene, fat }) {
  const B = DATA.bounds;
  const spanX = B.x1 - B.x0;
  const spanZ = B.z1 - B.z0;
  // The paper as the screen shows it: the shaders below write display values, not linear light.
  const uPaper = { value: new THREE.Vector3(((GROUND >> 16) & 255) / 255, ((GROUND >> 8) & 255) / 255, (GROUND & 255) / 255) };
  const uBounds = { value: new THREE.Vector4(B.x0, B.z0, spanX, spanZ) };
  const tile = makeWashTile();

  // ---- 1. Where the water is, and how far each stretch of it lies from land ----
  // R: the water itself, sharp.  G, B, A: the same blurred over about 0.1, 0.4 and 1.0 degrees. Out at
  // sea they read 1; in a bay with land all round they stay low, so sheltered water takes more colour.
  const CW = 1024;
  const CH = 768;
  const canvas = document.createElement('canvas');
  canvas.width = CW;
  canvas.height = CH;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff';
  g.fillRect(0, 0, CW, CH);
  g.fillStyle = '#000';
  for (const poly of DATA.landPolys) {
    g.beginPath();
    poly.forEach(([x, z], i) => {
      const px = ((x - B.x0) / spanX) * CW;
      const py = ((z - B.z0) / spanZ) * CH;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    });
    g.closePath();
    g.fill();
  }
  const sharp = g.getImageData(0, 0, CW, CH).data;

  const Q = 4; // the blurred fields are worked out at a quarter of the size and stretched back
  const LW = CW / Q;
  const LH = CH / Q;
  const water = new Float32Array(LW * LH);
  for (let y = 0; y < LH; y++) {
    for (let x = 0; x < LW; x++) {
      let s = 0;
      for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) s += sharp[((y * Q + j) * CW + x * Q + i) * 4];
      water[y * LW + x] = s / (Q * Q * 255);
    }
  }
  const near = blur(water, LW, LH, 3);
  const wide = blur(water, LW, LH, 13);
  const far = blur(water, LW, LH, 33);

  const seaData = new Uint8Array(CW * CH * 4);
  for (let y = 0; y < CH; y++) {
    const v = Math.min(LH - 1, Math.max(0, (y + 0.5) / Q - 0.5));
    const y0 = Math.floor(v);
    const y1 = Math.min(LH - 1, y0 + 1);
    const fy = v - y0;
    for (let x = 0; x < CW; x++) {
      const u = Math.min(LW - 1, Math.max(0, (x + 0.5) / Q - 0.5));
      const x0 = Math.floor(u);
      const x1 = Math.min(LW - 1, x0 + 1);
      const fx = u - x0;
      const k = (y * CW + x) * 4;
      const at = (f: Float32Array) => {
        const a = f[y0 * LW + x0] + (f[y0 * LW + x1] - f[y0 * LW + x0]) * fx;
        const b = f[y1 * LW + x0] + (f[y1 * LW + x1] - f[y1 * LW + x0]) * fx;
        return Math.round((a + (b - a) * fy) * 255);
      };
      seaData[k] = sharp[k];
      seaData[k + 1] = at(near);
      seaData[k + 2] = at(wide);
      seaData[k + 3] = at(far);
    }
  }
  const seaTex = new THREE.DataTexture(seaData, CW, CH, THREE.RGBAFormat);
  seaTex.wrapS = seaTex.wrapT = THREE.ClampToEdgeWrapping;
  seaTex.minFilter = seaTex.magFilter = THREE.LinearFilter;
  seaTex.needsUpdate = true;

  // ---- 2. The wash ----
  // Only the squares of the map that have water within reach of the colour are drawn at all.
  const GX = 64;
  const GZ = 48;
  const cell = LW / GX; // field texels to a square
  const idx: number[] = [];
  for (let cz = 0; cz < GZ; cz++) {
    for (let cx = 0; cx < GX; cx++) {
      let wet = false;
      for (let y = Math.max(0, cz * cell - 1); y <= Math.min(LH - 1, (cz + 1) * cell) && !wet; y++) {
        for (let x = Math.max(0, cx * cell - 1); x <= Math.min(LW - 1, (cx + 1) * cell); x++) {
          if (water[y * LW + x] > 0.004 && (wide[y * LW + x] < 0.985 || far[y * LW + x] < 0.765)) {
            wet = true;
            break;
          }
        }
      }
      if (!wet) continue;
      const a = cz * (GX + 1) + cx;
      idx.push(a, a + GX + 1, a + 1, a + 1, a + GX + 1, a + GX + 2);
    }
  }
  const grid = new Float32Array((GX + 1) * (GZ + 1) * 3);
  for (let z = 0; z <= GZ; z++) {
    for (let x = 0; x <= GX; x++) {
      const k = (z * (GX + 1) + x) * 3;
      grid[k] = B.x0 + (x / GX) * spanX;
      grid[k + 1] = -0.004;
      grid[k + 2] = B.z0 + (z / GZ) * spanZ;
    }
  }
  const seaGeo = new THREE.BufferGeometry();
  seaGeo.setAttribute('position', new THREE.BufferAttribute(grid, 3));
  seaGeo.setIndex(idx);

  const seaMat = new THREE.ShaderMaterial({
    transparent: false, // with the solid things, which are drawn first; renderOrder puts it first among them
    depthWrite: false,
    // what is already there, times the light the pigment lets through: no pigment, no change
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.SrcColorFactor,
    uniforms: {
      uSea: { value: seaTex },
      uTile: { value: tile },
      uBounds,
      uTime: { value: 0 },
      uDeep: { value: new THREE.Vector3(0.33, 0.46, 0.59) }, // 花青 with a little ink in it
      uShallow: { value: new THREE.Vector3(0.36, 0.54, 0.61) }, // the same let down with green, inshore
    },
    vertexShader: `
      varying vec2 vQ;
      varying vec2 vUvMap;
      uniform vec4 uBounds;
      void main() {
        vQ = position.xz;
        vUvMap = (position.xz - uBounds.xy) / uBounds.zw;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uSea;
      uniform sampler2D uTile;
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      varying vec2 vQ;
      varying vec2 vUvMap;
      void main() {
        vec4 s = texture2D(uSea, vUvMap);
        vec4 a = texture2D(uTile, vQ * 0.71 + vec2(0.37, 0.11));  // slow: where the brush was wetter, and its broad bands
        // faster, turned, and pushed about by the slow one, so the tile never shows as a tile
        vec4 b = texture2D(uTile, vec2(vQ.x * 1.9 - vQ.y * 1.3, vQ.x * 1.3 + vQ.y * 1.9) + (a.rg - 0.5) * 0.22);
        float skip = texture2D(uTile, vQ * vec2(1.6, 2.1) + vec2(uTime * 0.004, a.g * 0.08)).a;
        float tooth = texture2D(uTile, vQ * 6.3).b;

        float water = smoothstep(0.42, 0.58, s.r);
        float shore = 1.0 - smoothstep(0.50, 0.94, s.g);   // 1 against the land, 0 a little way out
        float reach = 1.0 - smoothstep(0.50, 0.98, s.b);   // the same, four times as far
        float far = 1.0 - smoothstep(0.52, 1.00, s.a);     // and ten times

        // 渲染：colour is carried out from the shore until the brush runs dry; how far is uneven, and
        // the last of it breaks up over the tooth of the paper
        // (a long way out only a wisp or two is left)
        float out2 = max(far - 0.5, 0.0);
        float carry = reach * 0.95 + out2 * 0.20 + (a.r - 0.5) * 0.42 + (a.a - 0.5) * 0.22 + (tooth - 0.5) * 0.14;
        float body = smoothstep(0.10, 0.70, carry) * smoothstep(0.0, 0.06, reach + out2 * 0.3);
        float density = body * (0.12 + 0.22 * shore + 0.10 * reach);
        density += 0.22 * shore * shore * shore * body;    // 積色：deepest against the land
        // 虛實：where the brush was dry the colour stops short of the shore and leaves it to the line
        float dry = 1.0 - smoothstep(0.16, 0.40, a.r);
        density *= mix(1.0, smoothstep(0.05, 0.75, 1.0 - shore), dry);

        // 撞水：clear water dropped into the damp wash pushes the pigment aside. It dries pale inside
        // a darker, crinkled rim.
        float k = b.r * 0.62 + a.g * 0.38;
        float bloom = smoothstep(0.690, 0.750, k);
        float rim = 1.0 - smoothstep(0.0, 0.022, abs(k - 0.690));
        density *= 1.0 - 0.34 * bloom;
        density += rim * 0.05 * body;

        density *= 0.80 + 0.40 * a.a;                                              // 筆觸：the bands of a broad brush
        density *= 1.0 - 0.42 * smoothstep(0.86, 0.96, skip) * (1.0 - 0.6 * shore); // 飛白：where it skipped
        density *= 0.88 + 0.24 * tooth;                                            // 顆粒

        vec3 pig = mix(uDeep, uShallow, clamp(shore * 0.55 + (b.g - 0.5) * 0.7, 0.0, 1.0)); // 撞色
        // 留白收邊：the wash runs dry unevenly along all four margins of the scroll (水墨飛白暈染過渡)
        float mNoise = (a.r - 0.5) * 0.065 + (a.a - 0.5) * 0.042 + (tooth - 0.5) * 0.020;
        float mx0 = smoothstep(0.042, 0.102, vUvMap.x + mNoise * 0.65) * smoothstep(0.0, 0.026, vUvMap.x);
        float mx1 = smoothstep(0.936, 0.842, vUvMap.x + mNoise) * smoothstep(1.0, 0.972, vUvMap.x);
        float my0 = smoothstep(0.048, 0.115, vUvMap.y + mNoise) * smoothstep(0.0, 0.026, vUvMap.y);
        float my1 = smoothstep(0.936, 0.830, vUvMap.y + mNoise) * smoothstep(1.0, 0.972, vUvMap.y);
        float margin = mx0 * mx1 * my0 * my1;
        gl_FragColor = vec4(pow(pig, vec3(density * water * margin)), 1.0);
      }
    `,
  });
  const sea = new THREE.Mesh(seaGeo, seaMat);
  sea.renderOrder = -20; // before everything else
  scene.add(sea);

  // ---- 3. The coast ----
  // One ribbon along every shoreline, from the water's edge out to seaward. Its width is set in screen
  // pixels each frame, so it is a brush line at every zoom and not a hairline in one and a road in another.
  {
    const waterAt = (x: number, z: number) => {
      const px = Math.round(((x - B.x0) / spanX) * CW - 0.5);
      const py = Math.round(((z - B.z0) / spanZ) * CH - 0.5);
      if (px < 0 || py < 0 || px >= CW || py >= CH) return 0.5;
      return sharp[(py * CW + px) * 4] / 255;
    };
    const pos: number[] = [];
    const out: number[] = []; // seaward direction (x, z), and how far along it: 0 on the shore, 1 at the outer edge
    const along: number[] = []; // 1: how the brush bears down here (提按), from 0.45 to 1.3
    const index: number[] = [];
    const rnd = seeded(8807);
    for (const stroke of DATA.coast) {
      let pts = stroke;
      const closed = pts.length > 3 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1];
      if (closed) pts = pts.slice(0, -1);
      const n = pts.length;
      if (n < 2) continue;
      const at = (i: number) => pts[closed ? (i + n) % n : Math.min(n - 1, Math.max(0, i))];
      const normals: number[][] = [];
      let length = 0;
      const dist = [0];
      for (let i = 0; i < n; i++) {
        const p = at(i - 1);
        const c = at(i);
        const q = at(i + 1);
        // the two neighbouring edges, each turned a quarter to give its normal; their mean is the join
        let ax = c[0] - p[0];
        let az = c[1] - p[1];
        let bx = q[0] - c[0];
        let bz = q[1] - c[1];
        const al = Math.hypot(ax, az) || 1;
        const bl = Math.hypot(bx, bz) || 1;
        ax /= al; az /= al; bx /= bl; bz /= bl;
        let nx = -(az + bz);
        let nz = ax + bx;
        const nl = Math.hypot(nx, nz);
        if (nl < 1e-4) {
          nx = -bz;
          nz = bx;
        } else {
          nx /= nl;
          nz /= nl;
        }
        // a mitre keeps the band its full width round a corner, up to a point
        const mitre = Math.min(1.8, 1 / Math.max(0.3, Math.abs(nx * -bz + nz * bx)));
        normals.push([nx * mitre, nz * mitre]);
        if (i > 0) length += Math.hypot(c[0] - pts[i - 1][0], c[1] - pts[i - 1][1]);
        dist[i] = length;
      }
      if (closed) length += Math.hypot(pts[0][0] - pts[n - 1][0], pts[0][1] - pts[n - 1][1]);
      // Which side is the sea: ask the map a little way out on either side, at a few places.
      let vote = 0;
      const step = Math.max(1, Math.floor(n / 24));
      for (let i = 0; i < n; i += step) {
        const [x, z] = pts[i];
        const [nx, nz] = normals[i];
        for (const e of [0.012, 0.03]) vote += waterAt(x + nx * e, z + nz * e) - waterAt(x - nx * e, z - nz * e);
      }
      let sign = vote >= 0 ? 1 : -1;
      if (closed && Math.abs(vote) < 0.5) {
        // too small an island for the map to tell: the sea is outside the loop
        let area = 0;
        for (let i = 0; i < n; i++) area += pts[i][0] * at(i + 1)[1] - at(i + 1)[0] * pts[i][1];
        sign = area > 0 ? -1 : 1;
      }
      // a rock gets a touch of the brush, a mainland a full stroke
      const size = clamp(length / 0.45, 0.42, 1);
      const phase = rnd() * 40;
      const first = pos.length / 3;
      for (let i = 0; i < n; i++) {
        const [x, z] = pts[i];
        const [nx, nz] = normals[i];
        const d = dist[i] * 9 + phase;
        const swell = 0.5 + 0.5 * Math.sin(d) * Math.sin(d * 0.37 + 1.3) + 0.22 * Math.sin(d * 2.9);
        const w = size * clamp(0.55 + 0.75 * swell, 0.45, 1.3);
        for (const side of [-0.14, 1]) {
          pos.push(x, -0.0025, z);
          out.push(nx * sign, nz * sign, side);
          along.push(w);
        }
      }
      const last = closed ? n : n - 1;
      for (let i = 0; i < last; i++) {
        const a = first + i * 2;
        const b = first + ((i + 1) % n) * 2;
        index.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('aOut', new THREE.Float32BufferAttribute(out, 3));
    geo.setAttribute('aBear', new THREE.Float32BufferAttribute(along, 1));
    geo.setIndex(index);
    const uWidth = { value: 0.01 };
    const mat = new THREE.ShaderMaterial({
      transparent: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      // the darker of the line and what lies under it: the line never doubles up on itself
      blending: THREE.CustomBlending,
      blendEquation: THREE.MinEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      uniforms: {
        uTile: { value: tile },
        uPaper,
        uBounds,
        uWidth,
        uWash: { value: new THREE.Vector3(0.29, 0.46, 0.62) },
        uInk: { value: new THREE.Vector3(0.17, 0.28, 0.39) },
      },
      vertexShader: `
        attribute vec3 aOut;
        attribute float aBear;
        uniform float uWidth;
        uniform vec4 uBounds;
        varying float vV;
        varying float vBear;
        varying float vShade;
        varying vec2 vQ;
        varying vec2 vUvMap;
        void main() {
          vec3 p = position;
          p.xz += aOut.xy * aOut.z * uWidth * aBear;
          vV = aOut.z;
          vBear = aBear;
          vShade = dot(normalize(aOut.xy), vec2(0.60, 0.80)); // shores that face south-east lie in shade
          vQ = position.xz;
          vUvMap = (position.xz - uBounds.xy) / uBounds.zw;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uTile;
        uniform vec3 uPaper;
        uniform vec3 uWash;
        uniform vec3 uInk;
        varying float vV;
        varying float vBear;
        varying float vShade;
        varying vec2 vQ;
        varying vec2 vUvMap;
        void main() {
          float v = max(vV, 0.0);
          vec4 n = texture2D(uTile, vQ * 2.3 + 0.31);
          float tooth = texture2D(uTile, vQ * 7.0).b;
          float dry = 1.0 - smoothstep(0.16, 0.40, texture2D(uTile, vQ * 0.71 + vec2(0.37, 0.11)).r); // as in the wash
          // 積邊：a wash dries darkest along the edge where it met dry paper
          float pool = exp(-v * 3.4) * (1.0 - smoothstep(0.72, 1.0, v)) * (0.50 + 0.45 * n.g) * (1.0 - 0.75 * dry);
          // 提線：an ink line over that edge, where the brush bears down; it thins and breaks as it lifts
          float press = smoothstep(0.46, 0.74, n.r + 0.16 * vShade + 0.10 * dry);
          float reachV = 0.05 + 0.13 * press;
          float line = (1.0 - smoothstep(reachV * 0.45, reachV, v)) * press;
          line *= smoothstep(0.30, 0.58, tooth + press * 0.36);
          float density = pool + line * 0.70;
          vec3 pig = mix(uWash, uInk, line * 0.9);
          float mNoise = (texture2D(uTile, vQ * 0.71 + vec2(0.37, 0.11)).r - 0.5) * 0.058 + (n.g - 0.5) * 0.032;
          float mx0 = smoothstep(0.034, 0.094, vUvMap.x + mNoise * 0.65) * smoothstep(0.0, 0.022, vUvMap.x);
          float mx1 = smoothstep(0.950, 0.858, vUvMap.x + mNoise) * smoothstep(1.0, 0.968, vUvMap.x);
          float my0 = smoothstep(0.038, 0.098, vUvMap.y + mNoise) * smoothstep(0.0, 0.022, vUvMap.y);
          float my1 = smoothstep(0.950, 0.848, vUvMap.y + mNoise) * smoothstep(1.0, 0.968, vUvMap.y);
          float margin = mx0 * mx1 * my0 * my1;
          gl_FragColor = vec4(uPaper * pow(pig, vec3(density * margin)), 1.0);
        }
      `,
    });
    const coast = new THREE.Mesh(geo, mat);
    coast.renderOrder = -19;
    coast.frustumCulled = false; // it runs the length of the map
    const dir = new THREE.Vector3();
    const view = new THREE.Vector2();
    const BAND_PX = 5.5;
    coast.onBeforeRender = (renderer, _scene, camera) => {
      // how much ground one CSS pixel covers where the middle of the view meets it
      camera.getWorldDirection(dir);
      const t = dir.y < -0.02 ? -camera.position.y / dir.y : 12;
      renderer.getSize(view);
      const px = (2 * t * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(1, view.y);
      uWidth.value = clamp(px * BAND_PX, 0.004, 0.05) * fat;
    };
    scene.add(coast);
  }

  return { seaMat, washTile: tile }; // the mountains are washed over the same tile (scene/terrain.ts)
}
