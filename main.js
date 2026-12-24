/* A picture book in cut paper and ink. Everything is drawn here, by code with an unsteady hand:
   each line exists in three slightly different drawings, and the page flips between them. */
import { getStroke } from './freehand.js';
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const INK = '#1d2a26', CREAM = '#f6ecdb', LAMP = '#f7bd45';
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t) => 1 - (1 - clamp(t)) ** 3;

/* ---------- a hand ---------- */
const curve = (P, step = 7) => { // smooth line through the points
  const o = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], d = P[i + 2] || c, n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; o.push([0, 1].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); }
  }
  o.push(P.at(-1)); return o;
};
const shake = (pts, amt, seed) => {
  const r = rng(seed), p = Array.from({ length: 6 }, () => r() * 6.28); let s = 0;
  return pts.map(([x, y], i) => { if (i) s += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]); return [x + amt * (Math.sin(s / 23 + p[0]) + .6 * Math.sin(s / 9 + p[1]) + .3 * Math.sin(s / 4.1 + p[2])), y + amt * (Math.sin(s / 27 + p[3]) + .6 * Math.sin(s / 11 + p[4]) + .3 * Math.sin(s / 4.7 + p[5]))]; });
};
const trace = (poly, path = new Path2D()) => { if (poly.length < 3) return path; path.moveTo(...poly[0]); for (let i = 1; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; path.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } path.closePath(); return path; };
const nib = (pts, size, seed) => { const r = rng(seed + 99), a = r() * 6, f = 60 + r() * 50; return trace(getStroke(pts.map(([x, y], i) => [x, y, .5 + .28 * Math.sin(i * 7 / f + a)]), { size, thinning: .62, smoothing: .6, streamline: .25, simulatePressure: false, start: { taper: size * 2.2 }, end: { taper: size * 3.5 } })); };

/* ---------- things to draw with: layers go from far to near, 1600 wide, bottom edge at y = 1000 ---------- */
let layers = []; const add = (depth, at) => { const l = { depth, at, items: [] }; layers.push(l); return l; };
let seed = 7;
const line = (l, P, size, color = INK, { when = 0, amt = .9, raw } = {}) => { const base = raw ? P : curve(P), id = seed += 13; l.items.push({ kind: 'ink', color, when, pts: [0, 1, 2].map((k) => shake(base, amt, id + k * 1009)), size, id, paths: [] }); };
const paper = (l, P, color, { amt = 1.1, raw, shade = true } = {}) => { const base = raw ? P : curve([...P, P[0]], 12); l.items.push({ kind: 'paper', color, shade, path: trace(shake(base, amt, seed += 13).slice(0, -1)) }); };
const topOf = (P) => { const c = curve(P, 5); return (x) => { let i = 0; while (i < c.length - 2 && c[i + 1][0] < x) i++; const [a, b] = [c[i], c[i + 1]]; return a[1] + (b[1] - a[1]) * clamp((x - a[0]) / (b[0] - a[0] || 1)); }; };
const hill = (l, P, color) => { const c = shake(curve(P, 9), 1.2, seed += 13); l.items.push({ kind: 'paper', color, shade: true, path: trace([...c, [2100, 1150], [2100, 1160], [-500, 1160], [-500, 1150]]) }); return topOf(P); };
const edge = (l, top, a, b, dy, size, color, when) => line(l, Array.from({ length: Math.ceil((b - a) / 45) + 1 }, (_, i) => { const x = Math.min(b, a + i * 45); return [x, top(x) + dy]; }), size, color, { when });

