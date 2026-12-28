// 3D-сцена: дом в разрезе, восемь мест для прокачки, персонаж.
import * as T from './lib/three.module.min.js';
const lerp = (a, b, t) => a + (b - a) * t, PI = Math.PI;
const cv = document.getElementById('cv');
const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' });
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping;
const sc = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 80);
const DIR = new T.Vector3(1, 1.02, 1).normalize();
const hemi = new T.HemisphereLight(0xffffff, 0xd9a58c, 1.9), sun = new T.DirectionalLight(0xfff0d8, 2.3), lamp = new T.PointLight(0xffc06a, 0, 14, 1.2);
sun.position.set(5, 11, 8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 3; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 }); lamp.position.set(0, 3.4, 0);
sc.add(hemi, sun, lamp);

const mats = {}, geos = {};
const M = (c, glow) => mats[c + (glow || '')] ??= glow ? new T.MeshBasicMaterial({ color: c }) : new T.MeshLambertMaterial({ color: c });
// коробка со скруглёнными рёбрами: внутренний брус плюс сфера радиуса r на углах
function rbox(w, h, d, r) {
  const k = [w, h, d, r].join(); if (geos[k]) return geos[k];
  r = Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001); if (r < .012) return geos[k] = new T.BoxGeometry(w, h, d);
  const q = r > .1 ? 4 : r > .05 ? 3 : 2, n = q * 2 + 1, g = new T.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, N = g.attributes.normal, v = new T.Vector3(), e = .5 / n, f = c => Math.sign(c) * Math.tan(Math.max(0, (Math.abs(c) - e) / (.5 - e)) * PI / 4);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); v.set(f(x), f(y), f(z)).normalize(); N.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, Math.sign(x) * (w / 2 - r) + v.x * r, Math.sign(y) * (h / 2 - r) + v.y * r, Math.sign(z) * (d / 2 - r) + v.z * r) }
  return geos[k] = g;
}
const add = (g, m, x, y, z) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m };
// y: низ предмета, так проще ставить вещи друг на друга
const B = (g, w, h, d, c, x = 0, y = 0, z = 0, r = .04, gl) => add(g, new T.Mesh(rbox(w, h, d, r), M(c, gl)), x, y + h / 2, z);
const C = (g, r1, r2, h, c, x = 0, y = 0, z = 0, n = 18, gl) => add(g, new T.Mesh(geos['c' + [r1, r2, h, n]] ??= new T.CylinderGeometry(r1, r2, h, n), M(c, gl)), x, y + h / 2, z);
const O = (g, r, c, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, gl) => { const m = add(g, new T.Mesh(geos['s' + r] ??= new T.SphereGeometry(r, 18, 12), M(c, gl)), x, y, z); m.scale.set(sx, sy, sz); return m };
const Tor = (g, r, t, c, x, y, z, gl) => add(g, new T.Mesh(geos['t' + r + t] ??= new T.TorusGeometry(r, t, 8, 28), M(c, gl)), x, y, z);
const G = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g };

export const tier = l => l >= 100 ? 4 : l >= 50 ? 3 : l >= 20 ? 2 : l >= 1 ? 1 : 0;
const WD = ['#c99463', '#c99463', '#b5713f', '#7a4a34', '#4a3038'], pick = (a, t) => a[Math.min(t, a.length) - 1];
function plant(g, x, z, s = 1, y = 0) { const p = G(g, x, y, z); C(p, .2, .15, .34, '#f4efe6', 0, 0, 0); for (let i = 0; i < 7; i++) { const l = O(p, .2, i % 2 ? '#2f9e63' : '#46b877', Math.cos(i * 2.4) * .19, .62 + (i % 3) * .19, Math.sin(i * 2.4) * .19, .5, 1.35, .5); l.rotation.set(Math.sin(i * 2.4) * .5, 0, -Math.cos(i * 2.4) * .5) } p.scale.setScalar(s); return p }
function weights(g, y, n, w = .55, rot) { const b = G(g, 0, y, 0); if (rot) b.rotation.y = rot; const r = C(b, .028, .028, w * 2 + .5, '#c9d0d6', 0, 0, 0); r.rotation.z = PI / 2; r.position.y = 0; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const p = C(b, .27 - i * .03, .27 - i * .03, .08, ['#ff6b4a', '#2b2130', '#ffd23f'][i % 3], s * (w + i * .1), 0, 0, 22); p.rotation.z = PI / 2; p.position.y = 0 } return b }

