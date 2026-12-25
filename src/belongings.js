// What makes each bedroom someone's. All the artwork lives on one painted sheet, so it draws in one go.
import * as T from 'three';
import { PX, X, Z, at } from './plan.js';
import { PICTURES, paintPictures, hangPictures } from './wallart.js';
const SW = 2048, SH = 1536, C = { ...PICTURES, poster: [0, 0, 448, 620], robe: [448, 0, 320, 560], dress: [768, 0, 320, 460], rug: [1088, 0, 448, 448], cross: [768, 460, 160, 160], para: [928, 460, 160, 220], anat: [1088, 460, 160, 220], paper: [1248, 460, 160, 220], folder: [1408, 460, 128, 220], badge: [653, 565, 110, 150], open: [652, 722, 240, 160], attic: [902, 684, 240, 338], cloth: [448, 580, 200, 300], bio: [1150, 700, 160, 220], cases: [4, 626, 290, 394] };
const RED = '#c4212b', GOLD = '#dda62f', PLUM = '#8a6a86';

function sheet() {
  const c = document.createElement('canvas'); c.width = SW; c.height = SH; const g = c.getContext('2d');
  const cell = (n, f) => { const [x, y, w, h] = C[n]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); };
  const gold = (y0, y1) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, '#f7d774'); q.addColorStop(.45, '#dda62f'); q.addColorStop(1, '#94641a'); return q; };
  const cross = (x, y, s) => { g.fillStyle = RED; g.fillRect(x - s / 2, y - s / 6, s, s / 3); g.fillRect(x - s / 6, y - s / 2, s / 3, s); };
  const folds = (w, h, a, n, top = .2) => { for (let i = 0; i < n; i++) { const x = (i + .5) / n * w, q = g.createLinearGradient(x - w / n / 2, 0, x + w / n / 2, 0); q.addColorStop(0, `rgba(70,84,104,${a})`); q.addColorStop(.45, 'rgba(70,84,104,0)'); q.addColorStop(1, `rgba(70,84,104,${a * .8})`); g.fillStyle = q; g.fillRect(x - w / n / 2, h * top, w / n, h); } };
  // a golden crown, split down the middle
  cell('poster', (w, h) => {
    g.fillStyle = '#efece4'; g.fillRect(0, 0, w, h); g.fillStyle = '#17233d'; g.fillRect(16, 16, w - 32, h - 32); const q = g.createRadialGradient(w / 2, h * .46, 20, w / 2, h * .46, 330); q.addColorStop(0, 'rgba(92,120,176,.6)'); q.addColorStop(1, 'rgba(92,120,176,0)'); g.fillStyle = q; g.fillRect(16, 16, w - 32, h - 32);
    const crack = [[4, -150], [-14, -96], [12, -58], [-10, -14], [14, 26], [-4, 60], [6, 92]];
    const half = s => { g.save(); g.translate(w / 2 + s * 13, h * .5 + (s > 0 ? 26 : 0)); g.rotate(s > 0 ? .17 : -.045); g.beginPath(); crack.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.lineTo(s * 400, 200); g.lineTo(s * 400, -260); g.closePath(); g.clip();
      g.fillStyle = gold(-150, 92); g.beginPath(); g.moveTo(-136, 84); g.lineTo(-158, -92); g.lineTo(-96, -8); g.lineTo(-76, -124); g.lineTo(-34, -20); g.lineTo(0, -152); g.lineTo(34, -20); g.lineTo(76, -124); g.lineTo(96, -8); g.lineTo(158, -92); g.lineTo(136, 84); g.closePath(); g.fill();
      g.fillStyle = '#b27c20'; g.fillRect(-146, 40, 292, 7); g.fillStyle = '#f9e196'; g.fillRect(-146, 47, 292, 3); for (const x of [-96, -48, 0, 48, 96]) { g.fillStyle = x % 96 ? '#e9eef6' : '#9c2533'; g.beginPath(); g.ellipse(x, 66, 9, 11, 0, 0, 7); g.fill(); }
      g.fillStyle = '#f7d774'; for (const [x, y] of [[-158, -96], [-76, -128], [0, -156], [76, -128], [158, -96]]) { g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); } g.strokeStyle = 'rgba(70,40,5,.8)'; g.lineWidth = 5; g.beginPath(); crack.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke(); g.restore(); };
    half(-1); half(1); for (const [x, y, a, s] of [[.47, .74, .4, 17], [.56, .79, 1.7, 12], [.41, .82, 2.6, 9], [.52, .86, .9, 7], [.63, .73, 2.1, 8]]) { g.save(); g.translate(x * w, y * h); g.rotate(a); g.fillStyle = gold(-s, s); g.beginPath(); g.moveTo(-s, s * .5); g.lineTo(s * .2, -s); g.lineTo(s, s * .7); g.fill(); g.restore(); }
  });
  cell('robe', (w, h) => { g.fillStyle = '#f7f8f9'; g.fillRect(0, 0, w, h); folds(w, h, .3, 7); g.fillStyle = '#7f8b9b'; g.beginPath(); g.ellipse(w / 2, h * .085, w * .125, h * .06, 0, 0, 7); g.fill(); g.fillStyle = '#59636f'; g.beginPath(); g.ellipse(w / 2, h * .092, w * .095, h * .046, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(80,94,112,.65)'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * .3, h * .2); g.quadraticCurveTo(w / 2, h * .235, w * .7, h * .2); g.moveTo(w / 2, h * .46); g.lineTo(w / 2, h); g.stroke(); cross(w / 2, h * .335, 92); g.fillStyle = '#dfe4ea'; g.fillRect(0, h - 10, w, 10); });
  cell('dress', (w, h) => { g.fillStyle = '#fafafa'; g.fillRect(0, 0, w, h); g.save(); g.translate(0, h * .4); folds(w, h * .6, .3, 8); g.restore(); g.fillStyle = GOLD; g.fillRect(0, h - 26, w, 18); g.fillRect(0, h * .4, w, 20); g.beginPath(); g.moveTo(w * .22, 0); g.lineTo(w / 2, h * .15); g.lineTo(w * .78, 0); g.lineTo(w * .7, 0); g.lineTo(w / 2, h * .11); g.lineTo(w * .3, 0); g.fill(); g.save(); g.translate(w / 2, h * .25); for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(-5, -13); g.lineTo(0, i % 2 ? -26 : -36); g.lineTo(5, -13); g.fill(); } g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill(); g.restore(); });
  cell('rug', (w, h) => { g.fillStyle = '#6f7f93'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8ab45'; g.lineWidth = 7; g.strokeRect(20, 20, w - 40, h - 40); g.save(); g.translate(w / 2, h / 2); g.fillStyle = '#d8ab45'; for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.beginPath(); g.moveTo(-13, -72); g.lineTo(0, i % 2 ? -132 : -182); g.lineTo(13, -72); g.fill(); } g.beginPath(); g.arc(0, 0, 60, 0, 7); g.fill(); g.fillStyle = '#6f7f93'; g.beginPath(); g.arc(0, 0, 45, 0, 7); g.fill(); g.fillStyle = '#e9e4d6'; g.beginPath(); g.arc(0, 0, 33, 0, 7); g.fill(); g.restore(); g.globalAlpha = .1; g.fillStyle = '#000'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.5); });
  cell('cross', (w, h) => { g.fillStyle = '#f7f8f9'; g.fillRect(0, 0, w, h); folds(w, h, .13, 3); cross(w / 2, h / 2, 104); });
  cell('cloth', (w, h) => { g.fillStyle = '#f7f8f9'; g.fillRect(0, 0, w, h); folds(w, h, .32, 4, 0); });
  const cover = (n, bg, ink, lines, art) => cell(n, (w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, 0, 9, h); g.fillStyle = ink; g.textAlign = 'center'; g.font = '600 24px Georgia,serif'; lines.forEach((t, i) => g.fillText(t, w / 2 + 4, 40 + i * 27)); art(w, h); });
  cover('para', '#22395c', '#f0e6c8', ['Parahuman', 'Studies'], (w, h) => { g.strokeStyle = '#d8ab45'; g.lineWidth = 5; for (const r of [18, 32, 46]) { g.beginPath(); g.arc(w / 2 + 4, h * .66, r, .4, 5.6); g.stroke(); } });
  cover('anat', '#efe9da', '#8d2a2a', ['Human', 'Anatomy'], (w, h) => { g.strokeStyle = '#8d2a2a'; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2 + 4, 92); g.lineTo(w / 2 + 4, 194); for (let i = 0; i < 5; i++) { const y = 108 + i * 16, r = 34 - Math.abs(i - 1.5) * 5; g.moveTo(w / 2 + 4 - r, y + 12); g.quadraticCurveTo(w / 2 + 4, y - 14, w / 2 + 4 + r, y + 12); } g.stroke(); });
  cover('bio', '#3c6b58', '#f1efe2', ['Cell', 'Biology'], (w, h) => { g.fillStyle = 'rgba(241,239,226,.85)'; g.beginPath(); g.ellipse(w / 2 + 4, h * .65, 46, 36, .3, 0, 7); g.fill(); g.fillStyle = '#3c6b58'; g.beginPath(); g.arc(w / 2 + 14, h * .63, 14, 0, 7); g.fill(); });
  // Flowers in the Attic: nothing but the title and the author
  cell('attic', (w, h) => { g.fillStyle = PLUM; g.fillRect(0, 0, w, h); g.fillStyle = '#fbf3e2'; g.textAlign = 'center'; g.font = '600 50px Georgia,serif'; ['Flowers', 'in the', 'Attic'].forEach((t, i) => g.fillText(t, w / 2, 84 + i * 56)); g.fillRect(w / 2 - 34, 228, 68, 2); g.font = '600 27px Georgia,serif'; g.fillText('V. C. Andrews', w / 2, 288); });
  // eighty numbered cases, with 53 and 70 picked out
  cell('cases', (w, h) => { g.fillStyle = '#74212f'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, 0, 14, h); g.fillStyle = '#f3ead2'; g.textAlign = 'center'; const x0 = w / 2 + 6; g.font = '600 37px Georgia,serif'; g.fillText('Parahuman', x0, 58); g.fillText('Case Numbers', x0, 100, w - 34); g.font = 'italic 27px Georgia,serif'; g.fillText('A Review', x0, 141);
    const p = 24, l = x0 - p * 5, t = 174; g.lineWidth = 1.6; g.strokeStyle = 'rgba(243,234,210,.55)'; g.font = '700 15px Arial,sans-serif'; for (let i = 0; i < 80; i++) { const x = l + i % 10 * p, y = t + (i / 10 | 0) * p; if (i === 52 || i === 69) { g.fillStyle = '#e5b23c'; g.fillRect(x + 1, y + 1, p - 2, p - 2); g.fillStyle = '#3d0f17'; g.fillText(i + 1, x + p / 2, y + 17.5); } else g.strokeRect(x + 3, y + 3, p - 6, p - 6); } });
  const text = (x, y, w, n, s) => { g.fillStyle = 'rgba(50,60,72,.6)'; for (let i = 0; i < n; i++) g.fillRect(x, y + i * s, w * (i % 4 === 3 ? .6 : .94 + (i % 3) * .03), s * .3); };
  cell('paper', (w, h) => { g.fillStyle = '#f7f5ee'; g.fillRect(0, 0, w, h); text(18, 22, w - 36, 16, 12); });
  cell('open', (w, h) => { g.fillStyle = '#f5f2e8'; g.fillRect(0, 0, w, h); text(14, 16, w / 2 - 30, 11, 12); text(w / 2 + 16, 86, w / 2 - 32, 5, 12); g.fillStyle = '#c98f86'; g.beginPath(); g.ellipse(w * .75, 46, 30, 24, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(w / 2 - 5, 0, 10, h); });
  cell('folder', (w, h) => { g.fillStyle = '#d9bd84'; g.fillRect(0, 0, w, h); g.fillStyle = '#f7f5ee'; g.fillRect(18, 22, w - 36, 30); text(26, 30, w - 56, 2, 11); g.strokeStyle = 'rgba(110,80,30,.5)'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4); });
  cell('badge', (w, h) => { g.fillStyle = '#fbfbfa'; g.fillRect(0, 0, w, h); g.fillStyle = RED; g.fillRect(0, 0, w, 32); g.fillStyle = '#fff'; g.font = '600 17px Georgia,serif'; g.textAlign = 'center'; g.fillText('Volunteer', w / 2, 22); g.fillStyle = '#c9ced4'; g.fillRect(w / 2 - 24, 44, 48, 54); g.fillStyle = '#7a5640'; g.beginPath(); g.arc(w / 2, 66, 17, 0, 7); g.fill(); g.fillStyle = '#e6c3aa'; g.beginPath(); g.arc(w / 2, 69, 11, 0, 7); g.fill(); g.fillStyle = '#27313c'; g.font = '600 16px Georgia,serif'; g.fillText('Amy Dallon', w / 2, 126); });
  paintPictures(g);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}