const mist = (depth, y, xs, color, speed) => { const l = add(depth, .55); l.speed = speed; for (const [x, w, h] of xs) paper(l, [[x, y], [x + w * .16, y - h * .55], [x + w * .36, y - h * .35], [x + w * .55, y - h], [x + w * .78, y - h * .42], [x + w, y - h * .1], [x + w * .82, y + h * .22], [x + w * .5, y + h * .16], [x + w * .2, y + h * .3]], color, { shade: false }); return l; };
const tea = (l, top, a, b, rows, first, gap, bump, size, color, when, skip = () => false) => {
  const r = rng(seed += 31);
  for (let k = 0; k < rows; k++) {
    const w = bump * (1 + k * .13), dy = first + gap * k * (1 + k * .06); let x = a + r() * 40 - 20;
    while (x < b) {
      const n = 5 + Math.floor(r() * 10), P = [];
      for (let i = 0; i < n && x < b; i++) { if (skip(x, k)) { x += w; break; } for (let j = 0; j <= 6; j++) { const u = j / 6, X = x + u * w; P.push([X, top(X) + dy - Math.sin(u * Math.PI) * w * .42 * (.85 + r() * .06)]); } x += w; }
      if (P.length > 10) line(l, P, size, color, { when: when + k * .09 + (x - a) / (b - a) * .5, amt: .55, raw: true });
      x += w * (.5 + r() * 1.3);
    }
  }
};
// silver oaks: a trunk, a paper crown, and an ink scribble that misses it a little
const oak = (l, x, y, h, paperColor, when) => {
  const r = rng(seed += 17), w = h * .17;
  line(l, [[x, y + 6], [x + 2, y - h * .4], [x - 1, y - h * .82]], h * .024 + 1.6, INK, { when });
  paper(l, [[x - w * .5, y - h * .3], [x - w * 1.05, y - h * .48], [x - w * .72, y - h * .68], [x - w * .55, y - h * .9], [x + w * .05, y - h * 1.03], [x + w * .6, y - h * .86], [x + w * .78, y - h * .64], [x + w * 1.05, y - h * .44], [x + w * .45, y - h * .29]].map(([a, b]) => [a + (r() - .5) * w * .3, b + (r() - .5) * w * .3]), paperColor, { shade: false });
  line(l, [[x, y - h * .3], [x + 1, y - h * .9]], h * .012 + 1.4, INK, { when: when + .1 });
  for (let i = 0; i < 4; i++) { const v = y - h * (.4 + i * .13), s = i % 2 ? 1 : -1; line(l, [[x, v], [x + s * w * .4, v - h * .045], [x + s * w * .72, v - h * .05 - 4]], h * .008 + 1.3, INK, { when: when + .15 }); }
};
const leaf = (l, a, b, bend, w, color, when) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, at = (t, s) => { const k = Math.sin(t * Math.PI) * bend; return [a[0] + dx * t + nx * (k + s), a[1] + dy * t + ny * (k + s)]; }, wide = (t) => w * Math.sin(Math.PI * t ** .8) ** .85;
  const T = [.02, .12, .25, .4, .55, .7, .84, .95]; paper(l, [...T.map((t) => at(t, wide(t))), at(1.02, 0), ...T.slice().reverse().map((t) => at(t, -wide(t)))], color, { amt: 1.4 });
  line(l, [at(-.02, 2), at(.3, 3), at(.65, 1), at(.99, 0)], 6, INK, { when });
  for (let i = 1; i < 7; i++) for (const s of [1, -1]) { const t = i * .125 + .02; line(l, [at(t, s * 3), at(t + .07, s * wide(t + .07) * .45), at(t + .11, s * wide(t + .11) * .8)], 3.6, INK, { when: when + .2 + i * .05 }); }
  line(l, T.map((t) => at(t, wide(t) + 5)), 4, INK, { when: when + .15 });
};
const side = (P) => P.flatMap((p, i) => { const q = P[(i + 1) % P.length], n = Math.min(.2, 7 / Math.hypot(q[0] - p[0], q[1] - p[1])); return [0, n, .35, .65, 1 - n].map((t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); });
const block = (l, P, color, o = {}) => paper(l, side(P), color, { raw: true, amt: .8, shade: false, ...o });
const rule = (l, P, size, color = INK, o = {}) => line(l, P, size, color, { amt: .6, ...o });
// the house with its light on
const house = (l, x, y, s, W, { lampAt = 3.3, smoke, open, wall = CREAM, roofs = '#b9563b' } = {}) => {
  const p = (a, b) => [x + a * s, y + b * s], w = (v) => v * (s < 1 ? .45 + .55 * s : s ** .72), I = (P, v, c, d = 0) => rule(l, P.map((q) => p(...q)), w(v), c, { when: W + d, amt: .5 * Math.max(.7, s ** .6) }), amt = .8 * Math.max(.6, s ** .6);
  block(l, [p(-60, -2), p(-58, -48), p(57, -51), p(60, 0)], wall, { amt });
  block(l, [p(-82, -42), p(-44, -88), p(42, -91), p(83, -45)], roofs, { amt });
  for (const q of [-26, 28]) l.items.push({ kind: 'lamp', x: x + q * s, y: y - 25.5 * s, s, at: lampAt, hx: x, hy: y - 45 * s });
  I([[-85, -40], [-46, -91]], 3.6, INK); I([[-48, -91], [44, -94]], 3.6, INK, .1); I([[43, -95], [87, -43]], 3.6, INK, .2); I([[-88, -41], [90, -44]], 3.8, INK, .3); I([[-57, -40], [-60, 2]], 3.2, INK, .4); I([[58, -42], [61, 3]], 3.2, INK, .45);
  if (open) block(l, [p(-7, 0), p(-7, -33), p(8, -34), p(9, 0)], LAMP, { amt: .8 });
  I([[-7, 0], [-7, -32], [8, -33], [9, 0]], 2.8, INK, .5);
  const n = s > 2 ? 10 : 6; for (let i = 0; i < n; i++) I([[-38 + i * 75 / (n - 1), -82 + (i % 2) * 4], [-44 + i * 85 / (n - 1), -56]], 2.2, '#6d2c1e', .5 + i * .03);
  for (const q of [-26, 28]) { I([[q - 10, -36], [q + 10, -37], [q + 11, -15], [q - 10, -14], [q - 11, -37]], 2.4, INK, .6); I([[q, -36], [q, -15]], 1.8, INK, .65); }
  if (smoke) { block(l, [p(28, -88), p(28, -108), p(41, -109), p(42, -88)], wall, { amt: .5 }); I([[27, -90], [26, -110], [43, -111], [43, -91]], 2.6, INK, .6); l.items.push({ kind: 'smoke', x: x + 35 * s, y: y - 114 * s, s: Math.min(s, 1.1), at: smoke }); }
};

/* ---------- the first page: tea hills ---------- */
const home = () => {
const sun = add(.05, 0);
paper(sun, Array.from({ length: 15 }, (_, i) => { const a = i / 15 * 6.283, r = 118 + [1, 0, -2, -1, 1, 2, 1, -1, -2, 0, 2, 1, 0, -1, 0][i]; return [1210 + Math.cos(a) * r, 505 + Math.sin(a) * r]; }), '#f6dcc0', { shade: false });

const h1 = add(.10, .1), t1 = hill(h1, [[-500, 660], [-200, 610], [60, 560], [230, 500], [330, 520], [470, 590], [640, 560], [790, 470], [880, 440], [980, 500], [1130, 590], [1300, 560], [1480, 510], [1620, 560], [1850, 610], [2100, 600]], '#d9a48c');
edge(h1, t1, 170, 420, 9, 3, '#8c5a4a', .9); edge(h1, t1, 735, 1040, 10, 3.2, '#8c5a4a', 1.0); line(h1, [[878, 456], [866, 492], [884, 520], [872, 556]], 2.8, '#8c5a4a', { when: 1.3 }); line(h1, [[236, 516], [250, 545], [240, 575]], 2.6, '#8c5a4a', { when: 1.3 });
mist(.12, 612, [[90, 520, 44], [960, 640, 52]], '#efd2ba', 5);

const h2 = add(.20, .22), t2 = hill(h2, [[-500, 640], [-150, 660], [80, 640], [260, 590], [420, 610], [600, 690], [820, 700], [1010, 640], [1180, 610], [1350, 660], [1560, 640], [1720, 590], [2100, 640]], '#a9ab93');
edge(h2, t2, 120, 500, 10, 3.2, '#4c5f52', 1.1); edge(h2, t2, 960, 1330, 10, 3.2, '#4c5f52', 1.2);
for (const [x, n] of [[190, 6], [1090, 7], [1500, 5]]) for (let i = 0; i < n; i++) line(h2, [[x + i * 24, t2(x + i * 24) + 26 + (i % 3) * 9], [x + i * 24 - 7, t2(x + i * 24) + 48 + (i % 2) * 12]], 2.6, '#4c5f52', { when: 1.4 + i * .04 });
mist(.24, 735, [[-190, 620, 46], [560, 560, 50], [1330, 520, 40]], '#efd2ba', -7);

const h3 = add(.34, .34), t3 = hill(h3, [[-500, 760], [-200, 720], [30, 700], [230, 740], [450, 800], [680, 790], [900, 740], [1080, 722], [1260, 745], [1460, 790], [1700, 740], [2100, 700]], '#64866c');
tea(h3, t3, -120, 1750, 7, 34, 21, 17, 2.7, '#24443a', 1.3, (x, k) => (k < 4 && x > 985 && x < 1190) || (k > 0 && Math.abs(x - 1030 + k * 34) < 26));
for (const [x, h] of [[150, 128], [196, 96], [700, 120], [742, 150], [788, 104], [1400, 118], [1448, 92]]) oak(h3, x, t3(x) + 12, h, '#36594a', 1.5 + x / 4000);
house(h3, 1085, t3(1085) + 34, 1, 2.2, { lampAt: 3.3, smoke: 3.5 });
mist(.42, 838, [[-60, 480, 34], [1290, 560, 40]], '#c9d0b4', 6);
const h4 = add(.62, .46), t4 = hill(h4, [[-500, 770], [-200, 785], [60, 796], [330, 826], [640, 856], [940, 838], [1240, 815], [1500, 836], [1760, 810], [2100, 790]], '#2b5145');
tea(h4, t4, -150, 1780, 2, 28, 25, 25, 3.4, '#9fb591', 1.7);
// two leaves and a bud, close to the eye
const sprig = add(1.1, .7);
sprig.near = true;
leaf(sprig, [1512, 890], [1335, 742], -26, 46, '#7f9a63', 2.0); leaf(sprig, [1530, 850], [1700, 640], 34, 52, '#5b7f56', 2.15);
paper(sprig, [[1516, 838], [1500, 780], [1506, 715], [1526, 668], [1541, 712], [1545, 778], [1536, 838]], '#c4cc8c'); line(sprig, [[1518, 836], [1508, 770], [1527, 672]], 4, INK, { when: 2.4 }); line(sprig, [[1527, 838], [1529, 760], [1527, 700]], 3.4, INK, { when: 2.5 });
line(sprig, [[1500, 1080], [1528, 980], [1520, 900], [1527, 830]], 11, INK, { when: 1.9 });
const birds = add(.08, .6); birds.tall = birds.clear = true; for (const [x, y, s] of [[560, 452, 1], [604, 430, .8], [640, 458, .65]]) line(birds, [[x - 17 * s, y - 5 * s], [x - 8 * s, y - 9 * s], [x, y], [x + 9 * s, y - 10 * s], [x + 19 * s, y - 7 * s]], 3 * s + .8, INK, { when: 2.4, amt: .5 });

};

/* ---------- Kochi: the fishing nets ---------- */
const kochi = () => {
  const sun = add(.05, 0); paper(sun, ring(1010, 330, 96), '#f3e2c0', { shade: false });
  const shore = add(.12, .1), ts = hill(shore, [[-500, 640], [-100, 628], [300, 640], [700, 634], [1000, 622], [1300, 610], [1600, 618], [2100, 600]], '#8fa899');
  for (const [x, h, b] of [[1392, 120, -20], [1456, 96, 16], [1530, 136, 22]]) palm(shore, x, ts(x) + 8, h, b, 1);
  mist(.14, 600, [[420, 480, 26]], '#dfe5da', 4);
  const sea = add(.24, .2), t1 = hill(sea, [[-500, 662], [0, 668], [500, 660], [1000, 666], [1600, 660], [2100, 664]], '#6f9c9c'); ripples(sea, 690, 780, 9, '#e6ecdf', 1.0);
  const net = add(.36, .4), P = (P, s, c, o) => rule(net, P, s, c, o), W = 1.2;
  // back arms, then the net, then the front arms
  P([[1082, 338], [1000, 400], [948, 560]], 5, INK, { when: W + .2 }); P([[1082, 338], [1150, 410], [1186, 556]], 5, INK, { when: W + .25 });
  const L = [[820, 604], [948, 560], [1186, 556], [1262, 606]], sag = (u, v) => { const a = L[0], b = L[3], c = L[1], d = L[2], x = (a[0] * (1 - u) + b[0] * u) * v + (c[0] * (1 - u) + d[0] * u) * (1 - v), y = (a[1] * (1 - u) + b[1] * u) * v + (c[1] * (1 - u) + d[1] * u) * (1 - v); return [x, y + Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * .62 + .1)) * 128]; };
  const U = (v) => Array.from({ length: 11 }, (_, i) => sag(i / 10, v)), V = (u) => Array.from({ length: 6 }, (_, i) => sag(u, i / 5));
  net.items.push({ kind: 'paper', color: 'rgb(246 236 219 / .5)', path: trace([...curve(U(0)), ...curve(U(1)).reverse()]) }, { kind: 'paper', color: 'rgb(246 236 219 / .32)', path: trace([...curve([[820, 604], [900, 690], [1040, 730], [1180, 694], [1262, 606]]), ...curve(U(1)).reverse()]) });
  for (let i = 0; i <= 7; i++) P(U(i / 7), 2, '#33524f', { when: W + .6 + i * .05 }); for (let i = 1; i < 14; i++) P(V(i / 14), 1.8, '#33524f', { when: W + .8 + i * .03 });
  P([[1082, 338], [940, 420], [820, 604]], 6.5, INK, { when: W + .3 }); P([[1082, 338], [1196, 432], [1262, 606]], 6.5, INK, { when: W + .35 });
  P([[1390, 742], [1250, 520], [1078, 334]], 10, INK, { when: W }); P([[1440, 742], [1290, 520], [1080, 332]], 8, INK, { when: W + .05 }); // the great beam
  P([[1400, 744], [1450, 600], [1500, 470]], 8, INK, { when: W + .1 }); P([[1080, 336], [1290, 380], [1500, 472]], 2.6, INK, { when: W + .5 });
  for (const [x, y, h] of [[1500, 472, 96], [1482, 520, 84], [1464, 566, 66]]) { P([[x, y], [x + 2, y + h]], 2.2, INK, { when: W + .7 }); paper(net, ring(x + 2, y + h + 14, 15), '#6b6f68', { shade: false }); P(ring(x + 2, y + h + 14, 16).concat([[x + 18, y + h + 14]]), 2.4, INK, { when: W + .8 }); }
  block(net, [[1300, 742], [1300, 726], [1640, 720], [1640, 738]], '#a5653f'); P([[1296, 724], [1470, 719], [1650, 717]], 4.5, INK, { when: W }); P([[1298, 744], [1470, 741], [1650, 739]], 4, INK, { when: W });
  for (const x of [1322, 1392, 1470, 1556]) P([[x, 742], [x + 3, 858]], 7, INK, { when: W + .1 });
  P([[1322, 760], [1394, 838]], 4, INK, { when: W + .2 }); P([[1472, 762], [1556, 840]], 4, INK, { when: W + .2 });
  const front = add(.5, .3); hill(front, [[-500, 800], [0, 812], [500, 822], [1000, 830], [1500, 822], [2100, 812]], '#3d6b70'); ripples(front, 850, 985, 13, '#a9c6bb', 1.3);
  const boat = add(.56, .7); boat.bob = [6, 1.1]; const bx = 985, by = 872; paper(boat, [[bx - 150, by - 46], [bx - 96, by - 12], [bx, by - 4], [bx + 96, by - 14], [bx + 152, by - 54], [bx + 116, by + 14], [bx + 40, by + 34], [bx - 50, by + 34], [bx - 116, by + 16]], '#b9563b');
  rule(boat, [[bx - 156, by - 52], [bx - 98, by - 15], [bx, by - 7], [bx + 98, by - 17], [bx + 158, by - 60]], 5, INK, { when: 1.8 }); rule(boat, [[bx - 120, by + 2], [bx, by + 14], [bx + 120, by]], 2.8, '#6d2c1e', { when: 2 }); for (const q of [-50, 40]) rule(boat, [[bx + q, by - 10], [bx + q + 4, by + 6]], 3, INK, { when: 2 });
  birdsAt([[1290, 392, 1], [1336, 366, .8], [1376, 398, .65]]);
};
const ring = (x, y, r) => { const q = rng(seed += 7); return Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.283, k = r * (.985 + q() * .035); return [x + Math.cos(a) * k, y + Math.sin(a) * k]; }); };
const ripples = (l, y0, y1, n, color, when) => { const r = rng(seed += 11); for (let k = 0; k < n; k++) { const y = y0 + (y1 - y0) * k / (n - 1); for (let x = -160 + r() * 300; x < 1760; x += 260 + r() * 420) { const w = 11 + (y - 660) * .045, m = 3 + Math.floor(r() * 5), P = []; for (let i = 0; i <= m * 6; i++) P.push([x + i * w / 6, y + Math.cos(i / 6 * 6.283) * w * .2]); line(l, P, 2 + (y - 660) * .004, color, { raw: true, amt: .5, when: when + r() * .6 }); } } };
const palm = (l, x, y, h, bend, s) => { const X = x + bend, Y = y - h; line(l, [[x, y], [x + bend * .25, y - h * .5], [X, Y]], 5 * s, '#33524f', { when: .9 }); for (let i = 0; i < 7; i++) { const a = -2.9 + i * .44, L = h * .36 + 12 * s, ex = X + Math.cos(a) * L, ey = Y + Math.sin(a) * L * .7 + L * .28; paper(l, [[X, Y], [(X + ex) / 2, (Y + ey) / 2 - L * .22], [ex, ey], [(X + ex) / 2, (Y + ey) / 2 - L * .06]], '#4a7160', { shade: false, amt: .5 }); } };
const birdsAt = (B) => { const l = add(.08, .6); l.tall = l.clear = true; for (const [x, y, s] of B) line(l, [[x - 17 * s, y - 5 * s], [x - 8 * s, y - 9 * s], [x, y], [x + 9 * s, y - 10 * s], [x + 19 * s, y - 7 * s]], 3 * s + .8, INK, { when: 2.2, amt: .5 }); };

