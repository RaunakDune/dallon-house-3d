import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildDaylight, daylight, daylightSteps, dimMap, duskSteps } from './daylight.js';
import { buildEnv } from './env.js';
import { furnishBedrooms, pictureMaterial, pictureTools } from './belongings.js';
import { paintPictures } from './wallart.js';
import { PX, CX, CY, SCALE, X, Z, wx, wz, ax, az, built, at, LOT, walls, diag, doors, rooms, lower, DROP, STAIR, PIT } from './plan.js';
const $ = s => document.querySelector(s), VW = () => $('main').clientWidth, VH = () => $('main').clientHeight;
const H = 2.5, HEAD = 2.08, LOW = 1.0, YARD = -.2, SLAB = -.22, SOFFIT = .35; // SLAB: basement ceiling. SOFFIT: how far the stairs' headroom reaches up into the living room bookcase

/* ---------- textures and materials ---------- */
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function tex(size, metres, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(1 / metres, 1 / metres); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
const planks = (cols, n, gap) => (g, s) => {
  const h = s / n;
  for (let i = 0; i < n; i++) {
    let x = -rnd() * s * .5;
    const x0 = x;
    while (x < s) {
      const w = s * (.35 + rnd() * .3);
      g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.fillRect(x, i * h, w, h);
      g.strokeStyle = 'rgba(60,30,10,.07)';
      for (let k = 0; k < 7; k++) { const y = i * h + rnd() * h; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + w * .3, y + rnd() * 6 - 3, x + w * .6, y + rnd() * 6 - 3, x + w, y); g.stroke(); }
      g.fillStyle = gap; g.fillRect(x, i * h, 1.5, h); x += w;
    }
    g.fillStyle = gap; g.fillRect(0, i * h, s, 1.5);
  }
};
const speck = (base, a, n) => (g, s) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${rnd() * a})`; g.fillRect(rnd() * s, rnd() * s, 2, 2); }
};
const tiles = (base, grout, n) => (g, s) => {
  g.fillStyle = grout; g.fillRect(0, 0, s, s); const k = s / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = base; g.fillRect(i * k + 1.5, j * k + 1.5, k - 3, k - 3); g.fillStyle = `rgba(0,0,0,${rnd() * .05})`; g.fillRect(i * k + 1.5, j * k + 1.5, k - 3, k - 3); }
};
const siding = (g, s) => {
  g.fillStyle = '#c3ccd0'; g.fillRect(0, 0, s, s); const n = 6, k = s / n;
  for (let i = 0; i < n; i++) { const q = g.createLinearGradient(0, i * k, 0, i * k + k); q.addColorStop(0, 'rgba(255,255,255,.22)'); q.addColorStop(.88, 'rgba(0,0,0,.02)'); q.addColorStop(1, 'rgba(20,30,40,.4)'); g.fillStyle = q; g.fillRect(0, i * k, s, k); }
};
const shingle = (g, s) => {
  g.fillStyle = '#3f444a'; g.fillRect(0, 0, s, s); const n = 8, k = s / n;
  for (let i = 0; i < n; i++) for (let j = -1; j < n; j++) { g.fillStyle = ['#4a5057', '#434950', '#50565d', '#3d4349'][Math.floor(rnd() * 4)]; g.fillRect(j * k + (i % 2) * k / 2 + 1, i * k + 1, k - 2, k - 3); }
};
const M = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .85, metalness: 0, ...o });
const TX = (map, o = {}) => M('#ffffff', { map, ...o });
const m = {
  paint: M('#fff', { vertexColors: true }), top: M('#33363a'), siding: TX(tex(512, 1.1, siding)), trim: M('#fbfbf9', { roughness: .6 }),
  glassTop: M('#9fd3e6'), glass: new T.MeshStandardMaterial({ color: '#bfe3ee', transparent: true, opacity: .2, roughness: .05, depthWrite: false }),
  wood: TX(tex(1024, 1.6, planks(['#b98d62', '#b18559', '#c0966b', '#ab7f55'], 12, 'rgba(70,40,20,.55)')), { roughness: .6 }),
  amyFloor: TX(tex(256, .7, speck('#b4b3ab', .16, 9000))), vicFloor: TX(tex(256, .7, speck('#cbc6bd', .14, 9000))), mcFloor: TX(tex(256, .7, speck('#a3a9b0', .16, 9000))),
  bathFloor: TX(tex(512, 1.2, tiles('#dfe5e6', '#aab4b6', 4)), { roughness: .4 }), kitFloor: TX(tex(512, 1.6, tiles('#d3cec4', '#a39d92', 4)), { roughness: .45 }),
  grass: TX(tex(512, 5, speck('#7f9a62', .13, 26000))), stone: M('#b6b6b5'), base: M('#8e9092'),
  roof: TX(tex(512, 2.2, shingle)), ceil: M('#f7f6f3'),
  oak: TX(tex(512, 1.4, planks(['#c49a6c', '#c1966a', '#c89f72'], 3, 'rgba(90,55,25,.18)')), { roughness: .6 }),
  walnut: TX(tex(512, 1.4, planks(['#74503a', '#704c37', '#7a553e'], 3, 'rgba(40,20,10,.25)')), { roughness: .55 }),
  white: M('#f4f3f0', { roughness: .5 }), porcelain: M('#ffffff', { roughness: .18 }), counter: M('#dcdad4', { roughness: .35 }), cab: M('#5f7480', { roughness: .6 }),
  steel: M('#b9bec2', { roughness: .3, metalness: .6 }), dark: M('#26292d', { roughness: .5 }), black: M('#111315', { roughness: .35 }), grey: M('#8a9096'),
  linen: M('#f6f4ef'), amy: M('#8f3f43'), amyRug: M('#6e6a66'), vic: M('#e2b13c'), vicRug: M('#6f7f93'), mc: M('#3f5670'),
  livRug: TX(tex(256, .5, speck('#6d7780', .18, 9000))), sofa: M('#4c5f63'), sofa2: M('#5b7075'), arm: M('#a8693f'), red: M('#c23b34'),
  b1: M('#a34a3e'), b2: M('#3f6a80'), b3: M('#d2a544'), b4: M('#4d7358'), b5: M('#e6dfd0'), well: M('#a3a19b'), jar: M('#e9dcc0', { emissive: '#ffcf8a', emissiveIntensity: 0 }), unseen: new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide }),
};

m.paint.shadowSide = m.siding.shadowSide = T.DoubleSide; // stops light leaking through wall corners

/* ---------- static geometry, merged by material ---------- */
// Wall paint is a single material, and every face carries its own colour. The hall colour runs through all the corridors and closets, the
// stairs, and the living room, which is open to the hallway
const tint = hex => ({ tint: new T.Color(hex) }), WHITE = tint('#f0eeea'), HALLWAYS = tint('#e1d7c6'), COATS = {
  "Amy's room": tint('#dccfc7'), "Victoria's room": tint('#c5ced5'), "Mark & Carol's room": tint('#cacebf'), Bathroom: tint('#ccd5d1'), Kitchen: tint('#e7dfcd'), 'Dining room': tint('#d6c8ab'),
  'Spare room': tint('#d3cbc0'), 'Basement bathroom': tint('#d3d8d8') };
function coat(x, y, list) { // the colour of the room at a point on the plan
  for (const r of list) { const p = r.p; let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; if (c) return COATS[r.n] || HALLWAYS; }
}
const scene = new T.Scene(), sets = {};
let cur = 'house';
function put(geo, mat, mx) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone(); if (mx) g.applyMatrix4(mx);
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const flat = ay > .8;
    uv[i * 2] = flat ? p.getX(i) : ax > az ? p.getZ(i) : p.getX(i); uv[i * 2 + 1] = flat ? p.getZ(i) : p.getY(i);
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  const own = mat.tint; if (own) mat = m.paint;
  if (mat === m.paint) { const { r, g: gr, b } = (own || WHITE.tint), c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { c[i * 3] = r; c[i * 3 + 1] = gr; c[i * 3 + 2] = b; } g.setAttribute('color', new T.BufferAttribute(c, 3)); }
  const s = sets[cur] ??= new Map(); if (!s.has(mat)) s.set(mat, []); s.get(mat).push(g);
}
const mat4 = (x, y, z, ry = 0) => new T.Matrix4().makeRotationY(ry).setPosition(x, y, z);
let frame = null; // optional parent transform for rotated pieces
const place = (g, mt, x, y, z, ry = 0) => { const k = mat4(x, y, z, ry); put(g, mt, frame ? frame.clone().multiply(k) : k); };
const box = (x0, x1, y0, y1, z0, z1, mt, rad = 0) => {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  place(rad ? new RoundedBoxGeometry(w, h, d, rad < .025 ? 1 : 2, Math.min(rad, w / 2.01, h / 2.01, d / 2.01)) : new T.BoxGeometry(w, h, d), mt, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
};
const cyl = (x, y0, y1, z, r0, mt, r1 = r0, seg = 28) => place(new T.CylinderGeometry(r1, r0, y1 - y0, seg), mt, x, (y0 + y1) / 2, z);
// box with a different material per side
function sides(x0, x1, y0, y1, z0, z1, f) {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, R = T.MathUtils.degToRad;
  const P = (a, b, rx, ry, x, y, z, mt) => { if (mt === 'none') return; const k = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, 0)).setPosition(x, y, z); put(new T.PlaneGeometry(a, b), mt, frame ? frame.clone().multiply(k) : k); };
  P(d, h, 0, R(90), x1, cy, cz, f['+x'] || f.all); P(d, h, 0, R(-90), x0, cy, cz, f['-x'] || f.all);
  P(w, h, 0, 0, cx, cy, z1, f['+z'] || f.all); P(w, h, 0, R(180), cx, cy, z0, f['-z'] || f.all);
  P(w, d, R(-90), 0, cx, y1, cz, f['+y'] || f.all); P(w, d, R(90), 0, cx, y0, cz, f['-y'] || f.all);
}

/* ---------- walls: full height and cut low ---------- */
const rects = [], segs = []; let solids = rects; // things you bump into, in plan pixels
const UP = { h: H, head: HEAD, out: m.siding };
function buildWall([x0, x1, y0, y1, dir, ops, out = [], look = {}], low, solid, V = UP) {
  const h = low ? LOW : V.h, f = { all: m.paint, '+y': m.top }; out.forEach(s => f[s] = V.out); for (const [s, k] of Object.entries(look)) f[s] = V[k];
  const list = V === UP ? rooms : lower.rooms, along = dir === 'x', a0 = along ? x0 : y0, a1 = along ? x1 : y1;
  const seg = (a, b, lo, hi, f1 = f) => { const ff = { ...f1 }, neg = along ? '-x' : '-z', pos = along ? '+x' : '+z'; const buried = !along && out.length, into = V === UP && out.length ? 0 : 1.5; // walls run a little into the ones they meet, but the outside ones are flush at the corners
    if (a !== a0) delete ff[neg]; else { a -= into; if (buried) ff[neg] = 'none'; } if (b !== a1) delete ff[pos]; else { b += into; if (buried) ff[pos] = 'none'; }
    for (const o of ops) if (o.t === 'u') { if (o.a === b) ff[pos] = HALLWAYS; if (o.b === a) ff[neg] = HALLWAYS; } // the opening over the basement stairs has no trim
    // paint each long side in the colour of the room it faces. The sides of the openings stay white, like the trim
    for (const s of [-1, 1]) { const k = (s > 0 ? '+' : '-') + (along ? 'z' : 'x'); if ((ff[k] || ff.all) !== m.paint) continue; const at = along ? s > 0 ? y1 : y0 : s > 0 ? x1 : x0, o = at + s * 12, cuts = [a, ...new Set(list.flatMap(r => r.p.map(q => q[along ? 0 : 1])).filter(q => q > a && q < b).sort((q, r) => q - r)), b];
      let from = a, was; const lay = (to, c) => { const w = (to - from) / PX, mid = (from + to) / 2; put(new T.PlaneGeometry(w, hi - lo), c, mat4(X(along ? mid : at), (lo + hi) / 2, Z(along ? at : mid), along ? s > 0 ? 0 : Math.PI : s * Math.PI / 2)); };
      for (let i = 1; i < cuts.length; i++) { const mid = (cuts[i - 1] + cuts[i]) / 2, c = (along ? coat(mid, o, list) : coat(o, mid, list)) || was || HALLWAYS; if (was && c !== was) { lay(cuts[i - 1], was); from = cuts[i - 1]; } was = c; } lay(b, was); ff[k] = 'none'; }
    for (const [k, end, s] of [[neg, a0, -1], [pos, a1, 1]]) if (ff[k] === undefined && (s < 0 ? a < a0 : b > a1)) ff[k] = (along ? coat(end + s * 12, (y0 + y1) / 2, list) : coat((x0 + x1) / 2, end + s * 12, list)) || HALLWAYS;
    return along ? sides(X(a), X(b), lo, hi, Z(y0), Z(y1), ff) : sides(X(x0), X(x1), lo, hi, Z(a), Z(b), ff); };
  const lay = (a, b) => solid && solids.push(along ? [a, b, y0, y1] : [x0, x1, a, b]);
  let c = a0;
  for (const o of ops) {
    if (o.a > c) { seg(c, o.a, 0, h); lay(c, o.a); }
    if (o.t === 'w') {
      const SILL = o.small ? low ? LOW : V.sill : o.big ? .84 : 1, HEAD = V.top || V.head;
      seg(o.a, o.b, 0, SILL, { ...f, '+y': low ? o.small ? m.top : m.glassTop : m.trim }); lay(o.a, o.b);
      if (!low) {
        seg(o.a, o.b, HEAD, h, { ...f, '-y': m.trim });
        const mid = (along ? y0 + y1 : x0 + x1) / 2, t = 5, e = (along ? y1 - y0 : x1 - x0) / 2 + 4;
        const bar = (a, b, lo, hi, q = t, mt = m.trim) => along ? box(X(a), X(b), lo, hi, Z(mid - q), Z(mid + q), mt) : box(X(mid - q), X(mid + q), lo, hi, Z(a), Z(b), mt);
        bar(o.a, o.a + 9, SILL, HEAD); bar(o.b - 9, o.b, SILL, HEAD); bar(o.a, o.b, SILL, SILL + .05); bar(o.a, o.b, HEAD - .05, HEAD);
        for (const i of o.big ? [.24, .76] : o.b - o.a > 150 ? [.5] : []) { const k = o.a + (o.b - o.a) * i; bar(k - 4, k + 4, SILL, HEAD); }
        bar(o.a, o.b, SILL, HEAD, .8, m.glass);
        bar(o.a - 6, o.b + 6, SILL - .03, SILL, e);
      }
    } else if (o.t === 'u') { seg(o.a, o.b, SOFFIT, h, { ...f, '-x': 'none', '+x': 'none' }); lay(o.a, o.b); }
    else if (!low) seg(o.a, o.b, V.head, h, { ...f, '-y': m.trim });
    c = o.b;
  }
  if (c < a1) { seg(c, a1, 0, h); lay(c, a1); }
}
function buildDiag(low, solid) {
  const [ax, ay] = diag.a, [bx, by] = diag.b, L = Math.hypot(bx - ax, by - ay) / PX, th = .074, h = low ? LOW : H, f = { all: m.paint, '+y': m.top, '+z': HALLWAYS, '-z': COATS["Amy's room"] };
  frame = mat4(X(ax), 0, Z(ay), Math.atan2(-(by - ay), bx - ax));
  sides(0, L * diag.d0, 0, h, -th, th, f); sides(L * diag.d1, L, 0, h, -th, th, f);
  if (!low) sides(L * diag.d0, L * diag.d1, HEAD, h, -th, th, { ...f, '-y': m.trim });
  frame = null;
  const at = t => [ax + (bx - ax) * t, ay + (by - ay) * t];
  if (solid) segs.push({ a: at(0), b: at(diag.d0), r: 14 }, { a: at(diag.d1), b: at(1), r: 14 });
}
cur = 'full'; walls.forEach(q => buildWall(q, 0, 1)); buildDiag(0, 1);
const wallRects = rects.length; const bend = t => [0, 1].map(i => (diag.a[i] + (diag.b[i] - diag.a[i]) * t - [CX, CY][i]) / PX);
const bends = [[...bend(0), ...bend(diag.d0)], [...bend(diag.d1), ...bend(1)]], day = buildDaylight(walls, rects, bends); cur = 'low'; walls.forEach(q => buildWall(q, 1)); buildDiag(1);

/* ---------- floors, ground, roof ---------- */
cur = 'house';
const flat = (poly, y, mt, holes = [], down) => {
  const s = new T.Shape(poly.map(p => new T.Vector2(X(p[0]), -Z(p[1])))); holes.forEach(h => s.holes.push(new T.Path(h.map(p => new T.Vector2(X(p[0]), -Z(p[1]))))));
  const g = new T.ShapeGeometry(s); if (down) { g.index.array.reverse(); g.attributes.normal.array.forEach((v, i, a) => a[i] = -v); }
  put(g, mt, new T.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, y, 0));
};
const R = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]], stair = R(942, 1093, 1466, 1805);
built(() => flat(R(13, 2163, 13, 2581), 0, m.wood, [stair]));
flat(rooms[0].p, .004, m.amyFloor); flat(rooms[1].p, .004, m.vicFloor); flat(rooms[2].p, .004, m.mcFloor); flat(rooms[3].p, .004, m.bathFloor); flat(rooms[4].p, .004, m.kitFloor);
built(() => [[13, 2163, 13, 20], [13, 2163, 2574, 2581], [13, 20, 13, 2581], [2156, 2163, 13, 2581]].forEach(q => box(X(q[0]), X(q[1]), -.3, -.002, Z(q[2]), Z(q[3]), m.base)));
const px = v => v * PX + 1088, pz = v => v * PX + 1297, walkEnd = pz(LOT.f + .7); // metres back to plan pixels
flat(R(px(LOT.l), px(LOT.r), pz(LOT.b), walkEnd), YARD, m.grass, [R(wx(20), wx(2156), wz(20), wz(2574)), R(px(PIT.x0), px(PIT.x1 + .12), pz(PIT.z0), pz(PIT.end + .1))]);
built(() => { box(X(1440), X(1765), YARD, -.04, Z(2581), Z(2790), m.stone, .01); box(X(1500), X(1705), YARD, -.185, Z(2790), LOT.f + .7, m.stone);
box(X(2163), X(2370), YARD, -.04, Z(810), Z(1030), m.stone, .01);
});
// the basement stairs. The flight and its walls belong to the house, the basement itself is loaded separately
const facing = (w, h, x, y, z, mt, rx, ry = 0) => put(new T.PlaneGeometry(w, h), mt, new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, 0)).setPosition(x, y, z));
const flight = (from, to, y = 0) => { const { x0, x1, z0, n, tread } = STAIR, rise = DROP / n; for (let i = from; i < to; i++) { const t = y - rise * (i + 1), z = z0 + i * tread; box(x0, x1, t - .23, t - .035, z, z + tread, m.trim); box(x0, x1, t - .035, t, z - .022, z + tread, m.oak); } };
{ const { x0, x1, z0, end, edge } = STAIR, q = Math.PI / 2, w = x1 - x0, cx = (x0 + x1) / 2, zw = Z(wz(1720)), zs = 2.945;
  flight(0, 10); box(x0, x1, -.2, -.003, z0 - .04, z0, m.trim);
  for (const [x, r] of [[x0, q], [x1, -q]]) { facing(edge - z0 + .06, DROP, x, -DROP / 2, (edge + z0 - .06) / 2, HALLWAYS, 0, r); facing(zs - zw, SOFFIT, x, SOFFIT / 2, (zs + zw) / 2, HALLWAYS, 0, r); }
  facing(w, zs - Z(wz(1747)), cx, SOFFIT, (zs + Z(wz(1747))) / 2, HALLWAYS, q); facing(w, SOFFIT - SLAB, cx, (SOFFIT + SLAB) / 2, zs, HALLWAYS, 0, 2 * q); facing(w, end - zs, cx, SLAB, (end + zs) / 2, HALLWAYS, q);
  put(new T.CylinderGeometry(.021, .021, 2.86, 10), m.oak, new T.Matrix4().makeRotationX(q * 1.5).setPosition(x0 + .07, -.09, 1.95)); for (const z of [1.05, 1.95, 2.8]) box(x0, x0 + .06, .855 - (z - 1), .88 - (z - 1), z - .012, z + .012, m.dark); }
// a kerb and a grate in the yard over each basement window
for (const [a, b, c, d, dir, ops, out] of lower.walls) for (const o of ops) if (o.small) { const s = out.find(q => q[1] === (dir === 'x' ? 'z' : 'x')), k = (o.a + o.b) / 2, side = s[0] === '+' ? 1 : -1, x = dir === 'x' ? X(k) : X(side > 0 ? b : a), z = dir === 'x' ? Z(side > 0 ? d : c) : Z(k), ry = dir === 'x' ? side > 0 ? 0 : Math.PI : side * Math.PI / 2;
  frame = mat4(x, YARD, z, ry); place(new T.CircleGeometry(.6, 14, Math.PI, Math.PI).rotateX(-Math.PI / 2), m.dark, 0, .012, 0); place(new T.TorusGeometry(.6, .03, 5, 14, Math.PI).rotateX(Math.PI / 2), m.steel, 0, .03, 0); for (let i = -4; i <= 4; i++) { const u = i * .125, r = Math.sqrt(.36 - u * u); box(u - .009, u + .009, .02, .04, 0, r, m.steel); } frame = null; }
// the way into the basement from the yard: concrete steps down along the house to a landing with a drain, and a railing around the drop
const PITLIGHT = new T.PointLight('#ffd9a0', 0, 3.4, 1.5); // daylight.js knows it by its 1.5
{ const { x0, x1, z0, foot, end, door: [da, db] } = PIT, q = Math.PI / 2, face = (a, b, lo, hi) => facing(b - a, hi - lo, x0 + .012, (lo + hi) / 2, (a + b) / 2, m.well, 0, q), HD = -DROP + 1.98;
  box(x0, x1, YARD - .21, YARD + .004, z0 - .3, z0, m.stone); for (let i = 0; i < 10; i++) box(x0, x1, YARD - .2 * (i + 1) - .22, YARD - .2 * (i + 1), z0 + i * .2 - .015, z0 + (i + 1) * .2, m.stone); box(x0, x1, -DROP - .05, -DROP, foot, end, m.stone);
  cyl((x0 + x1) / 2 + .1, -DROP, -DROP + .006, (foot + end) / 2, .09, m.dark, .09, 20); for (let i = -2; i <= 2; i++) box((x0 + x1) / 2 + .1 + i * .03 - .006, (x0 + x1) / 2 + .1 + i * .03 + .006, -DROP + .006, -DROP + .01, (foot + end) / 2 - .07, (foot + end) / 2 + .07, m.steel);
  facing(end - z0, DROP + YARD + .1, x1, (YARD + .1 - DROP) / 2, (z0 + end) / 2, m.well, 0, -q); facing(x1 - x0, DROP + YARD + .1, (x0 + x1) / 2, (YARD + .1 - DROP) / 2, end, m.well, 0, 2 * q);
  box(x1 - .015, x1 + .12, YARD - .05, YARD + .1, z0 - .02, end + .1, m.stone, .01); box(x0, x1 - .015, YARD - .05, YARD + .1, end - .015, end + .1, m.stone, .01);
  face(z0, da, -DROP, -.004); face(da, db, HD, -.004); face(db, end, -DROP, -.004); for (const [a, b, lo, hi] of [[da - .05, da, -DROP, HD + .05], [db - .02, db, -DROP, HD + .05], [da, db, HD, HD + .05]]) box(x0, x0 + .03, lo, hi, a, b, m.trim);
  const bar = (a, b, r = .018) => { const A = new T.Vector3(...a), d = new T.Vector3(...b).sub(A), L = d.length(); put(new T.CylinderGeometry(r, r, L, 8), m.dark, new T.Matrix4().compose(A.addScaledVector(d, .5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1))); }, g = YARD + .1, rx = x1 + .06, rz = end + .05;
  for (const z of [z0 + .05, z0 + 1.03, z0 + 2.0, rz]) bar([rx, g, z], [rx, g + .9, z]); bar([x0 + .06, g, rz], [x0 + .06, g + .9, rz]); for (const y of [.32, .61, .9]) { bar([rx, g + y, z0 + .05], [rx, g + y, rz], y > .8 ? .022 : .012); bar([rx, g + y, rz], [x0 + .06, g + y, rz], y > .8 ? .022 : .012); }
  bar([x0 + .08, YARD + .85, z0 - .05], [x0 + .08, -DROP + .95, foot - .05], .02); for (const t of [.12, .5, .88]) { const y = YARD + .85 + (-DROP + .95 - YARD - .85) * t, z = z0 - .05 + (foot - z0) * t; box(x0, x0 + .08, y - .035, y - .015, z - .012, z + .012, m.dark); }
  // a jar light over the door
  const lz = (da + db) / 2; box(x0, x0 + .05, .1, .2, lz - .05, lz + .05, m.dark, .008); cyl(x0 + .1, .16, .2, lz, .05, m.dark, .04, 14); cyl(x0 + .1, .02, .16, lz, .035, m.jar, .045, 14); PITLIGHT.position.set(x0 + .2, -.02, lz); }
cur = 'roof';
built(() => { const o = 75, x0 = X(13 - o), x1 = X(2163 + o), z0 = Z(13 - o), z1 = Z(2581 + o), y0 = H + .12, y1 = H + 2.5, cx = (x0 + x1) / 2, ins = (x1 - x0) / 2;
  const a = [x0, y0, z0], b = [x1, y0, z0], c = [x1, y0, z1], d = [x0, y0, z1], e = [cx, y1, z0 + ins], f = [cx, y1, z1 - ins];
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([a, e, b, d, c, f, a, d, f, a, f, e, b, e, f, b, f, c].flat(), 3)); g.computeVertexNormals();
  put(g, m.roof); box(x0, x1, H + .02, y0, z0, z1, m.trim); });
cur = 'ceiling'; for (const [a, b, c, d, dir, , out = []] of walls) if (!out.length) { const x = dir === 'x', q = x ? (X(b) - X(a)) : (Z(d) - Z(c)); put(new T.PlaneGeometry(q, .4), m.unseen, new T.Matrix4().makeRotationY(x ? 0 : Math.PI / 2).setPosition((X(a) + X(b)) / 2, H + .1, (Z(c) + Z(d)) / 2)); } // unseen: keeps light from slipping over the walls
{ const [ax, az] = diag.a, [bx, bz] = diag.b; put(new T.PlaneGeometry(Math.hypot(bx - ax, bz - az) / PX, .4), m.unseen, new T.Matrix4().makeRotationY(Math.atan2(-(bz - az), bx - ax)).setPosition((X(ax) + X(bx)) / 2, H + .1, (Z(az) + Z(bz)) / 2)); }
built(() => flat(R(13, 2163, 13, 2581), H - .002, m.ceil, [], true)); // faces down, so lamps in other rooms can't light it through the walls

/* ---------- garage, at the end of the driveway ---------- */
const GAR = [7.5, 11.1, -12.6, -7.1]; // x0, x1, z0, z1 in metres
{ cur = 'house'; const [x0, x1, z0, z1] = GAR, cx = (x0 + x1) / 2, h = 2.35, rise = 1.05, half = (x1 - x0) / 2, o = .28, y1 = YARD + h, slope = Math.atan(rise / half), run = Math.hypot(half + o, (half + o) * rise / half);
  sides(x0, x1, YARD, y1, z0, z1, { all: m.siding, '+y': 'none', '-y': 'none' }); box(x0 - .02, x1 + .02, YARD, YARD + .12, z0 - .02, z1 - .001, m.base);
  for (const [z, s] of [[z1, 1], [z0, -1]]) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([cx - s * half, y1, z, cx + s * half, y1, z, cx, y1 + rise, z], 3)); g.computeVertexNormals(); put(g, m.siding); }
  for (const s of [-1, 1]) { put(new T.BoxGeometry(run, .1, z1 - z0 + .5), m.roof, new T.Matrix4().makeRotationZ(-s * slope).setPosition(cx + s * (half + o) / 2, y1 + rise / 2 - o * rise / half / 2 + .05, (z0 + z1) / 2)); 
    for (const z of [z0 - .26, z1 + .26]) put(new T.BoxGeometry(run, .16, .03), m.trim, new T.Matrix4().makeRotationZ(-s * slope).setPosition(cx + s * (half + o) / 2, y1 + rise / 2 - o * rise / half / 2 + .02, z)); }
  put(new T.BoxGeometry(.13, .13, z1 - z0 + .5), m.roof, new T.Matrix4().makeRotationZ(Math.PI / 4).setPosition(cx, y1 + rise + .055, (z0 + z1) / 2)); // ridge
  for (const z of [z0 - .26, z1 + .26]) put(new T.BoxGeometry(.12, .12, .034), m.trim, new T.Matrix4().makeRotationZ(Math.PI / 4).setPosition(cx, y1 + rise + .03, z));
  for (const x of [x0, x1]) for (const z of [z0, z1]) box(x - .05, x + .05, YARD + .12, y1 - .02, z - .05, z + .05, m.trim);
  // the big door: four panels, each with a shadow gap, and a lift handle
  const w = 1.25; box(cx - w - .12, cx + w + .12, YARD, YARD + 2.2, z1, z1 + .03, m.trim); for (let i = 0; i < 4; i++) box(cx - w, cx + w, YARD + .02 + i * .52, YARD + .52 + i * .52, z1 + .02, z1 + .06, m.white, .012); box(cx - .13, cx + .13, YARD + .34, YARD + .38, z1 + .06, z1 + .09, m.dark);
  // side door and window facing the back yard
  box(x0 - .03, x0, YARD, YARD + 2.1, z1 - 2.0, z1 - 1.0, m.trim); box(x0 - .06, x0 - .02, YARD + .02, YARD + 2.02, z1 - 1.92, z1 - 1.08, m.cab); box(x0 - .1, x0 - .05, YARD + .98, YARD + 1.02, z1 - 1.86, z1 - 1.8, m.steel);
  box(x0 - .03, x0, YARD + 1.1, YARD + 1.95, z1 - 4.1, z1 - 3.1, m.trim); box(x0 - .04, x0 - .02, YARD + 1.17, YARD + 1.88, z1 - 4.03, z1 - 3.17, m.dark); box(x0 - .05, x0 - .03, YARD + 1.17, YARD + 1.88, z1 - 3.62, z1 - 3.58, m.trim); }

// Hallway lamp. Its light reached the kitchen walls through the doorway and left hard-edged stripes above the counters.
// An unseen shade close to the lamp stops that part. Light heading for the kitchen floor still gets through.
const HALL = [wx(1235), wz(1080), 2.3];
{ cur = 'roof'; const [x, y, h] = HALL, a = 46, u = (v, q) => a / (wx(q) - x) * v; // the doorway as seen from the lamp, drawn a hand's width away from it
  const pane = (l, r, lo, hi) => put(new T.PlaneGeometry((r - l) / PX, hi - lo), m.unseen, new T.Matrix4().makeRotationY(Math.PI / 2).setPosition(X(x + a), h + (lo + hi) / 2, Z(y + (l + r) / 2)));
  pane(u(wz(974.7) - y, 1388), u(wz(1120.4) - y, 1388), u(1.55 - h, 1388), u(HEAD - h, 1358)); pane(u(wz(972) - y, 1358), u(wz(1123) - y, 1358), u(HEAD - h, 1354), u(HEAD - h, 1358));
  // and one in the doorway of the dim basement stairs: it stops the lamp from drawing a bright stripe down the wall there. A patch of the landing stays lit
put(new T.PlaneGeometry((wz(1411) - wz(1276)) / PX + .06, HEAD - .57), m.unseen, new T.Matrix4().makeRotationY(Math.PI / 2).setPosition(X(wx(1093) - .3), (HEAD + .63) / 2, Z((wz(1411) + wz(1276)) / 2 + 5))); } // the second evens out the top edge

/* ---------- furniture ---------- */
cur = 'house';
const up = f => { cur = 'upper'; f(); cur = 'house'; }; // hung on the walls, hidden when they are cut low
const hit = (a, b, c, d) => solids.push([ax(a), ax(b), az(c), az(d)]); hit(px(GAR[0]), px(GAR[1]), pz(GAR[2]), pz(GAR[3]));
const B = (a, b, c, d, y0, y1, mt, rad = .008) => box(X(a), X(b), y0, y1, Z(c), Z(d), mt, rad);
const legs = (a, b, c, d, h, mt, t = 8, i = 6) => [[a + i, c + i], [b - i - t, c + i], [a + i, d - i - t], [b - i - t, d - i - t]].forEach(([x, y]) => B(x, x + t, y, y + t, 0, h, mt, 0));
// chest of drawers. face: side the drawers are on
function drawers(a, b, c, d, h, face, cols, rowsN, mt = m.oak, knob = m.dark) {
  hit(a, b, c, d); B(a, b, c, d, .05, h, mt); B(a + 5, b - 5, c + 5, d - 5, 0, .05, m.dark, 0);
  const vert = face[1] === 'x', s0 = vert ? c : a, s1 = vert ? d : b;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rowsN; j++) {
    const p = s0 + 4 + (s1 - s0 - 8) * i / cols + 2, q = s0 + 4 + (s1 - s0 - 8) * (i + 1) / cols - 2, lo = .08 + (h - .12) * j / rowsN + .008, hi = .08 + (h - .12) * (j + 1) / rowsN - .008, k = (p + q) / 2, y = (lo + hi) / 2;
    const e = { '+x': b, '-x': a, '+y': d, '-y': c }[face], g = face[0] === '+' ? 1 : -1, t0 = Math.min(e, e + 3 * g), t1 = Math.max(e, e + 3 * g), u0 = Math.min(e + 3 * g, e + 7 * g), u1 = Math.max(e + 3 * g, e + 7 * g);
    vert ? (B(t0, t1, p, q, lo, hi, mt), B(u0, u1, k - 10, k + 10, y - .01, y + .01, knob, 0)) : (B(p, q, t0, t1, lo, hi, mt), B(k - 10, k + 10, u0, u1, y - .01, y + .01, knob, 0));
  }
}
const spines = [m.b1, m.b2, m.b3, m.b4, m.b5, m.dark, m.grey];
// open bookcase. back: side against the wall
function shelf(a, b, c, d, h, back, mt = m.oak, n = Math.max(1, Math.round(h / .36)), fill = .8, base = 0) { // base: this much at the bottom is a closed cupboard, left empty inside
  hit(a, b, c, d); const t = 4, vert = back[1] === 'x';
  if (vert) { B(a, b, c, c + t, 0, h, mt, 0); B(a, b, d - t, d, 0, h, mt, 0); back[0] === '-' ? B(a, a + 2, c, d, 0, h, mt, 0) : B(b - 2, b, c, d, 0, h, mt, 0); }
  else { B(a, a + t, c, d, 0, h, mt, 0); B(b - t, b, c, d, 0, h, mt, 0); back[0] === '-' ? B(a, b, c, c + 2, base, h, mt, 0) : B(a, b, d - 2, d, 0, h, mt, 0); }
  const s0 = (vert ? c : a) + t, s1 = (vert ? d : b) - t, L = s1 - s0, parts = Math.max(1, Math.round(L / 170));
  for (let i = 1; i < parts; i++) { const k = s0 + L * i / parts; vert ? B(a, b, k - 2, k + 2, 0, h, mt, 0) : B(k - 2, k + 2, c, d, base, h, mt, 0); }
  if (base) for (let i = 0; i < parts; i++) { const p = a + t + (b - a - 2 * t) * i / parts, q = a + t + (b - a - 2 * t) * (i + 1) / parts; B(p, q, d - 3, d - .5, 0, base + .01, mt, 0); B(p + 3, q - 3, d - 2, d + .6, .05, base - .005, mt, .003); B(i ? p + 8 : q - 12, i ? p + 12 : q - 8, d, d + 4, base - .1, base - .06, m.dark, 0); }
  for (let j = 0; j <= n; j++) {
    const y = .04 + (h - .04) * j / n; if (j || !base) B(a, b, c, d, y - .025, y, mt, 0); if (j === n) break;
    const room = (h - .04) / n - .05;
    for (let i = 0; i < parts; i++) {
      let p = s0 + L * i / parts + 5; const end = s0 + L * (i + 1) / parts - 5, stop = p + (end - p) * (rnd() < fill ? .55 + rnd() * .4 : .15);
      while (p < stop) { const w = 4 + rnd() * 5, bh = room * (.62 + rnd() * .3), s = spines[Math.floor(rnd() * spines.length)], dp = Math.min(34, (vert ? b - a : d - c) - 10);
        const lo = (vert ? (back[0] === '-' ? a : b - dp - 6) : (back[0] === '-' ? c : d - dp - 6)) + 3; if (p + w > end) break; if (base && !j) { p += w + .6; continue; }
        vert ? B(lo, lo + dp, p, p + w, y, y + bh, s, 0) : B(p, p + w, lo, lo + dp, y, y + bh, s, 0); p += w + .6; }
    }
  }
}
// bed. head: side the pillows are on
// bed fabrics cast shadows from both faces, so no line of light shows where a pillow meets the sheet
[m.linen, m.amy, m.vic, m.mc].forEach(q => q.shadowSide = T.DoubleSide);
// soft shapes for the beds. A pillow is two domed faces sharing one seam, with the corners pulled out a little
function pillow(depth, width, thick, n = 4, k = 5) {
  const pos = [], ix = [], id = [[], []], ease = v => Math.sin(v * Math.PI / 2);
  for (const f of [0, 1]) for (let i = 0; i <= 2 * n; i++) for (let j = 0; j <= 2 * k; j++) {
    const u = ease(i / n - 1), v = ease(j / k - 1), seam = i % (2 * n) === 0 || j % (2 * k) === 0, at = i * (2 * k + 1) + j; if (f && seam) { id[1][at] = id[0][at]; continue; }
    id[f][at] = pos.length / 3; const h = thick * Math.sqrt((1 - u ** 4) * (1 - v ** 4)) * (f ? -.6 : 1);
    pos.push(u * depth / 2 * (1 - .06 * (1 - v ** 4)), h, v * width / 2 * (1 - .035 * (1 - u ** 4)));
  }
  for (const f of [0, 1]) for (let i = 0; i < 2 * n; i++) for (let j = 0; j < 2 * k; j++) { const o = q => id[f][q], a = o(i * (2 * k + 1) + j), b = o((i + 1) * (2 * k + 1) + j), c = o((i + 1) * (2 * k + 1) + j + 1), d = o(i * (2 * k + 1) + j + 1); ix.push(...(f ? [a, b, c, a, c, d] : [a, c, b, a, d, c])); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// Bedding laid over a mattress: x runs towards the pillows. xs lists [position, how far the cloth has dropped there].
// Every layer follows the same folds, so a sheet, a duvet and a throw can lie on each other without cutting through
function drape(xs, half, top, low, seed) {
  const r = .06, zs = [], D = top - low; for (const s of [-1, 1]) { const e = [[half, D], [half + .004, D * .5]]; for (let i = 0; i <= 3; i++) { const t = i / 3 * Math.PI / 2; e.push([half - r + r * Math.cos(t), r - r * Math.sin(t)]); } if (s > 0) e.reverse(); zs.push(...e.map(([z, y]) => [z * s, y])); if (s < 0) for (let i = 1; i < 6; i++) zs.push([(half - r) * (i / 3 - 1), 0]); }
  const pos = [], ix = [], N = zs.length; for (const [x, a] of xs) for (const [z, b] of zs) {
    const flat = Math.max(0, 1 - (a + b) / .05), hang = Math.min(1, b / D), fold = .007 * Math.sin(6.5 * x + 3.1 * z + 1.3 * Math.sin(4 * z + seed) + seed) + .006 * Math.sin(-4.2 * x + 8.3 * z + seed * 2) + .003 * Math.sin(15 * x + 5 * z);
    pos.push(x, Math.max(low, top - a - b + flat * (fold + .016 * (1 - (z / half) ** 2))), z - Math.sign(z) * hang * (.006 + .006 * Math.sin(11 * x + seed)));
  }
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < N - 1; j++) { const a = i * N + j, b = a + N; ix.push(a, a + 1, b + 1, a, b + 1, b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function bed(a, b, c, d, head, cover, throwCloth, wide) {
  hit(a, b, c, d);
  const v = head[1] === 'y', L = v ? d - c : b - a, W = v ? b - a : d - c;
  frame = mat4(X((a + b) / 2), 0, Z((c + d) / 2), { '+x': 0, '+y': -Math.PI / 2, '-x': Math.PI, '-y': Math.PI / 2 }[head]);
  const l = L / PX / 2, w = W / PX / 2, q = (x0, x1, z0, z1, y0, y1, mt, r = 0) => box(x0, x1, y0, y1, z0, z1, mt, r);
  // frame: rails, a footboard, and a headboard with posts and a cap
  q(-l + .03, l - .05, -w, w, .12, .3, m.walnut); q(-l, -l + .04, -w, w, .08, .4, m.walnut); q(l - .045, l - .012, -w + .03, w - .03, .2, .93, m.walnut); q(l - .062, l, -w, w, .92, .97, m.walnut, .012);
  for (const s of [-1, 1]) { const z = s * (w - .025); q(l - .055, l, z - .025, z + .025, 0, .93, m.walnut); q(-l, -l + .045, z - .025, z + .025, 0, .43, m.walnut); }
  // bedding, from the bottom up
  const half = w - .012, seed = a % 7, foot = -l + .045, open = l - .68, span = (x0, x1, n) => Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, 0]), edge = (x0, x1, n, t) => [[x0 - .012, t], [x0 - .006, t * .3], ...span(x0, x1, n), [x1 + .006, t * .3], [x1 + .012, t]];
  const lay = (xs, top, mt, inset = 0) => place(drape(xs, half - inset, top, .29, seed), mt, 0, 0, 0);
  lay([...span(open - .1, l - .12, 3), [l - .075, .012], [l - .055, .05]], .525, m.linen, .012);
  lay([[foot, .27], [foot + .004, .12], [foot + .02, .035], [foot + .055, .006], ...span(foot + .1, open, 11), [open + .012, .008], [open + .018, .03]], .56, cover, .004);
  lay(edge(open - .2, open + .025, 2, .014), .572, m.linen);
  lay(edge(foot + .2, foot + .2 + (wide ? .5 : .4), 3, .014), .572, throwCloth);
  // pillows lean on the headboard and the cushions lean on them. Each is set so its front edge presses a little way into the mattress
  const press = .52, lean = (depth, width, thick, tilt, n, k, mt, x, z) => place(pillow(depth, width, thick, n, k).rotateZ(tilt), mt, x, press + Math.sin(tilt) * depth / 2, z);
  for (const z of wide ? [-w * .48, w * .48] : [0]) { lean(.42, wide ? w * .84 : w * 1.5, .1, .36, 4, 5, m.linen, l - .27, z); lean(.27, .42, .07, .72, 4, 4, cover, l - .503, z); }
  frame = null;
}
function chair(cx, cy, face, mt = m.oak, seat = m.grey) { // face: direction the sitter looks
  frame = mat4(X(cx), 0, Z(cy), { '-y': 0, '+y': Math.PI, '-x': Math.PI / 2, '+x': -Math.PI / 2 }[face]);
  const w = .24, d = .22, t = .035;
  [[-w, -d], [w - t, -d]].forEach(([x, z]) => box(x, x + t, 0, .45, z, z + t, mt)); [[-w, d - t], [w - t, d - t]].forEach(([x, z]) => box(x, x + t, 0, .92, z, z + t, mt));
  box(-w, w, .43, .47, -d, d, mt, .01); box(-w + .02, w - .02, .465, .5, -d + .01, d - .04, seat, .015); box(-w, w, .78, .92, d - t, d - .005, mt, .01); box(-w, w, .62, .68, d - t, d - .005, mt, .005);
  frame = null; const k = 40; hit(cx - k, cx + k, cy - k, cy + k);
}
function desk(a, b, c, d, mon, kb, mouse) {
  hit(a, b, c, d); B(a, b, c, d, .7, .74, m.oak, .005); B(a, a + 6, c, d, 0, .7, m.white, 0); B(b - 80, b, c + 8, d - 4, .1, .7, m.white, .005); B(a, b, c, c + 4, .3, .7, m.white, 0);
  [.3, .5].forEach(y => B(b - 78, b - 2, d - 4, d - 2, y - .01, y, m.grey, 0));
  frame = mat4(X(mon[0]), .74, Z(mon[1]), .19); box(-.13, .13, 0, .015, -.08, .08, m.dark, .005); box(-.02, .02, 0, .16, -.03, -.01, m.dark); box(-.36, .36, .1, .52, -.012, .018, m.black, .01); frame = null;
  B(kb[0], kb[1], kb[2], kb[3], .74, .76, m.dark, .006); B(mouse[0] - 6, mouse[0] + 6, mouse[1] - 9, mouse[1] + 9, .74, .765, m.dark, .02);
}
const lampSpots = [];
function nightstand(a, b, c, d, room) { hit(a, b, c, d); B(a, b, c, d, .08, .52, m.oak, .01); legs(a, b, c, d, .1, m.oak); const x = X((a + b) / 2), z = Z((c + d) / 2); cyl(x, .52, .54, z, .08, m.dark); cyl(x, .54, .74, z, .015, m.dark); lampSpots.push({ x, z, y: .84, room, shade: 1 }); }
const rug = (a, b, c, d, mt) => { B(a, b, c, d, .003, .018, mt, .006); };

// Amy
at('amyRug', () => { rug(135, 511, 309, 537, m.amyRug); });
at('amyDesk', () => { desk(62, 446, 62, 197, [270, 108], [251, 380, 148, 181], [401, 148]); chair(330, 246, '-y'); });
at('amyDrawers', () => drawers(70, 207, 320, 481, 1.0, '+x', 1, 4)); at('amyShelf', () => shelf(541, 615, 350, 600, 1.8, '+x')); at('amyBed', () => { bed(62, 295, 492, 850, '+y', m.amy, m.b5); nightstand(312, 407, 755, 843, 0); });
// Victoria
at('vicRug', () => { rug(1562, 2039, 298, 776, m.vicRug); });
at('vicDesk', () => { desk(1388, 1767, 62, 197, [1589, 106], [1571, 1698, 146, 180], [1720, 147]); chair(1650, 244, '-y'); });
at('vicShelf', () => { shelf(1820, 2126, 62, 130, .85, '-y', m.white); shelf(2052, 2126, 130, 308, .85, '+x', m.white); });
at('vicDrawers', () => drawers(1388, 1515, 314, 639, 1.0, '+x', 2, 4, m.white)); at('vicBed', () => { nightstand(2023, 2117, 462, 558, 1); bed(1763, 2120, 575, 807, '+x', m.vic, m.mc); });
// Mark and Carol
at('mcShelf', () => { shelf(62, 583, 1091, 1145, 1.9, '-y', m.walnut); });
at('mcTV', () => drawers(62, 203, 1206, 1674, .55, '+x', 3, 2, m.walnut)); at('mcBed', () => bed(512, 895, 1277, 1625, '+x', m.mc, m.grey, 1));
at('mcBed', () => { hit(408, 512, 1361, 1542); B(408, 510, 1361, 1542, .1, .45, m.mc, .05); legs(408, 510, 1361, 1542, .12, m.walnut); });
at('mcBed', () => nightstand(805, 891, 1636, 1720, 2)); at('mcDresser', () => drawers(275, 722, 1675, 1720, .75, '-y', 4, 3, m.walnut));
// bathroom
const cabinet = (a, b, c, d, faces, mt = m.cab, top = m.counter) => { hit(a, b, c, d); B(a + 2, b - 2, c + 2, d - 2, .08, .86, mt, .004); B(a + 6, b - 6, c + 6, d - 6, 0, .08, m.dark, 0); B(a, b, c, d, .86, .9, top, .006);
  for (const [f, p, q] of faces) { const n = Math.max(1, Math.round((q - p) / 90)), e = { '+x': b, '-x': a, '+y': d, '-y': c }[f], g = f[0] === '+' ? 1 : -1;
    for (let i = 0; i < n; i++) { const u = p + (q - p) * i / n + 3, v = p + (q - p) * (i + 1) / n - 3, s = [Math.min(e - 2 * g, e + g), Math.max(e - 2 * g, e + g)], k = [Math.min(e, e + 5 * g), Math.max(e, e + 5 * g)];
      f[1] === 'x' ? (B(...s, u, v, .12, .83, mt, .004), B(...k, v - 9, v - 6, .6, .75, m.steel, 0)) : (B(u, v, ...s, .12, .83, mt, .004), B(v - 9, v - 6, ...k, .6, .75, m.steel, 0)); } } };
// the counters are fitted, so they grow with the room
const ex = (SCALE - 1) * (1358 - 644), ey = (SCALE - 1) * (626 - 62);
at('vanity', () => { cabinet(644, 913 + ex, 62, 283, [['+y', 823, 913 + ex]], m.white); cabinet(644, 823, 283, 626 + ey, [['+x', 283, 626 + ey]], m.white); });
function basin(cx, cy, w, d, tap, mt = m.porcelain) { B(cx - w / 2, cx + w / 2, cy - d / 2, cy + d / 2, .895, .925, mt, .012); B(cx - w / 2 + 10, cx + w / 2 - 10, cy - d / 2 + 10, cy + d / 2 - 10, .9, .928, m.grey, .01);
  const g = tap; const tx = cx + g * (w / 2 - 6); cyl(X(tx), .92, 1.12, Z(cy), .013, m.steel); B(Math.min(tx, tx - g * 30), Math.max(tx, tx - g * 30), cy - 2.5, cy + 2.5, 1.1, 1.125, m.steel, .004); }
at('vanity', () => { basin(727, 461 + ey / 2, 116, 152, -1); up(() => B(645, 649, 370 + ey / 2, 555 + ey / 2, 1.15, 2.0, m.steel, .004)); });
at('tub', () => { hit(917, 1358, 62, 287); const t = 14; B(917, 1358, 62, 62 + t, 0, .56, m.porcelain, .02); B(917, 1358, 287 - t, 287, 0, .56, m.porcelain, .02); B(917, 917 + t + 8, 62, 287, 0, .56, m.porcelain, .02); B(1358 - t - 14, 1358, 62, 287, 0, .56, m.porcelain, .02); B(925, 1350, 70, 280, 0, .16, m.porcelain, .04);
  cyl(X(1264), .16, .165, Z(171), .03, m.steel); B(1326, 1356, 166, 176, .72, .75, m.steel, .008); B(1352, 1357, 150, 192, .66, .8, m.steel, .005); up(() => { B(1318, 1357, 168, 174, 2.0, 2.02, m.steel, .004); cyl(X(1318), 1.96, 2.0, Z(171), .06, m.steel); B(917, 1358, 291, 295, 2.0, 2.02, m.steel, 0); for (let i = 0; i < 7; i++) B(920 + i * 13, 935 + i * 13, 289 + (i % 2) * 3, 296 + (i % 2) * 3, .12, 1.99, m.b2, .015); }); });
at('toilet', () => { hit(1290, 1358, 422, 578); hit(1145, 1290, 446, 556); B(1292, 1356, 422, 578, .38, .8, m.porcelain, .03); B(1289, 1357, 419, 581, .8, .84, m.porcelain, .015); cyl(X(1324), .84, .85, Z(500), .02, m.steel);
  const e = new T.CylinderGeometry(.5, .36, 1, 36); e.scale(.8, .4, .56); place(e, m.porcelain, X(1222), .2, Z(500)); const s = new T.CylinderGeometry(.5, .5, 1, 36); s.scale(.78, .035, .55); place(s, m.white, X(1222), .42, Z(500)); });
// kitchen. The counter by the back door is one cabinet door shorter than on the plan, at Wildbow's suggestion
at('northCounter', () => { cabinet(1554, 1855, 841, 964, [['+y', 1554, 1855]]); up(() => { B(1552, 1859, 841, 896, 1.45, 2.2, m.cab, .006); for (let i = 1; i < 4; i++) B(1552 + 307 * i / 4 - 1, 1552 + 307 * i / 4 + 1, 895, 897.5, 1.47, 2.18, m.dark, 0); }); });
at('northCounter', () => { hit(1388, 1538, 841, 960); B(1390, 1536, 843, 945, .02, 1.78, m.steel, .015); });
at('stove', () => { hit(1388, 1509, 1127, 1245); B(1388, 1492, 1127, 1245, 0, .9, m.steel, .008); B(1388, 1498, 1127, 1245, .9, .915, m.black, .004); B(1492, 1499, 1133, 1239, .14, .7, m.black, .006); B(1499, 1506, 1140, 1232, .72, .74, m.steel, .004); });
at('stove', () => { [[1401, 1160], [1458, 1160], [1401, 1213], [1458, 1213]].forEach(([x, y], i) => { cyl(X(x), .915, .925, Z(y), .075, m.dark); cyl(X(x), .925, .935, Z(y), .03, m.steel); cyl(X(1500), .8, .8001, Z(1150 + i * 26), .001, m.dark); B(1496, 1503, 1147 + i * 24, 1157 + i * 24, .79, .835, m.dark, .008); }); });
at('stove', () => { up(() => B(1388, 1449, 1127, 1245, 1.6, 1.75, m.steel, .01)); });
at('stove', () => { cabinet(1388, 1546, 1248, 1372, [['+x', 1248, 1372]]); up(() => B(1388, 1453, 1248, 1372, 1.45, 2.2, m.cab, .006)); });
at('sink', () => { cabinet(1994, 2126, 1047, 1248, [['-x', 1047, 1248]]); cabinet(1710, 2126, 1248, 1372, [['-y', 1710, 1994]]); up(() => { B(1703, 2126, 1326, 1372, 1.45, 2.2, m.cab, .006); for (let i = 1; i < 5; i++) B(1703 + 423 * i / 5 - 1, 1703 + 423 * i / 5 + 1, 1324.5, 1327, 1.47, 2.18, m.dark, 0); }); });
at('sink', () => { basin(2062, 1110, 90, 88, 1, m.steel); B(2018, 2106, 1160, 1240, .898, .912, m.steel, .004); for (let i = 0; i < 5; i++) B(2030, 2094, 1172 + i * 13, 1176 + i * 13, .91, .92, m.grey, 0); });
// dining
at('table', () => { hit(1650, 1965, 1507, 2060); B(1650, 1965, 1507, 2060, .71, .755, m.walnut, .012); legs(1650, 1965, 1507, 2060, .71, m.walnut, 14, 14); B(1768, 1846, 1600, 1968, .755, .76, m.b5, .002); cyl(X(1807), .76, .83, Z(1783), .07, m.b2, .13); });
at('table', () => { [1595, 1788, 1978].forEach(y => { chair(1597, y, '+x', m.walnut); chair(2021, y - 3, '-x', m.walnut); }); chair(1808, 1460, '+y', m.walnut); chair(1810, 2118, '-y', m.walnut); });
at('buffet', () => { drawers(1388, 1448, 1482, 2087, .85, '+x', 5, 2, m.walnut); });
// front hall
at('coats', () => { const x = X(1422), z = Z(2246); hit(1395, 1449, 2219, 2273); cyl(x, .02, 1.8, z, .022, m.walnut); [0, 1, 2].forEach(i => { frame = mat4(x, 0, z, Math.PI / 2 + i * Math.PI * 2 / 3); box(0, .25, 0, .04, -.02, .02, m.walnut, .01); box(0, .17, 1.62, 1.65, -.012, .012, m.walnut, .005); box(.15, .17, 1.62, 1.74, -.012, .012, m.walnut, .005); frame = null; }); B(1428, 1462, 2235, 2262, .85, 1.63, m.b2, .05); });
at('hallChest', () => { drawers(1802, 1927, 2357, 2549, .85, '-x', 2, 3); });
// closets
const linens = [m.linen, m.b2, m.b5, m.grey, m.amy];
built(() => { hit(62, 180, 880, 1064); for (let j = 0; j < 5; j++) { const y = .35 + j * .42; cur = y > 1 ? 'upper' : 'house'; B(62, 180, 880, 1064, y - .02, y, m.white, 0); if (j < 4) for (let i = 0; i < 3; i++) { const n = 2 + Math.floor(rnd() * 3); for (let k = 0; k < n; k++) B(80, 170, 890 + i * 57, 938 + i * 57, y + k * .065, y + .06 + k * .065, linens[(i * 2 + j + k) % 5], .02); } } cur = 'house'; });
built(() => { hit(783, 1093, 1185, 1247); for (let j = 0; j < 5; j++) { const y = .3 + j * .42; cur = y > 1 ? 'upper' : 'house'; B(783, 1093, 1185, 1247, y - .02, y, m.white, 0); } cur = 'house'; });
built(() => { B(800, 870, 1192, 1240, .72, .92, m.red, .02); B(831, 839, 1190, 1192.5, .76, .88, m.white, 0); B(823, 847, 1190, 1192.5, .805, .835, m.white, 0); B(900, 980, 1192, 1240, .72, .9, m.linen, .02); B(1000, 1075, 1192, 1240, .72, .98, m.b2, .02); up(() => { B(805, 900, 1192, 1240, 1.14, 1.34, m.b5, .02); B(920, 990, 1192, 1240, 1.14, 1.4, m.dark, .02); B(1010, 1080, 1192, 1240, 1.14, 1.3, m.linen, .02); }); B(800, 900, 1192, 1240, .3, .55, m.dark, .02); B(940, 1070, 1192, 1240, .3, .6, m.b4, .02); });
at('rail', () => { up(() => { B(2036, 2042, 2345, 2549, 1.75, 1.78, m.steel, 0); hit(1995, 2083, 2410, 2549); for (let i = 0; i < 8; i++) B(2039 - 27 - (i * 5 % 12), 2039 + 27 + (i * 5 % 12), 2420 + i * 16, 2431 + i * 16, .8 + (i * 2 % 5) * .09, 1.7 - (i % 2) * .03, [m.dark, m.b1, m.grey, m.b2, m.b5, m.b4, m.mc, m.arm][i], .03); }); });
// living room
built(() => { rug(151, 1121, 1832, 2512, m.livRug); });
at('shelfLeft', () => shelf(62, 385, 1747, 1828, 1.5, '-y', m.walnut)); at('shelfRight', () => shelf(792, 1118, 1747, 1817, 1.5, '-y', m.walnut, 4, .8, .38)); at('tvUnit', () => { hit(388, 790, 1747, 1810); drawers(388, 789, 1747, 1810, .42, '+y', 3, 1, m.walnut); });
function couch(cx, cy, W, D, ry, n, mt, mt2, rad) {
  frame = mat4(X(cx), 0, Z(cy), ry); const w = W / PX / 2, d = D / PX / 2, a = .17; // faces -z
  box(-w, w, .08, .38, -d + .03, d, mt, .04); box(-w, w, .2, .85, d - .22, d, mt, .08); box(-w, -w + a, .1, .62, -d + .02, d - .05, mt, .07); box(w - a, w, .1, .62, -d + .02, d - .05, mt, .07);
  for (let i = 0; i < n; i++) { const p = -w + a + (2 * w - 2 * a) * i / n, q = -w + a + (2 * w - 2 * a) * (i + 1) / n; box(p + .004, q - .004, .36, .5, -d, d - .2, mt2, .045); box(p + .01, q - .01, .48, .86, d - .36, d - .18, mt2, .07); }
  frame = null;
}
at('couches', () => { couch(175, 2135, 514, 190, -Math.PI / 2, 3, m.sofa, m.sofa2); hit(80, 270, 1878, 2392); couch(641, 2442, 655, 192, 0, 4, m.sofa, m.sofa2); hit(313, 968, 2346, 2538); });
at('chairA', () => { couch(1052, 2176, 172, 172, Math.PI / 2, 1, m.arm, m.arm); hit(970, 1135, 2092, 2260); }); at('chairB', () => { couch(992, 1921, 172, 172, Math.PI / 2 + Math.PI / 6, 1, m.arm, m.arm); hit(912, 1072, 1841, 2001); });
at('couches', () => { [237, 1049].forEach(x => { hit(x - 60, x + 60, 2398, 2518); cyl(X(x), .52, .555, Z(2458), .35, m.walnut, .35, 40); cyl(X(x), .04, .52, Z(2458), .03, m.dark); cyl(X(x), .018, .04, Z(2458), .2, m.dark); }); });

up.put = (g, mt) => put(g, mt);
const raw = (g, mt) => { const s = sets[cur] ??= new Map(); if (!s.has(mt)) s.set(mt, []); s.get(mt).push(g.toNonIndexed()); };
const tools = furnishBedrooms({ m, M, box, cyl, B, up, raw });
// the flashlight Carol keeps within reach at the top of the dark stairs
up(() => { const x = STAIR.x0 + .05, z = .55; cyl(x, 1.16, 1.36, z, .021, m.dark, .021, 14); cyl(x, 1.36, 1.43, z, .021, m.b3, .042, 18); cyl(x, 1.43, 1.455, z, .042, m.b3, .042, 18); cyl(x, 1.125, 1.16, z, .024, m.b3, .024, 14); box(x - .05, x + .03, 1.335, 1.355, z - .036, z + .036, m.steel, .004); box(x + .018, x + .026, 1.27, 1.3, z - .007, z + .007, m.red, 0); });

/* ---------- soft contact shade on the floor ---------- */
cur = null;
const bake = (name, root) => { const g = new T.Group(); for (const [mt, list] of sets[name] || []) { const mesh = new T.Mesh(mergeGeometries(list), mt); mesh.castShadow = mt !== m.glass && mt !== m.grass; mesh.receiveShadow = mt !== m.glass; if (mt === m.glass) mesh.renderOrder = 2; g.add(mesh); } delete sets[name]; root.add(g); return g; };
const groups = Object.fromEntries(Object.keys(sets).map(n => [n, bake(n, scene)]));
function contactShade(list, root) { const c = document.createElement('canvas'), k = .45; c.width = 2170 * k; c.height = 2600 * k; const g = c.getContext('2d'), off = 5000, ks = k / SCALE, sx = v => (v - wx(0)) * ks, sy = v => (v - wz(0)) * ks; g.shadowColor = 'rgba(0,0,0,.62)'; g.shadowBlur = 20; g.shadowOffsetX = off;
  list.forEach(([a, b, y0, y1]) => g.fillRect(sx(a) - off, sy(y0), (b - a) * ks, (y1 - y0) * ks));
  const t = new T.CanvasTexture(c), p = new T.Mesh(new T.PlaneGeometry(2170 * SCALE / PX, 2600 * SCALE / PX), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: .6 }));
  p.rotation.x = -Math.PI / 2; p.position.set(X(wx(1085)), .021, Z(wz(1300))); p.renderOrder = 1; root.add(p);
  // keep the shade off the stairs
  g.shadowColor = 'transparent'; g.clearRect(942 * k, 1466 * k, 151 * k, 420 * k); }
contactShade(rects, groups.house);

/* ---------- things that respond to a click ---------- */
const active = [], lights = []; let dirty = true, shadowDirty = true;
// a floor: where its parts go, and what to do when a door or lamp there changes the shadows
const HOUSE = { scene, root: scene, groups, active, lights, head: HEAD, top: H, rects, segs, walls, soil(p) { if (!p) shadowDirty = true; else if (shadowDirty !== true) (shadowDirty ||= []).push(p); } };
const angle = v => Math.atan2(-v[1], v[0]);
const makeDoor = (d, F) => {
  const g = new T.Group(), L = d.l / PX, h = F.head - .02, mt = d.ext ? M(d.n === 'front door' ? '#8c2f2f' : '#4d5b63', { roughness: .5, ...(d.shut && { emissive: '#5a4a34', emissiveIntensity: .4 }) }) : m.trim;
  const wood = [new T.BoxGeometry(L, h, .042).translate(L / 2, h / 2 + .01, 0)], knobs = [];
  for (const s of [-1, 1]) { for (const [y0, y1] of [[.2, .95], [1.1, 1.9]]) wood.push(new T.BoxGeometry(L * .66, y1 - y0, .006).translate(L / 2, (y0 + y1) / 2, s * .023)); knobs.push(new T.SphereGeometry(.03, 12, 8).translate(L - .07, 1, s * .055)); }
  g.add(new T.Mesh(mergeGeometries(wood), mt), new T.Mesh(mergeGeometries(knobs), m.steel));
  // an unseen sheet a little larger than the door, so that light can't slip past its edges when it is shut. The gap underneath stays
  g.add(new T.Mesh(new T.PlaneGeometry(L + .03, F.head + .01).translate(L / 2, F.head / 2 + .017, 0), m.unseen));
  g.position.set(X(d.h[0]), 0, Z(d.h[1])); g.traverse(o => { o.castShadow = o.receiveShadow = true; });
  const c = angle(d.c); let o = angle(d.o); while (o - c > Math.PI) o -= 2 * Math.PI; while (o - c < -Math.PI) o += 2 * Math.PI;
  const it = { g, c, o, t: 1, want: 1, d, f: F, mt, label: () => (it.want ? 'Close ' : 'Open ') + d.n, act() { it.want = 1 - it.want; F.relit = true; } };
  g.rotation.y = o; it.seg = { a: d.h, b: [d.h[0] + d.c[0] * d.l, d.h[1] + d.c[1] * d.l], r: 4 };
  if (d.shut) { it.t = it.want = 0; g.rotation.y = c; }
  g.userData.it = it; F.active.push(g); F.root.add(g); return it;
};
const doorObjs = doors.map(d => makeDoor(d, HOUSE)), houseDoors = doorObjs.slice(); // doorObjs goes on to collect everything that swings or slides
// fridge
at('northCounter', () => { const g = new T.Group(), body = new T.Mesh(new RoundedBoxGeometry(.77, 1.74, .06, 3, .015), m.steel); body.position.set(.385, .9, 0); const hd = new T.Mesh(new T.BoxGeometry(.02, .6, .03), m.dark); hd.position.set(.71, 1.1, .05); g.add(body, hd); g.position.set(X(1390), 0, Z(945) + .034); g.traverse(o => o.castShadow = o.receiveShadow = true);
  const it = { g, c: 0, o: -1.7, t: 0, want: 0, label: () => (it.want ? 'Close' : 'Open') + ' fridge', act() { it.want = 1 - it.want; } }; g.userData.it = it; active.push(g); scene.add(g); doorObjs.push(it);
  const inside = new T.Group(); const bk = new T.Mesh(new T.BoxGeometry(.68, 1.6, .01), m.linen); bk.position.set(X(1463), .92, Z(945) + .004); inside.add(bk); for (let i = 0; i < 4; i++) { const s = new T.Mesh(new T.BoxGeometry(.68, .012, .03), m.steel); s.position.set(X(1463), .4 + i * .34, Z(945) + .018); inside.add(s); } inside.children.forEach(o => o.receiveShadow = true); scene.add(inside); });
// lamps and room lights
const warm = '#ffd9a0';
function makeLamp(s, F) {
  const bulb = new T.MeshStandardMaterial({ color: '#f3ead9', emissive: s.tint || warm, emissiveIntensity: 0, roughness: .8, side: T.DoubleSide });
  const mesh = s.shade ? new T.Mesh(new T.CylinderGeometry(.1, .15, .2, 32, 1, true), bulb) : s.pend ? new T.Mesh(new T.CylinderGeometry(.06, .24, .2, 36, 1, true), bulb) : s.bare ? new T.Mesh(new T.SphereGeometry(.045, 14, 10), bulb) : s.tube ? new T.Mesh(new T.BoxGeometry(.13, .06, 1.2), bulb) : new T.Mesh(new T.CylinderGeometry(.17, .15, .08, 32), bulb);
  mesh.position.set(s.x, s.y && F !== HOUSE || s.shade || s.pend ? s.y : F.top - .045, s.z); const g = new T.Group(); g.add(mesh);
  if (s.bare) { const w = new T.Mesh(new T.CylinderGeometry(.018, .018, .06, 10), m.dark), c = new T.Mesh(new T.CylinderGeometry(.0025, .0025, .42, 5), m.b5), reach = new T.Mesh(new T.BoxGeometry(.2, .6, .2), M('#fff', { colorWrite: false, depthWrite: false })); w.position.set(s.x, s.y + .065, s.z); c.position.set(s.x + .03, s.y - .2, s.z); reach.position.set(s.x, s.y - .15, s.z); g.add(w, c, reach); }
  if (s.pend || s.bare) { const w = new T.Mesh(new T.CylinderGeometry(.006, .006, F.top - s.y - .1), m.dark); w.position.set(s.x, (F.top + s.y + .1) / 2, s.z); g.add(w); }
  g.children.forEach(o => o.receiveShadow = true); // or lamps in other rooms light them through the walls
  const l = new T.PointLight(s.tint || warm, 1, s.reach || 9, 1.6); l.position.set(s.x, s.shade ? s.y + .02 : s.pend || s.tube || s.bare ? s.y - .08 : F.top - .2, s.z); l.castShadow = true; l.shadow.mapSize.set(s.map || 1024, s.map || 1024); l.shadow.bias = -.0001; l.shadow.normalBias = .014; if (s.shade || s.soft) l.shadow.radius = s.soft || 2.5; l.shadow.camera.near = .12; l.shadow.autoUpdate = false; F.root.add(l);
  const it = { on: false, l, bulb, shade: s.shade, stays: s.stays, room: s.room, label: () => 'Turn light ' + (it.on ? 'off' : 'on'), act() { it.set(!it.on); }, set(v) { it.on = v; l.intensity = v ? s.power || (s.shade ? 7 : s.pend ? 9 : 13) : 0; /* the lamp stays in the scene: a different number of them needs new shaders, which can take seconds */ bulb.emissiveIntensity = v ? s.glow || 1.1 : 0; it.flip?.(v); F.relit = dirty = true; } };
  g.userData.it = it; g.userData.ceil = !s.shade; F.active.push(g); F.root.add(g); F.lights.push(it); return it;
}
built(() => [...lampSpots, { x: X(1000), z: Z(400), y: 2.3, room: 3 }, { x: X(1760), z: Z(1090), y: 2.3, room: 4 }, at('table', () => ({ x: X(1808), z: Z(1783), y: 1.75, room: 5, pend: 1 })), { x: X(640), z: Z(2130), y: 2.3, room: 6 }, { x: X(1620), z: Z(2360), y: 2.3, room: 7 }, { x: X(1235), z: Z(1080), y: HALL[2], room: 8 }, { x: X(1017), z: Z(1600), y: 2.3, room: 13, power: 1.7, reach: 5.5, tint: '#ffb163', glow: .5, soft: 5, stays: 1 }]).forEach(s => makeLamp(s, HOUSE));
// the lamp by the outside basement steps goes on and off like the others
{ const L = PITLIGHT, it = { on: false, label: () => 'Turn light ' + (it.on ? 'off' : 'on'), act() { it.set(!it.on); }, set(v) { it.on = v; L.intensity = v ? 2.6 : 0; m.jar.emissiveIntensity = v ? 1.6 : 0; dirty = true; } }, g = new T.Group(), reach = new T.Mesh(new T.BoxGeometry(.26, .3, .26), M('#fff', { colorWrite: false, depthWrite: false }));
  reach.position.copy(L.position).add(new T.Vector3(-.08, .13, 0)); g.add(reach); g.userData.it = L.userData.it = it; active.push(g); scene.add(g); }
// the switch at the top of the basement stairs, on the wall just inside the door
built(() => { const lamp = lights.at(-1), g = new T.Group(), plate = new T.Mesh(new RoundedBoxGeometry(.012, .125, .08, 2, .005), m.white), rocker = new T.Mesh(new T.BoxGeometry(.009, .066, .034), m.trim), reach = new T.Mesh(new T.BoxGeometry(.03, .24, .2), M('#fff', { colorWrite: false, depthWrite: false })); // the last one only makes it easier to hit
  rocker.position.x = -.006; g.add(plate, rocker, reach); g.position.set(X(1093) - .006, 1.2, Z(1440)); [plate, rocker].forEach(o => o.castShadow = o.receiveShadow = true);
  lamp.flip = v => rocker.rotation.z = v ? .09 : -.09; g.userData.it = { label: () => 'Turn stair light ' + (lamp.on ? 'off' : 'on'), act: () => lamp.act() }; g.userData.ceil = true; active.push(g); scene.add(g); });
// curtains on the main bedroom window: drawn in the evening, open by day, or click them
const curtains = built(() => { const g = new T.Group(), a = Z(1310), b = Z(1662), mid = (a + b) / 2, half = (b - a) / 2 + .16, cloth = M('#8d9aa6', { side: T.DoubleSide, roughness: .95 }), N = 44, y0 = .8, y1 = 2.2;
  const halves = [-1, 1].map(s => { const f = new T.PlaneGeometry(1, y1 - y0, N, 1), q = f.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getX(i) + .5; q.setXYZ(i, s > 0 ? u : u - 1, q.getY(i), Math.sin(u * N / 4 * Math.PI * 2 + .6) * .028); } f.computeVertexNormals(); const o = new T.Mesh(f, cloth); o.position.set(-s * half, (y0 + y1) / 2, 0); o.castShadow = o.receiveShadow = true; g.add(o); return o; });
  const rod = new T.Mesh(new T.CylinderGeometry(.012, .012, half * 2 + .16, 8), m.dark); rod.rotation.z = Math.PI / 2; rod.position.y = y1 + .012; rod.castShadow = rod.receiveShadow = true; g.add(rod);
  const reach = new T.Mesh(new T.PlaneGeometry(half * 2, y1 - y0), M('#fff', { colorWrite: false, depthWrite: false })); reach.position.set(0, (y0 + y1) / 2, -.03); g.add(reach); // lets you click anywhere on the window
  g.position.set(X(62) + .075, 0, mid); g.rotation.y = Math.PI / 2;
  const it = { g, t: 0, want: 0, move: e => halves.forEach(o => o.scale.x = half * (1.005 - .74 * e)), label: () => (it.want ? 'Close' : 'Open') + ' curtains', act() { it.want = 1 - it.want; } };
  it.move(0); g.userData.it = it; g.userData.ceil = true; active.push(g); scene.add(g); doorObjs.push(it); return it; });
// televisions
function tv(x, y, z, w, h, ry) {
  const scr = new T.MeshStandardMaterial({ color: '#0c0d0f', roughness: .2, emissive: '#6fa3c4', emissiveIntensity: 0 }), g = new T.Group();
  const a = new T.Mesh(new T.BoxGeometry(w, h, .05), m.black), b = new T.Mesh(new T.PlaneGeometry(w - .04, h - .04), scr), f = new T.Mesh(new T.BoxGeometry(w * .4, .02, .2), m.black), n = new T.Mesh(new T.BoxGeometry(.06, .1, .04), m.black); b.position.z = .027; f.position.y = -h / 2 - .07; n.position.y = -h / 2 - .03; g.add(a, b, f, n); g.position.set(x, y, z); g.rotation.y = ry; g.children.forEach(o => o.receiveShadow = true); a.castShadow = true;
  const it = { on: false, label: () => 'Turn TV ' + (it.on ? 'off' : 'on'), act() { it.on = !it.on; scr.emissiveIntensity = it.on ? .9 : 0; dirty = true; } }; g.userData.it = it; active.push(g); scene.add(g);
}
at('mcTV', () => tv(X(128), .97, Z(1481), 1.5, .68, Math.PI / 2 - .07)); at('tvUnit', () => tv(X(591), .9, Z(1786), 1.65, .78, 0));

/* ---------- light, sky, cameras ---------- */
const renderer = new T.WebGLRenderer({ canvas: $('#view'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.NeutralToneMapping;
const hemi = new T.HemisphereLight(), sun = new T.DirectionalLight(), fill = new T.DirectionalLight(), sunShadow = sun.shadow;
sun.position.set(-9, 13, 12); fill.position.set(6, 5, -9); sun.castShadow = true; sunShadow.mapSize.set(4096, 4096); sunShadow.bias = -.0004; sunShadow.normalBias = .025; sunShadow.autoUpdate = false;
Object.assign(sunShadow.camera, { left: -20, right: 20, top: 18, bottom: -18, near: 1, far: 50 }); scene.add(hemi, sun, fill, PITLIGHT); scene.fog = new T.Fog('#fff', 90, 560); const indoors = scene.children.length, env = buildEnv(scene, renderer), outdoors = scene.children.slice(indoors);
const cam = new T.PerspectiveCamera(42, 1, .06, 900), orbit = new OrbitControls(cam, renderer.domElement);
Object.assign(orbit, { enableDamping: true, dampingFactor: .1, maxPolarAngle: 1.45, minDistance: 3, maxDistance: 60 }); orbit.addEventListener('change', () => dirty = true);
const st = { mode: 'walk', cut: 'low', time: 'evening' };
const me = { x: 1600, y: 3250, yaw: 0, pitch: 0, f: 0, eye: 1.42, goal: null, low: false }, keys = new Set();

const blind = new T.Mesh(new T.PlaneGeometry(STAIR.x1 - STAIR.x0, DROP + SLAB), new T.MeshBasicMaterial({ color: '#0c0a08' })); blind.rotation.y = Math.PI; blind.position.set((STAIR.x0 + STAIR.x1) / 2, (SLAB - DROP) / 2, STAIR.end); scene.add(blind);
const pitBlind = new T.Mesh(new T.PlaneGeometry(PIT.door[1] - PIT.door[0], 1.98), blind.material); pitBlind.rotation.y = Math.PI / 2; pitBlind.position.set(PIT.x0 - .02, -DROP + .99, (PIT.door[0] + PIT.door[1]) / 2); scene.add(pitBlind);
/* ---------- the basement: its own file, loaded once the house is on screen ---------- */
let cellar = null, fetching = null; const movers = doorObjs, stairStop = [wx(942), wx(1093), wz(1466), wz(1720)], pitStop = [px(PIT.x0), px(PIT.x1), pz(PIT.z0 + .3), pz(PIT.end)], pitWalls = [[px(PIT.x1), px(PIT.x1 + .12), pz(PIT.z0), pz(PIT.end + .1)], [px(PIT.x0), px(PIT.x1 + .12), pz(PIT.end), pz(PIT.end + .1)]];
// only the parts of three.js that basement.js uses, so the bundler can still drop the rest
const PARTS = { BoxGeometry: T.BoxGeometry, CanvasTexture: T.CanvasTexture, Color: T.Color, CylinderGeometry: T.CylinderGeometry, DirectionalLight: T.DirectionalLight, DoubleSide: T.DoubleSide, Euler: T.Euler, Group: T.Group, HemisphereLight: T.HemisphereLight, Matrix4: T.Matrix4, Mesh: T.Mesh, MeshBasicMaterial: T.MeshBasicMaterial, MeshStandardMaterial: T.MeshStandardMaterial, PlaneGeometry: T.PlaneGeometry, SpotLight: T.SpotLight, LatheGeometry: T.LatheGeometry, Vector2: T.Vector2, PointLight: T.PointLight, SRGBColorSpace: T.SRGBColorSpace, SphereGeometry: T.SphereGeometry, TorusGeometry: T.TorusGeometry };
// Everything here is done in slices of a few milliseconds, one per frame, so that walking around stays smooth while it loads.
// hurry: someone asked for the basement by name, so get there sooner
// It starts as soon as the house is on screen, when most people are still standing at the gate, and takes bigger steps until they move
let sliced = 0, hurry = false, touched = false; for (const e of ['keydown', 'pointerdown', 'wheel']) addEventListener(e, () => touched = true, { once: true, capture: true }); const nextFrame = () => new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); ok(); }; requestAnimationFrame(() => c.port2.postMessage(0)); setTimeout(ok, 80); });
const rest = async () => { if (performance.now() - sliced < (hurry ? 40 : touched ? 2.5 : 9)) return; await nextFrame(); sliced = performance.now(); };
async function build() {
  sliced = performance.now(); const F = { scene: new T.Scene(), root: new T.Group(), groups: {}, active: [], lights: [], head: 1.98, top: DROP + SLAB, rects: [], segs: [], walls: lower.walls, dirty: true, soil() { F.dirty = true; } };
  F.root.position.y = -DROP; F.scene.add(F.root); solids = F.rects;
  const V = { h: F.top, head: F.head, sill: 1.46, top: 2.0, out: m.base, n: 'none' };
  await window.dallonBasement({ rest, T: PARTS, m, M, TX, tex, planks, speck, tiles, put, place, raw, box, cyl, sides, B, legs, drawers, shelf, chair, rug, couch, bed, pillow, flight, facing, hit, tools, pictureMaterial, pictureTools, paintPictures, lower, F, V, STAIR, PIT, DROP, X, Z, px, pz, wx, wz, buildWall, into: n => cur = n, turn: (x, y, z, ry, f) => { frame = mat4(x, y, z, ry); f(); frame = null; }, lamp: s => makeLamp(s, F), refresh: () => dirty = true });
  F.plotted = F.rects.slice(F.solidWalls); F.rects.push(...pitWalls); for (const n of Object.keys(sets)) { await rest(); F.groups[n] = bake(n, F.root); } await rest(); contactShade(F.rects, F.groups.b); await rest();
  for (const d of lower.doors) movers.push(makeDoor(d, F));  solids = rects; F.dim = dimMap(F.zones, -DROP, F.lights.slice(0, 6).map(l => [l.l.position.x, l.l.position.z])); F.scene.updateMatrixWorld();
  // its own copies of the shared materials. One material used on both floors would have to change shaders twice in every frame on the stairs
  const used = new Set(), copy = new Map(); scene.traverse(o => o.material && used.add(o.material)); F.scene.traverse(o => { const q = o.material; if (q && used.has(q)) { if (!copy.has(q)) copy.set(q, q.clone()); o.material = copy.get(q); } }); return F;
}
// Draw the new parts once each, one per frame and one pixel big, under the normal picture. The graphics card then has everything
// ready, and the first look down the stairs costs no more than any other
let warmUp = null;
async function rehearse(F) {
  const list = []; F.scene.traverseVisible(o => { if (o.isMesh) list.push(o); if (o.isLight) o.layers.enable(1); });
  const show = after => new Promise(ok => { warmUp = () => { renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1); daylight(true, F.dim); renderer.render(F.scene, cam); renderer.setScissorTest(false); after(); warmUp = null; dirty = true; ok(); }; });
  const pace = async () => { if (!hurry) await nextFrame(); };
  // every step also redraws the normal picture, so where that is slow, take fewer and bigger steps
  let n = 2, t = 0; const size = () => { const took = performance.now() - t; if (t && took > 70) n *= 4; t = performance.now(); return hurry ? 99 : n; };
  for (let i = 0, k; i < list.length; i += k) { k = size(); const part = list.slice(i, i + k), mask = cam.layers.mask; part.forEach(o => { o.layers.enable(1); o.frustumCulled = false; }); const p = show(() => { cam.layers.mask = mask; part.forEach(o => { o.layers.disable(1); o.frustumCulled = true; }); }); const run = warmUp; warmUp = () => { cam.layers.set(1); run(); }; await p; await pace(); }
  for (let i = 0, k; i < F.lights.length; i += k) { k = Math.ceil(size() / 2); F.lights.slice(i, i + k).forEach(l => l.l.shadow.needsUpdate = true); await show(() => {}); await pace(); } F.dirty = false;
}
function fetchLower() {
  return fetching ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = __LOWER__; s.onload = ok; s.onerror = () => { s.remove(); no(Error('basement')); }; document.head.append(s); }).then(async () => {
    const F = await build(), night = () => st.time === 'evening'; F.show(true, false, night());
    if (!night()) { const g = daylightSteps(lower.walls, F.rects.slice(0, F.solidWalls), [], -DROP, .34); let r; while (!(r = g.next()).done) await rest(); F.day = r.value; }
    const maps = new Set([F.dim.map, F.day?.map].filter(Boolean)); F.scene.traverse(o => { for (const k of ['map', 'emissiveMap']) if (o.material?.[k]) maps.add(o.material[k]); }); for (const t of maps) { await rest(); renderer.initTexture(t); }
    if (hurry) await renderer.compileAsync(F.scene, cam); else { const seen = new Set(), some = []; F.scene.traverseVisible(o => { if (o.isMesh && !seen.has(o.material)) { seen.add(o.material); some.push(o); } }); for (const o of some) { const had = renderer.info.programs.length; renderer.compile(o, cam, F.scene); if (renderer.info.programs.length > had) { await nextFrame(); await nextFrame(); } else await rest(); } await renderer.compileAsync(F.scene, cam); } // one new shader at a time
    await rehearse(F);
    cellar = F; for (const q of [stairStop, pitStop]) rects.splice(rects.indexOf(q), 1); if (st.mode === 'walk') { if (!night()) F.day ??= buildDaylight(lower.walls, F.rects.slice(0, F.solidWalls), [], -DROP, .34); F.show(true, false, night()); dirty = true; } else { cast = null; apply(); }
    // work out its daylight too, before anyone switches to day
    (async () => { const g = daylightSteps(lower.walls, F.rects.slice(0, F.solidWalls), [], -DROP, .34); let r; while (!F.day && !(r = g.next()).done) await rest(); F.day ??= r.value; })();
  }).catch(e => { console.error(e); fetching = null; throw e; });
}
// for the menu and the overview, where someone asked for it: say so if it takes a moment or fails
async function needLower() { if (cellar) return true; hurry = true; say('Loading the basement'); try { await fetchLower(); say(''); return true; } catch { say('The basement did not load. Refresh the page to try again.'); return false; } }
let sayTimer; function say(t) { clearTimeout(sayTimer); const n = $('#say'); n.textContent = t; n.hidden = !t; if (t.includes('not')) sayTimer = setTimeout(() => n.hidden = true, 6000); }
const seesBasement = () => st.mode === 'walk' ? me.f === 1 : st.cut === 'base';

let cast = null; // what was standing when the shadows were last drawn
function apply() {
  const walk = st.mode === 'walk', low = !walk && st.cut === 'low', roof = walk || st.cut === 'roof', night = st.time === 'evening';
  groups.upper.visible = !low; groups.low.visible = low; groups.full.visible = !low; groups.roof.visible = roof; groups.ceiling.visible = roof;
  doorObjs.forEach(o => { if (o.d) o.g.scale.y = (o.f === HOUSE ? low : !walk) ? LOW / o.f.head : 1; }); active.forEach(g => { if (g.userData.ceil) g.visible = !low; });
  scene.background ??= new T.Color('#cddde7'); env.time(night);
  hemi.color.set(night ? (walk ? '#b5b4b8' : '#a9b4c6') : '#f4f8ff'); hemi.groundColor.set(night ? '#8d8579' : walk ? '#e6e1d9' : '#cdbfae'); hemi.intensity = night ? .8 : walk ? 2.75 : 1.7;
  sun.color.set(night ? '#b9c8e2' : '#fff1da'); sun.intensity = night ? .35 : walk ? 3 : 2.3; fill.intensity = night ? .08 : .55;
  document.body.dataset.mode = st.mode; paintMap();
  for (const [k, v] of Object.entries(st)) document.querySelectorAll(`[name=${k}]`).forEach(i => i.checked = i.value === v);
  hint(); m.ceil.emissive.set(night ? '#564632' : '#000'); dirty = true; const moved = cast !== (cast = `${st.mode} ${low} ${roof} ${st.cut === 'base'}`); if (moved) shadowDirty = true; // the time of day moves nothing, so the shadows stay
  if (cellar) { if (!night) cellar.day ??= buildDaylight(lower.walls, cellar.rects.slice(0, cellar.solidWalls), [], -DROP, .34); cellar.show(walk, !walk, night); if (moved) cellar.dirty = true; }
}
const crouchButton = $('#crouch'); crouchButton.addEventListener('click', crouch);
function crouch() { me.low = !me.low; crouchButton.textContent = me.low ? 'Stand up' : 'Crouch'; dirty = true; }
function hint() {
  const touch = !matchMedia('(any-pointer:fine)').matches;
  crouchButton.hidden = !touch; $('#note').textContent = (touch ? 'Drag to look, tap the ground to walk' : locked() ? 'Shift to sprint, C to crouch, Esc to regain mouse control' : !canLock || lockFailed ? 'Move the mouse to look, WASD to walk, Shift to sprint, C to crouch' : 'Click to look around, WASD to walk, Shift to sprint, C to crouch').replace(/(\w+) to (walk|sprint|crouch)/g, '$1\u00a0to\u00a0$2');
}
function overview() {
  if (document.pointerLockElement) document.exitPointerLock();
  if (me.f) st.cut = 'base'; else if (st.cut === 'base' && st.mode === 'walk') st.cut = 'low';
  st.mode = 'over'; orbit.enabled = true; cam.fov = 42; const s = SCALE * 1.07 * Math.max(1, (1.42 / cam.aspect) ** .8);
  const y = st.cut === 'base' ? -DROP : 0; cam.position.set(-4.6 * s, 15.2 * s + y, 12.4 * s); orbit.target.set(.2, y, .5); cam.updateProjectionMatrix(); orbit.update(); apply();
}
async function enter(r, first) {
  if (r.f && !cellar && !await needLower()) { $('#go').value = ''; return; } me.f = r.f || 0;
  st.mode = 'walk'; orbit.enabled = false; cam.fov = cam.aspect < 1 ? 82 : 68; cam.updateProjectionMatrix(); me.goal = null; [me.x, me.y] = r.s; me.yaw = Math.atan2(-(r.v[0] - r.s[0]), -(r.v[1] - r.s[1])); me.pitch = r.n === 'Front yard' ? .02 : -.2; me.eye = null; keys.clear();
  if (r.n === 'Basement stairs') me.pitch = -.7;
  apply(); $('#go').value = ''; if (!first) grab();
}

/* ---------- walking ---------- */
const RAD = 34;
const onStairs = (z0 = .5, z1 = 3.28) => { const x = X(me.x), z = Z(me.y); return x > STAIR.x0 - .05 && x < STAIR.x1 + .05 && z > z0 && z < z1; };
const inPit = (a = PIT.z0 - .1) => { const x = X(me.x), z = Z(me.y); return x > PIT.x0 - .02 && x < PIT.x1 + .02 && z > a && z < PIT.end + .02; };
function collide() {
  const F = me.f ? cellar : HOUSE, posts = me.f ? [] : [carRect], round = me.f ? F.segs : [...segs, ...yard];
  for (let k = 0; k < 3; k++) {
    for (const [a, b, c, d] of [...F.rects, ...posts]) { const px = Math.max(a, Math.min(me.x, b)), py = Math.max(c, Math.min(me.y, d)); let dx = me.x - px, dy = me.y - py, l = Math.hypot(dx, dy);
      if (l >= RAD) continue; if (l > 1e-4) { me.x = px + dx / l * RAD; me.y = py + dy / l * RAD; } else { const e = [me.x - a, b - me.x, me.y - c, d - me.y], i = e.indexOf(Math.min(...e)); if (i === 0) me.x = a - RAD; if (i === 1) me.x = b + RAD; if (i === 2) me.y = c - RAD; if (i === 3) me.y = d + RAD; } }
    for (const s of [...round, ...movers.filter(o => o.seg && o.f === F && !o.want).map(o => o.seg)]) { const vx = s.b[0] - s.a[0], vy = s.b[1] - s.a[1], t = Math.max(0, Math.min(1, ((me.x - s.a[0]) * vx + (me.y - s.a[1]) * vy) / (vx * vx + vy * vy))), dx = me.x - s.a[0] - vx * t, dy = me.y - s.a[1] - vy * t, l = Math.hypot(dx, dy) || 1e-3, q = RAD + s.r; if (l < q) { me.x += dx / l * (q - l); me.y += dy / l * (q - l); } }
  }
  // stay inside the fence, except through the front gate as far as the sidewalk
  const e = .4 * PX, z1 = pz(LOT.f) - e, [g0, g1] = env.gate.map(px); if (me.y > z1 + 1 && me.x > g0 + e - 34 && me.x < g1 - e + 34) { me.x = Math.max(g0 + e, Math.min(g1 - e, me.x)); me.y = Math.min(pz(LOT.f + 1.7), me.y); } else me.y = Math.min(z1, me.y);
  me.x = Math.max(px(LOT.l) + e, Math.min(px(LOT.r) - e, me.x)); me.y = Math.max(pz(LOT.b) + e, me.y);
}
rects.push(stairStop, pitStop, ...pitWalls); // stop at the top steps until the basement is ready
const yard = env.colliders.map(([x, z, r]) => ({ a: [x * PX + 1088, z * PX + 1297], b: [x * PX + 1088, z * PX + 1297.1], r: r * PX - 10 })), cb = env.carBox, carRect = [cb[0] * PX + 1088, cb[1] * PX + 1088, cb[2] * PX + 1297, cb[3] * PX + 1297];
const inPoly = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const drawn = () => [(me.x - CX) / SCALE + CX, (me.y - CY) / SCALE + CY]; // where you are on the drawing
function step(dt) {
  let f = 0, s = 0, turn = 0; const k = c => keys.has(c);
  if (k('KeyW') || k('ArrowUp')) f++; if (k('KeyS') || k('ArrowDown')) f--; if (k('KeyD')) s++; if (k('KeyA')) s--; if (k('ArrowLeft')) turn++; if (k('ArrowRight')) turn--;
  me.yaw += turn * 1.9 * dt; const steps = cellar && (onStairs(.85) || inPit() && Z(me.y) < PIT.foot + .15), v = (me.low ? 1.1 : k('ShiftLeft') || k('ShiftRight') ? 3.4 : 2.09) * (steps ? .62 : 1) * PX * dt, ox = me.x, oy = me.y, sn = Math.sin(me.yaw), cs = Math.cos(me.yaw);
  if (f || s) { me.goal = null; const l = Math.hypot(f, s); me.x += (-sn * f + cs * s) / l * v; me.y += (-cs * f - sn * s) / l * v; }
  else if (me.goal) { const dx = me.goal[0] - me.x, dy = me.goal[1] - me.y, l = Math.hypot(dx, dy); if (l < v) { me.x = me.goal[0]; me.y = me.goal[1]; me.goal = null; } else { me.x += dx / l * v; me.y += dy / l * v; } }
  collide(); const moved = Math.hypot(me.x - ox, me.y - oy); if (me.goal && moved < v * .15) me.goal = null;
  const [ux, uy] = drawn(), slab = (ux > 0 && ux < 2175 && uy > 0 && uy < 2790 && (uy < 2590 || (ux > 1440 && ux < 1765))) || (ux >= 2163 && ux < 2370 && uy > 810 && uy < 1030), stairs = cellar && onStairs(.85), pit = cellar && inPit(), eye = (me.low ? .95 : 1.6) + (stairs ? -Math.max(0, Math.min(DROP, (Z(me.y) - .9))) : pit ? YARD - Math.max(0, Math.min(1, (Z(me.y) - PIT.z0 + .08) / (DROP + YARD))) * (DROP + YARD) : me.f ? -DROP : slab ? 0 : YARD);
  // halfway down, the basement takes over from the house
  if (stairs) { const f = Z(me.y) > (me.f ? 1.7 : 1.8) ? 1 : 0; if (f !== me.f) { me.f = f; dirty = true; } }
  if (pit) { const f = Z(me.y) > PIT.z0 + (me.f ? .95 : 1.05) ? 1 : 0; if (f !== me.f) { me.f = f; dirty = true; } }
  if (fetching && !cellar && onStairs(.1, 1)) hurry = true; // waiting at the top step
  if (me.eye === null) me.eye = eye; const de = eye - me.eye; if (Math.abs(de) > .001) { me.eye += de * Math.min(1, dt * (stairs || pit ? 22 : 9)); dirty = true; }
  if (moved > .01 || turn) dirty = true;
  cam.position.set(X(me.x), me.eye, Z(me.y)); cam.rotation.set(me.pitch, me.yaw, 0, 'YXZ');
}

/* ---------- pointer ---------- */
const ray = new T.Raycaster(), ptr = new T.Vector2(), cv = renderer.domElement; let down = null, hover = null, lastMove = null;
// the floors in reach: both of them on the stairs
const near = () => st.mode === 'over' ? [seesBasement() ? cellar : HOUSE] : cellar && (onStairs() || inPit(-7.5) || me.f && seesOut()) ? [HOUSE, cellar] : [me.f ? cellar : HOUSE];
const handles = () => near().flatMap(F => F.active.filter(g => g.visible)), shell = () => near().flatMap(F => Object.values(F.groups).filter(g => g.visible));
function pick(e) { cam.updateMatrixWorld(); const b = cv.getBoundingClientRect(); ptr.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(ptr, cam);
  const vis = [...handles(), ...shell()], h = ray.intersectObjects(vis, true).find(q => q.object.material !== m.glass && !q.object.material.isMeshBasicMaterial); if (!h) return {};
  let o = h.object; while (o && !o.userData.it) o = o.parent; const reach = st.mode === 'walk' ? 5 : 99; return { it: o && h.distance < reach ? o.userData.it : null, h }; }
const locked = () => document.pointerLockElement === cv, canLock = !!cv.requestPointerLock && matchMedia('(any-pointer:fine)').matches;
let lockFailed = false, lastLook = 0, fresh = false;
function grab() { if (!canLock || lockFailed || locked() || st.mode !== 'walk') return; try { cv.requestPointerLock()?.catch?.(e => { if (e.name !== 'NotAllowedError' && e.name !== 'InvalidStateError' && e.name !== 'AbortError') { lockFailed = true; hint(); } }); } catch { lockFailed = true; hint(); } }
document.addEventListener('pointerlockchange', () => { down = null; fresh = true; keys.clear(); tip(null); document.body.classList.toggle('look', locked()); hint(); dirty = true; });
document.addEventListener('mousemove', e => { if (!locked()) return; if (fresh) { fresh = false; return; } // the first event can carry a jump
  if (Math.abs(e.movementX) > 500 || Math.abs(e.movementY) > 500) return; me.yaw -= e.movementX * .0021; me.pitch = Math.max(-1.45, Math.min(1.45, me.pitch - e.movementY * .0021)); dirty = true; });
// what the centre dot is on: the nearest thing you can use, if no wall is in the way
function aim() { cam.updateMatrixWorld(); ptr.set(0, 0); ray.setFromCamera(ptr, cam); ray.far = 3.2; const h = ray.intersectObjects(handles(), true)[0]; let it = null; if (h) { ray.far = h.distance - .02; const wall = ray.intersectObjects(shell(), true).some(q => q.object.material !== m.glass && !q.object.material.isMeshBasicMaterial); if (!wall) { let o = h.object; while (o && !o.userData.it) o = o.parent; it = o?.userData.it || null; } } ray.far = Infinity; return it; }
function use() { const it = aim(); if (it) { it.act(); dirty = true; hover = undefined; } } // undefined: refresh the label, or hide it if you have looked away
cv.addEventListener('pointerdown', e => { if (locked()) { if (!e.button) use(); return; } down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, drag: false, id: e.pointerId }; if (st.mode === 'walk') cv.setPointerCapture(e.pointerId); });
const follow = () => st.mode === 'walk' && !locked() && (lockFailed || !canLock); let fx = null, fy = 0;
function edgeTurn(dt) {
  if (!follow() || fx === null) return; const b = cv.getBoundingClientRect(), k = p => { const q = Math.abs(p - .5) * 2; return q > .62 ? Math.sign(p - .5) * ((q - .62) / .38) ** 1.3 : 0; }, h = k((fx - b.left) / b.width), w = k((fy - b.top) / b.height);
  if (h) { me.yaw -= h * 2.1 * dt; dirty = true; } if (w) { const p = Math.max(-1.1, Math.min(1.1, me.pitch - w * 1.1 * dt)); if (p !== me.pitch) { me.pitch = p; dirty = true; } } if ((h || w) && hover) tip(null);
}
cv.addEventListener('pointermove', e => { if (locked()) return; lastMove = e;
  if (e.pointerType === 'mouse' && follow()) { if (fx !== null) { me.yaw -= (e.clientX - fx) * .0034; me.pitch = Math.max(-1.45, Math.min(1.45, me.pitch - (e.clientY - fy) * .0034)); dirty = true; } fx = e.clientX; fy = e.clientY; if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 14) down.drag = true; return; } fx = null; if (!down || e.pointerId !== down.id) return; if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) down.drag = true;
  if (st.mode === 'walk' && down.drag) { me.yaw += (e.clientX - down.lx) * .0042; me.pitch = Math.max(-1.3, Math.min(1.3, me.pitch + (e.clientY - down.ly) * .0042)); dirty = true; } down.lx = e.clientX; down.ly = e.clientY; });
cv.addEventListener('pointerup', e => { const d = down; down = null; if (!d || d.drag || e.button) return; const { it, h } = pick(e); if (it) { it.act(); dirty = true; hover = null; if (e.pointerType === 'mouse') grab(); } else if (e.pointerType === 'mouse' && canLock && !lockFailed && st.mode === 'walk') grab(); else if (h && st.mode === 'walk' && h.face.normal.y > .7 && h.point.y < .1) me.goal = [h.point.x * PX + 1088, h.point.z * PX + 1297]; });
cv.addEventListener('pointercancel', () => down = null); cv.addEventListener('pointerleave', () => { fx = null; lastMove = null; tip(null); });
const tipEl = $('#tip'); function tip(it, e) { hover = it; cv.style.cursor = it ? 'pointer' : ''; tipEl.hidden = !it; document.body.classList.toggle('aim', !!it && !e); if (it) { tipEl.textContent = it.label(); const b = cv.getBoundingClientRect(); tipEl.style.transform = e ? `translate(${Math.min(e.clientX + 14, innerWidth - 150)}px,${e.clientY + 16}px)` : `translate(${b.left + b.width / 2}px,${b.top + b.height / 2 + 22}px) translate(-50%,0)`; } }
addEventListener('keydown', e => { if (e.target.matches?.('select')) return; if (e.code === 'Escape' && st.mode === 'walk') return overview(); if (st.mode !== 'walk' || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'KeyE' && !e.repeat) return use(); if (e.code === 'KeyC') { if (!e.repeat) crouch(); return; } if (/^(Key[WASD]|Arrow|Shift)/.test(e.code)) { if (e.code.startsWith('Arrow')) { e.preventDefault(); document.activeElement?.blur(); } keys.add(e.code); } });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); fx = null; });

/* ---------- controls ---------- */
document.querySelectorAll('input[type=radio]').forEach(i => i.addEventListener('change', async () => {
  if (i.name === 'mode') return i.value === 'walk' ? enter(st.cut === 'base' ? lower.rooms[1] : rooms.at(-1)) : overview();
  if (i.name === 'cut') { if (i.value === 'base' && !await needLower()) return apply(); const d = (i.value === 'base') - (st.cut === 'base'); if (d) { cam.position.y -= d * DROP; orbit.target.y -= d * DROP; me.f = i.value === 'base' ? 1 : 0; } }
  st[i.name] = i.value; if (i.name === 'time') { curtains.want = i.value === 'day' ? 1 : 0; lights.forEach(l => l.stays || l.set(i.value === 'evening')); PITLIGHT.userData.it.set(i.value === 'evening'); } /* there is no daylight on the stairs, so that light keeps its setting */ apply(); }));
const go = $('#go'), tags = $('#tags'), labels = [], every = [...rooms, ...lower.rooms];
every.forEach((r, i) => { if (r.hide) return; go.add(new Option(r.n, i)); if (!r.at) return; const b = document.createElement('button'); b.textContent = r.n; b.addEventListener('click', () => enter(r)); tags.append(b); labels.push({ b, f: r.f || 0, v: new T.Vector3(X(r.at[0]), r.f ? -DROP : 0, Z(r.at[1])) }); });
go.addEventListener('change', () => { if (go.value !== '') { enter(every[go.value]); go.blur(); } });

/* ---------- small plan while walking ---------- */
HOUSE.plotted = rects.slice(wallRects, -4); const map = $('#map'), mg = map.getContext('2d'), base = document.createElement('canvas'), ms = .075, md = 2;
base.width = map.width = 2176 * ms * md; base.height = map.height = 2600 * ms * md;
// dark text and map outdoors and in the overview by day, white text indoors and in the evening
const darkText = () => { const [x, y] = drawn(); return st.time === 'day' && !(st.mode === 'walk' && me.f) && (st.mode === 'over' || x < 13 || x > 2163 || y < 13 || y > 2581); };
let mapFloor = 0;
function paintMap() {
  const F = me.f && cellar || HOUSE; mapFloor = me.f; const g = base.getContext('2d'), night = !darkText(), ink = night ? '#fff' : '#14212b'; document.body.dataset.text = night ? 'light' : 'dark'; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, base.width, base.height); g.scale(ms * md / SCALE, ms * md / SCALE); g.translate(-wx(0), -wz(0));
  g.fillStyle = night ? 'rgba(10,16,24,.34)' : 'rgba(255,255,255,.42)'; g.fillRect(wx(13), wz(13), 2150 * SCALE, 2568 * SCALE); g.fillStyle = night ? 'rgba(255,255,255,.2)' : 'rgba(20,33,43,.2)'; F.plotted?.forEach(([a, b, c, d]) => g.fillRect(a, c, b - a, d - c)); if (F !== HOUSE) for (let i = 0; i < 9; i++) g.fillRect(wx(942), wz(1466) + i * 42, 166, 20); g.fillStyle = ink;
  F.walls.forEach(([x0, x1, y0, y1, dir, ops, , look]) => { g.globalAlpha = look?.['+y'] === 'e' ? .3 : 1; let c = dir === 'x' ? x0 : y0; const e = dir === 'x' ? x1 : y1, dr = (a, b) => dir === 'x' ? g.fillRect(a, y0, b - a, y1 - y0) : g.fillRect(x0, a, x1 - x0, b - a); ops.filter(o => o.t === 'd').forEach(o => { dr(c, o.a); c = o.b; }); dr(c, e); }); g.globalAlpha = 1;
  g.lineWidth = 28; g.strokeStyle = ink; F.segs.forEach(s => { g.beginPath(); g.moveTo(...s.a); g.lineTo(...s.b); g.stroke(); });
}
function drawMap() { mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, map.width, map.height); mg.drawImage(base, 0, 0); const k = ms * md, [ux, uy] = drawn(), x = Math.max(60, Math.min(2116, ux)), y = Math.max(60, Math.min(2540, uy)); mg.translate(x * k, y * k); mg.rotate(-me.yaw); mg.fillStyle = '#e8432f'; mg.strokeStyle = '#fff'; mg.lineWidth = 2.5; mg.lineJoin = 'round'; mg.beginPath(); mg.moveTo(0, -13); mg.lineTo(9, 10); mg.lineTo(0, 5); mg.lineTo(-9, 10); mg.closePath(); mg.stroke(); mg.fill(); }

/* ---------- draw loop: only draws when something changed ---------- */
function resize() { const w = VW(), h = VH(); renderer.setSize(w, h, false); cam.aspect = w / h; if (st.mode === 'walk') cam.fov = cam.aspect < 1 ? 82 : 68; cam.updateProjectionMatrix(); if (scene.background) draw(); }
new ResizeObserver(resize).observe($('main'));
const tmp = new T.Vector3();
const view = new T.Frustum(), viewM = new T.Matrix4(), foot = new T.Box3(new T.Vector3(STAIR.x0, -DROP, 2.9), new T.Vector3(STAIR.x1, SLAB, 3)); renderer.info.autoReset = false;
// Only the floor you are on is drawn. The other one is added while it can be seen up or down the stairs, or through the basement door
const doorway = new T.Box3(new T.Vector3(PIT.x0 - .3, -DROP, PIT.door[0]), new T.Vector3(PIT.x0, -DROP + 1.98, PIT.door[1])), inView = q => { cam.updateMatrixWorld(); view.setFromProjectionMatrix(viewM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); return view.intersectsBox(q); };
const seesOut = () => Z(me.y) < -2.5 && movers.some(o => o.d?.shut && o.t > .01) && inView(doorway);
// From the hall, the foot of the stairs shows through their doorway as long as a straight line gets past its far edge
const landing = Z(wz(1411)), seesFoot = (x, z) => x > STAIR.x0 - .1 && x < 1.75 && z < 3 && (z > 2.5 || inView(foot)) && (x < STAIR.x1 + .2 ? z > -.2 : z + (STAIR.end - z) * (x - STAIR.x1) / (x - STAIR.x0) < landing + .1);
function floors() {
  if (!cellar) return [HOUSE]; if (st.mode === 'over') return [seesBasement() ? cellar : HOUSE];
  const x = X(me.x), z = Z(me.y); if (!me.f) return seesFoot(x, z) || x > PIT.x0 && z > PIT.z0 - 2.5 && z < 0 ? [HOUSE, cellar] : [HOUSE];
  // looking out, the yard and the sky go first and the basement is drawn over them
  if (inPit() || seesOut()) return [HOUSE, cellar]; if (z < 2.9) return onStairs() ? [cellar, HOUSE] : [cellar]; return inView(foot) ? [cellar, HOUSE] : [cellar];
}
// the general light on an evening with some lamps off. Rooms without a lamp of their own go by the one next to them
let dusk = null, duskJob = null; const lampOf = [0, 1, 2, 3, 4, 5, 6, 7, 8, 8, 8, 7, 8, 13];
function relight() {
  while (!dusk) duskStep();
  dusk.set(lampOf.map(r => +lights.find(l => l.room === r).on), houseDoors.map(o => o.want)); HOUSE.relit = false;
}
function duskStep() { const r = (duskJob ??= duskSteps(day, rects.slice(0, wallRects), bends, rooms.map(r => r.p), houseDoors.map(o => o.seg))).next(); if (r.done) dusk = r.value; }
setTimeout(async () => { while (!dusk) { duskStep(); await rest(); } if (HOUSE.relit) { relight(); HOUSE.relit = true; } otherShaders(); }, 1200); // ready before anyone reaches for a switch
// a lamp that is off draws its shadows when it comes on again, if anything has moved since
const shade = F => F.lights.forEach(l => { if (l.stale && l.on) { l.stale = false; l.l.shadow.needsUpdate = true; } });
// By day, with the lamps off, the house uses lighter shaders that leave them out. So there are two sets, and both are ready before they are needed
const lampsIn = on => lights.forEach(l => l.l.visible = on || !!l.stays), lampsNeeded = () => st.time === 'evening' || lights.some(l => l.on && !l.stays);
async function otherShaders() {
  const seen = new Set(), some = []; scene.traverse(o => { if (o.isMesh) for (const q of [o.material].flat()) if (!seen.has(q)) { seen.add(q); some.push(o); } });
  for (const o of some) { const had = renderer.info.programs.length; lampsIn(!lampsNeeded()); renderer.compile(o, cam, scene); lampsIn(lampsNeeded()); if (renderer.info.programs.length > had) { await nextFrame(); await nextFrame(); } else await rest(); }
}
function draw() {
  const list = floors(), walk = st.mode === 'walk'; renderer.info.reset(); blind.visible = pitBlind.visible = !list.includes(cellar); // never a view into nothing
  list.forEach((F, i) => {
    if (F === HOUSE) { if (shadowDirty) { sunShadow.needsUpdate = true; lights.forEach(l => { if (shadowDirty === true || shadowDirty.some(p => p.distanceTo(l.l.position) < 5.5)) l.stale = true; }); shadowDirty = false; } shade(HOUSE); env.frame(cam, walk, orbit.target); lampsIn(lampsNeeded()); const some = walk && st.time !== 'day' && lights.some(l => !l.on); if (some && (F.relit || !dusk)) relight(); daylight(some ? 2 : walk && st.time === 'day', some ? dusk : day, some ? +lights.at(-1).on : 1); }
    else { if (F.dirty) { F.lights.forEach(l => l.stale = true); F.dirty = false; } shade(F); if (F.relit) { F.relit = false; F.dim.set(F.lights.map(l => l.on)); movers.find(o => o.d?.shut).mt.emissiveIntensity = F.lights[2].on ? .4 : .05; } /* the yard door is lit by the laundry's lamp */ daylight(walk, st.time === 'day' ? F.day : F.dim); }
    // the second floor is drawn over the first: no background, and nothing from outdoors, which can't be seen from the stairs
    const bg = F.scene.background, off = i && F === HOUSE ? outdoors.filter(o => o.visible) : []; if (i) F.scene.background = null; off.forEach(o => o.visible = false); renderer.autoClear = !i; renderer.render(F.scene, cam); F.scene.background = bg; off.forEach(o => o.visible = true);
  }); const w = VW(), h = VH();
  if (st.mode === 'over') { const boxes = []; labels.map(l => { tmp.copy(l.v).setY(l.v.y + (st.cut === 'low' || st.cut === 'base' ? .6 : 1.2)); l.d = tmp.distanceTo(cam.position); tmp.project(cam); l.x = (tmp.x + 1) / 2 * w; l.y = (1 - tmp.y) / 2 * h; return l; }).forEach((l, i) => {
      const bw = l.w ??= l.b.offsetWidth, bh = 28, hitBox = l.f === +seesBasement() && boxes.some(q => Math.abs(q.x - l.x) < (q.w + bw) / 2 + 4 && Math.abs(q.y - l.y) < bh), ok = st.cut !== 'roof' && l.f === +seesBasement() && !hitBox && l.x > 0 && l.x < w && l.y > 74 && l.y < h - 16; l.b.style.visibility = ok ? 'visible' : 'hidden'; if (ok) { boxes.push({ x: l.x, y: l.y, w: bw }); l.b.style.transform = `translate(-50%,-50%) translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px)`; } }); }
  else { if (mapFloor !== me.f || document.body.dataset.text !== (darkText() ? 'dark' : 'light')) paintMap(); drawMap(); const r = (me.f ? lower.rooms : rooms).find(r => inPoly(r.p, me.x, me.y)); $('#where').textContent = r ? r.n : 'Outside'; }
}
let last = 0, moveSeen = null, busy = 0, slow = 0, seen = 0, ratio = renderer.getPixelRatio();
function tick(t) {
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  for (const o of movers) if (o.t !== o.want) { o.t = o.want > o.t ? Math.min(1, o.t + dt * 2.6) : Math.max(0, o.t - dt * 2.6); const e = o.t * o.t * (3 - 2 * o.t); o.move ? o.move(e) : o.g.rotation.y = o.c + (o.o - o.c) * e; (o.f || HOUSE).soil(o.g.position); dirty = true; }
  if (st.mode === 'walk') { edgeTurn(dt); step(dt); } else orbit.update();
  if (locked()) { if (t - lastLook > 70) { lastLook = t; const it = aim(); if (it !== hover || (it && tipEl.textContent !== it.label())) tip(it); } }
  else if (lastMove && lastMove !== moveSeen && !down && lastMove.pointerType === 'mouse') { moveSeen = lastMove; tip(pick(lastMove).it || null, lastMove); } if (down?.drag && hover) tip(null);
  if (warmUp) warmUp();
  if (dirty) { dirty = false; draw(); if (busy++ > 3 && dt < .05 && (cellar || !fetching)) { slow += dt; if (++seen === 40) { if (slow / 40 > .024 && ratio > .75) { ratio = Math.max(.75, ratio * .82); renderer.setPixelRatio(ratio); draw(); } slow = seen = busy = 0; } } } else busy = slow = seen = 0;
  if (!window.__stop) requestAnimationFrame(tick);
}
lights.forEach(l => l.set(true)); PITLIGHT.userData.it.set(true); scene.updateMatrixWorld(); resize(); enter(rooms.at(-1), true); requestAnimationFrame(tick);
if (__LOWER__ && !window.__stop) requestAnimationFrame(() => setTimeout(() => fetchLower().catch(() => {}), 250));
if (__TEST__) window.T_ = { nofog: () => { scene.fog.near = 1e6; scene.fog.far = 2e6; }, st, me, enter, overview, rooms, apply, draw, step, cam, orbit, lights, doorObjs, day, rects, segs, renderer, keys, tick, collide, HOUSE, lower, fetchLower, floors, movers, get cellar() { return cellar; } };
