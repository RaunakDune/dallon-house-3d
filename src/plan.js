// Every coordinate is a pixel position measured from the floorplan drawing.
// 190 px = 1 m, from taking the interior doors as about 32 inches wide. The rooms are then built 10% larger (SCALE),
// at Wildbow's suggestion, while the furniture keeps its real size. That leaves more space to walk around it.
export const PX = 190, CX = 1088, CY = 1297, SCALE = 1.1;
// the lot in metres from the middle of the house: left, right, back and front fences
export const LOT = { l: -8.1, r: 11.6, b: -13, f: 13.7 };
// drawing position to position in the larger house, still in pixels
export const wx = p => (p - CX) * SCALE + CX, wz = p => (p - CY) * SCALE + CY;
// pixels to metres. Furniture is written down in drawing positions and moved as a group, see spots below
let ox = 0, oz = 0, k = 1;
export const ax = p => (p - CX) * k + CX + ox, az = p => (p - CY) * k + CY + oz;
export const X = p => (ax(p) - CX) / PX, Z = p => (az(p) - CY) / PX;
const view = (a, b, c, f) => { const was = [ox, oz, k]; [ox, oz, k] = [a, b, c]; const r = f(); [ox, oz, k] = was; return r; };
// parts of the building itself: drawing positions, stretched with the walls
export const built = f => view(0, 0, SCALE, f);
// furniture groups: [room, group, where it sits across, where it sits down]. Rooms and groups are left, right, top, bottom on the drawing.
// l, r, t, b keep the distance to that wall, a number is a share of the free space, and nothing keeps the share it has on the drawing
const AMY = [62, 615, 62, 851], VIC = [1388, 2126, 62, 813], MC = [62, 908, 1091, 1720], BATH = [644, 1358, 62, 626], KIT = [1388, 2126, 841, 1372], DIN = [1388, 2126, 1400, 2160], HALLF = [1388, 1929, 2189, 2549], CLO = [1954, 2126, 2189, 2549], LIV = [62, 1121, 1747, 2549], LIVH = [62, 1358, 1747, 2549];
const spots = {
  amyDesk: [AMY, [62, 446, 62, 290], 'l', 't'], amyDrawers: [AMY, [70, 207, 320, 481], 'l'], amyShelf: [AMY, [490, 615, 350, 600], 'r'], amyBed: [AMY, [62, 407, 492, 850], 'l', 'b'], amyRug: [AMY, [135, 511, 309, 537]],
  vicDesk: [VIC, [1388, 1767, 62, 290], 'l', 't'], vicShelf: [VIC, [1820, 2126, 62, 308], 'r', 't'], vicDrawers: [VIC, [1388, 1515, 314, 639], 'l'], vicBed: [VIC, [1763, 2120, 462, 807], 'r', 'b'], vicRug: [VIC, [1562, 2039, 298, 776]],
  mcShelf: [MC, [62, 583, 1091, 1145], 'l', 't'], mcTV: [MC, [62, 203, 1206, 1674], 'l'], mcBed: [MC, [408, 895, 1277, 1720], 'r', 'b'], mcDresser: [MC, [275, 722, 1675, 1720], null, 'b'],
  vanity: [BATH, [644, 913, 62, 626], 'l', 't'], tub: [BATH, [917, 1358, 62, 287], 'r', 't'], toilet: [BATH, [1145, 1358, 422, 578], 'r'],
  northCounter: [KIT, [1388, 1859, 841, 964], 'l', 't'], stove: [KIT, [1388, 1546, 1127, 1372], 'l', 'b'], sink: [KIT, [1703, 2126, 1047, 1372], 'r', 'b'],
  table: [DIN, [1557, 2061, 1420, 2158], null, .5], buffet: [DIN, [1388, 1448, 1482, 2087], 'l'],
  coats: [HALLF, [1395, 1449, 2219, 2273], 'l', 't'], hallChest: [HALLF, [1802, 1927, 2357, 2549], 'r', 'b'], rail: [CLO, [1995, 2083, 2345, 2549], null, 'b'],
  shelfLeft: [LIV, [62, 385, 1747, 1828], 'l', 't'], tvUnit: [LIV, [388, 790, 1747, 1810], null, 't'], shelfRight: [LIV, [792, 1118, 1747, 1817], 'r', 't'], couches: [LIV, [80, 1109, 1878, 2538], 'l', 'b'],
  chairA: [LIVH, [970, 1135, 2092, 2260]], chairB: [LIVH, [912, 1072, 1841, 2001]],
};
const shift = (w, lo, hi, a, b, how) => how === 'l' || how === 't' ? w(lo) - lo : how === 'r' || how === 'b' ? w(hi) - hi : w(lo) + (how ?? (a - lo) / (hi - lo - b + a)) * (w(hi) - w(lo) - b + a) - a;
export const at = (name, f) => { const [r, g, h, v] = spots[name]; return view(shift(wx, r[0], r[1], g[0], g[1], h), shift(wz, r[2], r[3], g[2], g[3], v), 1, f); };
// big: a picture window, with a lower sill and a wide middle pane
const w = (a, b, big) => ({ a, b, t: 'w', big }), d = (a, b) => ({ a, b, t: 'd' });
// x0,x1,y0,y1, direction it runs, openings, outside faces
// Three windows differ from the drawing. The living room had three small ones at the front and two at the side, now one picture
// window over each couch. The main bedroom had none, and Wildbow agreed it should have one in its outside wall.
const drawnWalls = [
  [13,2163,13,62,'x',[w(304,582),w(1002,1280),w(1588,1867)],['-z','-x','+x']],
  [13,2163,2549,2581,'x',[w(330,910,1),w(1390,1494),d(1507,1698),w(1719,1821)],['+z','-x','+x']],
  [13,62,62,2549,'z',[w(1310,1662),w(1960,2385,1)],['-x']],
  [2126,2163,62,2549,'z',[w(291,569),d(842,997),w(1033,1311),w(1497,1699),w(1802,2004)],['+x']],
  [615,644,62,655,'z',[]], [644,1358,626,655,'x',[d(919,1074)]],
  [1358,1388,62,2549,'z',[d(664,813),d(972,1123),d(2281,2449)]],
  [1388,2126,813,841,'x',[]],
  [62,429,851,880,'x',[]], [402,429,880,1064,'z',[d(888,1048)]],
  [62,1093,1064,1091,'x',[d(602,755),d(861,1025)]],
  [755,783,1091,1276,'z',[]], [1093,1121,1064,1747,'z',[d(1276,1411)]],
  [783,1093,1247,1276,'x',[]], [908,942,1276,1720,'z',[]],
  [62,1093,1720,1747,'x',[{ a:942, b:1093, t:'u' }]], // u: the wall starts higher up here, for headroom on the stairs under it
  [1388,2126,1372,1400,'x',[d(1552,1699)]],
  [1388,2126,2160,2189,'x',[d(1469,1625)]],
  [1929,1954,2189,2549,'z',[d(2192,2342)]],
];
const drawnDiag = { a:[412,866], b:[628,641], d0:.27, d1:.76 };
const dl=[216,-225].map(v=>v/311.9);
const drawnDoors = [
  { n:'front door', h:[1696,2565], c:[-1,0], o:[0,1], l:187, ext:1 },
  { n:'back door', h:[2145,995], c:[0,-1], o:[1,0], l:151, ext:1 },
  { n:'door', h:[1072,640], c:[-1,0], o:[0,-1], l:151 },
  { n:'door', h:[1373,808], c:[0,-1], o:[1,0], l:143 },
  { n:'door', h:[412+216*.275,866-225*.275], c:dl, o:[dl[1],-dl[0]], l:149 },
  { n:'door', h:[415,1046], c:[0,-1], o:[1,0], l:156 },
  { n:'door', h:[753,1078], c:[-1,0], o:[0,1], l:149 },
  { n:'door', h:[863,1078], c:[1,0], o:[0,-1], l:160 },
  { n:'door', h:[1107,1279], c:[0,1], o:[-1,0], l:130 },
  { n:'door', h:[1941,2194], c:[0,1], o:[-1,0], l:146 },
];
// name, polygon, label point, standing point, looking at
const r=(a,b,c,e)=>[[a,c],[b,c],[b,e],[a,e]];
const drawnRooms = [
  { n:"Amy's room", p:[[62,62],[630,62],[630,640],[420,860],[62,866]], at:[420,470], s:[455,655], v:[190,300] },
  { n:"Victoria's room", p:r(1374,2126,62,827), at:[1960,250], s:[1530,730], v:[1880,330] },
  { n:"Mark & Carol's room", p:[[62,1078],[769,1078],[769,1262],[925,1262],[925,1734],[62,1734]], at:[480,1400], s:[330,1200], v:[660,1560] },
  { n:'Bathroom', p:r(630,1374,62,640), at:[1010,360], s:[880,480], v:[1260,330] },
  { n:'Kitchen', p:r(1374,2126,827,1386), at:[1720,1130], s:[1560,1070], v:[2090,1150] },
  { n:'Dining room', p:r(1374,2126,1386,2174), at:[1808,1780], s:[1510,1450], v:[1850,1960] },
  { n:'Living room', p:r(62,1121,1734,2549), at:[600,2110], s:[1230,2440], v:[420,1960] },
  { n:'Front hall', p:r(1374,1941,2174,2549), at:[1630,2370], s:[1700,2480], v:[1400,2230] },
  { n:'Hallway', p:r(1121,1374,640,2549), at:[1240,1600], s:[1240,2350], v:[1240,1200] },
  { n:'Emergency closet', p:r(769,1107,1078,1262), at:[938,1170], s:[943,930], v:[943,1180] },
  { n:'Linen cupboard', p:r(62,415,866,1078), at:[235,972], s:[560,965], v:[250,965] },
  { n:'Front closet', p:r(1941,2126,2174,2549), at:[2035,2370], s:[1992,2226], v:[2070,2470] },
  { n:'Hallway', p:r(430,1374,640,1078), hide:1 },
  { n:'Basement stairs', p:r(925,1107,1262,1734), at:[1017,1530], s:[1017,1345], v:[1017,1700] },
  { n:'Front yard', p:[], s:[1600,3870], v:[1330,2500] },
];

