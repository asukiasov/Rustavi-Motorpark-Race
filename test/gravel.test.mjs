import test from 'node:test'; import assert from 'node:assert/strict'; import * as P from '../src/physics.js'; import { makeTrack } from '../src/track.js';
test('a car standing in a gravel trap can always drive out, even in heavy rain', () => {
  const T = makeTrack(); T.setWet(1); let tried = 0;
  for (let s = 0; s < T.length; s += 150) for (const q of [1, -1]) { const c = P.makeCar(); P.placeCar(c, T, s, q * 16, 0); if (T.gravel[q > 0 ? 0 : 1][c.i] < .9) continue; tried++; c.assist = { tc: 1, abs: 1, steer: 1, auto: true, brk: 1 }; c.ctl.throttle = .8; let top = 0; for (let i = 0; i < 6 / P.DT && top < 4; i++) { P.stepCar(c, T); top = Math.max(top, c.speed); } assert(top >= 4, `stuck at ${s} m, side ${q}: ${top.toFixed(2)} m/s`); }
  assert(tried > 5);
});
