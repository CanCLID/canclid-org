import assert from 'node:assert/strict';
import test from 'node:test';
import { bindTapSelection } from '../../src/scripts/scene/tap-selection.ts';

type PointerFields = Partial<Pick<PointerEvent,
  'pointerId' | 'pointerType' | 'isPrimary' | 'button' | 'clientX' | 'clientY' | 'timeStamp'
>>;

function setup() {
  const target = new EventTarget();
  const mapEvents = new WeakSet<Event>();
  const selected: PointerEvent[] = [];
  let visible = false;
  let clearCount = 0;
  const cancel = bindTapSelection(target, {
    isMapTarget: event => mapEvents.has(event),
    select: event => { selected.push(event); visible = true; },
    clear: () => { clearCount++; visible = false; },
  });
  function pointer(type: string, fields: PointerFields = {}, onMap = true) {
    // Node has EventTarget but no browser PointerEvent. Supply only the native
    // pointer fields the gesture recognizer consumes, including a fixed clock.
    const event = new Event(type);
    for (const [name, value] of Object.entries({
      pointerId: 1, pointerType: 'touch', isPrimary: true, button: 0,
      clientX: 100, clientY: 200, timeStamp: 0, ...fields,
    })) Object.defineProperty(event, name, { value });
    if (onMap) mapEvents.add(event);
    target.dispatchEvent(event);
    return event as PointerEvent;
  }
  function tap(timeStamp = 0, pointerType = 'touch') {
    pointer('pointerdown', { timeStamp, pointerType });
    return pointer('pointerup', { timeStamp: timeStamp + 100, pointerType });
  }
  return {
    target, pointer, tap, cancel, selected,
    get visible() { return visible; },
    get clearCount() { return clearCount; },
  };
}

for (const pointerType of ['touch', 'pen']) {
  test(`${pointerType} tap selects at the released position`, () => {
    const s = setup();
    s.pointer('pointerdown', { pointerType, timeStamp: 100 });
    const end = s.pointer('pointerup', {
      pointerType, clientX: 103, clientY: 204, timeStamp: 200,
    });
    assert.deepEqual(s.selected, [end]);
    assert.equal(s.visible, true);
  });
}

test('a tap permits exactly 10 CSS pixels and 500 milliseconds', () => {
  const s = setup();
  s.pointer('pointerdown', { timeStamp: 100 });
  s.pointer('pointermove', { clientX: 106, clientY: 208, timeStamp: 300 });
  const end = s.pointer('pointerup', { clientX: 106, clientY: 208, timeStamp: 600 });
  assert.deepEqual(s.selected, [end]);
});

test('a release beyond 10 pixels is rejected even without a pointermove', () => {
  const s = setup();
  s.pointer('pointerdown');
  s.pointer('pointerup', { clientX: 108, clientY: 208, timeStamp: 100 });
  assert.equal(s.selected.length, 0);
});

test('dragging out and back does not turn a scroll gesture into a tap', () => {
  const s = setup();
  s.pointer('pointerdown');
  s.pointer('pointermove', { clientY: 211, timeStamp: 50 });
  s.pointer('pointermove', { clientY: 200, timeStamp: 100 });
  s.pointer('pointerup', { timeStamp: 150 });
  assert.equal(s.selected.length, 0);
  assert.deepEqual(s.selected, [s.tap(1000)]);
});

test('a long press is rejected without disabling the next tap', () => {
  const s = setup();
  s.pointer('pointerdown', { timeStamp: 100 });
  s.pointer('pointerup', { timeStamp: 601 });
  assert.equal(s.selected.length, 0);
  assert.deepEqual(s.selected, [s.tap(1000)]);
});

test('mouse input clears a touch selection but never selects a building', () => {
  const s = setup();
  const touch = s.tap();
  assert.equal(s.visible, true);
  s.pointer('pointerdown', { pointerType: 'mouse', timeStamp: 1000 });
  assert.equal(s.visible, false);
  s.pointer('pointerup', { pointerType: 'mouse', timeStamp: 1100 });
  assert.deepEqual(s.selected, [touch]);
});

