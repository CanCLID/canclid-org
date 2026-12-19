// 千里西江立體工筆長卷 — Top-level orchestrator for the Pseudo-3D (偽3D / 2.5D) Lingnan Scroll Pipeline:
// - scene/constants.ts          : Palette constants, 12.5° telephoto lens calibration & math/curve helpers
// - scene/ui.ts                 : Scroll-driven chapter navigation & voice sample hairline player
// - scene/textures/*            : Procedural 1024px/512px Gungbat rock seon, foliage, tile & facade textures
// - scene/wash.ts               : Lingnan School wet-wash shaders (撞水撞色) & Syun-paper post pass
// - scene/sea.ts                : The sea and the coast as a Lingnan School wash (暈染、積色、撞水、飛白)
// - scene/terrain.ts            : Five-Ridges (五嶺) & Lingnan mountains, clouds & 41 rivers
// - scene/kit.ts                : Gungbat 3D primitives, Lingnan flora (細葉榕・水松・熱帶椰葵・紅棉), petals & smoke
// - scene/landmarks/*           : Regional 3D Gungbat architectural & cultural landmarks across 5 corridors
//   landmarks/singsi.ts         : 遂溪醒獅, lions, musicians and 大頭佛
//   landmarks/yeungkong-kite.ts : 陽江風箏, the lingzhi, dragon train and goldfish
// - scene/vessels.ts            : Three-mast Cantonese Red-Headed Junks (紅頭戎克船) & racing dragon boats
// - scene/labels.ts             : 56 Cantonese city marks, 3D raycast hover detection & Syun-paper cartouches
// - scene/camera.ts             : Telephoto oblique camera choreography & responsive widescreen framing
// - scene/play.ts               : 「我想玩呢幅地圖！」 free roaming: W A S D, Q E, the wheel, dragging
import * as THREE from 'three';
import { DATA } from '../data/river';
import { GROUND, TELE_FOV, clamp, smooth } from './scene/constants';
import { createScrollNavigation, initVoiceSamplePlayer } from './scene/ui';
import './scene/jyutping-typing';
import { buildGungbatTextures } from './scene/textures';
import { createLingnaamWashSystem } from './scene/wash';
import { createRenderGovernor } from './scene/quality';
import { buildTerrain } from './scene/terrain';
import { createGungbatKit } from './scene/kit';
import { buildAllLandmarks } from './scene/landmarks';
import { createVesselSystem } from './scene/vessels';
import { createLabelSystem } from './scene/labels';
import { createScrollCamera } from './scene/camera';
import { createFreeCamera } from './scene/play';

// Marks on the browser's own timeline where one stage of the start-up ends (DevTools: Performance, Timings; or
// performance.getEntriesByType('mark')): what to read when the page is slow to start.
const reached = (name: string) => {
  performance.mark(`scene:${name}`);
  window.dispatchEvent(new CustomEvent('scene:progress', { detail: name }));
};
reached('script');

const S = DATA.scenery;
const stage = document.querySelector<HTMLElement>('.stage')!;
const spacer = document.querySelector<HTMLElement>('.scroll-spacer');
const pin = document.querySelector<HTMLElement>('.pin')!;
const canvas = document.querySelector<HTMLCanvasElement>('.gl')!;
const labelBox = document.querySelector<HTMLElement>('.labels')!;
const panels = [...document.querySelectorAll<HTMLElement>('.panel')];
const hero = document.querySelector<HTMLElement>('.hero')!;
const allSection = document.getElementById('all');
const allLink = document.querySelector<HTMLAnchorElement>('.ext-nav a[href="#all"]');
const playBox = document.querySelector<HTMLElement>('.play');
const header = document.querySelector<HTMLElement>('.hd');
const marks = [...document.querySelectorAll<HTMLElement>('.mark')];
const progressFill = document.querySelector<HTMLElement>('.prog-fill');
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const nav = createScrollNavigation({
  stage,
  spacer,
  hero,
  allSection,
  allLink,
  playBox,
  panels,
  marks,
  progressFill,
  still,
});
initVoiceSamplePlayer();

