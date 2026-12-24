// Track geometry. Pure maths, shared by physics, AI and rendering.
// Ground plane is (x, y); left of travel is +d.
// Rustavi International Motorpark: the centreline and buildings are in rustavi.js.
import { slope } from './terrain.js';
import { CENTRE, START, BUILDINGS } from './rustavi.js';
export const HALF_WIDTH = 6.5, KERB = 1.3, STEP = 2;
const mod = (a, n) => ((a % n) + n) % n;

function resample(pts, step) {
  const L = [0];
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const total = L[pts.length], n = Math.round(total / step), out = []; let j = 0;
  for (let i = 0; i < n; i++) {
    const s = i * total / n; while (L[j + 1] < s) j++;
    const t = (s - L[j]) / (L[j + 1] - L[j]), a = pts[j], b = pts[(j + 1) % pts.length];
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return { pts: out, total };
}

function shape(CONTROL) {
  const raw = [], m = CONTROL.length;
  for (let i = 0; i < m; i++) { // cardinal spline with chord-scaled tangents: survey points are unevenly spaced
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map(k => CONTROL[mod(i + k, m)]), D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), d0 = D(p0, p1), d1 = D(p1, p2), d2 = D(p2, p3);
    const t1 = [0, 1].map(a => ((p1[a] - p0[a]) / d0 * d1 + (p2[a] - p1[a]) / d1 * d0) / (d0 + d1) * d1), t2 = [0, 1].map(a => ((p2[a] - p1[a]) / d1 * d2 + (p3[a] - p2[a]) / d2 * d1) / (d1 + d2) * d1);
    for (let k = 0; k < 40; k++) { const t = k / 40, u = t * t, w = u * t; raw.push([0, 1].map(a => p1[a] * (2 * w - 3 * u + 1) + t1[a] * (w - 2 * u + t) + p2[a] * (3 * u - 2 * w) + t2[a] * (w - u))); }
  }
  let r = resample(raw, STEP);
  for (let q = 0; q < 30; q++) r.pts = r.pts.map((p, i) => { const a = r.pts[mod(i - 1, r.pts.length)], b = r.pts[(i + 1) % r.pts.length]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; });
  r = resample(r.pts, STEP); return resample(r.pts, STEP);
}