/* ---------- Bangalore: a desk by the window ---------- */
const bangalore = () => {
  const x0 = 96, y0 = 130, x1 = 700, y1 = 640, view = add(.05, 0); view.clip = [x0, y0, x1, y1];
  block(view, [[x0 - 40, y0 - 40], [x1 + 40, y0 - 40], [x1 + 40, y1 + 40], [x0 - 40, y1 + 40]], '#cbdad3'); paper(view, ring(560, 250, 50), '#f3e2c0', { shade: false });
  for (const [x, w, y, c] of [[60, 110, 380, '#a9b7ad'], [180, 84, 300, '#c3a595'], [272, 120, 410, '#a9b7ad'], [470, 96, 344, '#c3a595'], [574, 160, 420, '#a9b7ad']]) { block(view, [[x, 700], [x + 2, y], [x + w, y - 3], [x + w, 700]], c); rule(view, [[x, y + 6], [x + w * .5, y + 2], [x + w + 3, y + 2]], 2.8, '#4c5f52', { when: .8 }); for (let v = y + 26; v < 590; v += 30) for (let u = x + 18; u < x + w - 12; u += 24) rule(view, [[u, v], [u + 1, v + 11]], 3.4, '#5e7065', { when: 1 }); }
  const tree = add(.10, .2); tree.clip = view.clip;
  for (const [x, y, s] of [[200, 640, 1], [590, 650, 1.12]]) { for (const [a, b] of [[0, -170], [-58, -188], [56, -196]]) line(tree, [[x, y + 20], [x + a * .15 * s, y - 80 * s], [x + a * s, y + b * s]], 9 * s, '#5b3a33', { when: .7 }); for (const [a, b, r, c] of [[-74, -196, 62, '#d58a93'], [68, -206, 66, '#d58a93'], [-4, -252, 78, '#e0a0a4'], [-34, -176, 48, '#e0a0a4'], [40, -160, 42, '#c97783']]) paper(tree, ring(x + a * s, y + b * s, r * s), c, { shade: false, amt: 3.2 }); const q = rng(seed); for (let i = 0; i < 26; i++) { const u = x + (q() - .5) * 230 * s, v = y - (130 + q() * 175) * s; rule(tree, [[u, v], [u + 5, v - 5], [u + 11, v]], 2.6, '#7c3a47', { when: 1.2 + i * .02 }); } }
  tree.items.push({ kind: 'petals', x: x0, y: y0 + 140, w: x1 - x0, h: y1 - y0 - 130 });
  const wall = add(.12, .2), F = '#f6ecdb', b = 24;
  for (const P of [[[x0 - b, y0 - b], [x1 + b, y0 - b], [x1 + b, y0], [x0 - b, y0]], [[x0 - b, y1], [x1 + b, y1], [x1 + b, y1 + b], [x0 - b, y1 + b]], [[x0 - b, y0 - b], [x0, y0 - b], [x0, y1 + b], [x0 - b, y1 + b]], [[x1, y0 - b], [x1 + b, y0 - b], [x1 + b, y1 + b], [x1, y1 + b]], [[392, y0], [408, y0], [408, y1], [392, y1]]]) block(wall, P, F, { shade: true });
  for (const [P, d] of [[[[x0 - b - 3, y0 - b - 2], [400, y0 - b - 5], [x1 + b + 4, y0 - b - 1]], 0], [[[x1 + b + 2, y0 - b - 5], [x1 + b + 4, 400], [x1 + b, y1 + b + 6]], .1], [[[x1 + b + 5, y1 + b + 2], [400, y1 + b + 5], [x0 - b - 5, y1 + b]], .2], [[[x0 - b, y1 + b + 4], [x0 - b - 3, 380], [x0 - b, y0 - b - 5]], .3], [[[x0 + 2, y0 + 2], [380, y0]], .4], [[[410, y0 + 1], [x1 - 2, y0 + 3]], .45], [[[391, y0], [389, y1]], .4], [[[410, y0], [411, y1]], .45]]) rule(wall, P, 3.8, INK, { when: 1 + d });
  const desk = add(.34, .4), td = hill(desk, [[-500, 806], [0, 802], [600, 806], [1200, 801], [2100, 806]], '#8c4f38'); edge(desk, td, -480, 2080, 10, 4, '#4f2a1f', 1.2); for (const [x, y, w] of [[-60, 868, 380], [430, 910, 520], [1040, 872, 300], [1300, 930, 420], [120, 950, 260]]) rule(desk, [[x, y], [x + w * .4, y + 5], [x + w, y - 2]], 2.6, '#6d3a29', { when: 1.4 });
  const k = 1.3, lx = 340, ly = 838, lap = add(.4, .55), q = (a, b) => [lx + a * k, ly + b * k];
  block(lap, [q(-112, -8), q(-104, -156), q(104, -158), q(112, -8)], '#2f4a44', { shade: true }); block(lap, [q(-138, 12), q(-116, -10), q(116, -10), q(140, 12)], '#d9d3c4', { shade: true });
  for (const P of [[[-113, -8], [-110, -84], [-107, -160]], [[-109, -159], [0, -162], [108, -161]], [[106, -163], [111, -84], [115, -8]]]) rule(lap, P.map((a) => q(...a)), 4.5, INK, { when: 1.5 }); rule(lap, [q(-142, 13), q(0, 16), q(144, 13)], 5, INK, { when: 1.7 });
  [[-86, 60, '#f7bd45'], [-68, 92, F], [-68, 54, '#d98a78'], [-50, 78, F], [-68, 40, '#9fb591'], [-86, 26, '#f7bd45'], [-86, 98, F]].forEach(([a, w, c], i) => rule(lap, [q(a, -138 + i * 18), q(a + w * .5, -139 + i * 18), q(a + w, -138 + i * 18)], 5, c, { when: 2 + i * .22, amt: .8 }));
  const c = add(.46, .7), cx = 640, cy = 868; paper(c, [[cx - 66, cy - 26], [cx - 58, cy + 8], [cx - 30, cy + 20], [cx + 30, cy + 20], [cx + 58, cy + 8], [cx + 66, cy - 26]], '#c2bfb4'); block(c, [[cx - 34, cy - 6], [cx - 42, cy - 92], [cx + 42, cy - 92], [cx + 34, cy - 6]], '#dedacd', { amt: 1 }); paper(c, [[cx - 40, cy - 90], [cx, cy - 100], [cx + 40, cy - 90], [cx, cy - 80]], '#7a4630', { shade: false });
  rule(c, [[cx - 70, cy - 28], [cx - 60, cy + 9], [cx - 28, cy + 23], [cx + 30, cy + 23], [cx + 61, cy + 8], [cx + 70, cy - 28]], 4, INK, { when: 1.9 }); rule(c, [[cx - 45, cy - 90], [cx - 36, cy - 6]], 3.8, INK, { when: 2 }); rule(c, [[cx + 45, cy - 90], [cx + 37, cy - 6]], 3.8, INK, { when: 2 }); rule(c, [[cx - 44, cy - 90], [cx, cy - 102], [cx + 44, cy - 90], [cx, cy - 79], [cx - 44, cy - 91]], 3.4, INK, { when: 2.1 }); rule(c, [[cx - 72, cy - 27], [cx - 46, cy - 24]], 3.6, INK, { when: 2 }); rule(c, [[cx + 44, cy - 24], [cx + 72, cy - 27]], 3.6, INK, { when: 2 });
  c.items.push({ kind: 'smoke', x: cx - 8, y: cy - 112, s: .62, at: 2.6 }, { kind: 'smoke', x: cx + 14, y: cy - 108, s: .5, at: 3 });
};

