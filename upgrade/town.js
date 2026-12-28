// 3D-карта города: острова, дороги, мосты, дома. Метки над зданиями рисует main.js.
import { kit } from './scene.js';
import { CITIES, bizLv } from './core.js';
const { G, B, C, O, Tor, tree, palm, yacht, bake, T } = kit, PI = Math.PI, N = 7;
// . море, h дома, b дома повыше, p парк, f поле, m горы, 1-5 бизнесы, A автосалон, L сюжет, H мой дом, - и | мост
const MAPS = [
  ['.hf.fp', 'p1h2h.', 'hHLhAf', 'f3hph.', '.h4h5f', '..fph.'],
  ['.bp1b.', 'bh.|bp', '2H-Lb3', 'pb.bhb', 'b4bA5.', '.pbbp.'],
  ['.bb1b.', 'b2b-bb', 'bbH|b3', '-..Lbp', 'b4bAbb', '.pb5b.'],
  ['mm1mm.', 'mhh2hm', '.hHLhp', '3-|.hA', 'hp4h5h', '.php..'],
  ['.p1h..', 'hbHh2.', 'pLb-.p', 'h|.bA3', 'b4hbp.', '.5h...'],
  ['.p1..p', 'pHp-2p', '.|..|.', 'pL-A3p', '|.p.|.', '4p-p5p']
];
const LOOK = [
  { g: '#6fbf5a', cl: '#a3622c', rd: '#6f5450', sea: ['#6fc4d9', '#3b93c9'], wall: ['#fff4e2', '#ffe0b8', '#f7c9a8'], roof: ['#e8742f', '#d9562f', '#c98a3a'], tr: tree },
  { g: '#8cbf5f', cl: '#8a5a3c', rd: '#5a4a5e', sea: ['#7cc9d6', '#3f8fb8'], wall: ['#e79a80', '#d97a6c', '#f0c39a', '#b9c7cf'], roof: ['#8d3d50', '#5a4a5e', '#a9483a'], tr: tree },
  { g: '#cfc4bb', cl: '#7a5a52', rd: '#3b3142', sea: ['#6db7d9', '#2b6fa8'], wall: ['#8fd0ee', '#4f9fd0', '#e9e4dc', '#3f7fae', '#d9a07c'], roof: ['#35404a', '#46557a', '#8d99a6'], tr: tree },
  { g: '#f2f7fa', cl: '#7fa8c4', rd: '#5b6472', sea: ['#5fa3d9', '#234f8f'], wall: ['#e23c3c', '#ffd23f', '#3d8bfd', '#c98757', '#f4a259'], roof: ['#ffffff', '#f4f9fc'], tr: fir },
  { g: '#f3dca4', cl: '#c98a4a', rd: '#8a7468', sea: ['#7fe0dc', '#1f9fbd'], wall: ['#ffffff', '#fff1dc', '#ffd9cf', '#d9f0ee'], roof: ['#ff7f6e', '#1ba7b8', '#ffb545'], tr: palm },
  { g: '#7fcf6a', cl: '#e9c98a', rd: '#e9d3a4', sea: ['#6fe6dd', '#149bbf'], wall: ['#fffaf0', '#ffe9c4'], roof: ['#ffd23f', '#ff7f6e'], tr: palm }
];
function fir(g, x, z, s) { const p = G(g, x, 0, z); C(p, .1, .14, .4, '#7a4a34'); for (let i = 0; i < 3; i++) { C(p, .02, .62 - i * .14, .75, '#1f8f83', 0, .35 + i * .45, 0, 9); C(p, .015, .4 - i * .1, .42, '#fff', 0, .72 + i * .45, 0, 9) } p.scale.setScalar(s) }
export const spots = {};
// дом с окнами: ряды светлых полос дешевле сотен окошек
function block(g, x, z, w, y, d, c, roof, glass, flat) {
  B(g, w, y, d, c, x, 0, z, .04); const n = Math.max(1, Math.round(y / .95)), k = Math.max(2, Math.round(w / .75)), q = Math.max(2, Math.round(d / .75)), col = glass ? '#d9f4ff' : '#fff0bf';
  for (let i = 0; i < n; i++) { const h = y / n, yy = i * h + h * .25; for (let a = 0; a < k; a++) B(g, w / k * .55, h * .5, .03, (a * 3 + i * 5) % 7 ? col : '#6b7f95', x - w / 2 + (a + .5) * w / k, yy, z + d / 2, 0, 1); for (let a = 0; a < q; a++) B(g, .03, h * .5, d / q * .55, (a * 5 + i * 3) % 7 ? col : '#6b7f95', x + w / 2, yy, z - d / 2 + (a + .5) * d / q, 0, 1) }
  if (flat) { B(g, w + .14, .14, d + .14, roof, x, y, z, .03); B(g, w * .3, .28, d * .3, '#cfd6da', x - w * .15, y + .1, z - d * .1, .03) } else for (let i = 0; i < 4; i++) B(g, w + .3 - i * .08, .2, (d + .35) * (1 - i * .25), roof, x, y + i * .19, z, .02);
}
const SPECIAL = { // особые здания бизнесов
  shop(g, c) { block(g, 0, 0, 2.6, 1.5, 2, '#fff4e2', c, 0, 1); for (let i = 0; i < 6; i++) B(g, .43, .1, .8, i % 2 ? '#fff' : c, -1.08 + i * .43, 1.15, 1.3, .02).rotation.x = .3; B(g, 1.7, .6, .12, c, 0, 1.75, .7, .04); O(g, .3, '#ffd23f', 0, 2.65, .7) },
  hall(g, c) { B(g, 3.6, 1.6, 2.6, '#e9e4dc', 0, 0, 0, .05); for (let i = 0; i < 6; i++) B(g, .5, .25, 2.7, i % 2 ? '#fff' : c, -1.5 + i * .6, 1.55, 0, .08); B(g, 1.2, 1.1, .06, '#35404a', -.7, 0, 1.31, .02); B(g, 1, .5, .1, c, .9, .7, 1.33, .03); B(g, .06, .7, 1.6, '#aee6ff', 1.8, .5, 0, 0, 1) },
  dome(g, c) { C(g, 1.75, 1.85, 1.3, '#fff4e2', 0, 0, 0, 28); for (let i = 0; i < 14; i++) C(g, .1, .1, 1.3, '#fff', Math.cos(i * .45) * 1.9, 0, Math.sin(i * .45) * 1.9, 8); C(g, 2.05, 2.05, .16, c, 0, 1.3, 0, 28); O(g, 1.55, c, 0, 1.42, 0, 1, .75, 1); O(g, .2, '#ffd23f', 0, 2.65, 0) },
  plant(g, c) { block(g, -.3, .3, 3, 1.5, 2.2, '#c98a6a', c, 0, 1); for (const x of [.9, 1.5]) { C(g, .22, .3, 3.3, '#e9e4dc', x, 0, -1, 14); C(g, .24, .24, .3, '#e23c3c', x, 2.9, -1, 14); O(g, .3, '#fff', x + .15, 3.7, -1); O(g, .42, '#f4f4f4', x + .5, 4.2, -1) } },
  glass(g, c) { block(g, -.5, -.3, 1.9, 4.6, 1.9, '#4f9fd0', c, 1, 1); block(g, 1, .6, 1.3, 2.6, 1.6, '#8fd0ee', c, 1, 1) },
  mall(g, c) { block(g, 0, -.2, 3.7, 1.8, 2.8, '#fff', c, 1, 1); block(g, -.6, -.4, 2, 3.4, 1.6, '#fff4e2', c, 1, 1); B(g, 1.6, .7, .1, c, .6, 1.95, 1.25, .04) },
  tower(g, c) { C(g, .5, .95, 4.2, '#e9e4dc', 0, 0, 0, 14); C(g, 1.25, .8, .5, c, 0, 4, 0, 24); C(g, 1.25, 1.25, .35, '#aee6ff', 0, 4.5, 0, 24, 1); C(g, .9, 1.25, .3, c, 0, 4.85, 0, 24); C(g, .04, .1, 2, '#e23c3c', 0, 5.1, 0, 8); B(g, 2.6, .5, 2.6, '#cfd6da', 0, 0, 0, .06) },
  lodge(g, c) { block(g, 0, 0, 2.8, 1.3, 2.2, '#a3622c', '#fff', 0); C(g, .16, .16, 1.2, '#8a5a5a', .8, 1.3, -.4, 10); for (const x of [-1.1, -.9]) B(g, .08, 1.5, .04, c, x, 0, 1.25, .02) },
  stad(g, c) { const r = Tor(g, 1.75, .45, '#fff', 0, .45, 0); r.rotation.x = PI / 2; const q = Tor(g, 1.75, .2, c, 0, .92, 0); q.rotation.x = PI / 2; C(g, 1.45, 1.45, .2, '#8fd8ee', 0, .1, 0, 30); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .78; C(g, .05, .05, 2.4, '#8d99a6', Math.cos(a) * 2, 0, Math.sin(a) * 2, 8); B(g, .5, .25, .1, '#fff4c9', Math.cos(a) * 2, 2.35, Math.sin(a) * 2, .02, 1) } },
  port(g, c) { block(g, -.8, -.4, 1.9, 1.7, 1.9, '#fff', c, 1, 1); C(g, .3, .42, 3.3, '#fff', 1.2, 0, -.8, 14); C(g, .36, .4, .7, '#e23c3c', 1.2, 1.2, -.8, 14); C(g, .3, .3, .4, '#ffe7ad', 1.2, 3.3, -.8, 14, 1); C(g, .02, .42, .4, '#e23c3c', 1.2, 3.7, -.8, 14); for (let i = 0; i < 4; i++) B(g, .7, .4, .5, ['#e23c3c', '#3d8bfd', '#ffd23f', '#12a876'][i], .1 + (i % 2) * .8, Math.floor(i / 2) * .42, 1.1, .02) },
  rocket(g, c) { C(g, 1.6, 1.8, .3, '#8d99a6', 0, 0, 0, 28); C(g, .42, .5, 2.9, '#fff', 0, .7, 0, 18); C(g, .02, .42, .9, c, 0, 3.6, 0, 18); O(g, .2, '#3d8bfd', 0, 2.8, .36); for (let i = 0; i < 3; i++) { const p = G(g, 0, 0, 0, i * 2.1); B(p, .1, .9, .6, c, 0, .4, .6, .04) } B(g, .3, 3.6, .3, '#e23c3c', -1.1, .2, -.4, .03); B(g, .9, .14, .2, '#e23c3c', -.7, 2.4, -.3, .02) }
};
const OWNC = ['#ff6b4a', '#3d8bfd', '#e0499a', '#12a876', '#f09a1a'];
export function build(c, S) {
  const root = new T.Group(), g = G(root), L = LOOK[c], M = MAPS[c], W = M[0].length, H = M.length, X = i => (i - (W - 1) / 2) * N, Z = j => (j - (H - 1) / 2) * N, at = (i, j) => M[j]?.[i] ?? '.', land = (i, j) => !'.-|'.includes(at(i, j)); let sd = c * 97 + 13; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)], cars = [], R = 3.55;
  for (const k in spots) delete spots[k]; document.documentElement.style.setProperty('--sea1', L.sea[0]); document.documentElement.style.setProperty('--sea2', L.sea[1]);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const t = at(i, j), x = X(i), z = Z(j); if (t === '.') { if (rnd() < .22 && c !== 3) { const b = G(g, x + rnd() * 2, 0, z); b.scale.setScalar(.6); yacht(b, 0, -1.3, 0, .9, rnd() * 6) } else if (c === 3 && rnd() < .7) for (let q = 0; q < 3; q++) B(g, .8 + rnd() * 1.4, .2, .7 + rnd(), '#fff', x + rnd() * 4 - 2, -1, z + rnd() * 4 - 2, .06).rotation.y = rnd() * 3; continue }
    if (t === '-' || t === '|') { const v = t === '|'; B(g, v ? 1.7 : N + 1.6, .3, v ? N + 1.6 : 1.7, L.rd, x, -.3, z, .03); for (const q of [-.85, .85]) B(g, v ? .14 : N + 1.6, .34, v ? N + 1.6 : .14, '#e9e4dc', x + (v ? q : 0), -.1, z + (v ? 0 : q), .02); for (const q of [-2, 0, 2]) B(g, .5, 1.4, .5, '#cfc4bb', x + (v ? 0 : q), -1.5, z + (v ? q : 0), .04); continue }
    // суша: плита с обрывом, берег скруглён
    const e = [land(i, j - 1), land(i + 1, j), land(i, j + 1), land(i - 1, j)]; B(g, N + .1, .9, N + .1, L.cl, x, -1.15, z, .3); B(g, N + .06, .28, N + .06, L.g, x, -.27, z, .02); if (!(e[0] && e[1] && e[2] && e[3])) { B(g, N + 1, .06, N + 1, '#e6fbff', x, -1.18, z, 0).castShadow = false }
    [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([a, b], n) => { if (!e[n]) for (let q = 0; q < 2; q++) { const r = 1.1 + rnd() * .9, o = (q - .5) * 3.4 + rnd() - .5, xx = x + a * R * .92 + (a ? 0 : o), zz = z + b * R * .92 + (b ? 0 : o); C(g, r, r * .94, .9, L.cl, xx, -1.15, zz, 14); C(g, r + .03, r + .03, .25, L.g, xx, -.248, zz, 14) } });
    // дороги по двум сторонам клетки
    const road = (xx, zz, w, d) => { B(g, w, .05, d, L.rd, xx, .005, zz, 0).castShadow = false; const v = d > w; for (let q = -2; q <= 2; q++) B(g, v ? .1 : .7, .01, v ? .7 : .1, '#fff4e2', xx + (v ? 0 : q * 1.35), .055, zz + (v ? q * 1.35 : 0), 0).castShadow = false };
    if (t !== 'm' && t !== 'f') { road(x, z + 2.7, N + .1, 1.3); road(x + 2.7, z, 1.3, N + .1); if (rnd() < .5) cars.push([x, z + 2.7, 1, i, j]); else if (rnd() < .5) cars.push([x + 2.7, z, 0, i, j]) }
    const cx = x - .65, cz = z - .65, tr = (a, b, s) => L.tr(g, a, b, (L.tr === palm ? .55 : .75) * s);
    if (t === 'h' || t === 'b') {
      B(g, 5, .1, 5, c === 2 ? '#e4dcd4' : c === 3 ? '#e3edf3' : '#84cf6d', cx, 0, cz, .02).castShadow = false; const big = t === 'b';
      for (const a of [-1.2, 1.2]) for (const b of [-1.2, 1.2]) { if (rnd() < (big ? .12 : .2)) { tr(cx + a, cz + b, 1.1); tr(cx + a + .8, cz + b - .5, .8); continue } const w = 1.35 + rnd() * .5, y = big ? (c === 2 ? 2.4 + rnd() * 5 : 1.6 + rnd() * 2) : .8 + rnd() * .5; block(g, cx + a, cz + b, w, y, 1.35 + rnd() * .4, pick(L.wall), pick(L.roof), c === 2, big) } tr(cx, cz, .7)
    } else if (t === 'p') { B(g, 5, .1, 5, c === 3 ? '#d9e8f2' : '#58ad57', cx, 0, cz, .02).castShadow = false; C(g, 1.2, 1.2, .06, '#4fc3dc', cx, .09, cz, 24); C(g, 1.35, 1.35, .05, '#fff4e2', cx, .07, cz, 24); for (let q = 0; q < 9; q++) { const a = q * .7, r = 1.9 + rnd() * .5; tr(cx + Math.cos(a) * r, cz + Math.sin(a) * r, .8 + rnd() * .5) } }
    else if (t === 'f') { for (let q = 0; q < 6; q++) B(g, 5.6, .16, .5, q % 2 ? '#e3b94a' : '#b98f35', x, 0, z - 2.3 + q * .9, .04); tr(x - 2.6, z + 2.7, 1); const w = G(g, x + 1.9, 0, z + 2.6); C(w, .1, .2, 3, '#fff', 0, 0, 0, 10); const f = G(w, 0, 3, .25); f.userData.dyn = 1; for (let q = 0; q < 3; q++) { const b = B(f, .16, 1.5, .04, '#fff', 0, 0, 0, .01); const p = G(f); p.add(b); b.position.y = .75; p.rotation.z = q * 2.09 } bake(f); f.userData.dyn = 1; f.name = 'fan' }
    else if (t === 'm') { for (const [a, b, h, r] of [[-.6, -.6, 5.4, 3], [1.7, 1.3, 3.4, 2], [-2, 2, 2.8, 1.7]]) { C(g, .02, r, h, '#5b87b8', x + a, 0, z + b, 6); C(g, .02, r * .5, h * .5, '#fff', x + a, h * .52, z + b, 6) } for (let q = 0; q < 4; q++) tr(x + rnd() * 5 - 2.5, z + 2 + rnd(), 1) }
    else {
      B(g, 5, .1, 5, t === 'H' ? '#ffd98a' : t === 'L' ? '#ffc4dc' : t === 'A' ? '#cfe3f7' : '#e9dfd0', cx, 0, cz, .02).castShadow = false; for (const [a, b] of [[-2.1, -2.1], [2, -2.1], [-2.1, 2]]) tr(cx + a, cz + b, .7);
      if (+t) { const k = +t - 1; SPECIAL[CITIES[c].biz[k][2]](G(g, cx, .1, cz), OWNC[k]); spots['b' + k] = [cx, 3.6, cz]; if (bizLv(S, c, k)) { C(g, .06, .06, 2.6, '#fff', cx + 2, .1, cz + 1.8, 8); B(g, 1, .6, .05, '#0f9d6b', cx + 2.5, 2, cz + 1.8, .02) } }
      if (t === 'A') { const a = G(g, cx, .1, cz); B(a, 4, 1.7, 2.3, '#aee6ff', 0, 0, -.8, .04); B(a, 4.3, .25, 2.7, '#3d8bfd', 0, 1.7, -.7, .05); for (let q = 0; q < 6; q++) B(a, .08, 1.7, .08, '#fff', -1.9 + q * .76, 0, .37, 0); for (let q = 0; q < 3; q++) { B(a, .7, .2, 1.3, ['#e23c3c', '#ffd23f', '#12a876'][q], -1.3 + q * 1.3, .1, 1.45, .06); B(a, .6, .2, .6, '#2b2130', -1.3 + q * 1.3, .28, 1.4, .05) } spots.car = [cx, 3, cz] }
      if (t === 'L') { const a = G(g, cx, .1, cz); block(a, 0, -.6, 2.8, 1.4, 1.9, '#fff', '#e0499a', 0, 1); for (const q of [-1.1, 1.1]) { C(a, .05, .05, 1, '#8a5a3c', q, 0, 1.4, 8); C(a, .02, .75, .4, q > 0 ? '#e0499a' : '#ffd23f', q, .95, 1.4, 12); C(a, .35, .35, .06, '#fff', q, .5, 1.4, 14) } O(a, .28, '#e0499a', -.2, 2, .2); O(a, .28, '#e0499a', .2, 2, .2); spots.love = [cx, 3.1, cz] }
      if (t === 'H') { const h = S.home, a = G(g, cx, .1, cz), y = [1.3, 2.4, 2.4, 3.6, 3.6, 2, 7, 2.2, 2.4, 2.8][h]; block(a, 0, 0, h > 6 ? 3.4 : 2.5, y, h > 6 ? 2.7 : 2.3, ['#d9a07c', '#e8c08c', '#9fcbb8', '#e7a79a', '#a9483a', '#e9ded0', '#6d4568', '#fff6e6', '#fff', '#fffaf0'][h], h === 5 || h === 7 ? '#d9562f' : '#ffd23f', h === 6, h !== 5 && h !== 7); spots.home = [cx, y + 1.6, cz] }
    }
  }
  bake(g); const fans = []; g.traverse(o => o.name === 'fan' && fans.push(o));
  const go = cars.slice(0, 14).map(([x, z, h, i, j], n) => { const k = G(root, x, .06, z); B(k, 1, .26, .5, ['#e23c3c', '#3d8bfd', '#ffd23f', '#fff', '#e0499a'][n % 5], 0, .06, 0, .06); B(k, .5, .2, .44, '#2b2130', -.05, .28, 0, .05); bake(k); const drive = (a, b) => land(a, b) && !'mf'.includes(at(a, b)); let lo = h ? i : j, hi = lo; while (h ? drive(lo - 1, j) : drive(i, lo - 1)) lo--; while (h ? drive(hi + 1, j) : drive(i, hi + 1)) hi++; const P = h ? X : Z; return { k, h, a: P(lo) - 3, b: P(hi) + 2.4, d: n % 2 ? 1 : -1, v: 1.6 + n % 3 * .5, x, z } });
  const p = spots.love || [0, 0, 0], q = spots.home || p;
  return { g: root, x: (p[0] + q[0]) / 2 + 1, z: (p[2] + q[2]) / 2 + 1, r: 17, tick(dt, t) { fans.forEach((f, i) => f.rotation.z = t * 1.3 + i); for (const c of go) { let u = (c.h ? c.k.position.x : c.k.position.z) + c.d * c.v * dt; if (u > c.b) { u = c.b; c.d = -1 } if (u < c.a) { u = c.a; c.d = 1 } const off = c.d * .3; if (c.h) { c.k.position.set(u, .06, c.z + off); c.k.rotation.y = c.d > 0 ? 0 : PI } else { c.k.position.set(c.x - off, .06, u); c.k.rotation.y = c.d > 0 ? -PI / 2 : PI / 2 } } } };
}
