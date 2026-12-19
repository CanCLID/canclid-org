// @ts-nocheck
// Lingnan physical geography: the sea and coast (in scene/sea.ts), compound 3D Qinglü mountains,
// Five-Ridges (五嶺) watershed boundary, 2.5D silk-mist cloud ribbons & 41 brushstroke rivers.
import * as THREE from 'three';
import { DATA } from '../../data/river';
import { INK, GROUND, clamp, smooth, lerp, curveOf } from './constants';
import { buildSea } from './sea';

// Both terrain queries have finite reach. File each sample in its own cell and its eight
// neighbours once, so a vertex can find every candidate with one cell lookup. Each caller
// still applies its original circular or square distance test.
function indexNearbySamples<T extends { x: number; z: number }>(samples: T[], reach: number) {
  // A power-of-two width keeps the coordinate-to-cell division exact at cell borders.
  const cellWidth = 2 ** Math.ceil(Math.log2(reach));
  const columns = new Map<number, Map<number, T[]>>();
  for (const sample of samples) {
    const cx = Math.floor(sample.x / cellWidth);
    const cz = Math.floor(sample.z / cellWidth);
    for (let x = cx - 1; x <= cx + 1; x++) {
      let column = columns.get(x);
      if (!column) {
        column = new Map();
        columns.set(x, column);
      }
      for (let z = cz - 1; z <= cz + 1; z++) {
        const cell = column.get(z);
        if (cell) cell.push(sample);
        else column.set(z, [sample]);
      }
    }
  }
  const empty: T[] = [];
  return (x: number, z: number) =>
    columns.get(Math.floor(x / cellWidth))?.get(Math.floor(z / cellWidth)) ?? empty;
}

