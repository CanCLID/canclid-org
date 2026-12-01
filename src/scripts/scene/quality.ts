// Render-resolution governor (解像度管家).
// The scene's cost follows the number of pixels it draws, and a 4K screen asks for four times the pixels
// of a 1080p one. Measured in Chrome on an integrated GPU (Radeon 610M), GPU time for one frame with the
// paper pass: 12 to 15 ms at 3810x1854, 6 to 8 ms at 2482x1208, 4 to 5 ms at 1696x825. (The paper pass is
// now off unless ?post is in the URL: without it a frame at 2482x1208 takes 4 to 6 ms.)
// So the drawing buffer is given a pixel budget instead of simply following devicePixelRatio, and the
// budget follows what a frame is measured to cost: down until the page holds 60 fps, up towards the
// screen's own resolution while there is room. The canvas keeps its CSS size; the browser scales it.
//
// Why measure the cost and not only watch the frame rate: frames arrive in whole screen refreshes, so
// "a little too slow", "held to 30 fps by low-power mode" and "half idle at 60 Hz" all look alike from
// the outside. Where the browser has a GPU stopwatch (EXT_disjoint_timer_query_webgl2: Chrome, Edge) the
// scene therefore times one frame in every thirty with it (see frame() in scene.ts). The stopwatch holds
// nothing up. Never time a frame by reading a pixel back instead: in Chrome that also waits for the
// compositor, took 25 ms on a 120 Hz screen whatever the frame cost, and dropped three frames each time.
// The frame rate is still watched, as the second opinion: sharpness is only given up when a frame is
// dear and frames are in fact arriving late. Without a stopwatch (Safari, Firefox) the frame rate is all
// there is: the budget can then go down, on trial, but never up.

const START_PIXELS = 3.0e6; // where everyone begins: full sharpness up to about 2190x1370
const MID_PIXELS = 2.3e6; // below this the paper pass is given up before any more sharpness is
const MIN_PIXELS = 1.4e6; // never fewer than this, unless three quarters of the native scale is fewer still
const STEP = 0.84; // one step in scale, about 30% fewer pixels
// GPU time, in ms. The browser needs 3 to 4 ms more to put a frame on the screen: measured, the page held
// 120 fps up to about 4.5 ms and 60 fps up to about 12.
const DOWN_MS = 9; // dearer than this, and late, and the pixels are the likely reason
const LATE_MS = 17.5; // frames further apart than this on average: 60 fps is being missed
const UP_MS = 7; // at 60 fps a frame this cheap still fits after a step up (1.4x the pixels, about 1.25x the time)
const UP_FAST_MS = 3.2; // the same on a faster screen, where the page is keeping up with it
const FAST_GAP = 14; // frames closer together than this on average: faster than 60 fps
// Whether the screen itself is faster than 60 Hz cannot be told from that average once frames are being
// dropped: a 120 Hz screen held to 60 to 70 fps by another program looks like a 60 Hz screen with time to
// spare, and the governor then raised the resolution on it until the page could do no better than 55 fps
// (measured in a real window: 3.0M px went to 5.2M and stayed there). The stamps of requestAnimationFrame
// tell: they come a whole number of refreshes apart, and 8.3 ms, 25 ms or 13.9 ms are not whole numbers of
// a 60 Hz refresh. A few such gaps and the screen is known to be fast for good.
const BEAT_MS = 1000 / 60;
const OFF_BEAT = 0.12; // of a 60 Hz refresh (2 ms) away from a whole number of them
const FAST_BEATS = 8; // so many such gaps, and more than 3 in a hundred
const EVERY = 30; // frames between measurements; three measurements make a decision
const SETTLE = 20; // frames left alone after a change, while buffers are rebuilt

const median = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1];

