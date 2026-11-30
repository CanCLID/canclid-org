// Shared palette constants, telephoto lens calibration, math helpers & 3D line primitives
// for the 千里西江立體工筆長卷 pseudo-3D scroll pipeline.
import * as THREE from 'three';

export const RED = 0xc83422;
export const INK = 0x14181f;
export const GROUND = 0xf5f5f5;
export const INDIGO = 0x2a5f8f;
export const TIMBER = 0x4c3528;
export const JADE_TILE = 0x2f5c4f;

// Telephoto 2.5D Scroll Lens Factor: tan(15°) / tan(6.25°) = 2.446
// Keeps exact framing size while flattening perspective into a Song/Ming scroll oblique projection.
export const TELE_FOV = 12.5;
export const TELE_MUL =
  Math.tan((15 * Math.PI) / 180) / Math.tan(((TELE_FOV * 0.5) * Math.PI) / 180);

export const v3 = ([x, z]: [number, number], y = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const curveOf = (pts: [number, number][]) =>
  new THREE.CatmullRomCurve3(pts.map((p) => v3(p)), false, 'centripetal', 0.5);

export function seeded(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function fineLines(
  segs: number[][][],
  color: number = INK,
  opacity = 0.85,
): THREE.LineSegments {
  const pts: THREE.Vector3[] = [];
  for (const sg of segs) {
    for (let i = 0; i < sg.length - 1; i++) {
      pts.push(new THREE.Vector3(sg[i][0], sg[i][1], sg[i][2]));
      pts.push(new THREE.Vector3(sg[i + 1][0], sg[i + 1][1], sg[i + 1][2]));
    }
  }
  return new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity }),
  );
}
