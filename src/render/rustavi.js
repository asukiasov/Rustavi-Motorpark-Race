// The land around the circuit: pit building, Svan towers, car market, town. Positions follow OpenStreetMap (c) OpenStreetMap contributors, ODbL.
// Map metres (x east, y north) become three.js (x, 0, -y).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as TX from './tex.js'; import { mod } from '../track.js'; import { AISLES, BRIDGE, BUILDINGS, TURNS } from '../rustavi.js';
import { SKY } from './sky.js'; import { makeTrees, weatherWall } from './scans.js';
const rnd = TX.rnd;
const pts = a => { const p = []; for (let i = 0; i < a.length; i += 2) p.push([a[i], a[i + 1]]); return p; };
const segD = (x, y, [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - t * dx, y - ay - t * dy); };
export const footprints = BUILDINGS.map(([, ...p]) => pts(p));
// metres from a point to a building's outline, 0 inside it
export const outside = (f, x, y) => { let m = 1e9, inside = false; for (let i = 0, j = f.length - 1; i < f.length; j = i++) { m = Math.min(m, segD(x, y, f[j], f[i])); if ((f[i][1] > y) !== (f[j][1] > y) && x < (f[j][0] - f[i][0]) * (y - f[i][1]) / (f[j][1] - f[i][1]) + f[i][0]) inside = !inside; } return inside ? 0 : m; };

