// @ts-nocheck
// Hand-painted Gungbat facade, cliff-painting, granite, glazed-tile & lotus-pond textures for Lingnan landmarks.
import * as THREE from 'three';

export function buildArchitectureTextures(rnd: () => number) {
  // 9. 512x512 Hand-Painted Gungbat Octagonal Pagoda Wall Texture for 南華寺靈照塔 (White Lime + Cinnabar Pillars & Arches + Ochre Trim!)
  const lingziuWallTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#f3efe6';
    g.fillRect(0, 0, 512, 512);

    // Subtle weathered lime-plaster patina blotches
    for (let i = 0; i < 60; i++) {
      const x = rnd() * 512, y = rnd() * 512, r = 16 + rnd() * 48;
      const grd = g.createRadialGradient(x, y, 2, x, y, r);
      grd.addColorStop(0, 'rgba(175, 168, 154, 0.16)');
      grd.addColorStop(1, 'rgba(243, 239, 230, 0)');
      g.fillStyle = grd;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }

    const RED_PIL = '#b93b29';
    const OCHRE_TRIM = '#dca638';
    const DARK_OPEN = '#1c2026';
    const BLIND_WALL = '#e5dfd3';

    // Draw 2 alternating octagonal face templates side by side (x=0..256 has open window arch, x=256..512 has recessed blind arch)
    for (let face = 0; face < 2; face++) {
      const x0 = face * 256;
      const cx = x0 + 128;
      const isOpen = face === 0;

      // ---- TOP HALF (y = 0..256 -> UV v = 0.5..1.0): Upper Stories (2F - 5F) ----
      // Cinnabar corner pilasters & top architrave beam
      g.fillStyle = RED_PIL;
      g.fillRect(x0, 0, 24, 256);
      g.fillRect(x0 + 256 - 24, 0, 24, 256);
      g.fillRect(x0, 0, 256, 24);
      // Ochre-yellow inner decorative border
      g.strokeStyle = OCHRE_TRIM;
      g.lineWidth = 7;
      g.strokeRect(x0 + 28, 28, 200, 220);

      // Central cinnabar semicircular arched niche/window
      g.fillStyle = RED_PIL;
      g.beginPath();
      g.arc(cx, 126, 52, Math.PI, 0, false);
      g.lineTo(cx + 52, 248);
      g.lineTo(cx - 52, 248);
      g.closePath();
      g.fill();

      // Inner arch opening (Face 0 = dark open upper window + white sill; Face 1 = full white recessed blind arch)
      g.fillStyle = BLIND_WALL;
      g.beginPath();
      g.arc(cx, 128, 36, Math.PI, 0, false);
      g.lineTo(cx + 36, 248);
      g.lineTo(cx - 36, 248);
      g.closePath();
      g.fill();

      if (isOpen) {
        g.fillStyle = DARK_OPEN;
        g.beginPath();
        g.arc(cx, 128, 36, Math.PI, 0, false);
        g.lineTo(cx + 36, 176);
        g.lineTo(cx - 36, 176);
        g.closePath();
        g.fill();
      }

      // Flanking small square wall niches on upper shoulders of each arch (Photos 1 & 3!)
      for (const nx of [x0 + 50, x0 + 256 - 72]) {
        g.fillStyle = OCHRE_TRIM;
        g.fillRect(nx, 88, 22, 22);
        g.fillStyle = '#5a626a';
        g.fillRect(nx + 4, 92, 14, 14);
      }

      // ---- BOTTOM HALF (y = 256..512 -> UV v = 0.0..0.5): Tall 1st Story (1F) ----
      // Pale celadon sub-eave frieze band at top of 1F
      g.fillStyle = '#bdd2c3';
      g.fillRect(x0, 256, 256, 18);
      // Cinnabar corner pilasters, upper beam, and mid-story horizontal divider beam ("紅柱紅額枋")
      g.fillStyle = RED_PIL;
      g.fillRect(x0, 274, 24, 238);
      g.fillRect(x0 + 256 - 24, 274, 24, 238);
      g.fillRect(x0, 274, 256, 16);
      g.fillRect(x0, 358, 256, 16);

      // Ochre trim inside lower portal bay
      g.strokeStyle = OCHRE_TRIM;
      g.lineWidth = 6;
      g.strokeRect(x0 + 27, 377, 202, 131);

      // Inscribed stone plaque ("靈照") on upper frieze of main face
      if (isOpen) {
        g.strokeStyle = '#7b8288';
        g.lineWidth = 3;
        g.strokeRect(cx - 34, 304, 68, 38);
      }

      // Tall 1F cinnabar-framed arched portal
      g.fillStyle = RED_PIL;
      g.beginPath();
      g.arc(cx, 438, 52, Math.PI, 0, false);
      g.lineTo(cx + 52, 512);
      g.lineTo(cx - 52, 512);
      g.closePath();
      g.fill();

      g.fillStyle = isOpen ? DARK_OPEN : BLIND_WALL;
      g.beginPath();
      g.arc(cx, 440, 36, Math.PI, 0, false);
      g.lineTo(cx + 36, 512);
      g.lineTo(cx - 36, 512);
      g.closePath();
      g.fill();
    }

    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.repeat.set(4, 1);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  // 10. 左江花山岩畫：the cliff face itself, to be laid on the rock of the model (landmarks/gwongsai.ts), not a
  // panel in front of it. The paintings are on the bare limestone: figures in red ochre, most of them
  // seen from the front with the arms raised and the knees out (the frog posture), the limbs bent at
  // right angles, standing in rows; a far larger one among them with a ring-pommelled sword at the waist
  // and an animal under the feet; rings with a star in them (bronze drums). The cliff is buff and ochre,
  // with dark streaks where water runs down it and white ones where it has left lime; the paint has
  // flaked. All of this follows the photographs the user supplied (README, 景點嘅出處).
  // The picture has no ground of its own: everything fades out before the edge of the canvas, so that
  // no edge shows on the rock.
  const faasaanMuralTex = (() => {
    // The painted stretch of the model's cliff is 0.218 wide by 0.194 high, measured along the rock
    // (landmarks/gwongsai.ts maps the picture by that length), and the canvas has the same shape, or every
    // figure would be pulled wide. Places below are given on a square of 1024 and spread to the width (px).
    const N = 1024;
    const WIDE = 1152;
    const px = (x) => WIDE / 2 + (x - N / 2) * (WIDE / N);
    const c = document.createElement('canvas');
    c.width = WIDE;
    c.height = N;
    const g = c.getContext('2d');
    const bell = () => (rnd() + rnd() + rnd()) / 1.5 - 1; // -1..1, mostly near 0

    // The weathered face: washes of buff, ochre and rust run together, thinning out raggedly
    const TONES = [[226, 204, 166], [214, 180, 130], [234, 224, 204], [204, 156, 116], [222, 194, 146]];
    for (let i = 0; i < 260; i++) {
      const r = 50 + rnd() * 62;
      const [cr, cg, cb] = TONES[i % TONES.length];
      g.save();
      g.translate(px(N / 2 + bell() * 400), N * 0.5 + bell() * 330);
      g.scale(0.62, 1.75); // taller than wide: the colours of the cliff run down it
      const grd = g.createRadialGradient(0, 0, r * 0.15, 0, 0, r);
      grd.addColorStop(0, `rgba(${cr},${cg},${cb},0.2)`);
      grd.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      g.fillStyle = grd;
      g.fillRect(-r, -r, r * 2, r * 2);
      g.restore();
    }
    // A streak that runs down the rock, strongest in the middle of its length and gone at both ends
    const run = (x, y0, len, w, [cr, cg, cb], a) => {
      const grd = g.createLinearGradient(0, y0, 0, y0 + len);
      grd.addColorStop(0, `rgba(${cr},${cg},${cb},0)`);
      grd.addColorStop(0.22, `rgba(${cr},${cg},${cb},${a})`);
      grd.addColorStop(0.7, `rgba(${cr},${cg},${cb},${a * 0.7})`);
      grd.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      g.strokeStyle = grd;
      g.lineCap = 'round';
      const sway = (rnd() - 0.5) * 26;
      for (const k of [1, 0.55]) {
        g.lineWidth = w * k;
        g.beginPath();
        g.moveTo(px(x), y0);
        g.bezierCurveTo(px(x) + sway, y0 + len * 0.35, px(x) - sway * 0.6, y0 + len * 0.7, px(x) + sway * 0.3, y0 + len);
        g.stroke();
      }
    };
    // 水漬：dark where water runs down the face, to either side of the largest figure and not across it
    for (let i = 0; i < 10; i++) {
      const side = i % 2 ? 1 : -1;
      run(N / 2 + side * (118 + rnd() * 300), 70 + rnd() * 230, 200 + rnd() * 380, 4 + rnd() * 9, [34, 48, 66], 0.3 + rnd() * 0.2);
    }

    // The figures, on a sheet of their own so that the paint alone can be worn away afterwards
    const sheet = document.createElement('canvas');
    sheet.width = WIDE;
    sheet.height = N;
    const f = sheet.getContext('2d');
    f.lineCap = 'round';
    f.lineJoin = 'round';
    const REDS = ['#a83220', '#9e2a1a', '#b23c26', '#932617'];
    const paint = () => {
      f.strokeStyle = f.fillStyle = REDS[Math.floor(rnd() * REDS.length)];
      f.globalAlpha = 0.92 + rnd() * 0.08;
    };
    // Seen from the front: a round head, a body that narrows to the waist, the arms out and up, the legs out and down
    const frog = (x, y, s, { chief = false, plume = false } = {}) => {
      f.save();
      f.translate(px(x), y);
      f.rotate((rnd() - 0.5) * 0.09);
      f.scale(s, s);
      paint();
      const limb = chief ? 4.6 : 6; // the largest figure is drawn with a finer brush for its size
      f.beginPath();
      f.arc(0, -42, chief ? 7.5 : 8, 0, Math.PI * 2);
      f.fill();
      if (plume || chief) {
        f.lineWidth = chief ? 2.6 : 3.4;
        f.beginPath();
        f.moveTo(-4, -48);
        f.lineTo(-11, -61);
        f.moveTo(4, -48);
        f.lineTo(11, -61);
        f.stroke();
      }
      f.beginPath();
      f.moveTo(-10, -32);
      f.lineTo(10, -32);
      f.lineTo(5.5, 6);
      f.lineTo(-5.5, 6);
      f.closePath();
      f.fill();
      for (const m of [-1, 1]) {
        // the arm: out from the shoulder, a little down, then straight up from the elbow
        f.lineWidth = limb;
        f.beginPath();
        f.moveTo(m * 8, -29);
        f.lineTo(m * 25, -25);
        f.lineTo(m * 26, -48);
        f.stroke();
        if (chief || s > 1.05) {
          f.lineWidth = chief ? 1.7 : 2.2;
          for (const d of [-5, 0, 5]) {
            f.beginPath();
            f.moveTo(m * 26, -48);
            f.lineTo(m * 26 + d, -57);
            f.stroke();
          }
        }
        // the leg: the thigh out and down to the knee, the shin straight down, the foot turned out
        f.lineWidth = limb + 0.5;
        f.beginPath();
        f.moveTo(m * 4, 4);
        f.lineTo(m * 22, 14);
        f.lineTo(m * 23, 36);
        f.lineTo(m * 30, 37);
        f.stroke();
      }
      if (chief) {
        // 環首刀：across the waist, the ring at the hilt
        f.lineWidth = 2.6;
        f.beginPath();
        f.moveTo(-8, -1);
        f.lineTo(30, 10);
        f.stroke();
        f.beginPath();
        f.arc(-12.5, -2.5, 4.4, 0, Math.PI * 2);
        f.stroke();
      }
      f.restore();
    };
    // A ring with a star in it, some with a second ring: a bronze drum seen from above
    const drum = (x, y, r, rings = 1) => {
      f.save();
      f.translate(px(x), y);
      paint();
      f.lineWidth = Math.max(3, r * 0.2);
      f.beginPath();
      f.arc(0, 0, r, 0, Math.PI * 2);
      f.stroke();
      if (rings > 1) {
        f.lineWidth = Math.max(2, r * 0.1);
        f.beginPath();
        f.arc(0, 0, r * 0.62, 0, Math.PI * 2);
        f.stroke();
      }
      f.lineWidth = Math.max(2, r * 0.11);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI + 0.2;
        f.beginPath();
        f.moveTo(-Math.cos(a) * r * 0.44, -Math.sin(a) * r * 0.44);
        f.lineTo(Math.cos(a) * r * 0.44, Math.sin(a) * r * 0.44);
        f.stroke();
      }
      f.restore();
    };
    // An animal seen from the side, as under the feet of the largest figure
    const beast = (x, y, s) => {
      f.save();
      f.translate(px(x), y);
      f.scale(s, s);
      paint();
      f.fillRect(-17, -5, 34, 10);
      f.fillRect(13, -13, 12, 11);
      f.lineWidth = 3.4;
      f.beginPath();
      for (const lx of [-14, -6, 8, 15]) {
        f.moveTo(lx, 4);
        f.lineTo(lx, 17);
      }
      f.moveTo(-17, -4);
      f.lineTo(-25, -15);
      f.stroke();
      f.restore();
    };
    // Rows of figures standing on a line, as they do on the cliff
    const row = (y, x0, x1, n, s, line) => {
      for (let i = 0; i < n; i++) {
        const x = x0 + ((x1 - x0) * i) / (n - 1) + (rnd() - 0.5) * 16;
        frog(x, y + (rnd() - 0.5) * 14, s * (0.88 + rnd() * 0.26), { plume: rnd() > 0.72 });
      }
      if (line) {
        paint();
        f.lineWidth = 4;
        f.beginPath();
        f.moveTo(px(x0) - 30, y + 38 * s + 8);
        f.quadraticCurveTo(px((x0 + x1) / 2), y + 38 * s + 14, px(x1) + 30, y + 38 * s + 6);
        f.stroke();
      }
    };
    // Few and large: in the story's view the whole painted stretch is some ninety pixels across, and a
    // figure a twentieth of its height is a speck. On the cliff itself there are far more of them.
    row(206, 262, 762, 4, 1.18, false);
    frog(512, 474, 3.15, { chief: true });
    beast(518, 628, 1.55);
    drum(352, 318, 34, 2);
    drum(676, 330, 30);
    drum(716, 548, 33, 2);
    drum(318, 556, 23);
    frog(214, 408, 1.5, { plume: true });
    frog(812, 420, 1.45);
    row(744, 212, 816, 6, 1.26, true);
    row(872, 300, 730, 5, 0.98, true);

    // 剝落：the paint has come away in flecks and in patches
    f.globalCompositeOperation = 'destination-out';
    f.globalAlpha = 1;
    for (let i = 0; i < 1100; i++) {
      f.beginPath();
      f.arc(rnd() * WIDE, rnd() * N, 0.8 + rnd() * 3.2, 0, Math.PI * 2);
      f.fill();
    }
    for (let i = 0; i < 54; i++) {
      const x = rnd() * WIDE;
      const y = rnd() * N;
      const r = 14 + rnd() * 34;
      const grd = f.createRadialGradient(x, y, 1, x, y, r);
      grd.addColorStop(0, 'rgba(0,0,0,0.62)');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      f.fillStyle = grd;
      f.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // and thins out towards the edge of the painted stretch, like the cliff's colour under it
    f.save();
    f.translate(WIDE / 2, N * 0.53);
    f.scale(WIDE / N, 1);
    const edge = f.createRadialGradient(0, 0, N * 0.36, 0, 0, N * 0.5);
    edge.addColorStop(0, 'rgba(0,0,0,0)');
    edge.addColorStop(1, 'rgba(0,0,0,1)');
    f.fillStyle = edge;
    f.fillRect(-N, -N, N * 2, N * 2);
    f.restore();
    g.drawImage(sheet, 0, 0);

    // 鐘乳水痕：lime left by the water, over rock and paint alike
    for (let i = 0; i < 8; i++) run(170 + rnd() * 684, 150 + rnd() * 380, 140 + rnd() * 260, 3 + rnd() * 6, [244, 242, 234], 0.42 + rnd() * 0.22);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  // 11. 512x512 Hand-Painted Macau Granite Ashlar & Carved Bas-Relief Texture for 大三巴牌坊!
  const stPaulGraniteTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#ddd8ce';
    g.fillRect(0, 0, 512, 512);

    const rows = 20, cols = 10;
    const rh = 512 / rows, cw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let k = -1; k <= cols; k++) {
        const v = 214 + Math.round((rnd() - 0.5) * 18);
        g.fillStyle = `rgb(${v},${v - 4},${v - 11})`;
        g.fillRect(k * cw + off + 1, r * rh + 1, cw - 2, rh - 2);
      }
    }
    // Weathered sub-tropical granite lichen & carved frieze shadow wash
    for (let i = 0; i < 80; i++) {
      const x = rnd() * 512, y = rnd() * 512, rad = 18 + rnd() * 55;
      const grd = g.createRadialGradient(x, y, 2, x, y, rad);
      grd.addColorStop(0, 'rgba(112, 108, 98, 0.16)');
      grd.addColorStop(1, 'rgba(221, 216, 206, 0)');
      g.fillStyle = grd;
      g.beginPath();
      g.arc(x, y, rad, 0, Math.PI * 2);
      g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  // 12. 512x512 Hand-Painted Gungbat Celadon-Silver Glass Curtain Wall Texture for 香港中信大廈 & 維港摩天樓群!
  const glassCurtainTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    const skyGrd = g.createLinearGradient(0, 0, 0, 512);
    skyGrd.addColorStop(0, '#c8dce6');
    skyGrd.addColorStop(0.5, '#9ab8c9');
    skyGrd.addColorStop(1, '#6f90a6');
    g.fillStyle = skyGrd;
    g.fillRect(0, 0, 512, 512);

    // Diagonal silk-cloud reflections across glass facade
    g.fillStyle = 'rgba(248, 251, 253, 0.24)';
    for (const [y0, h] of [[40, 65], [190, 80], [350, 60]]) {
      g.beginPath();
      g.moveTo(0, y0);
      g.lineTo(512, y0 - 48);
      g.lineTo(512, y0 - 48 + h);
      g.lineTo(0, y0 + h);
      g.closePath();
      g.fill();
    }

    // 32 horizontal floor spandrel bands + 24 crisp silver-grey vertical curtain-wall mullions!
    for (let r = 0; r < 32; r++) {
      const y = r * 16;
      g.fillStyle = r % 8 === 0 ? 'rgba(46, 66, 82, 0.45)' : 'rgba(54, 78, 96, 0.24)';
      g.fillRect(0, y, 512, r % 8 === 0 ? 4 : 2.2);
    }
    g.strokeStyle = 'rgba(240, 246, 250, 0.48)';
    g.lineWidth = 1.4;
    for (let k = 0; k <= 24; k++) {
      const x = (k / 24) * 512;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, 512);
      g.stroke();
    }

    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  // 13. 512x512 Hand-Painted Kaiping Ruishi Diaolou ("開平第一樓・瑞石樓") 5-Story Pebble-Dash Concrete & Alternating Pediment Facade Texture!
  const seoisekWallTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#d4cab7';
    g.fillRect(0, 0, 512, 512);

    // Subtle weathered Lingnan pebble-dash concrete patina ("水刷石風化肌理")
    for (let i = 0; i < 95; i++) {
      const x = rnd() * 512, y = rnd() * 512, rad = 16 + rnd() * 56;
      const grd = g.createRadialGradient(x, y, 2, x, y, rad);
      grd.addColorStop(0, i % 2 ? 'rgba(122, 114, 98, 0.16)' : 'rgba(238, 232, 218, 0.18)');
      grd.addColorStop(1, 'rgba(212, 202, 183, 0)');
      g.fillStyle = grd;
      g.beginPath();
      g.arc(x, y, rad, 0, Math.PI * 2);
      g.fill();
    }

    // 5 Story Registers from Top (y=0..102 = 5F) down to Bottom (y=412..512 = 1F)
    const floors = [
      { y0: 0, h: 102, style: 'tripleArch' }, // 5F: 3 large connected blind Roman relief arches
      { y0: 102, h: 102, style: 'tri' },      // 4F: 3 sharp triangular pediments
      { y0: 204, h: 104, style: 'arch' },     // 3F: 3 curved segmental arch hoods
      { y0: 308, h: 104, style: 'triDentil' },// 2F: 3 triangular pediments + green/ochre glazed dentil frieze
      { y0: 412, h: 100, style: 'base' },     // 1F: fortified grey-stone base + iron gate/windows
    ];

    const winXs = [124, 256, 388];

    for (const fl of floors) {
      const { y0, h, style } = fl;
      if (style === 'base') {
        g.fillStyle = '#b9b2a3';
        g.fillRect(0, y0, 512, h);
      }

      // Left & Right Carved Grey-Relief Corner Pilasters ("四角灰塑雕花壁柱", Photo 1!)
      for (const px of [8, 462]) {
        g.fillStyle = '#ece7dc';
        g.fillRect(px, y0 + 6, 42, h - 12);
        g.strokeStyle = '#7e776a';
        g.lineWidth = 2;
        g.strokeRect(px + 5, y0 + 11, 32, h - 22);
        // Stippled floral relief pattern inside pilaster panel
        g.fillStyle = 'rgba(110, 102, 86, 0.42)';
        for (let sy = y0 + 18; sy < y0 + h - 18; sy += 12) {
          g.beginPath();
          g.arc(px + 21, sy, 4.5, 0, Math.PI * 2);
          g.fill();
        }
      }

      // Green-and-ochre glazed tile dentil band along top of 2F (Photo 1!)
      if (style === 'triDentil') {
        for (let dx = 54; dx < 454; dx += 12) {
          g.fillStyle = (dx / 12) % 2 === 0 ? '#3a6b56' : '#c89b3c';
          g.fillRect(dx, y0 + 8, 7, 7);
        }
      }

      // 5th-story Triple Connected Blind Roman Relief Arches ("五樓三連半圓浮雕大拱框")
      if (style === 'tripleArch') {
        g.strokeStyle = '#f0ece2';
        g.lineWidth = 7;
        for (const wx of winXs) {
          g.beginPath();
          g.arc(wx, y0 + 58, 62, Math.PI * 1.06, -Math.PI * 0.06, false);
          g.stroke();
        }
      }

      // 3 Iron-Barred Windows per Floor + Story-Specific Moulded Pediments!
      for (let wi = 0; wi < 3; wi++) {
        const wx = winXs[wi];
        const wy = y0 + (style === 'tripleArch' ? 42 : 40);
        const ww = 38, wh = style === 'base' && wi === 1 ? 54 : 44;

        // White moulded window frame & sill
        g.fillStyle = '#ede8dd';
        g.fillRect(wx - ww / 2 - 5, wy - 4, ww + 10, wh + 9);
        g.fillStyle = '#8b8375';
        g.fillRect(wx - ww / 2 - 8, wy + wh + 3, ww + 16, 5);

        // Pediment hood above window
        g.strokeStyle = '#f2eee4';
        g.fillStyle = '#e8e2d5';
        g.lineWidth = 4.5;
        if (style === 'tri' || style === 'triDentil') {
          g.beginPath();
          g.moveTo(wx - 28, wy - 5);
          g.lineTo(wx, wy - 24);
          g.lineTo(wx + 28, wy - 5);
          g.closePath();
          g.fill();
          g.stroke();
        } else if (style === 'arch' || style === 'base') {
          g.beginPath();
          g.arc(wx, wy - 3, 25, Math.PI, 0, false);
          g.stroke();
        }

        // Dark recessed window + vertical iron security bars ("鐵枝防盜窗")
        g.fillStyle = '#251d18';
        g.fillRect(wx - ww / 2, wy, ww, wh);
        g.strokeStyle = 'rgba(165, 156, 142, 0.52)';
        g.lineWidth = 1.6;
        for (let bx = wx - ww / 2 + 7; bx < wx + ww / 2; bx += 7.5) {
          g.beginPath();
          g.moveTo(bx, wy);
          g.lineTo(bx, wy + wh);
          g.stroke();
        }
      }

      // Dark weathered cornice shadow line at top of each floor
      g.fillStyle = 'rgba(42, 38, 34, 0.42)';
      g.fillRect(0, y0, 512, 5);
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  // 14. 512x512 Hand-Painted Ming Grey-Buff Brick & Staggered True/Blind Arch Texture for 南寧青秀山龍象塔!
  const lungzoengBrickTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#c9c4b6';
    g.fillRect(0, 0, 512, 512);

    // 32 rows of fine unpainted Ming grey-buff coursed brickwork ("素雅青灰微暖水磨磚牆", Photos 1, 2, 3, 5!)
    const rows = 32, cols = 12;
    const rh = 512 / rows, cw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let k = -1; k <= cols; k++) {
        const v = 196 + Math.round((rnd() - 0.5) * 20);
        g.fillStyle = `rgb(${v + 2},${v},${v - 10})`;
        g.fillRect(k * cw + off + 0.8, r * rh + 0.8, cw - 1.6, rh - 1.6);
      }
    }

    // Subtle corner-edge mortar line between octagonal faces
    for (const fx of [0, 256, 510]) {
      g.fillStyle = 'rgba(238, 235, 226, 0.55)';
      g.fillRect(fx, 0, 3, 512);
    }

    // Draw 2 alternating octagonal face templates: Face 0 (x=0..256) = Deep Open Arch; Face 1 (x=256..512) = Brick-Infilled Blind Arch!
    for (let face = 0; face < 2; face++) {
      const x0 = face * 256;
      const cx = x0 + 128;
      const isOpen = face === 0;

      // Top sawtooth corbel shadow under eaves on both upper (y=0..256) and 1F (y=256..512) registers
      for (const yTop of [0, 256]) {
        const shd = g.createLinearGradient(0, yTop, 0, yTop + 34);
        shd.addColorStop(0, 'rgba(32, 34, 30, 0.48)');
        shd.addColorStop(1, 'rgba(32, 34, 30, 0)');
        g.fillStyle = shd;
        g.fillRect(x0, yTop, 256, 34);
      }

      // ---- Upper Stories Register (y = 0..256 -> UV v = 0.5..1.0) ----
      // Double-ring brick semicircular arch hood ("雙層清水磚券頂")
      g.strokeStyle = '#9a9486';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(cx, 134, 48, Math.PI, 0, false);
      g.stroke();

      if (isOpen) {
        // Deep dark open arched doorway!
        g.fillStyle = '#181c20';
        g.beginPath();
        g.arc(cx, 136, 42, Math.PI, 0, false);
        g.lineTo(cx + 42, 256);
        g.lineTo(cx - 42, 256);
        g.closePath();
        g.fill();
      } else {
        // Recessed brick-infilled blind arch ("磚砌假券龕", Photos 1, 2, 3, 5!)
        g.fillStyle = 'rgba(132, 126, 114, 0.36)';
        g.beginPath();
        g.arc(cx, 136, 42, Math.PI, 0, false);
        g.lineTo(cx + 42, 252);
        g.lineTo(cx - 42, 252);
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(72, 68, 60, 0.48)';
        g.lineWidth = 3;
        g.stroke();
      }

      // ---- 1st Story Register (y = 256..512 -> UV v = 0.0..0.5) ----
      g.strokeStyle = '#969082';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(cx, 392, 50, Math.PI, 0, false);
      g.stroke();

      if (isOpen) {
        // Tall 1F entrance portal with vertical iron grille gate ("一樓鐵柵券門", Photo 1!)
        g.fillStyle = '#171b1e';
        g.beginPath();
        g.arc(cx, 394, 44, Math.PI, 0, false);
        g.lineTo(cx + 44, 512);
        g.lineTo(cx - 44, 512);
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(168, 174, 166, 0.58)';
        g.lineWidth = 2.0;
        for (let gx = cx - 34; gx <= cx + 34; gx += 8.5) {
          g.beginPath();
          g.moveTo(gx, 362);
          g.lineTo(gx, 512);
          g.stroke();
        }
      } else {
        g.fillStyle = 'rgba(130, 124, 112, 0.36)';
        g.beginPath();
        g.arc(cx, 394, 44, Math.PI, 0, false);
        g.lineTo(cx + 44, 508);
        g.lineTo(cx - 44, 508);
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(72, 68, 60, 0.45)';
        g.lineWidth = 3;
        g.stroke();
      }
    }

    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.repeat.set(4, 1);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  // 15. 256x256 Hand-Painted Emerald Garden Pond & Floating Lotus-Leaf Texture for 佛山順德清暉園!
  const lotusPondTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const wGrd = g.createRadialGradient(128, 128, 18, 128, 128, 165);
    wGrd.addColorStop(0, '#2c5844');
    wGrd.addColorStop(0.65, '#35664e');
    wGrd.addColorStop(1, '#234736');
    g.fillStyle = wGrd;
    g.fillRect(0, 0, 256, 256);

    // Subtle sky/pavilion water ripples
    g.strokeStyle = 'rgba(210, 232, 224, 0.18)';
    g.lineWidth = 1.4;
    for (let y = 18; y < 245; y += 16) {
      g.beginPath();
      g.moveTo(12, y);
      g.quadraticCurveTo(128, y + (rnd() - 0.5) * 8, 244, y);
      g.stroke();
    }

    // Floating emerald lotus pads ("翠綠荷葉") & pink-white lotus buds + golden koi flecks!
    for (let i = 0; i < 42; i++) {
      const lx = 22 + rnd() * 212;
      const ly = 22 + rnd() * 212;
      const lr = 5 + rnd() * 9;
      g.fillStyle = i % 3 === 0 ? '#5c9368' : i % 2 === 0 ? '#457a54' : '#6ca376';
      g.strokeStyle = '#1d3a2a';
      g.lineWidth = 1.0;
      g.beginPath();
      g.arc(lx, ly, lr, 0.15, Math.PI * 1.92);
      g.lineTo(lx, ly);
      g.closePath();
      g.fill();
      g.stroke();
      if (i % 7 === 0) {
        // Delicate pink-tipped white lotus blossom
        g.fillStyle = '#f5dfe4';
        g.beginPath();
        g.arc(lx + lr * 0.6, ly - lr * 0.4, 3.2, 0, Math.PI * 2);
        g.fill();
      }
    }
    for (let k = 0; k < 8; k++) {
      g.fillStyle = '#d95832';
      g.fillRect(35 + rnd() * 185, 35 + rnd() * 185, 5, 2.2);
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  // 16. 256x256 Song-Gungbat "庾嶺寒梅" Red & White Winter Plum Blossom Canopy Texture for 梅關古道!
  const plumBlossomTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    // Gnarled iron-stroke old plum twigs ("鐵骨老梅枝")
    g.strokeStyle = '#261d1a';
    g.lineCap = 'round';
    const twigs = [
      [128, 226, 92, 148, 52, 92],
      [128, 220, 168, 142, 206, 86],
      [108, 172, 134, 112, 126, 54],
      [152, 162, 188, 126, 218, 132],
      [86, 142, 46, 138, 34, 114],
    ];
    for (const [x0, y0, x1, y1, x2, y2] of twigs) {
      g.lineWidth = 4.2;
      g.beginPath();
      g.moveTo(x0, y0);
      g.quadraticCurveTo(x1, y1, x2, y2);
      g.stroke();
    }
    // Five-petal crimson-pink ("紅梅") & snow-white ("白梅") blossoms + golden stamens
    for (let i = 0; i < 64; i++) {
      const a = rnd() * Math.PI * 2;
      const rad = Math.pow(rnd(), 0.62) * 92;
      const bx = 128 + Math.cos(a) * rad;
      const by = 118 + Math.sin(a) * rad * 0.82;
      const isWhite = i % 3 === 0;
      const pr = 4.0 + rnd() * 3.4;
      g.fillStyle = isWhite ? '#faf7f2' : i % 2 === 0 ? '#d83b50' : '#ef8596';
      g.strokeStyle = isWhite ? 'rgba(90, 52, 56, 0.55)' : 'rgba(110, 22, 34, 0.55)';
      g.lineWidth = 0.8;
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2 + i * 0.3;
        const px = bx + Math.cos(pa) * pr * 0.72;
        const py = by + Math.sin(pa) * pr * 0.72;
        g.beginPath();
        g.arc(px, py, pr * 0.52, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
      g.fillStyle = '#e8b838';
      g.beginPath();
      g.arc(bx, by, 1.5, 0, Math.PI * 2);
      g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  // 17. 256x256 Imperial Golden-Yellow Glazed Tubular Tile Texture ("宮殿式金黃琉璃筒瓦貼圖") for 香港嗇色園黃大仙祠!
  const goldenTileTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#e49e2c';
    g.fillRect(0, 0, 256, 256);
    const cols = 16;
    const cw = 256 / cols;
    for (let i = 0; i < cols; i++) {
      const x = i * cw;
      const grd = g.createLinearGradient(x, 0, x + cw, 0);
      grd.addColorStop(0, '#b57416');
      grd.addColorStop(0.38, '#f6bf52');
      grd.addColorStop(0.75, '#e29a28');
      grd.addColorStop(1, '#9e6210');
      g.fillStyle = grd;
      g.fillRect(x, 0, cw, 256);
    }
    g.strokeStyle = 'rgba(110, 62, 8, 0.36)';
    g.lineWidth = 1.1;
    for (let y = 16; y < 256; y += 20) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(256, y);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 2);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  return {
    lingziuWallTex,
    faasaanMuralTex,
    stPaulGraniteTex,
    glassCurtainTex,
    seoisekWallTex,
    lungzoengBrickTex,
    lotusPondTex,
    plumBlossomTex,
    goldenTileTex,
  };
}
