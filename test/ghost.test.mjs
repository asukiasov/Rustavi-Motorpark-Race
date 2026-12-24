import test from 'node:test'; import assert from 'node:assert/strict'; import { makeTrace, placeAt, timeAt } from '../src/ghost.js';
test('a recorded lap plays back, and gaps against it have the right sign', () => {
  const r = makeTrace(1000); for (let t = 0; t <= 20; t += 1 / 60) r.add(t, t * 50, t * 50, 0, 0); const g = r.done(20); assert(g); assert(Math.abs(timeAt(g, 500) - 10) < .05); assert(Math.abs(placeAt(g, 10).x - 500) < 3); assert.equal(placeAt(g, 21), null); assert(9 - timeAt(g, 500) < 0);
});
test('a lap with a missing piece is not kept', () => { const r = makeTrace(1000); r.add(1, 10, 0, 0, 0); r.add(9, 600, 0, 0, 0); assert.equal(r.done(20), null); const s = makeTrace(1000); s.add(1, 10, 0, 0, 0); assert.equal(s.done(20), null); });
