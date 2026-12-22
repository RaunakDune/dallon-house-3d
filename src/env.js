// Everything beyond the front door: the lot, the street, the town and the Bay.
// Scenery only. It uses pre-shaded colours, so it costs little to draw and room lights ignore it.
import * as T from 'three';
import { LOT } from './plan.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// Looking at the front of the house you face east: -z is east, +z west, -x north, +x south.
const YARD = -.2, SUN = new T.Vector3(-9, 13, 12).normalize(), { l: LEFT, r: RIGHT, b: BACK, f: FRONT } = LOT;
// lots along the street are all as wide as this one. Street positions are measured from the front fence
const W = RIGHT - LEFT, HALF = W / 2, MID = (LEFT + RIGHT) / 2, F = d => FRONT + d, KERB = F(3.7), ACROSS = F(15.7), REAR = F(43.7);
let sd = 4242; const rnd = () => (sd = (sd * 48271) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a), pickOf = a => a[Math.floor(rnd() * a.length)];
const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const ground = (x, z) => { let y = YARD; if (z < -18) { const t = -18 - z; y -= .24 * Math.min(t, 55) * sm(0, 14, t) + .11 * Math.max(0, t - 55); } if (z > 66) y += .05 * Math.min(60, z - 66) + .2 * Math.max(0, z - 126); return y; };