// место, как строится по уровню оборудования, где и как стоит персонаж
const ST = {
  body: { p: [2.75, -.35], a: [1.75, .1, .8], pose: 'lift', h: 1.5, f(g, t) {
    B(g, 1.7, .06, 2.5, t > 2 ? '#3a2c40' : '#e8603f', 0, 0, 0, .03);
    if (t < 2) { for (const [x, z] of [[.2, -.5], [.2, .1], [.2, .7]]) weights(G(g, x, .2, z), 0, 1, .16, 0) } else {
      for (const z of [-.75, .75]) { B(g, .1, 1.75, .1, '#2b2130', .35, .06, z, .02); B(g, .7, .1, .12, '#2b2130', .3, .06, z, .02) } B(g, .1, .1, 1.6, '#ffd23f', .35, 1.72, 0, .02);
      weights(G(g, .24, 1.2, 0, PI / 2), 0, Math.min(3, t - 1), .82); B(g, .5, .14, 1.3, '#ff6b4a', -.18, .42, 0, .06); B(g, .1, .4, .1, '#2b2130', -.18, .04, -.4); B(g, .1, .4, .1, '#2b2130', -.18, .04, .4) }
    if (t > 2) { const r = G(g, .1, 0, 1.75); B(r, 1.3, .1, .4, '#2b2130', 0, .3, 0); for (let i = 0; i < 4; i++) weights(G(r, -.48 + i * .32, .5, 0, PI / 2), 0, 1, .11) }
    if (t > 3) { const b = G(g, 1, 0, 1.25); C(b, .27, .3, 1.25, '#e23c3c', 0, .55, 0); C(b, .3, .3, .12, '#fff', 0, 1.2, 0); C(b, .32, .4, .14, '#2b2130', 0, 0, 0) } } },
  mind: { p: [-2.65, -3.4], a: [-2.35, -2.25, .8], pose: 'read', h: 2.3, f(g, t) {
    const w = 1.1 + t * .24, h = .7 + t * .48, c = pick(['#dba774', '#c58a55', '#8a5539', '#5a3440'], t); B(g, w, h, .1, c, 0, 0, -.24); B(g, .08, h, .5, c, -w / 2, 0, 0, .02); B(g, .08, h, .5, c, w / 2, 0, 0, .02);
    const n = 1 + t; for (let i = 0; i <= n; i++) B(g, w, .06, .5, c, 0, i * (h - .06) / n, 0, .015);
    const cs = ['#3d8bfd', '#ff6b4a', '#ffd23f', '#12a876', '#fff4e2', '#e0499a']; let k = 0; for (let i = 0; i < n; i++) for (let x = -w / 2 + .13; x < w / 2 - .1; k++) { const bw = .07 + (k * 7 % 5) * .013, bh = (h / n - .13) * (.66 + (k * 5 % 4) * .1); if (k % 9 !== 7) B(g, bw, bh, .32, cs[(k * 7 + i) % 6], x, i * (h - .06) / n + .06, .02, .01); x += bw + .018 }
    if (t > 2) { C(g, .03, .03, 1.4, '#2b2130', w / 2 + .35, 0, .3); O(g, .17, '#ffe7ad', w / 2 + .35, 1.5, .3, 1, 1, 1, 1); C(g, .16, .16, .04, '#2b2130', w / 2 + .35, 0, .3) } if (t > 3) { O(g, .2, '#3d8bfd', -.2, h + .25, 0); Tor(g, .25, .02, '#ffd23f', -.2, h + .25, 0) } } },
  trade: { p: [.35, -3.35], a: [.35, -2.35, PI], pose: 'desk', h: 1.75, f(g, t) {
    const w = 1.5 + t * .18, c = pick(['#e2b482', '#f4efe6', '#7a4a34', '#33253a'], t); B(g, w, .09, .85, c, 0, .74, 0, .03); for (const x of [-w / 2 + .12, w / 2 - .12]) B(g, .09, .74, .7, t > 2 ? '#2b2130' : c, x, 0, 0, .02);
    const mon = (x, y, w, h, ry = 0, s = 0) => { const m = G(g, x, y, -.18, ry); B(m, w, h, .06, '#241a2b', 0, 0, 0, .03); const sc = B(m, w - .08, h - .08, .01, '#12302c', 0, .04, .036, 0, 1); sc.castShadow = false; let p = .5; const n = Math.round(w * 11); for (let i = 0; i < n; i++) { const d = Math.sin(i * 2.1 + s) * .16 + .035, q = Math.min(.86, Math.max(.14, p + d)), H = h - .1; const b = B(m, .042, Math.max(.025, Math.abs(q - p) * H), .008, q > p ? '#35e0a1' : '#ff6b5e', -w / 2 + .1 + i * (w - .2) / (n - 1), .05 + Math.min(p, q) * H, .046, 0, 1); b.castShadow = false; p = q } };
    if (t < 2) { mon(0, .92, .72, .46); B(g, .06, .12, .06, '#241a2b', 0, .82, -.18) } else { mon(-.44, .95, .82, .5, .16, 1); mon(.44, .95, .82, .5, -.16, 3) } if (t > 2) mon(0, 1.5, 1.05, .52, 0, 5); if (t > 3) { mon(-1, 1.5, .8, .48, .3, 7); mon(1, 1.5, .8, .48, -.3, 9) }
    B(g, .55, .03, .19, '#fff', 0, .83, .24, .01); O(g, .05, '#fff', .42, .85, .24, 1, .6, 1.4); C(g, .055, .05, .12, '#ff6b4a', -.55, .83, .2);
    const ch = G(g, 0, 0, 1); C(ch, .3, .3, .05, '#2b2130', 0, .02, 0); C(ch, .04, .04, .4, '#2b2130', 0, .05, 0); B(ch, .56, .11, .52, t > 2 ? '#2b2130' : '#12a876', 0, .43, 0, .05); B(ch, .52, t > 2 ? .85 : .55, .1, t > 2 ? '#12a876' : '#0e8b62', 0, .6, .3, .05) } },
  sleep: { p: [-2.75, -.95], a: [-1.55, -.95, PI / 2, .62 ], pose: 'sleep', h: 1.4, f(g, t) {
    const w = 1.15 + t * .16, c = pick(['#c99463', '#b5713f', '#7a4a34', '#33253a'], t), b = pick(['#8f88e8', '#6c63d9', '#5146c4', '#3c328f'], t); if (t < 2) B(g, 2.3, .16, w, '#e9e4da', 0, 0, 0, .06); else B(g, 2.35, .32, w + .08, c, 0, .06, 0, .05);
    const y = t < 2 ? .14 : .36; B(g, 2.2, .22, w - .04, '#fffaf0', .02, y, 0, .09); B(g, 1.35, .13, w + .04, b, .46, y + .15, 0, .06); B(g, .3, .135, w + .05, '#fff', -.14, y + .15, 0, .06); for (const z of t > 2 ? [-.38, .38] : [0]) B(g, .42, .17, .62, '#fff', -.82, y + .2, z, .08);
    if (t > 1) B(g, .13, .7 + t * .16, w + .16, c, -1.2, 0, 0, .06); if (t > 2) { B(g, .4, .45, .42, c, -.95, 0, -w / 2 - .32); O(g, .15, '#ffe7ad', -.95, .72, -w / 2 - .32, 1, 1, 1, 1) } if (t > 3) for (const z of [-w / 2, w / 2]) for (const x of [-1.15, 1.12]) B(g, .07, 1.9, .07, '#ffd23f', x, .1, z, .02) } },
  food: { p: [2.75, -3.35], a: [2.6, -2.3, PI], pose: 'cook', h: 1.9, f(g, t) {
    const c = pick(['#f7d9a8', '#f7b03c', '#2f8f83', '#33253a'], t), top = t > 2 ? '#fff' : '#a9714a', w = 1.2 + t * .16, x0 = -.1; B(g, w, .82, .75, c, x0, 0, 0, .03); B(g, w + .06, .08, .8, top, x0, .82, 0, .02); const n = Math.round(w / .5); for (let i = 0; i < n; i++) B(g, w / n - .06, .6, .03, t > 2 ? '#3ba597' : '#fff4e2', x0 - w / 2 + (i + .5) * w / n, .12, .38, .02);
    B(g, .55, .03, .5, '#2b2130', x0 + .15, .9, 0, .01); C(g, .17, .15, .2, '#e23c3c', x0 + .15, .93, 0); C(g, .18, .18, .03, '#ff8a70', x0 + .15, 1.12, 0); C(g, .16, .1, .08, '#fff', x0 - w / 2 + .3, .9, .05); for (let i = 0; i < 3; i++) O(g, .065, ['#ff6b4a', '#46b877', '#ffd23f'][i], x0 - w / 2 + .23 + i * .07, 1, .05 + (i % 2) * .06);
    if (t > 1) { B(g, .62, 1.95, .7, t > 2 ? '#dfe5e8' : '#fff', w / 2 + .3, 0, 0, .06); B(g, .03, .5, .04, '#8d99a0', w / 2 + .1, 1.1, .37, 0) } if (t > 2) B(g, w, .5, .35, c, x0, 1.55, -.18, .03); } },
  style: { p: [-3.45, 1.35], a: [-2.45, 1.45, -PI / 2], pose: 'mirror', h: 1, f(g, t) {
    const c = pick(['#dba774', '#fff', '#b04c7f', '#33253a'], t); B(g, .1, 1.7, .8, c, -.12, .05, 0, .04); const m = B(g, .02, 1.5, .64, '#cdeaf2', -.06, .15, 0, 0, 1); m.castShadow = false; const s = B(g, .012, 1, .09, '#fff', -.045, .4, .12, 0, 1); s.rotation.x = .3; s.castShadow = false;
    const r = G(g, 0, 0, 1.15); if (t < 3) { for (const z of [-.42, .42]) C(r, .025, .025, 1.45, '#2b2130', 0, 0, z); const q = C(r, .025, .025, .9, '#2b2130', 0, 1.42, 0); q.rotation.x = PI / 2 } else { B(r, .6, 2, 1.1, c, -.05, 0, 0, .04); B(r, .5, 1.75, .98, '#fff4e2', .03, .13, 0, 0, 0) }
    const cs = ['#e0499a', '#3d8bfd', '#ffd23f', '#fff', '#12a876', '#2b2130']; for (let i = 0; i < 2 + t; i++) B(r, .34, .7, .09, cs[i], t < 3 ? 0 : .16, .66, -.36 + i * .72 / (1 + t), .03); if (t > 1) for (let i = 0; i < 2; i++) B(r, .32, .13, .16, cs[i + 1], .16, t < 3 ? 0 : .14, -.2 + i * .3, .05); if (t > 3) for (let i = 0; i < 5; i++) O(g, .045, '#ffe7ad', -.05, .3 + i * .3, -.37, 1, 1, 1, 1) } },
  will: { p: [2.55, 2.55], a: [2.55, 2.55, .8, .1], pose: 'zen', h: 1.5, f(g, t) {
    if (t < 2) B(g, 1.6, .06, .95, '#1ba7b8', 0, 0, 0, .03).rotation.y = .8; else { C(g, 1.02, 1.08, .1, pick(['', '#1ba7b8', '#147f8f', '#33253a'], t), 0, 0, 0, 40); C(g, .74, .74, .03, '#c9f1f0', 0, .1, 0, 36) }
    const cn = (a, r) => { const x = Math.cos(a) * r, z = Math.sin(a) * r; C(g, .06, .06, .16, '#fff4e2', x, .02, z); O(g, .045, '#ffb545', x, .25, z, .7, 1.4, .7, 1) }; for (let i = 0; i < t + 1; i++) cn(-1.9 + i * (t < 2 ? 1.4 : .75), 1.2);
    if (t > 2) { for (let i = 0; i < 3; i++) O(g, .2 - i * .045, '#a9a2a0', 1.05, .12 + i * .17, -.75, 1.25, .6, 1.1) } if (t > 3) { const r = Tor(g, .95, .05, '#ffd23f', -.35, 1.05, -.35); r.rotation.y = PI / 4 } } },
  net: { p: [-.45, 3], a: [-.45, 3.02, 0, .0], pose: 'call', h: 1.25, f(g, t) {
    const w = 1.5 + t * .25, c = pick(['#d79a63', '#ff8a5c', '#a3622c', '#6b2f45'], t); B(g, w, .34, .85, c, 0, .1, 0, .09); B(g, w, .62, .24, c, 0, .22, -.42, .1); for (const s of [-1, 1]) B(g, .24, .5, .9, c, s * w / 2, .1, 0, .1); const n = t > 2 ? 3 : 2; for (let i = 0; i < n; i++) B(g, (w - .3) / n - .03, .15, .62, t > 2 ? '#8d4560' : '#ffb088', -w / 2 + .15 + (i + .5) * (w - .3) / n, .4, .06, .06); B(g, .34, .32, .13, '#ffd23f', w / 2 - .32, .55, -.2, .06).rotation.z = .15;
    if (t > 1) { const k = G(g, w / 2 + .75, 0, .1); C(k, .36, .36, .06, t > 2 ? '#fff' : '#c99463', 0, .42, 0, 26); C(k, .05, .05, .42, '#2b2130'); C(k, .2, .2, .03, '#2b2130'); C(k, .06, .05, .11, '#fff', .1, .48, .05) } if (t > 3) { const l = G(g, -w / 2 - .45, 0, -.2); C(l, .03, .03, 1.7, '#ffd23f'); C(l, .15, .3, .32, '#ffe7ad', 0, 1.6, 0, 20, 1); C(l, .2, .2, .04, '#ffd23f') } } }
};

