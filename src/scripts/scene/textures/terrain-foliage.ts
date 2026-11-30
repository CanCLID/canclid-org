// @ts-nocheck
// Procedural Gungbat terrain, masonry, roof-tile, Lingnan foliage, sail, cloud & petal textures.
import * as THREE from 'three';
import { seeded } from '../constants';

export function buildTerrainFoliageTextures(rnd: () => number) {
  // 1. 1024x1024 Ultra-Fine Song Gungbat Rock Cun Texture ("工筆細密小斧劈皴＋披麻皴＋水墨分染")
  const seonTex = (() => {
    const N = 1024;
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d');
    g.fillStyle = '#d4dce0';
    g.fillRect(0, 0, N, N);

    // Wet mineral-wash blotches ("分染水漬")
    for (let i = 0; i < 220; i++) {
      const x = rnd() * N, y = rnd() * N, r = 32 + rnd() * 110;
      const grd = g.createRadialGradient(x, y, 4, x, y, r);
      const v = Math.round(140 + rnd() * 95);
      grd.addColorStop(0, `rgba(${v},${v + 6},${v + 10},0.16)`);
      grd.addColorStop(0.82, `rgba(${v - 24},${v - 16},${v - 10},0.11)`);
      grd.addColorStop(1, 'rgba(212,220,224,0)');
      g.fillStyle = grd;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }

    // 2,800 fine wolf-hair Gungbat cun strokes ("狼毫細密披麻皴與小斧劈皴")!
    g.lineCap = 'round';
    for (let i = 0; i < 2800; i++) {
      const x = rnd() * N, y = rnd() * N;
      const len = 22 + rnd() * 95;
      const slant = (rnd() - 0.5) * 22;
      const dark = rnd() > 0.32;
      g.strokeStyle = dark ? `rgba(18, 26, 34, ${(0.07 + rnd() * 0.16).toFixed(3)})` : 'rgba(248, 250, 252, 0.18)';
      g.lineWidth = 0.55 + rnd() * 1.35;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + slant * 0.4 + (rnd() - 0.5) * 6, y + len * 0.5, x + slant, y + len);
      g.stroke();
    }

    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    return t;
  })();

  // 2. 512x512 Fine Lingnan Blue-Grey Brick Wall ("精細工筆青磚貼圖")
  const brickTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#9aa5ae';
    g.fillRect(0, 0, 512, 512);
    const rows = 28, cols = 14;
    const rh = 512 / rows, cw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let k = -1; k <= cols; k++) {
        const v = 142 + Math.round((rnd() - 0.5) * 22);
        g.fillStyle = `rgb(${v - 4},${v + 2},${v + 8})`;
        g.fillRect(k * cw + off + 1, r * rh + 1, cw - 2, rh - 2);
      }
    }
    g.strokeStyle = 'rgba(22, 28, 36, 0.36)';
    g.lineWidth = 1.0;
    for (let r = 0; r <= rows; r++) {
      g.beginPath();
      g.moveTo(0, r * rh);
      g.lineTo(512, r * rh);
      g.stroke();
    }
    const ao = g.createLinearGradient(0, 0, 0, 512);
    ao.addColorStop(0, 'rgba(18, 26, 34, 0.36)');
    ao.addColorStop(0.22, 'rgba(18, 26, 34, 0)');
    ao.addColorStop(0.76, 'rgba(18, 26, 34, 0)');
    ao.addColorStop(1, 'rgba(24, 38, 36, 0.40)');
    g.fillStyle = ao;
    g.fillRect(0, 0, 512, 512);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  // 3. 512x512 Silk-White Lime Plaster Wall ("素絹粉牆水漬貼圖")
  const plasterTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#f2f0ea';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 90; i++) {
      const x = rnd() * 512, y = rnd() * 512, r = 24 + rnd() * 75;
      const grd = g.createRadialGradient(x, y, 2, x, y, r);
      grd.addColorStop(0, 'rgba(176, 186, 194, 0.14)');
      grd.addColorStop(1, 'rgba(242, 240, 234, 0)');
      g.fillStyle = grd;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    const ao = g.createLinearGradient(0, 0, 0, 512);
    ao.addColorStop(0, 'rgba(28, 36, 44, 0.24)');
    ao.addColorStop(0.18, 'rgba(28, 36, 44, 0)');
    ao.addColorStop(0.78, 'rgba(28, 36, 44, 0)');
    ao.addColorStop(1, 'rgba(32, 44, 46, 0.30)');
    g.fillStyle = ao;
    g.fillRect(0, 0, 512, 512);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  // 4. 512x512 Fine Gungbat Cylindrical Roof Tiles ("精細工筆筒瓦與瓦當貼圖")
  const makeRoofTex = (baseRgb, darkRgb) => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 512);
    grd.addColorStop(0, `rgb(${baseRgb[0] + 20},${baseRgb[1] + 22},${baseRgb[2] + 22})`);
    grd.addColorStop(1, `rgb(${darkRgb[0]},${darkRgb[1]},${darkRgb[2]})`);
    g.fillStyle = grd;
    g.fillRect(0, 0, 512, 512);

    const cols = 32;
    const cw = 512 / cols;
    for (let i = 0; i < cols; i++) {
      const x = i * cw;
      g.fillStyle = 'rgba(255,255,255,0.14)';
      g.fillRect(x + 2, 0, cw * 0.32, 512);
      g.strokeStyle = 'rgba(12, 16, 22, 0.58)';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, 512);
      g.stroke();
    }
    g.strokeStyle = 'rgba(12, 16, 22, 0.30)';
    g.lineWidth = 0.9;
    for (let y = 18; y < 512; y += 20) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(512, y);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const slateRoofTex = makeRoofTex([60, 72, 84], [32, 40, 50]);
  const jadeRoofTex = makeRoofTex([46, 94, 80], [24, 54, 46]);
  const emeraldTileTex = makeRoofTex([34, 138, 106], [18, 86, 64]);

  // 5. 512x512 Ultra-Fine Song Gungbat Foliage ("宋院工筆雙勾夾葉／攢針松扇簇")
  const makeFineFoliageTex = (mode) => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    g.translate(256, 256);

    const inner = g.createRadialGradient(0, 14, 12, 0, 14, 195);
    inner.addColorStop(0, mode === 'kapok' ? 'rgba(120, 28, 20, 0.45)' : 'rgba(24, 46, 44, 0.58)');
    inner.addColorStop(1, 'rgba(24, 46, 44, 0)');
    g.fillStyle = inner;
    g.beginPath();
    g.arc(0, 14, 195, 0, Math.PI * 2);
    g.fill();

    if (mode === 'coconut') {
      // Tropical Leizhou / Guangzhouwan Feather-Coconut Crown ("湛江雷州海濱羽狀彎垂椰葉冠")
      for (let f = 0; f < 11; f++) {
        const fa = (f / 11) * Math.PI * 2 + (rnd() - 0.5) * 0.22;
        const reach = 152 + rnd() * 48;
        g.save();
        g.rotate(fa);
        g.strokeStyle = f % 2 ? '#2c683e' : '#3f8450';
        g.lineWidth = 3.4;
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(reach * 0.52, -22, reach, 26);
        g.stroke();
        for (let lf = 0.16; lf <= 0.98; lf += 0.065) {
          const px = reach * lf;
          const py = -22 * 2 * lf * (1 - lf) + 26 * lf * lf;
          const pinLen = (1 - Math.abs(lf - 0.52) * 1.1) * 34 + 10;
          for (const side of [-1, 1]) {
            g.strokeStyle = lf > 0.68 ? '#62a862' : '#285e38';
            g.lineWidth = 1.65;
            g.beginPath();
            g.moveTo(px, py);
            g.lineTo(px + 14, py + side * pinLen);
            g.stroke();
          }
        }
        g.restore();
      }
    } else if (mode === 'waterpine') {
      // Lingnan Relict Glyptostrobus pensilis ("嶺南水松羽狀條形軟葉簇：翠青帶秋冬微赭金梢")
      for (let i = 0; i < 82; i++) {
        const ang = rnd() * Math.PI * 2;
        const dist = Math.pow(rnd(), 0.64) * 182;
        const fx = Math.cos(ang) * dist;
        const fy = Math.sin(ang) * dist * 0.66;
        const isAutumnTip = dist > 122 && rnd() > 0.52;
        g.save();
        g.translate(fx, fy);
        g.rotate((fx >= 0 ? 0.25 : -0.25) + (rnd() - 0.5) * 0.45);
        g.strokeStyle = isAutumnTip ? '#b66a36' : '#24584c';
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(-16, -2);
        g.quadraticCurveTo(0, 3, 18, 6);
        g.stroke();
        for (let k = -4; k <= 4; k++) {
          const bx = k * 3.6;
          g.strokeStyle = isAutumnTip ? (k % 2 ? '#cf884a' : '#a85c2e') : k % 2 ? '#3e806b' : '#2b6454';
          g.lineWidth = 1.25;
          g.beginPath();
          g.moveTo(bx, 2);
          g.lineTo(bx + 3.5, -9.5);
          g.moveTo(bx, 2);
          g.lineTo(bx + 3.5, 10.5);
          g.stroke();
        }
        g.restore();
      }
    } else if (mode === 'palm') {
      // Tropical Kouang-Tchéou-Wan Fan-Palm Crown ("湛江海濱蒲葵扇葉冠")
      for (let f = 0; f < 14; f++) {
        const fa = (f / 14) * Math.PI * 2 + (rnd() - 0.5) * 0.18;
        const reach = 135 + rnd() * 52;
        g.save();
        g.rotate(fa);
        g.strokeStyle = f % 2 ? '#295240' : '#3a6c54';
        g.lineWidth = 3.2;
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(reach * 0.55, -14, reach, 10);
        g.stroke();
        // Radiating palm leaflets along each frond
        for (let lf = 0.22; lf <= 1.0; lf += 0.09) {
          const px = reach * lf;
          const py = -14 * 2 * lf * (1 - lf) + 10 * lf * lf;
          for (const side of [-1, 1]) {
            g.strokeStyle = lf > 0.7 ? '#4a7f63' : '#234738';
            g.lineWidth = 1.6;
            g.beginPath();
            g.moveTo(px, py);
            g.lineTo(px + 18, py + side * (16 + lf * 14));
            g.stroke();
          }
        }
        g.restore();
      }
    } else if (mode === 'pine') {
      // Song Dynasty "攢針松" radiating fine ink pine-needle fans!
      for (let i = 0; i < 64; i++) {
        const ang = rnd() * Math.PI * 2;
        const dist = Math.pow(rnd(), 0.65) * 185;
        const fx = Math.cos(ang) * dist;
        const fy = Math.sin(ang) * dist * 0.72;
        g.save();
        g.translate(fx, fy);
        // Subtle malachite wash behind fan
        g.fillStyle = 'rgba(42, 82, 70, 0.45)';
        g.beginPath();
        g.arc(0, -6, 18, Math.PI * 1.08, Math.PI * 1.92);
        g.fill();
        // 11 razor-sharp radiating pine needles!
        g.strokeStyle = '#12181d';
        g.lineWidth = 1.25;
        for (let n = -5; n <= 5; n++) {
          const na = -Math.PI / 2 + n * 0.14;
          g.beginPath();
          g.moveTo(0, 2);
          g.lineTo(Math.cos(na) * 21, Math.sin(na) * 21);
          g.stroke();
        }
        g.restore();
      }
    } else {
      const count = mode === 'kapok' ? 68 : 135;
      for (let i = 0; i < count; i++) {
        const ang = rnd() * Math.PI * 2;
        const dist = Math.pow(rnd(), 0.62) * 188;
        const lx = Math.cos(ang) * dist;
        const ly = Math.sin(ang) * dist * 0.78;
        g.save();
        g.translate(lx, ly);
        g.rotate(ang + (rnd() - 0.5) * 0.75);

        if (mode === 'kapok') {
          // Miniature 5-petal imbricate Bombax ceiba cup with golden throat & dark anthers
          for (let p = 0; p < 5; p++) {
            g.save();
            g.rotate((p * Math.PI * 2) / 5);
            g.fillStyle = p % 2 ? '#cb2c1a' : '#eb4726';
            g.strokeStyle = 'rgba(92, 16, 10, 0.45)';
            g.lineWidth = 1.1;
            g.beginPath();
            g.moveTo(-5.2, -1.5);
            g.bezierCurveTo(-8.5, -7, -10.5, -14, -9.2, -20.5);
            g.quadraticCurveTo(0, -25.5, 9.2, -20.5);
            g.bezierCurveTo(10.5, -14, 8.5, -7, 5.2, -1.5);
            g.closePath();
            g.fill();
            g.stroke();
            g.restore();
          }
          g.fillStyle = '#f49226';
          g.beginPath();
          g.arc(0, 0, 5.2, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#2c1310';
          for (let a = 0; a < 7; a++) {
            const sa = (a * Math.PI * 2) / 7;
            g.beginPath();
            g.arc(Math.cos(sa) * 4.4, Math.sin(sa) * 4.4, 1.2, 0, Math.PI * 2);
            g.fill();
          }
        } else {
          // Fine "雙勾夾葉" leaf spray (3-leaf rosette!)
          const shade = rnd();
          if (mode === 'lychee' && shade > 0.80) {
            g.fillStyle = '#c83422';
            g.strokeStyle = '#1c1210';
            g.lineWidth = 1.5;
            g.beginPath();
            g.arc(0, 0, 10.5, 0, Math.PI * 2);
            g.fill();
            g.stroke();
          } else {
            for (const la of [-0.45, 0, 0.45]) {
              g.save();
              g.rotate(la);
              g.fillStyle = shade > 0.55 ? '#3d6e5e' : shade > 0.22 ? '#294d44' : '#4f7f6d';
              g.strokeStyle = '#12181c';
              g.lineWidth = 1.35;
              g.beginPath();
              g.ellipse(10, 0, 13, 5.2, 0, 0, Math.PI * 2);
              g.fill();
              g.stroke();
              g.restore();
            }
          }
        }
        g.restore();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const pineTex = makeFineFoliageTex('pine');
  const banyanLeafTex = makeFineFoliageTex('banyan');
  const kapokClusterTex = makeFineFoliageTex('kapok');
  const lycheeLeafTex = makeFineFoliageTex('lychee');
  const palmTex = makeFineFoliageTex('palm');
  const coconutTex = makeFineFoliageTex('coconut');
  const waterPineTex = makeFineFoliageTex('waterpine');

  // 6. 512x128 Silk-Mist Cloud Ribbon Texture ("2.5D 視差流雲片貼圖")
  const cloudRibbonTex = (() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const g = c.getContext('2d');
    for (let i = 0; i < 16; i++) {
      const cx = 60 + (i / 15) * 392 + (rnd() - 0.5) * 24;
      const cy = 66 + (rnd() - 0.5) * 22;
      const rx = 44 + rnd() * 58;
      const ry = 18 + rnd() * 22;
      const grd = g.createRadialGradient(cx, cy, 4, cx, cy, rx);
      grd.addColorStop(0, 'rgba(245, 245, 245, 0.90)');
      grd.addColorStop(0.65, 'rgba(245, 245, 245, 0.48)');
      grd.addColorStop(1, 'rgba(245, 245, 245, 0)');
      g.fillStyle = grd;
      g.save();
      g.translate(cx, cy);
      g.scale(1, ry / rx);
      g.beginPath();
      g.arc(0, 0, rx, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  // 7. Authentic Tanned-Ochre/Cinnabar Battened Chinese Junk Lug-Sail ("薯莨染赭紅竹插中式硬帆貼圖") & Cooking Smoke
  const sailTex = (() => {
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 256;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 192, 256);
    grd.addColorStop(0, '#c44634');
    grd.addColorStop(0.55, '#ad3728');
    grd.addColorStop(1, '#8c291d');
    g.fillStyle = grd;
    g.fillRect(0, 0, 192, 256);

    // Subtle vertical canvas seam strips ("帆布拼接縫")
    g.strokeStyle = 'rgba(54, 14, 10, 0.22)';
    g.lineWidth = 1.2;
    for (let x = 24; x < 192; x += 24) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, 256);
      g.stroke();
    }
    // Traditional darker tanned reinforcement patches at head & clew corners (seen on Duk Ling!)
    g.fillStyle = 'rgba(72, 18, 14, 0.35)';
    g.beginPath();
    g.arc(96, 8, 34, 0, Math.PI);
    g.fill();
    g.beginPath();
    g.arc(184, 248, 42, Math.PI, Math.PI * 1.5);
    g.lineTo(184, 248);
    g.fill();

    // Strong horizontal bamboo battens ("竹插／帆肋") & dark bolt-rope border
    g.strokeStyle = '#241814';
    g.lineWidth = 3.2;
    g.strokeRect(2, 2, 188, 252);
    for (let y = 34; y < 245; y += 34) {
      g.strokeStyle = '#3b2618';
      g.lineWidth = 3.4;
      g.beginPath();
      g.moveTo(2, y);
      g.lineTo(190, y);
      g.stroke();
      g.strokeStyle = 'rgba(236, 198, 142, 0.45)';
      g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(4, y - 1.2);
      g.lineTo(188, y - 1.2);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  const smokeTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grd.addColorStop(0, 'rgba(105, 118, 130, 0.34)');
    grd.addColorStop(0.55, 'rgba(145, 156, 166, 0.15)');
    grd.addColorStop(1, 'rgba(245, 245, 245, 0)');
    g.fillStyle = grd;
    g.beginPath();
    g.arc(32, 32, 30, 0, Math.PI * 2);
    g.fill();
    return new THREE.CanvasTexture(c);
  })();

  // 8. 3-Step Cel-Wash Gradient Map ("石分三面、屋分陰陽") for "Pseudo-3D" Toon Architecture!
  const celRamp = (() => {
    const data = new Uint8Array([
      0, 0, 0, 255,
      135, 135, 135, 255,
      255, 255, 255, 255,
    ]);
    const t = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
    t.minFilter = THREE.NearestFilter;
    t.magFilter = THREE.NearestFilter;
    t.needsUpdate = true;
    return t;
  })();

  // 512x512 2x2 Botanical Kapok Blossom Atlas ("木棉／英雄花整朵連萼帶蕊四姿圖集"):
  // - Quadrant 0 (TL): 3/4 open 5-petal imbricate blossom (broad obovate boat-prow petals, golden throat, orange stamen bundles, dark-sepia anthers, 5-cleft crimson stigma)
  // - Quadrant 1 (TR): Side-3/4 shuttlecock falling blossom (3-lobed leathery olive-sepia calyx cup, S-curved reflexed wing petals, foreshortened front lip petal, rising stamen tuft)
  // - Quadrant 2 (BL): Side goblet profile blossom (prominent olive-brown calyx clasping warm orange corolla base, swept-up fleshy scarlet petals)
  // - Quadrant 3 (BR): Tilted 3/4 fallen blossom resting obliquely with side calyx lobe
  const kapokPetalTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    const rnd = seeded(202608);

    const traceOpenPetal = () => {
      g.beginPath();
      g.moveTo(-21, -4);
      g.bezierCurveTo(-29, -20, -37.5, -42, -35.5, -63);
      g.bezierCurveTo(-33.5, -79, -20, -91, -5, -97.5);
      g.quadraticCurveTo(2.5, -100.5, 9.5, -96.5);
      g.bezierCurveTo(23, -89, 35.5, -75, 36.5, -57);
      g.bezierCurveTo(37.5, -38, 29, -18, 22, -4);
      g.quadraticCurveTo(0, 6, -21, -4);
      g.closePath();
    };

    const drawOpenPetal = ({ rotDeg = 0, sx = 1, sy = 1, tx = 0, ty = 0, shade = 0 }) => {
      g.save();
      g.translate(tx, ty);
      g.rotate((rotDeg * Math.PI) / 180);
      g.scale(sx, sy);

      const pGrd = g.createLinearGradient(0, -4, 2, -100);
      pGrd.addColorStop(0, '#f59622');
      pGrd.addColorStop(0.24, '#ea4c21');
      pGrd.addColorStop(0.62, shade > 0.5 ? '#c62415' : shade > 0.25 ? '#dc311b' : '#ec4222');
      pGrd.addColorStop(0.90, shade > 0.5 ? '#db3921' : '#f45b35');
      pGrd.addColorStop(1, '#fa8c5c');
      traceOpenPetal();
      g.fillStyle = pGrd;
      g.fill();
      g.strokeStyle = 'rgba(98, 16, 10, 0.36)';
      g.lineWidth = 1.2;
      g.lineJoin = 'round';
      g.stroke();

      const cGrd = g.createLinearGradient(-34, -45, 34, -55);
      cGrd.addColorStop(0, 'rgba(128, 14, 10, 0.42)');
      cGrd.addColorStop(0.34, 'rgba(160, 24, 14, 0)');
      cGrd.addColorStop(0.76, 'rgba(252, 138, 92, 0.18)');
      cGrd.addColorStop(1, 'rgba(254, 178, 128, 0.52)');
      traceOpenPetal();
      g.fillStyle = cGrd;
      g.fill();

      // Longitudinal petal veins
      g.strokeStyle = 'rgba(124, 18, 12, 0.19)';
      g.lineWidth = 1.25;
      g.lineCap = 'round';
      for (const vx of [-20, -10, 0, 10, 20]) {
        g.beginPath();
        g.moveTo(vx * 0.45, -10);
        g.quadraticCurveTo(vx * 0.96, -52, vx * 0.52, -90);
        g.stroke();
      }

      // Velvety rolled margin highlight
      g.fillStyle = 'rgba(253, 166, 114, 0.54)';
      g.beginPath();
      g.moveTo(-8, -96.5);
      g.quadraticCurveTo(2.5, -100, 10, -95.8);
      g.bezierCurveTo(23, -88, 34.5, -74, 35.5, -56);
      g.bezierCurveTo(31, -70, 20, -83, 7, -90.5);
      g.bezierCurveTo(1, -93.8, -4, -95.5, -8, -96.5);
      g.closePath();
      g.fill();
      g.restore();
    };

    const drawSideArchPetal = ({ dir = 1, reachX = 78, reachY = -56, dropTip = 18, thick = 34, shade = 0.2 }) => {
      const sGrd = g.createLinearGradient(0, 8, dir * reachX, reachY);
      sGrd.addColorStop(0, '#f38d22');
      sGrd.addColorStop(0.30, '#e84820');
      sGrd.addColorStop(0.72, shade > 0.45 ? '#c42315' : '#e63c20');
      sGrd.addColorStop(1, shade > 0.45 ? '#de4226' : '#f6683e');

      const x1 = dir * reachX * 0.28, y1 = reachY * 0.55;
      const x2 = dir * reachX * 0.78, y2 = reachY * 1.08;
      const tx = dir * reachX, ty = reachY + dropTip;
      const bx1 = dir * reachX * 0.84, by1 = ty + thick * 0.62;
      const bx2 = dir * reachX * 0.36, by2 = thick * 0.52;

      g.beginPath();
      g.moveTo(-dir * 12, 8);
      g.bezierCurveTo(x1, y1 - thick * 0.48, x2, y2 - thick * 0.32, tx, ty);
      g.quadraticCurveTo(tx + dir * 3, ty + 7, bx1, by1);
      g.bezierCurveTo(bx2, by2, dir * 16, 16, dir * 10, 10);
      g.closePath();
      g.fillStyle = sGrd;
      g.fill();
      g.strokeStyle = 'rgba(96, 16, 10, 0.34)';
      g.lineWidth = 1.2;
      g.stroke();

      g.fillStyle = 'rgba(254, 172, 118, 0.50)';
      g.beginPath();
      g.moveTo(x1 * 0.8, y1 - thick * 0.34);
      g.bezierCurveTo(x2 * 0.95, y2 - thick * 0.26, tx * 0.96, ty - 2, tx, ty);
      g.bezierCurveTo(x2 * 0.90, y2 - thick * 0.08, x1 * 0.9, y1 - thick * 0.14, x1 * 0.8, y1 - thick * 0.34);
      g.closePath();
      g.fill();
    };

    const drawFrontReflexedPetal = ({ ty = 6, w = 45, drop = 28 }) => {
      const fGrd = g.createLinearGradient(0, ty - 8, 0, ty + drop);
      fGrd.addColorStop(0, '#f28422');
      fGrd.addColorStop(0.32, '#eb4622');
      fGrd.addColorStop(0.78, '#f5643c');
      fGrd.addColorStop(1, '#be2014');

      g.beginPath();
      g.moveTo(-22, ty - 2);
      g.quadraticCurveTo(0, ty - 10, 22, ty - 2);
      g.bezierCurveTo(38, ty + 4, w, ty + drop * 0.58, w * 0.62, ty + drop * 0.90);
      g.quadraticCurveTo(0, ty + drop * 1.14, -w * 0.62, ty + drop * 0.90);
      g.bezierCurveTo(-w, ty + drop * 0.58, -38, ty + 4, -22, ty - 2);
      g.closePath();
      g.fillStyle = fGrd;
      g.fill();
      g.strokeStyle = 'rgba(96, 16, 10, 0.38)';
      g.lineWidth = 1.2;
      g.stroke();

      g.fillStyle = 'rgba(254, 176, 126, 0.45)';
      g.beginPath();
      g.moveTo(-w * 0.72, ty + drop * 0.42);
      g.quadraticCurveTo(0, ty + drop * 0.76, w * 0.72, ty + drop * 0.42);
      g.quadraticCurveTo(0, ty + drop * 0.98, -w * 0.72, ty + drop * 0.42);
      g.closePath();
      g.fill();
    };

    const drawStamenCluster = ({ count = 44, rx = 38, ry = 34, cy = 0, spreadUp = 0 }) => {
      g.save();
      g.scale(1, ry / rx);
      const tGrd = g.createRadialGradient(0, cy * (rx / ry), 2, 0, cy * (rx / ry), rx * 0.85);
      tGrd.addColorStop(0, '#d94e14');
      tGrd.addColorStop(0.55, 'rgba(246, 142, 32, 0.92)');
      tGrd.addColorStop(1, 'rgba(235, 68, 30, 0)');
      g.fillStyle = tGrd;
      g.beginPath();
      g.arc(0, cy * (rx / ry), rx * 0.82, 0, Math.PI * 2);
      g.fill();
      g.restore();

      const anthers = [];
      g.lineCap = 'round';
      g.lineWidth = 1.9;
      for (let i = 0; i < count; i++) {
        const bundle = i % 5;
        const baseAng = (bundle * Math.PI * 2) / 5 + (rnd() - 0.5) * 0.56;
        const ring = i < 14 ? 0.34 + rnd() * 0.26 : 0.58 + rnd() * 0.42;
        let ex, ey, sx0, sy0, cx0, cy0;
        if (spreadUp > 0) {
          const t = (i / count) * 2 - 1 + (rnd() - 0.5) * 0.22;
          sx0 = t * 15;
          sy0 = cy + 6;
          ex = t * rx * (0.62 + rnd() * 0.44);
          ey = cy - spreadUp * (0.52 + rnd() * 0.50) + Math.abs(t) * 11;
          cx0 = sx0 * 0.55 + ex * 0.52;
          cy0 = (sy0 + ey) * 0.5 + 5;
        } else {
          sx0 = Math.cos(baseAng) * 4.5;
          sy0 = cy + Math.sin(baseAng) * 4.0;
          ex = Math.cos(baseAng) * rx * ring;
          ey = cy + Math.sin(baseAng) * ry * ring;
          cx0 = (sx0 + ex) * 0.54 + Math.sin(baseAng) * 4.5;
          cy0 = (sy0 + ey) * 0.54 - Math.cos(baseAng) * 4.5;
        }
        g.strokeStyle = i % 3 === 0 ? '#fb8c2e' : '#ec4c1e';
        g.beginPath();
        g.moveTo(sx0, sy0);
        g.quadraticCurveTo(cx0, cy0, ex, ey);
        g.stroke();
        anthers.push([ex, ey, rnd() * Math.PI]);
      }

      // Central crimson style + 5-cleft recurved star stigma ("五裂外彎紅柱頭")
      const stX = spreadUp > 0 ? 2.5 : 1.5;
      const stY = spreadUp > 0 ? cy - spreadUp * 1.10 : cy - ry * 0.44;
      g.strokeStyle = '#a51018';
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(0, cy + 3);
      g.quadraticCurveTo(stX * 0.6, (cy + stY) * 0.5, stX, stY);
      g.stroke();
      g.strokeStyle = '#b8141c';
      g.lineWidth = 1.75;
      for (let k = 0; k < 5; k++) {
        const a = (k * Math.PI * 2) / 5 - Math.PI / 2;
        const lx = stX + Math.cos(a) * 6.8;
        const ly = stY + Math.sin(a) * 5.6;
        g.beginPath();
        g.moveTo(stX, stY);
        g.quadraticCurveTo((stX + lx) * 0.5, (stY + ly) * 0.5 - 1.8, lx, ly);
        g.stroke();
      }

      // Dark purplish-sepia curved kidney anthers
      for (const [ax, ay, rot] of anthers) {
        g.save();
        g.translate(ax, ay);
        g.rotate(rot);
        g.fillStyle = '#2b120f';
        g.strokeStyle = 'rgba(252, 152, 78, 0.36)';
        g.lineWidth = 0.55;
        g.beginPath();
        g.ellipse(0, 0, 3.1, 1.7, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();
      }
    };

    const drawCalyxCup = ({ tx = 0, ty = 26, w = 34, h = 28, rot = 0, olive = 0.6 }) => {
      g.save();
      g.translate(tx, ty);
      g.rotate((rot * Math.PI) / 180);

      // Short stout woody pedicel stub
      g.fillStyle = '#261b12';
      g.beginPath();
      g.moveTo(-5.5, h * 0.72);
      g.lineTo(-4.2, h * 1.16);
      g.quadraticCurveTo(0, h * 1.26, 4.2, h * 1.16);
      g.lineTo(5.5, h * 0.72);
      g.closePath();
      g.fill();

      // Bulbous 3-lobed leathery olive-sepia calyx cup
      const calGrd = g.createLinearGradient(-w * 0.3, -h * 0.9, w * 0.3, h);
      calGrd.addColorStop(0, olive > 0.5 ? '#5c5524' : '#4d3a1d');
      calGrd.addColorStop(0.48, '#3a2c17');
      calGrd.addColorStop(1, '#1f160f');
      g.beginPath();
      g.moveTo(-w, -h * 0.36);
      g.quadraticCurveTo(-w * 0.72, -h * 0.98, -w * 0.33, -h * 0.50);
      g.quadraticCurveTo(0, -h * 1.08, w * 0.33, -h * 0.50);
      g.quadraticCurveTo(w * 0.72, -h * 0.98, w, -h * 0.36);
      g.bezierCurveTo(w * 1.04, h * 0.42, w * 0.56, h * 0.90, 0, h * 0.92);
      g.bezierCurveTo(-w * 0.56, h * 0.90, -w * 1.04, h * 0.42, -w, -h * 0.36);
      g.closePath();
      g.fillStyle = calGrd;
      g.fill();
      g.strokeStyle = '#19120c';
      g.lineWidth = 1.3;
      g.stroke();

      // Soft painterly warm-olive sheen along lit left rim of calyx
      const sheen = g.createRadialGradient(-w * 0.32, -h * 0.05, 1, -w * 0.25, h * 0.05, w * 0.65);
      sheen.addColorStop(0, 'rgba(138, 126, 58, 0.26)');
      sheen.addColorStop(1, 'rgba(138, 126, 58, 0)');
      g.fillStyle = sheen;
      g.fill();
      g.restore();
    };

    // Quadrant 0 (Top-Left: 128, 132) — 3/4 Open 5-Petal Imbricate Kapok
    g.save();
    g.translate(128, 132);
    g.scale(0.98, 0.91);
    for (let i = 0; i < 5; i++) {
      drawOpenPetal({ rotDeg: i * 72 - 12, sx: 1.0, sy: 1.0, shade: i === 2 || i === 3 ? 0.52 : 0.14 });
    }
    drawStamenCluster({ count: 46, rx: 39, ry: 35, cy: 0, spreadUp: 0 });
    g.restore();

    // Quadrant 1 (Top-Right: 384, 136) — Side-3/4 Shuttlecock Blossom with Calyx & Reflexed Front Lip
    g.save();
    g.translate(384, 136);
    drawOpenPetal({ rotDeg: -28, sx: 0.88, sy: 0.94, tx: -8, ty: 8, shade: 0.56 });
    drawOpenPetal({ rotDeg: 26, sx: 0.90, sy: 0.95, tx: 8, ty: 8, shade: 0.38 });
    drawSideArchPetal({ dir: -1, reachX: 92, reachY: -22, dropTip: 28, thick: 38, shade: 0.20 });
    drawSideArchPetal({ dir: 1, reachX: 90, reachY: -24, dropTip: 30, thick: 38, shade: 0.32 });
    drawStamenCluster({ count: 38, rx: 40, ry: 28, cy: 0, spreadUp: 60 });
    drawCalyxCup({ tx: 0, ty: 34, w: 32, h: 26, rot: 0, olive: 0.55 });
    drawFrontReflexedPetal({ ty: 6, w: 45, drop: 28 });
    g.restore();

    // Quadrant 2 (Bottom-Left: 128, 392) — Side Goblet Blossom with Olive-Sepia Calyx
    g.save();
    g.translate(128, 392);
    g.rotate((-14 * Math.PI) / 180);
    drawOpenPetal({ rotDeg: -18, sx: 0.78, sy: 0.98, tx: -6, ty: 14, shade: 0.62 });
    drawOpenPetal({ rotDeg: 18, sx: 0.80, sy: 0.98, tx: 8, ty: 14, shade: 0.48 });
    drawStamenCluster({ count: 30, rx: 32, ry: 22, cy: -6, spreadUp: 66 });
    drawSideArchPetal({ dir: -1, reachX: 68, reachY: -64, dropTip: 10, thick: 34, shade: 0.22 });
    drawSideArchPetal({ dir: 1, reachX: 66, reachY: -62, dropTip: 12, thick: 34, shade: 0.30 });
    drawOpenPetal({ rotDeg: 0, sx: 0.82, sy: 0.90, tx: 0, ty: 18, shade: 0.10 });
    drawCalyxCup({ tx: 0, ty: 26, w: 34, h: 30, rot: 0, olive: 0.82 });
    g.restore();

    // Quadrant 3 (Bottom-Right: 384, 386) — Tilted 3/4 Fallen Blossom
    g.save();
    g.translate(384, 386);
    g.rotate((16 * Math.PI) / 180);
    drawCalyxCup({ tx: 0, ty: 38, w: 27, h: 22, rot: -8, olive: 0.60 });
    for (let i = 0; i < 5; i++) {
      const isFront = i === 2 || i === 3;
      drawOpenPetal({ rotDeg: i * 72 + 36, sx: 0.95, sy: isFront ? 0.82 : 0.98, tx: 0, ty: 2, shade: i === 0 ? 0.48 : 0.18 });
    }
    drawStamenCluster({ count: 42, rx: 37, ry: 31, cy: 0, spreadUp: 14 });
    g.restore();

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    return t;
  })();

  return {
    seonTex,
    brickTex,
    plasterTex,
    slateRoofTex,
    jadeRoofTex,
    emeraldTileTex,
    pineTex,
    banyanLeafTex,
    kapokClusterTex,
    lycheeLeafTex,
    palmTex,
    coconutTex,
    waterPineTex,
    cloudRibbonTex,
    sailTex,
    smokeTex,
    celRamp,
    kapokPetalTex,
  };
}