// tools for putting parts of a painted sheet into a room, used on both floors
export const pictureMaterial = (M, map) => M('#ffffff', { map, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
export function pictureTools(C, SW, SH, art, raw) {
  const uv = (n, a, b) => { const [x, y, w, h] = C[n]; return [(x + 2 + a * (w - 4)) / SW, 1 - (y + 2 + b * (h - 4)) / SH]; };
  const mesh = (pos, uvs, idx) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); raw(g, art); };
  // a flat picture: centre, half width vector, half height vector (pointing up the page)
  const pic = (n, c, r, u) => { const p = [], q = []; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(c[0] + r[0] * a + u[0] * b, c[1] + r[1] * a + u[1] * b, c[2] + r[2] * a + u[2] * b); q.push(...uv(n, (a + 1) / 2, (1 - b) / 2)); } mesh(p, q, [0, 1, 2, 0, 2, 3]); };
  // lying flat, turned by a, page top away from the reader standing on the +z side
  const lay = (n, px, py, y, w, h, a = 0) => { const s = Math.sin(a), k = Math.cos(a); pic(n, [X(px), y, Z(py)], [k * w / 2, 0, -s * w / 2], [-s * h / 2, 0, -k * h / 2]); };
  // hanging cloth: [height, half width] rows, against a wall. o: point on the wall, r: along the wall, out: into the room
  const cloth = (n, o, r, out, rows, depth, ripple, cols = 10) => { const p = [], q = [], id = [], y0 = rows[0][0], y1 = rows.at(-1)[0]; let wide = 0; rows.forEach(e => wide = Math.max(wide, e[1])); rows.forEach(([y, w, sh = 0], j) => { const t = (y0 - y) / (y0 - y1); for (let i = 0; i <= cols; i++) { const a = i / cols * 2 - 1, d = .012 + depth * Math.sqrt(Math.max(0, 1 - a * a)) * (.55 + .45 * t) + ripple * t * Math.cos(a * 11 + j * .25) * (1 - a * a * .6), s = sh + a * w; p.push(o[0] + r[0] * s + out[0] * d, y, o[2] + r[2] * s + out[2] * d); q.push(...uv(n, .5 + a * w / wide / 2, t)); } if (j) for (let i = 0; i < cols; i++) { const k = (j - 1) * (cols + 1) + i; id.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2); } }); mesh(p, q, id); };
  // a framed picture: the front, plus four thin edges in the frame's own colour. dir 'x' means the wall runs along the other axis
  const hang = (n, dir, at, sign, along, y, w, h, d = .03) => {
    const N = dir === 'x' ? [sign, 0, 0] : [0, 0, sign], r = [N[2], 0, -N[0]], o = dir === 'x' ? [X(at), y, Z(along)] : [X(along), y, Z(at)], P = (a, b, c) => [o[0] + r[0] * a * w / 2 + N[0] * c, y + b * h / 2, o[2] + r[2] * a * w / 2 + N[2] * c], q = uv(n, .012, .5), pos = [], uvs = [], id = [];
    const face = (l, t) => { const k = pos.length / 3; l.forEach((p, i) => { pos.push(...p); uvs.push(...(t ? t[i] : q)); }); id.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    face([P(-1, -1, d), P(1, -1, d), P(1, 1, d), P(-1, 1, d)], [uv(n, 0, 1), uv(n, 1, 1), uv(n, 1, 0), uv(n, 0, 0)]);
    face([P(1, -1, d), P(1, -1, 0), P(1, 1, 0), P(1, 1, d)]); face([P(-1, -1, 0), P(-1, -1, d), P(-1, 1, d), P(-1, 1, 0)]); face([P(-1, 1, d), P(1, 1, d), P(1, 1, 0), P(-1, 1, 0)]); face([P(-1, -1, 0), P(1, -1, 0), P(1, -1, d), P(-1, -1, d)]); mesh(pos, uvs, id);
  };
  return { uv, mesh, pic, lay, cloth, hang };
}