export function makeRustavi(T, refl, lampOf) {
  const basic = o => new THREE.MeshBasicMaterial(o), std = o => new THREE.MeshStandardMaterial(o), add = (g, m) => { const o = new THREE.Mesh(g, m); refl.add(o); return o; };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), v3 = (x, y, z) => new THREE.Vector3(x, y, z), one = v3(1, 1, 1), C = new THREE.Color();
  const inst = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; refl.add(o); return o; };
  const flat = gs => gs.map(g => g.index ? g.toNonIndexed() : g);
  // how far a point is from the nearest wall of the circuit
  const clear = (x, y) => { let m = 1e9; for (let i = 0; i < T.n; i += 4) { const dx = x - T.X[i], dy = y - T.Y[i], q = -dx * T.TY[i] + dy * T.TX[i] > 0 ? 0 : 1; m = Math.min(m, Math.hypot(dx, dy) - T.wall[q][i]); } return m; };

  // --- buildings: the mapped outline raised to its number of floors, with lit windows
  const PAL = [[1, 1, 1], [1.05, .96, .84], [.9, .97, 1.08], [1.02, 1, .92]], p = [], uv = [], col = [];
  const vert = (x, y, z, u, v, c) => { p.push(x, y, -z); uv.push(u, v); col.push(...c); };
  BUILDINGS.forEach(([floors], b) => { const f = footprints[b], h = floors * 3.1 + 1, tint = PAL[Math.floor(rnd() * 4)], U = Math.floor(rnd() * 16) / 16, V = floors > 3 ? 0 : .5, dark = tint.map(v => v * (SKY.day ? .5 : .1));
    f.forEach((a, i) => { const e = f[(i + 1) % f.length], u1 = U + Math.max(1, Math.round(Math.hypot(e[0] - a[0], e[1] - a[1]) / 3.6)) / 16, v1 = V + floors / 16; for (const [q, y, u, v] of [[a, 0, U, V], [e, 0, u1, V], [e, h, u1, v1], [a, 0, U, V], [e, h, u1, v1], [a, h, U, v1]]) vert(q[0], y, q[1], u, v, tint); });
    for (const t of THREE.ShapeUtils.triangulateShape(f.map(q => new THREE.Vector2(...q)), [])) for (const k of t) vert(f[k][0], h, f[k][1], .001, .001, dark); });
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); bg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); bg.computeVertexNormals();
  add(bg, weatherWall(basic({ map: TX.facade(SKY.day), vertexColors: true, side: THREE.DoubleSide, userData: { day: 1.5 } }), SKY.day ? 0 : 1.3));

  // --- pit lane and pit building: 220 m of garages, lounges above, a covered stand on the roof
  const ps = T.project(-109, 52.5).s, HALF = 111, F = 30, N = 22, bay = 2 * HALF / N, face = [], hull = [], roof = [], glass = [], steel = [], seats = [];
  { const P = [], c = [], ix = [], n = Math.round((2 * HALF + 90) / T.ds); for (let k = 0; k <= n; k++) { const s = ps - HALF - 45 + k * T.ds, L = .25 + 1.1 * lampOf(s); for (const d of [T.edge(s, 1) + .2, F + .5]) { const q = T.at(s, d); P.push(q.x, -.02, -q.y); c.push(.075 * L, .076 * L, .078 * L); } if (k < n) ix.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); add(g, basic({ vertexColors: true, side: THREE.DoubleSide })); }
  const place = (g, s, d, y) => { const q = T.at(ps + s, d); g.rotateY(q.h); g.translate(q.x, y, -q.y); return g; }, box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  for (let i = 0; i < N; i++) { const s = (i - (N - 1) / 2) * bay, f = new THREE.PlaneGeometry(bay, 9.4), u = f.attributes.uv; for (let k = 0; k < 4; k++) u.setX(k, (Math.floor(i / 2) + (i % 2 + u.getX(k)) / 2) / 11); face.push(place(f, s, F, 4.7));
    hull.push(place(box(bay + .1, 9.3, 18), s, F + 9.1, 4.65)); steel.push(place(box(bay + .1, .14, 3), s, F - 1.5, 4.75), place(box(bay + .1, 1, .08), s, F + .1, 9.9));
    if (Math.abs(i - (N - 1) / 2) > 2) { for (let r = 0; r < 6; r++) seats.push(place(box(bay - .8, .5 * (r + 1), .9), s, F + 3 + r * .9, 9.3 + .25 * (r + 1))); roof.push(place(box(bay + .1, .25, 13), s, F + 6.5, 15.2)); steel.push(place(box(.2, 5.8, .2), s, F + 11.5, 12.2)); } }
  // race control in the middle, a floor above the roof stand
  hull.push(place(box(5 * bay, .5, 15), 0, F + 7, 13.2)); glass.push(place(box(5 * bay - 1, 3.6, 13), 0, F + 7, 11.2), place(box(3 * bay, 3.4, 11), 0, F + 7, 15.1)); roof.push(place(box(3 * bay + 3, .4, 14), 0, F + 7, 17));
  add(mergeGeometries(hull), weatherWall(std({ color: 0x555a5e, roughness: .6 }))); add(mergeGeometries(steel), std({ color: 0xd9dcde, roughness: .4 })); add(mergeGeometries(seats), std({ color: 0x8c1a20, roughness: .6, emissive: 0x240507 })); add(mergeGeometries(roof), std({ color: 0xd5dade, roughness: .4, emissive: 0x2a3036 })); add(mergeGeometries(glass), basic({ color: SKY.day ? 0x2a3a48 : 0x43382a })); add(mergeGeometries(face), basic({ map: TX.garages(), color: 0xc8c8c8, side: THREE.DoubleSide, userData: { day: 1.4 } }));

  // --- footbridge to Tribune 3 between two Svan towers: tapering stone, an overhanging crown, a low slate roof
  const stone = [], slate = [], slit = [], [A, B] = BRIDGE, ba = Math.atan2(B[1] - A[1], B[0] - A[0]), bl = Math.hypot(B[0] - A[0], B[1] - A[1]), put = (g, x, y, h) => g.rotateY(ba).translate(x, h, -y), sq = (r1, r0, h) => new THREE.CylinderGeometry(r1 * Math.SQRT2, r0 * Math.SQRT2, h, 4, 1).rotateY(Math.PI / 4).toNonIndexed();
  for (const [x, y] of BRIDGE) { stone.push(put(sq(2.1, 2.7, 15), x, y, 7.5), put(sq(2.65, 2.65, 2.6), x, y, 16.7)); slate.push(put(sq(.1, 3, 1.5), x, y, 18.7));
    for (let e = 0; e < 4; e++) { const a = e * Math.PI / 2, side = (g, lx, r) => put(g.translate(lx, 0, r).rotateY(a), x, y, 0); for (const lx of [-1.8, -.6, .6, 1.8]) stone.push(side(box(.35, .9, .6), lx, 2.3).translate(0, 15.1, 0).toNonIndexed()); for (const lx of [-1.4, 0, 1.4]) slit.push(side(box(.55, 1, .1), lx, 2.64).translate(0, 16.7, 0)); for (const h of [9.5, 12.5]) slit.push(side(box(.35, .9, .1), 0, 2.72 - h * .04).translate(0, h, 0)); } }
  for (const g of stone) g.computeVertexNormals();
  add(mergeGeometries(stone.map(g => { g.deleteAttribute('uv'); return g; })), (m => { const old = m.onBeforeCompile; m.onBeforeCompile = sh => { old(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `vec2 sp=vec2(vWp.x+vWp.z,vWp.y);float cr=floor(sp.y/.42);vec2 st=vec2(fract(sp.x/.9+mod(cr,2.)*.5),fract(sp.y/.42));float jt=smoothstep(.0,.09,st.x)*smoothstep(.0,.16,st.y);${SKY.day ? 'outgoingLight*=mix(.6,1.,jt);' : 'outgoingLight=diffuseColor.rgb*(.3+.9*exp(-vWp.y/9.)+.35*smoothstep(14.,17.,vWp.y))*mix(.45,1.,jt)*vec3(.62,.54,.44);'}\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'svan'; return m; })(weatherWall(std({ color: 0xa3937a, roughness: .9 })))); add(mergeGeometries(slate), std({ color: 0x3b3d42, roughness: .7, side: THREE.DoubleSide, emissive: 0x0c0d0f })); add(mergeGeometries(slit), basic({ color: SKY.day ? 0x0c0b0a : 0x9a6a30 }));
  { const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, parts = [put(box(bl, .45, 3), mx, my, 6.4)]; for (const z of [-1.45, 1.45]) { parts.push(put(box(bl, .1, .1).translate(0, 0, z), mx, my, 7.8)); for (let k = 0; k <= 20; k++) parts.push(put(box(.07, 1.2, .07).translate((k / 20 - .5) * bl, 0, z), mx, my, 7.2)); } add(mergeGeometries(parts), std({ color: 0x8e9499, roughness: .5, emissive: 0x1c1f22 }));
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 72; const g = cv.getContext('2d'); g.fillStyle = '#a81019'; g.fillRect(0, 0, 1024, 72); g.fillStyle = '#fff'; g.font = '900 54px "Titillium Web", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RUSTAVI INTERNATIONAL MOTORPARK', 512, 40, 980); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    for (const z of [1, -1]) { const o = add(new THREE.PlaneGeometry(26, 1.7), basic({ map: t, color: 0xa4a8ac })); o.geometry.rotateY(z > 0 ? 0 : Math.PI).translate(0, 0, z * 1.56); put(o.geometry, mx, my, 6.9); } }

  // --- the car market: rows of parked cars down both sides of its aisles
  const inBox = (x, y, m) => footprints.some(f => outside(f, x, y) < m), lot = [], taken = new Set(), COL = [0xb9bdc0, 0xd8dadb, 0x17191c, 0x3c4146, 0x6d1218, 0x16284a, 0x7d8286, 0x4a4438];
  for (const a of AISLES.map(pts)) for (let i = 1; i < a.length; i++) { const [x0, y0] = a[i - 1], [x1, y1] = a[i], L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L; for (let s = 3; s < L - 3; s += 2.8) for (const q of [1, -1]) { if (rnd() > .78) continue; const x = x0 + ux * s - uy * q * 4.6, y = y0 + uy * s + ux * q * 4.6, key = Math.round(x / 3.6) + ',' + Math.round(y / 3.6); if (taken.has(key) || clear(x, y) < 12 || inBox(x, y, 3)) continue; taken.add(key); lot.push([x, y, Math.atan2(uy, ux) + q * Math.PI / 2]); } }
  const market = inst(mergeGeometries([box(4.4, .75, 1.75).translate(0, .62, 0), box(2.3, .6, 1.5).translate(-.15, 1.28, 0)]), std({ roughness: .3, metalness: .3 }), lot.length); lot.forEach(([x, y, a], i) => { market.setMatrixAt(i, M.compose(v3(x, 0, -y), Q.setFromEuler(E.set(0, a, 0)), one)); market.setColorAt(i, C.setHex(COL[Math.floor(rnd() * COL.length)])); });

  // --- scattered trees on dry grassland, flags on the main straight
  const busy = (x, y) => inBox(x, y, 6) || lot.some(l => Math.abs(l[0] - x) < 6 && Math.abs(l[1] - y) < 6) || BRIDGE.some(b => Math.hypot(b[0] - x, b[1] - y) < 14) || (q => q.d > 0 && q.d < 64 && Math.abs(mod(q.s - ps + T.length / 2, T.length) - T.length / 2) < 165)(T.project(x, y)), tr = [];
  for (let i = 0; i < 6000 && tr.length < 420; i++) { const x = -620 + rnd() * 1300, y = -620 + rnd() * 1350, c = clear(x, y); if (c > 14 && c < 230 && !busy(x, y)) tr.push([x, y, 3.2 + rnd() * 2.6]); }
  const wood = tr.map(([x, y, z]) => { const t = .8 + rnd() * .4; return { x, y, kind: rnd() < .3 ? 0 : 1, size: 1.9 * z * (.85 + rnd() * .3) + 1, yaw: rnd() * 6.283, tint: [t * (1 + rnd() * .2), t, t * (.7 + rnd() * .2)] }; }); let trees = null;
  const fl = []; for (let s = T.startS - 160; s < T.startS + 270; s += 21) fl.push(T.at(s, -(T.edge(s, -1) + 1.1)));
  const waveU = { t: { value: 0 } }, fm = basic({ map: TX.flag(), side: THREE.DoubleSide, color: 0x8f8a8a }); fm.onBeforeCompile = sh => { sh.uniforms.ft = waveU.t; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float ft;varying float fsh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ph=instanceMatrix[3][0]*.7+ft*5.;transformed.z+=sin(position.x*3.4-ph)*.2*position.x;transformed.y-=position.x*position.x*.11;fsh=.62+.38*cos(position.x*3.4-ph+.6)*min(1.,position.x*1.4);'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float fsh;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=fsh;'); };
  const flags = inst(new THREE.PlaneGeometry(1.8, 1.2, 10, 1).translate(.9, 0, 0), fm, fl.length), poles = inst(new THREE.CylinderGeometry(.035, .05, 7, 6).translate(0, 3.5, 0), basic({ color: 0x6d7378 }), fl.length); fl.forEach((q, i) => { flags.setMatrixAt(i, M.compose(v3(q.x, 6.2, -q.y), Q.setFromEuler(E.set(0, .5 + (rnd() - .5) * .3, 0)), one)); poles.setMatrixAt(i, M.compose(v3(q.x, 0, -q.y), Q.identity(), one)); });

  // --- turn numbers on the outside of each corner
  TURNS.forEach(([x, y], i) => { const k = T.project(x, y).i, q = T.K[k] > 0 ? -1 : 1, b = k * T.ds - 26, w = T.at(b, q * (T.edge(b, q) + .5)), o = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.12), basic({ map: TX.sign(i + 1, '#c9141f', '#ffffff'), color: 0xb0b0b0 })); o.add(new THREE.Mesh(o.geometry, basic({ color: 0x1b1e21, side: THREE.BackSide }))); o.position.set(w.x, 2, -w.y); o.rotation.y = w.h - Math.PI / 2; refl.add(o); });

  // --- chimneys of the Rustavi steelworks on the south-east horizon
  const far = new THREE.Group(), tipM = basic({ color: new THREE.Color(5, .2, .15), fog: false }), stackM = basic({ color: SKY.day ? 0x6d747a : 0x1d1c1c, fog: false }); for (const [a, h] of [[-.50, 62], [-.46, 48], [-.44, 70], [-.38, 44], [-.33, 56]]) { const x = Math.cos(a) * 820, z = -Math.sin(a) * 820, o = new THREE.Mesh(new THREE.CylinderGeometry(2, 3.4, h, 10), stackM), t = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), tipM); o.position.set(x, h / 2, z); t.position.set(x, h + 1, z); far.add(o, t); } far.userData.flat = true; refl.add(far);
  return { clear, plant: lamps => { trees = makeTrees(wood, lamps); refl.add(trees); }, get treeU() { return trees.userData.u; }, far, waveU, flags, poles, market, pit: [ps - HALF - 45, ps + HALF + 45] };
}
