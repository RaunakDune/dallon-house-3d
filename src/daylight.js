// How much daylight reaches each part of the house. It is worked out once from the windows and outside doors, on a grid seen from
// above, and stored in a small texture: one channel for each way a wall can face. Every lit material reads it for its fill light.
import * as T from 'three';
import { PX, CX, CY, wx, wz, STAIR, PIT } from './plan.js';
const CELL = .2, FINE = .1, PAD = .8, u = { dayMap: { value: null }, dayBox: { value: new T.Vector4() }, dayOn: { value: 0 }, dayY: { value: 0 } };
export const daylight = (on, d) => { u.dayOn.value = on ? 1 : 0; if (d) { u.dayMap.value = d.map; u.dayBox.value.copy(d.box); u.dayY.value = d.y; } };

const gl = v => v.toFixed(3);
T.MeshStandardMaterial.prototype.onBeforeCompile = s => {
  Object.assign(s.uniforms, u);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot;').replace('#include <project_vertex>', '#include <project_vertex>\nvSpot = (modelMatrix * vec4(transformed, 1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot; uniform sampler2D dayMap; uniform vec4 dayBox; uniform float dayOn; uniform float dayY;')
    // the lamp by the outside basement steps casts no shadows, so it would shine through the wall behind it. It lights only what is outdoors
    .replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('getPointLightInfo( pointLight, geometryPosition, directLight );', `$&
      if (pointLight.decay < 1.55 && vSpot.x < ${gl(PIT.x0 - .012)}) { directLight.color = vec3(0.); directLight.visible = false; }`))
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    if (dayOn > .5 && vSpot.y - dayY < 2.505) {
      vec3 n = inverseTransformDirection(normal, viewMatrix), q = n * n; // sample a little way in front of the surface
      vec4 d = texture2D(dayMap, (vSpot.xz + n.xz * .3 - dayBox.xy) / dayBox.zw) * 1.25;
      float side = q.x * (n.x > 0. ? d.r : d.g) + q.z * (n.z > 0. ? d.b : d.a), all = dot(d, vec4(.25)), y = max(vSpot.y - dayY, 0.);
      float outside = step(max(max(abs(d.r - 1.), abs(d.g - 1.)), max(abs(d.b - 1.), abs(d.a - 1.))), .004); // outdoors is exactly 1
      float corner = 1. - (q.x + q.z) * (.13 * exp(-y * 5.) + .15 * exp(-(2.5 - y) * 3.5));
      reflectedLight.indirectDiffuse *= mix(vec3(1., .968, .915) * (side + q.y * all) * corner * .95, vec3(1.), outside);
    }
    // the stairwell down to the basement is a dim place: less light from the rooms around it, and less again further down
    if (dayY > -1. && vSpot.x > ${gl(STAIR.x0 - .012)} && vSpot.x < ${gl(STAIR.x1 + .012)} && vSpot.z > ${gl((wz(1276) - CY) / PX - .012)} && vSpot.z < ${gl(STAIR.edge + .001)}) reflectedLight.indirectDiffuse *= mix(.16, .5, smoothstep(-1.6, 1.4, vSpot.y));`);
};

// in steps, so the basement can do it a little at a time
export const buildDaylight = (...a) => { const g = daylightSteps(...a); let r; do r = g.next(); while (!r.done); return r.value; };
export function* daylightSteps(walls, solid, diag, floor = 0, dark = .2) {
  const x0 = (wx(13) - CX) / PX - PAD, z0 = (wz(13) - CY) / PX - PAD, w = (wx(2163) - wx(13)) / PX + PAD * 2, h = (wz(2581) - wz(13)) / PX + PAD * 2, NX = Math.ceil(w / CELL), NZ = Math.ceil(h / CELL), FX = Math.ceil(w / FINE) + 2, FZ = Math.ceil(h / FINE) + 2;
  const m = p => (p - CX) / PX, n = p => (p - CY) / PX, block = new Uint8Array(FX * FZ), lamps = [];
  for (const [a, b, c, d] of solid) for (let j = 0; j < FZ; j++) for (let i = 0; i < FX; i++) { const x = x0 + (i + .5) * FINE, z = z0 + (j + .5) * FINE; if (x > m(a) - .03 && x < m(b) + .03 && z > n(c) - .03 && z < n(d) + .03) block[j * FX + i] = 1; }
  for (const [ax, az, bx, bz] of diag) { const L = Math.hypot(bx - ax, bz - az); for (let t = 0; t <= L; t += .04) for (const o of [-.06, 0, .06]) { const s = t / L, x = ax + (bx - ax) * s - (bz - az) / L * o, z = az + (bz - az) * s + (bx - ax) / L * o; block[Math.floor((z - z0) / FINE) * FX + Math.floor((x - x0) / FINE)] = 1; } }
  // four points on the inner face of every opening to the outside
  for (const [a, b, c, d, dir, ops, out = []] of walls) if (out.length) for (const o of ops) for (let i = 0; i < 4; i++) {
    const s = out[0], at = o.a + (o.b - o.a) * (i + .5) / 4, size = (o.b - o.a) / PX / 4 * (o.t === 'd' ? 1.5 : o.big ? 1.24 : o.small ? .9 : 1.08);
    lamps.push(dir === 'x' ? { x: m(at), z: s === '+z' ? n(c) - .06 : n(d) + .06, nx: 0, nz: s === '+z' ? -1 : 1, size } : { x: s === '+x' ? m(a) - .06 : m(b) + .06, z: n(at), nx: s === '+x' ? -1 : 1, nz: 0, size });
  }
  const free = (x, z) => !block[Math.floor((z - z0) / FINE) * FX + Math.floor((x - x0) / FINE)], N = NX * NZ, E = new Float32Array(N * 4), kind = new Uint8Array(N); // 0 outside, 1 room, 2 wall
  const ix = [m(wx(62)), m(wx(2126)), n(wz(62)), n(wz(2549))];
  for (let j = 0; j < NZ; j++) { yield; for (let i = 0; i < NX; i++) {
    const k = j * NX + i, x = x0 + (i + .5) * CELL, z = z0 + (j + .5) * CELL; if (x < ix[0] - .14 || x > ix[1] + .14 || z < ix[2] - .14 || z > ix[3] + .14) continue;
    if (x < ix[0] || x > ix[1] || z < ix[2] || z > ix[3] || !free(x, z)) { kind[k] = 2; continue; } kind[k] = 1;
    for (const l of lamps) { const dx = l.x - x, dz = l.z - z, r = Math.hypot(dx, dz) || .01, face = -(dx * l.nx + dz * l.nz) / r; if (face <= 0) continue; let ok = true; for (let t = .1; t < r; t += .08) if (!free(x + dx / r * t, z + dz / r * t)) { ok = false; break; } if (!ok) continue;
      const e = face * l.size / (r * r + .35); E[k * 4] += e * Math.max(0, dx / r); E[k * 4 + 1] += e * Math.max(0, -dx / r); E[k * 4 + 2] += e * Math.max(0, dz / r); E[k * 4 + 3] += e * Math.max(0, -dz / r); }
  } }
  // light bounced around the rooms and through the doorways
  let a = new Float32Array(N), b = new Float32Array(N); const src = a.map((_, k) => E[k * 4] + E[k * 4 + 1] + E[k * 4 + 2] + E[k * 4 + 3]);
  for (let t = 0; t < 260; t++) { if (t % 12 === 0) yield; for (let k = 0; k < N; k++) if (kind[k] === 1) { let s = 0; for (const o of [k - 1, k + 1, k - NX, k + NX]) s += kind[o] === 1 ? a[o] : a[k]; b[k] = src[k] * .006 + s * .25 * .994; } [a, b] = [b, a]; }
  const px = new Uint8Array(N * 4), val = new Float32Array(N * 4);
  for (let k = 0; k < N * 4; k++) { const q = k >> 2; val[k] = kind[q] ? dark + (.98 - dark) * (1 - Math.exp(-(E[k] * 1.15 + a[q] * .8))) : 1; }
  for (let k = 0; k < N; k++) if (kind[k] === 2) for (let c = 0; c < 4; c++) { let s = 0, t = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const o = k + y * NX + x; if (kind[o] === 1) { s += val[o * 4 + c]; t++; } } val[k * 4 + c] = t ? s / t : .5; }
  for (let k = 0; k < N * 4; k++) px[k] = Math.round(val[k] / 1.25 * 255);
  const map = new T.DataTexture(px, NX, NZ); map.magFilter = map.minFilter = T.LinearFilter; map.needsUpdate = true;
  return { map, val, NX, NZ, y: floor, box: new T.Vector4(x0, z0, NX * CELL, NZ * CELL) };
}

// The same kind of map for rooms without windows: pools of light around the lamps and dim corners further off.
// zones: [left, right, back, front, how light it is away from the lamps, then lamps as [x, z, strength, reach]...]
export function dimMap(zones, floor) {
  const x0 = (wx(13) - CX) / PX - PAD, z0 = (wz(13) - CY) / PX - PAD, w = (wx(2163) - wx(13)) / PX + PAD * 2, h = (wz(2581) - wz(13)) / PX + PAD * 2, NX = Math.ceil(w / CELL), NZ = Math.ceil(h / CELL), px = new Uint8Array(NX * NZ * 4);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = x0 + (i + .5) * CELL, z = z0 + (j + .5) * CELL; let best = null, near = 9;
    for (const q of zones) { const d = Math.hypot(Math.max(q[0] - x, 0, x - q[1]), Math.max(q[2] - z, 0, z - q[3])); if (d < near) { near = d; best = q; } }
    let v = best[4]; for (const [a, b, k, r] of best.slice(5)) v += k * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (r * r)); px.fill(Math.round(Math.min(.98, v) / 1.25 * 255), (j * NX + i) * 4, (j * NX + i) * 4 + 4); }
  const map = new T.DataTexture(px, NX, NZ); map.magFilter = map.minFilter = T.LinearFilter; map.needsUpdate = true; return { map, y: floor, box: new T.Vector4(x0, z0, NX * CELL, NZ * CELL) };
}