// оформление домов: стены, пол, фон страницы, что вокруг
const TH = [
  { w: '#f2c9a0', w2: '#e8b487', fl: '#c98d5c', tr: '#9b6440', bg: ['#ffb48a', '#ff8f73'], gr: '#e9795f', env: 'yard', win: 1, rug: '#e8603f' },
  { w: '#f7dfb8', w2: '#efcb98', fl: '#d3a06c', tr: '#a87245', bg: ['#ffcf87', '#ff9f6b'], gr: '#8cbf6a', env: 'yard', win: 1, rug: '#3d8bfd' },
  { w: '#cfe8d8', w2: '#b4d9c4', fl: '#c99463', tr: '#fff', bg: ['#a5e3d0', '#5fc2ae'], gr: '#7dbb67', env: 'yard', win: 2, rug: '#ffd23f' },
  { w: '#ffd9cf', w2: '#f7bfb2', fl: '#a9714a', tr: '#fff', bg: ['#ffc1b3', '#f28482'], gr: '#c7626a', env: 'city', win: 2, rug: '#12a876' },
  { w: '#d0664d', w2: '#b9543e', fl: '#8a5a3c', tr: '#2b2130', bg: ['#f6b38a', '#c65f4f'], gr: '#93424a', env: 'city', win: 3, rug: '#fff4e2' },
  { w: '#f3efe6', w2: '#dfe5da', fl: '#b98254', tr: '#2f8f83', bg: ['#b8e6e3', '#57b0b4'], gr: '#6db56a', env: 'yard', win: 3, rug: '#2f8f83' },
  { w: '#5a3d5c', w2: '#4a3050', fl: '#8a5a48', tr: '#ffd23f', bg: ['#ff9d8a', '#a8456a'], gr: '#6d3153', env: 'sky', win: 4, rug: '#ff6b4a' },
  { w: '#fff6e6', w2: '#f3e2c4', fl: '#e0b98a', tr: '#fff', bg: ['#ffe0a3', '#f7a35c'], gr: '#7cbf5f', env: 'palm', win: 4, rug: '#1ba7b8' },
  { w: '#f4fbfa', w2: '#d9f0ee', fl: '#e6c79c', tr: '#1ba7b8', bg: ['#aef0ea', '#37b6c4'], gr: '#f3d79b', env: 'sea', win: 4, rug: '#ff8a5c' },
  { w: '#fffaf0', w2: '#ffe9c4', fl: '#d9a86c', tr: '#ffd23f', bg: ['#ffd9b0', '#ff7f6e'], gr: '#f6dc9e', env: 'sea', win: 4, rug: '#e0499a' }
];
let tower = null, tl = -1;
let room, stat = {}, home = -1, tiers = {}, spin = [];
function drop(g) { g.parent?.remove(g) }
function tree(g, x, z, s, y = 0) { const p = G(g, x, y, z); C(p, .12, .17, .9, '#8a5a3c'); O(p, .62, '#3fa562', 0, 1.35, 0); O(p, .45, '#55bd74', .32, 1.7, .15); O(p, .42, '#359457', -.35, 1.62, -.1); p.scale.setScalar(s) }
function palm(g, x, z, s) { const p = G(g, x, 0, z); let px = 0; for (let i = 0; i < 6; i++) { C(p, .11, .14, .5, i % 2 ? '#b07a4a' : '#9d6a3e', px, i * .46, 0); px += .03 * i } for (let i = 0; i < 7; i++) { const l = G(p, px, 2.85, 0, i * .9), f = O(l, .5, i % 2 ? '#2f9e63' : '#46b877', .68, -.08, 0, 1.55, .13, .42); f.rotation.z = -.42 } O(p, .11, '#7a4a34', px + .12, 2.68, .12); p.scale.setScalar(s) }
function build(h) {
  if (room) drop(room); room = G(sc); spin = []; const t = TH[h], g = room, W = 4.15;
  const gr = C(g, 8.2, 8, .5, t.gr, 0, -.95, 0, 64); gr.castShadow = false;
  if (t.env === 'sea') { const s = C(g, 11, 11, .3, '#2fb4c8', 0, -1.35, 0, 64); s.castShadow = false; const f = C(g, 8.7, 8.7, .04, '#c9f6f1', 0, -1.06, 0, 64); f.castShadow = false }
  B(g, 8.9, .5, 8.9, t.tr === '#fff' ? '#efe3d2' : t.tr, 0, -.5, 0, .12); B(g, 8.4, .06, 8.4, t.fl, 0, -.03, 0, .01);
  for (let i = -4; i <= 4; i++) { const l = B(g, .025, .01, 8.36, '#000000', i * .93, .031, 0, 0); l.material = plankMat; l.castShadow = false }
  const wl = 2.55 + Math.min(h, 6) * .1; B(g, 8.6, wl, .2, t.w, .1, 0, -W - .1, .03); B(g, .2, wl, 8.6, t.w2, -W - .1, 0, .1, .03); B(g, 8.5, .14, .06, t.tr, .05, 0, -W + .02, .01); B(g, .06, .14, 8.5, t.tr, -W + .02, 0, .05, .01); B(g, 8.7, .1, .28, t.tr, .06, wl, -W - .1, .02); B(g, .28, .1, 8.7, t.tr, -W - .1, wl, .06, .02);
  const win = (p, w, hh) => { B(p, w + .16, hh + .16, .07, t.tr === t.w ? '#fff' : t.tr, 0, 0, 0, .02); const s = B(p, w, hh, .02, '#aee6ff', 0, .08, .035, 0); s.material = skyMat; s.castShadow = s.receiveShadow = false; B(p, .05, hh, .03, '#fff', 0, .08, .05, 0); B(p, w, .05, .03, '#fff', 0, hh / 2, .05, 0); B(p, w + .3, .06, .2, '#fff', 0, -.05, .07, .02) };
  const ww = [0, .95, 1.25, 1.5, 1.9][t.win]; win(G(g, -W + .03, 1.25, -.95, PI / 2), ww, 1.05); if (h > 1) win(G(g, -W + .03, 1.25, 3.05, PI / 2), .95, 1.05); if (h > 3) win(G(g, -.95, 1.35, -W + .03), .7, 1);
  C(g, 1.35, 1.35, .03, t.rug, .1, .03, .55, 40).castShadow = false; C(g, 1.05, 1.05, .035, '#fff4e2', .1, .03, .55, 40).castShadow = false; C(g, .9, .9, .04, t.rug, .1, .03, .55, 40).castShadow = false;
  if (h > 0) plant(g, -1.05, -3.7, .95); if (h > 2) plant(g, 3.85, 3.85, .8); if (h > 4) plant(g, -3.7, 3.75, 1.2); if (h > 5) { const a = G(g, 1.55, 1.95, -W + .04); B(a, .8, .6, .05, '#ffd23f', 0, 0, 0, .01); B(a, .68, .48, .06, '#ff6b4a', 0, .06, 0, 0); O(a, .14, '#fff4e2', .1, .32, .02, 1, 1, .2) }
  const e = G(g, 0, -.45, 0);
  if (t.env === 'yard') { for (const [x, z, s] of [[-6.2, -2.8, 1.3], [-6.4, .8, 1.05], [-3, -6.2, 1.35], [.8, -6.5, 1.05], [4.4, -5.8, 1.25], [-5.6, 4.1, .8]]) tree(e, x, z, s); for (let i = 0; i < 6; i++) B(e, .8, .06, .55, '#ffe9cf', 1.6, 0, 5 + i * .5, .03) }
  if (t.env === 'city') { const cs = ['#b9545c', '#d97a6c', '#8d3d50', '#e79a80']; [[-6.6, -3.4, 5], [-6.8, -.6, 3.6], [-6.4, 2.2, 4.4], [-4, -6.6, 6], [-1.2, -6.8, 4.2], [1.6, -6.6, 5.4], [4.4, -6, 3.8]].forEach(([x, z, y], i) => { B(e, 1.9, y, 1.9, cs[i % 4], x, -.4, z, .05); for (let k = 0; k < y / .8 - 1; k++) for (const d of [-.45, .45]) { B(e, .4, .36, .02, (i * 3 + k * 5 + (d > 0)) % 4 ? '#ffe7ad' : '#7a3447', x + d, .4 + k * .78, z + .96, 0, 1); B(e, .02, .36, .4, (i + k * 3 + (d > 0)) % 3 ? '#ffd98a' : '#7a3447', x + .96, .4 + k * .78, z + d, 0, 1) } }) }
  if (t.env === 'sky') { for (const [x, z, s] of [[-6.5, -1, 1.2], [-4.6, -5.4, 1.5], [1, -6.6, 1.1], [5.8, 2.6, .8], [-3, 6, .9]]) { const c = G(e, x, -.1 + s * .3, z); O(c, .8, '#fff1e6', 0, 0, 0, 1.3, .7, 1); O(c, .6, '#ffe0d6', .8, -.1, .1, 1.2, .7, 1); O(c, .6, '#fff8f0', -.75, -.05, 0, 1.2, .75, 1); c.scale.setScalar(s); spin.push([c, x]) } }
  if (t.env === 'palm' || t.env === 'sea') { for (const [x, z, s] of [[-6.2, -3.4, 1.35], [-6.3, 1.6, 1.1], [-2.4, -6.3, 1.4], [3.8, -6, 1.2]]) palm(e, x, z, s) }
  if (t.env === 'palm') { B(e, 2.8, .12, 1.4, '#fff', 1.4, 0, 6, .05); B(e, 2.5, .06, 1.1, '#37c3d6', 1.4, .08, 6, .03) }
  if (t.env === 'sea') { const b = G(e, 5.4, 0, 4.2, .7); B(b, 1.3, .12, .5, '#fff', 0, .22, 0, .05); B(b, .5, .1, .5, '#fff', -.7, .42, 0, .05).rotation.z = -.6; C(b, .03, .03, 1.8, '#fff', .2, 0, -.6); C(b, .03, 1.05, .45, '#ff6b4a', .2, 1.65, -.6, 10) }
  document.documentElement.style.setProperty('--sky1', t.bg[0]); document.documentElement.style.setProperty('--sky2', t.bg[1]); document.documentElement.style.setProperty('--gr', t.gr);
  stat = {}; tiers = {}; home = h; tl = -1;
}
const plankMat = new T.MeshBasicMaterial({ color: '#3a1a08', transparent: true, opacity: .16 }), skyMat = new T.MeshBasicMaterial({ color: '#aee6ff' }), ghostMat = new T.MeshLambertMaterial({ color: '#fff', transparent: true, opacity: .32, depthWrite: false });
const pops = [];
export function sync(S, SK) {
  if (home !== S.home) build(S.home);
  for (const s of SK) {
    const t = S.home >= s.home ? tier(S.lv[s.id]) : -1; if (tiers[s.id] === t) continue; const was = tiers[s.id]; tiers[s.id] = t; if (stat[s.id]) drop(stat[s.id]); if (t < 0) continue;
    const d = ST[s.id], g = stat[s.id] = G(room, d.p[0], .03, d.p[1]); d.f(g, Math.max(1, t)); if (!t) g.traverse(m => { if (m.isMesh) { m.material = ghostMat; m.castShadow = false } });
    if (was !== undefined) pops.push([g, 0]);
  }
  const n = S.fund ? Math.min(7, 1 + Math.floor((S.fund.top - 1) / 3)) : 0;
  if (n !== tl) { const first = tl < 0; tl = n; tower = null; const old = room.getObjectByName('fund'); if (old) drop(old); if (n) { // здание фонда растёт вместе с ним
    const g = tower = G(room, 3.7, -.45, 6.35); g.name = 'fund'; B(g, 1.9, .16, 1.7, '#fff4e2', 0, 0, 0, .04); for (let i = 0; i < n; i++) { const w = 1.45 - (i > 4 ? .3 : 0), y = .16 + i * .42; B(g, w, .42, w * .86, i % 2 ? '#155e52' : '#1a7365', 0, y, 0, .02); for (let k = 0; k < 4; k++) { B(g, w / 4 - .1, .24, .02, (i * 3 + k) % 4 ? '#ffe7ad' : '#8fdcb8', -w / 2 + (k + .5) * w / 4, y + .1, w * .43, 0, 1); B(g, .02, .24, w * .86 / 4 - .1, (i + k * 3) % 4 ? '#ffe7ad' : '#8fdcb8', w / 2, y + .1, (k - 1.5) * w * .86 / 4, 0, 1) } }
    const y = .16 + n * .42; B(g, .9, .08, .75, '#ffd23f', 0, y, 0, .02); for (let i = 0; i < 3; i++) B(g, .14, .16 + i * .13, .14, '#ffd23f', -.24 + i * .24, y + .08, 0, .02); if (!first) pops.push([g, 0]) } }
  if (S.look) dress(S);
}

