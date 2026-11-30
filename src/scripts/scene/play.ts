// @ts-nocheck
// Free roaming (自由遊覽): 「我想玩呢幅地圖！」 hands the camera to the reader, as in a strategy game.
// W A S D (or the arrow keys) slide the view over the map, Q and E turn it, the wheel moves in and out
// towards the pointer, and the map can be dragged. Esc, the button again, or scrolling the page gives
// the camera back to the scroll, which eases home from wherever it was left.
//
// The camera here is a point on the ground that it looks at, the way it faces (yaw), how steeply it
// looks down (pitch), and how much ground the view takes in (span: the height of the view where it
// meets the ground, in map units, which are degrees of latitude).

import * as THREE from 'three';
import { DATA } from '../../data/river';
import { clamp, lerp, smooth } from './constants';
import { lensMulOf } from './camera';

const FOV = 30; // one lens for the whole map, whichever chapter the reader left from
const SPAN_NEAR = 0.5; // close enough to stand beside a sight
const SPAN_FAR = 7.6; // far enough for the whole of Lingnan
const PITCH_NEAR = 0.56; // 32 degrees: low, so that sights stand up
const PITCH_FAR = 0.84; // 48 degrees: steep, so that the map reads as a map
const TURN = 1.25; // radians a second on Q and E
// The map's bounds stop at 24.9 N, which the story never looks beyond. But the Five Ridges and 梅關古道 stand
// north of that (25.0 to 26.0 N), and a reader roaming could not bring them to the middle of the view,
// nor see them at all close in. So the look point may go this much further north, in map units (degrees
// of latitude): just past the northernmost crest.
const NORTH_MORE = 1.1;
const rad = (deg: number) => (deg * Math.PI) / 180;