/* ---------- Fine Labs: the hills at night ---------- */
const finelabs = () => {
  const sky = add(.03, 0), r = rng(21); sky.stack = [-40, 205]; paper(sky, ring(1330, 190, 74), '#f3e2c0', { shade: false }); paper(sky, ring(1298, 172, 66), '#22344a', { shade: false });
  const stars = add(.03, 0); stars.clear = true;
  for (let i = 0; i < 64; i++) { const x = -100 + r() * 1800, y = 40 + r() * 420, s = 3 + r() * 5; if (Math.hypot(x - 1330, y - 190) < 110) continue; rule(stars, [[x - s, y], [x + s, y + .5]], 2.2, '#d9d6bf', { when: .3 + r() * 1.5, amt: .3 }); rule(stars, [[x, y - s], [x + .5, y + s]], 2.2, '#d9d6bf', { when: .3 + r() * 1.5, amt: .3 }); }
  const N = { wall: '#b9b3a4', roofs: '#7a3f33' }, a = add(.10, .1), ta = hill(a, [[-500, 700], [-100, 690], [300, 700], [640, 640], [900, 530], [1080, 470], [1240, 520], [1420, 560], [1640, 500], [2100, 540]], '#3a5064'); edge(a, ta, 860, 1240, 10, 3, '#1b2a3b', .9);
  mist(.13, 640, [[560, 560, 40], [1280, 460, 36]], '#4c6274', 5);
  const b = add(.20, .22), tb = hill(b, [[-500, 760], [0, 750], [400, 770], [760, 720], [1000, 640], [1200, 620], [1400, 660], [1700, 620], [2100, 640]], '#345555'); edge(b, tb, 900, 1330, 10, 3, '#1c3335', 1);
  house(b, 1010, tb(1010) + 16, .56, 1.2, { ...N, lampAt: 2.2 }); house(b, 1240, tb(1240) + 18, .62, 1.3, { ...N, lampAt: 3.0 }); house(b, 1520, tb(1520) + 16, .56, 1.4, { ...N, lampAt: 1e9 }); for (const [x, h] of [[900, 84], [1110, 78], [1410, 92], [1444, 70]]) oak(b, x, tb(x) + 10, h, '#28433f', 1.3);
  mist(.26, 770, [[380, 520, 34], [1180, 540, 34]], '#50696f', -6);
  const c = add(.34, .34), tc = hill(c, [[-500, 850], [0, 858], [400, 850], [760, 800], [1040, 760], [1300, 770], [1560, 740], [2100, 760]], '#274844'); tea(c, tc, 560, 1750, 6, 40, 21, 17, 2.6, '#14302d', 1.3, (x, k) => k < 4 && (Math.abs(x - 880) < 100 || Math.abs(x - 1400) < 120));
  house(c, 880, tc(880) + 40, .84, 1.5, { ...N, lampAt: 2.6 }); house(c, 1400, tc(1400) + 44, 1, 1.6, { ...N, lampAt: 3.4, smoke: 3.6 }); for (const [x, h] of [[1170, 128], [1208, 98]]) oak(c, x, tc(x) + 14, h, '#1d3a36', 1.5);
  const d = add(.6, .46), t = hill(d, [[-500, 900], [0, 912], [500, 926], [1000, 900], [1500, 884], [2100, 890]], '#1a3533'); tea(d, t, -150, 1780, 3, 32, 27, 27, 3.2, '#5b7d6d', 1.7);
};