export function buildEnv(scene, renderer) {
  // painted leaves: two broadleaf sprays, a fir bough and a flowering plant
  function foliage() {
    const S = 1024, C = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.lineCap = 'round';
    const leaf = (x, y, a, L, W, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * .25, -W, L * .7, -W * .8, L, 0); g.bezierCurveTo(L * .7, W * .8, L * .25, W, 0, 0); g.fill(); g.strokeStyle = 'rgba(20,35,10,.28)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(L * .85, 0); g.stroke(); g.restore(); };
    const spray = (ox, oy, N, R, flower) => { g.save(); g.beginPath(); g.rect(ox + 3, oy + 3, C - 6, C - 6); g.clip(); const X = ox + C / 2, Y = oy + C / 2; g.strokeStyle = '#54452f'; for (let i = 0; i < 11; i++) { const a = i / 11 * 6.28 + rr(-.2, .2); g.lineWidth = rr(3, 6); g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + Math.cos(a) * R * .5, Y + Math.sin(a) * R * .4 - 12, X + Math.cos(a) * R * .82, Y + Math.sin(a) * R * .82); g.stroke(); }
      for (let i = 0; i < N; i++) { const a = rnd() * 6.28, lob = .8 + .2 * Math.sin(a * 5 + ox), d = Math.sqrt(rnd()) * R * lob, t = i / N; leaf(X + Math.cos(a) * d, Y + Math.sin(a) * d, a + rr(-1, 1), rr(36, 58), rr(10, 16), `hsl(${rr(78, 104)},${rr(28, 44)}%,${26 + t * 23 + rr(-4, 7)}%)`); }
      if (flower) for (let i = 0; i < 70; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * R * .92, x = X + Math.cos(a) * d, y = Y + Math.sin(a) * d, k = pickOf(['#f4f0e6', '#e8b93c', '#d2604c', '#d995ac']); for (let q = 0; q < 5; q++) { g.fillStyle = k; g.beginPath(); g.ellipse(x + Math.cos(q * 1.256) * 14, y + Math.sin(q * 1.256) * 14, 13, 10, q * 1.256, 0, 7); g.fill(); } g.fillStyle = '#8a6420'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } g.restore(); };
    spray(0, 0, 400, 238); spray(C, 0, 290, 236); spray(C, C, 300, 232, 1);
    { const y0 = C + C / 2; g.strokeStyle = '#4d3f2e'; g.lineWidth = 7; g.beginPath(); g.moveTo(4, y0); g.lineTo(C - 40, y0); g.stroke(); const tw = (x, y, a, L) => { g.strokeStyle = '#4d4430'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); for (let d = 0; d < L; d += 5) for (const q of [-1, 1]) { g.strokeStyle = `hsl(${rr(112, 138)},${rr(20, 32)}%,${rr(17, 36)}%)`; g.lineWidth = 3.4; const X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d, b = a + q * rr(.6, 1), l = rr(17, 26); g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(b) * l, Y + Math.sin(b) * l); g.stroke(); } };
      for (let i = 0; i < 15; i++) { const x = 16 + i * 30, L = Math.min(205, 225 * Math.pow(1 - i / 15.5, .7)); for (const q of [-1, 1]) tw(x, y0, q * rr(.75, .95), L * rr(.85, 1)); } tw(60, y0, 0, C - 100); }
    // fill the clear areas with leaf green so edges do not go dark
    const im = g.getImageData(0, 0, S, S), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = 78; d[i + 1] = 98; d[i + 2] = 52; }
    const t = new T.DataTexture(new Uint8Array(d.buffer), S, S); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  const dapple = () => canvasTex(128, 128, (g, w) => { for (let i = 0; i < 130; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 46; g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, rr(5, 12), 0, 7); g.fill(); } });
  const canvasTex = (w, h, f, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / rep[0], 1 / rep[1]); } return t; };
  const lines = canvasTex(8, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5; i++) { const q = g.createLinearGradient(0, i * h / 5, 0, (i + 1) * h / 5); q.addColorStop(0, '#fff'); q.addColorStop(.86, '#eee'); q.addColorStop(1, '#9a9a9a'); g.fillStyle = q; g.fillRect(0, i * h / 5, w, h / 5); } }, [1, 1]);
  const shing = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#999'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) for (let j = -1; j < 6; j++) { const v = Math.floor(rr(195, 255)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(j * 43 + (i % 2) * 21, i * 32 + 1, 41, 29); } }, [2.4, 2.4]);
  const lawn = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#eee'; g.fillRect(0, 0, w, h); for (let i = 0; i < 24000; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${rnd() * .16})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } }, [6, 6]);
  const slab = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * .07})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } g.fillStyle = '#a8a8a8'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); }, [1.5, 1.5]);
  const picket = canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#d9dcdc'; g.fillRect(0, h * .3, w, 20); g.fillRect(0, h * .72, w, 20); g.fillStyle = '#f7f8f7'; for (let i = 0; i < 6; i++) { const x = i * w / 6 + 8; g.beginPath(); g.moveTo(x, h); g.lineTo(x, 26); g.lineTo(x + 13, 3); g.lineTo(x + 26, 26); g.lineTo(x + 26, h); g.fill(); } });
  picket.wrapS = T.RepeatWrapping;
  const glowT = canvasTex(128, 128, (g, w) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,225,170,1)'); q.addColorStop(.3, 'rgba(255,205,140,.42)'); q.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); });

  const K = (o = {}) => new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, ...o });
  const mt = { plain: K(), siding: K({ map: lines }), roof: K({ map: shing }), lawn: K({ map: lawn }), slab: K({ map: slab }), glass: K(), lit: K(), fence: new T.MeshBasicMaterial({ map: picket, toneMapped: false, transparent: true, depthWrite: false, side: T.DoubleSide }),
    shade: new T.MeshBasicMaterial({ color: '#0c1410', transparent: true, opacity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) };
  // thin out less with distance, so leaves and pickets do not dissolve
  const keep = m => { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nvec2 _s=vec2(textureSize(map,0));vec2 _x=dFdx(vMapUv*_s),_y=dFdy(vMapUv*_s);diffuseColor.a*=1.+.25*max(0.,.5*log2(max(dot(_x,_x),dot(_y,_y))));'); m.userData.extra?.(sh); }; return m; };
  mt.leaf = keep(K({ map: foliage(), alphaTest: .42, alphaToCoverage: true, side: T.DoubleSide }));
  mt.soft = new T.MeshBasicMaterial({ color: '#0c1410', map: dapple(), transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const tinted = [mt.plain, mt.siding, mt.roof, mt.lawn, mt.slab, mt.glass, mt.leaf];

  /* ----- a bag collects shaded geometry and turns into a few meshes ----- */
  const n = new T.Vector3(), v = new T.Vector3(), t1 = new T.Vector3(), t2 = new T.Vector3(), UP = new T.Vector3(0, 1, 0), col = new T.Color();
  const light = m => .6 + .14 * m.y + .5 * Math.max(0, m.dot(SUN));
  class Bag {
    constructor() { this.s = new Map(); }
    add(geo, mat, color, mx, shadeY) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (mx) g.applyMatrix4(mx); const p = g.attributes.position, no = g.attributes.normal, c = new Float32Array(p.count * 3), uv = new Float32Array(p.count * 2); col.set(color); let lo = 1e9, hi = -1e9;
      if (shadeY) for (let i = 0; i < p.count; i++) { lo = Math.min(lo, p.getY(i)); hi = Math.max(hi, p.getY(i)); }
      for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(no, i); v.fromBufferAttribute(p, i); let k = light(n); if (shadeY) k *= .62 + .42 * (v.y - lo) / (hi - lo) + rnd() * .07; c.set([col.r * k, col.g * k, col.b * k], i * 3);
        if (n.y > .999) { uv[i * 2] = v.x; uv[i * 2 + 1] = v.z; } else { t1.crossVectors(UP, n).normalize(); t2.crossVectors(n, t1); uv[i * 2] = v.dot(t1); uv[i * 2 + 1] = v.dot(t2); } }
      g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.deleteAttribute('normal'); if (!this.s.has(mat)) this.s.set(mat, []); this.s.get(mat).push(g);
    }
    fence(a, b, h = .95) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), g = new T.BufferGeometry(), y0 = YARD, y1 = YARD + h, u = L / .84; g.setAttribute('position', new T.Float32BufferAttribute([a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y0, a[1], b[0], y1, b[1], a[0], y1, a[1]], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, u, 0, u, 1, 0, 0, u, 1, 0, 1], 2)); this.raw(g, mt.fence); }
    flat(pts, y) { const s = new T.Shape(pts.map(q => new T.Vector2(q[0], -q[1]))), g = new T.ShapeGeometry(s).toNonIndexed(); g.applyMatrix4(new T.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, y, 0)); g.deleteAttribute('normal'); this.raw(g, mt.shade); }
    raw(g, mat) { if (!this.s.has(mat)) this.s.set(mat, []); this.s.get(mat).push(g); }
    group() { const o = new T.Group(); for (const [mat, l] of this.s) { const m = new T.Mesh(mergeGeometries(l), mat); if (mat === mt.fence) m.renderOrder = 3; if (mat === mt.shade) m.renderOrder = 1; o.add(m); } return o; }
  }
  const at = (x, y, z, ry = 0) => new T.Matrix4().makeRotationY(ry).setPosition(x, y, z);
  const hull = p => { p = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = q => { const h = []; for (const x of q) { while (h.length > 1 && cr(h.at(-2), h.at(-1), x) <= 0) h.pop(); h.push(x); } h.pop(); return h; }; return [...half(p), ...half(p.reverse())]; };
  const drop = (x, y, z) => [x + y * 9 / 13, z - y * 12 / 13];

  /* ----- trees, cars, houses ----- */
  // a leaf card: a small textured square, shaded as part of the whole crown
  const Q = new T.Quaternion(), ax = new T.Vector3(), ay = new T.Vector3(), CELL = [[0, 0], [.5, 0], [0, .5], [.5, .5]];
  function cards(bag, list, c0, rad, tint) { // list: centre, half axes, cell
    const pos = [], uv = [], co = []; col.set(tint);
    for (const [p, X, Y, cell, gain = 1] of list) { const [u, w] = CELL[cell], V = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { v.set(p.x + X.x * a + Y.x * b, p.y + X.y * a + Y.y * b, p.z + X.z * a + Y.z * b); n.set((v.x - c0.x) / rad.x, (v.y - c0.y) / rad.y, (v.z - c0.z) / rad.z); const r = Math.min(1.1, n.length()), top = n.y; n.normalize(); const k = light(n) * (.55 + .52 * r) * (.86 + .2 * top) * gain; return [v.x, v.y, v.z, u + (a + 1) * .25, w + (b + 1) * .25, col.r * k, col.g * k, col.b * k]; }); for (const i of [0, 1, 2, 0, 2, 3]) { const q = V[i]; pos.push(q[0], q[1], q[2]); uv.push(q[3], q[4]); co.push(q[5], q[6], q[7]); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(co, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); bag.raw(g, mt.leaf);
  }
  const limb = (bag, a, b, r0, r1, c, seg = 5) => { const L = a.distanceTo(b); Q.setFromUnitVectors(UP, ax.copy(b).sub(a).normalize()); bag.add(new T.CylinderGeometry(r1, r0, L, seg, 1, true), mt.plain, c, new T.Matrix4().compose(ay.copy(a).lerp(b, .5), Q, new T.Vector3(1, 1, 1))); };
  const facing = (o, s, spin) => { Q.setFromUnitVectors(ax.set(0, 0, 1), o); ax.set(Math.cos(spin), Math.sin(spin), 0).applyQuaternion(Q).multiplyScalar(s); ay.set(-Math.sin(spin), Math.cos(spin), 0).applyQuaternion(Q).multiplyScalar(s); return [ax.clone(), ay.clone()]; };
  const V3 = (x, y, z) => new T.Vector3(x, y, z);
  function tree(bag, x, z, h, kind = 0, y = YARD, shadow = true, dense = 1) {
    if (kind) { // fir: drooping boughs in whorls
      limb(bag, V3(x, y, z), V3(x, y + h * .97, z), h * .021, h * .003, '#5a4a3a', 6); const list = [], N = Math.round(14 * dense), c0 = V3(x, y + h * .35, z), rad = V3(h * .24, h * .75, h * .24);
      for (let i = 0; i < N; i++) { const t = i / (N - 1), yy = y + h * (.11 + .84 * t), R = h * (.235 * Math.pow(1 - t, .85) + .022) * rr(.88, 1.08), m = Math.round(8 - 4 * t); for (let j = 0; j < m; j++) { const a = (j + rr(-.2, .2)) / m * 6.283 + i * 1.9, dr = .5 - .8 * t, d = V3(Math.cos(a), -dr, Math.sin(a)).normalize(), sd2 = V3(-Math.sin(a), 0, Math.cos(a)), w = R * .42, g = rr(.85, 1.15); for (const q of [-1, 1]) { const mid = V3(x, yy, z).addScaledVector(d, R * .52), S = sd2.clone().multiplyScalar(q).add(V3(0, -.55, 0)).normalize(); list.push([mid, d.clone().multiplyScalar(R * .52), S.multiplyScalar(w), 2, g]); } } }
      cards(bag, list, c0, rad, pickOf(['#e8f0ea', '#d5e2d8', '#f2f5ea'])); }
    else { const bark = pickOf(['#6f6152', '#75685a', '#655848']), lean = rr(-.04, .04) * h, fork = V3(x + lean * .5, y + h * .3, z + rr(-.02, .02) * h), c0 = V3(x + lean, y + h * .63, z), rad = V3(h * .33, h * .37, h * .33);
      limb(bag, V3(x, y - .05, z), fork, h * .028, h * .019, bark, 7); const lobes = []; for (let i = 0; i < 8; i++) { const a = i * 2.4 + rr(-.3, .3), e = i / 7; lobes.push(V3(c0.x + Math.cos(a) * h * .19 * (1 - e * .65), y + h * (.46 + .37 * e), c0.z + Math.sin(a) * h * .19 * (1 - e * .65))); } lobes.forEach((l, i) => { if (i < 6) limb(bag, fork, l, h * .012, h * .003, bark, 4); });
      const list = [], N = Math.round(76 * dense); for (let i = 0; i < N; i++) { const l = lobes[i % 8], o = V3(rr(-1, 1), rr(-.75, 1), rr(-1, 1)).normalize(), p = l.clone().addScaledVector(o, h * rr(.04, .11)); const f = o.clone().lerp(V3(rr(-1, 1), rr(-.4, .6), rr(-1, 1)), .4).normalize(); const [X, Y] = facing(f, h * rr(.072, .1), rnd() * 6.28); list.push([p, X, Y, rnd() < .6 ? 0 : 1, rr(.84, 1.16)]); }
      cards(bag, list, c0, rad, pickOf(['#fbf7e4', '#e3ecd2', '#f3efcf', '#d4e2c4'])); }
    if (shadow) { const c = drop(x, h * .6, z), r = (kind ? .24 : .4) * h, g = new T.PlaneGeometry(r * 2, r * 2.2).toNonIndexed(); g.applyMatrix4(new T.Matrix4().makeRotationX(-Math.PI / 2).setPosition(c[0], YARD + .025, c[1])); g.deleteAttribute('normal'); bag.raw(g, mt.soft); }
  }
  const shrub = (bag, x, z, r, flowers) => { const list = [], c = V3(x, YARD + r * .55, z); for (let i = 0; i < 13; i++) { const o = V3(rr(-1, 1), rr(-.1, 1), rr(-1, 1)).normalize(), [X, Y] = facing(o.clone().lerp(V3(rr(-1, 1), .3, rr(-1, 1)), .4).normalize(), r * .62, rnd() * 6.28); list.push([c.clone().addScaledVector(o, r * .5), X, Y, flowers ? 3 : i % 2, rr(.85, 1.1)]); } cards(bag, list, c, V3(r * 1.1, r * 1.1, r * 1.1), flowers ? '#ffffff' : pickOf(['#dfe9cd', '#f0efd6', '#cddcbd'])); };
  function car(bag, x, z, ry, c, painted = true) {
    const m = at(x, YARD + .02, z, ry), A = (g, k, dx, dy, dz, mat = mt.plain) => bag.add(g, mat, k, m.clone().multiply(at(dx, dy, dz))), ex = (pts, w) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))), g = new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 1 }); g.translate(0, 0, -w / 2); g.rotateY(-Math.PI / 2); return g; };
    A(ex([[-2.2, .32], [2.15, .32], [2.2, .72], [1.3, .9], [-2.15, .95], [-2.25, .6]], 1.66), c, 0, 0, 0); A(ex([[-1.75, .92], [.95, .92], [.3, 1.4], [-1.35, 1.42]], 1.34), '#27313a', 0, 0, 0); A(new T.BoxGeometry(1.3, .05, 1.45), c, 0, 1.46, -.55);
    for (const [a, b] of [[-.8, 1.35], [.8, 1.35], [-.8, -1.35], [.8, -1.35]]) { const w = new T.CylinderGeometry(.33, .33, .22, 11); w.rotateZ(Math.PI / 2); A(w, '#1b1c1e', a, .33, b); const q = new T.CylinderGeometry(.18, .18, .24, 7); q.rotateZ(Math.PI / 2); A(q, '#aeb4b8', a, .33, b); }
    for (const q of [-.6, .6]) { A(new T.BoxGeometry(.32, .12, .04), '#f4f2e6', q, .7, 2.25); A(new T.BoxGeometry(.32, .12, .04), '#8f2a26', q, .74, -2.28); }
    const p = []; for (const a of [-.9, .9]) for (const b of [-2.3, 2.3]) for (const h of [0, 1.3]) { v.set(a, h, b).applyMatrix4(m); p.push(drop(v.x, h, v.z)); } if (painted) bag.flat(hull(p), YARD + .03);
  }
  const PAL = ['#d9d4c3', '#a9b8c0', '#c9b795', '#e4e2da', '#9fae98', '#b7a79a', '#8d9fae', '#d6c9a8', '#b8c4b4'], ROOF = ['#56595e', '#6a5a50', '#4a5058', '#70665c'], DOORS = ['#7c2d2d', '#2f4b5e', '#33513f', '#5a3b28', '#23282e'], TRIM = '#f5f5f1';
  let hn = 0; // step through the colours so next-door houses never match
  function house(bag, x, z, ry, gs) { // gs: which side the garage is on
    const w = rr(10, 12.2), d = rr(8, 9.5), two = rnd() < .55, h = two ? 5.5 : 2.9, wall = PAL[hn++ * 4 % PAL.length], rf = pickOf(ROOF), M0 = at(x - gs * 1.9 * Math.cos(ry), YARD, z, ry), pts = [];
    const A = (g, mat, c, dx, dy, dz, r) => { const m = M0.clone().multiply(at(dx, dy, dz)); if (r) m.multiply(r); bag.add(g, mat, c, m); }, B = (bw, bh, bd, mat, c, dx, dy, dz) => A(new T.BoxGeometry(bw, bh, bd), mat, c, dx, dy, dz);
    const mark = (a, y, b) => { v.set(a, 0, b).applyMatrix4(M0); pts.push(drop(v.x, 0, v.z), drop(v.x, y, v.z)); };
    // gable roof over a box, ridge along x or z
    const gable = (bw, bd, y, cx, cz, along, k = .58) => { const sp = along === 'x' ? bd : bw, L = (along === 'x' ? bw : bd) + .7, rise = sp / 2 * k, o = .42, s = Math.hypot(sp / 2 + o, (sp / 2 + o) * k), an = Math.atan(k);
      for (const q of [-1, 1]) { const g = new T.BoxGeometry(along === 'x' ? L : s, .14, along === 'x' ? s : L), e = along === 'x' ? new T.Euler(q * an, 0, 0) : new T.Euler(0, 0, -q * an), off = (sp / 2 + o) / 2, yy = y + rise - off * k + .06; A(g, mt.roof, rf, cx + (along === 'x' ? 0 : q * off), yy, cz + (along === 'x' ? q * off : 0), new T.Matrix4().makeRotationFromEuler(e)); }
      const tri = new T.BufferGeometry(), a = sp / 2, l = (along === 'x' ? bw : bd) / 2; tri.setAttribute('position', new T.Float32BufferAttribute(along === 'x' ? [l, 0, a, l, 0, -a, l, rise, 0, -l, 0, -a, -l, 0, a, -l, rise, 0] : [-a, 0, l, a, 0, l, 0, rise, l, a, 0, -l, -a, 0, -l, 0, rise, -l], 3)); tri.computeVertexNormals(); A(tri, mt.siding, wall, cx, y, cz);
      along === 'x' ? (mark(cx - bw / 2, y + rise, cz), mark(cx + bw / 2, y + rise, cz)) : (mark(cx, y + rise, cz - bd / 2), mark(cx, y + rise, cz + bd / 2)); return y + rise; };
    const win = (a, y, b, ww, hh, side, shut) => { const f = side === 'f' ? 1 : side === 'k' ? -1 : 0, s = side === 'r' ? 1 : side === 'l' ? -1 : 0, X = (u, q) => f ? [a + u, y, b + f * q] : [a + s * q, y, b + u], bx = (u, vv, q, W, H, D, c, mat = mt.plain) => { const p = X(u, q + D / 2); A(new T.PlaneGeometry(W, H), mat, c, p[0], p[1] + vv, p[2], new T.Matrix4().makeRotationY(f ? (f > 0 ? 0 : Math.PI) : s * Math.PI / 2)); };
      bx(0, 0, .03, ww + .2, hh + .2, .08, TRIM); const on = rnd() < .5; bx(0, 0, .06, ww, hh, .05, on ? pickOf(['#ffdf9e', '#ffd48a', '#f8e2b5']) : '#6e8794', on ? mt.lit : mt.glass); bx(0, 0, .09, .05, hh, .03, TRIM); bx(0, 0, .09, ww, .05, .03, TRIM); if (shut) for (const q of [-1, 1]) bx(q * (ww / 2 + .3), 0, .05, .36, hh + .16, .06, shut); };
    B(w, h - .3, d, mt.siding, wall, 0, .3 + (h - .3) / 2, 0); B(w + .04, .32, d + .04, mt.plain, '#8d8c88', 0, .16, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) { B(.16, h - .3, .16, mt.plain, TRIM, a * w / 2, .3 + (h - .3) / 2, b * d / 2); mark(a * w / 2, h, b * d / 2); }
    const along = rnd() < .65 ? 'x' : 'z', top = gable(w, d, h, 0, 0, along); if (along === 'z') win(0, h + 1.1, d / 2, .9, .9, 'f');
    const shut = rnd() < .55 ? pickOf(['#33464f', '#3b4a3b', '#5a2f2c', '#2e3238']) : null, dx = pickOf([-1, 0, 1]) * w * .2;
    B(1.0, 2.05, .1, mt.plain, pickOf(DOORS), dx, 1.35, d / 2 + .03); B(1.3, 2.25, .06, mt.plain, TRIM, dx, 1.4, d / 2 + .01); B(2.2, .32, 1.5, mt.plain, '#b3b1aa', dx, .16, d / 2 + .75);
    for (const a of [-.36, 0, .36]) { const px = a * w; if (Math.abs(px - dx) > 1.6) win(px, 1.75, d / 2, 1.5, 1.35, 'f', shut); if (two) win(px, 4.3, d / 2, 1.2, 1.3, 'f', shut); }
    for (const s of ['l', 'r']) for (const b of [-.25, .25]) { win((s === 'r' ? 1 : -1) * w / 2, 1.8, b * d, 1.1, 1.25, s); if (two) win((s === 'r' ? 1 : -1) * w / 2, 4.3, b * d, 1.1, 1.2, s); } for (const a of [-.3, .1, .36]) { win(a * w, 1.8, -d / 2, 1.3, 1.25, 'k'); if (two) win(a * w, 4.3, -d / 2, 1.2, 1.2, 'k'); }
    if (rnd() < .6) { B(w * .7, .14, 2.3, mt.roof, rf, dx * .5, 2.95, d / 2 + 1.1); B(w * .7, .3, 2.1, mt.plain, '#a9a69d', dx * .5, .15, d / 2 + 1.05); for (const q of [-.33, -.11, .11, .33]) B(.14, 2.6, .14, mt.plain, TRIM, dx * .5 + q * w, 1.6, d / 2 + 2); }
    const gx = gs * (w / 2 + 1.9); B(3.8, 2.6, 6, mt.siding, wall, gx, 1.3, d / 2 - 3.4); gable(3.8, 6, 2.6, gx, d / 2 - 3.4, 'z', .5); B(2.9, 2.1, .08, mt.plain, '#ecebe6', gx, 1.08, d / 2 - .38); for (let i = 1; i < 4; i++) B(2.8, .03, .03, mt.plain, '#b9b8b3', gx, .1 + i * .52, d / 2 - .33);
    mark(gx + gs * 1.9, 2.6, d / 2 - .4); mark(gx + gs * 1.9, 2.6, d / 2 - 6.4); if (rnd() < .6) B(.8, 2.2, .8, mt.plain, '#94614c', w * .28, top - .1, -d * .1); bag.flat(hull(pts), YARD + .02);
    const o = q => { v.set(...q).applyMatrix4(M0); return [v.x, v.z]; }; return { o, gx, dx, front: d / 2, w };
  }
  const strip = (bag, x0, x1, z0, z1, y, mat, c) => bag.add(new T.PlaneGeometry(x1 - x0, z1 - z0), mat, c, new T.Matrix4().makeRotationX(-Math.PI / 2).setPosition((x0 + x1) / 2, YARD + y, (z0 + z1) / 2));

  /* ----- the lot itself: white picket fence, drive, trees ----- */
  const own = new Bag(), pk = new T.ExtrudeGeometry(new T.Shape([[-.042, 0], [.042, 0], [.042, .86], [0, .95], [-.042, .86]].map(p => new T.Vector2(...p))), { depth: .02, bevelEnabled: false });
  const GATES = [2.2, 3.76, 7.45, 11.05], sidesOf = [new Bag(), new Bag(), new Bag(), new Bag()]; let fb = sidesOf[0]; const run = (a, b, k, leaf) => { fb = sidesOf[k]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), N = Math.round(L / .14), mm = (t, y) => at(a[0] + (b[0] - a[0]) * t, YARD + y, a[1] + (b[1] - a[1]) * t, ry); for (let i = 0; i < N; i++) fb.add(pk, mt.plain, '#f6f7f5', mm((i + .5) / N, .04)); for (const y of [.3, .72]) fb.add(new T.BoxGeometry(L, .08, .035), mt.plain, '#eceeec', mm(.5, y).multiply(at(0, 0, -.02))); if (leaf) return; const P = Math.max(1, Math.round(L / 2.4)); for (let i = 0; i <= P; i++) { const x = a[0] + (b[0] - a[0]) * i / P, z = a[1] + (b[1] - a[1]) * i / P; if (z !== FRONT || !GATES.some(q => Math.abs(q - x) < .01)) post(x, z, 1.05); } };
  const post = (x, z, h) => { fb.add(new T.BoxGeometry(.11, h, .11), mt.plain, '#f4f5f3', at(x, YARD + h / 2, z)); fb.add(new T.ConeGeometry(.1, .08, 4), mt.plain, '#fff', at(x, YARD + h + .04, z, Math.PI / 4)); };
  run([LEFT, BACK], [RIGHT, BACK], 0); run([LEFT, BACK], [LEFT, FRONT], 1); run([RIGHT, BACK], [RIGHT, FRONT], 2); [LEFT, ...GATES, RIGHT].forEach((q, i, l) => i && i !== 2 && run([l[i - 1], FRONT], [q, FRONT], 3)); run([2.22, FRONT - .08], [2.03, FRONT - 1.55], 3, true); // the front gate stands open for (const x of GATES) post(x, FRONT, 1.3);
  // paving inside the fence is lit like the house, so it can catch shadows. Past the fence it is scenery again
  strip(own, 7.65, 10.85, F(.7), KERB, .012, mt.slab, '#b9b8b2');
  const TREES = [[-6.3, 11.9, 5.4, 0], [5.4, -11.3, 5.6, 0], [-2.1, -11.6, 6, 1]], paving = new Bag(), paved = new T.MeshStandardMaterial({ map: slab, color: '#a0a1a2', roughness: .9 }); strip(paving, 7.65, 10.85, -7, F(.7), .012, paved, '#fff'); strip(paving, 7.4, 7.65, -2.75, -1.6, .012, paved, '#fff');
  const drive = new T.Mesh(mergeGeometries(paving.s.get(paved)), paved); drive.geometry.computeVertexNormals(); drive.receiveShadow = true;
  car(own, 9.35, 2.4, Math.PI, '#5d7f96', false); TREES.forEach(([x, z, h, k]) => tree(own, x, z, h, k, YARD, false, 1.5));
  for (const [x, r] of [[-5.5, .5], [-4.5, .58], [-3.4, .5], [-1.55, .52], [-.55, .48], [4.95, .5], [5.7, .46]]) shrub(own, x, 8.08, r); for (let i = 0; i < 9; i++) shrub(own, -5.7 + i * .64, 8.73 + rr(-.05, .05), .27, 1);
  own.add(new T.BoxGeometry(.09, 1.05, .09), mt.plain, '#f2f2ef', at(4.4, YARD + .52, F(.55))); own.add(new T.BoxGeometry(.2, .22, .46), mt.plain, '#30363b', at(4.4, YARD + 1.14, F(.55)));
  const ownG = own.group(); ownG.add(drive); sidesOf.forEach(b => ownG.add(...b.group().children)); ownG.children.forEach(o => { if (o.material === mt.plain || o.material === mt.leaf) o.castShadow = true; });

  /* ----- neighbours along the street, in slots that can be hidden one by one ----- */
  const slots = [], every = new Bag(), rest = new Bag(), pool = b => { for (const [k, l] of b.s) { if (!every.s.has(k)) every.s.set(k, []); every.s.get(k).push(...l); } }, add = (bag, x, z) => { const g = bag.group(); g.userData.c = new T.Vector3(x, 3, z); slots.push(g); return g; }, CARS = ['#8e2f2c', '#c9ccce', '#2f3a44', '#e6e6e2', '#4a5a4c', '#5c6f86', '#a58f6a'];
  for (let i = -4; i <= 4; i++) for (const side of [0, 1]) {
    if (!side && !i) continue; const solo = Math.abs(i) < 2, b = solo ? new Bag() : rest, x = MID + i * W + (side ? 5 : 0), gs = i === -1 ? -1 : i === 1 ? 1 : pickOf([-1, 1]), q = side ? house(b, x + rr(-.5, .5), F(29) + rr(-1, 1), Math.PI, gs) : house(b, x + rr(-.5, .5), 1 + rr(-1, 1), 0, gs), fz = side ? ACROSS : FRONT, edge = side ? F(11.7) : KERB, near = solo;
    const g0 = q.o([q.gx, 0, q.front - .4]), d0 = q.o([q.dx, 0, q.front + 1.5]); strip(b, g0[0] - 1.5, g0[0] + 1.5, Math.min(g0[1], edge), Math.max(g0[1], edge), .012, mt.slab, '#b4b3ad'); strip(b, d0[0] - .55, d0[0] + .55, Math.min(d0[1], fz), Math.max(d0[1], fz), .014, mt.slab, '#c4c2ba');
    if (rnd() < .85) { const L = x - HALF, R = x + HALF, cuts = [[d0[0] - .7, d0[0] + .7], [g0[0] - 1.7, g0[0] + 1.7]].sort((a, c) => a[0] - c[0]); let c = L; for (const [a, e] of cuts) { if (a > c) b.fence([c, fz], [a, fz]); c = Math.max(c, e); } b.fence([c, fz], [R, fz]); }
    const ex = x + (i < 0 ? -HALF : HALF); b.fence([ex, fz], [ex, side ? REAR : BACK]); if (!side) b.fence([x - HALF, BACK], [x + HALF, BACK]); else if (!i) b.fence([x - HALF, fz], [x - HALF, REAR]);
    if (rnd() < .5) { const c = q.o([q.gx, 0, q.front + 3]); car(b, c[0], c[1], side ? 0 : Math.PI, pickOf(CARS)); }
    for (let k = 0; k < 2; k++) { const tx = x + (k % 2 ? 1 : -1) * rr(6.2, 7.8), tz = side ? F(pickOf([18.4, 38, 40.5]) + rr(-.8, .8)) : pickOf([10.3, -9.6, -8.8]) + rr(-.6, .6); if (Math.abs(tx - g0[0]) > 3 || (side ? tz > F(34) : tz < -8)) tree(b, tx, tz, rr(5.5, 8), rnd() < .2 ? 1 : 0, YARD, true, near ? 1 : .8); }
    for (let k = -2; k <= 2; k++) { const p = q.o([k * q.w * .2 + .5, 0, q.front + .7]); if (Math.abs(p[0] - d0[0]) > 1.6) shrub(b, p[0], p[1], rr(.42, .62)); }
    if (solo) { pool(b); add(b, x, side ? F(29) : 0); }
  }
  // street furniture: poles carry the wires and the street lights
  const st = new Bag(), lampAt = []; for (let i = -7; i <= 7; i++) { const x = i * 34 - 9; st.add(new T.CylinderGeometry(.11, .15, 8.6, 9), mt.plain, '#6f6152', at(x, YARD + 4.3, F(12.6))); st.add(new T.BoxGeometry(.1, .1, 2), mt.plain, '#6f6152', at(x, YARD + 8.1, F(12.6))); st.add(new T.CylinderGeometry(.035, .035, 1.9, 6).rotateX(Math.PI / 2 - .12), mt.plain, '#8b9094', at(x, YARD + 6.1, F(11.7))); st.add(new T.BoxGeometry(.22, .1, .55), mt.plain, '#8b9094', at(x, YARD + 6.2, F(10.7))); st.add(new T.BoxGeometry(.16, .03, .42), mt.lit, '#fff0cf', at(x, YARD + 6.14, F(10.7))); lampAt.push([x, YARD + 6.12, F(10.7)]); }
  for (let i = -4; i <= 4; i++) { if (rnd() < .6) car(st, i * 26 + rr(6, 12), F(4.9), -Math.PI / 2, pickOf(CARS)); if (rnd() < .55) car(st, i * 26 + rr(-4, 4), F(10.5), Math.PI / 2, pickOf(CARS)); if (i) tree(st, MID + (i - .5 * Math.sign(i)) * W + 1.6 * Math.sign(i), F(2.6), rr(5.5, 7), 0, YARD, true, .8); }
  const wire = []; for (let i = -7; i < 7; i++) for (const o of [-.9, 0, .9]) { let p; for (let k = 0; k <= 10; k++) { const t = k / 10, q = [i * 34 - 9 + 34 * t, YARD + 8.2 - .7 * 4 * t * (1 - t), F(12.6) + o]; if (p) wire.push(...p, ...q); p = q; } }
  const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wire, 3)); const wires = new T.LineSegments(wg, new T.LineBasicMaterial({ color: '#3c4247', transparent: true, opacity: .55 }));
  pool(st); const street = add(st, 1e4, 0); street.userData.street = 1; pool(rest); const restG = rest.group(), all = every.group();

  /* ----- ground out to the haze ----- */
  const land = new Bag(), xs = [-620, -480, -360, -260, -180, -120, -70, LEFT, RIGHT, 70, 120, 180, 260, 360, 480, 620], zs = [-620, -540, -460, -380, -310, -250, -200, -160, -130, -105, -85, -73, -60, -48, -38, -32, -28, -25, -22, -18, BACK, F(.7), F(2.2), KERB, F(11.7), F(13.2), F(14.7), 66, 80, 100, 126, 160, 200, 260, 330, 420, 560];
  const tp = [[], [], [], []]; for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { const a = xs[i], b = xs[i + 1], c = zs[j], d = zs[j + 1]; if (a === LEFT && c === BACK) continue; const k = c === KERB ? 1 : c === F(.7) || c === F(13.2) ? 2 : 0, P = (x, z) => [x, ground(x, z), z]; tp[k].push(...P(a, c), ...P(a, d), ...P(b, d), ...P(a, c), ...P(b, d), ...P(b, c)); }
  tp.forEach((p, k) => { if (!p.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); land.add(g, k === 0 ? mt.lawn : k === 1 ? mt.lawn : mt.slab, ['#94b06e', '#5e6265', '#b9b7b0'][k]); });
  for (const z of [KERB - .1, F(11.8)]) land.add(new T.BoxGeometry(1240, .12, .16), mt.plain, '#c2c0b8', at(0, YARD + .02, z));
  for (const q of [-1, 1]) for (const z of [FRONT, ACROSS]) land.fence([MID + q * W * 4.5, z], [q * 300, z]);
  // rooftops stepping down toward the Bay, and up toward the hills
  for (const z of [1, F(29), -66, -92, -118, -150, -185, -225, -270, -320, -380, 84, 108]) { const step = z < -200 ? 30 : 23; for (let x = -330; x < 330; x += step) { const lane = z === 1 || z === F(29); if (lane && Math.abs(x) < W * 5) continue; const X = x + rr(-3, 3), Z = z + (lane ? rr(-1, 1) : rr(-4, 4)), w = rr(9, 12), d = rr(8, 10), h = rnd() < .5 ? 5.4 : 3, y = ground(X, Z); land.add(new T.BoxGeometry(w, h + 2, d), mt.plain, pickOf(PAL), at(X, y + h / 2 - 1, Z)); const r = d * .28, g = new T.BufferGeometry(), a = w / 2 + .3, b = d / 2 + .4; g.setAttribute('position', new T.Float32BufferAttribute([-a, 0, b, a, 0, b, a, r, 0, -a, 0, b, a, r, 0, -a, r, 0, a, 0, -b, -a, 0, -b, -a, r, 0, a, 0, -b, -a, r, 0, a, r, 0, a, 0, b, a, 0, -b, a, r, 0, -a, 0, -b, -a, 0, b, -a, r, 0], 3)); g.computeVertexNormals(); land.add(g, mt.plain, pickOf(ROOF), at(X, y + h, Z)); const s = z < 2 ? 1 : -1; for (const q of [-.28, .28]) land.add(new T.PlaneGeometry(1.4, 1.2), ...(rnd() < .5 ? [mt.lit, '#ffd88f'] : [mt.glass, '#6e8794']), at(X + q * w, y + h - 1.3, Z + s * (d / 2 + .03), s > 0 ? 0 : Math.PI)); } }
  /* ----- distant trees are pictures of the near ones, turned to face you ----- */
  const N0 = 6, CP = 320, rt = new T.WebGLRenderTarget(N0 * CP, 2 * CP, { type: T.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: 4 });
  { const sc = new T.Scene(), oc = new T.OrthographicCamera(-4.4, 4.4, 8.5, -.3, .1, 60), keepC = new T.Color(), ka = renderer.getClearAlpha(); renderer.getClearColor(keepC); renderer.setClearColor('#4e6234', 0); renderer.setRenderTarget(rt); renderer.clear(); const auto = renderer.autoClear; renderer.autoClear = false;
    for (let i = 0; i < N0; i++) { const b = new Bag(); tree(b, 0, 0, 8, i > 3 ? 1 : 0, 0, false, 1.5); const g = b.group(); sc.add(g); for (const [r, q] of [[0, 1], [1, -1]]) { oc.position.set(0, 0, 25 * q); oc.lookAt(0, 0, 0); oc.updateMatrixWorld(); rt.viewport.set(i * CP, r * CP, CP, CP); renderer.setRenderTarget(rt); renderer.render(sc, oc); } sc.remove(g); g.children.forEach(o => o.geometry.dispose()); }
    renderer.autoClear = auto; renderer.setRenderTarget(null); renderer.setClearColor(keepC, ka); }
  mt.bill = keep(new T.MeshBasicMaterial({ map: rt.texture, alphaTest: .4, alphaToCoverage: true, toneMapped: false })); mt.bill.userData.extra = sh => { sh.vertexShader = 'attribute vec2 cell;\n' + sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv=(uv*.985+.0075+cell)/vec2(${N0}.,2.);`).replace('#include <project_vertex>', `vec4 bc=viewMatrix*modelMatrix*vec4(instanceMatrix[3].xyz,1.);vec3 bu=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),bv=normalize(-bc.xyz),br=normalize(cross(bu,bv));bu=normalize(mix(bu,cross(bv,br),.45));vec4 mvPosition=vec4(bc.xyz+(br*position.x+bu*position.y)*instanceMatrix[0][0],1.);gl_Position=projectionMatrix*mvPosition;`); };
  tinted.push(mt.bill);
  const plant = list => { const g = new T.PlaneGeometry(1.1, 1.1); g.translate(0, .5125, 0); const cell = new Float32Array(list.length * 2), m = new T.InstancedMesh(g, mt.bill, list.length), q = new T.Matrix4(); list.forEach(([x, z, h, f], i) => { m.setMatrixAt(i, q.makeScale(h, h, h).setPosition(x, ground(x, z) - h * .02, z)); cell.set([f ? 4 + Math.floor(rnd() * 2) : Math.floor(rnd() * 4), z < 0 ? 0 : 1], i * 2); m.setColorAt(i, col.setScalar(rr(.8, 1.08))); }); g.setAttribute('cell', new T.InstancedBufferAttribute(cell, 2)); m.computeBoundingSphere(); return m; };
  const E = [], O = []; for (let i = 0; i < 430; i++) E.push([rr(-340, 340), -rr(56, 420), rr(7, 11), rnd() < .2]); for (let i = 0; i < 80; i++) E.push([rr(-160, 160), -rr(26, 46), rr(4, 6), 0]); for (let i = 0; i < 100; i++) E.push([rr(90, 300) * (rnd() < .5 ? -1 : 1), pickOf([F(2.6), 10, -10]) , rr(6, 9), rnd() < .15]);
  for (let i = 0; i < 110; i++) O.push([rr(-300, 300), rr(64, 122), rr(7, 11), rnd() < .25]); for (let i = 0; i < 60; i++) O.push([rr(95, 300) * (rnd() < .5 ? -1 : 1), rr(30, 55), rr(6, 9), 0]); for (let i = 0; i < 1000; i++) O.push([rr(-500, 500), 122 + 320 * Math.pow(rnd(), 1.3), rr(12, 20), rnd() < .5]);
  const far = new T.Group(); far.add(...land.group().children, plant(E), plant(O));

  /* ----- street light glow for the evening ----- */
  const glow = new T.Group(), gm = new T.MeshBasicMaterial({ map: glowT, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .34, fog: false }), hm = new T.PointsMaterial({ size: 1.7, map: glowT, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false });
  { const pools = lampAt.map(([x, , z]) => new T.PlaneGeometry(17, 13).applyMatrix4(new T.Matrix4().makeRotationX(-Math.PI / 2).setPosition(x, YARD + .06, z - 1.5))), p = new T.Mesh(mergeGeometries(pools), gm), g = new T.BufferGeometry(); p.renderOrder = 2; g.setAttribute('position', new T.Float32BufferAttribute(lampAt.flatMap(([x, y, z]) => [x, y - .08, z]), 3)); const q = new T.Points(g, hm); q.renderOrder = 4; glow.add(p, q); }

  /* ----- the horizon: hills, city, Bay. Laid out from the map, seen from beside Arcadia ----- */
  const EHI = 15, ELO = -13, HORIZON = 1.3, PW = Math.min(8192, renderer.capabilities.maxTextureSize), PH = 1024, MILE = 204, ME = [340, 1230], RISE = 118;
  function paint(night) {
    const r0 = sd; sd = 977; const c = document.createElement('canvas'); c.width = PW; c.height = PH; const g = c.getContext('2d'), px = a => (a + 180) / 360 * PW, py = e => (EHI - e) / (EHI - ELO) * PH, D = 180 / Math.PI;
    const geo = (x, y) => { const e = x - ME[0], s = y - ME[1], m = Math.hypot(e, s) / MILE * 1609; return [Math.atan2(s, e) * D, m]; }, elev = (m, h = 0) => HORIZON + Math.atan2(h - RISE, m) * D;
    const mix = (a, b, t) => '#' + col.set(a).lerpColors(new T.Color(a), new T.Color(b), t).getHexString(), haze = night ? '#38455a' : '#cddde7', hz = (cc, m, k = 7000) => mix(cc, haze, 1 - Math.exp(-m / k));
    // land under the horizon
    let q = g.createLinearGradient(0, py(HORIZON), 0, py(-10)); q.addColorStop(0, night ? '#2c394b' : '#b4c6cb'); q.addColorStop(.35, night ? '#232f3c' : '#93a894'); q.addColorStop(1, haze); g.fillStyle = q; g.fillRect(0, py(HORIZON), PW, PH);
    const poly = p => { g.beginPath(); let f = 1; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; for (let k = 0; k < 24; k++) { const [az, m] = geo(a[0] + (b[0] - a[0]) * k / 24, a[1] + (b[1] - a[1]) * k / 24); f ? g.moveTo(px(az), py(elev(m))) : g.lineTo(px(az), py(elev(m))); f = 0; } } g.closePath(); };
    const bay = [[545, 1230], [540, 1060], [560, 860], [600, 740], [660, 675], [740, 640], [900, 620], [1040, 640], [1100, 625], [1165, 1080], [1180, 1270], [1175, 1380], [1120, 1445], [1000, 1475], [800, 1475], [640, 1420], [565, 1330]], sea = [[1100, 625], [1130, 480], [1115, 370], [1180, 260], [1225, 190], [1270, 90], [1290, -4000], [60000, -40000], [60000, 40000], [1700, 4000], [1450, 1900], [1340, 1780], [1265, 1500], [1215, 1250], [1165, 1080]];
    q = g.createLinearGradient(0, py(HORIZON), 0, py(HORIZON - 4.2)); q.addColorStop(0, night ? '#46566f' : '#a9c8da'); q.addColorStop(.3, night ? '#34455d' : '#7fabc6'); q.addColorStop(1, night ? '#293a50' : '#5f94b4'); g.fillStyle = q; poly(sea); g.fill(); poly(bay); g.fill();
    g.save(); poly(bay); g.clip(); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * (night ? .05 : .16)})`; g.fillRect(px(rr(-65, 34)), py(rr(HORIZON - 4.2, HORIZON - .8)), rr(10, 60), 1); } g.restore();
    // buildings: [map x, y, width m, height m, colour]
    const L = [], bld = (x, y, w, h, k) => { const [a, m] = geo(x, y); L.push({ a, m, w, h, k }); };
    for (let i = 0; i < 520; i++) { const x = rr(470, 1130), y = rr(1490, 1900), core = Math.exp(-(((x - 660) / 190) ** 2 + ((y - 1650) / 150) ** 2)); bld(x, y, rr(28, 60), rr(18, 45) + core * rr(20, 190), pickOf(['#7d8b97', '#8f979d', '#6d7a88', '#a09a92', '#5f7183'])); }
    bld(740, 1738, 62, 285, '#5a6d82'); bld(527, 1668, 46, 235, '#72808c'); bld(560, 1672, 46, 225, '#72808c'); bld(760, 1500, 58, 150, '#66788a'); bld(690, 1600, 40, 210, '#8b949b');
    for (let i = 0; i < 420; i++) { const x = rr(560, 1090), y = rr(330, 625); bld(x, y, rr(30, 90), rr(8, 22), pickOf(['#8b8a84', '#9a8f84', '#7b858c'])); } for (let i = 0; i < 260; i++) { const y = rr(700, 1200), x = rr(420, 535); bld(x, y, rr(20, 50), rr(8, 20), pickOf(['#9c9a92', '#a58f80', '#8a949a'])); }
    for (let i = 0; i < 700; i++) { const x = rr(395, 548), y = rr(1090, 1440); bld(x, y, rr(10, 26), rr(6, 13), pickOf(['#a7a49b', '#8c7a6d', '#b9b5a9', '#6f777d', '#5d7a52', '#66855a', '#557250'])); }
    for (let i = 0; i < 120; i++) { const t = rnd(), x = 1172 + t * 30, y = 1120 + t * 300; bld(x, y, rr(40, 90), rr(8, 18), '#7f9780'); }
    L.push({ ...(([a, m]) => ({ a, m }))(geo(905, 818)), rig: 1 }); for (const [x, y] of [[960, 600], [1010, 612], [840, 612], [780, 622]]) L.push({ ...(([a, m]) => ({ a, m }))(geo(x, y)), crane: 1 });
    L.sort((a, b) => b.m - a.m); const S = 1.35, dg = (m, d) => d / m * D * PW / 360;
    for (const o of L) { const x = px(o.a), y0 = py(elev(o.m)), up = h => py(elev(o.m, h * S)), tint = cc => hz(night ? mix(cc, '#141c28', .8) : cc, o.m, night ? 12000 : 8500);
      if (o.rig) { // the Protectorate headquarters: a converted oil rig
        const w = dg(o.m, 210); g.fillStyle = tint('#55677a'); for (const q of [-.42, -.14, .14, .42]) g.fillRect(x + q * w - 1.5, up(38), 3, y0 - up(38)); g.fillRect(x - w / 2, up(56), w, up(34) - up(56)); g.fillRect(x - w * .34, up(92), w * .5, up(54) - up(92)); g.fillRect(x - w * .1, up(140), w * .14, up(90) - up(140)); g.fillRect(x + w * .24, up(112), w * .1, up(54) - up(112));
        g.fillStyle = night ? 'rgba(170,220,255,.13)' : 'rgba(235,247,255,.2)'; g.beginPath(); g.ellipse(x, up(48), w * .8, up(48) - up(178), 0, Math.PI, 0); g.fill(); if (night) for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(215,238,255,.95)'; g.fillRect(x + rr(-.46, .46) * w, rr(up(90), up(38)), 2, 2); } continue; }
      if (o.crane) { const w = dg(o.m, 55); g.strokeStyle = tint('#7a5a4e'); g.lineWidth = 2; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, up(75)); g.moveTo(x - w * .4, up(68)); g.lineTo(x + w, up(80)); g.stroke(); continue; }
      const w = Math.max(2, dg(o.m, o.w)), top = up(o.h); g.fillStyle = tint(o.k); g.fillRect(x - w / 2, top, w, y0 - top + 2); g.fillStyle = night ? 'rgba(0,0,0,.18)' : 'rgba(40,60,80,.13)'; g.fillRect(x - w / 2, top, w * .4, y0 - top + 2);
      if (night) { const N = Math.max(1, Math.round(w * (y0 - top) / 42)); for (let i = 0; i < N; i++) if (rnd() < .75) { g.fillStyle = `rgba(255,${Math.floor(rr(200, 235))},${Math.floor(rr(130, 190))},${rr(.35, .95)})`; g.fillRect(x - w / 2 + rnd() * (w - 1.5), top + rnd() * (y0 - top), 1.6, 1.8); } } else if (o.h > 45) { g.fillStyle = 'rgba(230,240,248,.16)'; for (let y = top + 4; y < y0; y += 5) g.fillRect(x - w / 2 + 1, y, w - 2, 1.5); } }
    // hills behind Arcadia to the west, shoulders to north and south
    const ridge = (base, amp, cc, f, ph, jag) => { g.fillStyle = cc; g.beginPath(); g.moveTo(0, PH); for (let x = 0; x <= PW; x += 3) { const a = x / PW * 360 - 180, k = sm(62, 128, Math.abs(a)), t = x / PW * Math.PI * 2, e = -15 + k * (HORIZON + 15 + base + amp * (Math.sin(t * f + ph) + .5 * Math.sin(t * f * 2 + ph * 2) + .25 * Math.sin(t * f * 5 + ph))) + rnd() * jag * k; g.lineTo(x, py(e)); } g.lineTo(PW, PH); g.fill(); };
    const H = night ? ['#2f3c4f', '#253142', '#1b2632'] : ['#9db6bd', '#7d9b93', '#5f8168']; ridge(9, 1.2, H[0], 3, 1, .12); ridge(6.6, 1, H[1], 4, 2.4, .22); ridge(4, .8, H[2], 5, 4, .34);
    q = g.createLinearGradient(0, py(-2), 0, py(-8)); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, haze); g.fillStyle = q; g.fillRect(0, py(-2), PW, PH);
    sd = r0; const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter; return t;
  }
  const cl = new T.WebGLRenderTarget(2048, 512, { depthBuffer: false }); cl.texture.wrapS = T.RepeatWrapping;
  { const q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, toneMapped: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;varying vec2 u;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+17.;a*=.5;}return s;}
