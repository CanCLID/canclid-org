// @ts-nocheck
// City markers, off-scene 3D raycast hover/tap proxies & collision-free Syun-paper cartouche placement.
import * as THREE from 'three';
import { DATA } from '../../data/river';
import { RED, INK, GROUND, TELE_MUL, v3, clamp } from './constants';
import { bindTapSelection } from './tap-selection';

export function createLabelSystem({
  scene,
  camera,
  pin,
  labelBox,
  header,
  hero,
  allSection,
  panels,
  S,
  flyingSights,
  FS,
  fat,
  still,
}) {
  let W = 0;
  let H = 0;
  const tmp = new THREE.Vector3();
  const scrollHint = hero?.querySelector('.hint');
  const mapHint = hero?.querySelector('[data-map-hint]');
  if (mapHint) {
    scrollHint?.setAttribute('aria-describedby', 'readings-hint');
    mapHint.hidden = false;
    const dismissHint = () => { mapHint.hidden = true; };
    labelBox.addEventListener('pointerover', dismissHint, { once: true });
    window.addEventListener('scene:fallback', dismissHint, { once: true });
  }

  // ---- 6. Ground 3-Tier Cantonese City Marks & Collision-Free Ink Scroll Labels
  // The marks lie on the ground and never change, so the whole map's are two meshes, not two for every
  // city: the solid discs and rings in one, the see-through rings in the other, with colour and
  // opacity on the vertices.
  const marks = { solid: { pos: [], col: [], idx: [] }, sheer: { pos: [], col: [], idx: [] } };
  // geo: a disc or ring in the XY plane, laid flat at `at`.  opacity: null for a solid mark.
  const mark = (geo, hex, at, y, opacity = null) => {
    const b = opacity === null ? marks.solid : marks.sheer;
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const first = b.pos.length / 3;
    const c = new THREE.Color(hex);
    for (let i = 0; i < pos.count; i++) {
      b.pos.push(pos.getX(i) + at.x, pos.getY(i) + y, pos.getZ(i) + at.z);
      b.col.push(c.r, c.g, c.b);
      if (opacity !== null) b.col.push(opacity);
    }
    for (let i = 0; i < geo.index.count; i++) b.idx.push(first + geo.index.getX(i));
    geo.dispose();
  };
  const labels = [];
  const hasHanNames = Boolean(labelBox.querySelector('.lh'));
  const overviewLeader = labelBox.querySelector('[data-overview-leader="百色"]');
  for (const c of DATA.cities) {
    const p = v3([c.x, c.z], 0.004);
    const rIn = (c.r === 1 ? 0.0110 : c.r === 2 ? 0.0080 : 0.0056) * fat;
    const rOut = (c.r === 1 ? 0.0165 : c.r === 2 ? 0.0120 : 0.0086) * fat;
    if (c.m) {
      mark(new THREE.CircleGeometry(0.019 * fat, 28), RED, p, p.y);
      mark(new THREE.RingGeometry(0.023 * fat, 0.0265 * fat, 28), RED, p, p.y, 0.55); // halo
    } else {
      mark(new THREE.RingGeometry(rIn, rOut, 24), INK, p, p.y, c.r === 1 ? null : c.r === 2 ? 0.82 : 0.68);
      mark(new THREE.CircleGeometry(rIn, 20), GROUND, p, 0.0045);
    }
    labels.push({
      name: c.n,
      el: labelBox.querySelector(`[data-c="${c.n}"]`),
      p,
      priority: c.m ? 1 : c.r === 1 ? 2 : c.r === 2 ? 3.5 : 4.5,
      kind: c.r === 1 ? 'city1' : c.r === 2 ? 'city2' : 'city3',
      member: !!c.m, // a city with a member in it: the red marks
      w: 0,
      h: 0,
      op: 0,
    });
  }

  for (const [kind, b] of Object.entries(marks)) {
    if (!b.idx.length) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(b.col, kind === 'sheer' ? 4 : 3));
    geo.setIndex(b.idx);
    scene.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: kind === 'sheer' })));
  }

  // Off-scene 3D raycast hit-volumes for every architectural/cultural model (0 draw calls; reveals name on hover/tap).
  const hitProxyMat = new THREE.MeshBasicMaterial();
  const sightHitProxies = [];
  const boatHitProxies = [];
  let boatSightLabel = null;
  let activeBoatIdx = 1;
  const hungtausyunHitProxies = [];
  let hungtausyunSightLabel = null;
  let activeHungtausyunIdx = 0;
  let ferryHitProxy = null;
  let ferrySightLabel = null;

  // at: where the name is to stand when this one is pointed at, for a kind of thing that grows in many
  // places (a swamp cypress, a banyan). Without it the name stays at the sight's own spot.
  function addSightHitBox(name, x, z, rx, rz, h, at = null) {
    const geo = new THREE.CylinderGeometry(1, 1.05, 1, 12);
    const m = new THREE.Mesh(geo, hitProxyMat);
    m.scale.set(rx, h, rz);
    m.position.set(x, h * 0.5, z);
    m.userData.name = name;
    m.userData.at = at;
    m.updateMatrixWorld(true);
    sightHitProxies.push(m);
    return m;
  }

  const sightByName = new Map();
  for (const r of S.labels) {
    const entry = {
      name: r.n,
      el: labelBox.querySelector(`[data-c="${r.n}"]`),
      p: v3([r.x, r.z], r.y * FS),
      priority: 0.5,
      kind: 'sight',
      w: 0,
      h: 0,
      op: 0,
    };
    labels.push(entry);
    sightByName.set(r.n, entry);

    const hHit = Math.max(0.20, r.y * 1.18) * FS;
    // Trees of one kind stand in many places: a hit box for each, and the name goes over the one pointed at.
    const groves = (list, reach) => {
      for (const [x, z] of list) addSightHitBox(r.n, x, z, reach * FS, reach * FS, 0.22 * FS, v3([x, z], r.y * FS));
    };
    if (r.id === 'bridge') {
      for (const [bx, bz] of S.bridge) {
        addSightHitBox(r.n, bx, bz, 0.085 * FS, 0.075 * FS, 0.14 * FS);
      }
    } else if (r.id === 'boats') {
      boatSightLabel = entry;
      for (let bi = 0; bi < 3; bi++) {
        const proxy = addSightHitBox(r.n, r.x, r.z, 0.095 * FS, 0.095 * FS, 0.12 * FS);
        proxy.userData.boatIdx = bi;
        boatHitProxies.push(proxy);
      }
    } else if (r.id === 'hungtausyun') {
      hungtausyunSightLabel = entry;
      const totalHungtausyun = S.riverJunks.length + (S.seaJunks ? S.seaJunks.length : 0); // one hit box for each junk in scene/vessels.ts
      for (let ji = 0; ji < totalHungtausyun; ji++) {
        const proxy = addSightHitBox(r.n, r.x, r.z, 0.098 * FS, 0.098 * FS, 0.15 * FS);
        proxy.userData.hungtausyunIdx = ji;
        hungtausyunHitProxies.push(proxy);
      }
    } else if (r.id === 'tinsing') {
      // 天星小輪 is long and narrow and keeps one heading (scene/vessels.ts): a box of its own shape, laid along its run
      ferrySightLabel = entry;
      ferryHitProxy = addSightHitBox(r.n, r.x, r.z, 0.072 * FS, 0.03 * FS, 0.066 * FS);
      ferryHitProxy.rotation.y = Math.atan2(-S.ferryRun[1], S.ferryRun[0]);
      ferryHitProxy.updateMatrixWorld(true);
    } else if (
      r.id === 'cingfai' ||
      r.id === 'lungmou' ||
      r.id === 'peiwan' ||
      r.id === 'naamtau' ||
      r.id === 'cangaaci' ||
      r.id === 'bakhoiConsulate' ||
      r.id === 'wongjiuStage'
    ) {
      addSightHitBox(r.n, r.x, r.z, 0.175 * FS, 0.160 * FS, hHit);
    } else if (r.id === 'wongtaisin') {
      addSightHitBox(r.n, r.x, r.z, 0.125 * FS, 0.115 * FS, hHit);
    } else if (flyingSights.has(r.id)) {
      const { anchor, targets } = flyingSights.get(r.id);
      entry.flyingAnchor = anchor;
      for (const target of targets) {
        target.userData.name = r.n;
        sightHitProxies.push(target);
      }
    } else if (r.id === 'singsi') {
      addSightHitBox(r.n, r.x, r.z, 0.22 * FS, 0.22 * FS, hHit); // the round the three lions walk
      // the row of 梅花樁 north of it and the lion up on them (POLE_X, POLE_Z in landmarks/singsi.ts, times the troupe's 1.6)
      addSightHitBox(r.n, r.x + 0.16 * FS, r.z - 0.296 * FS, 0.22 * FS, 0.06 * FS, 0.3 * FS);
    } else if (r.id === 'dungbo') {
      addSightHitBox(r.n, r.x, r.z, 0.17 * FS, 0.24 * FS, hHit); // the whole academy, gate to rear hall (landmarks/dungbo.ts)
    } else if (r.id === 'boctower' || r.id === 'tower') {
      // A tower is slim. With the default box (0.145 across, and as tall as the tower) 廣州塔 answered for
      // everything behind it: in the first view of 「AI 工具」 (肇慶, 佛山 and 廣州 close to), pointing anywhere at 陳家祠 named the tower.
      addSightHitBox(r.n, r.x, r.z, 0.068 * FS, 0.068 * FS, hHit);
    } else if (r.id === 'kapok') {
      groves(S.kapok, 0.095);
    } else if (r.id === 'waterpine' && S.waterPines) {
      groves(S.waterPines, 0.105);
    } else if (r.id === 'banyan' && S.banyans) {
      groves(S.banyans, 0.110);
    } else if (r.id === 'lychee' && S.lychees) {
      groves(S.lychees, 0.120);
    } else {
      addSightHitBox(r.n, r.x, r.z, 0.145 * FS, 0.135 * FS, hHit);
    }
  }
  for (const r of DATA.rivers) {
    labels.push({
      name: r.n,
      el: labelBox.querySelector(`[data-c="${r.n}"]`),
      p: v3([r.x, r.z], 0.08),
      priority: 4.8,
      kind: 'river',
      w: 0,
      h: 0,
      op: 0,
    });
  }
  for (const r of DATA.peaks) {
    labels.push({
      name: r.n,
      el: labelBox.querySelector(`[data-c="${r.n}"]`),
      p: v3([r.x, r.z], r.y || 0.20),
      priority: r.ngling ? 0.8 : r.major ? 2.6 : 4.4,
      kind: r.ngling ? 'ngling' : r.major ? 'peak1' : 'peak2',
      w: 0,
      h: 0,
      op: 0,
    });
  }
  labels.sort((a, b) => a.priority - b.priority);

  // Pointer raycaster shared by mouse hover and touch/pen selection.
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2(-99, -99);
  let pointerClientX = -1;
  let pointerClientY = -1;
  let pointerInsidePin = false;
  let pointerOverUI = false;
  let hoveredLabelSight = null;
  let hoveredSight = null;
  let tappedSight = null;
  let touchPointer = false;

  function readPointer(e) {
    touchPointer = e.pointerType !== 'mouse';
    const rect = pin.getBoundingClientRect();
    pointerClientX = e.clientX - rect.left;
    pointerClientY = e.clientY - rect.top;
    pointerInsidePin =
      pointerClientX >= 0 && pointerClientX <= rect.width && pointerClientY >= 0 && pointerClientY <= rect.height;
    const tgt = e.target;
    hoveredLabelSight = tgt?.closest?.('.lb.cu')?.dataset?.c || null;
    pointerOverUI =
      !hoveredLabelSight && Boolean(tgt?.closest?.('.hd, .hero:not(.off), .panel.on, .all.on, .play, button, a, input'));
  }

  // Hover and taps use the same hit boxes, including the chosen instance of a tree or boat.
  function sightAtPointer() {
    if (hoveredLabelSight) return hoveredLabelSight;
    if (!pointerInsidePin || pointerOverUI || W <= 0 || H <= 0) return null;
    pointerNDC.set((pointerClientX / W) * 2 - 1, -(pointerClientY / H) * 2 + 1);
    raycaster.setFromCamera(pointerNDC, camera);
    const hit = raycaster.intersectObjects(sightHitProxies, false)[0]?.object;
    const name = hit?.userData.name || null;
    if (typeof hit?.userData.boatIdx === 'number') activeBoatIdx = hit.userData.boatIdx;
    if (typeof hit?.userData.hungtausyunIdx === 'number') activeHungtausyunIdx = hit.userData.hungtausyunIdx;
    if (hit?.userData.at) sightByName.get(name)?.p.copy(hit.userData.at);
    return name;
  }

  const clearTappedSight = bindTapSelection(window, {
    isMapTarget: (e) => {
      readPointer(e);
      return pointerInsidePin && !pointerOverUI && pin.contains(e.target);
    },
    select: () => {
      tappedSight = sightAtPointer();
      // Touch pointerleave follows pointerup; the selected name must survive it.
      pointerInsidePin = false;
      hoveredLabelSight = null;
    },
    clear: () => {
      if (!tappedSight) return;
      tappedSight = null;
      hoveredSight = null;
      pointerInsidePin = false;
      hoveredLabelSight = null;
    },
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearTappedSight();
  });

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      clearTappedSight();
      readPointer(e);
    },
    { passive: true },
  );
  pin.addEventListener('pointerleave', () => {
    pointerInsidePin = false;
    hoveredLabelSight = null;
    hoveredSight = null;
    pin.style.cursor = '';
  });

  function updateHoveredSight() {
    hoveredSight = tappedSight || (touchPointer ? null : sightAtPointer());
    if (hoveredSight && mapHint && !mapHint.hidden) mapHint.hidden = true;
    pin.style.cursor = !tappedSight && hoveredSight ? 'pointer' : '';
  }

  function measureLabels() {
    for (const l of labels) {
      if (!l.el) continue;
      l.w = l.el.offsetWidth || 72;
      l.h = l.el.offsetHeight || 22;
    }
  }
  let labelSizesDirty = true;
  function invalidateLabelSizes() {
    labelSizesDirty = true;
  }
  document.fonts?.addEventListener('loadingdone', invalidateLabelSizes);

  function rectsOverlap(a, b) {
    return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  }
  function firstOverlap(box, rects) {
    for (let k = 0; k < rects.length; k++) if (rectsOverlap(box, rects[k])) return rects[k];
    return null;
  }

  function getActiveTextRects() {
    const out = [];
    const pad = 16;
    // At the end of the phone track, the map scrolls away under the fixed header.
    // Express screen rectangles in the same coordinate system as the projected names.
    const indexOn = allSection?.classList.contains('on');
    const pinTop = W <= 820 && indexOn ? pin.getBoundingClientRect().top : 0;
    if (header) {
      const hr = header.getBoundingClientRect();
      out.push({ x0: 0, y0: 0, x1: W, y1: hr.bottom - pinTop + 18 });
    }
    if (hero && !hero.classList.contains('off')) {
      const r = hero.getBoundingClientRect();
      // On a tall phone the last row holds only the centered arrow. Leave the map names
      // beside it visible and reserve enough room below it for the arrow's 7px bob.
      const hint = W <= 820 ? scrollHint?.getBoundingClientRect() : null;
      const narrowHint = hint && hint.width < r.width / 2;
      const textBottom = narrowHint ? hint.top : r.bottom + pad;
      out.push({ x0: r.left - pad, y0: r.top - pinTop - pad, x1: r.right + pad, y1: textBottom - pinTop, overview: true });
      if (narrowHint) {
        // The arrowhead sits 5px inside the SVG, even before the plate's own padding.
        const hintPad = 4;
        out.push({ x0: hint.left - hintPad, y0: hint.top - pinTop, x1: hint.right + hintPad, y1: hint.bottom - pinTop + hintPad, scrollHint: true });
      }
    }
    if (indexOn) {
      const r = allSection.getBoundingClientRect();
      if (r.bottom > pinTop && r.top < pinTop + H) {
        out.push({
          x0: Math.max(0, r.left - pad),
          y0: Math.max(0, r.top - pinTop - 12),
          x1: r.right - 18,
          y1: Math.min(H, r.bottom - pinTop + 12),
          overview: true,
        });
      }
    }
    for (const p of panels) {
      if (p.classList.contains('on')) {
        const r = p.getBoundingClientRect();
        const isTopRight = p.classList.contains('pos-top-right');
        const isTopLeft = p.classList.contains('pos-top-left') || p.classList.contains('pos-bottom-left');
        const isRight = isTopRight || (!isTopLeft && p.classList.contains('side-right'));
        const isLeft = isTopLeft || (!isTopRight && p.classList.contains('side-left'));
        out.push({
          x0: isRight ? r.left + 22 : r.left - pad,
          y0: r.top - pinTop - 8,
          x1: isLeft ? r.right - 22 : r.right + pad,
          y1: r.bottom - pinTop + 8,
        });
      }
    }
    return out;
  }

  // The index at the end of the scroll can ask for one chapter's stretch of the whole map (scene/ui.ts):
  // the places that chapter's copy names (`places` in CHAPTERS) are then set first, the smaller towns among
  // them too, and every other name is thinned out, giving way wherever it would lie under one of them.
  const stretches = DATA.chapters.map((c) => {
    const set = new Set(c.places || []);
    return { set, order: [...labels.filter((l) => set.has(l.name)), ...labels.filter((l) => !set.has(l.name))] };
  });
  let stretch = -1;
  function setStretch(i) {
    stretch = i;
  }

  const TOP_MARGIN = 88; // no name higher than this: the header and the air under it
  const EDGE = 12; // px: no name nearer the side of the window than this
  const PEAK_KINDS = new Set(['ngling', 'peak1', 'peak2']);
  const PEAK_DROP = 30; // px: how far the name of a range may be let down, to stay under the margin or clear of its neighbour
  let lastZoomed = null;
  function placeLabels(dt, wide, look) {
    const zoomed = wide < 0.52;
    if (zoomed !== lastZoomed) {
      labelBox.classList.toggle('near', zoomed);
      invalidateLabelSizes();
      lastZoomed = zoomed;
    }
    if (labelSizesDirty) {
      measureLabels();
      labelSizesDirty = false;
    }
    const blocked = getActiveTextRects();
    const topEdge = header ? Math.max(TOP_MARGIN, blocked[0].y1) : TOP_MARGIN; // the header's rect is the first of them
    const placed = [];
    const damp = still ? 1 : Math.min(1, dt * 10);
    const padX = zoomed ? 5 : 4;
    const padY = zoomed ? 4 : 3;
    const lensMul = Math.tan((15 * Math.PI) / 180) / Math.tan(((camera.fov * 0.5) * Math.PI) / 180);
    const camDistToLook = camera.position.distanceTo(look);
    const camSpan = camDistToLook / lensMul;
    const isHorizonView = camera.fov > 18;
    const lit = !zoomed && stretch >= 0 ? stretches[stretch] : null;
    const hoveredPlate = hasHanNames ? labelBox.querySelector('.lb:hover') : null;
    // Fade each departing plate at its centre instead of masking the whole moving layer.
    const fadeX = clamp(W * 0.022, 20, 38);
    const fadeTop = clamp(H * 0.056, 46, 66);
    const fadeBottom = clamp(H * 0.034, 24, 42);

    for (const l of lit ? lit.order : labels) {
      if (!l.el) continue;
      const isSight = l.kind === 'sight';
      const isHoveredSight = isSight && hoveredSight === l.name;
      if (isSight) {
        l.el.classList.toggle('on-hover', isHoveredSight);
        if (!isHoveredSight && !l.op) continue;
      }
      if (l.flyingAnchor) l.p.setFromMatrixPosition(l.flyingAnchor.matrixWorld);
      tmp.copy(l.p).project(camera);
      let sx = (tmp.x * 0.5 + 0.5) * W;
      let sy = (-tmp.y * 0.5 + 0.5) * H - 9;
      const anchorX = sx;
      const anchorY = sy + 9;
      let overviewCallout = false;
      const w = l.w || 74;
      const h = l.h || 26;
      // 陽江's kites fly just inland. Put the city plate below its dot so the
      // sails and their flying lines stay visible immediately north of it.
      if (l.name === '陽江') sy = anchorY + h + 9;
      // The name of a range stands over its summit. Where that would put the plate in the margin under the
      // header, it is let down on to the summit, a little more than its own height at most, instead of
      // being left out: at the end of the scroll 越城嶺, the westernmost and highest of the Five Ridges,
      // stands right under the header, and the map named four ridges of the five.
      const isPeak = PEAK_KINDS.has(l.kind);
      let drop = 0; // how far the name has been let down from over its summit
      if (isPeak) {
        const over = topEdge + 1 - (sy - h - padY);
        if (over > 0 && over <= PEAK_DROP) drop = over;
      }
      sy += drop;
      const box = { x0: sx - w / 2 - padX, y0: sy - h - padY, x1: sx + w / 2 + padX, y1: sy + padY };
      // The name of a member's city (a red mark) stands over the mark. Where that would put the plate across
      // the side of the window, it is moved in until it is just clear, by half its width at most, so that it
      // still stands over the mark, instead of being left out: on a phone the overview shows 香港 a plate's
      // half-width from the right edge, and the map named 珠海 there and not 香港 (the user: it should show).
      if (l.member && sx > EDGE && sx < W - EDGE) {
        const slide = box.x1 > W - EDGE ? W - EDGE - 1 - box.x1 : box.x0 < EDGE ? EDGE + 1 - box.x0 : 0;
        if (slide && Math.abs(slide) <= w / 2) {
          sx += slide;
          box.x0 += slide;
          box.x1 += slide;
        }
      }

      // 百色 stays at its real western position. In a desktop overview only, let its plate clear the
      // opening copy or closing index instead of disappearing under it. The leader retains its anchor;
      // off-screen cities, chapter panels and the camera framing keep their existing behaviour.
      if (l.name === '百色' && !zoomed && W > 820 && W / H >= 0.9 &&
          tmp.z > -1 && tmp.z < 1 && anchorX > EDGE && anchorX < W - EDGE &&
          anchorY > topEdge && anchorY < H - 16) {
        const blocker = blocked.find(r => r.overview && rectsOverlap(box, r));
        const slide = blocker ? blocker.x1 + 1 - box.x0 : 0;
        if (slide > 0 && slide <= 200) {
          sx += slide;
          box.x0 += slide;
          box.x1 += slide;
          overviewCallout = true;
        }
      }

      let targetOp = 0;
      const inFrustumZ = tmp.z > -1 && tmp.z < 1;
      if (isSight) {
        // Architectural/cultural names appear on hover or after a touch/pen tap.
        if (isHoveredSight && inFrustumZ) {
          targetOp = 1;
        }
      } else {
        const inside = inFrustumZ && box.x0 > EDGE && box.x1 < W - EDGE && box.y0 > TOP_MARGIN && box.y1 < H - 16;
        if (inside) {
          const d = l.p.distanceTo(look);
          const reach = Math.max(1.65, camSpan * (isHorizonView ? 1.05 : 0.88));
          if (l.kind === 'city1') targetOp = zoomed ? clamp((isHorizonView ? 2.15 : 1.9) - d / reach) : 1;
          else if (l.kind === 'ngling') targetOp = zoomed ? clamp(1.95 - d / (reach * 1.08)) : 0.96;
          else if (l.kind === 'lengbak') targetOp = zoomed ? clamp(1.75 - d / reach) * 0.85 : 0.88;
          else if (l.kind === 'peak1') targetOp = zoomed ? clamp(1.85 - d / (reach * 1.02)) : 0.86;
          else if (l.kind === 'city2') targetOp = zoomed ? clamp((isHorizonView ? 1.90 : 1.75) - d / (reach * 0.96)) : 0;
          else if (l.kind === 'city3') targetOp = zoomed && camSpan < 3.6 ? clamp(1.55 - d / (reach * 0.78)) : 0;
          else targetOp = zoomed ? clamp(1.50 - d / (reach * 0.86)) * 0.92 : 0;
          if (lit) targetOp = lit.set.has(l.name) ? Math.max(targetOp, 0.96) : targetOp * 0.2;

          if (targetOp > 0.08) {
            let hit = firstOverlap(box, blocked) || firstOverlap(box, placed);
            if (hit && isPeak) {
              // The plate of the range next to it is in the way (都龐嶺 under 越城嶺 where the window is
              // narrower than about 1500): this one is let down until it is just clear, within the same
              // allowance. The ranges after it give way to it in turn.
              // A corner can touch the scroll arrow while the same plate overlaps a
              // neighboring ridge. Use the single allowed move to clear both.
              const neighbor = hit.scrollHint ? firstOverlap(box, placed) : null;
              const more = Math.max(hit.y1, neighbor?.y1 ?? hit.y1) - box.y0 + 1;
              if (more > 0 && drop + more <= PEAK_DROP) {
                drop += more;
                sy += more;
                box.y0 += more;
                box.y1 += more;
                hit = firstOverlap(box, blocked) || firstOverlap(box, placed);
              }
            }
            if (hit) targetOp = 0;
          }
        }
      }

      if (targetOp > 0.15) placed.push(box);
      const stepDamp = isSight ? (still ? 1 : Math.min(1, dt * 16)) : damp;
      l.op += (targetOp - l.op) * stepDamp;
      if (!targetOp && l.op <= 0.04) l.op = 0;
      if (!l.op && !l.visible) continue;
      const midY = sy - h / 2;
      const fade = isSight ? 1 : clamp(Math.min(sx / fadeX, (W - sx) / fadeX, midY / fadeTop, (H - midY) / fadeBottom));
      const opacity = l.op * fade;
      const vis = opacity > 0.04;
      if (!vis && !l.visible) continue;
      l.visible = vis;
      l.el.style.opacity = vis ? opacity.toFixed(3) : '0';
      l.el.style.pointerEvents = opacity > 0.35 ? 'auto' : 'none';
      if (l.name === '百色' && overviewLeader) {
        const alpha = overviewCallout && vis ? (opacity * 0.55).toFixed(3) : '0';
        if (overviewLeader.getAttribute('opacity') !== alpha) overviewLeader.setAttribute('opacity', alpha);
      }
      if (vis) {
        const clampedX = isSight ? clamp(sx, w / 2 + 14, W - w / 2 - 14) : sx;
        let bottomY = isSight ? clamp(sy, 76 + h + 18, H - 14) : sy;
        const distScale =
          !isSight && isHorizonView
            ? clamp(1.16 - (camera.position.distanceTo(l.p) / Math.max(1.2, camDistToLook)) * 0.20, 0.78, 1.02)
            : 1;
        // The English hover adds Han and Jyutping above the name. Keep the whole expanded plate
        // below the header without changing collision boxes, which could hide it under the pointer.
        if (hasHanNames && (l.el === hoveredPlate || isHoveredSight)) {
          const expandedHeight = (l.el.offsetHeight || h) * distScale;
          bottomY = Math.min(H - 14, Math.max(bottomY, topEdge + 1 + expandedHeight));
        }
        if (overviewCallout && overviewLeader) {
          const left = clampedX - w * distScale / 2;
          // Attach near the fixed bottom edge, even if a resize measured the expanded hover rows.
          const edgeY = bottomY - 6 * distScale;
          const end = anchorX < left - 8
            ? `L${(left - 8).toFixed(1)},${anchorY.toFixed(1)} L${left.toFixed(1)},${edgeY.toFixed(1)}`
            : `L${Math.max(left, anchorX).toFixed(1)},${bottomY.toFixed(1)}`;
          overviewLeader.setAttribute('d', `M${anchorX.toFixed(1)},${anchorY.toFixed(1)} ${end}`);
        }
        l.el.style.transform =
          distScale !== 1
            ? `translate3d(${clampedX.toFixed(1)}px,${bottomY.toFixed(1)}px,0) translate(-50%,-100%) scale(${distScale.toFixed(3)})`
            : `translate3d(${clampedX.toFixed(1)}px,${bottomY.toFixed(1)}px,0) translate(-50%,-100%)`;
      }
    }
  }


  function setLabelViewport(nextW, nextH) {
    // Plate styles depend on width and zoom. Sliding browser bars only change their projection.
    if (W !== nextW) invalidateLabelSizes();
    W = nextW;
    H = nextH;
  }

  function syncBoatHitbox(positions, hungtausyunPositions, ferryPosition = null) {
    if (ferryPosition && ferryHitProxy) {
      ferryHitProxy.position.x = ferryPosition[0];
      ferryHitProxy.position.z = ferryPosition[1];
      ferryHitProxy.updateMatrixWorld(true);
      if (ferrySightLabel) {
        ferrySightLabel.p.x = ferryPosition[0];
        ferrySightLabel.p.z = ferryPosition[1];
      }
    }
    for (let i = 0; i < boatHitProxies.length && i < positions.length; i++) {
      const [bx, bz] = positions[i];
      boatHitProxies[i].position.x = bx;
      boatHitProxies[i].position.z = bz;
      boatHitProxies[i].updateMatrixWorld(true);
    }
    const tracked = positions[activeBoatIdx] ?? positions[0];
    if (boatSightLabel && tracked) {
      boatSightLabel.p.x = tracked[0];
      boatSightLabel.p.z = tracked[1];
    }
    if (hungtausyunPositions) {
      for (let i = 0; i < hungtausyunHitProxies.length && i < hungtausyunPositions.length; i++) {
        const [jx, jz] = hungtausyunPositions[i];
        hungtausyunHitProxies[i].position.x = jx;
        hungtausyunHitProxies[i].position.z = jz;
        hungtausyunHitProxies[i].updateMatrixWorld(true);
      }
      const trackedSyun = hungtausyunPositions[activeHungtausyunIdx] ?? hungtausyunPositions[0];
      if (hungtausyunSightLabel && trackedSyun) {
        hungtausyunSightLabel.p.x = trackedSyun[0];
        hungtausyunSightLabel.p.z = trackedSyun[1];
      }
    }
  }

  return {
    setLabelViewport,
    clearTappedSight,
    updateHoveredSight,
    placeLabels,
    setStretch,
    syncBoatHitbox,
  };
}