// персонаж
const SKIN = ['#ffd9b8', '#f2b98c', '#c98757', '#8a5434'], HAIR = ['#2b1a18', '#7a4326', '#e0a83f', '#d9482f', '#e9e4dc'];
export const LOOK = { SKIN, HAIR };
const FT = [ // верх, низ, обувь, что поверх
  ['#ff8a5c', '#5b6b8c', '#fff', ''], ['#1ba7b8', '#2b2130', '#ff6b4a', 'stripe'], ['#fff4e2', '#3d5a99', '#c98757', 'jacket:#2f8f83'], ['#ffd23f', '#2b2130', '#fff', 'hood'],
  ['#fff', '#33405e', '#5a3426', 'jacket:#46557a'], ['#fff', '#2b2130', '#1a1420', 'jacket:#2b2130:tie:#e23c3c'], ['#2b2130', '#fffaf0', '#fff', 'jacket:#fffaf0'], ['#1a1420', '#1a1420', '#ffd23f', 'jacket:#241a2b:tie:#ffd23f']
];
const me = new T.Group(); me.rotation.order = 'YXZ'; me.scale.setScalar(1.12); sc.add(me);
const J = {}; let key = '';
function dress(S) {
  const L = S.look, fitn = Math.min(1, S.lv.body / 120), k = [L.g, L.skin, L.hair, L.hc, S.fit, Math.round(fitn * 8), Math.min(2, S.lv.style / 40 | 0)].join(); if (k === key) return; key = k; me.clear();
  const sk = SKIN[L.skin], hr = HAIR[L.hc], [top, pant, shoe, ex] = FT[S.fit], f = L.g, sh = (f ? .3 : .33) + fitn * (f ? .05 : .13), ar = .075 + fitn * (f ? .02 : .05), jk = ex.startsWith('jacket') ? ex.split(':') : null, out = jk ? jk[1] : top;
  const hip = J.hip = G(me, 0, .62, 0), tor = J.tor = G(hip, 0, 0, 0);
  B(hip, .4, .2, .27, pant, 0, -.1, 0, .09); B(tor, sh * 1.45, .34, .3 + fitn * .05, out, 0, .3, 0, .13); B(tor, f ? .34 : .4 + (1 - fitn) * .05, .36, .27 + (1 - fitn) * .05, out, 0, .03, 0, .11);
  if (jk) { B(tor, .15, .5, .02, top, 0, .1, .155 + fitn * .02, .008); if (jk[2]) B(tor, .06, .4, .02, jk[3], 0, .16, .17 + fitn * .02, .008) } if (ex === 'stripe') for (const s of [-1, 1]) B(tor, .04, .5, .02, '#fff', s * .13, .08, .15, .008); if (ex === 'hood') B(tor, .4, .14, .2, '#e8b422', 0, .55, -.12, .07);
  C(tor, .075, .085, .14, sk, 0, .6, 0); const hd = J.head = G(tor, 0, .72, 0); B(hd, .5, .48, .46, sk, 0, -.03, 0, .18);
  for (const s of [-1, 1]) { O(hd, .036, '#2b1a18', s * .115, .2, .222, 1, 1.35, .5); O(hd, .05, sk, s * .255, .19, 0, .6, 1, 1); O(hd, .04, '#ff9c86', s * .165, .115, .212, 1.2, .7, .3).castShadow = false; B(hd, .09, .022, .02, hr, s * .115, .275, .222, .005) } const mo = B(hd, .1, .022, .02, '#b3473c', 0, .075, .226, .008); mo.castShadow = false;
  const hh = L.hair; if (hh < 4) { B(hd, .54, .2, .5, hr, 0, .32, -.01, .09); B(hd, .54, .36, .16, hr, 0, .1, -.19, .07); for (const s of [-1, 1]) B(hd, .06, .2, .28, hr, s * .25, .21, -.08, .025) }
  if (hh === 1) { B(hd, .4, .14, .3, hr, .06, .46, .06, .06).rotation.z = -.15 } if (hh === 2) { B(hd, .58, .62, .2, hr, 0, -.26, -.2, .09); for (const s of [-1, 1]) B(hd, .1, .5, .2, hr, s * .27, -.18, -.08, .045) } if (hh === 3) { O(hd, .16, hr, 0, .52, -.14); Tor(hd, .1, .03, '#ff6b4a', 0, .46, -.12).rotation.x = PI / 2 } if (hh === 4) { B(hd, .52, .1, .48, hr, 0, .37, 0, .045) }
  for (const s of [-1, 1]) {
    const n = s < 0 ? 'L' : 'R', a = J['a' + n] = G(tor, s * (sh * .72 + ar * .75), .56, 0); O(a, ar * 1.25, out, 0, 0, 0); C(a, ar, ar * .88, .27, out, 0, -.27, 0, 12); const e = J['e' + n] = G(a, 0, -.28, 0); C(e, jk ? ar * .85 : ar * .8, ar * .68, .22, jk ? out : sk, 0, -.22, 0, 12); O(e, ar * .95, sk, 0, -.27, 0);
    const l = J['l' + n] = G(hip, s * .115, 0, 0); C(l, .105 + fitn * .02, .09, .3, pant, 0, -.3, 0, 12); const q = J['k' + n] = G(l, 0, -.3, 0); C(q, .088, .075, .26, pant, 0, -.26, 0, 12); B(q, .16, .12, .3, shoe, 0, -.33, .055, .05)
  }
  J.bar = weights(G(tor, 0, 0, 0), 0, 2, .5); J.book = G(tor, 0, .22, .4); B(J.book, .34, .03, .26, '#3d8bfd', 0, 0, 0, .008); B(J.book, .3, .035, .23, '#fff', 0, .012, 0, .005); J.book.rotation.x = .7; J.ph = G(J.eR, 0, -.32, .05); B(J.ph, .1, .2, .03, '#241a2b', 0, 0, 0, .01); J.pan = G(J.eR, 0, -.3, .06); C(J.pan, .17, .13, .06, '#2b2130', 0, 0, .28); const hnd = B(J.pan, .04, .04, .28, '#2b2130', 0, .01, .08, .01);
}
const P0 = { hy: .62, tx: 0, ty: 0, hx: 0, hz: 0, aLx: 0, aRx: 0, aLz: -.09, aRz: .09, eLx: -.15, eRx: -.15, lLx: 0, lRx: 0, kLx: 0, kRx: 0, lLz: 0, lRz: 0, by: 0 }, cur = { ...P0 };
const POSE = {
  idle: t => ({ hy: .62 + Math.sin(t * 2) * .006, hx: Math.sin(t * .7) * .06, ty: Math.sin(t * .5) * .08 }),
  walk: t => { const s = Math.sin(t * 9); return { lLx: s * .6, lRx: -s * .6, kLx: Math.max(0, -Math.cos(t * 9)) * .8, kRx: Math.max(0, Math.cos(t * 9)) * .8, aLx: -s * .55, aRx: s * .55, eLx: -.5, eRx: -.5, hy: .62 + Math.abs(Math.cos(t * 9)) * .035 } },
  lift: t => { const u = (1 - Math.cos(t * 2.6)) / 2; return { aLx: -lerp(1.15, 2.95, u), aRx: -lerp(1.15, 2.95, u), eLx: -lerp(1.75, .12, u), eRx: -lerp(1.75, .12, u), aLz: -.14, aRz: .14, hy: .6 + u * .02, hx: -.15 * u, by: lerp(.52, 1.12, u), bar: 1 } },
  read: t => ({ aLx: -.75, aRx: -.75, eLx: -1.15, eRx: -1.15, aLz: .16, aRz: -.16, hx: .3 + Math.sin(t * .8) * .04, book: 1 }),
  desk: t => ({ hy: .6, lLx: -1.5, lRx: -1.5, kLx: 1.5, kRx: 1.5, aLx: -.85, aRx: -.85 + Math.sin(t * 7) * .04, eLx: -.75 + Math.sin(t * 11) * .07, eRx: -.75, hx: .02, ty: Math.sin(t * .6) * .14 }),
  sleep: t => ({ hy: .62, aLz: -.18, aRz: .18, eLx: -.1, eRx: -.1, tx: Math.sin(t * 1.6) * .015, zz: 1 }),
  cook: t => ({ aRx: -1 + Math.sin(t * 5) * .16, eRx: -.65 + Math.sin(t * 5 + 1) * .3, aLx: -.8, eLx: -.9, hx: .2, pan: 1 }),
  mirror: t => { const u = Math.max(0, Math.sin(t * 1.1)); return { aLx: -.25 * u, aRx: -1.9 * u, eRx: -.15 - 2 * u, aRz: .09 + .5 * u, aLz: -.09 - .5 * u, eLx: -.15 - 1.5 * u, ty: Math.sin(t * 1.1) * .5, hx: -.08 } },
  zen: t => ({ hy: .22 + Math.sin(t * 1.3) * .02, lLx: -1.45, lRx: -1.45, lLz: -.75, lRz: .75, kLx: 2.1, kRx: 2.1, aLx: -.65, aRx: -.65, eLx: -.35, eRx: -.35, aLz: -.42, aRz: .42, hx: .05 }),
  call: t => ({ hy: .66, lLx: -1.5, lRx: -1.5, kLx: 1.45, kRx: 1.3 + Math.sin(t * 3) * .1, aRx: -1.1, eRx: -2.05, aRz: .35, aLx: -.45 + Math.sin(t * 2.4) * .3, eLx: -.9 + Math.sin(t * 2.4) * .35, hz: -.1, hx: Math.sin(t * 2) * .05, ph: 1 }),
  yay: t => ({ hy: .62 + Math.abs(Math.sin(t * 7)) * .22, aLx: -2.9, aRx: -2.9, aLz: -.35, aRz: .35, eLx: -.2, eRx: -.2, hx: -.2 })
};
const pos = new T.Vector3(.1, .03, .7), W = { path: [], act: 'idle', at: null, until: 0, y: 0, ry: .8, auto: true, end: null, yay: 0 };
const mid = new T.Vector3(.1, .03, .5);
const ang = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k };
let time = 0;
export function goTo(id, sec, end) { const a = ST[id].a, to = new T.Vector3(a[0], .03, a[1]); W.path = pos.distanceTo(to) < .3 ? [to] : pos.distanceTo(mid) > 1.3 && to.distanceTo(mid) > 1.3 ? [mid.clone(), to] : [to]; W.next = { id, sec, end }; W.act = 'walk'; W.y = 0; if (end) W.auto = false }
export const busy = () => !W.auto;
export function yay() { W.yay = time + 1.3 }
const open = () => Object.keys(tiers).filter(k => tiers[k] > 0);
function walk(dt) {
  if (W.path.length) {
    const p = W.path[0], d = Math.hypot(p.x - pos.x, p.z - pos.z), v = (W.auto ? 1.5 : 3) * dt;
    if (d <= v) { pos.copy(p); W.path.shift(); if (!W.path.length) { const n = W.next, a = ST[n.id].a; W.act = ST[n.id].pose; W.ry = a[2]; W.y = a[3] || 0; W.at = n.id; W.until = time + n.sec; W.end = n.end } } else { pos.x += (p.x - pos.x) / d * v; pos.z += (p.z - pos.z) / d * v; W.ry = Math.atan2(p.x - pos.x, p.z - pos.z) }
  } else if (time > W.until) { const e = W.end; W.end = null; W.auto = true; if (e) { W.until = time + 1.4; e() } else { const o = open().filter(k => k !== W.at); if (o.length) goTo(o[Math.floor(Math.random() * o.length)], 9 + Math.random() * 9); else { W.act = open()[0] ? ST[open()[0]].pose : 'idle'; W.until = time + 6 } } }
}
let hop = 0;
function animate(dt) {
  if (!J.hip) return; const y = W.yay > time && W.act !== 'sleep' && W.act !== 'desk' && W.act !== 'zen' && W.act !== 'call'; const o = POSE[y ? 'yay' : W.act](time), k = Math.min(1, dt * 11);
  for (const n in P0) cur[n] = n === 'by' ? (o.by ?? 0) : lerp(cur[n], o[n] ?? P0[n], W.act === 'walk' || W.act === 'lift' ? Math.min(1, dt * 20) : k);
  hop = lerp(hop, W.path.length ? 0 : W.y, Math.min(1, dt * 7)); me.position.set(pos.x, pos.y + hop, pos.z); me.rotation.y = ang(me.rotation.y, W.ry, Math.min(1, dt * 9)); me.rotation.x = lerp(me.rotation.x, W.act === 'sleep' ? -PI / 2 : 0, Math.min(1, dt * 7));
  J.hip.position.y = cur.hy; J.tor.rotation.set(cur.tx, cur.ty, 0); J.head.rotation.set(cur.hx, 0, cur.hz); for (const s of ['L', 'R']) { J['a' + s].rotation.set(cur['a' + s + 'x'], 0, cur['a' + s + 'z']); J['e' + s].rotation.x = cur['e' + s + 'x']; J['l' + s].rotation.set(cur['l' + s + 'x'], 0, cur['l' + s + 'z']); J['k' + s].rotation.x = cur['k' + s + 'x'] }
  J.bar.visible = !!o.bar; J.book.visible = !!o.book; J.ph.visible = !!o.ph; J.pan.visible = !!o.pan; if (o.bar) J.bar.position.set(0, cur.by, .2);
}