/* ---------- Scorely: a marked paper ---------- */
const scorely = () => {
  const desk = add(.10, .05), t = hill(desk, [[-500, 640], [0, 630], [500, 640], [1000, 632], [1600, 642], [2100, 634]], '#a8bba0'); edge(desk, t, -480, 2080, 10, 3.4, '#5b7560', .8);
  const turn = (a, ox, oy) => ([x, y]) => [ox + x * Math.cos(a) - y * Math.sin(a), oy + x * Math.sin(a) + y * Math.cos(a)];
  const back = add(.2, .25), A = turn(.13, 520, 560); block(back, [[-210, -290], [210, -290], [210, 290], [-210, 290]].map(A), '#e9d5b4', { shade: true, amt: 1.2 });
  const s = add(.28, .4), B = turn(-.07, 430, 560), I = (P, w, c, d) => rule(s, P.map(B), w, c, { when: 1 + d, amt: .9 }); block(s, [[-226, -310], [226, -310], [226, 310], [-226, 310]].map(B), '#fbf4e6', { shade: true, amt: 1.2 });
  I([[-230, -312], [0, -315], [230, -312]], 4, INK, 0); I([[231, -315], [233, 0], [230, 314]], 4, INK, .1); I([[232, 313], [0, 316], [-230, 313]], 4, INK, .2); I([[-229, 315], [-232, 0], [-229, -315]], 4, INK, .3); I([[-168, -314], [-166, 0], [-168, 312]], 2.4, '#d98a78', .4); I([[-140, -258], [-60, -262], [40, -258]], 9, INK, .5);
  const r = rng(12); [0, 1, 2, 3, 4, 5].forEach((g) => { const y = -205 + g * 82; for (let k = 0; k < 2; k++) { const P = [], L = k ? 150 + r() * 90 : 255; for (let u = 0; u <= L; u += 7) P.push([-140 + u, y + k * 26 + Math.sin(u * .9 + g) * 4.5 * (.5 + r())]); line(s, P.map(B), 2.8, '#40514b', { when: 1.5 + g * .16 + k * .08, amt: .5 }); } const w = 2.6 + g * .22; if (g === 3) { I([[142, y - 4], [172, y + 28]], 7, '#b9563b', w - 1); I([[172, y - 6], [142, y + 28]], 7, '#b9563b', w - .9); I([[-142, y + 40], [-60, y + 44], [40, y + 39]], 4, '#b9563b', w - .8); } else I([[138, y + 10], [150, y + 26], [184, y - 16]], 7, '#3f7a5a', w - 1); });
  I([[140, -268], [172, -288], [204, -266], [198, -232], [164, -222], [138, -240], [146, -272]], 5, '#b9563b', 3.2); I([[158, -258], [170, -242], [190, -272]], 5, '#b9563b', 3.4);
  // the explanation, in the margin
  const note = add(.4, .8), C = turn(.09, 716, 742); block(note, [[-104, -84], [104, -84], [104, 84], [-104, 84]].map(C), '#f0c566', { shade: true }); [[-74, -44, 140], [-74, -14, 120], [-74, 16, 146], [-74, 46, 80]].forEach(([x, y, L], g) => { const P = []; for (let u = 0; u <= L; u += 7) P.push([x + u, y + Math.sin(u * .95 + g * 2) * 5]); line(note, P.map(C), 3, INK, { when: 3.4 + g * .22, amt: .5 }); });
  const pen = add(.5, .9); pen.sway = [250, 905, .035, 1.5]; const D = turn(-.62, 250, 905), q = (P, c, o) => block(pen, P.map(D), c, o); q([[46, -17], [330, -17], [330, 17], [46, 17]], '#d99a3a', { shade: true }); q([[46, -17], [330, -17], [330, -5], [46, -5]], '#e8b45a'); q([[0, 0], [47, -17], [47, 17]], '#f3dfbd'); q([[0, 0], [17, -6], [17, 6]], INK); q([[330, -17], [356, -17], [356, 17], [330, 17]], '#c2bfb4'); q([[356, -16], [388, -15], [388, 15], [356, 16]], '#d58a93');
  for (const [P, d] of [[[[0, 0], [48, -19], [200, -19], [390, -18]], 0], [[[0, 1], [48, 19], [200, 19], [390, 18]], .1], [[[390, -19], [393, 0], [390, 19]], .2], [[[48, -5], [200, -5], [330, -5]], .3], [[[330, -18], [330, 18]], .3], [[[356, -18], [356, 18]], .3]]) rule(pen, P.map(D), 3.8, INK, { when: 1.6 + d });
};