// hold: never change anything (for screenshots).  paper: whether there is a paper pass to give up at all.
function createBaseGovernor({ hold = false, paper: hasPaper = true } = {}) {
  let area = 1;
  let sMax = 1;
  let sMid = 1;
  let sMin = 1;
  let budget = START_PIXELS;
  let scale = 1;
  let paper = hasPaper;

  let off = hold;
  let timed = true; // false once it is clear there is no GPU stopwatch to go by
  let wait = 90; // the first second and a half is textures and shaders settling in
  let gapSum = 0; // time between frames, added up since the last decision
  let gapN = 0;
  let beats = 0; // gaps looked at for the screen's own rate, and how many were off the 60 Hz beat
  let offBeat = 0;
  let quiet = 90; // frames left out of that sum: the page starting up, or buffers being rebuilt
  const costs: number[] = [];
  let lastCost = 0;
  let calm = 0; // decisions in a row that changed nothing
  let unreadable = 0; // measurements that cannot be right
  let reverts = 0;
  let lastDir = 0;
  let turns = 0;
  // The last step down, on trial until the next decision: how things stood before it.
  let trial: { cost: number; gap: number } | null = null;
  let strikes = 0; // steps down in a row that bought nothing
  let anchor: [number, boolean] = [budget, paper]; // where to return to if they keep buying nothing
  let rest = 0; // decisions to sit out before stepping down again

  const fastScreen = () => offBeat >= FAST_BEATS && offBeat > beats * 0.03;

  const clampScale = () => {
    scale = Math.min(sMax, Math.max(sMin, Math.sqrt(budget / area)));
  };

  // Call from the resize handler: returns the pixel ratio to give the renderer for a W x H (CSS px) canvas.
  function fit(W: number, H: number, devicePixelRatio: number) {
    area = Math.max(1, W * H);
    sMax = Math.min(devicePixelRatio || 1, 2);
    sMin = Math.min(sMax * 0.75, Math.sqrt(MIN_PIXELS / area));
    sMid = Math.min(sMax, Math.max(sMin, Math.sqrt(MID_PIXELS / area)));
    clampScale();
    return scale;
  }

  // Sharpness goes first, down to MID_PIXELS; then the paper pass; then the rest of the way to the floor.
  function stepDown() {
    const eps = 1e-3;
    const next = scale * STEP;
    if (scale > sMid + eps) budget = Math.max(sMid, next) ** 2 * area;
    else if (paper) paper = false;
    else if (scale > sMin + eps) budget = next * next * area;
    else return false;
    clampScale();
    return true;
  }

  function stepUp() {
    const eps = 1e-3;
    const next = scale / STEP;
    const lost = hasPaper && !paper;
    if (lost && scale < sMid - eps) budget = Math.min(sMid, next) ** 2 * area;
    else if (lost) paper = true;
    else if (scale < sMax - eps) budget = next * next * area;
    else return false;
    clampScale();
    return true;
  }

  // Call every frame with the time since the previous one, in ms. True on the frames the caller should
  // time and report with measured().
  function due(gapMs: number) {
    if (quiet > 0) quiet--;
    else if (gapMs < 120) {
      // longer than that is the tab having been away
      gapSum += gapMs;
      gapN++;
      if (gapMs > 4) {
        const n = gapMs / BEAT_MS;
        beats++;
        if (Math.abs(n - Math.round(n)) > OFF_BEAT) offBeat++;
      }
    }
    return !off && --wait <= 0;
  }

  // gpuMs: the GPU time of the frame due() asked for, or -1 where the browser has no stopwatch.
  // True means scale or paper changed: resize the renderer before the next frame.
  function measured(gpuMs: number) {
    wait = calm >= 6 ? EVERY * 3 : EVERY;
    if (timed && !(gpuMs >= 0.05)) {
      // No frame of this scene is that quick: the stopwatch is missing or reads nothing. Go by the frame
      // rate alone from here on.
      if (gpuMs < 0 || ++unreadable >= 4) timed = false;
      else return false;
    }
    if (gpuMs > 250) return false; // a hiccup (shaders compiling, the tab coming back), not a frame
    costs.push(timed ? gpuMs : 0);
    if (costs.length < 3) return false;
    const cost = (lastCost = median(costs));
    costs.length = 0;
    // Frames come a whole refresh apart, one or two or three: only the average over a good many says
    // how fast the page is going.
    const gap = gapN ? gapSum / gapN : 16.7;
    gapSum = gapN = 0;

    const changed = (dir: number) => {
      calm = 0;
      if (dir && lastDir && dir !== lastDir && ++turns >= 3 && dir < 0) off = true; // back and forth: settle on the lower step
      lastDir = dir;
      wait = SETTLE + EVERY;
      quiet = SETTLE;
      return true;
    };

    if (rest > 0) rest--;
    if (trial) {
      // A step down takes away about 30% of the pixels, or the paper pass. If the frame did not get
      // cheaper for it (or, with no stopwatch, the frames no closer together), pixels are not what the
      // page is waiting for: more likely another program is holding the GPU, or the browser is holding
      // the page to 30 fps. Two such steps in a row and the sharpness is given back for a while; if that
      // happens twice, for good.
      const helped = timed ? cost < trial.cost * 0.93 : gap < trial.gap * 0.9;
      trial = null;
      strikes = helped ? 0 : strikes + 1;
      if (strikes >= 2) {
        [budget, paper] = anchor;
        clampScale();
        strikes = 0;
        rest = 20;
        if (++reverts >= 2) off = true;
        return changed(0);
      }
    }
    if (gap > LATE_MS && (!timed || cost > DOWN_MS)) {
      // Late, and not for want of GPU time, is the main thread's doing: fewer pixels would buy nothing.
      const before: [number, boolean] = [budget, paper];
      if (rest === 0 && stepDown()) {
        if (strikes === 0) anchor = before;
        trial = { cost, gap };
        return changed(-1);
      }
    } else if (timed && cost < (fastScreen() || gap <= FAST_GAP ? UP_FAST_MS : UP_MS) && stepUp()) {
      return changed(1);
    }
    calm++;
    return false;
  }

  return {
    fit,
    due,
    measured,
    bufferChanged() {
      gapSum = gapN = 0;
      costs.length = 0;
      quiet = Math.max(quiet, SETTLE);
    },
    get scale() {
      return scale;
    },
    get floor() {
      return sMin;
    },
    get paper() {
      return paper;
    },
    // the GPU time the last decision was made on, in ms (0 until there has been one, or with no
    // stopwatch): for the ?fps readout
    get cost() {
      return lastCost;
    },
  };
}

