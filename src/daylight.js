// How much daylight reaches each part of the house. It is worked out once from the windows and outside doors, on a grid seen from
// above, and stored in a small texture: one channel for each way a wall can face. Every lit material reads it for its fill light.
import * as T from 'three';
import { PX, CX, CY, wx, wz, STAIR, PIT } from './plan.js';
const CELL = .2, FINE = .1, PAD = .8, u = { dayMap: { value: null }, dayBox: { value: new T.Vector4() }, dayOn: { value: 0 }, dayY: { value: 0 }, stairLit: { value: 1 } };
// on: 0 not used, 1 the light in a room by day or in the basement, 2 an evening with some of the lamps off
export const daylight = (on, d, stairs = 1) => { u.dayOn.value = +on; u.stairLit.value = stairs; if (d) { u.dayMap.value = d.map; u.dayBox.value.copy(d.box); u.dayY.value = d.y; } };

const gl = v => v.toFixed(3);
T.MeshStandardMaterial.prototype.onBeforeCompile = s => {
  Object.assign(s.uniforms, u);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot;').replace('#include <project_vertex>', '#include <project_vertex>\nvSpot = (modelMatrix * vec4(transformed, 1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot; uniform sampler2D dayMap; uniform vec4 dayBox; uniform float dayOn; uniform float dayY; uniform float stairLit;')
    // an evening with lamps off: how much of the general light is left here. The map holds 1 where a lamp is on, and never more than .6 where none is
    // the lamp by the outside basement steps casts no shadows, so it would shine through the wall behind it. It lights only what is outdoors
    .replace('#include <lights_fragment_begin>', `vec3 dusk = vec3(1.); float lampLit = 1.; bool wellSpot = dayY > -1. && vSpot.x > ${gl(STAIR.x0 - .012)} && vSpot.x < ${gl(STAIR.x1 + .012)} && vSpot.z > ${gl((wz(1276) - CY) / PX - .012)} && vSpot.z < ${gl(STAIR.edge + .001)};
    if (dayOn > 1.5 && !wellSpot && vSpot.y > -.03 && vSpot.y < 2.505) {
      vec3 n = inverseTransformDirection(normal, viewMatrix), q = n * n; vec4 d = texture2D(dayMap, (vSpot.xz + n.xz * .055 - dayBox.xy) / dayBox.zw) * 1.25; // less than half a wall ahead, or the back of a lamp would look into the next room
      float all = dot(d, vec4(.25)); lampLit = smoothstep(.6, .97, all);
      float corner = 1. - (q.x + q.z) * (.3 * exp(-vSpot.y * 4.) + .5 * exp((vSpot.y - 2.5) * 3.2)) * (1. - lampLit);
      dusk = mix(vec3(.93, 1., 1.06), vec3(1.), lampLit) * (q.x * (n.x > 0. ? d.r : d.g) + q.z * (n.z > 0. ? d.b : d.a) + q.y * all) * corner;
    }
` + T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', `$&
      if (UNROLLED_LOOP_INDEX > 0) directLight.color *= dusk; // the second one has no shadows`).replace('getPointLightInfo( pointLight, geometryPosition, directLight );', `$&
      if (pointLight.decay < 1.55 && vSpot.x < ${gl(PIT.x0 - .012)}) { directLight.color = vec3(0.); directLight.visible = false; }`))
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    reflectedLight.indirectDiffuse *= dusk; reflectedLight.indirectSpecular *= dusk; if (dayOn > 1.5) totalEmissiveRadiance *= wellSpot ? stairLit : normalize(inverseTransformDirection(normal, viewMatrix)).y < -.9 && vSpot.y > 2.45 ? lampLit : 1.;
    if (dayOn > .5 && dayOn < 1.5 && vSpot.y - dayY < 2.505) {
      vec3 n = inverseTransformDirection(normal, viewMatrix), q = n * n; // sample a little way in front of the surface
      vec4 d = texture2D(dayMap, (vSpot.xz + n.xz * .3 - dayBox.xy) / dayBox.zw) * 1.25;
      float side = q.x * (n.x > 0. ? d.r : d.g) + q.z * (n.z > 0. ? d.b : d.a), all = dot(d, vec4(.25)), y = max(vSpot.y - dayY, 0.);
      float outside = step(max(max(abs(d.r - 1.), abs(d.g - 1.)), max(abs(d.b - 1.), abs(d.a - 1.))), .004); // outdoors is exactly 1
      float corner = 1. - (q.x + q.z) * (.13 * exp(-y * 5.) + .15 * exp(-(2.5 - y) * 3.5));
      if (dayY < -1.) { reflectedLight.indirectSpecular *= smoothstep(.1, .3, all); if (n.y < -.9 && y > 2.15) totalEmissiveRadiance *= smoothstep(.22, .34, all); } // metal and ceilings in the basement
      reflectedLight.indirectDiffuse *= mix(vec3(1., .968, .915) * (side + q.y * all) * corner * .95, vec3(1.), outside);
    }
    // the stairwell down to the basement is a dim place: less light from the rooms around it, and less again further down
    if (wellSpot) reflectedLight.indirectDiffuse *= mix(.16, .5, smoothstep(-1.6, 1.4, vSpot.y)) * mix(.4, 1., stairLit);`);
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
  return { map, val, kind, NX, NZ, y: floor, box: new T.Vector4(x0, z0, NX * CELL, NZ * CELL) };
}