let startupFailed = false;
let stopSceneFrame: (() => void) | null = null;
function showSceneFallback(error?: unknown) {
  if (startupFailed) return;
  startupFailed = true;
  stopSceneFrame?.();
  if (error !== undefined) console.error('The map could not finish loading.', error);
  document.documentElement.classList.remove('gl-on');
  document.documentElement.classList.add('nogl');
  nav.turnPages();
  window.dispatchEvent(new Event('scene:fallback'));
}
window.addEventListener('scene:static', () => showSceneFallback());

let renderer: THREE.WebGLRenderer | null = null;
// The reader may choose the static page while this module is still downloading.
if (!document.documentElement.classList.contains('nogl')) {
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    renderer = null;
  }
}

reached('renderer');
if (!renderer) {
  showSceneFallback();
  // Fallback IntersectionObserver scrollspy when CSS `scroll-target-group: auto` is unsupported
  if (!CSS.supports('scroll-target-group: auto') && 'IntersectionObserver' in window) {
    const sections = [stage, ...panels].filter(Boolean) as HTMLElement[];
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = entry.target.id;
          for (const m of marks) {
            const isAct = m.getAttribute('href') === `#${id}`;
            m.classList.toggle('on', isAct);
            if (isAct) m.setAttribute('aria-current', 'true');
            else m.removeAttribute('aria-current');
          }
        }
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: 0 },
    );
    for (const sec of sections) obs.observe(sec);
  }
} else {
  void startScene(renderer).catch(showSceneFallback);
}

// Building the scene is over a second of work on a desktop and four or five on a phone (measured 2026-11-30:
// one task of 1.2 s, 4.7 s with the processor slowed fourfold). Done in one piece, as it was, it held the page
// for all that time: nothing a visitor pressed was answered until the last sight stood. It is built in
// stages now, and between two stages the page gets its turn (breathe()), so that a tap, a scroll or a paint
// waits for one stage at most. Nothing is drawn until the whole of it is built: the canvas is not shown
// (`gl-on`) before the first frame is due, or the page would show an empty canvas, which is black.
// (A function declaration, not a constant: startScene() is called from the branch above, before a constant
// written down here would exist.)
async function breathe(): Promise<void> {
  if (startupFailed) throw new DOMException('Map loading cancelled.', 'AbortError');
  const yieldNow = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler?.yield;
  await (yieldNow ? yieldNow.call((globalThis as { scheduler?: unknown }).scheduler) : new Promise((done) => setTimeout(done, 0)));
  if (startupFailed) throw new DOMException('Map loading cancelled.', 'AbortError');
}