/* ---------- the elephant ---------- */
const elephant = () => {
  const sun = add(.05, 0); sun.stack = [40, 160]; paper(sun, ring(1430, 330, 120), '#f6dcc0', { shade: false });
  const a = add(.10, .1), ta = hill(a, [[-500, 700], [0, 690], [420, 640], [760, 600], [1000, 520], [1200, 480], [1400, 530], [1650, 580], [2100, 560]], '#cf8f78'); edge(a, ta, 980, 1420, 10, 3, '#8c5a4a', .9);
  mist(.13, 640, [[560, 520, 40], [1240, 520, 42]], '#efc9b0', 5);
  const b = add(.2, .2), tb = hill(b, [[-500, 800], [0, 790], [500, 780], [900, 740], [1300, 716], [1700, 730], [2100, 720]], '#93a583'); for (const [x, h, w] of [[820, 230, -26], [1580, 280, 30]]) palm(b, x, tb(x) + 20, h, w, 1.7);
  const e = add(.3, .4), G = '#6f7f80', D = '#55656a', I = (P, w, d = 0, c = INK) => rule(e, P, w, c, { when: 1.3 + d, amt: .9 });
  paper(e, [[1140, 660], [1220, 660], [1226, 770], [1224, 868], [1150, 870], [1146, 770]], D, { shade: false }); paper(e, [[1300, 660], [1380, 660], [1372, 770], [1376, 866], [1302, 868], [1306, 770]], D, { shade: false });
  paper(e, [[1010, 500], [1060, 452], [1125, 462], [1230, 420], [1350, 434], [1446, 505], [1478, 600], [1476, 730], [1482, 872], [1392, 876], [1390, 780], [1362, 712], [1270, 724], [1188, 712], [1180, 780], [1186, 876], [1092, 878], [1092, 770], [1072, 692], [1040, 668], [1022, 710], [1006, 790], [972, 842], [930, 850], [914, 826], [944, 800], [956, 730], [952, 640], [968, 556]], G);
  I([[968, 560], [1008, 498], [1060, 448], [1126, 458], [1230, 415], [1352, 429], [1450, 502], [1483, 600], [1480, 730], [1487, 874]], 6); I([[1488, 878], [1392, 881], [1388, 780], [1360, 716], [1270, 729], [1190, 716], [1184, 780], [1190, 880], [1090, 883], [1088, 770], [1068, 696]], 5.5, .3); I([[964, 560], [948, 640], [951, 730], [939, 798], [910, 826], [928, 856], [975, 847], [1011, 792], [1027, 712], [1042, 672]], 6, .15);
  for (let i = 0; i < 6; i++) I([[954 + i * 1.5, 650 + i * 26], [974, 656 + i * 26], [996 - i * 1, 650 + i * 26]], 2.6, .7 + i * .04, '#33424a'); for (const x of [1104, 1130, 1156, 1404, 1430, 1456]) I([[x, 862], [x + 7, 854], [x + 14, 862]], 2.6, .8);
  paper(e, [[1006, 654], [982, 700], [938, 716], [916, 706], [950, 690], [980, 648]], CREAM, { shade: false }); I([[1008, 654], [984, 704], [938, 720], [912, 706], [950, 688], [978, 650]], 3.6, .6);
  I([[1012, 588], [1024, 580], [1036, 588], [1024, 595], [1012, 589]], 4, .8); I([[1004, 566], [1022, 558], [1042, 566]], 3, .85); I([[1240, 470], [1300, 462], [1350, 478]], 2.6, .9, '#33424a'); I([[1420, 560], [1436, 600], [1432, 650]], 2.6, .9, '#33424a');
  // the golden nettipattam elephants wear at festivals
  paper(e, [[1002, 508], [1046, 470], [1058, 520], [1030, 552], [1004, 610], [978, 668], [964, 640], [972, 570]], '#e6ab3c', { shade: false }); I([[1000, 506], [1048, 466], [1061, 520], [1033, 554], [1007, 612], [978, 674]], 3.4, .7); for (const [x, y] of [[1034, 502], [1012, 528], [1000, 562], [986, 600], [1032, 530]]) I([[x - 5, y], [x, y - 5], [x + 5, y], [x, y + 5], [x - 5, y - 1]], 2.6, 1, '#8c5514');
  const ear = add(.3, .4); ear.sway = [1088, 520, .07, 1.7]; paper(ear, [[1078, 500], [1128, 480], [1184, 510], [1206, 580], [1180, 660], [1130, 700], [1098, 660], [1080, 580]], '#7f8f8e'); rule(ear, [[1076, 498], [1128, 475], [1188, 506], [1211, 580], [1184, 664], [1130, 706], [1095, 662], [1077, 582]], 5, INK, { when: 1.7 }); for (const P of [[[1110, 540], [1140, 570], [1146, 620]], [[1130, 520], [1164, 556], [1170, 600]]]) rule(ear, P, 2.8, '#33424a', { when: 2 });
  const tail = add(.3, .4); tail.sway = [1476, 560, .13, 1.2]; rule(tail, [[1474, 560], [1500, 620], [1506, 700], [1500, 730]], 6, INK, { when: 1.8 }); for (const d of [-9, 0, 9]) rule(tail, [[1500, 728], [1500 + d, 762]], 4, INK, { when: 2 });
  const bird = add(.3, .9); paper(bird, [[1268, 414], [1284, 392], [1308, 390], [1330, 406], [1352, 404], [1322, 420], [1290, 424]], CREAM, { shade: false }); rule(bird, [[1262, 410], [1282, 390], [1308, 387], [1332, 404], [1356, 401]], 3.2, INK, { when: 2.4 }); rule(bird, [[1300, 424], [1300, 436]], 2.6, INK, { when: 2.5 });
  const d = add(.5, .4), td = hill(d, [[-500, 870], [0, 862], [500, 874], [1000, 868], [1500, 872], [2100, 862]], '#4d7259'); const r = rng(4); for (let i = 0; i < 60; i++) { const x = -120 + r() * 1860, y = td(x) + 14 + r() * 110; for (const q of [-7, 0, 7]) rule(d, [[x, y], [x + q, y - 15 - r() * 8]], 2.8, '#22413a', { when: 1.2 + r() }); }
};