test('a non-primary pointer cannot start a tap', () => {
  const s = setup();
  s.pointer('pointerdown', { isPrimary: false });
  s.pointer('pointerup', { isPrimary: false, timeStamp: 100 });
  assert.equal(s.selected.length, 0);
});

for (const firstReleased of [1, 2]) {
  test(`a two-finger gesture does not select when pointer ${firstReleased} lifts first`, () => {
    const s = setup();
    s.pointer('pointerdown');
    s.pointer('pointerdown', { pointerId: 2, isPrimary: false, timeStamp: 10 });
    s.pointer('pointerup', {
      pointerId: firstReleased, isPrimary: firstReleased === 1, timeStamp: 50,
    });
    s.pointer('pointerup', {
      pointerId: firstReleased === 1 ? 2 : 1,
      isPrimary: firstReleased !== 1, timeStamp: 100,
    });
    assert.equal(s.selected.length, 0);
    assert.deepEqual(s.selected, [s.tap(1000)]);
  });
}

for (const [startOnMap, endOnMap] of [[false, true], [true, false], [false, false]]) {
  test(`UI contact is excluded (map start ${startOnMap}, map release ${endOnMap})`, () => {
    const s = setup();
    s.pointer('pointerdown', {}, startOnMap);
    s.pointer('pointerup', { timeStamp: 100 }, endOnMap);
    assert.equal(s.selected.length, 0);
    assert.deepEqual(s.selected, [s.tap(1000)]);
  });
}

for (const type of ['pointercancel', 'scroll', 'resize', 'blur']) {
  test(`${type} clears the visible label and cancels a pending tap`, () => {
    const s = setup();
    const first = s.tap();
    if (type === 'pointercancel') s.pointer(type, { timeStamp: 200 });
    else s.target.dispatchEvent(new Event(type));
    assert.equal(s.visible, false);

    s.pointer('pointerdown', { timeStamp: 300 });
    if (type === 'pointercancel') s.pointer(type, { timeStamp: 350 });
    else s.target.dispatchEvent(new Event(type));
    s.pointer('pointerup', { timeStamp: 400 });
    assert.deepEqual(s.selected, [first]);
    assert.deepEqual(s.selected, [first, s.tap(1000)]);
  });
}

test('the returned cancel clears selection and pending input without unbinding future taps', () => {
  const s = setup();
  const first = s.tap();
  const before = s.clearCount;
  s.cancel();
  assert.equal(s.visible, false);
  assert.ok(s.clearCount > before);
  s.pointer('pointerdown', { timeStamp: 300 });
  s.cancel();
  s.pointer('pointerup', { timeStamp: 400 });
  assert.deepEqual(s.selected, [first]);
  assert.deepEqual(s.selected, [first, s.tap(1000)]);
});

test('an external reset forgets a finger whose release was never delivered', () => {
  const s = setup();
  s.pointer('pointerdown', { pointerId: 1, timeStamp: 100 });
  s.cancel();
  // A reset can follow a page/scene transition that lost the old pointerup.
  // That stale finger must not make the next gesture look like a pinch.
  s.pointer('pointerdown', { pointerId: 2, timeStamp: 1000 });
  const end = s.pointer('pointerup', { pointerId: 2, timeStamp: 1100 });
  assert.equal(s.selected.length, 1);
  assert.equal(s.selected[0], end);
});

test('pointer listeners are passive so map taps do not block native scrolling', () => {
  class RecordingTarget extends EventTarget {
    listeners: { type: string; options?: AddEventListenerOptions | boolean }[] = [];
    override addEventListener(
      type: string,
      listener: EventListenerOrEventListenerObject | null,
      options?: AddEventListenerOptions | boolean,
    ) {
      this.listeners.push({ type, options });
      super.addEventListener(type, listener, options);
    }
  }
  const target = new RecordingTarget();
  bindTapSelection(target, { isMapTarget: () => true, select() {}, clear() {} });
  const pointers = target.listeners.filter(listener => listener.type.startsWith('pointer'));
  assert.ok(pointers.length > 0);
  for (const { type, options } of pointers) {
    assert.equal(typeof options === 'object' && options.passive, true, type);
  }
});