// An evening with some of the lamps off. A room with its lamp on keeps the full general light. One without gets only what comes in at the
// windows, which fades into the corners, and a little from lit rooms through the open doorways. The grid is finer than the thinnest wall, so
// nothing shows on the other side of one. Worked out in steps, so the page can do it in spare moments
export function* duskSteps(day, solid, bends, rooms, doors) {
  const Q = 4, f = CELL / Q, { NX, NZ, val, kind } = day, FX = NX * Q, FZ = NZ * Q, x0 = day.box.x, z0 = day.box.y, m = p => (p - CX) / PX, n = p => (p - CY) / PX, wall = new Uint8Array(FX * FZ), room = new Int8Array(FX * FZ).fill(-1);
  const mark = (x, z, v) => { const i = Math.floor((x - x0) / f), j = Math.floor((z - z0) / f); if (i >= 0 && j >= 0 && i < FX && j < FZ) wall[j * FX + i] = v; };
  const strip = (ax, az, bx, bz, r, v) => { const L = Math.hypot(bx - ax, bz - az); for (let t = 0; t <= L; t += .02) for (let o = -r; o <= r + 1e-6; o += r / 2) mark(ax + (bx - ax) * t / L - (bz - az) / L * o, az + (bz - az) * t / L + (bx - ax) / L * o, v); };
  doors.forEach((d, i) => strip(m(d.a[0]), n(d.a[1]), m(d.b[0]), n(d.b[1]), .04, i + 2)); // 2 and up: a door, which may be open
  for (const [a, b, c, d] of solid) { yield; for (let j = 0; j < FZ; j++) { const z = z0 + (j + .5) * f; if (z > n(c) && z < n(d)) for (let i = 0; i < FX; i++) { const x = x0 + (i + .5) * f; if (x > m(a) && x < m(b)) wall[j * FX + i] = 1; } } }
  for (const b of bends) strip(...b, .07, 1);
  // where two outlines overlap, the first one counts: the hall's reaches across the slanted corner of Amy's room
  for (const [r, p] of rooms.entries()) { yield; if (!p.length) continue; const xs = p.map(q => m(q[0])), zs = p.map(q => n(q[1])); for (let j = 0; j < FZ; j++) { const z = z0 + (j + .5) * f; if (z < Math.min(...zs) || z > Math.max(...zs)) continue; for (let i = 0; i < FX; i++) { const x = x0 + (i + .5) * f; let c = false; for (let a = 0, b = p.length - 1; a < p.length; b = a++) if (zs[a] > z !== zs[b] > z && x < (xs[b] - xs[a]) * (z - zs[a]) / (zs[b] - zs[a]) + xs[a]) c = !c; if (c && room[j * FX + i] < 0) room[j * FX + i] = r; } } }
  // the cells inside the walls copy the nearest one in a room
  const from = new Int32Array(FX * FZ); for (let k = 0; k < from.length; k++) from[k] = k; const cells = []; for (let k = 0; k < room.length; k++) if (room[k] >= 0) cells.push(k);
  let edge = cells.slice(), rim = []; for (let t = 0; t < 4; t++) { const next = []; for (const k of edge) for (const o of [k - 1, k + 1, k - FX, k + FX]) if (o >= 0 && o < room.length && room[o] < 0) { room[o] = room[k]; from[o] = from[k]; next.push(o); } edge = next; rim = rim.concat(next); yield; }
  // is there a clear way between two points: 0 no, 1 yes, 2 and up only through that door
  const way = (i, j, a, b) => { const s = Math.max(Math.abs(a - i), Math.abs(b - j)); let v = 1; for (let t = 0; t <= s; t++) { const w = wall[Math.round(j + (b - j) * t / s) * FX + Math.round(i + (a - i) * t / s)]; if (w === 1) return 0; if (w) v = w; } return v; };
  const mid = q => q * Q + 2, big = new Int8Array(NX * NZ).fill(-1); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = mid(j) * FX + mid(i); if (kind[j * NX + i] === 1 && wall[k] !== 1) big[j * NX + i] = room[k]; }
  const east = new Uint8Array(NX * NZ), south = new Uint8Array(NX * NZ); for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const k = j * NX + i; if (big[k] < 0) continue; if (big[k + 1] >= 0) east[k] = way(mid(i), mid(j), mid(i + 1), mid(j)); if (big[k + NX] >= 0) south[k] = way(mid(i), mid(j), mid(i), mid(j + 1)); }
  // every fine cell is a blend of the big cells it can see
  const start = new Uint32Array(cells.length + 1), who = [], much = [], door = [], dark = new Float32Array(cells.length * 4);
  const far = (k, s) => { let t = 0; while (t < 26 && wall[k + s * (t + 1)] !== 1) t++; return (t + .5) * f; }; // doors don't count, or their frames would be as dark as the inside of a wall
  for (let c = 0; c < cells.length; c++) { if (c % 300 === 0) yield; const k = cells[c], i = k % FX, j = k / FX | 0, a = (i - 2) / Q, b = (j - 2) / Q; let sum = 0; const v = [0, 0, 0, 0];
    for (let r = 1; r < 4 && !sum; r++) for (let y = Math.ceil(b - r); y <= b + r; y++) for (let x = Math.ceil(a - r); x <= a + r; x++) { const o = y * NX + x; if (!(big[o] >= 0)) continue; const h = Math.max(0, r + .4 - Math.hypot(x - a, y - b)) ** 2; if (!h) continue; const g = way(i, j, mid(x), mid(y)); if (!g) continue; who.push(o); much.push(h); door.push(g); sum += h; for (let q = 0; q < 4; q++) v[q] += val[o * 4 + q] * h; }
    start[c + 1] = who.length; for (let q = start[c]; q < who.length; q++) much[q] /= sum; const near = [1, -1, FX, -FX].map(s => 1 - .62 * Math.exp(-far(k, s) / .42)), open = q => near.reduce((o, v, i) => o * (i === (q ^ 1) ? .7 : v), 1); // darker beside a wall, but not for being on one
    for (let q = 0; q < 4; q++) dark[c * 4 + q] = Math.min(.58, (.37 + .62 * Math.max(0, sum ? v[q] / sum - .2 : 0)) * open(q) * 1.2); }
  const px = new Uint8Array(FX * FZ * 4).fill(204), map = new T.DataTexture(px, FX, FZ), W = Float32Array.from(much), I = Uint16Array.from(who), D = Uint8Array.from(door); map.magFilter = map.minFilter = T.LinearFilter;
  // level: how lit each room is. open: whether each door is
  const set = (level, open) => {
    const ok = v => v === 1 || v > 1 && open[v - 2], N = NX * NZ; let a = new Float32Array(N), b = new Float32Array(N); for (let k = 0; k < N; k++) a[k] = big[k] < 0 ? 0 : level[big[k]];
    for (let t = 0; t < 14; t++) { for (let k = NX; k < N - NX; k++) if (big[k] >= 0) { const h = a[k]; b[k] = ((ok(east[k]) ? a[k + 1] : h) + (ok(east[k - 1]) ? a[k - 1] : h) + (ok(south[k]) ? a[k + NX] : h) + (ok(south[k - NX]) ? a[k - NX] : h)) / 4; } [a, b] = [b, a]; }
    for (let c = 0; c < cells.length; c++) { let v = 0, s = 0; for (let q = start[c]; q < start[c + 1]; q++) if (ok(D[q])) { v += a[I[q]] * W[q]; s += W[q]; } v = s ? v / s : level[room[cells[c]]]; const k = cells[c] * 4; for (let q = 0; q < 4; q++) px[k + q] = Math.round((v + (1 - v) * dark[c * 4 + q]) * 204); }
    for (const k of rim) px.copyWithin(k * 4, from[k] * 4, from[k] * 4 + 4); map.needsUpdate = true;
  };
  return { map, y: 0, box: new T.Vector4(x0, z0, FX * f, FZ * f), set };
}

