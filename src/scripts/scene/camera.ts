// Dynamic Scroll Camera Choreography:
// - Supports both 12.5° classical telephoto overview & wider 24°–28° low-angle 3D horizon shots ("見地平線平遠深遠鏡頭")
// - Smoothly interpolates FOV, lookAt target (with optional elevation lookY), and lens-calibrated camera offset
// - Automatically centers & scales the 3D viewport inside the open canvas beside active left/right chapter panels
import * as THREE from 'three';
import { DATA, W as toWorld } from '../../data/river';
import { TELE_FOV, v3, clamp, smooth, lerp } from './constants';

export const lensMulOf = (fovDeg: number) =>
  Math.tan((15 * Math.PI) / 180) / Math.tan(((fovDeg * 0.5) * Math.PI) / 180);

export function createScrollCamera(camera: THREE.PerspectiveCamera) {
  const KEY = DATA.keys.map((k) => ({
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
  }));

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
  let W = 0;
  let H = 0;
  let lastOx = NaN;
  let lastOy = NaN;

  const openWideOf = (p: number) => clamp(1 - (p - KEY[1].p) / (KEY[2].p - KEY[1].p));
  const endWideOf = (p: number) =>
    clamp((p - KEY[KEY.length - 3].p) / (KEY[KEY.length - 2].p - KEY[KEY.length - 3].p));
  const wideOf = (p: number) => Math.max(openWideOf(p), endWideOf(p));

  function aim(p: number) {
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
    const w = smooth(wideOf(p));
    const endW = smooth(endWideOf(p));
    let scaleFactor = 1;

    if (camera.aspect < 0.9) {
      scaleFactor = 1 + (0.9 - camera.aspect) * (1.25 + 0.80 * wideOf(p));
      tmp.multiplyScalar(scaleFactor);
      goalShift = rawShift;
    } else {
      const vw = W || window.innerWidth || 1440;
      const vh = H || window.innerHeight || 900;
      const pad = Math.min(56, Math.max(20, vw * 0.039));

      // Overview available canvas (right of `.hero` at opening, or right of `.all` at return-to-origin finale!)
      const heroR = lerp(Math.min(vw * 0.31, 445), Math.min(vw * 0.34, 475), endW);
      const availW = Math.max(400, vw - heroR - pad * 0.4);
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
      const overviewShift = 0.5 - (heroR + availW * rightBias) / vw;
      const openCenterFrac = (panelEdge + chapAvailW * 0.50) / vw; // > 0.5 when panel is on left
      const exactPanelShift = Math.abs(0.5 - openCenterFrac);
      const chapterShift =
        Math.abs(rawShift) > 0.03 ? Math.sign(rawShift) * exactPanelShift : rawShift;

      goalShift = lerp(chapterShift, overviewShift, w);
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
    wide = wideOf(p);
  }

  function frameView() {
    if (W <= 0 || H <= 0) return;
    let ox = 0;
    let oy = 0;
    if (W / H >= 0.9) {
      ox = Math.round(W * curShift);
      oy = Math.round(H * 0.026);
    } else {
      ox = 0;
      oy = Math.round(H * (0.22 - 0.44 * smooth(wide)));
    }
    const fovChanged = Math.abs(camera.fov - curFov) > 1e-4;
    if (fovChanged) {
      camera.fov = curFov;
    }
    if (ox !== lastOx || oy !== lastOy || fovChanged) {
      camera.setViewOffset(W, H, ox, oy, W, H);
      camera.updateProjectionMatrix();
      lastOx = ox;
      lastOy = oy;
    }
  }

  function setViewport(nextW: number, nextH: number) {
    W = nextW;
    H = nextH;
    camera.aspect = W / H;
    lastOx = NaN;
    frameView();
    camera.updateProjectionMatrix();
  }

  function step(k: number) {
    camera.position.lerp(goalPos, k);
    look.lerp(goalLook, k);
    curShift = lerp(curShift, goalShift, k);
    curFov = lerp(curFov, goalFov, k);
    frameView();
    camera.lookAt(look);
    camera.updateMatrixWorld();
  }

  function snap() {
    camera.position.copy(goalPos);
    look.copy(goalLook);
    curShift = goalShift;
    curFov = goalFov;
    frameView();
    camera.lookAt(look);
    camera.updateMatrixWorld();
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
    lend,
    takeBack,
    look,
    getWide: () => wide,
    getLensMul: () => lensMulOf(curFov),
  };
}