export function furnishBedrooms({ m, M, raw, box, cyl, B, up }) {
  const art = pictureMaterial(M, sheet()), tools = pictureTools(C, SW, SH, art, raw), { uv, mesh, pic, lay, cloth, hang } = tools, gold = M('#e3ae3a', { roughness: .32, metalness: .35 }), leather = m.walnut;
  const book = (n, px, py, y, w, h, th, a, spine) => { const g = new T.BoxGeometry(w, th, h); g.rotateY(a); g.translate(X(px), y + th / 2, Z(py)); up.put(g, spine); if (n) lay(n, px, py, y + th + .0008, w, h, a); return y + th; };
  const lamp = (dir, at, sign, along, y, w) => { const q = w * PX / 2, a = Math.min(at + sign * 8, at + sign * 16), b = Math.max(at + sign * 8, at + sign * 16), s0 = Math.min(at, at + sign * 10), s1 = Math.max(at, at + sign * 10); dir === 'x' ? (B(a, b, along - q, along + q, y, y + .025, gold, 0), B(s0, s1, along - 2, along + 2, y + .008, y + .02, gold, 0)) : (B(along - q, along + q, a, b, y, y + .025, gold, 0), B(along - 2, along + 2, s0, s1, y + .008, y + .02, gold, 0)); };
  up(() => hangPictures(hang, lamp));
  const T0 = .74; // desk top

  /* Amy: the healer who never quite gets the evening off */
  at('amyDesk', () => up(() => { const o = [X(62), 0, Z(258)], r = [0, 0, -1], out = [1, 0, 0]; B(62, 66, 215, 301, 1.98, 2.06, m.oak, .004); B(66, 74, 256, 260, 2, 2.03, m.dark, 0);
    cloth('robe', o, r, out, [[2.06, .05], [2.03, .12], [1.95, .15], [1.86, .14], [1.8, .1], [1.75, .19], [1.68, .235], [1.45, .22], [1.1, .235], [.75, .26], [.5, .285]], .1, .018, 14); for (const s of [-1, 1]) cloth('cloth', [o[0] + .015, 0, o[2]], r, out, [[1.72, .045, s * .21], [1.5, .06, s * .255], [1.25, .072, s * .28], [1.02, .09, s * .295]], .06, .008, 4); }));
  // spare robe thrown over the chair back, symbol facing the door
  at('amyDesk', () => { const cx = X(330), z = Z(246) + .2, w = .2, P = (n, a, b, c, d) => { const p = [...a, ...b, ...c, ...d]; mesh(p, [...uv(n, 0, 1), ...uv(n, 1, 1), ...uv(n, 1, 0), ...uv(n, 0, 0)], [0, 1, 2, 0, 2, 3]); };
    P('cross', [cx - w - .01, .5, z + .055], [cx + w + .02, .47, z + .06], [cx + w, .945, z + .03], [cx - w, .945, z + .03]); P('cloth', [cx - w, .945, z + .03], [cx + w, .945, z + .03], [cx + w, .945, z - .025], [cx - w, .945, z - .025]); P('cloth', [cx + w, .66, z - .05], [cx - w, .7, z - .05], [cx - w, .945, z - .025], [cx + w, .945, z - .025]); });
  // the desk, buried
  at('amyDesk', () => { let y = book(null, 108, 100, T0, .21, .28, .04, .1, m.b1); y = book('bio', 110, 98, y, .19, .26, .035, -.16, m.b4); y = book('anat', 106, 101, y, .2, .27, .045, .22, m.b5); lay('open', 172, 160, T0 + .022, .36, .25, .12); box(X(172) - .175, X(172) + .175, T0, T0 + .02, Z(160) - .12, Z(160) + .12, m.linen, 0);
    [[212, 88, .5], [186, 108, -.35], [100, 168, .25], [420, 100, -.2], [226, 176, 1.1]].forEach(([a, b, q], i) => lay('paper', a, b, T0 + .002 + i * .0012, .2, .28, q)); lay('badge', 405, 176, T0 + .006, .085, .115, -.3); cyl(X(148), T0, T0 + .095, Z(82), .036, m.b1, .04, 14); cyl(X(424), T0, T0 + .095, Z(74), .036, m.white, .04, 14); lay('paper', 440, 262, .02, .2, .28, .7); lay('paper', 482, 232, .021, .2, .28, -.4);
    // scarf slipping off the end of the desk
    const p = [], q = [], id = [], path = [[386, .755], [404, .765], [424, .757], [442, .752], [449, .72], [450, .6], [449, .47], [451, .35]]; path.forEach(([a, y2], i) => { for (const s of [-1, 1]) { p.push(X(a), y2 + (s > 0 ? .006 : 0), Z(146) + s * .075 + Math.sin(i * 1.3) * .012); q.push(...uv('cloth', (s + 1) / 2, i / 7)); } if (i) { const k = i * 2; id.push(k - 2, k - 1, k, k, k - 1, k + 1); } }); mesh(p, q, id); });
  // two very small bonsai: a curved one on the desk, a leaning one beside the bed
  const leaf = M('#4a7332');
  const bonsai = (x, y, z, ry, pot, trunk, limbs, pads) => {
    const at = new T.Matrix4().makeRotationY(ry).setPosition(x, y, z), add = (g, mt) => up.put(g.applyMatrix4(at), mt), bit = (w, h, d, u, v, q, mt) => add(new T.BoxGeometry(w, h, d).translate(u, v, q), mt);
    bit(.112, .026, .076, 0, .019, 0, pot); bit(.122, .007, .086, 0, .0345, 0, pot); for (const i of [-1, 1]) bit(.016, .008, .07, i * .042, .004, 0, pot); bit(.108, .004, .072, 0, .037, 0, m.walnut);
    const wood = (path, r0, r1) => { const k = 6, pos = [], ix = []; path.forEach(([u, v, q], i) => { const r = r0 + (r1 - r0) * i / (path.length - 1); for (let j = 0; j < k; j++) { const t = j / k * 2 * Math.PI; pos.push(u + Math.cos(t) * r, v, q - Math.sin(t) * r); if (i) { const o = (i - 1) * k, n = (j + 1) % k; ix.push(o + j, o + n, o + k + n, o + j, o + k + n, o + k + j); } } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); add(g, m.walnut); };
    wood(trunk, .0095, .0035); limbs.forEach(l => wood(l, .004, .002));
    // each cushion of leaves is a flattened ball with a lumpy skin
    const lump = (u, v, q, w, h, d, mt) => { const g = new T.IcosahedronGeometry(1, 2), o = g.attributes.position; for (let i = 0; i < o.count; i++) { const a = o.getX(i), b = o.getY(i), c = o.getZ(i), r = 1 + .13 * Math.sin(a * 9 + u * 300) * Math.sin(c * 8 + 1) + .09 * Math.sin(b * 11 + a * 5); o.setXYZ(i, u + a * r * w, v + (b > 0 ? b : b * .45) * r * h, q + c * r * d); } g.computeVertexNormals(); add(g, mt); };
    pads.forEach(([u, v, q, w, h, d], i) => lump(u, v, q, w, h, d, i % 2 && y > .6 ? leaf : m.b4)); lump(.022, .038, .012, .022, .007, .016, y > .6 ? leaf : m.b4);
  };
  at('amyDesk', () => bonsai(X(382), T0, Z(94), .35, m.b2, [[0, .036, 0], [.006, .05, .001], [.017, .068, .002], [.012, .09, 0], [-.004, .108, -.003], [-.006, .128, -.002], [.004, .148, 0]],
    [[[.014, .082, 0], [.034, .092, .006], [.05, .098, .008]], [[-.002, .106, 0], [-.024, .114, -.006], [-.042, .12, -.008]]], [[.054, .101, .008, .03, .016, .024], [-.045, .123, -.008, .032, .017, .025], [.004, .152, 0, .034, .022, .028], [.012, .124, .02, .02, .012, .016]]));
  at('amyBed', () => bonsai(X(389), .52, Z(770), -.5, m.b1, [[-.022, .036, 0], [-.018, .05, 0], [-.006, .064, .002], [.012, .076, .003], [.026, .09, .002], [.032, .106, 0]],
    [[[-.004, .064, 0], [-.02, .078, -.004], [-.034, .086, -.006]]], [[.036, .112, 0, .034, .019, .027], [-.036, .09, -.006, .026, .014, .021], [.014, .092, .018, .019, .011, .015]]));
  // two more stacks by the shelf that no longer fit in it
  at('amyShelf', () => { let y = book(null, 508, 372, 0, .22, .3, .05, .1, m.b2); y = book(null, 510, 374, y, .2, .28, .04, -.2, m.b5); book('anat', 507, 371, y, .2, .27, .04, .35, m.b1); });
  // and a novel on the floor beside it, leaning on the wall with its cover to the room
  at('amyShelf', () => { const w = .165, h = .232, t = .032, tilt = -.24, M4 = new T.Matrix4().makeRotationY(-Math.PI / 2 + .07).multiply(new T.Matrix4().makeRotationX(tilt)).setPosition(X(615) - h * Math.sin(-tilt) - .004, .001, Z(350) - .125);
    up.put(new T.BoxGeometry(w - .008, h - .01, t - .006).translate(.001, h / 2, t / 2).applyMatrix4(M4), m.b5); // the pages
    const V = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(M4).toArray(), quad = (a, b, c, d, k) => mesh([...a, ...b, ...c, ...d], k ? [...uv('attic', 0, 1), ...uv('attic', 1, 1), ...uv('attic', 1, 0), ...uv('attic', 0, 0)] : [0, 1, 2, 3].flatMap(() => uv('attic', .03, .5)), [0, 1, 2, 0, 2, 3]);
    const board = (x0, x1, z0, z1, k) => { const y0 = 0, y1 = h; quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), k); quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0)); quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1)); quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0)); quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0)); };
    board(-w / 2, w / 2, t - .003, t, 1); board(-w / 2, w / 2, 0, .003); board(-w / 2, -w / 2 + .004, .003, t - .003); });

  /* Victoria: Glory Girl, front and centre */
  at('vicRug', () => lay('rug', 1800.5, 537, .0192, 2.5, 2.5));
  at('vicShelf', () => up(() => { pic('poster', [X(1992), 1.53, Z(62) + .008], [.33, 0, 0], [0, .457, 0]);
    const o = [X(2126), 0, Z(178)], r = [0, 0, 1], out = [-1, 0, 0]; B(2121, 2126, 164, 192, 1.97, 2.03, m.oak, .003); cyl(X(2119), 1.88, 2.0, Z(178), .006, m.steel, .006, 6); B(2117, 2121, 142, 214, 1.865, 1.885, m.oak, .004);
    cloth('cloth', [o[0], 0, o[2]], r, out, [[1.84, .12, .1], [1.6, .17, .14], [1.2, .23, .17], [.98, .25, .18]], .03, .01, 6); // short cape, off one shoulder
    cloth('dress', [o[0] - .03, 0, o[2]], r, out, [[1.87, .13], [1.8, .14], [1.68, .15], [1.55, .135], [1.47, .118], [1.4, .14], [1.25, .2], [1.08, .25], [.97, .275]], .075, .02, 14); }));
  // tiara on a cushion, whole
  at('vicDrawers', () => { B(1424, 1486, 388, 450, 1.0, 1.07, m.b2, .03); const cx = X(1455), cz = Z(419), n = 12, rad = .095, V = (a, y, k = 1) => [cx + Math.cos(a) * rad * k, y, cz + Math.sin(a) * rad * k], tri = []; const a0 = -.95, a1 = Math.PI + .95 - Math.PI, span = 1.9 + Math.PI * .28; const at = i => -span / 2 + span * i / n; for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1), y = 1.072; tri.push(V(a, y), V(b, y), V(b, y + .022), V(a, y), V(b, y + .022), V(a, y + .022)); if (i > 0 && i < n - 1) { const c = (a + b) / 2, h = .035 + .075 * Math.pow(Math.cos(c / (span / 2) * 1.35), 2); tri.push(V(a, y + .02), V(b, y + .02), V(c, y + .02 + h, 1.12)); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(tri.flat(), 3)); g.computeVertexNormals(); gold.side = T.DoubleSide; up.put(g, gold); });
  at('vicDesk', () => { let y = book(null, 1432, 118, T0, .23, .31, .05, .06, m.b2); y = book(null, 1433, 117, y, .21, .29, .035, -.08, m.b5); book('para', 1431, 118, y, .22, .3, .045, .12, m.dark); book('para', 1492, 164, T0, .2, .27, .03, -.5, m.b2);
    book('cases', 1680, 101, T0, .2, .272, .026, -.16, m.b1);
    // a basketball hoop about as big as the bonsai, for flicking paper at
    const at = new T.Matrix4().makeRotationY(-.42).setPosition(X(1737), T0, Z(92)), add = (g, mt) => up.put(g.applyMatrix4(at), mt), bit = (w, h, d, u, v, q, mt) => add(new T.BoxGeometry(w, h, d).translate(u, v, q), mt), orange = M('#d8682a');
    bit(.096, .01, .082, 0, .005, .012, m.dark); bit(.009, .125, .007, 0, .0725, -.016, m.steel); bit(.118, .076, .004, 0, .143, -.01, m.white); for (const s of [-1, 1]) { bit(.0022, .03, .001, s * .019, .136, -.0077, orange); bit(.04, .0022, .001, 0, .136 + s * .0148, -.0077, orange); } bit(.012, .004, .012, 0, .119, -.003, orange);
    const hoop = .021; add(new T.TorusGeometry(hoop, .0016, 6, 20).rotateX(Math.PI / 2).translate(0, .119, hoop + .003), orange);
    for (let i = 0; i < 10; i++) for (const s of [-.5, .5]) { const p = (a, r, y) => new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r + hoop + .003), a = i * Math.PI / 5, e = p(a, hoop, .118), f = p(a + s * Math.PI / 2.5, .013, .087), d = f.clone().sub(e); add(new T.CylinderGeometry(.0005, .0005, d.length(), 3, 1, true).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())).translate((e.x + f.x) / 2, (e.y + f.y) / 2, (e.z + f.z) / 2), m.white); }
    const r = .0145, ball = g => add(g.rotateZ(.5).translate(.062, r, .064), g.type === 'SphereGeometry' ? orange : m.dark); ball(new T.SphereGeometry(r, 16, 12)); for (const g of [new T.TorusGeometry(r, .0005, 4, 20), new T.TorusGeometry(r, .0005, 4, 20).rotateY(Math.PI / 2), new T.TorusGeometry(r, .0005, 4, 20).rotateX(Math.PI / 2)]) ball(g);
  });

  /* Carol brings her work home. Mark's side stays bare. */
  at('mcBed', () => { const y = .45, a = [434, 484, 1402, 1482]; B(...a, y, y + .1, leather, .012); B(433.2, 484.8, 1401.2, 1482.8, y + .05, y + .055, m.dark, 0); B(424, 428, 1428, 1456, y + .042, y + .062, m.dark, .004); for (const q of [1428, 1452]) B(427, 434, q, q + 4, y + .044, y + .06, m.dark, 0); for (const q of [1411, 1467]) B(431, 434.5, q, q + 7, y + .036, y + .07, gold, 0); lay('folder', 456, 1512, y + .004, .22, .3, .3); });
  at('mcDresser', () => { let h = .75; for (let i = 0; i < 6; i++) { B(640 - (i % 3) * 3, 688 - (i % 2) * 4, 1677, 1717, h, h + .018, i % 2 ? m.b5 : m.arm, 0); h += .019; } lay('folder', 663, 1697, h + .001, .24, .2, .05); h = .75; for (let i = 0; i < 3; i++) { B(566, 612 - i * 3, 1679, 1716, h, h + .02, [m.b5, m.arm, m.b5][i], 0); h += .021; } lay('paper', 588, 1697, h + .001, .2, .19, 0); });
  return tools;
}