export function createFreeCamera({ camera, pin, scrollCam, still, onEnter, onLeave }) {
  const B = DATA.bounds;
  const look = new THREE.Vector3();
  const goal = new THREE.Vector3(); // where the look point is heading
  let yaw = 0;
  let goalYaw = 0;
  let pitch = 0.7;
  let span = 3;
  let goalSpan = 3;
  let fov = FOV;
  let shift = 0; // the scroll camera sets the view to one side of a panel; here it comes back to the middle
  let active = false;
  let W = 0;
  let H = 0;
  let lastOx = NaN;
  let scrollAt = 0; // where the page stood when the reader took the camera

  const keys = new Set<string>();
  const slide = new THREE.Vector2(); // how fast the view is sliding: forward, right
  const pointer = new THREE.Vector2(-9, -9); // in the pin, from -1 to 1
  let pointerIn = false;
  let grab: THREE.Vector3 | null = null; // the spot on the ground the reader has hold of
  const ray = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();

  // The ground under the pointer, or null where the pointer is on the sky.
  const groundUnderPointer = () => {
    ray.setFromCamera(pointer, camera);
    return ray.ray.direction.y < -0.02 && ray.ray.intersectPlane(ground, hit) ? hit : null;
  };
  const keepOnMap = (p: THREE.Vector3) => {
    p.x = clamp(p.x, B.x0, B.x1);
    p.z = clamp(p.z, B.z0 - NORTH_MORE, B.z1); // z runs south
  };

  function place() {
    if (W <= 0 || H <= 0) return;
    const ox = Math.round(W * shift);
    if (Math.abs(camera.fov - fov) > 1e-4 || ox !== lastOx) {
      camera.fov = fov;
      camera.setViewOffset(W, H, ox, W / H >= 0.9 ? Math.round(H * 0.026) : 0, W, H);
      camera.updateProjectionMatrix();
      lastOx = ox;
    }
    const dist = span / (2 * Math.tan(rad(fov) / 2));
    const flat = Math.cos(pitch) * dist;
    camera.position.set(look.x + Math.sin(yaw) * flat, look.y + Math.sin(pitch) * dist, look.z + Math.cos(yaw) * flat);
    camera.lookAt(look);
    camera.updateMatrixWorld();
  }

  // Call once a frame while active.
  function step(dt: number) {
    const ease = (rate: number) => (still ? 1 : 1 - Math.exp(-rate * dt));

    // dragging: the spot that was grabbed stays under the pointer
    if (grab) {
      const now = groundUnderPointer();
      if (now) {
        look.x += grab.x - now.x;
        look.z += grab.z - now.z;
        keepOnMap(look);
        goal.copy(look);
      }
    }

    const fwd = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const right = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    const turn = (keys.has('KeyQ') ? 1 : 0) - (keys.has('KeyE') ? 1 : 0);
    const len = Math.hypot(fwd, right) || 1;
    slide.x = lerp(slide.x, fwd / len, ease(9));
    slide.y = lerp(slide.y, right / len, ease(9));
    const pace = goalSpan * 0.85 * dt; // the further out, the faster the ground goes by
    goal.x += (-Math.sin(yaw) * slide.x + Math.cos(yaw) * slide.y) * pace;
    goal.z += (-Math.cos(yaw) * slide.x - Math.sin(yaw) * slide.y) * pace;
    keepOnMap(goal);
    goalYaw += turn * TURN * dt;

    look.x = lerp(look.x, goal.x, ease(12));
    look.z = lerp(look.z, goal.z, ease(12));
    look.y = lerp(look.y, 0, ease(4));
    yaw = lerp(yaw, goalYaw, ease(10));
    span = lerp(span, goalSpan, ease(9));
    const wantPitch = lerp(PITCH_NEAR, PITCH_FAR, smooth(clamp((span - 1.0) / 4.5)));
    pitch = lerp(pitch, wantPitch, ease(3));
    fov = lerp(fov, FOV, ease(4));
    shift = lerp(shift, 0, ease(4));
    place();
  }

  function onWheel(e: WheelEvent) {
    e.preventDefault(); // the wheel moves the camera now, not the page
    const px = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
    const next = clamp(goalSpan * Math.exp(clamp(px, -240, 240) * 0.0016), SPAN_NEAR, SPAN_FAR);
    const under = pointerIn ? groundUnderPointer() : null;
    if (under) {
      // in and out towards what the pointer is on
      const k = next / goalSpan;
      goal.x = under.x + (goal.x - under.x) * k;
      goal.z = under.z + (goal.z - under.z) * k;
      keepOnMap(goal);
    }
    goalSpan = next;
  }
  const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  const MINE = /^(Key[WASDQE]|Arrow(Up|Down|Left|Right)|Space)$/;
  function onKeyDown(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
    if (e.code === 'Escape') return leave();
    if (!MINE.test(e.code)) return;
    if (e.code !== 'Space' || e.target === document.body) e.preventDefault(); // or the arrows and the space bar scroll the page
    keys.add(e.code);
  }
  const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
  const onScroll = () => {
    if (Math.abs(window.scrollY - scrollAt) > 4) leave(); // the page has been scrolled: the story takes over again
  };
  const onBlur = () => {
    keys.clear();
    grab = null;
  };
  function onPointerMove(e: PointerEvent) {
    const r = pin.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    pointerIn = Math.abs(pointer.x) <= 1 && Math.abs(pointer.y) <= 1;
  }
  function onPointerDown(e: PointerEvent) {
    const t = e.target as HTMLElement;
    if (e.button !== 0 || t.closest('button, a, .hd, .lb')) return;
    onPointerMove(e);
    const under = groundUnderPointer();
    if (!under) return;
    grab = under.clone();
    document.documentElement.classList.add('map-held');
    window.getSelection()?.removeAllRanges();
    e.preventDefault(); // no text selection while the map is being dragged
  }
  function onPointerUp() {
    grab = null;
    document.documentElement.classList.remove('map-held');
  }
  const listen = (on: boolean) => {
    const f = on ? 'addEventListener' : 'removeEventListener';
    // The wheel listener may hold the page's scrolling up, so it is only there while the map is being played with.
    pin[f]('wheel', onWheel, { passive: false });
    pin[f]('pointerdown', onPointerDown);
    window[f]('pointermove', onPointerMove);
    window[f]('pointerup', onPointerUp);
    window[f]('pointercancel', onPointerUp);
    window[f]('keydown', onKeyDown);
    window[f]('keyup', onKeyUp);
    window[f]('blur', onBlur);
    window[f]('scroll', onScroll, { passive: true });
  };

  function enter() {
    if (active) return;
    // Take the camera over exactly where the scroll has it.
    const from = scrollCam.look;
    const dx = camera.position.x - from.x;
    const dy = camera.position.y - from.y;
    const dz = camera.position.z - from.z;
    const dist = Math.hypot(dx, dy, dz) || 1;
    ({ fov, shift } = scrollCam.lend());
    look.copy(from);
    goal.copy(from);
    yaw = goalYaw = Math.atan2(dx, dz);
    pitch = Math.asin(clamp(dy / dist, 0.2, 0.99));
    span = goalSpan = clamp(2 * dist * Math.tan(rad(fov) / 2), SPAN_NEAR, SPAN_FAR);
    slide.set(0, 0);
    keys.clear();
    grab = null;
    lastOx = NaN;
    scrollAt = window.scrollY;
    active = true;
    window.getSelection()?.removeAllRanges();
    listen(true);
    onEnter?.();
  }

  function leave() {
    if (!active) return;
    active = false;
    window.getSelection()?.removeAllRanges();
    listen(false);
    onPointerUp();
    keys.clear();
    scrollCam.takeBack(look, fov, shift);
    onLeave?.();
  }

  return {
    enter,
    leave,
    toggle: () => (active ? leave() : enter()),
    step,
    setViewport(nextW: number, nextH: number) {
      W = nextW;
      H = nextH;
      lastOx = NaN;
    },
    look,
    get active() {
      return active;
    },
    // 1 when the whole map is in view, 0 close in: what the scroll camera calls wide
    getWide: () => smooth(clamp((span - 2.6) / 2.2)),
    getLensMul: () => lensMulOf(fov),
  };
}
