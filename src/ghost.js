// Your best lap, kept as time and position every 5 m: a see-through car to chase, and the live gap to it.
import * as THREE from 'three';
const STEP = 5, KEY = 'rustavi-ghost-';
const load = k => { try { const g = JSON.parse(localStorage.getItem(KEY + k)); return g?.p?.length > 40 && g.t > 0 ? g : null; } catch { return null; } };
// a lap in progress: call add() with the distance from the line; done() gives the trace if no part of it is missing
export function makeTrace(length) {
  const n = Math.floor(length / STEP), p = []; let broken = false;
  return { add(t, d, x, y, h) { if (d < 0) return; const k = Math.floor(d / STEP); if (k - p.length > 6) broken = true; while (p.length <= k && p.length < n) p.push([+t.toFixed(3), +x.toFixed(2), +y.toFixed(2), +h.toFixed(3)]); }, done: t => broken || p.length < n - 2 ? null : { t, p }, get size() { return p.length; } };
}
// when the ghost passed the point d metres into the lap
export function timeAt(g, d) { const f = Math.max(0, d / STEP), i = Math.min(g.p.length - 1, Math.floor(f)), a = g.p[i], b = g.p[i + 1] || [g.t]; return a[0] + (b[0] - a[0]) * Math.min(1, f - i); }
// where it is t seconds into the lap
export function placeAt(g, t) { let lo = 0, hi = g.p.length - 1; if (t >= g.t) return null; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (g.p[m][0] <= t) lo = m; else hi = m - 1; } const a = g.p[lo], b = g.p[lo + 1]; if (!b) return { x: a[1], y: a[2], h: a[3] }; const u = Math.max(0, Math.min(1, (t - a[0]) / Math.max(1e-3, b[0] - a[0]))), dh = Math.atan2(Math.sin(b[3] - a[3]), Math.cos(b[3] - a[3])); return { x: a[1] + (b[1] - a[1]) * u, y: a[2] + (b[2] - a[2]) * u, h: a[3] + dh * u }; }

export function makeGhost(model, T) {
  const mesh = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0x59b7ff, transparent: true, opacity: .16, depthWrite: false, blending: THREE.AdditiveBlending });
  model.updateMatrixWorld(true); const inv = model.matrixWorld.clone().invert(); model.traverse(o => { if (!o.isMesh || !['paint', 'carbon'].includes(o.name) && !o.geometry.type.includes('Lathe')) return; const m = new THREE.Mesh(o.geometry, mat); m.matrixAutoUpdate = false; m.matrix.multiplyMatrices(inv, o.matrixWorld); mesh.add(m); }); mesh.visible = false;
  let kind = '', best = null, trace = makeTrace(T.length), now = null; const G = { mesh, gap: null };
  G.start = k => { kind = k; best = load(k); trace = makeTrace(T.length); now = null; G.gap = null; };
  G.record = (R, c) => { if (!c.lapStart0) return; const t = R.t - c.lapStart, d = c.dist - c.lapT.length * T.length; trace.add(t, d, c.x, c.y, c.h); now = t; G.gap = best && d > 20 ? t - timeAt(best, d) : null; };
  G.lap = t => { const g = trace.done(t); trace = makeTrace(T.length); if (g && (!best || t < best.t)) { best = g; try { localStorage.setItem(KEY + kind, JSON.stringify(g)); } catch {} } };
  G.show = (on, me) => { const q = on && best && now !== null ? placeAt(best, now) : null; mesh.visible = !!q; if (q) { mesh.position.set(q.x, 0, -q.y); mesh.rotation.y = q.h; mat.opacity = .03 + .15 * Math.max(0, Math.min(1, (Math.hypot(q.x - me.x, q.y - me.y) - 3) / 9)); } };
  return G;
}