void main(){float a=(u.x*2.-1.)*3.14159265,e=u.y*1.5707963;vec2 q=vec2(sin(a),-cos(a))*cos(e)/(sin(e)+.16);float n=fb(q*1.15+vec2(3.1,8.));gl_FragColor=vec4(smoothstep(.47,.76,n),smoothstep(.4,.8,fb(q*1.15+vec2(3.02,8.12))),0.,1.);}` })), sc = new T.Scene(); q.frustumCulled = false; sc.add(q); renderer.setRenderTarget(cl); renderer.render(sc, new T.Camera()); renderer.setRenderTarget(null); q.material.dispose(); }
  const maps = {}, U = { clouds: { value: cl.texture }, map: { value: null }, top: { value: new T.Vector3() }, hor: { value: new T.Vector3() }, west: { value: new T.Vector3() }, night: { value: 0 }, band: { value: new T.Vector2(ELO, EHI) }, hz: { value: HORIZON } };
  const sky = new T.Mesh(new T.SphereGeometry(40, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthTest: false, depthWrite: false, fog: false, toneMapped: false, uniforms: U,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `precision highp float;varying vec3 d;uniform sampler2D map,clouds;uniform vec3 top,hor,west;uniform float night,hz;uniform vec2 band;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec3 v=normalize(d);float el=degrees(asin(clamp(v.y,-1.,1.))),az=degrees(atan(v.x,-v.z)),e=max(el-hz,0.);
