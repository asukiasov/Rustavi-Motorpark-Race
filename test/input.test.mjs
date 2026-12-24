import test from 'node:test'; import assert from 'node:assert/strict';
test('brake key: free keys only, any choice brakes, boost keeps a key', async () => {
  const on = {}; globalThis.addEventListener = (n, f) => (on[n] ||= []).push(f); const { makeInput, canBrake, keyName } = await import('../src/input.js');
  Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true });
  for (const k of ['ArrowUp', 'KeyW', 'KeyC', 'Escape', 'ControlLeft', 'MetaLeft', '']) assert(!canBrake(k), k); for (const k of ['KeyS', 'Space', 'ShiftLeft', 'KeyJ', 'Numpad0', 'Enter']) assert(canBrake(k), k);
  assert.deepEqual(['KeyJ', 'ShiftLeft', 'Space', 'Numpad0', 'BracketLeft'].map(keyName), ['J', 'Left Shift', 'Space', 'Numpad 0', '[']);
  const cfg = { bite: 2, sens: 3, rumble: 0, brakeKey: 'Space' }, I = makeInput(cfg), key = (t, code) => on[t].forEach(f => f({ code, repeat: false, preventDefault() {} })), hold = () => { for (let i = 0; i < 30; i++) I.poll(1 / 60, 50); return [I.brake, I.boost]; };
  key('keydown', 'Space'); assert.deepEqual(hold(), [1, false]); key('keyup', 'Space'); assert.deepEqual(hold(), [0, false]);
  key('keydown', 'ShiftLeft'); assert.deepEqual(hold(), [0, true]); key('keyup', 'ShiftLeft'); key('keydown', 'ArrowDown'); assert.equal(hold()[0], 1); key('keyup', 'ArrowDown');
  cfg.brakeKey = 'KeyJ'; key('keydown', 'KeyS'); assert.equal(hold()[0], 0); key('keyup', 'KeyS'); key('keydown', 'KeyJ'); assert.equal(hold()[0], 1);
});
test('touch: thumb steers, pedals press, buttons fire once, a menu lets everything go', async () => {
  globalThis.addEventListener = (n, f) => {}; const { makeInput } = await import('../src/input.js'); Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true });
  const I = makeInput({ bite: 2, sens: 3, rumble: 0, brakeKey: 'KeyS' }); I.device = 'touch'; I.releaseTouch = () => { I.touch.steer = 0; I.touch.gas = I.touch.brake = false; };
  I.touch.steer = 1; I.touch.gas = true; for (let i = 0; i < 30; i++) I.poll(1 / 60, 50); assert.deepEqual([I.steer, I.throttle, I.brake], [1, 1, 0]);
  I.taps.add('camera'); assert(I.poll(1 / 60, 50).ev.has('camera')); assert(!I.poll(1 / 60, 50).ev.has('camera'));
  I.menu = true; for (let i = 0; i < 30; i++) I.poll(1 / 60, 50); assert.deepEqual([I.steer, I.throttle], [0, 0]);
});