// The same kind of map for rooms without windows: pools of light around the lamps and dim corners further off.
// zones: [left, right, back, front, how light it is away from the lamps, then lamps as [x, z, strength, reach]...]
// lamps: [x, z] of each lamp. set(on) says which of them are lit
export function dimMap(zones, floor, lamps = []) {
  const x0 = (wx(13) - CX) / PX - PAD, z0 = (wz(13) - CY) / PX - PAD, w = (wx(2163) - wx(13)) / PX + PAD * 2, h = (wz(2581) - wz(13)) / PX + PAD * 2, NX = Math.ceil(w / CELL), NZ = Math.ceil(h / CELL), px = new Uint8Array(NX * NZ * 4), map = new T.DataTexture(px, NX, NZ); map.magFilter = map.minFilter = T.LinearFilter;
  const own = zones.map(q => lamps.map((l, i) => i).filter(i => lamps[i][0] > q[0] && lamps[i][0] < q[1] && lamps[i][1] > q[2] && lamps[i][1] < q[3])), near = (q, z) => own[z].find(i => Math.hypot(lamps[i][0] - q[0], lamps[i][1] - q[1]) < 1.2);
  const set = on => { const share = own.map(o => o.length ? o.filter(i => on[i]).length / o.length : 1), pools = zones.map((q, z) => q.slice(5).map(p => { const i = near(p, z); return [p[0], p[1], i === undefined || on[i] ? p[2] : p[2] * .06, p[3]]; }));
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = x0 + (i + .5) * CELL, z = z0 + (j + .5) * CELL; let best = 0, near = 9;
      zones.forEach((q, n) => { const d = Math.hypot(Math.max(q[0] - x, 0, x - q[1]), Math.max(q[2] - z, 0, z - q[3])); if (d < near) { near = d; best = n; } });
      const q = zones[best], off = 1 - share[best]; let v = q[4]; if (off) { v = Math.min(v, .42) * (1 - .42 * off) + (v - Math.min(v, .42)) * share[best]; for (const d of [x - q[0], q[1] - x, z - q[2], q[3] - z]) v *= 1 - .4 * off * Math.exp(-Math.max(0, d) / .45); }
      for (const [a, b, k, r] of pools[best]) v += k * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (r * r)); px.fill(Math.round(Math.min(.98, v) / 1.25 * 255), (j * NX + i) * 4, (j * NX + i) * 4 + 4); }
    map.needsUpdate = true; };
  set(lamps.map(() => true)); return { map, y: floor, box: new T.Vector4(x0, z0, NX * CELL, NZ * CELL), set };
}