export function makeTrack() {
  const r = shape(CENTRE);
  const n = r.pts.length, length = r.total, ds = length / n;
  const X = new Float64Array(n), Y = new Float64Array(n), TX = new Float64Array(n), TY = new Float64Array(n), K = new Float64Array(n);
  r.pts.forEach((p, i) => { X[i] = p[0]; Y[i] = p[1]; });
  for (let i = 0; i < n; i++) { const a = mod(i - 1, n), b = (i + 1) % n, dx = X[b] - X[a], dy = Y[b] - Y[a], l = Math.hypot(dx, dy); TX[i] = dx / l; TY[i] = dy / l; }
  for (let i = 0; i < n; i++) { const a = mod(i - 2, n), b = (i + 2) % n; K[i] = (TX[a] * TY[b] - TY[a] * TX[b]) / (4 * ds); }
  const T = { n, length, ds, X, Y, TX, TY, K, wet: 1, grip: 1, slope };
  // 0 = dry, 1 = soaked. Dry asphalt holds about 30% better.
  T.setWet = w => { T.wet = w; T.grip = 1 + .3 * (1 - w); };
  // start line on the main straight
  const near = (x, y) => { let k = 0, e = 1e9; for (let i = 0; i < n; i++) { const d = (X[i] - x) ** 2 + (Y[i] - y) ** 2; if (d < e) { e = d; k = i; } } return k; };
  const si = near(...START);
  T.startS = si * ds;
  // walls: wide grass verges, gravel traps outside the corners, a pit wall on the left of the main straight. wall[0] is the left side.
  T.street = new Uint8Array(n); const pit0 = near(-228, 185), pit1 = near(5, -68), inPit = i => mod(i - pit0, n) < mod(pit1 - pit0, n);
  const gap = (x, y) => { let m = 1e9; for (const b of BUILDINGS) for (let k = 1; k < b.length; k += 2) { const e = k + 2 < b.length ? k + 2 : 1, dx = b[e] - b[k], dy = b[e + 1] - b[k + 1], t = Math.max(0, Math.min(1, ((x - b[k]) * dx + (y - b[k + 1]) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(x - b[k] - t * dx, y - b[k + 1] - t * dy)); } return m; };
  // how much of a corner's run-off is gravel, 0 to 1, on each side: from just before the bend to a little past it
  T.gravel = [1, -1].map(q => { const g = Float64Array.from({ length: n }, (_, i) => { if (inPit(i) && q > 0) return 0; for (let j = -22; j <= 14; j++) if (-K[mod(i + j, n)] * q > .0075) return 1; return 0; }); let u = g; for (let p = 0; p < 12; p++) u = u.map((v, i) => (u[mod(i - 1, n)] + 2 * v + u[(i + 1) % n]) / 4); return u; });
  T.wall = [1, -1].map((q, side) => {
    const w = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      let v = 18 + 14 * T.gravel[side][i]; if (inPit(i)) v = q > 0 ? 9.6 : 15; v = Math.min(v, gap(X[i], Y[i]) - 6);
      for (let j = -8; j <= 8; j++) { const k = K[mod(i + j, n)] * q; if (k > 0) v = Math.min(v, .74 / k); }
      for (let j = 0; j < n; j += 3) { const a = Math.abs(mod(j - i + n / 2, n) - n / 2); if (a < 45) continue; const dx = X[j] - X[i], dy = Y[j] - Y[i], l = -dx * TY[i] + dy * TX[i]; if (l * q > 0) v = Math.min(v, Math.hypot(dx, dy) / 2 - 1.4); }
      w[i] = Math.max(8.7, v);
    }
    let u = w.map((_, i) => { let m = 99; for (let j = -7; j <= 7; j++) m = Math.min(m, w[mod(i + j, n)]); return m; });
    for (let p = 0; p < 30; p++) u = u.map((v, i) => (u[mod(i - 1, n)] + 2 * v + u[(i + 1) % n]) / 4); return u;
  });
  T.edge = (s, q) => { const f = mod(s, length) / ds, i = Math.floor(f) % n, w = T.wall[q > 0 ? 0 : 1]; return w[i] + (w[(i + 1) % n] - w[i]) * (f - Math.floor(f)); };
  // kerbs only where the road bends
  T.kerb = Float64Array.from({ length: n }, (_, i) => { let k = 0; for (let j = -10; j <= 10; j++) k = Math.max(k, Math.abs(K[mod(i + j, n)])); return Math.max(0, Math.min(1, (k - .004) / .003)); });
  T.at = (s, d = 0) => {
    const f = mod(s, length) / ds, i = Math.floor(f) % n, j = (i + 1) % n, t = f - Math.floor(f);
    const tx = TX[i] + (TX[j] - TX[i]) * t, ty = TY[i] + (TY[j] - TY[i]) * t;
    return { x: X[i] + (X[j] - X[i]) * t - ty * d, y: Y[i] + (Y[j] - Y[i]) * t + tx * d, tx, ty, h: Math.atan2(ty, tx) };
  };
  T.project = (x, y, hint = -1) => {
    let bi = 0, bd = 1e18;
    const test = i => { const e = (x - X[i]) ** 2 + (y - Y[i]) ** 2; if (e < bd) { bd = e; bi = i; } };
    if (hint < 0) for (let i = 0; i < n; i++) test(i); else for (let k = -12; k <= 12; k++) test(mod(hint + k, n));
    const dx = x - X[bi], dy = y - Y[bi];
    return { i: bi, s: mod(bi * ds + dx * TX[bi] + dy * TY[bi], length), d: -dx * TY[bi] + dy * TX[bi] };
  };
  // standing water: [distance after start line, length, lateral centre, width]
  T.puddles = [[103, 60, -4, 3], [517, 60, 4, 3], [797, 50, -4, 3], [1248, 70, 4, 3.2], [1669, 60, -3.8, 3], [2060, 70, 4, 3], [2422, 55, -4, 3], [2880, 50, 3.6, 3.2], [3241, 60, -3.6, 3], [3618, 55, 3.6, 3.2]].map(([s, l, d, w]) => ({ s: mod(s + T.startS, length), l, d, w }));
  T.water = (s, d) => {
    let w = .22;
    for (const p of T.puddles) { let e = mod(s - p.s + length / 2, length) - length / 2; e /= p.l / 2; const f = (d - p.d) / (p.w / 2); w += .78 * Math.exp(-(e * e) * 1.2 - f * f * .9); }
    return Math.min(1, w);
  };
  // minimum-curvature racing line, coarse to fine
  const o = new Float64Array(n), lim = HALF_WIDTH - 1.35;
  for (const k of [40, 24, 14, 8, 4, 2, 1]) for (let q = 0; q < 260; q++) for (let i = 0; i < n; i++) {
    const a = mod(i - k, n), b = (i + k) % n;
    const mx = (X[a] - TY[a] * o[a] + X[b] - TY[b] * o[b]) / 2, my = (Y[a] + TX[a] * o[a] + Y[b] + TX[b] * o[b]) / 2;
    const want = -(mx - X[i]) * TY[i] + (my - Y[i]) * TX[i];
    o[i] = Math.max(-lim, Math.min(lim, o[i] + (want - o[i]) * .6));
  }
  T.line = o; const LK = new Float64Array(n);
  const px = i => X[i] - TY[i] * o[i], py = i => Y[i] + TX[i] * o[i];
  for (let i = 0; i < n; i++) {
    const a = mod(i - 4, n), b = (i + 4) % n, ax = px(i) - px(a), ay = py(i) - py(a), bx = px(b) - px(i), by = py(b) - py(i);
    LK[i] = 2 * (ax * by - ay * bx) / (Math.hypot(ax, ay) * Math.hypot(bx, by) * Math.hypot(ax + bx, ay + by));
  }
  T.lineK = LK;
  T.lineAt = s => { const f = mod(s, length) / ds, i = Math.floor(f) % n, t = f - Math.floor(f); return o[i] + (o[(i + 1) % n] - o[i]) * t; };
  T.speedProfile = (grip) => {
    const v = new Float64Array(n), mu = 1.32 * grip, kd = .5 * 1.2 * 4.0 / 800, cd = .5 * 1.2 * 1.3 / 800;
    for (let i = 0; i < n; i++) { const den = Math.abs(LK[i]) - mu * kd; v[i] = den > 0 ? Math.min(95, Math.sqrt(mu * 9.81 / den)) : 95; }
    const left = (i, u) => { const g = mu * (9.81 + kd * u * u), l = u * u * Math.abs(LK[i]); return Math.sqrt(Math.max(.05 * g * g, g * g - l * l)); };
    for (let q = 0; q < 2; q++) for (let i = n - 1; i >= 0; i--) { const u = v[(i + 1) % n]; v[i] = Math.min(v[i], Math.sqrt(u * u + 2 * ds * (left(i, u) * .86 + cd * u * u))); }
    return v;
  };
  return T;
}
export { mod };