/* ---------- back at the house ---------- */
const contact = () => {
  const sun = add(.05, 0); paper(sun, ring(905, 470, 104), '#f8e3c4', { shade: false });
  const a = add(.10, .1), ta = hill(a, [[-500, 690], [0, 680], [400, 650], [700, 580], [900, 560], [1120, 480], [1320, 440], [1540, 520], [1800, 560], [2100, 540]], '#d79f86'); edge(a, ta, 1080, 1560, 10, 3, '#8c5a4a', .9);
  mist(.14, 640, [[480, 560, 44], [1360, 460, 40]], '#f4d9bd', 6);
  const b = add(.22, .2), tb = hill(b, [[-500, 780], [0, 770], [420, 760], [800, 740], [1100, 730], [1500, 740], [2100, 720]], '#8fa27f'); for (const [x, h] of [[770, 170], [822, 130], [1560, 190], [1608, 150]]) oak(b, x, tb(x) + 20, h, '#48705a', 1.2);
  const c = add(.34, .3), tc = hill(c, [[-500, 850], [0, 850], [500, 842], [900, 800], [1200, 784], [1500, 800], [2100, 820]], '#5e8267');
  paper(c, [[1190, 812], [1226, 812], [1210, 850], [1130, 890], [1090, 940], [1120, 1020], [980, 1020], [960, 940], [1040, 880], [1150, 846]], '#e9c9a0', { shade: false }); rule(c, [[1186, 812], [1146, 844], [1036, 878], [956, 940], [972, 1020]], 3.4, '#24443a', { when: 1.6 }); rule(c, [[1230, 812], [1214, 852], [1134, 892], [1094, 940], [1122, 1020]], 3.4, '#24443a', { when: 1.6 });
  tea(c, tc, -150, 1780, 8, 46, 23, 21, 3, '#24443a', 1.4, (x, k) => (k < 3 && x > 960 && x < 1440) || (x > 930 && x < 1240));
  house(c, 1204, 822, 2.75, 1.2, { lampAt: 2.6, smoke: 2.9, open: true });
  const p = add(.9, .5); p.near = true; leaf(p, [1492, 900], [1350, 800], -20, 36, '#7f9a63', 1.8); leaf(p, [1506, 870], [1640, 700], 28, 42, '#4d7552', 1.9); paper(p, [[1494, 862], [1482, 810], [1488, 754], [1502, 716], [1514, 754], [1516, 810], [1510, 862]], '#c4cc8c'); line(p, [[1495, 860], [1488, 800], [1503, 720]], 3.6, INK, { when: 2.2 }); line(p, [[1484, 1060], [1506, 980], [1498, 910], [1503, 855]], 9, INK, { when: 1.7 });
};