// камера: дом вписан в свободное место между верхней панелью и открытой шторкой
const view = { x: 0, y: 0, w: 1, h: 1 }, tgt = new T.Vector3(0, .6, 0), V = { px: 40, x: 0, y: .6, z: 0, cx: 0, cy: 0, zoom: 1, dx: 0, dz: 0, f: null, first: true };
export function setView(x, y, w, h) { Object.assign(view, { x, y, w, h }) }
export function focus(id) { V.f = id }
export function pan(dx, dy) { const k = 1 / V.px / Math.SQRT2; V.dx -= (dx + dy * 1.7) * k; V.dz -= (-dx + dy * 1.7) * k; const m = 3.4; V.dx = Math.max(-m, Math.min(m, V.dx)); V.dz = Math.max(-m, Math.min(m, V.dz)) }
export function zoom(k) { V.zoom = Math.max(.75, Math.min(2.6, V.zoom * k)) }
let cw = 0, ch = 0, dpr = 0;
const tmp = new T.Vector3();
function camera(dt) {
  const w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1); if (w !== cw || h !== ch || d !== dpr) { cw = w; ch = h; dpr = d; R.setPixelRatio(d); R.setSize(w, h, false); V.first = true }
  let px = Math.min(view.w / 12.3, view.h / 10.6) * V.zoom, tx = V.dx, ty = .55, tz = V.dz; if (V.f) { const s = ST[V.f]; px = Math.min(view.w / 6, view.h / 4.6); tx = lerp(s.p[0], s.a[0], .4); tz = lerp(s.p[1], s.a[1], .4); ty = .85 }
  const k = V.first ? 1 : Math.min(1, dt * 6); V.first = false; V.px = lerp(V.px, px, k); V.x = lerp(V.x, tx, k); V.y = lerp(V.y, ty, k); V.z = lerp(V.z, tz, k); V.cx = lerp(V.cx, view.x + view.w / 2, k); V.cy = lerp(V.cy, view.y + view.h / 2, k);
  tgt.set(V.x, V.y, V.z); cam.position.copy(tgt).addScaledVector(DIR, 30); cam.lookAt(tgt); cam.left = -V.cx / V.px; cam.right = (w - V.cx) / V.px; cam.top = V.cy / V.px; cam.bottom = -(h - V.cy) / V.px; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