vec3 c=mix(hor,top,1.-exp(-e/21.));float w=smoothstep(-.1,1.,v.z);c+=west*w*exp(-e/11.);
vec2 cd=texture2D(clouds,vec2((az+180.)/360.,max(el,0.)/90.)).rg;float k=cd.r*smoothstep(1.,12.,e),lit=cd.g;
c=mix(c,mix(vec3(1.),vec3(.84,.88,.92),lit)*mix(1.,.27,night)+night*vec3(.0,.02,.06)+west*w*.4,k*mix(.8,.5,night));
if(night>.5){vec2 g=vec2(az*2.6,el*2.6);vec2 id=floor(g);float s=h(id);vec2 o=fract(g)-vec2(h(id+3.),h(id+7.))*.6-.2;c+=step(.965,s)*smoothstep(.075,.02,length(o))*smoothstep(12.,40.,e)*(1.-k)*vec3(.7,.75,.85);}
if(el>band.x&&el<band.y){vec4 m=texture2D(map,vec2((az+180.)/360.,(el-band.x)/(band.y-band.x)));c=mix(c,m.rgb,m.a);}
if(el<=band.x)c=hor;gl_FragColor=vec4(c,1.);}` }));
  sky.renderOrder = -10; sky.frustumCulled = false; const scenery = new T.Group(); scenery.add(sky, far, ownG, glow, restG, all, wires, ...slots); scene.add(scenery);
  const seg = new T.Line3(), pt = new T.Vector3(), rgb = (u, h) => { const k = parseInt(h.slice(1), 16); u.value.set((k >> 16) / 255, (k >> 8 & 255) / 255, (k & 255) / 255); };
  return {
    colliders: TREES.map(([x, z, h, k]) => [x, z, k ? h * .23 : .3]).concat([[2.13, FRONT - .5, .22], [2.05, FRONT - 1.3, .22]]), carBox: [8.4, 10.3, .1, 4.7], gate: GATES,
    time(night) {
      U.map.value = maps[+night] ??= paint(night); U.night.value = +night; rgb(U.top, night ? '#121a2a' : '#5f9bd0'); rgb(U.hor, night ? '#38455a' : '#cddde7'); rgb(U.west, night ? '#4a2c22' : '#0c0a04');
      const tint = night ? '#4a505a' : '#f3f3f3'; tinted.forEach(m => m.color.set(tint)); mt.fence.color.set(night ? '#565d68' : '#f6f6f6'); night ? mt.lit.color.set('#ffffff') : mt.lit.color.setRGB(.17, .32, .9); mt.shade.opacity = night ? .16 : .3; mt.soft.opacity = night ? .25 : .45; glow.visible = night; wires.material.color.set(night ? '#141a22' : '#3c4247');
      scene.fog.near = 150; scene.fog.far = night ? 800 : 1000; scene.fog.color.set(night ? '#38455a' : '#cddde7');
    },
    // in the overview, move aside anything standing between you and the house
    frame(cam, walk, target) { sky.position.copy(cam.position); seg.start.copy(cam.position); seg.end.copy(target); all.visible = walk; restG.visible = !walk; for (const s of slots) { if (walk) s.visible = false; else if (s.userData.street) s.visible = cam.position.y > 12 || cam.position.z < FRONT - 2.3; else if (s.userData.c.z < 9) s.visible = Math.sign(s.userData.c.x - MID) * (cam.position.x - MID) < 4; else { seg.closestPointToPoint(s.userData.c, true, pt); s.visible = pt.distanceTo(s.userData.c) > 13; } } ownG.visible = true; },
  };
}
