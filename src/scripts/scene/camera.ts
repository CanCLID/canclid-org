// Dynamic Scroll Camera Choreography:
// - Supports both 12.5° classical telephoto overview & wider 24°–28° low-angle 3D horizon shots ("見地平線平遠深遠鏡頭")
// - Smoothly interpolates FOV, lookAt target (with optional elevation lookY), and lens-calibrated camera offset
// - Automatically centers & scales the 3D viewport inside the open canvas beside active left/right chapter panels
import * as THREE from 'three';
import { DATA, W as toWorld } from '../../data/river.ts';
import { TELE_FOV, v3, clamp, smooth, lerp } from './constants.ts';

// A phone, upright. The header is a strip of paper across the top of the screen and a chapter's panel a sheet
// across its foot (global.css, the block for narrow windows), so the map is what shows between the two, and
// a chapter's view is centred there, not on the screen: PHONE_HEAD is the header's height in px (--hd-h) and
// PHONE_PEEK the sheet's while it is shut (--peek), which is how it stands unless the reader opens it. Change
// them with the stylesheet. The view was set at 28% of the height whatever stood over it, which on an iPhone
// SE put the look point 47px under a header 140px tall, the sights at the top of the view behind the marks.
const PHONE_MAX_W = 820;
const PHONE_HEAD = 78;
const PHONE_PEEK = 124;

export const lensMulOf = (fovDeg: number) =>
  Math.tan((15 * Math.PI) / 180) / Math.tan(((fovDeg * 0.5) * Math.PI) / 180);