const proj = (x, y, z) => { tmp.set(x, y, z).project(cam); return [(tmp.x + 1) / 2 * cw, (1 - tmp.y) / 2 * ch] };
export const at = id => { const s = ST[id]; return proj(s.p[0], s.h + .25, s.p[1]) };
export const head = () => W.act === 'sleep' ? proj(pos.x - 1.6, 1.7, pos.z) : proj(pos.x, 2.15 + hop * .8, pos.z);
const ray = new T.Raycaster();
export function hit(x, y) { ray.setFromCamera(new T.Vector2(x / cw * 2 - 1, 1 - y / ch * 2), cam); let b = null, bd = 1e9; for (const id in stat) { if (!stat[id].parent) continue; const h = ray.intersectObject(stat[id], true)[0]; if (h && h.distance < bd) { bd = h.distance; b = id } } const m = ray.intersectObject(me, true)[0]; if (m && m.distance < bd) return 'me'; const f = tower && ray.intersectObject(tower, true)[0]; return f && f.distance < bd ? 'fund' : b }
export function setNight(n) { hemi.intensity = n ? 1.15 : 1.9; hemi.color.set(n ? '#b9b2f0' : '#ffffff'); sun.intensity = n ? .7 : 2.3; sun.color.set(n ? '#aab4ff' : '#fff0d8'); lamp.intensity = n ? 26 : 0; skyMat.color.set(n ? '#4a4f9c' : '#aee6ff'); document.documentElement.classList.toggle('night', n) }
export function frame(dt) {
  time += dt; walk(dt); animate(dt); for (let i = pops.length; i--;) { const p = pops[i]; p[1] += dt * 2.4; const u = Math.min(1, p[1]); p[0].scale.setScalar(u >= 1 ? 1 : 1 + Math.sin(u * PI * 2.5) * .22 * (1 - u) - (1 - u) ** 6 * .6); if (u >= 1) pops.splice(i, 1) }
  for (const [c, x] of spin) c.position.x = x + Math.sin(time * .25 + x) * .3; camera(dt); R.render(sc, cam);
}
export const act = () => W.act;
