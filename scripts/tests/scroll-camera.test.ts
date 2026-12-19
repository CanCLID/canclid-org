import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera } from 'three';
import { createScrollCamera } from '../../src/scripts/scene/camera.ts';

function setup(width: number, height: number) {
  const camera = new PerspectiveCamera();
  const scroll = createScrollCamera(camera);
  scroll.setViewport(width, height, {
    storyWidth: Math.min(width, 1800), heroWidth: 445, indexWidth: 475, indexTop: height * 0.64,
  });
  function move(progress: number, ease = 1) {
    scroll.aim(progress);
    scroll.step(ease);
    return { ...camera.view! };
  }
  return { camera, scroll, move };
}

test('panel shifts stay continuous in both directions at the two changes of framing', () => {
  const { move } = setup(1920, 950);
  for (const [start, end] of [[0.24, 0.285], [0.285, 0.24], [0.89, 0.99], [0.99, 0.89]]) {
    const first = move(start).offsetX;
    let previous = first;
    for (let i = 1; i <= 1000; i++) {
      const { offsetX } = move(start + (end - start) * i / 1000);
      assert.ok(Math.abs(offsetX - previous) < 2, 'one small scroll tick jumped across the panel');
      previous = offsetX;
    }
    assert.ok(Math.abs(previous - first) > 200, 'the camera still crosses the column');
  }
});

test('phone vertical framing eases with the lens and snaps under reduced motion', () => {
  const { scroll, move } = setup(375, 667);
  for (const [from, to] of [[0.06, 0.1], [0.89, 0.99], [0.99, 0.89]]) {
    const end = move(to).offsetY;
    const start = move(from).offsetY;
    const next = move(to, 0.1).offsetY;
    assert.ok(Math.abs(end - start) > 50);
    assert.ok(Math.abs(next - (start + (end - start) * 0.1)) < 1e-6);
    assert.ok(scroll.isMoving());
    assert.equal(move(to).offsetY, end);
    assert.ok(!scroll.isMoving());
  }
});

test('a sliding phone toolbar refits the current frame without ending the move', () => {
  const { camera, scroll, move } = setup(375, 667);
  move(0.06);
  const before = move(0.1, 0.1).offsetY;
  scroll.setViewport(375, 668, { storyWidth: 375, heroWidth: 340, indexWidth: 375, indexTop: 428 });
  const refitted = camera.view!.offsetY;
  assert.ok(Math.abs(refitted - before) <= 1);
  assert.ok(move(0.1, 0.1).offsetY > refitted, 'the move continues on the next frame');
});
