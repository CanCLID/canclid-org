// @ts-nocheck
// Lingnan School wet-wash shader pipeline (嶺南畫派撞水撞色渲染) + Syun-paper full-screen post pass.
import * as THREE from 'three';
import { reportSharedFaces } from './coplanar';
import { GROUND, clamp, lerp, seeded } from './constants';

export function createLingnaamWashSystem({ TEX, fat }) {
  // ============================================================================
  // 4b. LINGNAN WASH（嶺南畫派渲染）— every sight, ship, bridge and tree goes through this.
  // Turns a model from flat cel + hard ink edges into wet washes on paper: form comes from tone,
  // pigment thins on lit faces and pools in shade, warm and cool run into each other (撞水撞色),
  // the foot melts into the paper (留白), and what is left of the edge lines is pale, broken ink.
  // standTown() calls lingnaamWash() on whatever it places. Call it yourself first only to pass options
  // (see 清暉園), or for things that never pass through standTown (ships, the bridge, mountain trees).
  // ============================================================================
  const WASH_NOISE = `
    float wHash(vec3 p) {
      p = fract(p * 0.3183099 + 0.1);
      p *= 17.0;
      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }
    float wNoise(vec3 x) {
      vec3 i = floor(x);
      vec3 f = fract(x);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(mix(wHash(i), wHash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(wHash(i + vec3(0.0, 1.0, 0.0)), wHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
        mix(mix(wHash(i + vec3(0.0, 0.0, 1.0)), wHash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(wHash(i + vec3(0.0, 1.0, 1.0)), wHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
        f.z
      );
    }
    float wFbm(vec3 p) {
      return 0.5 * wNoise(p) + 0.3 * wNoise(p * 2.03 + 7.1) + 0.2 * wNoise(p * 4.1 + 3.7);
    }
  `;
  // Two-dimensional noise for the strokes of the brush (筆觸), see WASH_FRAG.
  const WASH_STROKE_NOISE = `
    float wNoise2(vec2 x) {
      vec2 i = floor(x);
      vec2 f = fract(x);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(wHash(vec3(i, 3.7)), wHash(vec3(i + vec2(1.0, 0.0), 3.7)), f.x),
        mix(wHash(vec3(i + vec2(0.0, 1.0), 3.7)), wHash(vec3(i + vec2(1.0, 1.0), 3.7)), f.x),
        f.y
      );
    }
  `;
  const WASH_PAPER = new THREE.Color(GROUND);
  const WASH_SUN = new THREE.Vector3(-0.70, 0.48, 0.53).normalize(); // 側光：左前上方，令屋面有明暗轉折
  const BRUSH_CSS_PX = 1.57; // how wide one cell of the stroke noise is on the page, in CSS pixels
  const washBrushU = { value: 2 }; // the same in pixels of the drawing buffer, set in resizeWash()
  const WASH_VERT = `
    invariant gl_Position; // must land on exactly the depth laid down by WASH_DEPTH_VERT
    uniform mat3 uMapMatrix;
    uniform mat4 uInv;
    attribute float aH;
    #ifdef WASH_BATCH
      attribute vec4 aTint; // rgb: the part's colour; a: 1 for one touch of the brush, plus 2 if it is lit
      flat varying vec3 vTint;
      flat varying vec2 vKind;
    #endif
    varying vec3 vW;
    varying vec3 vQ; // position in the sight's own frame: stains stay put while it rises or sails
    varying vec3 vN;
    varying vec2 vUv;
    varying vec2 vUv0;
    varying float vH;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vW = wp.xyz;
      vQ = (uInv * wp).xyz;
      vN = normalize(mat3(modelMatrix) * normal);
      vUv0 = uv;
      vH = aH;
      #ifdef WASH_BATCH
        vTint = aTint.rgb;
        vKind = vec2(mod(aTint.a, 2.0), step(1.5, aTint.a));
      #endif
      vUv = (uMapMatrix * vec3(uv, 1.0)).xy;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;
  const WASH_FRAG = `
    #ifdef WASH_BATCH
      // parts of many colours folded into one mesh (see bakeWash): what was a uniform comes with the vertex
      flat varying vec3 vTint;
      flat varying vec2 vKind;
      #define uColor vTint
      #define uAccent vKind.x
      #define uLit vKind.y
    #else
      uniform vec3 uColor;
      uniform float uLit;
      uniform float uAccent;
    #endif
    uniform vec3 uPaper;
    uniform vec3 uSun;
    uniform sampler2D uMap;
    uniform float uUseMap;
    uniform float uSoft;
    uniform float uRock;
    uniform float uFoot;
    uniform float uFade;
    uniform float uBrushPx;
    varying vec3 vW;
    varying vec3 vQ;
    varying vec3 vN;
    varying vec2 vUv;
    varying vec2 vUv0;
    varying float vH;
    ${WASH_NOISE}
    ${WASH_STROKE_NOISE}
    void main() {
      // Pigment: the part's own colour, with its tile and brick ruling as painted.
      vec3 pig = uColor;
      if (uUseMap > 0.5) pig *= texture2D(uMap, vUv).rgb;
      float lum = dot(pig, vec3(0.2126, 0.7152, 0.0722));
      // 色要飽和而通透：greyish pigments are pushed furthest, so slate reads as 花青 and timber as 赭石.
      float hi = max(pig.r, max(pig.g, pig.b));
      float chroma = (hi - min(pig.r, min(pig.g, pig.b))) / max(hi, 0.001);
      pig = max(mix(vec3(lum), pig, mix(1.90, mix(0.86, 1.10, uAccent), smoothstep(0.20, 0.65, chroma))), 0.0);
      pig = mix(vec3(0.026, 0.032, 0.040), pig, smoothstep(0.0, 0.035, lum)); // 濃墨帶花青，唔係死黑

      float n1 = smoothstep(0.22, 0.78, wFbm(vQ * 20.0));          // 水漬：水多水少
      float n2 = smoothstep(0.20, 0.80, wNoise(vQ * 9.0 + 11.0));  // 撞色：冷暖互滲
      // 筆觸: the wash is laid in level sweeps of the brush, long along a wall or an eave and fine across it.
      // Sweeps belong to what is built flat: walls, pitched roofs, terraces. A rounded form (a dome, a drum
      // tower, a crag, a lion's head) keeps its plain wet wash, where swept level it would read as strata or
      // as hoops; so does a part that is one touch of the brush (a column, a rail, a trunk), and so does
      // water, mostly. bend2 is how fast the normal turns along the surface, squared: of the order of
      // 1 / radius^2 in the sight's own units, and nothing at all on a flat face.
      // Every derivative is taken here, outside the branch below.
      vec3 qx = dFdx(vQ);
      vec3 qy = dFdy(vQ);
      vec3 nw = fwidth(vN);
      float bend2 = dot(nw, nw) / max(dot(qx, qx) + dot(qy, qy), 1e-14);
      float touch = (uSoft > 0.5 || uRock > 0.5 ? 0.4 : 1.0) * (1.0 - uAccent) * (1.0 - smoothstep(0.1, 1.5, bend2));
      #ifdef WASH_MOVING
        touch = 0.0; // a part that moves inside its sight (a lion's leg, a paddle): vQ slides over it, and so would the sweeps
      #endif
      float grain = 0.5;
      if (touch > 0.0) {
        // A sweep is as wide on the paper wherever it falls (uBrushPx), as a brush is: the noise is read at
        // the octave that puts one cell on that many pixels, cross-faded with the next, so a far sight is
        // not left with strokes finer than a pixel (they would shimmer as the page scrolls) nor a near one
        // with broad bands. On a level face (a terrace, a deck) there is no height to run across: z stands in.
        vec3 faceN = cross(qx, qy);
        float level = step(0.8464 * dot(faceN, faceN), faceN.y * faceN.y);
        vec2 sq = vec2((vQ.x + 0.62 * vQ.z) * 0.035, vQ.y + level * vQ.z);
        vec2 sw = abs(vec2((qx.x + 0.62 * qx.z) * 0.035, qx.y + level * qx.z)) + abs(vec2((qy.x + 0.62 * qy.z) * 0.035, qy.y + level * qy.z));
        float sLod = -log2(max(max(sw.x, sw.y), 1e-7) * uBrushPx);
        float sAt = exp2(floor(sLod));
        float sMix = fract(sLod);
        // two octaves mixed are flatter than one: the last factor brings the contrast back
        grain = 0.5 + (mix(wNoise2(sq * sAt), wNoise2(sq * sAt * 2.0), sMix) - 0.5) * (1.0 + 1.657 * sMix * (1.0 - sMix));
      }

      vec3 N = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
      vec3 V = normalize(cameraPosition - vW);
      float shade = mix(1.0, smoothstep(-0.25, 0.45, dot(N, uSun) + (n1 - 0.5) * 0.45), uLit);
      float rim = pow(1.0 - abs(dot(N, V)), 2.5) * uLit;

      pig *= mix(vec3(0.90, 0.98, 1.08), vec3(1.10, 1.00, 0.88), n2);
      vec3 p = mix(pig * vec3(0.58, 0.63, 0.70), pig, shade);      // 暗面罩一層花青淡墨

      // How much pigment lies on the paper. Above 1 the wash has pooled and dries darker.
      float density = mix(1.04, 0.74, shade * uLit);
      density *= mix(0.60, 1.0, smoothstep(0.02, 0.22, lum));      // 深色大面用淡墨，濃墨留畀積色位
      density *= 0.66 + 0.62 * n1;
      density += rim * 0.30;                                       // 邊位積色
      density += (1.0 - smoothstep(0.0, 0.30, vH)) * 0.34 * uLit;  // 顏色向下積：簷口、牆腳偏深
      density *= mix(1.0, 0.78, smoothstep(0.72, 1.0, vH) * uLit); // 脊位留白受光
      density += (1.0 - smoothstep(0.0, 0.035, abs(n1 - 0.52))) * 0.08; // 水痕
      density *= 1.0 + 0.70 * touch * (grain - 0.5);                 // 筆觸：一掃深、一掃淺
      // 飛白: where the wash had little water (n1) the hairs of the brush part, and on a lit face the paper shows between them
      density *= 1.0 - 0.60 * touch * smoothstep(0.60, 0.74, grain) * (1.0 - smoothstep(0.35, 0.75, n1)) * smoothstep(0.50, 0.95, shade) * uLit;
      density = mix(density, max(density, 0.96), uAccent);         // 柱、欄、燈籠：一筆濃色
      if (uRock > 0.5) {
        // 假山石：直落嘅皴筆，暗面多、受光面少
        float seon = smoothstep(0.44, 0.60, wFbm(vec3(vQ.x * 72.0, vQ.y * 10.0, vQ.z * 72.0)));
        float wet = seon * mix(0.95, 0.40, shade);
        p = mix(p, vec3(0.040, 0.052, 0.068), wet);
        density += wet * 0.70;
      }

      float alpha = 1.0;
      if (uSoft > 0.5) {
        // Flat water: a thin wash whose edge runs out unevenly.
        float e = uSoft < 1.5
          ? min(min(vUv0.x, 1.0 - vUv0.x), min(vUv0.y, 1.0 - vUv0.y))
          : 0.5 - length(vUv0 - 0.5);
        alpha = smoothstep(0.0, 0.20, e + (n2 - 0.5) * 0.30 + (n1 - 0.5) * 0.10);
        density *= 0.62;
      } else {
        // 留白：near the ground the wash thins out into the paper.
        density *= mix(1.0, mix(mix(0.32, 0.72, uAccent), 1.0, smoothstep(0.0, 0.022, vW.y)), uFoot);
      }

      // Transparent pigment over paper: thin washes stay clean and saturated instead of going chalky.
      gl_FragColor = vec4(uPaper * pow(p, vec3(max(density, 0.0))), alpha * uFade); // uFade: see setFade in lingnaamWash()
      #include <colorspace_fragment>
    }
  `;

  function makeWashMat(src, soft, accent, rock, invU, foot, fadeU) {
    const map = src.map || null;
    if (map) map.updateMatrix();
    const mat = new THREE.ShaderMaterial({
      side: src.side,
      transparent: soft > 0,
      depthWrite: soft === 0,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
      uniforms: {
        uColor: { value: src.color ? src.color.clone() : new THREE.Color(0xffffff) },
        uMap: { value: map },
        uUseMap: { value: map ? 1 : 0 },
        uMapMatrix: { value: map ? map.matrix : new THREE.Matrix3() },
        uLit: { value: src.isMeshToonMaterial ? 1 : 0 },
        uSoft: { value: soft },
        uAccent: { value: accent },
        uRock: { value: rock },
        uFoot: { value: foot },
        uFade: fadeU,
        uInv: invU,
        uPaper: { value: WASH_PAPER },
        uSun: { value: WASH_SUN },
        uBrushPx: washBrushU,
      },
      vertexShader: WASH_VERT,
      fragmentShader: WASH_FRAG,
    });
    // Parts whose materials agree on all of this differ only in colour, accent and lit, which can ride on
    // the vertices: bakeWash() folds them into one mesh.
    mat.userData.fold = `${src.side}:${soft}:${rock}:${map ? map.uuid : '-'}`;
    return mat;
  }
  // The same wash for a mesh that carries its colours on its vertices (aTint).
  // moving: the mesh is a part that moves inside its sight. The stains are pinned to the sight's frame and
  // slide over such a part as it turns: too broad to notice in a stain, plain to see in the sweeps of
  // the brush, so it is given none.
  function makeWashBatchMat(from, moving = false) {
    return new THREE.ShaderMaterial({
      side: from.side,
      transparent: from.transparent,
      depthWrite: from.depthWrite,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
      defines: moving ? { WASH_BATCH: '', WASH_MOVING: '' } : { WASH_BATCH: '' },
      uniforms: from.uniforms, // the very same objects: uInv is kept current through them
      vertexShader: WASH_VERT,
      fragmentShader: WASH_FRAG,
    });
  }

  // What is left of the edge lines: pale ink that breaks off and picks up again (斷筆).
  function makeWashLineMat(invU, foot, fadeU) {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uInk: { value: new THREE.Color(0x2a2f36) }, uInv: invU, uFoot: { value: foot }, uFade: fadeU },
      vertexShader: `
        uniform mat4 uInv;
        varying vec3 vW;
        varying vec3 vQ;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vW = wp.xyz;
          vQ = (uInv * wp).xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uInk;
        uniform float uFoot;
        uniform float uFade;
        varying vec3 vW;
        varying vec3 vQ;
        ${WASH_NOISE}
        void main() {
          float a = smoothstep(0.34, 0.54, wFbm(vQ * 48.0)) * 0.62;
          a *= mix(1.0, mix(0.20, 1.0, smoothstep(0.0, 0.022, vW.y)), uFoot);
          gl_FragColor = vec4(uInk, a * uFade);
          #include <colorspace_fragment>
        }
      `,
    });
  }

  // Brush outline (筆觸輪廓): a part's back faces, pushed out past its silhouette along smoothed normals.
  // The push swells and thins along the stroke (頓挫) and the ink breaks up where the brush runs dry (飛白).
  const washRes = new THREE.Vector2(1, 1); // drawing-buffer size in device pixels, kept current in size()
  const washResU = { value: washRes };
  const washStrokeWidthU = { value: 1.3 }; // device pixels, set in size()
  function makeWashStrokeMat(invU, foot, fadeU) {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uInk: { value: new THREE.Color(0x20252b) },
        uSun: { value: WASH_SUN },
        uRes: washResU,
        uWidth: washStrokeWidthU,
        uInv: invU,
        uFoot: { value: foot },
        uFade: fadeU,
      },
      vertexShader: `
        attribute vec3 aSN;
        uniform vec2 uRes;
        uniform vec3 uSun;
        uniform float uWidth;
        uniform mat4 uInv;
        varying vec3 vW;
        varying vec3 vQ;
        varying float vBody;
        ${WASH_NOISE}
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vW = wp.xyz;
          vQ = (uInv * wp).xyz;
          vec4 clip = projectionMatrix * viewMatrix * wp;
          vec3 nW = normalize(mat3(modelMatrix) * aSN);
          vec3 nV = mat3(viewMatrix) * nW;
          vec2 dir = nV.xy / max(length(nV.xy), 0.30);
          // 線分陰陽：heavy on the side turned from the light, a hair or nothing on the lit side
          float shadeSide = 1.0 - smoothstep(-0.35, 0.55, dot(nW, uSun));
          vBody = smoothstep(0.25, 0.75, wFbm(vQ * 26.0)) * mix(0.25, 1.0, shadeSide);
          clip.xy += dir * uWidth * mix(0.15, 1.90, vBody) / uRes * 2.0 * clip.w;
          gl_Position = clip;
        }
      `,
      fragmentShader: `
        uniform vec3 uInk;
        uniform float uFoot;
        uniform float uFade;
        varying vec3 vW;
        varying vec3 vQ;
        varying float vBody;
        ${WASH_NOISE}
        void main() {
          float dry = smoothstep(0.30, 0.52, wFbm(vQ * 44.0));         // 飛白：枯筆斷開
          float gone = smoothstep(0.36, 0.56, wFbm(vQ * 13.0 + 5.0));  // 意到筆不到：成段唔畫
          float a = dry * gone * mix(0.30, 0.86, vBody);              // 筆重墨濃、筆輕墨淡
          a *= mix(1.0, smoothstep(0.004, 0.028, vW.y), uFoot);
          gl_FragColor = vec4(uInk, a * uFade);
          #include <colorspace_fragment>
        }
      `,
    });
  }

  // Normals averaged over every vertex sharing a position, so the outline shell stays closed at hard corners.
  function addSmoothNormals(geo) {
    if (geo.getAttribute('aSN')) return;
    const pos = geo.getAttribute('position');
    const nor = geo.getAttribute('normal');
    const keyOf = (i) => `${Math.round(pos.getX(i) * 2e4)},${Math.round(pos.getY(i) * 2e4)},${Math.round(pos.getZ(i) * 2e4)}`;
    const sums = new Map();
    for (let i = 0; i < pos.count; i++) {
      const k = keyOf(i);
      const s = sums.get(k) || [0, 0, 0];
      s[0] += nor.getX(i);
      s[1] += nor.getY(i);
      s[2] += nor.getZ(i);
      sums.set(k, s);
    }
    const out = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const s = sums.get(keyOf(i));
      const l = Math.hypot(s[0], s[1], s[2]) || 1;
      out[i * 3] = s[0] / l;
      out[i * 3 + 1] = s[1] / l;
      out[i * 3 + 2] = s[2] / l;
    }
    geo.setAttribute('aSN', new THREE.BufferAttribute(out, 3));
  }

  // Foliage as wet dabs (點葉): pale broad dabs first, then smaller and deeper ones, then a few touches of dark ink.
  const washFoliage = {};
  function washFoliageTex(kind) {
    if (washFoliage[kind]) return washFoliage[kind];
    const r = seeded({ kapok: 7101, pine: 7102, leaf: 7103, plum: 7104, palm: 7105, waterpine: 7106, coconut: 7107 }[kind]);
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.translate(128, 128);
    const done = () => {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      washFoliage[kind] = t;
      return t;
    };
    if (kind === 'coconut') {
      // 湛江雷州椰子樹：優雅彎垂羽狀長椰葉與細密羽裂小葉筆觸
      g.lineCap = 'round';
      for (let f = 0; f < 11; f++) {
        const fa = (f / 11) * Math.PI * 2 + (r() - 0.5) * 0.25;
        const reach = 74 + r() * 34;
        const droop = 18 + r() * 18;
        g.save();
        g.rotate(fa);
        g.strokeStyle = f % 2 ? 'rgba(46, 112, 66, 0.72)' : 'rgba(72, 140, 82, 0.68)';
        g.lineWidth = 3.2;
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(reach * 0.52, -12, reach, droop);
        g.stroke();
        for (let lf = 0.16; lf <= 0.98; lf += 0.08) {
          const px = reach * lf;
          const py = -12 * 2 * lf * (1 - lf) + droop * lf * lf;
          const pin = (1 - Math.abs(lf - 0.5) * 1.1) * 18 + 6;
          for (const side of [-1, 1]) {
            g.strokeStyle = lf > 0.65 ? 'rgba(98, 162, 92, 0.58)' : 'rgba(34, 88, 54, 0.62)';
            g.lineWidth = 1.9;
            g.beginPath();
            g.moveTo(px, py);
            g.lineTo(px + 8, py + side * pin);
            g.stroke();
          }
        }
        g.restore();
      }
      return done();
    }
    if (kind === 'waterpine') {
      // 嶺南水松：水平舒展微垂羽狀軟葉層，翠青主調撞入少許秋冬赭金尖梢
      g.lineCap = 'round';
      for (let i = 0; i < 58; i++) {
        const t = i / 58;
        const ang = r() * Math.PI * 2;
        const dist = Math.pow(r(), 0.65) * 86;
        const x = Math.cos(ang) * dist;
        const y = Math.sin(ang) * dist * 0.62;
        const russet = dist > 56 && r() > 0.54;
        const [cr, cg, cb] = russet ? [188, 108, 54] : t < 0.4 ? [76, 134, 108] : [38, 92, 78];
        g.strokeStyle = `rgba(${cr},${cg},${cb},${lerp(0.36, 0.72, t)})`;
        g.lineWidth = lerp(9, 3.2, t);
        g.beginPath();
        g.moveTo(x - 14, y - 2);
        g.quadraticCurveTo(x, y + 3, x + 14, y + 6);
        g.stroke();
      }
      for (let i = 0; i < 12; i++) {
        const ang = r() * Math.PI * 2;
        const dist = r() * 58;
        g.strokeStyle = 'rgba(24, 38, 38, 0.52)';
        g.lineWidth = 2.2;
        g.beginPath();
        g.moveTo(Math.cos(ang) * dist - 6, Math.sin(ang) * dist * 0.55);
        g.lineTo(Math.cos(ang) * dist + 6, Math.sin(ang) * dist * 0.55 + 3);
        g.stroke();
      }
      return done();
    }
    if (kind === 'palm') {
      // 蒲葵：each frond one loaded stroke that thins towards its tip, pale ones first, ink last
      g.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) {
        for (let f = 0; f < 13; f++) {
          const fa = (f / 13) * Math.PI * 2 + (r() - 0.5) * 0.3;
          const reach = 62 + r() * 34;
          const droop = 10 + r() * 16;
          const steps = 9;
          for (let k = 0; k < steps; k++) {
            const u0 = k / steps;
            const u1 = (k + 1) / steps;
            const at = (u) => [Math.cos(fa) * reach * u, Math.sin(fa) * reach * u * 0.8 + droop * u * u];
            const [x0, y0] = at(u0);
            const [x1, y1] = at(u1);
            g.strokeStyle = pass === 0 ? `rgba(74,122,98,${0.42 - u0 * 0.2})` : `rgba(26,44,46,${0.5 - u0 * 0.3})`;
            g.lineWidth = pass === 0 ? lerp(15, 3, u0) : lerp(4.5, 1, u0);
            g.beginPath();
            g.moveTo(x0, y0);
            g.lineTo(x1, y1);
            g.stroke();
          }
        }
      }
      return done();
    }
    const tones =
      kind === 'kapok'
        ? [[204, 58, 38], [232, 104, 70], [160, 36, 30]]
        : kind === 'plum'
          ? [[226, 138, 150], [246, 220, 224], [188, 66, 82]]
          : kind === 'pine'
            ? [[40, 78, 80], [72, 110, 98], [28, 52, 62]]
            : [[50, 100, 86], [92, 138, 112], [32, 64, 70]];
    const dab = (x, y, rad, [cr, cg, cb], a) => {
      // a wet dab keeps its strength to the rim, then stops: the dried edge of a wash
      const grd = g.createRadialGradient(x, y, rad * 0.1, x, y, rad);
      grd.addColorStop(0, `rgba(${cr},${cg},${cb},${a * 0.72})`);
      grd.addColorStop(0.78, `rgba(${cr},${cg},${cb},${a * 0.88})`);
      grd.addColorStop(0.92, `rgba(${cr},${cg},${cb},${a})`);
      grd.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      g.fillStyle = grd;
      g.beginPath();
      g.arc(x, y, rad, 0, Math.PI * 2);
      g.fill();
    };
    const warm = kind === 'kapok' || kind === 'plum';
    const n = warm ? 48 : 64;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const ang = r() * Math.PI * 2;
      const dist = Math.pow(r(), 0.62) * 78;
      const rad = lerp(28, 9, t) * (0.7 + r() * 0.6);
      dab(Math.cos(ang) * dist, Math.sin(ang) * dist * 0.74 + 6, rad, tones[t < 0.3 ? 1 : t < 0.78 ? 0 : 2], lerp(0.26, 0.70, t));
    }
    for (let i = 0; i < (warm ? 6 : 14); i++) {
      const ang = r() * Math.PI * 2;
      const dist = Math.pow(r(), 0.8) * 68;
      dab(Math.cos(ang) * dist + 10, Math.sin(ang) * dist * 0.6 + 18, 5 + r() * 7, [22, 28, 34], warm ? 0.46 : 0.60);
    }
    if (warm) {
      // 撞粉：a few pale warm touches dropped into the wet red
      for (let i = 0; i < 9; i++) {
        const ang = r() * Math.PI * 2;
        const dist = Math.pow(r(), 0.7) * 66;
        dab(Math.cos(ang) * dist - 8, Math.sin(ang) * dist * 0.7 - 6, 5 + r() * 6, kind === 'plum' ? [252, 244, 240] : [250, 206, 160], 0.50);
      }
    }
    return done();
  }

  // Mist (雲氣): a soft bank the colour of the paper, drifting across the foot of a sight.
  let washMistTex = null;
  function makeWashMist(x, y, z, w, h) {
    if (!washMistTex) {
      const r = seeded(7201);
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const g = c.getContext('2d');
      for (let i = 0; i < 22; i++) {
        const cx = 58 + r() * 140;
        const cy = 52 + r() * 24;
        const rad = 18 + r() * 24;
        const grd = g.createRadialGradient(cx, cy, 2, cx, cy, rad);
        grd.addColorStop(0, 'rgba(245,245,245,0.42)');
        grd.addColorStop(1, 'rgba(245,245,245,0)');
        g.fillStyle = grd;
        g.beginPath();
        g.arc(cx, cy, rad, 0, Math.PI * 2);
        g.fill();
      }
      washMistTex = new THREE.CanvasTexture(c);
      washMistTex.colorSpace = THREE.SRGBColorSpace;
    }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: washMistTex, transparent: true, depthWrite: false, opacity: 0.9 }));
    sp.position.set(x, y, z);
    sp.scale.set(w, h, 1);
    sp.renderOrder = 2;
    return sp;
  }

  // A pale, uneven pool of wash for a sight to stand in, in place of a hard-edged plinth.
  function makeGroundWash(w, d) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uTint: { value: new THREE.Color(0xb4c2c8) } },
        vertexShader: `
          varying vec2 vUv0;
          varying vec3 vW;
          void main() {
            vUv0 = uv;
            vW = position * 1.35; // the quad's own frame, so the pool keeps its shape wherever it sits
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uTint;
          varying vec2 vUv0;
          varying vec3 vW;
          ${WASH_NOISE}
          void main() {
            float n = smoothstep(0.22, 0.78, wFbm(vW * 14.0));
            float r = length((vUv0 - 0.5) * 2.0);
            float a = (1.0 - smoothstep(0.30, 1.0, r + (n - 0.5) * 0.70)) * (0.36 + 0.40 * n) * (1.0 - smoothstep(0.78, 0.98, r));
            gl_FragColor = vec4(uTint, a);
            #include <colorspace_fragment>
          }
        `,
      }),
    );
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = -2;
    return m;
  }

  // Comparison aid: open the page with ?nowash to see every model as it was before the wash.
  const WASH_OFF = new URLSearchParams(window.location.search).has('nowash');

  // Depth pre-pass (先定形，後上色). The wash is by far the dearest shader in the scene, and a baked sight is
  // no longer drawn front to back, so walls hidden behind other walls would all be painted and then
  // covered. Each sight therefore lays down its depth first with this free shader; the wash then runs
  // only on what is seen.
  const WASH_DEPTH_VERT = `
    invariant gl_Position;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;
  const washDepthMats = {};
  function washDepthMat(side) {
    if (!washDepthMats[side]) {
      washDepthMats[side] = new THREE.ShaderMaterial({
        side,
        colorWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
        vertexShader: WASH_DEPTH_VERT,
        fragmentShader: 'void main() { gl_FragColor = vec4(0.0); }',
      });
    }
    return washDepthMats[side];
  }

  // Sights whose stains are pinned to their own frame; frame() refreshes the inverse matrices.
  const washAnchors = [];
  const WASH_WORLD_U = { value: new THREE.Matrix4() };
  const washWaterMaps = [TEX.lotusPondTex];
  const washSheets = ['PlaneGeometry', 'CircleGeometry', 'RingGeometry', 'ShapeGeometry', 'BufferGeometry'];

  // ground: a plinth to swap for a soft pool.  pool / mist: false to leave them out (they are added by
  // default to anything building-sized; mist may also be a list of [x, y, z, w, h]).
  // foot: false for things that float, so they do not fade towards y = 0.  anchor: false for things that
  // never move or rise, to pin the stains to the world instead.  dynamic: parts that move on their own
  // inside the group (paddles, pennants); everything else is baked into a few meshes, see bakeWash().
  function lingnaamWash(group, { ground = null, pad = 1.5, pool = true, mist = null, foot = true, anchor = true, dynamic = [] } = {}) {
    if (WASH_OFF || group.userData.washed) return;
    group.userData.washed = true;
    const invU = anchor ? { value: new THREE.Matrix4() } : WASH_WORLD_U;
    if (anchor) washAnchors.push({ obj: group, inv: invU.value });
    const footU = foot ? 1 : 0;
    const fadeU = { value: 1 }; // shared by every wash, line and outline of this one thing
    const lineMat = makeWashLineMat(invU, footU, fadeU);
    const strokeMat = makeWashStrokeMat(invU, footU, fadeU);
    const strokes = [];
    const dropped = []; // edge lines of one-touch parts: not drawn at all
    const cache = new Map();
    const washOf = (src, soft, accent, rock) => {
      const key = `${src.uuid}:${soft}:${accent}:${rock}`;
      if (!cache.has(key)) cache.set(key, makeWashMat(src, soft, accent, rock, invU, footU, fadeU));
      return cache.get(key);
    };
    const size = new THREE.Vector3();
    // Middle extent of a part: small means a post, column, rail or lantern, i.e. one touch of the brush.
    const midExtent = (mesh) => {
      mesh.geometry.computeBoundingBox();
      mesh.geometry.boundingBox.getSize(size).multiply(mesh.scale);
      if (mesh.parent) size.multiply(mesh.parent.scale);
      return [size.x, size.y, size.z].sort((a, b) => a - b)[1];
    };
    // Measured before anything is added, so pool and mist follow the model alone.
    group.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(group);
    const built = new THREE.Box3(); // the meshes alone, without tree crowns
    const partBox = new THREE.Box3();
    let slab = null;
    let slabArea = 0;
    let bodies = 0;
    group.traverse((o) => {
      if (o.isMesh && (o.material.isMeshToonMaterial || o.material.isMeshBasicMaterial)) {
        if (o.material.transparent) return; // flags, wakes: leave as they are
        const geo = o.geometry;
        const sheet = washSheets.includes(geo.type) || o.material.side === THREE.DoubleSide;
        const water = washWaterMaps.includes(o.material.map);
        const soft = water ? (geo.type === 'CircleGeometry' ? 2 : 1) : 0;
        const accent = !water && midExtent(o) < 0.016 ? 1 : 0;
        // aH: 0 at the foot of the part, 1 at its top, so the wash can pool downwards.
        if (!geo.getAttribute('aH')) {
          geo.computeBoundingBox();
          const { min, max } = geo.boundingBox;
          const pos = geo.getAttribute('position');
          const h = new Float32Array(pos.count);
          const span = Math.max(1e-6, max.y - min.y);
          for (let i = 0; i < pos.count; i++) h[i] = (pos.getY(i) - min.y) / span;
          geo.setAttribute('aH', new THREE.BufferAttribute(h, 1));
        }
        o.material = washOf(o.material, soft, accent, geo.type === 'DodecahedronGeometry' ? 1 : 0);
        if (soft) o.renderOrder = 0.5;
        bodies++;
        partBox.setFromObject(o);
        built.union(partBox);
        if (geo.type === 'BoxGeometry' && partBox.min.y <= 0.004 && partBox.max.y - partBox.min.y <= 0.014) {
          const area = (partBox.max.x - partBox.min.x) * (partBox.max.z - partBox.min.z);
          if (area > slabArea) {
            slabArea = area;
            slab = o;
          }
        }
        // Closed volumes get a brush outline; sheets (sails, flags, water), open rings and one-touch parts do not.
        if (!sheet && !accent && o.parent && !(geo.parameters && geo.parameters.openEnded)) strokes.push(o);
      } else if (o.isLineSegments && o.material.isLineBasicMaterial) {
        if (o.geometry.type === 'EdgesGeometry' && o.parent) {
          const body = o.parent.children.find((c) => c.isMesh);
          if (body && (midExtent(body) < 0.016 || body.geometry.type === 'TubeGeometry')) {
            dropped.push(o);
            return;
          }
        }
        o.material = lineMat;
      } else if (o.isSprite && o.material.map) {
        const map = o.material.map;
        const kind =
          map === TEX.kapokClusterTex
            ? 'kapok'
            : map === TEX.pineTex
              ? 'pine'
              : map === TEX.plumBlossomTex
                ? 'plum'
                : map === TEX.palmTex
                  ? 'palm'
                  : map === TEX.coconutTex
                    ? 'coconut'
                    : map === TEX.waterPineTex
                      ? 'waterpine'
                      : map === TEX.banyanLeafTex || map === TEX.lycheeLeafTex
                        ? 'leaf'
                        : null;
        if (kind) {
          o.material = new THREE.SpriteMaterial({ map: washFoliageTex(kind), transparent: true, alphaTest: 0.02, depthWrite: false });
        }
      }
    });
    // A hard-edged deck under the whole sight reads as a tray: take it out and let a pool stand in.
    if (!ground && pool && slab && bodies >= 8) {
      built.getSize(size);
      if (slabArea >= 0.45 * size.x * size.z) ground = slab.parent !== group && slab.parent.children.length <= 2 ? slab.parent : slab;
    }
    for (const o of dropped) o.removeFromParent();
    for (const body of strokes) {
      if (ground && (body === ground || body.parent === ground)) continue;
      addSmoothNormals(body.geometry);
      const stroke = new THREE.Mesh(body.geometry, strokeMat);
      stroke.position.copy(body.position);
      stroke.quaternion.copy(body.quaternion);
      stroke.scale.copy(body.scale);
      stroke.renderOrder = 1;
      body.parent.add(stroke);
    }

    const c = bounds.getCenter(new THREE.Vector3());
    bounds.getSize(size);
    const building = bodies >= 8 && Math.max(size.x, size.z) >= 0.09;
    if (ground) {
      const box = new THREE.Box3().setFromObject(ground);
      const gc = box.getCenter(new THREE.Vector3());
      const gs = box.getSize(new THREE.Vector3());
      ground.visible = false;
      const wash = makeGroundWash(gs.x * pad, gs.z * pad);
      wash.position.set(gc.x, box.max.y, gc.z);
      group.add(wash);
    } else if (pool && building) {
      const wash = makeGroundWash(size.x * 1.45, size.z * 1.45);
      wash.position.set(c.x, 0.0012, c.z);
      group.add(wash);
    }
    if (Array.isArray(mist)) {
      for (const [mx, my, mz, mw, mh] of mist) group.add(makeWashMist(mx, my, mz, mw, mh));
    } else if (mist !== false && pool && building) {
      // one bank across the front of the foot, one tucked in at the far side
      group.add(makeWashMist(c.x - size.x * 0.12, 0.014, bounds.max.z + 0.004, size.x * 0.78, clamp(size.x * 0.20, 0.030, 0.056)));
      group.add(makeWashMist(c.x + size.x * 0.44, 0.020, c.z - size.z * 0.18, size.x * 0.46, clamp(size.x * 0.14, 0.026, 0.042)));
    }
    bakeWash(group, new Set([lineMat, strokeMat, ...cache.values()]), lineMat, strokeMat, dynamic);
    // After the bake, so that a sight's crowns are drawn after its hairlines (both sort as the sight's
    // origin, and the later made of two goes last): a tree in front of a wall covers the lines on it.
    mergeFoliage(group, dynamic);

    // 漸隱漸現: group.userData.setFade(0..1) thins the whole thing away and brings it back, for a ship that
    // sails out of the picture (scene/vessels.ts). At 1 nothing changes: the washes stay in the opaque
    // pass, as they must (see the depth pre-pass above). Below 1 they are blended over what is behind
    // them; the pre-pass has already laid down the thing's depth, so only its nearest surfaces are
    // blended and it fades as one shape, not as a pile of see-through parts. At 0 it is not drawn at all.
    // No shader is compiled for this: three reads `transparent` when it draws.
    let solid = null;
    group.userData.setFade = (v) => {
      if (v === fadeU.value) return;
      if (!solid) {
        solid = new Set();
        group.traverse((o) => {
          const m = o.material;
          if (m && m.uniforms && m.uniforms.uFade === fadeU && !m.transparent) solid.add(m);
        });
        for (const m of solid) m.forceSinglePass = true; // a sail is drawn on both sides: once will do, as when opaque
      }
      fadeU.value = v;
      for (const m of solid) m.transparent = v < 1;
      group.visible = v > 0.004;
    };
  }

  // Foliage (葉簇合筆): the crown of a tree is two to five sprites, a grove is several trees, a sight has
  // two banks of mist at its foot, and three.js draws every sprite on its own: the trees alone came to
  // some 850 draw calls. The sprites of one sight that share a picture are folded into one mesh of
  // squares, each turned to face the camera in the vertex shader exactly as a sprite is. The mesh hangs
  // from the sight, so it is still raised and faded with it (userData.fades tells standTown() in kit.ts
  // to fade it). Inside the mesh the trees are kept in order, the far ones first, and put in order again
  // when the camera has gone some way round the sight; the dabs of one tree keep the order they were
  // given. A group whose trees stand far apart (the trees on the mountains, all in one group) is not one
  // thing to sort against the clouds, so there each tree keeps a crown of its own.
  const foliageShader = {
    vertexShader: `
      attribute vec3 aCentre;
      attribute vec2 aSize;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(aCentre, 1.0);
        mv.xy += position.xy * aSize * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform sampler2D map;
      uniform float uOpacity;
      uniform float uAlphaTest;
      varying vec2 vUv;
      void main() {
        vec4 t = texture2D(map, vUv);
        float a = t.a * uOpacity;
        if (a < uAlphaTest) discard;
        gl_FragColor = vec4(t.rgb, a);
        #include <colorspace_fragment>
      }
    `,
  };
  const FOLIAGE_CORNERS = [-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5];
  const FOLD_REACH = 0.4; // in the model's own units: wider than any sight, far narrower than the mountains
  const NO_GROVES = new URLSearchParams(window.location.search).has('nogroves'); // comparison aid: one crown for each tree, as before
  const foldM = new THREE.Matrix4();
  const foldV = new THREE.Vector3();
  function mergeFoliage(group, dynamic) {
    const moving = new Set(dynamic);
    group.updateMatrixWorld(true);
    const kinds = new Map();
    const visit = (o) => {
      if (moving.has(o)) return;
      for (const child of o.children) visit(child);
      const m = o.material;
      if (!o.isSprite || !o.parent || !m.map || m.rotation !== 0 || o.center.x !== 0.5 || o.center.y !== 0.5) return;
      const key = `${m.map.uuid}:${o.renderOrder}:${m.alphaTest}:${m.opacity}`;
      if (!kinds.has(key)) kinds.set(key, []);
      kinds.get(key).push(o);
    };
    visit(group);
    for (const sprites of kinds.values()) {
      const mid = new THREE.Vector3();
      for (const sp of sprites) mid.add(sp.getWorldPosition(foldV));
      mid.divideScalar(sprites.length);
      let reach = 0;
      for (const sp of sprites) reach = Math.max(reach, sp.getWorldPosition(foldV).distanceTo(mid));
      if (reach <= FOLD_REACH && !NO_GROVES) {
        foldSprites(sprites, group);
      } else {
        const trees = new Map();
        for (const sp of sprites) {
          if (!trees.has(sp.parent)) trees.set(sp.parent, []);
          trees.get(sp.parent).push(sp);
        }
        for (const [tree, own] of trees) foldSprites(own, tree);
      }
    }
  }
  // sprites: of one picture, anywhere under host.  The mesh that replaces them hangs from host.
  function foldSprites(sprites, host) {
    const n = sprites.length;
    if (n < 2) return;
    const hostInv = new THREE.Matrix4().copy(host.matrixWorld).invert();
    // One block for each tree (the sprites that hang together), its dabs far side first as they always were.
    const blocks = new Map();
    for (const sp of sprites) {
      foldM.multiplyMatrices(hostInv, sp.matrixWorld);
      const e = foldM.elements;
      const dab = { at: new THREE.Vector3().setFromMatrixPosition(foldM), w: Math.hypot(e[0], e[1], e[2]), h: Math.hypot(e[4], e[5], e[6]), z: sp.position.z };
      if (!blocks.has(sp.parent)) blocks.set(sp.parent, { dabs: [], mid: new THREE.Vector3(), first: 0 });
      blocks.get(sp.parent).dabs.push(dab);
    }
    const order = [...blocks.values()];
    for (const b of order) {
      b.dabs.sort((p, q) => p.z - q.z);
      for (const d of b.dabs) b.mid.add(d.at);
      b.mid.divideScalar(b.dabs.length);
    }
    order.sort((p, q) => p.mid.z - q.mid.z);
    const corner = new Float32Array(n * 12);
    const uv = new Float32Array(n * 8);
    const centre = new Float32Array(n * 12);
    const size = new Float32Array(n * 8);
    const index = new Uint16Array(n * 6);
    const mid = new THREE.Vector3();
    let i = 0;
    for (const b of order) {
      b.first = i;
      for (const d of b.dabs) {
        for (let c = 0; c < 4; c++) {
          corner.set([FOLIAGE_CORNERS[c * 2], FOLIAGE_CORNERS[c * 2 + 1], 0], (i * 4 + c) * 3);
          uv.set([FOLIAGE_CORNERS[c * 2] + 0.5, FOLIAGE_CORNERS[c * 2 + 1] + 0.5], (i * 4 + c) * 2);
          d.at.toArray(centre, (i * 4 + c) * 3);
          size.set([d.w, d.h], (i * 4 + c) * 2);
        }
        mid.add(d.at);
        i++;
      }
    }
    mid.divideScalar(n);
    let radius = 0;
    for (const b of order) for (const d of b.dabs) radius = Math.max(radius, d.at.distanceTo(mid) + 0.75 * Math.max(d.w, d.h));
    // The squares of each block in turn, in the order the blocks are to be drawn.
    const writeIndex = () => {
      let k = 0;
      for (const b of order) {
        for (let j = b.first; j < b.first + b.dabs.length; j++, k += 6) index.set([j * 4, j * 4 + 1, j * 4 + 2, j * 4, j * 4 + 2, j * 4 + 3], k);
      }
    };
    writeIndex();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(corner, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute('aCentre', new THREE.BufferAttribute(centre, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 2));
    geo.setIndex(new THREE.BufferAttribute(index, 1));
    geo.boundingSphere = new THREE.Sphere(mid, radius); // of the crown, not of the unit squares in position
    const from = sprites[0].material;
    const mat = new THREE.ShaderMaterial({
      ...foliageShader,
      uniforms: { map: { value: from.map }, uOpacity: { value: from.opacity }, uAlphaTest: { value: from.alphaTest } },
      transparent: true,
      depthWrite: false,
    });
    mat.opacity = from.opacity;
    const crown = new THREE.Mesh(geo, mat);
    crown.renderOrder = sprites[0].renderOrder;
    crown.userData.fades = true;
    let seenFrom = 99; // where the camera stood, as an angle round the crown, when the trees were last put in order
    crown.onBeforeRender = (renderer, scene, camera) => {
      mat.uniforms.uOpacity.value = mat.opacity;
      if (order.length < 2) return;
      const e = crown.matrixWorld.elements;
      foldV.copy(mid).applyMatrix4(crown.matrixWorld);
      const dx = camera.position.x - foldV.x;
      const dz = camera.position.z - foldV.z;
      const round = Math.atan2(dx * e[0] + dz * e[2], dx * e[8] + dz * e[10]); // in the crown's own frame, should the sight turn
      let turned = round - seenFrom;
      turned -= Math.round(turned / (Math.PI * 2)) * Math.PI * 2;
      if (Math.abs(turned) < 0.12) return;
      seenFrom = round;
      for (const b of order) b.far = foldV.copy(b.mid).applyMatrix4(crown.matrixWorld).distanceToSquared(camera.position);
      let sorted = true;
      for (let j = 1; j < order.length; j++) if (order[j].far > order[j - 1].far) sorted = false;
      if (sorted) return;
      order.sort((p, q) => q.far - p.far);
      writeIndex();
      geo.index.needsUpdate = true; // reaches the GPU with the next frame
    };
    for (const sp of sprites) {
      // A tree left with nothing in it would still be walked every frame, so it goes. Only the tree: a
      // group further up may be where a model takes a position from after it is placed (the incense
      // smoke of 黃大仙祠 is found through such a group), and that must stay in the sight to be moved with it.
      const tree = sp.parent;
      sp.removeFromParent();
      if (tree !== host && tree.isGroup && tree.children.length === 0) tree.removeFromParent();
    }
    crown.matrixAutoUpdate = false; // it hangs where the sight is and never moves in it
    host.add(crown);
  }

  // Bake (合筆): a sight is built from hundreds of small parts, and each part used to be three draw calls
  // (wash, brush outline, hairline). The whole map came to about 5,000 a frame, which cost more on the
  // main thread than on the GPU. Nothing inside a sight moves against the rest of it, so its parts are
  // folded into a few meshes in the sight's own frame: one for the brush outlines, one for the hairlines,
  // one for the depth pre-pass, and one for the washes of every colour, the colour riding on the vertices
  // (a wash that differs in more than colour, by a texture or by being drawn on both sides, has a mesh of
  // its own). The picture is the same, and a sight is drawn in half a dozen calls.
  // A part listed in dynamic moves on its own, so it is left out; what hangs from it is folded together
  // in its frame instead (a paddle is one mesh, not a shaft and a blade).
  const bakeV = new THREE.Vector3();
  const SHARED_FACE_CHECK = new URLSearchParams(window.location.search).has('coplanar');
  const NO_FOLD = new URLSearchParams(window.location.search).has('nofold'); // comparison aid: one mesh for each colour, as before
  function bakeWash(group, mine, lineMat, strokeMat, dynamic, prepass = true) {
    group.updateMatrixWorld(true);
    const rootInv = new THREE.Matrix4().copy(group.matrixWorld).invert();
    const moving = new Set(dynamic);
    const buckets = new Map();
    const hollow = new Set();
    const visit = (o, shown) => {
      if (o !== group && moving.has(o)) return;
      shown = shown && o.visible;
      for (const child of [...o.children]) visit(child, shown);
      if (o === group || !(o.isMesh || o.isLineSegments) || !mine.has(o.material)) return;
      if (shown) {
        const key = `${o.material.uuid}:${o.renderOrder}`;
        if (!buckets.has(key)) buckets.set(key, { material: o.material, renderOrder: o.renderOrder, lines: !!o.isLineSegments, parts: [] });
        buckets.get(key).parts.push({ geo: o.geometry, m: new THREE.Matrix4().multiplyMatrices(rootInv, o.matrixWorld) });
      }
      hollow.add(o.parent);
      o.removeFromParent();
    };
    visit(group, true);
    // Groups left with nothing in them would still be walked every frame.
    for (let o of hollow) {
      while (o && o !== group && o.isGroup && o.children.length === 0 && !moving.has(o)) {
        const up = o.parent;
        o.removeFromParent();
        o = up;
      }
    }
    // ?coplanar on the dev server lists faces of different parts that lie in one plane and would flicker.
    if (import.meta.env.DEV && SHARED_FACE_CHECK && prepass) reportSharedFaces(group, [...buckets.values()].filter((b) => !b.lines && !b.material.transparent));
    const solid = {}; // opaque parts by face side, for the depth pre-pass
    const folds = new Map(); // washes that differ only in what the vertices can carry
    for (const b of buckets.values()) {
      if (!b.lines && !b.material.transparent) (solid[b.material.side] ||= []).push(...b.parts);
      const fold = b.material.userData.fold;
      if (fold && !NO_FOLD) {
        const u = b.material.uniforms;
        const tint = [u.uColor.value.r, u.uColor.value.g, u.uColor.value.b, u.uAccent.value + 2 * u.uLit.value];
        for (const part of b.parts) part.tint = tint;
        const key = `${fold}:${b.renderOrder}`;
        if (!folds.has(key)) folds.set(key, { from: b.material, renderOrder: b.renderOrder, parts: [] });
        folds.get(key).parts.push(...b.parts);
        continue;
      }
      const names = b.material === lineMat ? ['position'] : b.material === strokeMat ? ['position', 'aSN'] : ['position', 'normal', 'uv', 'aH'];
      const baked = b.lines ? new THREE.LineSegments(mergeParts(b.parts, names, 2), b.material) : new THREE.Mesh(mergeParts(b.parts, names, 3), b.material);
      baked.renderOrder = b.renderOrder;
      baked.matrixAutoUpdate = false; // in the sight's own frame for good: no need to rebuild its matrix every frame
      group.add(baked);
    }
    for (const f of folds.values()) {
      const baked = new THREE.Mesh(mergeParts(f.parts, ['position', 'normal', 'uv', 'aH', 'aTint'], 3), makeWashBatchMat(f.from, !prepass));
      baked.renderOrder = f.renderOrder;
      baked.matrixAutoUpdate = false;
      group.add(baked);
    }
    // What moves on its own: fold what hangs from each such part, in that part's frame (no depth pre-pass: these are small).
    if (!prepass) return; // this was one of those parts
    for (const part of moving) if (part.children.length) bakeWash(part, mine, lineMat, strokeMat, dynamic, false);
    for (const side of Object.keys(solid)) {
      const depth = new THREE.Mesh(mergeParts(solid[side], ['position'], 3), washDepthMat(Number(side)));
      depth.renderOrder = -1; // before every opaque thing
      depth.matrixAutoUpdate = false;
      group.add(depth);
    }
  }

  // parts: [{ geo, m }] with m taking the part into the sight's frame.  per: 3 for triangles, 2 for line segments.
  const BAKE_ITEM = { position: 3, normal: 3, aSN: 3, uv: 2, aH: 1, aTint: 4 };
  function mergeParts(parts, names, per) {
    let nv = 0;
    let ni = 0;
    for (const { geo } of parts) {
      const count = geo.getAttribute('position').count;
      nv += count;
      ni += geo.index ? geo.index.count : count;
    }
    const arrays = {};
    for (const name of names) arrays[name] = new Float32Array(nv * BAKE_ITEM[name]);
    const index = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let v0 = 0;
    let i0 = 0;
    for (const { geo, m, tint } of parts) {
      const count = geo.getAttribute('position').count;
      for (const name of names) {
        const src = geo.getAttribute(name);
        const out = arrays[name];
        const item = BAKE_ITEM[name];
        if (name === 'aTint') {
          for (let i = 0; i < count; i++) out.set(tint, (v0 + i) * 4); // the same on every vertex of a part
          continue;
        }
        if (!src) continue; // e.g. a hand-built sheet without uv: zeros will do
        if (name === 'position') {
          for (let i = 0; i < count; i++) bakeV.fromBufferAttribute(src, i).applyMatrix4(m).toArray(out, (v0 + i) * 3);
        } else if (item === 3) {
          // the shaders turn these with mat3(modelMatrix), so the same turn is what gets baked in
          for (let i = 0; i < count; i++) bakeV.fromBufferAttribute(src, i).transformDirection(m).toArray(out, (v0 + i) * 3);
        } else {
          for (let i = 0; i < count; i++) {
            out[(v0 + i) * item] = src.getX(i);
            if (item === 2) out[(v0 + i) * 2 + 1] = src.getY(i);
          }
        }
      }
      const n = geo.index ? geo.index.count : count;
      for (let k = 0; k < n; k++) index[i0 + k] = v0 + (geo.index ? geo.index.getX(k) : k);
      if (per === 3 && m.determinant() < 0) {
        // a mirrored part: keep its faces the right way round
        for (let k = 0; k + 2 < n; k += 3) {
          const t = index[i0 + k + 1];
          index[i0 + k + 1] = index[i0 + k + 2];
          index[i0 + k + 2] = t;
        }
      }
      v0 += count;
      i0 += n;
    }
    const geo = new THREE.BufferGeometry();
    for (const name of names) geo.setAttribute(name, new THREE.BufferAttribute(arrays[name], BAKE_ITEM[name]));
    geo.setIndex(new THREE.BufferAttribute(index, 1));
    return geo;
  }

  // ---- 4c. PAPER PASS（全屏後期：預設關閉，網址加 ?post 先開）
  // After the scene is drawn, the frame is copied and redrawn once: linework wobbles by about a pixel
  // (手震), colour seeps a little way into the paper around it (滲色), a wash dries darker at its rim
  // (積邊), and pigment settles into the tooth of the paper (顆粒). Bare paper comes out untouched, so
  // the canvas still meets the page without a seam.
  // It is off: it cost about 0.8 ms of GPU time for every million pixels on an integrated GPU, and the
  // difference was hard to see. ?post turns it on, to look at it again.
  const POST_ON = !WASH_OFF && new URLSearchParams(window.location.search).has('post');
  let postTex = null;
  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // The pass runs on every pixel of the screen, so it looks its noise up in a small tile instead of
  // working it out: R and G steer the wobble, B and A are the tooth of the paper.
  const postNoise = (() => {
    const r = seeded(7301);
    const data = new Uint8Array(256 * 256 * 4);
    for (let i = 0; i < data.length; i++) data[i] = Math.floor(r() * 256);
    const t = new THREE.DataTexture(data, 256, 256, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  })();
  // 滲色: the frame is read again at a ring of points 3.2 CSS px out, written out here as constants.
  const POST_TAPS = 5;
  const postRing = Array.from({ length: POST_TAPS }, (_, i) => {
    const a = (i / POST_TAPS) * Math.PI * 2 + 0.4;
    return `texture2D(tScene, uv + px * vec2(${(Math.cos(a) * 3.2).toFixed(4)}, ${(Math.sin(a) * 3.2).toFixed(4)})).rgb`;
  }).join('\n          + ');
  const postMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tScene: { value: null },
      tNoise: { value: postNoise },
      uRes: { value: washRes },
      uDpr: { value: 1 },
      uPaper: { value: new THREE.Vector3(245 / 255, 245 / 255, 245 / 255) }, // display values, as read back from the frame
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tScene;
      uniform sampler2D tNoise;
      uniform vec2 uRes;
      uniform float uDpr;
      uniform vec3 uPaper;
      varying vec2 vUv;
      float pLum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
      void main() {
        vec2 px = uDpr / uRes;           // one CSS pixel, in uv
        vec2 fc = vUv * uRes / uDpr;     // position in CSS pixels
        // 手震: smooth noise with one knot every 46 CSS px (the tile is read between texels, eased)
        vec2 t = fc / 46.0;
        vec2 f = fract(t);
        f = f * f * (3.0 - 2.0 * f);
        vec2 wob = texture2D(tNoise, (floor(t) + f + 0.5) / 256.0).rg - 0.5;
        vec2 uv = vUv + wob * px * 1.6;
        vec3 c = texture2D(tScene, uv).rgb;
        vec3 b = (${postRing}) / ${POST_TAPS}.0;
        vec3 col = min(c, mix(c, b, 0.42));                               // 滲色：only ever darkens
        col *= 1.0 - clamp(pLum(b) - pLum(c), 0.0, 1.0) * 0.55;           // 積邊
        float ink = clamp(distance(col, uPaper) * 2.2, 0.0, 1.0);
        float tooth = texture2D(tNoise, fc * (0.9 / 256.0)).b * 0.6 + texture2D(tNoise, (fc * 0.31 + 7.0) / 256.0).a * 0.4;
        col *= 1.0 - (tooth - 0.5) * 0.14 * ink;                          // 顆粒：only where there is pigment
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));


  function resizeWash(renderer, dpr) {
    renderer.getDrawingBufferSize(washRes);
    washStrokeWidthU.value = 1.3 * dpr;
    washBrushU.value = Math.max(2, BRUSH_CSS_PX * dpr); // never under two pixels of the buffer: finer would shimmer
    if (POST_ON) {
      if (postTex) postTex.dispose();
      postTex = new THREE.FramebufferTexture(washRes.x, washRes.y);
      postTex.minFilter = THREE.LinearFilter;
      postTex.magFilter = THREE.LinearFilter;
      postMat.uniforms.tScene.value = postTex;
      postMat.uniforms.uDpr.value = dpr;
    }
  }

  // paper: false when the governor in quality.ts has had to give the paper pass up on a slow machine.
  function renderWithWash(renderer, scene, camera, paper = true) {
    for (const a of washAnchors) a.inv.copy(a.obj.matrixWorld).invert();
    renderer.render(scene, camera);
    if (POST_ON && paper && postTex) {
      renderer.copyFramebufferToTexture(postTex);
      renderer.autoClear = false; // the quad covers every pixel
      renderer.render(postScene, postCam);
      renderer.autoClear = true;
    }
  }

  return {
    lingnaamWash,
    resizeWash,
    renderWithWash,
    paperPass: POST_ON,
  };
}
