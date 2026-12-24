// Lays the flat world over the terrain: every vertex is raised by the height of the ground below it.
// Mirrored geometry is raised by the same amount, so wet-road reflections stay right on a slope.
import * as THREE from 'three'; import { GRID as G } from '../terrain.js';
const tex = new THREE.DataTexture(G.Z, G.W, G.H, THREE.RedFormat, THREE.FloatType); tex.needsUpdate = true;
export const tH = { value: tex };
export const HT = `uniform highp sampler2D tH;
float HT(vec2 w){vec2 p=clamp((vec2(w.x,-w.y)-vec2(${G.X0}.,${G.Y0}.))/${G.step.toFixed(1)},vec2(0.),vec2(${G.W - 1.001},${G.H - 1.001}));ivec2 i=ivec2(p);vec2 f=p-vec2(i);
return mix(mix(texelFetch(tH,i,0).r,texelFetch(tH,i+ivec2(1,0),0).r,f.x),mix(texelFetch(tH,i+ivec2(0,1),0).r,texelFetch(tH,i+ivec2(1,1),0).r,f.x),f.y);}
`;
const LIFT = `vec4 mvPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
mvPosition=instanceMatrix*mvPosition;
#endif
mvPosition=modelMatrix*mvPosition;mvPosition.y+=HT(mvPosition.xz);mvPosition=viewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;`;
const RISE = 1.1 * G.Z.reduce((m, z) => Math.max(m, Math.abs(z)), 0);
// three's own materials; the game's shaders call HT themselves. Objects marked `flat` stay as they are.
export function bend(root) {
  const mats = new Set(), geos = new Set(), walk = o => { if (o.userData.flat) return; if (o.geometry && o.material) { for (const m of [o.material].flat()) if (!m.isShaderMaterial) mats.add(m); if (o.frustumCulled) geos.add(o.geometry); } o.children.forEach(walk); }; walk(root);
  for (const g of geos) { if (!g.boundingSphere) g.computeBoundingSphere(); g.boundingSphere.radius += RISE; }
  for (const m of mats) { const own = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (sh, r) => { own.call(m, sh, r); sh.uniforms.tH = tH; sh.vertexShader = HT + sh.vertexShader.replace('#include <project_vertex>', LIFT); }; m.customProgramCacheKey = () => 'bend' + key; m.needsUpdate = true; }
}