// During a phone scroll the camera has about a second to reach the next view. Use elapsed
// foreground time for this decision: waiting for a fixed number of frames takes longest on
// the very phones that need help. The resting governor keeps its budget throughout the scroll.
const SCROLL_WINDOW_MS = 1000;
const SCROLL_SAMPLE_MS = 200;
const SCROLL_FLOOR_DPR = 1.25;
const SCROLL_RETRY_MS = 12000;
const SCROLL_INTERRUPTION_MS = 1000;

export function createRenderGovernor(options: { hold?: boolean; paper?: boolean } = {}) {
  const base = createBaseGovernor(options);
  let moving = false;
  let steps = 0;
  let elapsed = 0;
  let frames = 0;
  let late = 0;
  let longestGap = 0;
  let nextSample = 0;
  let settling = 0;
  let retryIn = 0;
  let beforeTrial = 0; // mean frame gap at the previous, sharper step
  let epoch = 0;
  let sampledEpoch = 0;
  let timerless = false;
  let invalidCosts = 0;
  let lastCost = 0;
  let refitting = false;
  const costs: number[] = [];
  const scrollScale = (n = steps) => Math.max(Math.min(base.floor, SCROLL_FLOOR_DPR), base.scale * STEP ** n);

  function resetWindow() {
    elapsed = frames = late = longestGap = 0;
    nextSample = 0;
    costs.length = 0;
    epoch++; // pending timer queries belong to the old view / resolution
  }

  function interrupt() {
    const changed = steps > 0;
    steps = 0;
    moving = false;
    beforeTrial = 0;
    settling = 0;
    resetWindow();
    return changed;
  }

  function scrollFrame(gap: number, eligible: boolean, cameraMoving: boolean) {
    if (refitting) return false;
    if (options.hold || !eligible) return (moving || steps > 0) && interrupt();
    if (cameraMoving !== moving) {
      moving = cameraMoving;
      resetWindow();
    }
    // Multi-second suspensions give no evidence about the foreground frame rate.
    if (gap <= 0 || (moving && gap >= SCROLL_INTERRUPTION_MS)) {
      if (moving || steps) resetWindow();
      return false;
    }
    // At rest a very slow device should still regain sharpness, one step at a time.
    const elapsedFrame = moving ? gap : Math.min(gap, 250);
    retryIn = Math.max(0, retryIn - elapsedFrame);
    if (!moving && steps === 0) return false;
    if (settling > 0) {
      settling -= elapsedFrame;
      return false;
    }
    elapsed += elapsedFrame;
    if (!moving) {
      if (elapsed < SCROLL_WINDOW_MS) return false;
      steps--;
      beforeTrial = 0;
      resetWindow();
      return true;
    }

    frames++;
    if (gap > LATE_MS) late++;
    longestGap = Math.max(longestGap, gap);
    if (elapsed < SCROLL_WINDOW_MS || frames < 4) return false;
    // Give one isolated stall no vote in the mean or the duration of the window. A
    // real 3 fps phone still supplies four comparable frames in just over a second.
    const meanGap = (elapsed - longestGap) / (frames - 1);
    if (meanGap * frames < SCROLL_WINDOW_MS) return false;
    const frequentlyLate = meanGap > LATE_MS && late - 1 >= (frames - 1) / 3;
    // At very low rates even an asynchronous timer can take several frames to answer.
    if (frequentlyLate && !beforeTrial && !timerless && costs.length < 3 && retryIn === 0) return false;
    const cost = costs.length ? median(costs) : 0;
    const gpuBound = timerless || (costs.length >= 3 && cost > DOWN_MS);
    lastCost = cost;
    resetWindow();

    if (beforeTrial && meanGap >= beforeTrial * 0.92) {
      // A 30 Hz power cap or a busy CPU can give the same late frames at both resolutions.
      // Return the lost detail and leave the next few scrolls alone.
      steps--;
      beforeTrial = 0;
      retryIn = SCROLL_RETRY_MS;
      return true;
    }
    beforeTrial = 0;
    if (!frequentlyLate || !gpuBound || retryIn > 0 || scrollScale(steps + 1) >= scrollScale() - 0.001) return false;
    beforeTrial = meanGap;
    steps++;
    settling = 120; // allocating the new buffer can cost a few frames
    return true;
  }

  return {
    pauseForRefit() {
      if (!refitting) resetWindow();
      refitting = true;
    },
    fit(W: number, H: number, dpr: number) {
      base.fit(W, H, dpr);
      // The caller is applying this size now. Frames from the old buffer and its
      // outstanding GPU query cannot measure the step under trial.
      refitting = false;
      base.bufferChanged();
      resetWindow();
      if (moving || steps > 0) settling = 120;
      return scrollScale();
    },
    scrollFrame,
    interrupt,
    due(gap: number, pending = false) {
      if (refitting) return false;
      if (moving || steps > 0) {
        if (!moving || retryIn > 0 || timerless || !late || elapsed < nextSample || pending) return false;
        nextSample = elapsed + SCROLL_SAMPLE_MS;
      } else if (!base.due(gap) || pending) return false;
      sampledEpoch = epoch;
      return true;
    },
    measured(gpuMs: number) {
      if (refitting || sampledEpoch !== epoch) return false;
      if (!moving && steps === 0) return base.measured(gpuMs);
      if (gpuMs < 0 || (gpuMs < 0.05 && ++invalidCosts >= 4)) timerless = true;
      if (gpuMs >= 0.05 && gpuMs < SCROLL_INTERRUPTION_MS) costs.push(gpuMs);
      return false;
    },
    get scale() { return scrollScale(); },
    get paper() { return base.paper; },
    get cost() { return moving ? lastCost : base.cost; },
  };
}