// everything above, moved out to the larger house
const xy = q => [wx(q[0]), wz(q[1])];
const place = ([a, b, c, e, dir, ops, out, look]) => { const f = dir === 'x' ? wx : wz; return [wx(a), wx(b), wz(c), wz(e), dir, ops.map(o => ({ ...o, a: f(o.a), b: f(o.b) })), out, look]; };
export const walls = drawnWalls.map(place);
export const diag = { ...drawnDiag, a: xy(drawnDiag.a), b: xy(drawnDiag.b) };
const hang = q => ({ ...q, h: xy(q.h), l: q.l * SCALE }), room = q => ({ ...q, p: q.p.map(xy), ...(q.s && { s: xy(q.s), v: xy(q.v) }), ...(q.at && { at: xy(q.at) }) });
export const doors = drawnDoors.map(hang);
export const rooms = drawnRooms.map(room);

// The basement, from Wildbow's own sketch of it: rec room across the front, open storage beside the stairs, a workshop with benches
// around the walls, laundry at the back with a door to the yard, and the spare room and bathroom off the same hall.
// Same drawing coordinates as upstairs. The last entry of a wall gives the finish of a side: p panelling, c concrete, n nothing to see
export const DROP = 2.4, STAIR = { x0: (wx(942) - CX) / PX, x1: (wx(1093) - CX) / PX, z0: (wz(1466) - CY) / PX, n: 12, tread: .2, end: 2.98, edge: 2.98 + 1.5 / PX }; // metres. end: where the stair walls stop, edge: the front face of their end posts
// the stairwell in the side yard: from the grass at z0 down to a landing at foot, by the basement door
export const PIT = { x0: (wx(2163) - CX) / PX, x1: 7.17, z0: -5.9, foot: -3.9, end: -2.95, n: 11, door: [(wz(636) - CY) / PX, (wz(786) - CY) / PX] };
const ZE = STAIR.end * PX / SCALE + CY, small = (a, b) => ({ a, b, t: 'w', small: 1 }), C = { '+z': 'c' }, PC = { '+z': 'p', '-z': 'c' };
const drawnLower = [
  [13,1103,13,62,'x',[small(470,630)],['-z','-x']], [1103,2163,13,62,'x',[small(1560,1720)],['-z','+x'],C],
  [13,62,62,832,'z',[],['-x']], [13,62,832,1696,'z',[],['-x'],{ '+x':'c' }], [13,62,1696,2549,'z',[],['-x'],{ '+x':'p' }],
  [2126,2163,62,1696,'z',[d(636,786),small(1180,1340)],['+x'],{ '-x':'c' }], [2126,2163,1696,2549,'z',[small(2110,2270)],['+x'],{ '-x':'p' }],
  [13,2163,2549,2581,'x',[small(1175,1335)],['+z','-x','+x'],{ '-z':'p' }],
  // spare room
  [1093,1113,62,842,'z',[d(75,223)],[],{ '+x':'c','+z':'c' }], [62,549,822,842,'x',[],[],C], [549,922,822,842,'x',[]], [922,1093,822,842,'x',[],[],C],
  // bathroom
  [549,569,842,1257,'z',[],[],{ '-x':'c' }], [922,942,842,1257,'z',[d(1061,1210)],[],{ '+x':'c','+z':'c' }], [569,922,1237,1257,'x',[],[],C],
  // around the stairs
  [922,1113,1440,1460,'x',[],[],{ '-z':'c','+z':'n','-x':'c','+x':'c' }], [1093,1113,1460,1696,'z',[],[],{ '+x':'c','-x':'n' }], [1093,1113,1696,ZE,'z',[],[],{ '+x':'p','-x':'n','+z':'p' }],
  [922,942,1460,1696,'z',[],[],{ '-x':'c','+x':'n' }], [922,942,1696,ZE,'z',[],[],{ '-x':'p','+x':'n','+z':'p' }],
  // rec room, and the back wall of the workshop
  [62,922,1683,1709,'x',[],[],PC], [1113,2126,1683,1709,'x',[d(1113,1451)],[],PC], [1435,2126,824,850,'x',[],[],{ '-z':'c','+z':'c','-x':'c' }],
];
const drawnLowerDoors = [ { n:'door', h:[1103,221], c:[0,-1], o:[-1,0], l:146 }, { n:'door', h:[932,1208], c:[0,-1], o:[-1,0], l:147 }, { n:'basement door', h:[2146,784], c:[0,-1], o:[1,0], l:146, ext:1, shut:1 } ];
const drawnLowerRooms = [
  { n:'Basement stairs', p:r(942,1093,1450,ZE), hide:1 },
  { n:'Rec room', p:r(62,2126,1696,2549), at:[1590,2230], s:[1180,2060], v:[300,2180] },
  { n:'Workshop', p:r(1435,2126,837,1696), at:[1780,1300], s:[1515,1480], v:[1900,1000] },
  { n:'Laundry room', p:r(1103,2126,62,837), at:[1620,440], s:[1295,650], v:[1960,380] },
  { n:'Basement hall', p:r(932,1435,832,1696), hide:1 },
  { n:'Basement bathroom', p:r(559,932,832,1247), at:[745,1040], s:[870,1180], v:[700,900] },
  { n:'Storage', p:r(62,942,832,1696), at:[430,1450], s:[870,1345], v:[250,1440] },
  { n:'Spare room', p:r(62,1103,62,832), at:[590,330], s:[1010,300], v:[500,640] },
];
export const lower = { walls: drawnLower.map(place), doors: drawnLowerDoors.map(hang), rooms: drawnLowerRooms.map(q => ({ ...room(q), f: 1 })) };