export function createScrollCamera(camera: THREE.PerspectiveCamera) {
  const keyOf = (k: (typeof DATA.keys)[number]) => ({
    p: k.p,
    look: v3(k.look, k.lookY ?? 0),
    rawOff: new THREE.Vector3(k.off[0], k.off[1], k.off[2]),
    shift: k.shift,
    fov: k.fov ?? TELE_FOV,
    orbit: k.orbit
      ? {
          pivot: toWorld(k.orbit.center[0], k.orbit.center[1]),
          dir: k.orbit.dir ?? 'short',
          panFrom: k.orbit.panFrom,
          radiusPull: k.orbit.radiusPull ?? 0,
          focusWeight: k.orbit.focusWeight ?? 0.86,
        }
      : null,
  });
  // Two sets of keys: the ones written for a wide window, and the same with what a key says of a phone laid
  // over it (`m` in data/river.ts). aim() takes the set that suits the window; the keys stand at the same
  // points of the scroll in both.
  const KEY_WIDE = DATA.keys.map(keyOf);
  const KEY_PHONE = DATA.keys.map((k) => keyOf({ ...k, ...k.m }));
  let KEY = KEY_WIDE;

  const goalLook = new THREE.Vector3();
  const goalPos = new THREE.Vector3();
  const look = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const orbitPosA = new THREE.Vector3();
  const orbitPosB = new THREE.Vector3();

  let goalFov = TELE_FOV;
  let curFov = TELE_FOV;
  let goalShift = -0.115;
  let curShift = -0.115;
  let wide = 1;
  let closing = 0;
  let phoneIndexTop: number | undefined;
  let W = 0;
  let H = 0;
  let storyWidth = 0;
  let openingEdge = 0;
  let closingEdge = 0;
  let lastOx = NaN;
  let lastOy = NaN;
  let openingWeight = 1;
  let closingWeight = 0;

  const openWideOf = (p: number) => clamp(1 - (p - KEY[1].p) / (KEY[2].p - KEY[1].p));
  const endWideOf = (p: number) =>
    clamp((p - KEY[KEY.length - 3].p) / (KEY[KEY.length - 2].p - KEY[KEY.length - 3].p));

  function aim(p: number) {
    KEY = camera.aspect < 0.9 && (W || window.innerWidth) <= PHONE_MAX_W ? KEY_PHONE : KEY_WIDE;
    let i = 0;
    while (i < KEY.length - 2 && p > KEY[i + 1].p) i++;
    const a = KEY[i];
    const b = KEY[i + 1];
    const u = clamp((p - a.p) / (b.p - a.p));
    const t = smooth(u);

    goalLook.lerpVectors(a.look, b.look, t);
    goalFov = lerp(a.fov, b.fov, t);
    tmp.lerpVectors(a.rawOff, b.rawOff, t).multiplyScalar(lensMulOf(goalFov));

    const rawShift = lerp(a.shift, b.shift, t);
    closing = endWideOf(p);
    wide = Math.max(openWideOf(p), closing);
    const w = smooth(wide);
    let scaleFactor = 1;

    if (camera.aspect < 0.9) {
      scaleFactor = 1 + (0.9 - camera.aspect) * (1.25 + 0.80 * wide);
      tmp.multiplyScalar(scaleFactor);
      goalShift = rawShift;
    } else {
      const vw = storyWidth || window.innerWidth || 1440;
      const vh = H || window.innerHeight || 900;
      const pad = Math.min(56, Math.max(20, vw * 0.039));

      // Interpolate the space beside the opening headline and the closing index.
      const copyEdge = lerp(openingEdge, closingEdge, smooth(closing));
      const availW = Math.max(400, vw - copyEdge - pad * 0.4);
      const mapAspect = availW / vh;
      const overviewScale = mapAspect < 1.38 ? (1.38 / mapAspect) * 0.98 : 1.0;

      // Chapter available canvas (beside capped 500px `.panel` when shifted, or full-bleed when `shift === 0`)
      const panelEdge = pad + Math.min(vw * 0.37, 500) + 14;
      const chapAvailW = Math.max(380, vw - panelEdge - pad * 0.5);
      const chapAspect = chapAvailW / vh;
      const sideChapScale = chapAspect < 1.22 ? clamp(1.22 / chapAspect, 1.0, 1.26) : 1.0;
      const fullAspect = vw / vh;
      const fullChapScale = fullAspect < 1.78 ? clamp(1.78 / fullAspect, 1.0, 1.22) : 1.0;
      const shiftWeight = clamp(Math.abs(rawShift) / 0.12);
      const chapScale = lerp(fullChapScale, sideChapScale, shiftWeight);

      scaleFactor = lerp(chapScale, overviewScale, w);
      tmp.multiplyScalar(scaleFactor);

      const rightBias = lerp(0.505, 0.565, clamp((mapAspect - 1.32) / 0.40));
      const overviewShift = 0.5 - (copyEdge + availW * rightBias) / vw;
      const openCenterFrac = (panelEdge + chapAvailW * 0.50) / vw; // > 0.5 when panel is on left
      // Fit each end of the move before interpolating. Thresholding the interpolated shift
      // used to move the target by a whole panel offset in a single scroll tick.
      const panelPx = Math.round(Math.abs(0.5 - openCenterFrac) * vw);
      const chapterPx = lerp(Math.sign(a.shift), Math.sign(b.shift), t) * panelPx;
      goalShift = lerp(chapterPx, Math.round(overviewShift * vw), w) / (W || vw);
    }

    if (a.orbit && a.orbit.panFrom !== undefined) {
      // Two-phase seamless sweep without mid-rotation braking:
      // 1) u in [0, panFrom]: `goalLook` stays locked on `a.look` (e.g. 廣州) while orbiting to a landmark angle (e.g. 諮議局側面);
      // 2) u in [panFrom, 1]: continues rotating smoothly while simultaneously panning `goalLook` & pulling back to `b` (e.g. 韶關).
      const pf = clamp(a.orbit.panFrom, 0, 0.95);
      const tPan = u <= pf ? 0 : smooth((u - pf) / (1 - pf));
      goalLook.lerpVectors(a.look, b.look, tPan);

      orbitPosA.copy(a.rawOff).multiplyScalar(lensMulOf(a.fov) * scaleFactor);
      orbitPosB.copy(b.rawOff).multiplyScalar(lensMulOf(b.fov) * scaleFactor);

      const rA = Math.hypot(orbitPosA.x, orbitPosA.z);
      const rB = Math.hypot(orbitPosB.x, orbitPosB.z);
      const thA = Math.atan2(orbitPosA.x, orbitPosA.z);
      const thB = Math.atan2(orbitPosB.x, orbitPosB.z);
      let dTh = thB - thA;
      if (a.orbit.dir === 'cw') {
        if (dTh > 0) dTh -= Math.PI * 2;
      } else if (a.orbit.dir === 'ccw') {
        if (dTh < 0) dTh += Math.PI * 2;
      } else {
        while (dTh > Math.PI) dTh -= Math.PI * 2;
        while (dTh < -Math.PI) dTh += Math.PI * 2;
      }

      const th = thA + dTh * t;
      const tDist = 0.18 * t + 0.82 * tPan;
      const r = lerp(rA, rB, tDist) + a.orbit.radiusPull * 4 * t * (1 - t);
      const py = lerp(orbitPosA.y, orbitPosB.y, tDist);
      goalPos.set(goalLook.x + r * Math.sin(th), goalLook.y + py, goalLook.z + r * Math.cos(th));
    } else if (a.orbit) {
      // DJI-style cylindrical Point-of-Interest (POI) drone orbit:
      // Locks onto `pivot` (e.g. 廣州) while sweeping around the eastern flank (惠州 -> 深圳/香港) into the southern finale
      const [px0, pz0] = a.orbit.pivot;
      orbitPosA.copy(a.rawOff).multiplyScalar(lensMulOf(a.fov) * scaleFactor).add(a.look);
      orbitPosB.copy(b.rawOff).multiplyScalar(lensMulOf(b.fov) * scaleFactor).add(b.look);

      const dxA = orbitPosA.x - px0;
      const dzA = orbitPosA.z - pz0;
      const dxB = orbitPosB.x - px0;
      const dzB = orbitPosB.z - pz0;
      const rA = Math.hypot(dxA, dzA);
      const rB = Math.hypot(dxB, dzB);
      const thA = Math.atan2(dxA, dzA);
      const thB = Math.atan2(dxB, dzB);
      let dTh = thB - thA;
      if (a.orbit.dir === 'cw') {
        if (dTh > 0) dTh -= Math.PI * 2;
      } else if (a.orbit.dir === 'ccw') {
        if (dTh < 0) dTh += Math.PI * 2;
      } else {
        while (dTh > Math.PI) dTh -= Math.PI * 2;
        while (dTh < -Math.PI) dTh += Math.PI * 2;
      }

      const th = thA + dTh * t;
      const r = lerp(rA, rB, t) + a.orbit.radiusPull * 4 * t * (1 - t);
      const py = lerp(orbitPosA.y, orbitPosB.y, t);
      goalPos.set(px0 + r * Math.sin(th), py, pz0 + r * Math.cos(th));

      const pull = Math.sin(Math.PI * t) * a.orbit.focusWeight;
      goalLook.x = lerp(goalLook.x, px0, pull);
      goalLook.z = lerp(goalLook.z, px0 === undefined ? goalLook.z : pz0, pull);
    } else {
      goalPos.copy(goalLook).add(tmp);
    }
  }

  function frameView(k: number) {
    if (W <= 0 || H <= 0) return;
    const portrait = W / H < 0.9;
    const ox = portrait ? 0 : W * curShift;
    // Ease the framing with the lens. Keep the weights through a toolbar resize so
    // we can refit all three positions without jumping to the end of a move.
    openingWeight = lerp(openingWeight, closing > 0 ? 0 : smooth(wide), k);
    closingWeight = lerp(closingWeight, smooth(closing), k);
    const chapterMid = W <= PHONE_MAX_W ? (PHONE_HEAD + H - PHONE_PEEK) / 2 : H * 0.28;
    const chapterY = Math.round(portrait ? H / 2 - chapterMid : H * 0.026);
    const openingY = portrait ? Math.round(H / 2 - H * 0.72) : chapterY;
    const closingY = phoneIndexTop === undefined ? openingY : Math.round(H / 2 - (PHONE_HEAD + phoneIndexTop) / 2);
    const oy = chapterY + (openingY - chapterY) * openingWeight + (closingY - chapterY) * closingWeight;
    const fovChanged = Math.abs(camera.fov - curFov) > 1e-4;
    if (fovChanged) {
      camera.fov = curFov;
    }
    if (ox !== lastOx || oy !== lastOy || fovChanged) {
      camera.setViewOffset(W, H, ox, oy, W, H);
      lastOx = ox;
      lastOy = oy;
    }
  }

  function setViewport(nextW: number, nextH: number, layout: {
    storyWidth: number;
    heroWidth: number;
    indexWidth: number;
    indexTop?: number;
  }) {
    phoneIndexTop = nextW <= PHONE_MAX_W ? layout.indexTop : undefined;
    W = nextW;
    H = nextH;
    storyWidth = layout.storyWidth;
    // In the wide overview the westernmost city sits near the edge of the map.
    // Reserve the padded column plus one place-name plate so 百色 clears the text at its own point.
    const wideDesktop = smooth(clamp((storyWidth - 1440) / 160));
    const plateRoom = 72;
    openingEdge = lerp(Math.min(storyWidth * 0.31, 445), layout.heroWidth + plateRoom, wideDesktop);
    closingEdge = lerp(Math.min(storyWidth * 0.34, 475), layout.indexWidth + plateRoom, wideDesktop);
    camera.aspect = W / H;
    lastOx = NaN;
    frameView(0);
  }

  function step(k: number) {
    camera.position.lerp(goalPos, k);
    look.lerp(goalLook, k);
    curShift = lerp(curShift, goalShift, k);
    curFov = lerp(curFov, goalFov, k);
    frameView(k);
    camera.lookAt(look);
    camera.updateMatrixWorld();
  }

  function snap() {
    camera.position.copy(goalPos);
    look.copy(goalLook);
    curShift = goalShift;
    curFov = goalFov;
    frameView(1);
    camera.lookAt(look);
    camera.updateMatrixWorld();
  }

  function isMoving() {
    return camera.position.distanceToSquared(goalPos) > 1e-6 || look.distanceToSquared(goalLook) > 1e-6 ||
      Math.abs(curFov - goalFov) > 0.005 || Math.abs(curShift - goalShift) > 0.0005 ||
      Math.abs(openingWeight + closingWeight - smooth(wide)) > 0.001 ||
      Math.abs(closingWeight - smooth(closing)) > 0.001;
  }

  // Free roaming (scene/play.ts) borrows the camera. lend(): the lens and the sideways set of the view as
  // the scroll has them now. takeBack(): where the reader left things, so that step() eases home from
  // there instead of jumping.
  function lend() {
    return { fov: curFov, shift: curShift };
  }
  function takeBack(fromLook: THREE.Vector3, fov: number, shift: number) {
    look.copy(fromLook);
    curFov = fov;
    curShift = shift;
    lastOx = NaN;
  }

  return {
    aim,
    setViewport,
    step,
    snap,
    isMoving,
    lend,
    takeBack,
    look,
    getWide: () => wide,
    getLensMul: () => lensMulOf(curFov),
  };
}