async function startScene(gl: THREE.WebGLRenderer) {
  if (startupFailed) return;
  gl.setClearColor(GROUND, 1);
  gl.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(TELE_FOV, 1, 0.2, 160);
  const fat = pin.clientWidth / pin.clientHeight < 0.9 ? 1.55 : 1;

  // Calibrated physical light units (* Math.PI) for Three.js r170 BRDF_Lambert
  scene.add(new THREE.AmbientLight(0xffffff, 0.74 * Math.PI));
  const sun = new THREE.DirectionalLight(0xffffff, 0.28 * Math.PI);
  sun.position.set(-2.4, 3.8, 2.2);
  scene.add(sun);

  await breathe(); // the page first: reading the script and making the renderer has been a stage of its own
  const TEX = await buildGungbatTextures(breathe);
  reached('textures');
  await breathe();
  const { lingnaamWash, resizeWash, renderWithWash, paperPass } = createLingnaamWashSystem({ TEX, fat });
  // Picks the drawing-buffer resolution from a pixel budget and what a frame is measured to cost
  // (scene/quality.ts). ?hold pins it where it starts, so headless screenshots (software rendering, a few
  // fps) stay comparable. ?fps shows the frame rate, the measured GPU time of a frame and the buffer size.
  const query = new URLSearchParams(window.location.search);
  const governor = createRenderGovernor({ hold: query.has('hold'), paper: paperPass });
  const glx = gl.getContext() as WebGL2RenderingContext;
  // The GPU's own stopwatch, where the browser has one: it tells the governor what a frame costs without
  // holding the frame up.
  const stopwatch = glx.getExtension('EXT_disjoint_timer_query_webgl2');
  let timedFrame: WebGLQuery | null = null; // a frame being timed, whose answer has not come back yet
  let resizeDue = false;
  let fpsEl: HTMLElement | null = null;
  if (query.has('fps')) {
    fpsEl = document.createElement('div');
    fpsEl.className = 'fps-readout';
    fpsEl.style.cssText =
      'position:absolute;left:14px;bottom:12px;z-index:9;font-size:12px;letter-spacing:.04em;color:#12151C;opacity:.72;pointer-events:none';
    pin.appendChild(fpsEl);
  }
  let fpsSum = 0;
  let fpsN = 0;
  const { seaMat, riverUniformTime, treeAnchors, cloudMeshes } = await buildTerrain({
    scene,
    TEX,
    fat,
    breathe,
  });

  reached('terrain');
  await breathe();
  const { ctx, populateMountainTrees, populateFloraGroves, finalizeAtmosphere } = createGungbatKit({
    scene,
    TEX,
    S,
    fat,
    lingnaamWash,
  });

  populateMountainTrees(treeAnchors);
  reached('mountain-trees');
  await breathe();
  const { starFerry, updateSingsi, kites } = await buildAllLandmarks(ctx, breathe);
  reached('landmarks');
  populateFloraGroves();
  reached('groves');
  await breathe();

  const { kapokFallScale, updateFallingKapok, updateCookingSmoke, birdFlocks } =
    finalizeAtmosphere();
  const { updateVessels } = createVesselSystem(ctx, { starFerry });

  const labelSys = createLabelSystem({
    scene,
    camera,
    pin,
    labelBox,
    header,
    hero,
    allSection,
    panels,
    S,
    flyingSights: kites.sights,
    FS: ctx.FS,
    fat,
    still,
  });

  const scrollCam = createScrollCamera(camera);
  // 「我想玩呢幅地圖！」: the reader takes the camera (scene/play.ts). While they have it the story's text
  // steps aside; Esc, the button again, or scrolling the page gives the camera back to the scroll.
  const playBtn = document.querySelector<HTMLButtonElement>('.play-btn');
  const setPlaying = (on: boolean) => {
    labelSys.clearTappedSight();
    document.documentElement.classList.toggle('playing', on);
    if (!on) {
      nav.turnPages();
      return;
    }
    if (playBox) {
      playBox.classList.add('on');
      playBox.inert = false;
    }
    hero.classList.add('off');
    hero.inert = true;
    for (const el of [...panels, allSection]) {
      if (el) {
        el.classList.remove('on');
        el.inert = true;
      }
    }
  };
  const play = createFreeCamera({
    camera,
    pin,
    scrollCam,
    still,
    onEnter: () => setPlaying(true),
    onLeave: () => setPlaying(false),
  });
  playBtn?.addEventListener('click', (e) => {
    if (!play.active && !nav.canRoam()) return;
    play.toggle();
    if (e.detail > 0) playBtn.blur(); // pressed with the mouse: the space bar must not press it again
  });
  function syncStory() {
    const progress = nav.readScroll();
    if (!play.active) nav.turnPages();
    else if (!nav.canRoam()) play.leave(); // Also covers resizing into the phone layout.
    return progress;
  }
  // Clicking the WebGL canvas, map labels, or buttons does not collapse an existing DOM Selection in Blink on its own:
  // clear any active selection whenever the user clicks outside selectable editorial copy.
  window.addEventListener('pointerdown', (e) => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) return;
    const t = e.target as HTMLElement | null;
    if (!t) return;
    if (
      t === canvas ||
      t.closest('button, .labels, .lb, .marks, .mark, .play') ||
      !t.closest('.hero, .panel, .all, .contact, .ft, .hd')
    ) {
      sel.removeAllRanges();
    }
  });
  // Whichever of the two has the camera says where it is looking and how wide.
  const view = () => (play.active ? play : scrollCam);

  let curDpr = 1;
  let sizedW = 0; // what the drawing buffer was last sized for
  let sizedH = 0;
  let viewW = 0; // what the camera and the names were last fitted to
  let viewH = 0;
  let deviceDpr = 0;
  let refitTimer = 0;
  // The cheap half of fitting the scene to its box: the camera's shape and where the names go.
  function readViewport() {
    const W = pin.clientWidth;
    const H = pin.clientHeight;
    const dpr = window.devicePixelRatio || 1;
    if (!W || !H || (W === viewW && H === viewH && dpr === deviceDpr)) return false;
    if (W !== viewW || H !== viewH) {
      viewW = W;
      viewH = H;
      // At the end of the spacer the list has reached this height in the viewport.
      // Read it only when fitting the camera, including when the browser bars resize the pin.
      const indexTop = allSection && spacer ? allSection.offsetTop - spacer.offsetHeight : undefined;
      // The hero and chapter panels share equal outer margins on ultrawide screens.
      // Fit the story inside them while keeping the entire canvas available for drawing and picking.
      scrollCam.setViewport(W, H, {
        storyWidth: W - 2 * hero.offsetLeft,
        heroWidth: hero.offsetWidth,
        indexWidth: allSection?.offsetWidth ?? hero.offsetWidth,
        indexTop,
      });
      play.setViewport(W, H);
      labelSys.setLabelViewport(W, H);
    }
    deviceDpr = dpr;
    return true;
  }
  function resizeBuffer() {
    if (startupFailed || !viewW || !viewH) return;
    resizeDue = false;
    const nextDpr = governor.fit(viewW, viewH, deviceDpr);
    if (sizedW === viewW && sizedH === viewH && curDpr === nextDpr) return;
    sizedW = viewW;
    sizedH = viewH;
    curDpr = nextDpr;
    // setPixelRatio() calls setSize() internally. Set the dimensions and scale together.
    gl.setDrawingBufferSize(viewW, viewH, curDpr);
    resizeWash(gl, curDpr);
  }

  function updateScenery(dt: number, time: number) {
    const wide = view().getWide();
    const look = view().look;
    const near = (p: THREE.Vector3, reach: number, soft: number) =>
      Math.max(smooth(wide), smooth(clamp((reach - p.distanceTo(look)) / soft)));

    const ease = still ? 1 : Math.min(1, dt * 3.5);
    for (const f of ctx.feats) {
      f.g += (Math.max(0.58, near(f.p, 1.95, 0.85)) - f.g) * ease;
      f.obj.scale.y = Math.max(0.001, f.g) * ctx.FS;
      for (const [m, o] of f.mats) m.opacity = o * clamp(f.g * 1.35);
    }
    for (const cm of cloudMeshes) {
      cm.mesh.position.x = cm.baseX + (still ? 0 : Math.sin(time * 0.14 + cm.seed) * 0.045);
    }

    updateVessels(time, near, still, labelSys.syncBoatHitbox);
    updateSingsi(time); // 遂溪醒獅: time stands still under reduced motion, and so does the troupe
    kites.update(time);

    for (let i = 0; i < ctx.swayingFlags.length; i++) {
      ctx.swayingFlags[i].rotation.z = still ? 0 : Math.sin(time * 2.1 + i * 1.4) * 0.14;
    }
    for (let i = 0; i < birdFlocks.length; i++) {
      const bf = birdFlocks[i];
      bf.flock.position.x = bf.baseX + Math.sin(time * 0.22 + i * 2.1) * 0.08;
      bf.flock.position.z = bf.baseZ + Math.cos(time * 0.17 + i * 1.7) * 0.04;
    }
  }

  let first = true;
  let last = performance.now();
  let time = 0;

  // Pause the WebGL loop completely when scrolled past `.pin` or when the browser tab is hidden.
  let onScreen = true;
  let rafId = 0;
  let constructionReady = false;
  let firstFrameReady = false;
  let offscreenSignalled = false;
  const signalOffscreen = () => {
    if (constructionReady && !firstFrameReady && !offscreenSignalled && !startupFailed) {
      offscreenSignalled = true;
      window.dispatchEvent(new Event('scene:offscreen'));
    }
  };

  // A page opened to be photographed (?hold) stops drawing once it is left alone: no key, pointer, wheel,
  // scroll or resize has come its way for a few seconds (whether it has the keyboard does not matter: a
  // tool that clicks once is given it for good). The last picture stays on the screen, which is all a
  // screenshot wants. Such previews are left open for hours,
  // and one of them, in an editor beside the browser, was found drawing this scene 48 times a second and
  // taking half of an integrated GPU: the tab being scrolled ran at 72 to 75 fps on views it had held 94
  // to 120 on the day before, with nothing in the scene any dearer.
  // Anything that touches the page, a pointer passing over it included, sets it drawing again at once.
  // Add ?awake to time frames or to record motion on such a page.
  // An ordinary page (no ?hold) is never held back: REST_FPS is there to cap one that has not the keyboard
  // and is left alone, should that be wanted.
  const REST_AFTER = 3000; // ms without a touch,
  const REST_FRAMES = 90; // and frames drawn since: the camera, the sights and the names have all come to rest
  const REST_FPS = 0; // frames a second for an ordinary page nobody is at; 0 leaves it at full rate
  const held = query.has('hold');
  const REST_GAP = held ? Infinity : REST_FPS > 0 ? 1000 / REST_FPS - 3 : 0; // ms between frames at rest
  const awake = query.has('awake');
  let focused = document.hasFocus();
  let lastTouch = performance.now();
  let drawnSinceTouch = 0;
  const touched = () => {
    lastTouch = performance.now();
    drawnSinceTouch = 0;
  };
  for (const type of ['pointermove', 'pointerdown', 'wheel', 'keydown', 'scroll', 'touchstart', 'resize']) {
    window.addEventListener(type, touched, { passive: true, capture: true });
  }
  window.addEventListener('focus', () => {
    focused = true;
    touched();
  });
  window.addEventListener('blur', () => {
    focused = false;
  });

  // resume: the loop is starting again after standing still (off screen, tab hidden), so the time it stood
  // still must not count as one long frame. From one frame to the next `last` is left alone: resetting it
  // there took the frame's own script time off every gap, so that time, the camera and the frame-rate
  // readout all ran slow by that share (a quarter at 120 fps), and by all of it with the frame limit off.
  const scheduleFrame = (resume = false) => {
    if (constructionReady && !startupFailed && !rafId && onScreen && !document.hidden) {
      if (resume) last = performance.now();
      rafId = requestAnimationFrame(firstFrameSafely);
    }
  };

  const stopFrame = () => {
    if (governor.interrupt()) resizeDue = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
  stopSceneFrame = stopFrame;

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      (entries) => {
        onScreen = entries[entries.length - 1].isIntersecting;
        if (onScreen) {
          touched();
          scheduleFrame(true);
        } else {
          syncStory();
          stopFrame();
          signalOffscreen();
        }
      },
      { rootMargin: '180px 0px' },
    ).observe(pin);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopFrame();
    else {
      touched();
      scheduleFrame(true);
    }
  });

  window.addEventListener(
    'scroll',
    () => {
      if (!onScreen) {
        syncStory();
      }
    },
    { passive: true },
  );

  // The loading screen waits for a drawn frame, not just a constructed scene. If that first draw
  // fails, reveal the ordinary map and page instead of leaving the visitor behind the loading screen.
  function firstFrameSafely(now: number) {
    if (firstFrameReady) {
      frame(now);
      return;
    }
    try {
      frame(now);
    } catch (error) {
      stopFrame();
      showSceneFallback(error);
    }
  }

  let previousProgress = 0;
  function frame(now: number) {
    rafId = 0;
    if (startupFailed || !onScreen || document.hidden) return;
    const resting =
      REST_GAP > 0 &&
      (held || !focused) &&
      !awake &&
      !play.active &&
      drawnSinceTouch >= REST_FRAMES &&
      now - lastTouch > REST_AFTER;
    if (resting && now - last < REST_GAP) {
      scheduleFrame(); // not this refresh
      return;
    }
    drawnSinceTouch++;
    const gap = now - last;
    const dt = clamp(gap / 1000, 0, 0.05);
    last = now;
    const p = syncStory();
    if (resizeDue && !refitTimer) resizeBuffer();
    if (fpsEl) {
      fpsSum += gap;
      if (++fpsN >= 30) {
        fpsEl.textContent = `${(1000 / (fpsSum / fpsN)).toFixed(0)} fps  ${governor.cost ? governor.cost.toFixed(1) + ' ms  ' : ''}${canvas.width}x${canvas.height}${paperPass ? (governor.paper ? '  paper' : '  no paper') : ''}`;
        fpsSum = fpsN = 0;
      }
    }
    scrollCam.aim(p);

    const k = first || still ? 1 : 1 - Math.pow(0.0014, dt);
    first = false;
    if (play.active) play.step(dt);
    else scrollCam.step(k);
    // Keep the resting quality budget separate on desktop too. A cheap overview
    // must not trigger a larger drawing buffer in the middle of a camera move.
    const scrolling = !still && !play.active;
    const moving = scrolling && (p !== previousProgress || scrollCam.isMoving());
    if (governor.scrollFrame(gap, scrolling, moving)) resizeDue = true;
    previousProgress = p;
    kapokFallScale.value = viewH * 0.5 * curDpr * 0.064 * fat * view().getLensMul();
    labelSys.updateHoveredSight();

    if (!still) {
      time += dt;
      seaMat.uniforms.uTime.value = time;
      riverUniformTime.value = time;
      updateCookingSmoke(time);
    }
    updateScenery(dt, time);
    updateFallingKapok(time);
    // Now and then the governor asks what a frame really costs. The stopwatch answers a frame or two
    // later; a change of resolution is made before the frame after that.
    if (timedFrame && glx.getQueryParameter(timedFrame, glx.QUERY_RESULT_AVAILABLE)) {
      const clean = !glx.getParameter(stopwatch.GPU_DISJOINT_EXT); // false: the GPU was interrupted
      const ms = glx.getQueryParameter(timedFrame, glx.QUERY_RESULT) / 1e6;
      glx.deleteQuery(timedFrame);
      timedFrame = null;
      if (clean && governor.measured(ms)) resizeDue = true;
    }
    // At rest the frames are far apart on purpose: that says nothing of what the page can do.
    const timing = !resting && governor.due(gap, !!timedFrame);
    if (timing && stopwatch) {
      timedFrame = glx.createQuery();
      glx.beginQuery(stopwatch.TIME_ELAPSED_EXT, timedFrame);
    }
    renderWithWash(gl, scene, camera, governor.paper);
    if (timing) {
      if (stopwatch) glx.endQuery(stopwatch.TIME_ELAPSED_EXT);
      else if (governor.measured(-1)) resizeDue = true; // no stopwatch: use frame intervals
    }
    labelSys.setStretch(play.active ? -1 : nav.getStretch());
    labelSys.placeLabels(dt, view().getWide(), view().look);
    if (!firstFrameReady) {
      firstFrameReady = true;
      window.dispatchEvent(new Event('scene:ready'));
    }
    scheduleFrame();
  }

  // A sliding browser bar may resize the 100dvh pin, the window, or both. Reproject immediately,
  // then apply the latest viewport and quality decision together once the slide settles.
  function viewportChanged() {
    if (startupFailed || !readViewport()) return;
    governor.pauseForRefit();
    touched();
    scheduleFrame(true);
    window.clearTimeout(refitTimer);
    refitTimer = window.setTimeout(() => {
      refitTimer = 0;
      resizeBuffer();
      scheduleFrame(true);
    }, 120);
  }
  new ResizeObserver(viewportChanged).observe(pin);
  window.addEventListener('resize', viewportChanged);
  // A zoom or a move between displays can change DPR without resizing the CSS viewport.
  function watchPixelRatio() {
    matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener('change', () => {
      viewportChanged();
      watchPixelRatio();
    }, { once: true });
  }
  watchPixelRatio();
  reached('built');
  await breathe();
  if (startupFailed) return;
  nav.startLinks(play.leave);
  readViewport();
  resizeBuffer();
  const initP = syncStory();
  scrollCam.aim(initP);
  scrollCam.snap();
  if (startupFailed) return;
  constructionReady = true;
  document.documentElement.classList.add('gl-on'); // the canvas, now that there is a frame to put on it
  if (!onScreen) signalOffscreen();
  scheduleFrame(true);
}