export async function buildTerrain({ scene, TEX, fat, breathe }) {
  const S = DATA.scenery;
  const B = DATA.bounds;
  const spanX = B.x1 - B.x0;
  const spanZ = B.z1 - B.z0;

  // ---- 1. The sea and the coast: a Lingnan School wash (scene/sea.ts)
  const { seaMat, washTile } = buildSea({ scene, fat });

  // ---- 2. ULTRA-FINE COMPOUND 3D GONGBI MOUNTAINS ("主峰＋輔峰坡石" + Valley River-Clearance + Explicit 3D Wolf-Hair Ink Crease Lines!)

  // Pre-sample all river channels so 3D mountain skirts automatically carve open river valleys (never burying any branch or city!)
  const nearbyRiverGuards = (() => {
    const samples = [];
    // The valley profile was sampled at Float32 precision. Keep that rounding before indexing.
    const add = (x, z) => samples.push({ x: Math.fround(x), z: Math.fround(z) });
    const addPoly = (pts, segments) => {
      if (pts.length < 2) return;
      const sp = curveOf(pts).getSpacedPoints(segments);
      for (const p of sp) add(p.x, p.z);
    };
    addPoly(DATA.stem, 240);
    for (const b of DATA.branches) {
      const len = curveOf(b.pts).getLength();
      addPoly(b.pts, Math.max(b.tier === 1 ? 64 : 36, Math.round(len * 72)));
    }
    for (const c of DATA.cities) add(c.x, c.z);
    for (const s of S.labels) {
      add(s.x, s.z);
      for (let a = 0; a < 8; a++) {
        const ang = (a * Math.PI) / 4;
        add(s.x + Math.cos(ang) * 0.042, s.z + Math.sin(ang) * 0.042);
      }
    }
    return indexNearbySamples(samples, 0.015 + 0.032); // valleyCarve reaches full height here
  })();

  function valleyCarve(wx, wz) {
    let minD2 = 1.0;
    for (const sample of nearbyRiverGuards(wx, wz)) {
      const dx = wx - sample.x;
      const dz = wz - sample.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD2) minD2 = d2;
    }
    const d = Math.sqrt(minD2);
    return smooth(clamp((d - 0.015) / 0.032));
  }

  const treeAnchors = [];
  const cloudPlanes = [];
  // Scroll-margin envelope so peripheral mountains, ink creases, trees & rivers dissolve into Syun paper
  const edgeBox = new THREE.Vector4(B.x0 + 0.18, B.x1 - 0.04, -3.24, B.z1 - 0.15);
  const mtnEdgeFade = (wx, wz) =>
    smooth(clamp((wx - edgeBox.x) / 0.78)) *
    smooth(clamp((edgeBox.y - wx) / 0.54)) *
    smooth(clamp((wz - edgeBox.z) / 0.42)) *
    smooth(clamp((edgeBox.w - wz) / 0.72));
  {
    // Expand each main ridge with 2 flanking sub-ridges ("主客揖讓，大間小、小間大") for rich multi-layered Song Shanshui complexity!
    const expandedRidges = [];
    DATA.ridges.forEach((r, idx) => {
      expandedRidges.push({ ...r, isSub: false, seed: idx });
      if (r.ink > 0.52) {
        const spCurve = curveOf(r.pts);
        const pStart = spCurve.getPointAt(0.10);
        const pMid = spCurve.getPointAt(0.50);
        const pEnd = spCurve.getPointAt(0.90);
        const dx = pEnd.x - pStart.x, dz = pEnd.z - pStart.z;
        const len = Math.hypot(dx, dz) || 1;
        const nx = -dz / len, nz = dx / len;
        // Front & rear companion crags & foothills ("主客揖讓，峰巒重疊")!
        for (const side of [-1, 1]) {
          const off = r.w * 0.56 * side;
          expandedRidges.push({
            pts: [
              [pStart.x + nx * off * 0.7, pStart.z + nz * off * 0.7],
              [pMid.x + nx * off, pMid.z + nz * off],
              [pEnd.x + nx * off * 0.75, pEnd.z + nz * off * 0.75],
            ],
            w: r.w * 0.58,
            h: r.h * (side > 0 ? 0.62 : 0.50),
            peaks: r.peaks + 1,
            ink: r.ink * 0.92,
            isSub: true,
            seed: idx * 7 + (side > 0 ? 1 : 2),
          });
        }
      }
    });

    const U_SEGS = 68;
    const S_SEGS = 28;
    const ridgeVerts = (U_SEGS + 1) * (S_SEGS + 1);
    const ridgeIdx = U_SEGS * S_SEGS * 6;
    const allPos = new Float32Array(expandedRidges.length * ridgeVerts * 3);
    const allParams = new Float32Array(expandedRidges.length * ridgeVerts * 4);
    let posOffset = 0;
    let paramOffset = 0;
    // Lift the Five Ridges trace just above the highest vertex in its square footprint.
    // Accumulate in double precision while each vertex is available, before storage on the GPU.
    const boundaryReach = 0.055;
    const boundary = DATA.nglingBoundary?.length > 2
      ? curveOf(DATA.nglingBoundary).getSpacedPoints(220).map(p => ({ x: p.x, z: p.z, height: 0.008 }))
      : [];
    const nearbyBoundary = indexNearbySamples(boundary, boundaryReach);
    const creaseLinePts = [];
    const creaseLineCols = [];
    const inkCol = new THREE.Color(INK);
    const slateCol = new THREE.Color(0x283c4c);
    const paperCol = new THREE.Color(GROUND);
    const tmpCol = new THREE.Color();

    // Yield between ridges while building them so input can be processed on slower devices.
    let lastTurn = performance.now();
    for (const rSpec of expandedRidges) {
      if (performance.now() - lastTurn > 20) {
        await breathe();
        lastTurn = performance.now();
      }
      const rIdx = rSpec.seed;
      const spine = curveOf(rSpec.pts);
      const spPts = spine.getSpacedPoints(U_SEGS);
      const gridXYZ = [];

      for (let i = 0; i <= U_SEGS; i++) {
        const u = i / U_SEGS;
        const p = spPts[i];
        const prev = spPts[Math.max(0, i - 1)];
        const next = spPts[Math.min(U_SEGS, i + 1)];
        const tx = next.x - prev.x, tz = next.z - prev.z;
        const tLen = Math.hypot(tx, tz) || 1;
        const nx = -tz / tLen, nz = tx / tLen;

        const env = Math.pow(Math.sin(u * Math.PI), 0.72);
        // Multi-harmonic angular Gungbat peak silhouette
        const undul =
          0.54 +
          0.30 * Math.abs(Math.sin((u * rSpec.peaks + rIdx * 0.41) * Math.PI)) +
          0.16 * Math.abs(Math.cos((u * (rSpec.peaks * 2 + 1) + rIdx * 1.3) * Math.PI));
        const crestH = rSpec.h * env * undul * (fat > 1 ? 1.15 : 1);
        const halfW = rSpec.w * (0.45 + 0.55 * env);
        const sway = Math.sin(u * 14.0 + rIdx * 2.3) * halfW * 0.10;

        if (!rSpec.isSub && rSpec.ink > 0.52 && env > 0.42 && i % 13 === 5) {
          const tx0 = p.x + nx * halfW * (i % 2 ? 0.18 : -0.16);
          const tz0 = p.z + nz * halfW * (i % 2 ? 0.18 : -0.16);
          const vc = valleyCarve(tx0, tz0);
          if (vc > 0.72 && mtnEdgeFade(tx0, tz0) > 0.65) {
            treeAnchors.push([tx0, crestH * 0.56 * vc, tz0, 0.55 + 0.35 * env, rIdx + i]);
          }
        }
        // Place 2.5D parallax silk-mist cloud ribbons between primary & secondary ridges!
        if (!rSpec.isSub && rSpec.ink > 0.5 && i === Math.floor(U_SEGS * 0.5) && mtnEdgeFade(p.x, p.z) > 0.55) {
          cloudPlanes.push({ x: p.x + nx * halfW * 0.35, y: crestH * 0.32, z: p.z + nz * halfW * 0.35, w: rSpec.w * 1.65, seed: rIdx });
        }

        const rowPts = [];
        for (let j = 0; j <= S_SEGS; j++) {
          const s = (j / S_SEGS) * 2 - 1;
          const absS = Math.abs(s);
          const baseSlope = Math.pow(1 - absS, 2.0);
          // Stepped Song Gungbat rock terraces ("平台折帶岩層")
          const strata = Math.floor(baseSlope * 7.0) / 7.0;
          const terracedSlope = lerp(baseSlope, strata, 0.22 * (1 - Math.exp(-absS * 7)));
          // Sharp vertical rock flutes ("石骨稜線")
          const flute = 1.0 - 0.14 * absS * (1 - absS) * Math.abs(Math.sin(u * 24.0 + s * 6.0 + rIdx));
          const wx = p.x + nx * (s * halfW + sway * (1 - absS));
          const wz = p.z + nz * (s * halfW + sway * (1 - absS));
          const wy = crestH * terracedSlope * flute * valleyCarve(wx, wz);

          for (const sample of nearbyBoundary(wx, wz)) {
            if (wy > sample.height && Math.abs(wx - sample.x) <= boundaryReach && Math.abs(wz - sample.z) <= boundaryReach) {
              sample.height = wy;
            }
          }
          allPos[posOffset++] = wx;
          allPos[posOffset++] = wy;
          allPos[posOffset++] = wz;
          allParams[paramOffset++] = u;
          allParams[paramOffset++] = s;
          allParams[paramOffset++] = rSpec.ink;
          allParams[paramOffset++] = env * undul;
          rowPts.push([wx, wy, wz]);
        }
        gridXYZ.push(rowPts);
      }

      // Extract TRUE 3D Wolf-Hair Gungbat Ink Lines ("雙勾山脊線＋折帶岩層線＋石骨披麻皴線") directly on the 3D surface!
      if (rSpec.ink > 0.45) {
        const midJ = S_SEGS / 2;
        // 1) Main 3D ridge spine brush line + secondary rock stratum ledges
        for (const jTrack of [midJ, midJ + 5, midJ - 5, midJ + 10]) {
          if (jTrack < 0 || jTrack > S_SEGS) continue;
          const isMain = jTrack === midJ;
          for (let i = 2; i < U_SEGS - 2; i++) {
            const u = i / U_SEGS;
            // Natural broken brush cadence on secondary ledges ("筆斷意連")
            if (!isMain && Math.sin(i * 0.65 + jTrack + rIdx) < -0.15) continue;
            const a = gridXYZ[i][jTrack];
            const b = gridXYZ[i + 1][jTrack];
            if (a[1] < 0.008 && b[1] < 0.008) continue;
            creaseLinePts.push(a[0], a[1] + 0.0018, a[2], b[0], b[1] + 0.0018, b[2]);
            const strength = (isMain ? 0.88 : 0.42) * rSpec.ink * Math.sin(u * Math.PI);
            tmpCol.lerpColors(paperCol, isMain ? inkCol : slateCol, clamp(strength, 0.08, 0.92));
            creaseLineCols.push(tmpCol.r, tmpCol.g, tmpCol.b, tmpCol.r, tmpCol.g, tmpCol.b);
          }
        }
        // 2) Downward diagonal 3D rock-fold seon lines ("石分三面勾皴線") along steep flanks!
        const stepI = rSpec.isSub ? 7 : 5;
        for (let i = 6; i < U_SEGS - 6; i += stepI) {
          const sideSign = i % 2 === 0 ? 1 : -1;
          for (let sStep = 0; sStep < 7; sStep++) {
            const j0 = midJ + sideSign * sStep;
            const j1 = midJ + sideSign * (sStep + 1);
            const i1 = Math.min(U_SEGS - 2, i + (sStep % 2));
            const a = gridXYZ[i + Math.floor(sStep * 0.5)]?.[j0];
            const b = gridXYZ[i1 + Math.floor(sStep * 0.5)]?.[j1];
            if (!a || !b || b[1] < 0.012) break;
            creaseLinePts.push(a[0], a[1] + 0.0016, a[2], b[0], b[1] + 0.0016, b[2]);
            const fade = (1 - sStep / 7.5) * 0.58 * rSpec.ink;
            tmpCol.lerpColors(paperCol, inkCol, clamp(fade, 0.05, 0.72));
            creaseLineCols.push(tmpCol.r, tmpCol.g, tmpCol.b, tmpCol.r, tmpCol.g, tmpCol.b);
          }
        }
      }
    }

    // One mesh for each main ridge with its companion crags, so an offscreen range is culled.
    // Their topology is identical: the shared index needs only a main ridge and its two crags.
    const indices = new Uint16Array(ridgeIdx * 3);
    const row = S_SEGS + 1;
    let indexOffset = 0;
    for (let grid = 0; grid < 3; grid++) {
      for (let i = 0; i < U_SEGS; i++) {
        for (let j = 0; j < S_SEGS; j++) {
          const a = grid * ridgeVerts + i * row + j;
          const b = a + 1;
          const c = a + row;
          const d = c + 1;
          indices[indexOffset++] = a;
          indices[indexOffset++] = b;
          indices[indexOffset++] = c;
          indices[indexOffset++] = b;
          indices[indexOffset++] = d;
          indices[indexOffset++] = c;
        }
      }
    }

    const ridgeIndex = new THREE.BufferAttribute(indices, 1);
    const ridgeGeos = [];
    for (let r = 0; r < expandedRidges.length; ) {
      let n = 1;
      while (r + n < expandedRidges.length && expandedRidges[r + n].isSub) n++;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(allPos.subarray(r * ridgeVerts * 3, (r + n) * ridgeVerts * 3), 3));
      geo.setAttribute('aParam', new THREE.BufferAttribute(allParams.subarray(r * ridgeVerts * 4, (r + n) * ridgeVerts * 4), 4));
      geo.setIndex(ridgeIndex);
      geo.setDrawRange(0, n * ridgeIdx);
      geo.computeVertexNormals();
      ridgeGeos.push(geo);
      r += n;
    }

    const gungbatMtnMat = new THREE.ShaderMaterial({
      transparent: false,
      // The feet thin out to nothing, and what is already drawn shows through them: the sea, which
      // scene/sea.ts draws first of all for this reason. They are blended, not cut away: a discard, or
      // alpha-to-coverage, cost half a millisecond a frame on an integrated GPU, because the depth
      // buffer can then no longer throw hidden slopes out before they are shaded.
      blending: THREE.CustomBlending,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor, // the canvas keeps its own alpha, or the page would shine through
      blendDstAlpha: THREE.OneFactor,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
      uniforms: {
        uSeonTex: { value: TEX.seonTex },
        uTile: { value: washTile },
        // The paper as the screen shows it: this shader writes display values, and a THREE.Color would
        // hand it the linear value, a shade darker than the page (the feet then stood on grey plates).
        uPaper: { value: new THREE.Vector3(((GROUND >> 16) & 255) / 255, ((GROUND >> 8) & 255) / 255, (GROUND & 255) / 255) },
        uSunDir: { value: new THREE.Vector3(-0.65, 0.58, 0.49).normalize() },
        // the pigments, as logarithms (see the shader): how much light a full wash of each lets through
        uLogGreen: { value: new THREE.Vector3(Math.log(0.42), Math.log(0.55), Math.log(0.50)) }, // 汁綠 let down with ink
        uLogBlue: { value: new THREE.Vector3(Math.log(0.36), Math.log(0.47), Math.log(0.56)) }, // 花青
        uLogInk: { value: new THREE.Vector3(Math.log(0.15), Math.log(0.20), Math.log(0.25)) },
        uEdgeBox: { value: edgeBox },
      },
      vertexShader: `
        attribute vec4 aParam;
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying vec4 vParam;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormal = normalize(mat3(modelMatrix) * normal);
          vParam = aParam;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform sampler2D uSeonTex;
        uniform sampler2D uTile;
        uniform vec3 uPaper;
        uniform vec3 uSunDir;
        uniform vec3 uLogGreen;
        uniform vec3 uLogBlue;
        uniform vec3 uLogInk;
        uniform vec4 uEdgeBox;
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying vec4 vParam;
        #define sat(x) clamp(x, 0.0, 1.0)

        // A mountain is a wash on paper, as the sea and the sights are (嶺南畫派): tone and water give the
        // form, not the facets of the mesh. uTile is the wash tile of scene/sea.ts: R, G soft blotches,
        // B the tooth of the paper, A long streaks. This runs on more pixels than anything else in the
        // scene, so it is kept to four lookups and plain ramps where a smoothstep would not be missed.
        void main() {
          float u = vParam.x;        // along the ridge
          float s = vParam.y;        // across it: 0 on the crest, 1 and -1 at the feet
          float inkStr = vParam.z;
          float relPeak = vParam.w;
          float absS = abs(s);
          float up = 1.0 - absS;
          vec2 q = vWorldPos.xz;

          vec4 a = texture2D(uTile, q * 1.7 + 0.21);                    // slow: where the wash was wetter
          vec4 b = texture2D(uTile, q * 5.3 + (a.rg - 0.5) * 0.25);     // faster: back-runs, tooth
          float streak = texture2D(uTile, vec2(s * 1.6 + a.r * 0.2, u * 9.0)).a;   // strokes that run down the slope
          float seon = texture2D(uSeonTex, vec2(u * 6.5, s * 3.4) + q * 4.5).r;      // fine wolf-hair strokes

          // 陰陽：soft, and the edge of the shade wanders with the water
          float lit = smoothstep(-0.38, 0.42, dot(vNormal, uSunDir) + (a.g - 0.5) * 0.55);
          float shade = 1.0 - lit;

          // 渲染：more colour towards the crest, more in the shade, more where the brush was wet
          float density = (0.07 + 0.80 * up * (0.35 + 0.65 * up)) * (1.22 - 0.60 * lit) * (0.66 + 0.68 * a.r);

          // 提線：the crest is a brush line, heavy on the shaded side, lifting and breaking as it goes
          float c0 = sat(1.0 - absS * 7.0);
          float line = c0 * c0 * (0.30 + 0.70 * shade) * sat((a.g - 0.30) * 3.1);
          // 皴：dry strokes down the flanks, mostly in the shade and high up
          float stroke = sat((streak - 0.56) * 3.8) * sat((0.58 - seon) * 3.1) * (0.30 + 0.70 * shade) * sat((up - 0.06) * 2.6);
          density += line * 0.42 + stroke * 0.30;

          // 撞水：clear water dropped into the damp wash dries pale inside a darker, crinkled rim
          float k = b.r * 0.60 + a.g * 0.40;
          density *= 1.0 - 0.30 * sat((k - 0.66) * 16.0);
          density += sat(1.0 - abs(k - 0.66) * 38.0) * 0.09;
          density *= (0.90 + 0.20 * b.b) * inkStr * 1.12;               // 顆粒

          // 撞色：green on the slopes, 花青 in the shade and on the heights, ink where it pools. The
          // pigments come as logarithms: paper times exp(log pigment x density) is pigment to the power
          // of density, and mixing the logarithms is laying one pigment over another.
          vec3 pig = mix(uLogGreen, uLogBlue, sat(shade * 0.55 + relPeak * up * 0.30 + (b.g - 0.5) * 0.55));
          pig = mix(pig, uLogInk, sat(line * 0.65 + stroke * 0.55));
          vec3 col = uPaper * exp(pig * density);

          // 山澗細泉：a thread of bare paper down the lit side of the great peaks
          float streamArg = abs(fract(u * 2.3 + sin(absS * 4.0) * 0.06) - 0.5) + (b.b - 0.5) * 0.012;
          float stream = sat(1.0 - streamArg * 62.0) * sat((inkStr - 0.65) * 5.0) * sat((up - 0.18) * 2.1) * lit;
          col = mix(col, uPaper, stream * 0.85);

          // 留白：the foot and outer scroll margins melt away unevenly into bare Syun paper (no discard)
          float foot = smoothstep(0.0, 0.40, up + (a.r - 0.5) * 0.18) * sat(u * 10.0) * sat((1.0 - u) * 10.0);
          foot *= sat((vWorldPos.y + (b.g - 0.5) * 0.014) * 22.0);
          float mN = (a.r - 0.5) * 0.22 + (b.g - 0.5) * 0.10;
          float edge = sat((q.x - uEdgeBox.x + mN) / 0.78)
                     * sat((uEdgeBox.y - q.x + mN) / 0.54)
                     * sat((q.y - uEdgeBox.z + mN * 0.65) / 0.42)
                     * sat((uEdgeBox.w - q.y + mN) / 0.72);
          gl_FragColor = vec4(col, smoothstep(0.0, 0.55, foot * edge));
        }
      `,
    });
    for (const geo of ridgeGeos) scene.add(new THREE.Mesh(geo, gungbatMtnMat));

    // Add the explicit 3D Wolf-Hair Ink Crease Lines over the 3D rock folds!
    const creaseGeo = new THREE.BufferGeometry();
    creaseGeo.setAttribute('position', new THREE.Float32BufferAttribute(creaseLinePts, 3));
    // The lines were mixed towards the colour of the paper to make them faint, which over a dark slope
    // drew them white, like the edges of a wire model. They are ink: a faint line is thin ink, so the
    // strength becomes how opaque the ink is, and a line breaks off now and then (筆斷意連).
    const creaseInk = new Float32Array((creaseLineCols.length / 3) * 4);
    for (let v = 0; v < creaseLineCols.length / 3; v++) {
      const seg = v >> 1;
      const strength = clamp((paperCol.r - creaseLineCols[v * 3]) / (paperCol.r - inkCol.r));
      const kept = Math.sin(seg * 0.37) + Math.sin(seg * 0.113 + 1.7) > -0.75 ? 1 : 0;
      const edge = mtnEdgeFade(creaseLinePts[v * 3], creaseLinePts[v * 3 + 2]);
      creaseInk.set([inkCol.r, inkCol.g, inkCol.b, strength * 0.42 * kept * edge], v * 4);
    }
    creaseGeo.setAttribute('color', new THREE.Float32BufferAttribute(creaseInk, 4));
    scene.add(new THREE.LineSegments(creaseGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })));

    // Add 3D Song-Ming Cartographic Five-Ridges Watershed Boundary Trace ("五嶺南北分界虛線：越城嶺—都龐嶺—萌渚嶺—騎田嶺—梅關古道—大庾嶺")
    if (boundary.length) {
      const lifted = boundary.map(p => [p.x, p.height + 0.010, p.z]);
      // Smooth the lifted height profile and taper both eastern & western tips into Syun paper
      const dashPts = [];
      const dashCols = [];
      const bCol = new THREE.Color(0x9e3424);
      const lastSeg = Math.max(1, lifted.length - 1);
      for (let i = 0; i < lifted.length - 1; i++) {
        // Traditional cartographic long-dash + dot rhythm ("古輿圖疆界線")
        if (i % 4 === 3) continue;
        const a = lifted[i];
        const b = lifted[i + 1];
        const ua = i / lastSeg;
        const ub = (i + 1) / lastSeg;
        const fa = smooth(clamp(ua / 0.14)) * smooth(clamp((1 - ua) / 0.14)) * 0.72;
        const fb = smooth(clamp(ub / 0.14)) * smooth(clamp((1 - ub) / 0.14)) * 0.72;
        dashPts.push(a[0], a[1], a[2], b[0], b[1], b[2]);
        dashCols.push(bCol.r, bCol.g, bCol.b, fa, bCol.r, bCol.g, bCol.b, fb);
      }
      const dashGeo = new THREE.BufferGeometry();
      dashGeo.setAttribute('position', new THREE.Float32BufferAttribute(dashPts, 3));
      dashGeo.setAttribute('color', new THREE.Float32BufferAttribute(dashCols, 4));
      scene.add(new THREE.LineSegments(dashGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })));
    }
  }

  // ---- 2.5D Parallax Silk-Mist Cloud Ribbons floating between 3D mountain ridges ("煙雲視差層")!
  const cloudMeshes = [];
  {
    const cGeo = new THREE.PlaneGeometry(1, 0.26);
    const cMat = new THREE.MeshBasicMaterial({
      map: TEX.cloudRibbonTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: THREE.DoubleSide,
      forceSinglePass: true, // A flat ribbon has no overlapping front and back faces to sort.
    });
    for (const cp of cloudPlanes) {
      const m = new THREE.Mesh(cGeo, cMat);
      m.position.set(cp.x, cp.y, cp.z);
      m.rotation.x = -0.38;
      m.scale.set(cp.w, cp.w * 0.85, 1);
      scene.add(m);
      cloudMeshes.push({ mesh: m, baseX: cp.x, seed: cp.seed });
    }
  }

  // ---- 3. Multi-Tier Pale-Blue Brushstroke Rivers (166-pt West River Stem + 40 Tributaries & Delta Waterways)
  // Every river is a ribbon of its own, but they are one mesh and one draw call: what tells one river
  // from another (its two blues, how opaque it is, whether it fades at the mouth, how much it shimmers)
  // rides on the vertices. They are drawn in the order they are made, the main stem last.
  const riverUniformTime = { value: 0 };
  const ribbons = { position: [], uv: [], core: [], edge: [], wet: [], index: [] };
  function makeBrushRibbon(pts, { w0, w1, coreHex, edgeHex, opacity = 0.92, y = 0.002, pinchAt = -1, mouthFade = true, shimmer = 0.0 }) {
    const curve = curveOf(pts);
    const segs = Math.max(pts.length * 3, 64, Math.round(curve.getLength() * 220));
    const sp = curve.getSpacedPoints(segs);
    const positions = new Float32Array((segs + 1) * 2 * 3);
    const uvs = new Float32Array((segs + 1) * 2 * 2);
    const indices = [];
    const first = ribbons.position.length / 3; // this ribbon's first vertex in the one mesh

    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const p = sp[i];
      const prev = sp[Math.max(0, i - 1)];
      const next = sp[Math.min(segs, i + 1)];
      const tx = next.x - prev.x, tz = next.z - prev.z;
      const len = Math.hypot(tx, tz) || 1;
      const nx = -tz / len, nz = tx / len;

      const tip = smooth(clamp(u / 0.05));
      const gorge = pinchAt > 0 ? 1 - 0.28 * Math.exp(-Math.pow((u - pinchAt) / 0.045, 2)) : 1;
      const halfW = lerp(w0, w1, Math.pow(u, 0.82)) * tip * gorge * fat;

      positions[i * 6 + 0] = p.x - nx * halfW;
      positions[i * 6 + 1] = y;
      positions[i * 6 + 2] = p.z - nz * halfW;
      positions[i * 6 + 3] = p.x + nx * halfW;
      positions[i * 6 + 4] = y;
      positions[i * 6 + 5] = p.z + nz * halfW;

      uvs[i * 4 + 0] = u;
      uvs[i * 4 + 1] = 0;
      uvs[i * 4 + 2] = u;
      uvs[i * 4 + 3] = 1;

      if (i < segs) {
        const a = first + i * 2, b = a + 1, c = a + 2, d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
    }

    const core = new THREE.Color(coreHex);
    const edge = new THREE.Color(edgeHex);
    for (let i = 0; i < (segs + 1) * 2; i++) {
      ribbons.core.push(core.r, core.g, core.b);
      ribbons.edge.push(edge.r, edge.g, edge.b);
      ribbons.wet.push(opacity, mouthFade ? 0.68 : 0.0, shimmer);
    }
    for (const v of positions) ribbons.position.push(v);
    for (const v of uvs) ribbons.uv.push(v);
    for (const v of indices) ribbons.index.push(v);
    return curve;
  }
  // Call once every ribbon has been made.
  function drawRibbons() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(ribbons.position, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(ribbons.uv, 2));
    geo.setAttribute('aCore', new THREE.Float32BufferAttribute(ribbons.core, 3));
    geo.setAttribute('aEdge', new THREE.Float32BufferAttribute(ribbons.edge, 3));
    geo.setAttribute('aWet', new THREE.Float32BufferAttribute(ribbons.wet, 3));
    geo.setIndex(ribbons.index);

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: riverUniformTime,
        uEdgeBox: { value: edgeBox },
      },
      vertexShader: `
        attribute vec3 aCore;
        attribute vec3 aEdge;
        attribute vec3 aWet; // opacity, fade at the mouth, shimmer
        flat varying vec3 vCore;
        flat varying vec3 vEdge;
        flat varying vec3 vWet;
        varying vec2 vUv;
        varying vec2 vW;
        void main() {
          vUv = uv;
          vCore = aCore;
          vEdge = aEdge;
          vWet = aWet;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vW = wp.xz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        flat varying vec3 vCore;
        flat varying vec3 vEdge;
        flat varying vec3 vWet;
        #define uCore vCore
        #define uEdge vEdge
        #define uOpacity vWet.x
        #define uMouthFade vWet.y
        #define uShimmer vWet.z
        uniform float uTime;
        uniform vec4 uEdgeBox;
        varying vec2 vUv;
        varying vec2 vW;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                     mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
        }
        void main() {
          float crossDist = abs(vUv.y - 0.5) * 2.0;
          float bristle = noise(vec2(vUv.x * 38.0 - uTime * 0.50, vUv.y * 15.0));
          float paperBleed = (noise(vec2(vUv.x * 65.0, vUv.y * 9.0)) - 0.5) * 0.22;
          float alpha = 1.0 - smoothstep(0.50 + paperBleed, 0.98, crossDist);
          alpha *= mix(0.68, 1.0, smoothstep(0.22, 0.78, bristle));
          alpha *= smoothstep(0.0, 0.11, vUv.x);
          alpha *= 1.0 - smoothstep(0.93, 1.0, vUv.x) * uMouthFade;
          float mN = (bristle - 0.5) * 0.16;
          alpha *= smoothstep(uEdgeBox.x, uEdgeBox.x + 0.65, vW.x + mN)
                 * smoothstep(uEdgeBox.y, uEdgeBox.y - 0.48, vW.x + mN)
                 * smoothstep(uEdgeBox.z, uEdgeBox.z + 0.40, vW.y + mN)
                 * smoothstep(uEdgeBox.w, uEdgeBox.w - 0.65, vW.y + mN);
          if (alpha < 0.02) discard;
          vec3 col = mix(uCore, uEdge, smoothstep(0.12, 0.86, crossDist));
          // Delicate silk water-ripple highlight along the pale-blue river core
          float silk = smoothstep(0.56, 0.84, bristle) * (1.0 - smoothstep(0.0, 0.55, crossDist));
          col = mix(col, vec3(0.86, 0.93, 0.97), silk * uShimmer);
          gl_FragColor = vec4(col, alpha * uOpacity);
        }
      `,
    });

    const rivers = new THREE.Mesh(geo, mat);
    // On the ground, under everything that stands on it: after the pools of wash (-2), before crowns,
    // hairlines and clouds (0). Left to be sorted by distance, a river was painted over any crown that
    // stood further from the camera than the middle of the map.
    rivers.renderOrder = -1.5;
    rivers.matrixAutoUpdate = false;
    scene.add(rivers);
  }

  for (const b of DATA.branches) {
    const isTier1 = b.tier === 1;
    const isTrunk =
      b.name === '珠江' ||
      b.name === '桂江' ||
      b.name === '北江' ||
      b.name === '東江' ||
      b.name === '紅水河—黔江' ||
      b.name === '左江' ||
      b.name === '右江';
    makeBrushRibbon(b.pts, {
      w0: isTier1 ? 0.0021 : 0.0014,
      w1: isTrunk ? 0.0068 : isTier1 ? 0.0050 : 0.0033,
      coreHex: isTier1 ? 0x548ab5 : 0x6b9dc4,
      edgeHex: isTier1 ? 0x86b7d8 : 0x9ac5e2,
      opacity: isTier1 ? 0.78 : 0.62,
      y: isTier1 ? 0.0018 : 0.0014,
      mouthFade: b.estuary,
      shimmer: isTrunk ? 0.18 : 0.0,
    });
  }

  // Pale-blue West River main stem ("淡花青／晴水藍西江主流")
  const stemCurve = makeBrushRibbon(DATA.stem, {
    w0: 0.0062,
    w1: 0.0168,
    coreHex: 0x3f7cab,
    edgeHex: 0x77b0d6,
    opacity: 0.92,
    y: 0.003,
    pinchAt: DATA.pinchAt,
    mouthFade: true,
    shimmer: 0.28,
  });
  drawRibbons();

  return {
    seaMat,
    riverUniformTime,
    stemCurve,
    treeAnchors,
    cloudMeshes,
  };
}