/* ---------- putting it on screen ---------- */
// art: the part of each drawing that must stay visible, and where its middle goes on a wide screen
const book = [
  { id: 'home', draw: home }, { id: 'kochi', draw: kochi, art: [790, 1590, 300], mid: .735 }, { id: 'bangalore', draw: bangalore, art: [40, 760, 70], mid: .262 }, { id: 'finelabs', draw: finelabs, art: [790, 1590, 330], mid: .735 },
  { id: 'scorely', draw: scorely, art: [110, 850, 215], mid: .28 }, { id: 'elephant', draw: elephant, art: [880, 1560, 360], mid: .735 }, { id: 'contact', draw: contact, art: [860, 1570, 370], mid: .735 },
].map((s) => { const el = document.getElementById(s.id), cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); el.prepend(cv); el.classList.add('drawn'); return { ...s, el, cv, g: cv.getContext('2d'), sheet: getComputedStyle(el).getPropertyValue('--sheet').trim(), start: 0 }; });
const LIP = 30, stacked = matchMedia('(max-width:759px),(max-aspect-ratio:11/10)');
let W, H, dpr;
const paperGrain = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256), r = rng(5); for (let i = 0; i < d.data.length; i += 4) { const v = r(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v > .5 ? 255 : 30; d.data[i + 3] = Math.abs(v - .5) * 34; } x.putImageData(d, 0, 0); document.documentElement.style.setProperty('--grain', `url(${c.toDataURL()})`); };
paperGrain();
const fit = () => {
  W = document.documentElement.clientWidth; H = innerHeight; dpr = Math.min(W > 1500 ? 1.5 : 2, devicePixelRatio || 1);
  for (const s of book) if (s.art) { s.k = W / (s.art[1] - s.art[0]); s.el.style.setProperty('--art', Math.round((1000 - s.art[2]) * s.k) + 'px'); }
  for (const s of book) {
    s.w = W; s.h = s.el.offsetHeight + (s.art ? LIP : 0); s.lift = 0; s.narrow = stacked.matches;
    if (!s.art) { s.k = Math.max(W / 1600, s.h / 1130); s.narrow = W < s.k * 1250; s.ox = s.narrow ? W * .5 - 1085 * s.k : (W - 1600 * s.k) / 2; s.lift = Math.max(0, s.el.querySelector('footer').offsetHeight + 50 - 86 * s.k); }
    else if (stacked.matches) s.ox = -s.art[0] * s.k;
    else { s.k = Math.max(W / 1600, (s.h - LIP) / 1000); s.ox = clamp(W * s.mid - (s.art[0] + s.art[1]) / 2 * s.k, W - 2080 * s.k, 480 * s.k); }
    const b = s.el.getBoundingClientRect(), K = (x, y) => [(x - b.left - s.ox) / s.k, (y - b.top + (s.art ? LIP : 0) - s.h + s.lift) / s.k + 1000];
    s.text = [...s.el.querySelectorAll('h1,h1+p,h2,.words p')].map((e) => { const q = e.getBoundingClientRect(); return [...K(q.left - 14, q.top - 12), ...K(q.right + 14, q.bottom + 12)]; });
    s.cv.style.height = s.h + 'px'; s.on = false; s.stale = true;
  }
};
const show = (s, on) => { if (s.on === on) return; s.on = on; s.cv.width = on ? Math.round(s.w * dpr) : 0; s.cv.height = on ? Math.round(s.h * dpr) : 0; s.stale = true; if (on && !s.layers) { layers = s.layers = []; seed = 7; s.draw(); } };
let aim = [0, 0], look = [0, 0];
const smoke = (g, it, t) => { const grow = clamp((t - it.at) / 2.2), P = []; for (let i = 0; i <= 26 * grow; i++) { const u = i / 26; P.push([it.x + (Math.sin(u * 7.5 - t * 1.1) * (3 + 26 * u) + u * 46) * it.s, it.y - u * 190 * it.s]); } if (P.length > 3) { g.fillStyle = INK; g.fill(nib(shake(P, .7, 3 + Math.floor(t * 5) % 3), 4 * it.s ** .6, 4)); } };
const petals = (g, it, t) => { g.fillStyle = '#d58a93'; for (let i = 0; i < 16; i++) { const v = ((t * .06 * (1 + i % 3 * .3) + i * .137) % 1), x = it.x + ((i * .271 + v * .25) % 1) * it.w, y = it.y + v * it.h; g.beginPath(); g.ellipse(x + Math.sin(t * 1.3 + i) * 12, y, 6, 3.4, t + i, 0, 6.3); g.fill(); } };
// a soft shadow made of three thin washes: a blurred one costs many times more
const soft = (g, path, w) => { g.strokeStyle = 'rgb(40 20 10 / .065)'; g.lineJoin = 'round'; for (const q of [11, 7, 3]) { g.lineWidth = q * w; g.stroke(path); } };
const paint = (s, t, flip) => {
  const { g, k } = s; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, s.w, s.h); g.save();
  if (s.art) { // each sheet lies over the one before, with a cut edge
    if (!s.edge || s.edgeW !== s.w) { const r = rng(s.id.length * 31), P = [[-300, 20]]; for (let x = -200; x < s.w + 300; x += 90 + r() * 90) P.push([x, 14 + r() * 13]); s.edgeW = s.w; s.edge = trace([...curve(P, 14), [s.w + 500, s.h + 80], [s.w + 500, s.h + 90], [-300, s.h + 90], [-300, s.h + 80]]); }
    soft(g, s.edge, 1.5); g.fillStyle = s.sheet; g.fill(s.edge); g.clip(s.edge);
  } else { g.fillStyle = s.sheet; g.fillRect(0, 0, s.w, s.h); }
  for (const l of s.layers) {
    if ((l.near && s.narrow) || (l.tall && s.h < 480)) continue;
    const up = ease((t - l.at) / .95), slide = (1 - up) * (l.depth < .06 ? 200 : 620), drift = l.speed ? Math.sin(t * .11 + l.depth * 9) * l.speed * 9 : 0;
    const X = s.ox - look[0] * l.depth * 16 + drift * k, Y = s.h - 1000 * k - look[1] * l.depth * 7 + slide * k - s.lift + (l.bob ? Math.sin(t * l.bob[1]) * l.bob[0] * k : 0);
    g.save(); g.setTransform(dpr * k, 0, 0, dpr * k, dpr * X, dpr * Y);
    if (s.art && s.narrow && l.stack) g.translate(...l.stack);
    if (l.clip) { const [a, b, c, d] = l.clip; g.beginPath(); g.rect(a - 6, b - 6, c - a + 12, d - b + 12); g.clip(); }
    if (l.sway) { const [a, b, amp, sp] = l.sway; g.translate(a, b); g.rotate(Math.sin(t * sp) * amp); g.translate(-a, -b); }
    for (const it of l.items) {
      if (l.clear && s.text.some(([a, b, c, d]) => it.pts.some(([[x, y]]) => x > a - 30 && x < c + 10 && y > b && y < d))) continue;
      if (it.kind === 'paper') { if (it.shade) soft(g, it.path, 1); g.fillStyle = it.color; g.fill(it.path); }
      else if (it.kind === 'ink') { const p = clamp((t - it.when) / .55); if (p <= 0) continue; g.fillStyle = it.color; if (p < 1) g.fill(nib(it.pts[0].slice(0, Math.max(3, Math.ceil(it.pts[0].length * p))), it.size, it.id)); else g.fill(it.paths[flip] ||= nib(it.pts[flip], it.size, it.id + flip)); }
      else if (it.kind === 'lamp') { const on = it.set ?? t > it.at; if (on && s.id === 'finelabs') { const q = g.createRadialGradient(it.x, it.y, 0, it.x, it.y, 62 * it.s); q.addColorStop(0, 'rgb(247 189 69 / .5)'); q.addColorStop(1, 'rgb(247 189 69 / 0)'); g.fillStyle = q; g.fillRect(it.x - 62 * it.s, it.y - 62 * it.s, 124 * it.s, 124 * it.s); } g.fillStyle = on ? LAMP : s.id === 'finelabs' ? '#2a3438' : '#5a4a3a'; g.fillRect(it.x - 10 * it.s, it.y - 10.5 * it.s, 20 * it.s, 21 * it.s); }
      else if (it.kind === 'smoke') smoke(g, it, t); else petals(g, it, t);
    }
    g.restore();
  }
  g.restore();
};
let last = -1, raf = 0;
const turn = (now) => {
  const T = now / 1000, tick = Math.floor(T * 15); // drawn at 15 pictures a second, like stop motion
  if (tick !== last) {
    last = tick; look = look.map((v, i) => v + (aim[i] - v) * .16);
    for (const s of book) {
      const r = s.el.getBoundingClientRect(), seen = r.bottom > 0 && r.top < H + LIP; show(s, seen); if (!seen) continue;
      const begin = s.art ? (stacked.matches ? r.bottom - (1000 - s.art[2]) * s.k * .6 : r.top + s.h * .45) < H : true; if (begin && !s.start) s.start = T;
      if (calm.matches) { if (s.stale) paint(s, 30, 0); } else paint(s, s.start ? T - s.start : 0, Math.floor(T * 4.2) % 3);
      s.stale = false;
    }
  }
  raf = document.hidden ? 0 : requestAnimationFrame(turn);
};
const go = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(turn); };

/* tap a house at night to switch its light */
const night = book.find((s) => s.id === 'finelabs');
const houseAt = (e) => { if (!night.layers || e.target.closest('a')) return []; const r = night.cv.getBoundingClientRect(), x = (e.clientX - r.left - night.ox) / night.k, y = (e.clientY - r.top - night.h + 1000 * night.k) / night.k; return night.layers.flatMap((l) => l.items).filter((i) => i.kind === 'lamp' && Math.abs(i.hx - x) < Math.max(92 * i.s, 26 / night.k) && Math.abs(i.hy - y) < Math.max(62 * i.s, 24 / night.k)); };
night.el.addEventListener('click', (e) => { const L = houseAt(e), t = performance.now() / 1000 - night.start; if (!L.length) return; const on = !(L[0].set ?? t > L[0].at); L.slice(0, 2).forEach((i) => { i.set = on; }); night.stale = true; });
night.el.addEventListener('pointermove', (e) => { night.el.style.cursor = houseAt(e).length ? 'pointer' : ''; });

addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') aim = [e.clientX / W * 2 - 1, e.clientY / H * 2 - 1]; }, { passive: true });
let was = [0, 0]; const refit = () => { if (innerWidth === was[0] && Math.abs(innerHeight - was[1]) < 90 && was[2]) return; was = [innerWidth, innerHeight, 1]; fit(); };
addEventListener('resize', refit); document.addEventListener('visibilitychange', go); calm.addEventListener('change', () => { for (const s of book) s.stale = true; });
refit(); go(); document.fonts.ready.then(fit);
