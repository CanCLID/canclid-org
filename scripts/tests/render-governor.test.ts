import assert from 'node:assert/strict';
import test from 'node:test';
import { createRenderGovernor } from '../../src/scripts/scene/quality.ts';

function phone(dpr = 3, hold = false) {
  const governor = createRenderGovernor({ hold, paper: false });
  governor.fit(390, 844, dpr);
  function run(ms: number, gap: number, gpu: number, moving = true, eligible = true) {
    for (let time = gap; time <= ms; time += gap) {
      governor.scrollFrame(gap, eligible, moving);
      if (governor.due(gap)) governor.measured(gpu);
    }
    return governor.scale;
  }
  return { governor, run };
}

test('sustained GPU-bound scrolling tries one step after one second at different frame rates', () => {
  for (const gap of [25, 50, 100]) {
    const { run } = phone();
    assert.equal(run(1000 - gap, gap, 18), 2);
    assert.equal(run(gap, gap, 18), 1.68);
  }
  assert.equal(phone().run(3000, 16, 15), 2, 'smooth motion needs no reduction');
  assert.equal(phone().run(3000, 40, 4), 2, 'CPU-bound motion needs no reduction');
});

test('timerless power cap restores sharpness, including across repeated short scrolls', () => {
  const { run } = phone();
  assert.equal(run(1000, 40, -1), 1.68);
  assert.equal(run(1120, 40, -1), 2, 'the trial did not improve frame delivery');
  for (let i = 0; i < 4; i++) {
    run(160, 40, -1, false);
    assert.equal(run(2000, 40, -1), 2);
  }
});

test('effective reductions stop at the mobile floor and unwind gradually after the camera settles', () => {
  const { run, governor } = phone();
  assert.equal(run(1000, 50, 30), 1.68);
  assert.ok(run(1120, 40, 22) < 1.68);
  assert.equal(run(1140, 30, 18), 1.25);
  assert.equal(run(2000, 20, 12), 1.25);
  assert.equal(run(980, 20, 8, false), 1.25);
  const firstRecovery = run(40, 20, 8, false);
  assert.ok(firstRecovery > 1.25 && firstRecovery < 1.68);
  assert.equal(run(1000, 20, 8, false), 1.68);
  assert.equal(run(1000, 20, 8, false), 2);
  assert.equal(governor.fit(390, 844, 3), 2);
  assert.equal(phone(1).run(1000, 40, 20), 0.84, 'DPR 1 device retains its existing lower floor');
});

test('a stopped or interrupted scroll cannot count towards a later trial', () => {
  const { governor, run } = phone();
  assert.equal(run(800, 40, 15), 2);
  governor.interrupt();
  assert.equal(run(600, 40, 15), 2);
  governor.scrollFrame(4000, true, true);
  assert.equal(run(600, 40, 15), 2);
  assert.equal(run(400, 40, 15), 1.68);
  assert.equal(governor.interrupt(), true);
  assert.equal(governor.scale, 2);
});

test('stationary frames slower than 250ms still restore detail in bounded steps', () => {
  const { governor, run } = phone();
  assert.equal(run(1000, 40, -1), 1.68);
  assert.equal(run(3000, 1500, -1), 1.68, 'multi-second gaps provide no motion evidence');
  governor.scrollFrame(10000, true, false);
  assert.equal(governor.scale, 1.68, 'a single gap does not spend the restoration window');
  assert.equal(run(1500, 300, -1, false), 2);
});

test('sustained 3 fps scrolling can reduce resolution with slow GPU queries or no timer', () => {
  for (const gpu of [280, -1]) {
    const { run } = phone();
    assert.equal(run(900, 300, gpu), 2);
    assert.equal(run(300, 300, gpu), 1.68);
  }
});

test('one foreground stall neither starts a trial nor masks a real improvement', () => {
  const { run } = phone();
  run(640, 16, 18);
  run(800, 800, 280);
  assert.equal(run(1200, 16, 18), 2);
  assert.equal(run(1200, 40, 25), 1.68);
  run(200, 20, 5);
  run(800, 800, 280);
  assert.equal(run(1200, 20, 5), 1.68, 'sustained 20 ms delivery improved on the sharper step');
});

test('a sliding toolbar pauses a trial until the requested drawing buffer is in use', () => {
  const { governor, run } = phone();
  assert.equal(run(1000, 40, 25), 1.68);
  governor.pauseForRefit();
  assert.equal(run(4000, 40, 25), 1.68, 'frames in the old buffer cannot fail the trial');
  assert.equal(governor.due(40), false);
  governor.fit(390, 900, 3);
  assert.equal(run(1080, 40, 25), 1.68, 'wait for settling and a whole fresh observation window');
  assert.equal(run(40, 40, 25), 2, 'the applied reduction did not improve delivery');
});

test('a GPU query from before a refit cannot affect the next window', () => {
  const { governor, run } = phone();
  governor.scrollFrame(40, true, true);
  assert.equal(governor.due(40), true); // query pending
  governor.pauseForRefit();
  governor.fit(390, 900, 3);
  governor.measured(-1); // stale result would otherwise disable the GPU cost check
  assert.equal(run(3000, 40, 4), 2, 'new, cheap GPU samples keep the actual resolution');
});

test('ineligible motion uses the base governor and screenshots keep their initial resolution', () => {
  const free = phone();
  assert.equal(free.run(4000, 50, 25, true, false), 2);
  assert.ok(free.run(4000, 50, 25, true, false) < 2, 'the regular governor still responds');
  assert.equal(phone(3, true).run(15000, 40, 25), 2);
});

test('a high-DPI desktop only raises detail at rest when frames arrive on time', () => {
  const { governor, run } = phone();
  const initial = governor.fit(1920, 950, 2);
  assert.equal(run(5000, 16.67, 5), initial, 'no upscaling mid-scroll');
  assert.equal(run(6000, 33.33, 5, false), initial, 'cheap GPU time alone does not mean spare capacity');
  assert.ok(run(5000, 16.67, 5, false) > initial, 'detail can recover at rest');
});

test('desktop scrolling can temporarily ease a GPU bottleneck without changing resting detail', () => {
  const { governor, run } = phone();
  const initial = governor.fit(1920, 950, 2);
  assert.equal(run(1000, 25, 14), initial * 0.84);
  assert.equal(run(2000, 16, 7), initial * 0.84);
  assert.equal(run(1000, 20, 7, false), initial);
});
