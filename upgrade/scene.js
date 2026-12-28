// 3D-сцена: дом в разрезе, восемь мест для прокачки, персонаж.
import * as T from './lib/three.module.min.js';
const lerp = (a, b, t) => a + (b - a) * t, PI = Math.PI;
const cv = document.getElementById('cv');
const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' });
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping;
const sc = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 110);
const DIR = new T.Vector3(1, 1.02, 1).normalize();
const hemi = new T.HemisphereLight(0xffffff, 0xd9a58c, 1.9), sun = new T.DirectionalLight(0xfff0d8, 2.3), lamp = new T.PointLight(0xffc06a, 0, 14, 1.2);
sun.position.set(8, 17.6, 12.8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 46 }); lamp.position.set(0, 3.4, 0);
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

// склеить неподвижную группу в одну-две модели с цветом в вершинах: телефон рисует дом за пару вызовов
const VC = new T.MeshLambertMaterial({ vertexColors: true }), VB = new T.MeshBasicMaterial({ vertexColors: true });
function bake(root) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), m4 = new T.Matrix4(), n3 = new T.Matrix3(), v = new T.Vector3(), B = {}, dead = [];
  const go = o => { if (o.userData.dyn) return; if (o.isMesh && !o.material.transparent && o.material !== skyMat && !o.material.isMeshPhongMaterial) { const k = o.material.isMeshBasicMaterial ? 'b' : o.castShadow ? 's' : 'l'; (B[k] ??= []).push(o); dead.push(o) } o.children.forEach(go) }; go(root);
  for (const k in B) {
    let nv = 0, ni = 0; for (const o of B[k]) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count } const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), K = new Float32Array(nv * 3), I = new Uint32Array(ni); let a = 0, b = 0;
    for (const o of B[k]) { const g = o.geometry, p = g.attributes.position, q = g.attributes.normal, c = o.material.color; m4.multiplyMatrices(inv, o.matrixWorld); n3.getNormalMatrix(m4); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m4).toArray(P, (a + i) * 3); v.fromBufferAttribute(q, i).applyMatrix3(n3).normalize().toArray(N, (a + i) * 3); K[(a + i) * 3] = c.r; K[(a + i) * 3 + 1] = c.g; K[(a + i) * 3 + 2] = c.b } if (g.index) for (let i = 0; i < g.index.count; i++) I[b++] = g.index.getX(i) + a; else for (let i = 0; i < p.count; i++) I[b++] = a + i; a += p.count }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(K, 3)); g.setIndex(new T.BufferAttribute(I, 1)); const m = new T.Mesh(g, k === 'b' ? VB : VC); m.castShadow = k === 's'; m.receiveShadow = k !== 'b'; m.userData.own = true; root.add(m);
  }
  dead.forEach(o => o.parent.remove(o));
}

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

// половина ширины комнаты растёт с каждым переездом; места у стен едут вместе со стенами
// с четвёртого дома: планировка 3 на 3 комнаты с коридорами, CELL сторона комнаты, COR ширина коридора
const CELL = [0, 0, 0, 3.4, 3.6, 3.85, 4.05, 4.3, 4.55, 4.9], COR = [0, 0, 0, 1.05, 1.1, 1.2, 1.25, 1.35, 1.4, 1.6], PLAN = { mind: [0, 0], trade: [1, 0], food: [2, 0], sleep: [0, 1], body: [2, 1], style: [0, 2], net: [1, 2], will: [2, 2] };
const SIZE = [3.3, 3.7, 4.15, ...CELL.slice(3).map((c, i) => c * 1.5 + COR[i + 3])], UNDER = [1.4, 2.6, 2.6, 3.9, 3.9, .45, 6.6, .45, .45, .45];
let RW = 4.15;
const mids = id => { const p = PLAN[id], q = CELL[home] + COR[home]; return [(p[0] - 1) * q, (p[1] - 1) * q] };
const SP = id => { if (home > 2) { const [cx, cz] = mids(id), c = CELL[home] / 2, s = ST[id], x = { mind: cx - .25, trade: cx, food: cx - .3, sleep: cx - c + 1.4, style: cx - c + .7, body: cx + .55, will: cx, net: cx }[id], z = { mind: cz - c + .75, trade: cz - c + .8, food: cz - c + .8, sleep: cz - .1, style: cz - .7, body: cz - .15, will: cz, net: cz + .35 }[id]; return { x, z, ax: x + s.a[0] - s.p[0], az: z + s.a[1] - s.p[1] } }
  const s = ST[id], d = RW - 4.15, o = v => Math.abs(v) > 2 ? Math.sign(v) * d : 0, ox = o(s.p[0]), oz = id === 'style' ? d * .75 : o(s.p[1]); return { x: s.p[0] + ox, z: s.p[1] + oz, ax: s.a[0] + ox, az: s.a[1] + oz } };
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
let tower = null, tl = -1, carG = null, carI = -2;
let room, stat = {}, home = -1, tiers = {}, spin = [];
function drop(g) { g.parent?.remove(g); g.traverse(m => { if (m.userData.own) m.geometry.dispose() }) }
function tree(g, x, z, s, y = 0) { const p = G(g, x, y, z); C(p, .12, .17, .9, '#8a5a3c'); O(p, .62, '#3fa562', 0, 1.35, 0); O(p, .45, '#55bd74', .32, 1.7, .15); O(p, .42, '#359457', -.35, 1.62, -.1); p.scale.setScalar(s) }
function palm(g, x, z, s) { const p = G(g, x, 0, z); let px = 0; for (let i = 0; i < 6; i++) { C(p, .11, .14, .5, i % 2 ? '#b07a4a' : '#9d6a3e', px, i * .46, 0); px += .03 * i } for (let i = 0; i < 7; i++) { const l = G(p, px, 2.85, 0, i * .9), f = O(l, .5, i % 2 ? '#2f9e63' : '#46b877', .68, -.08, 0, 1.55, .13, .42); f.rotation.z = -.42 } O(p, .11, '#7a4a34', px + .12, 2.68, .12); p.scale.setScalar(s) }
function bike(g, x, y, z) { const b = G(g, x, y, z, .5); for (const q of [-.5, .5]) Tor(b, .3, .035, '#2b2130', q, .33, 0); const p = (w, x, y, r, c) => { B(b, w, .05, .05, c, x, y, 0, .01).rotation.z = r }; p(.62, 0, .58, .05, '#1ba7b8'); p(.5, -.2, .42, 1.1, '#1ba7b8'); p(.5, .4, .5, 1.9, '#1ba7b8'); B(b, .2, .05, .12, '#2b2130', -.3, .76, 0, .02); B(b, .06, .05, .4, '#2b2130', .34, .85, 0, .02) }
// виды машин: длина, кузов, где кабина, её длина и высота, колесо, что ещё
const KIND = { old: [2, .36, -.05, 1, .4, .19], sedan: [2.3, .36, -.1, 1.2, .38, .2], hatch: [1.85, .4, -.2, 1.2, .42, .2], wagon: [2.3, .4, -.3, 1.6, .42, .2], suv: [2.2, .52, -.2, 1.5, .48, .27], cube: [2.2, .6, -.25, 1.6, .55, .28], pick: [2.4, .45, .15, .8, .45, .25], coupe: [2.2, .32, -.15, .95, .32, .21], sport: [2.35, .28, -.2, .95, .26, .22], hyper: [2.5, .24, -.15, .85, .24, .24], limo: [3.2, .36, -.15, 2.3, .38, .2], cabrio: [2.25, .34, 0, 0, 0, .21], buggy: [1.8, .22, 0, 0, 0, .3], bolid: [2.6, .2, 0, 0, 0, .27], monster: [2.2, .5, -.1, 1.1, .48, .5] };
export const CARK = [['old', '#d9b25f'], ['sedan', '#7a9e7e'], ['hatch', '#3d8bfd'], ['pick', '#a3622c'], ['hatch', '#ff6b4a'], ['wagon', '#8fa7b8'], ['suv', '#12a876'], ['coupe', '#ffd23f'], ['sedan', '#241a2b'], ['hatch', '#f4f7f8'], ['cube', '#35404a'], ['limo', '#fffaf0'], ['cabrio', '#e0499a'], ['buggy', '#ff8a3d'], ['sport', '#e23c3c'], ['coupe', '#7fd3c4'], ['hyper', '#6c3df0'], ['cube', '#ffc93a'], ['bolid', '#e23c3c'], ['monster', '#dfe5ea']];
function carBy(g, y, i) {
  const [kd, c] = CARK[i], [L, h, cx, cl, ch, r] = KIND[kd], k = G(g, 0, y, 0, PI / 2), dk = '#2b2130', b = r * .8, W2 = kd === 'monster' ? 1.05 : 1; B(k, L, h, 1.02, c, 0, b, 0, Math.min(.12, h * .4)); if (cl) { B(k, cl, ch, .88, dk, cx, b + h - .06, 0, .1); B(k, cl * .84, .05, .82, c, cx, b + h + ch - .1, 0, .02) }
  const wx = L / 2 - r - .16; for (const a of [-wx, wx]) for (const q of [-.5 * W2, .5 * W2]) { const w = C(k, r, r, r * .7, dk, a, 0, q, 18); w.rotation.x = PI / 2; w.position.y = r; const v = C(k, r * .5, r * .5, r * .75, kd === 'cube' && i > 10 ? '#fff4c9' : '#e9e4dc', a, 0, q, 12); v.rotation.x = PI / 2; v.position.y = r }
  for (const q of [-.34, .34]) { B(k, .04, Math.min(.12, h * .4), .22, '#fff4c9', L / 2, b + h * .45, q, .01, 1); B(k, .04, Math.min(.1, h * .35), .2, '#ff4a3d', -L / 2, b + h * .45, q, .01, 1) }
  if (['sport', 'hyper', 'bolid'].includes(kd)) { B(k, .24, .05, 1.1, kd === 'hyper' ? dk : c, -L / 2 + .13, b + h + .24, 0, .02); for (const q of [-.35, .35]) B(k, .06, .28, .06, dk, -L / 2 + .13, b + h - .02, q, .01) } if (kd === 'sport' || kd === 'hyper') for (const q of [-.14, .14]) B(k, L * .5, .014, .12, '#fff', L * .22, b + h, q, 0);
  if (kd === 'pick') { B(k, .95, .03, .8, dk, -.7, b + h, 0, 0); for (let n = 0; n < 3; n++) O(k, .13, ['#ff8a3d', '#e23c3c', '#46b877'][n], -.95 + n * .24, b + h + .08, (n % 2) * .2 - .1) }
  if (kd === 'old') { B(k, 1.1, .05, .7, '#7a4a34', cx, b + h + ch, 0, .01); B(k, .5, .22, .4, '#a3622c', cx - .1, b + h + ch + .05, 0, .04) } if (kd === 'cube') { B(k, .1, .5, .5, dk, -L / 2 - .05, b + .15, 0, .05); B(k, cl * .8, .06, .9, dk, cx, b + h + ch - .02, 0, .02) }
  if (kd === 'cabrio' || kd === 'buggy') { B(k, 1.05, .05, .8, dk, -.15, b + h - .03, 0, .02); for (const q of [-.2, .2]) { B(k, .3, .1, .3, '#fff4e2', -.2, b + h, q, .03); B(k, .1, .32, .3, '#fff4e2', -.4, b + h, q, .03) } const w = B(k, .04, .3, .85, '#aee6ff', .4, b + h - .02, 0, .01); w.rotation.z = .4 } if (kd === 'buggy') { for (const q of [-.4, .4]) { B(k, .06, .6, .06, dk, -.5, b + h, q, .01); B(k, .9, .06, .06, dk, -.1, b + h + .58, q, .01) } B(k, .06, .06, .86, dk, .33, b + h + .58, 0, .01) }
  if (kd === 'bolid') { B(k, .9, .2, .4, c, -.4, b + h - .03, 0, .08); O(k, .16, '#fff', .05, b + h + .1, 0); B(k, .3, .05, 1.3, '#fff', L / 2 - .05, b - .05, 0, .02) } if (kd === 'monster') for (const q of [-.3, .3]) O(k, .08, '#fff4c9', cx + .2, b + h + ch, q, 1, 1, 1, 1);
}
function pool(g, x, y, z, w, d) { B(g, w + .5, .14, d + .5, '#fff', x, y, z, .06); B(g, w, .05, d, '#2ec4d8', x, y + .12, z, .02); B(g, w * .7, .02, .07, '#b9f3f4', x, y + .17, z - d * .2, 0); B(g, w * .4, .02, .07, '#b9f3f4', x + .3, y + .17, z + d * .18, 0); const r = Tor(g, .3, .1, '#ff6b4a', x - w * .25, y + .22, z); r.rotation.x = PI / 2 }
function yacht(g, x, y, z, s, ry) { const k = G(g, x, y, z, ry); B(k, 3.4, .5, 1.15, '#fff', 0, 0, 0, .2); B(k, 3.1, .1, 1.18, '#1a7365', 0, .1, 0, .04); const n = O(k, .57, '#fff', 1.65, .27, 0, 1.3, .44, 1); B(k, 1.9, .42, .85, '#fff', -.25, .5, 0, .1); B(k, 1.7, .2, .88, '#2b2130', -.25, .62, 0, .05); B(k, 1.1, .34, .7, '#fff', -.45, .92, 0, .1); B(k, .9, .15, .73, '#2b2130', -.4, 1.02, 0, .04); C(k, .02, .02, .7, '#2b2130', -.8, 1.25, 0); B(k, .3, .18, .02, '#ff6b4a', -.65, 1.72, 0, 0); k.scale.setScalar(s); k.userData.dyn = 1; spin.push([k, y, 'bob']) }
function heli(g, x, y, z) { C(g, 1.35, 1.45, .14, '#5a4a5e', x, y, z, 32); Tor(g, 1.05, .04, '#ffd23f', x, y + .15, z).rotation.x = PI / 2; const k = G(g, x, y + .15, z, .5); for (const b of [-.32, .32]) B(k, 1.3, .05, .06, '#2b2130', 0, 0, b, .02); O(k, .5, '#e23c3c', .1, .55, 0, 1.25, .85, .85); O(k, .36, '#aee6ff', .42, .6, 0, .95, .8, .95); B(k, 1.2, .14, .14, '#e23c3c', -.85, .6, 0, .05); B(k, .2, .4, .05, '#ffd23f', -1.4, .62, 0, .02); C(k, .04, .04, .22, '#2b2130', .05, .95, 0); const r = G(k, .05, 1.17, 0); B(r, 2.5, .03, .11, '#2b2130', 0, 0, 0, .01); B(r, .11, .03, 2.5, '#2b2130', 0, 0, 0, .01); r.userData.dyn = 1; spin.push([r, 0, 'rot']) }
// комнаты: у каждой свой цвет, пол, дверь и вещи. l, r, b, f: левая, правая, задняя и передняя граница
const RC = { mind: ['#2f6f8f', '#c58a55'], trade: ['#1f8a6b', '#8aa3b8'], food: ['#f0a93b', 'tile'], sleep: ['#7d74d6', '#d9b48a'], body: ['#e8603f', '#4d4258'], style: ['#e36aa8', '#f3d9e4'], net: ['#c9704a', '#c99463'], will: ['#2aa3b0', '#d9e8d8'] };
function lounge(g, x, z, ry, c) { const k = G(g, x, 0, z, ry); B(k, .8, .3, .75, c, 0, .08, 0, .08); B(k, .8, .55, .2, c, 0, .2, -.32, .08); for (const s of [-1, 1]) B(k, .18, .42, .75, c, s * .36, .1, 0, .07) }
function rooms(g, h, t, win) {
  const c = CELL[h], o = COR[h], W = RW, H = c / 2, q = c + o, lux = h - 3, cap = t.tr === t.w ? '#fff' : t.tr;
  B(g, W * 2, .03, W * 2, h > 6 ? '#b5302a' : ['', '', '', '#b86b4a', '#4a3038', '#2f8f83', '#6d2f52'][h], 0, .012, 0, 0).castShadow = false; for (const s of [-1, 1]) { B(g, .07, .01, W * 2, '#ffd23f', s * (q / 2 + o * .32), .043, 0, 0).castShadow = false; B(g, W * 2, .01, .07, '#ffd23f', 0, .043, s * (q / 2 + o * .32), 0).castShadow = false }
  const tile = (x0, z0, w, a, b, n) => { B(g, w, .04, w, a, x0, .02, z0, 0).castShadow = false; const u = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2) B(g, u, .012, u, b, x0 - w / 2 + (i + .5) * u, .056, z0 - w / 2 + (j + .5) * u, 0).castShadow = false };
  for (const id in PLAN) {
    const [cx, cz] = mids(id), [i, j] = PLAN[id], [wc, fl] = RC[id], l = cx - H, r = cx + H, b = cz - H, f = cz + H, D = 1.05, wh = 1.45, lo = .34;
    if (fl === 'tile') tile(cx, cz, c, '#fff4e2', '#e9b98a', 8); else { B(g, c, .05, c, fl, cx, .02, cz, 0).castShadow = false; if (id !== 'style' && id !== 'body') for (let x = l + .5; x < r; x += .62) { const p = B(g, .02, .01, c, '#000000', x, .071, cz, 0); p.material = plankMat; p.castShadow = false } }
    // стены: задние высокие, передние низкие, чтобы было видно внутрь. gap: проём двери
    const wall = (x1, z1, x2, z2, y, gap) => { const hz = z1 === z2, L = hz ? x2 - x1 : z2 - z1, seg = (a, e) => { if (e - a < .05) return; const w = e - a, m = (a + e) / 2, sx = hz ? w : .14, sz = hz ? .14 : w, x = hz ? x1 + m : x1, z = hz ? z1 : z1 + m; B(g, sx, y, sz, y > 1 ? wc : '#f6ead8', x, 0, z, .01); if (y > 1) B(g, sx + .012, .4, sz + .012, '#fff4e2', x, .02, z, .01); B(g, sx + .08, .09, sz + .08, cap, x, y, z, .02) }; if (gap === undefined) return seg(0, L); seg(0, gap - D / 2); seg(gap + D / 2, L); for (const e of [gap - D / 2, gap + D / 2]) B(g, .2, y + .16, .2, cap, hz ? x1 + e : x1, 0, hz ? z1 : z1 + e, .02) };
    const dz = i !== 1 ? (j === 2 ? .7 : c - .7) : undefined, dx = i === 1 ? c - (H - (H - .75)) - 0 : undefined, DX = i === 1 ? H + H - .75 : undefined;
    if (i) wall(l, b, l, f, wh, i === 2 ? dz : undefined); if (j) wall(l, b, r, b, wh, i === 1 && j === 2 ? DX : undefined); wall(r, b, r, f, lo, i === 0 ? dz : undefined); wall(l, f, r, f, lo, i === 1 && j === 0 ? DX : undefined);
    if (!i || !j) { const e = W + .02; if (!j) { B(g, c, 1.7, .04, wc, cx, .05, -e + .03, 0); B(g, c, .4, .05, '#fff4e2', cx, .05, -e + .04, 0) } if (!i) { B(g, .04, 1.7, c, wc, -e + .03, .05, cz, 0); B(g, .05, .4, c, '#fff4e2', -e + .04, .05, cz, 0) } }
    if (!i && j !== 0) win(G(g, -W + .06, .75, cz + (j === 1 ? 0 : .95), PI / 2), 1, .72); if (!j && i === 0) win(G(g, -W + .06, .75, cz + .6, PI / 2), 1, .72);
    const art = (x, y, z, w, hh, a, e) => { B(g, w, hh, .05, '#ffd23f', x, y, z, .01); B(g, w - .1, hh - .1, .06, a, x, y + .05, z, 0); O(g, hh * .22, e, x + w * .12, y + hh * .5, z + .03, 1, 1, .15) };
    if (id === 'mind') { lounge(g, cx + .75, cz + .7, -.8, '#e8603f'); C(g, 1, 1, .02, '#7a2f3f', cx + .3, .07, cz + .55, 32).castShadow = false; C(g, .2, .2, .5, '#7a4a34', cx - .35, .05, cz + 1.1); O(g, .16, '#3d8bfd', cx - .35, .74, cz + 1.1); if (lux > 1) { B(g, .4, 1.3, 1.3, '#6b4030', l + .28, .05, cz - .45, .02); for (let k = 0; k < 3; k++) for (let m = 0; m < 7; m++) B(g, .3, .28, .11, ['#3d8bfd', '#ffd23f', '#e0499a', '#12a876', '#fff4e2'][(k * 3 + m) % 5], l + .34, .13 + k * .4, cz - .96 + m * .17, .01) } }
    if (id === 'trade') { B(g, c * .62, .015, c * .55, '#245a4c', cx, .07, cz - .35, 0).castShadow = false; for (let k = 0; k < 3; k++) { const e = C(g, .15, .15, .04, '#fff', cx - .75 + k * .75 + (lux > 1 ? 0 : 0), 1.33, b + .14, 18); e.rotation.x = PI / 2; e.position.y = 1.5 } plant(g, l + .35, b + .4, .8); plant(g, l + .4, f - .45, .75); if (lux > 0) { B(g, .55, 1.25, .5, '#241a2b', r - .42, .05, b + .4, .03); for (let k = 0; k < 5; k++) B(g, .42, .05, .02, k % 2 ? '#35e0a1' : '#3d8bfd', r - .42, .25 + k * .2, b + .66, 0, 1) } if (lux > 2) { const n = G(g, cx - .55, 0, f - .85); B(n, 1.5, .06, .55, '#33253a', 0, .62, 0, .02); for (const x of [-.65, .65]) B(n, .07, .62, .45, '#241a2b', x, 0, 0, .01); for (const x of [-.4, .35]) { B(n, .55, .36, .04, '#241a2b', x, .72, -.1, .02); B(n, .48, .29, .01, '#1f7f63', x, .76, -.075, 0, 1) } } }
    if (id === 'food') { const n = G(g, cx - .1, 0, cz + .85); C(n, .62, .62, .07, '#fff', 0, .6, 0, 28); C(n, .08, .12, .6, '#8a5a3c', 0, 0, 0); for (let k = 0; k < 4; k++) { const e = k * PI / 2 + .78; C(n, .2, .2, .07, '#e23c3c', Math.cos(e) * .92, .38, Math.sin(e) * .92); C(n, .04, .04, .38, '#7a4a34', Math.cos(e) * .92, 0, Math.sin(e) * .92) } C(n, .16, .1, .09, '#3d8bfd', 0, .67, 0); for (let k = 0; k < 3; k++) O(n, .07, ['#ff8a3d', '#e23c3c', '#ffd23f'][k], Math.cos(k * 2) * .07, .78, Math.sin(k * 2) * .07); if (lux > 1) { B(g, .5, .75, 1.3, '#2f8f83', r - .33, .05, cz + .1, .03); B(g, .54, .06, 1.36, '#fff', r - .33, .8, cz + .1, .02); for (let k = 0; k < 3; k++) C(g, .06, .06, .28, ['#46b877', '#e0499a', '#ffd23f'][k], r - .33, .86, cz - .3 + k * .35) } }
    if (id === 'sleep') { C(g, 1.05, 1.05, .02, '#fff4e2', cx + .75, .07, cz + .2, 32).castShadow = false; B(g, .4, .55, 1.3, '#7a4a34', r - .3, .05, cz - .35, .03); B(g, .06, .62, 1.05, '#241a2b', r - .3, .68, cz - .35, .02); B(g, .02, .52, .95, '#3d6f9f', r - .335, .73, cz - .35, 0, 1); plant(g, l + .38, f - .4, .75); if (j) art(cx + .4, .72, b + .1, .85, .5, '#ff8a5c', '#fff4e2') }
    if (id === 'body') { for (let k = 0; k < 3; k++) B(g, .95, .95, .03, '#cfeaf5', cx - 1 + k * 1.02, .42, b + .1, .01, 1); const n = G(g, cx - .95, 0, b + .95); B(n, .6, .14, 1.25, '#2b2130', 0, .05, 0, .04); B(n, .46, .02, 1.1, '#6b7280', 0, .19, 0, 0); for (const x of [-.27, .27]) B(n, .06, .85, .06, '#ffd23f', x, .15, -.52, .01); B(n, .6, .25, .06, '#2b2130', 0, .9, -.54, .02); B(n, .4, .14, .02, '#35e0a1', 0, .96, -.5, 0, 1); O(g, .3, '#e0499a', l + .5, .36, f - .5); if (lux > 2) { B(g, .55, .5, .4, '#ffd23f', r - .45, .05, f - .45, .03); C(g, .05, .16, .3, '#ffd23f', r - .45, .55, f - .45); O(g, .14, '#ffe07a', r - .45, .95, f - .45) } }
    if (id === 'style') { // гардеробная: вешалки, обувь, манекены, пуф, туалетный столик
      const cs = ['#e0499a', '#3d8bfd', '#ffd23f', '#12a876', '#fff', '#2b2130', '#ff6b4a', '#6c63d9']; const rack = (x, z, w, n) => { const k = G(g, x, 0, z); B(k, w, .08, .5, '#8d4560', 0, .05, 0, .02); B(k, w, .08, .5, '#8d4560', 0, 1.3, 0, .02); for (const s of [-1, 1]) B(k, .08, 1.35, .5, '#8d4560', s * w / 2, .05, 0, .02); for (let m = 0; m < n; m++) B(k, .1, .72, .36, cs[(m * 3 + n) % 8], -w / 2 + .18 + m * (w - .36) / (n - 1), .5, 0, .03); for (let m = 0; m < Math.floor(w / .36); m++) B(k, .13, .11, .28, cs[(m * 5 + 2) % 8], -w / 2 + .25 + m * .34, .14, .04, .04) };
      rack(cx + .25 + (H - 1.7) * .4, b + .38, c - 1.9, 8 + lux); C(g, .85, .85, .02, '#fff', cx + .35, .07, cz + .35, 32).castShadow = false; C(g, .33, .33, .3, '#e0499a', cx + .5, .07, cz + .45, 24); for (let m = 0; m < Math.min(4, 1 + lux); m++) { const k = G(g, r - .42 - m * .72, .05, f - .45); C(k, .2, .22, .06, '#2b2130'); C(k, .03, .03, .5, '#ffd23f', 0, .05, 0); B(k, .36, .5, .22, cs[m * 2 + 1], 0, .5, 0, .09); O(k, .1, '#f3d9c4', 0, 1.12, 0); if (m === 1) C(k, .02, .13, .22, '#ff6b2e', 0, 1.2, 0); if (m === 2) C(k, .13, .13, .14, '#8d99a6', 0, 1.17, 0) } if (lux > 0) { B(g, .45, .6, .95, '#fff', r - .35, .05, cz - .35, .04); C(g, .3, .3, .03, '#cdeaf2', r - .2, .7, cz - .35, 24).rotation.z = PI / 2; for (let m = 0; m < 3; m++) O(g, .05, '#ffe7ad', r - .3, .75, cz - .7 + m * .35, 1, 1, 1, 1) } }
    if (id === 'net') { C(g, 1.25, 1.25, .02, '#e8a33f', cx, .07, cz + .5, 36).castShadow = false; lounge(g, l + .55, cz + .4, PI / 2 - .3, '#ffd23f'); if (lux > 0) { const n = G(g, cx - .75, 0, b + .36); B(n, 1.2, .55, .45, '#2b2130', 0, .05, 0, .03); B(n, 1.12, .5, .4, '#45c8dd', 0, .6, 0, .02); B(n, 1.2, .06, .45, '#2b2130', 0, 1.1, 0, .02); for (let k = 0; k < 4; k++) O(n, .06, ['#ff6b4a', '#ffd23f', '#e0499a', '#fff'][k], -.36 + k * .24, .75 + k % 2 * .14, .21, 1.5, .8, .3) } else art(cx - .7, .7, b + .1, 1, .55, '#3d8bfd', '#ffd23f'); plant(g, r - .4, f - .4, .8) }
    if (id === 'will') { for (let k = 0; k < 6 + lux; k++) { const x = cx - H + .5 + k * .3; if (x > r - .2) break; C(g, .045, .05, 1.1 + (k * 7 % 4) * .16, k % 2 ? '#6fae4f' : '#8cc261', x, .05, b + .3 + (k % 2) * .16, 8); O(g, .15, '#4f9e4a', x + .06, 1.15 + (k * 7 % 4) * .15, b + .33, 1.3, .5, .8) } for (let k = 0; k < 5; k++) O(g, .13 + (k % 2) * .06, '#a9a2a0', r - .4 - (k % 2) * .25, .1, cz + .2 + k * .28, 1.2, .6, 1) }
  }
  // холл
  tile(0, 0, c + .2, '#f6e6cf', '#dcb98f', 8); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { if (lux > 0) plant(g, x * (H - .1), z * (H - .1), .85); if (lux > 5) { C(g, .16, .19, .1, '#ffd23f', x * (H - .75), .05, z * (H - .1)); C(g, .1, .1, 1.5, '#fff', x * (H - .75), .1, z * (H - .1)); O(g, .17, '#ffe7ad', x * (H - .75), 1.75, z * (H - .1), 1, 1, 1, 1) } }
  C(g, H * .72, H * .72, .025, t.rug, 0, .06, 0, 40).castShadow = false; C(g, H * .6, H * .6, .03, '#fff4e2', 0, .06, 0, 40).castShadow = false; C(g, H * .54, H * .54, .035, t.rug, 0, .06, 0, 40).castShadow = false;
  if (h > 6) { C(g, 1.12, 1.2, .3, '#fff', 0, .05, 0, 8); C(g, 1, 1, .04, '#45c8dd', 0, .33, 0, 24); C(g, .22, .34, .5, '#fff', 0, .35, 0, 14); C(g, .55, .3, .14, '#fff', 0, .85, 0, 20); C(g, .48, .48, .03, '#8fe3ee', 0, .98, 0, 20); if (h > 7) { const k = h > 8 ? '#ffc93a' : '#fff'; B(g, .22, .34, .15, k, 0, 1.18, 0, .06); O(g, .12, k, 0, 1.62, 0); for (const s of [-1, 1]) B(g, .07, .32, .07, k, s * .18, 1.42, 0, .03).rotation.z = -s * .5; const w = weights(G(g, 0, 1.8, 0), 0, 1, .2); w.scale.setScalar(.8) } else C(g, .05, .09, .4, '#fff', 0, 1, 0); for (let k = 0; k < 8; k++) O(g, .05, '#c9f6f1', Math.cos(k * .785) * .62, .72, Math.sin(k * .785) * .62, .6, 2.6, .6) } else if (h > 3) { C(g, .4, .4, .06, '#7a4a34', 0, .5, 0, 24); C(g, .06, .12, .46, '#7a4a34', 0, .05, 0); C(g, .1, .07, .2, '#3d8bfd', 0, .56, 0); for (let k = 0; k < 5; k++) O(g, .09, k % 2 ? '#ff8ac4' : '#ffd23f', Math.cos(k * 1.26) * .11, .86 + k % 2 * .06, Math.sin(k * 1.26) * .11) }
  if (h > 7) { const a = G(g, -H + .7, 0, H - .5, .6); B(a, 1.1, .26, .8, '#241a2b', 0, .5, 0, .06); for (const [x, z] of [[-.45, .3], [.45, .3], [0, -.3]]) C(a, .04, .04, .5, '#241a2b', x, 0, z); B(a, 1, .03, .16, '#fff', 0, .74, .36, .01); B(a, 1.05, .04, .65, '#241a2b', 0, .98, -.16, .01).rotation.x = -.6 }
}
function build(h) {
  if (room) drop(room); room = G(sc); home = h; spin = []; const t = TH[h], g = room, W = RW = SIZE[h], U = UNDER[h], k = W / 4.15, L = W * 2 + .4, isl = t.env === 'sea';
  const rad = isl ? W * 1.45 + 2.1 : 8.2 * k + .4, gr = C(g, rad, rad - .2, .5, t.gr, 0, -U - .5, 0, 64); gr.castShadow = false;
  if (isl) { C(g, rad + 6, rad + 6, .3, '#2fb4c8', 0, -1.35, 0, 64).castShadow = false; C(g, rad + .55, rad + .55, .04, '#c9f6f1', 0, -1.06, 0, 64).castShadow = false }
  B(g, L + .2, .46, L + .2, t.tr === '#fff' ? '#efe3d2' : t.tr, 0, -.46, 0, .12); B(g, L - .1, .06, L - .1, t.fl, 0, -.03, 0, .01);
  if (U > 1) { // этажи под квартирой
    const hh = U - .4, n = Math.round(hh / 1.2), fh = hh / n, c = ['#d9a07c', '#e8c08c', '#9fcbb8', '#e7a79a', '#a9483a', '', '#6d4568'][h], c2 = h > 5 ? '#aee6ff' : '#ffe7ad', gl = h === 6, m = h > 2 ? 7 : 5; B(g, L - .1, hh, L - .1, c, 0, -U, 0, .04);
    for (let i = 0; i < n; i++) { const y = -U + i * fh; if (i) B(g, L + .02, .07, L + .02, h > 3 ? '#ffd9b0' : '#fff4e2', 0, y - .03, 0, .01); for (let q = 0; q < m; q++) { const p = (q - (m - 1) / 2) * (L - .7) / m, w = (L - .7) / m * (gl ? .84 : .52), H = fh * (gl ? .74 : .5), on = (i * 3 + q * 5) % 4 ? c2 : gl ? '#8fd0ee' : '#8a5a5a'; B(g, w, H, .04, on, p, y + fh * .2, L / 2 - .05, 0, 1).castShadow = false; B(g, .04, H, w, (i + q * 3) % 4 ? c2 : gl ? '#8fd0ee' : '#8a5a5a', L / 2 - .05, y + fh * .2, p, 0, 1).castShadow = false } }
    B(g, .9, 1, .08, '#2b2130', 0, -U, L / 2, .02); B(g, 1.3, .1, .6, t.tr === '#fff' ? '#ffd23f' : t.tr, 0, -U + 1.05, L / 2 + .2, .03) }
  if (h < 3) for (let x = -W + .55; x < W; x += .93) { const l = B(g, .025, .01, L - .15, '#000000', x, .031, 0, 0); l.material = plankMat; l.castShadow = false }
  const wl = h > 2 ? 1.75 : 2.35 + h * .12; B(g, L, wl, .2, t.w, .1, 0, -W - .1, .03); B(g, .2, wl, L, t.w2, -W - .1, 0, .1, .03); B(g, L - .1, .14, .06, t.tr, .05, 0, -W + .02, .01); B(g, .06, .14, L - .1, t.tr, -W + .02, 0, .05, .01); B(g, L + .1, .1, .28, t.tr, .06, wl, -W - .1, .02); B(g, .28, .1, L + .1, t.tr, -W - .1, wl, .06, .02);
  const win = (p, w, hh) => { B(p, w + .16, hh + .16, .07, t.tr === t.w ? '#fff' : t.tr, 0, 0, 0, .02); const s = B(p, w, hh, .02, '#aee6ff', 0, .08, .035, 0); s.material = skyMat; s.castShadow = s.receiveShadow = false; B(p, .05, hh, .03, '#fff', 0, .08, .05, 0); B(p, w, .05, .03, '#fff', 0, hh / 2, .05, 0); B(p, w + .3, .06, .2, '#fff', 0, -.05, .07, .02) };
  if (h < 3) {
  const ww = [0, .95, 1.25, 1.5, 1.9][t.win], wh = 1 + h * .05; win(G(g, -W + .03, 1.15, -.95, PI / 2), ww, wh); if (h > 1) win(G(g, -W + .03, 1.25, W - 1, PI / 2), .95, wh); if (h > 3) win(G(g, -.95 - (W - 4.15) * .5, 1.35, -W + .03), .7 + (W - 4.15) * .3, wh);
  const rr = 1.2 * k; C(g, rr, rr, .03, t.rug, .1, .03, .55, 40).castShadow = false; C(g, rr * .78, rr * .78, .035, '#fff4e2', .1, .03, .55, 40).castShadow = false; C(g, rr * .67, rr * .67, .04, t.rug, .1, .03, .55, 40).castShadow = false;
  // вещи, которых не было в прошлом доме
  if (h > 0) plant(g, -1.05 - (W - 4.15) * .5, -W + .45, .95); 
  } else rooms(g, h, t, win);
  // крыло дома за стенами
  const wing = (s, w, y, c, roof) => { const a = G(g, s ? -W - 1.45 : .1, 0, s ? .1 : -W - 1.45, s ? PI / 2 : 0); B(a, w, y, 2.3, c, 0, -.45, 0, .05); const n = Math.floor(w / 1.7); for (let i = 0; i < n; i++) { const p = (i - (n - 1) / 2) * w / n; B(a, .85, y - wl - 1, .05, '#fff', p, wl + .15, 1.15, .02); B(a, .7, y - wl - 1.15, .05, '#aee6ff', p, wl + .22, 1.17, 0, 1) } if (roof) { B(a, w + .4, .16, 2.8, roof, 0, y - .45, 0, .04); for (let i = 1; i < 5; i++) B(a, w + .2 - i * .25, .22, 2.6 - i * .5, roof, 0, y - .4 + i * .2, 0, .03) } else B(a, w + .3, .16, 2.6, t.tr, 0, y - .45, 0, .04) };
  if (h === 5) { wing(0, L, 5, '#e9ded0', '#b8503e'); } if (h === 7) { wing(0, L, 5.4, '#fff6e6', '#d9704a'); wing(1, L, 5.4, '#f3e2c4', '#d9704a') } if (h === 8) { wing(0, L, 5.4, '#fff', ''); wing(1, L * .7, 5.4, '#d9f0ee', '') }
  if (h === 9) { wing(0, L, 5.6, '#fffaf0', ''); wing(1, L, 5.6, '#ffe9c4', ''); for (const [x, z, y] of [[-W - 1.45, -W - 1.45, 8], [W - .4, -W - 1.5, 6.4], [-W - 1.5, W - .4, 6.4]]) { C(g, 1.1, 1.2, y, '#fffaf0', x, -.45, z, 24); C(g, 1.25, 1.25, .2, '#ffd23f', x, y - .45, z, 24); O(g, 1.12, '#ff7f6e', x, y - .3, z, 1, 1, 1); C(g, .03, .05, 1, '#ffd23f', x, y + .7, z); B(g, .5, .28, .03, '#1a7365', x + .26, y + 1.35, z, .01) } }
  const e = G(g, 0, -U, 0), F = W + .1;
  const ring = (f, a) => a.forEach(([x, z, s]) => f(e, x * k * (h > 4 ? 1.22 : 1.03), z * k * (h > 4 ? 1.22 : 1.03), s * (U > 1 ? 1.45 : 1.15)));
  if (t.env === 'yard') { ring(tree, [[-6.2, -2.8, 1.3], [-6.4, .8, 1.05], [-3, -6.2, 1.35], [.8, -6.5, 1.05], [4.4, -5.8, 1.25], [-5.6, 4.1, .8]]); for (let i = 0; i < 6; i++) B(e, .8, .06, .55, '#ffe9cf', 0, 0, F + .5 + i * .55, .03) }
  if (h === 1 || h === 2) bike(e, F + .9, 0, 3.2); if (h === 0) { B(e, 1.5, .1, .4, '#8a5a3c', F + 1, .35, .6, .03); for (const x of [-.5, .5]) B(e, .1, .35, .35, '#2b2130', F + 1 + x, 0, .6, .02) }
  if (h > 1 && h < 6) B(e, 2, .05, 4, h < 5 ? '#6b5f70' : '#cfc4bb', F + 1.6, 0, 1, .02);
  if (h === 7) { pool(e, -1.6, 0, F + 1.7, 4.4, 1.7); B(e, 2.2, .05, 4.6, '#efe3d2', F + 1.6, 0, .8, .02) }
  if (h > 7) { pool(e, -2, 0, F + 1.45, 4.6, 1.5); B(e, 2, .05, 3.8, '#efe3d2', F + 1.6, 0, -2.2, .02); yacht(g, F + 3.3, -1.15, F + 4.4, h > 8 ? 1.55 : 1.05, -.7) } if (h === 9) heli(e, F + 2, 0, 2);
  if (t.env === 'city') { const cs = ['#b9545c', '#d97a6c', '#8d3d50', '#e79a80']; [[-6.6, -3.4, 5], [-6.8, -.6, 3.6], [-6.4, 2.2, 4.4], [-4, -6.6, 6], [-1.2, -6.8, 4.2], [1.6, -6.6, 5.4], [4.4, -6, 3.8]].forEach(([x, z, y], i) => { x *= k * 1.05; z *= k * 1.05; y += U - .4; B(e, 1.9, y, 1.9, cs[i % 4], x, 0, z, .05); for (let q = Math.max(0, Math.floor((U - 1) / .8)); q < y / .8 - 1; q++) for (const d of [-.45, .45]) { B(e, .4, .36, .02, (i * 3 + q * 5 + (d > 0)) % 4 ? '#ffe7ad' : '#7a3447', x + d, .4 + q * .78, z + .96, 0, 1); B(e, .02, .36, .4, (i + q * 3 + (d > 0)) % 3 ? '#ffd98a' : '#7a3447', x + .96, .4 + q * .78, z + d, 0, 1) } }) }
  if (t.env === 'sky') { gr.visible = false; for (const [x, z, s, y] of [[-6.5, -1, 1.2, 4], [-4.6, -5.4, 1.5, 5], [1, -6.6, 1.1, 5], [6.6, 2.2, 1.5, 1.2], [1.8, 6.8, 1.9, .3], [4.9, 4.9, 1.7, -.4], [6.3, -1.6, 1.4, .4], [-2.2, 6.6, 1.6, .5]]) { const c = G(e, x * k * 1.06, y + s * .3, z * k * 1.06); O(c, .8, '#fff1e6', 0, 0, 0, 1.3, .7, 1); O(c, .6, '#ffe0d6', .8, -.1, .1, 1.2, .7, 1); O(c, .6, '#fff8f0', -.75, -.05, 0, 1.2, .75, 1); c.scale.setScalar(s); c.userData.dyn = 1; spin.push([c, x * k * 1.06]) } }
  if (t.env === 'palm' || isl) { ring(palm, [[-6.2, -3.4, 1.35], [-6.3, 1.6, 1.1], [-2.4, -6.3, 1.4], [3.8, -6, 1.2]]); palm(e, F + 1.1, F + .9, .95) }
  if (isl) { const b = G(e, F - 2.6, 0, F + 1.7, .7); B(b, 1.3, .12, .5, '#fff', 0, .22, 0, .05); B(b, .5, .1, .5, '#fff', -.7, .42, 0, .05).rotation.z = -.6; C(b, .03, .03, 1.8, '#fff', .2, 0, -.6); C(b, .03, 1.05, .45, '#ff6b4a', .2, 1.65, -.6, 10) }
  bake(room); for (const [o, , q] of spin) if (q !== 'rot') bake(Object.assign(o, { userData: {} }));
  const R = document.documentElement.style; R.setProperty('--sky1', t.bg[0]); R.setProperty('--sky2', t.bg[1]); R.setProperty('--gr', t.gr);
  stat = {}; tiers = {}; home = h; tl = -1; carI = -2; carG = null; for (const q of [mate, hero]) { q.pos.set(q === hero ? .1 : -.8, .03, .7); if (h > 2) q.pos.set(q === hero ? 1.75 : -1.5, .03, 1.75); Object.assign(q.W, { path: [], until: 0, act: 'idle', at: null, room: null }) }
}
const plankMat = new T.MeshBasicMaterial({ color: '#3a1a08', transparent: true, opacity: .16 }), skyMat = new T.MeshBasicMaterial({ color: '#aee6ff' }), ghostMat = new T.MeshLambertMaterial({ color: '#fff', transparent: true, opacity: .32, depthWrite: false });
const pops = [];
const h0 = x => home > 6 ? RW - .9 : x;
export function sync(S, SK, show) {
  if (home !== S.home) build(S.home);
  for (const s of SK) {
    const t = S.home >= s.home ? tier(S.lv[s.id]) : -1; if (tiers[s.id] === t) continue; const was = tiers[s.id]; tiers[s.id] = t; if (stat[s.id]) drop(stat[s.id]); if (t < 0) continue;
    const d = ST[s.id], q = SP(s.id), g = stat[s.id] = G(room, q.x, .03, q.z); d.f(g, Math.max(1, t)); if (t) bake(g); else g.traverse(m => { if (m.isMesh) { m.material = ghostMat; m.castShadow = false } });
    if (show) { g.scale.setScalar(.001); pops.push([g, -.7 - SK.indexOf(s) * .42]) } else if (was !== undefined) pops.push([g, 0]);
  }
  const n = S.fund ? Math.min(7, 1 + Math.floor((S.fund.top - 1) / 3)) : 0;
  if (n !== tl) { const first = tl < 0; tl = n; tower = null; const old = room.getObjectByName('fund'); if (old) drop(old); if (n) { // здание фонда растёт вместе с ним
    const g = tower = G(room, h0(3.7), -UNDER[home], RW + 2.1); g.name = 'fund'; B(g, 1.9, .16, 1.7, '#fff4e2', 0, 0, 0, .04); for (let i = 0; i < n; i++) { const w = 1.45 - (i > 4 ? .3 : 0), y = .16 + i * .42; B(g, w, .42, w * .86, i % 2 ? '#155e52' : '#1a7365', 0, y, 0, .02); for (let k = 0; k < 4; k++) { B(g, w / 4 - .1, .24, .02, (i * 3 + k) % 4 ? '#ffe7ad' : '#8fdcb8', -w / 2 + (k + .5) * w / 4, y + .1, w * .43, 0, 1); B(g, .02, .24, w * .86 / 4 - .1, (i + k * 3) % 4 ? '#ffe7ad' : '#8fdcb8', w / 2, y + .1, (k - 1.5) * w * .86 / 4, 0, 1) } }
    const y = .16 + n * .42; B(g, .9, .08, .75, '#ffd23f', 0, y, 0, .02); for (let i = 0; i < 3; i++) B(g, .14, .16 + i * .13, .14, '#ffd23f', -.24 + i * .24, y + .08, 0, .02); bake(g); if (!first) pops.push([g, 0]) } }
  if (S.car !== undefined && carI !== S.car) { if (carG) drop(carG); carG = null; const first = carI === -2; carI = S.car; if (S.car >= 0) { carG = G(room, RW + 1.65, -UNDER[home] + (home > 4 ? .04 : 0), home > 7 ? -2.2 : 1); if (home === 6) { carG.position.y = -.4; B(carG, 3.1, .3, 3.6, '#ffd23f', 0, -.3, 0, .05); B(carG, 2.9, .05, 3.4, '#5a4a5e', 0, 0, 0, .02) } carBy(carG, home === 6 ? .05 : 0, S.car); bake(carG); if (!first) pops.push([carG, 0]) } }
  if (!!S.love !== mate.on) { mate.on = !!S.love; mate.me.visible = mate.on; use(mate); W.until = 0; W.path = []; pos.set(-1.4, .03, 1.5); W.room = null; W.at = null; use(hero) }
  if (S.look) dress(S);
}

// персонаж
const SKIN = ['#ffd9b8', '#f2b98c', '#c98757', '#8a5434'], HAIR = ['#2b1a18', '#7a4326', '#e0a83f', '#d9482f', '#e9e4dc'];
export const LOOK = { SKIN, HAIR };
const FT = [ // верх, низ, обувь, что поверх
  ['#ff8a5c', '#5b6b8c', '#fff', ''], ['#1ba7b8', '#2b2130', '#ff6b4a', 'stripe'], ['#fff4e2', '#3d5a99', '#c98757', 'jacket:#2f8f83'], ['#ffd23f', '#2b2130', '#fff', 'hood'],
  ['#fff', '#33405e', '#5a3426', 'jacket:#46557a'], ['#fff', '#2b2130', '#1a1420', 'jacket:#2b2130:tie:#e23c3c'], ['#2b2130', '#fffaf0', '#fff', 'jacket:#fffaf0'], ['#1a1420', '#1a1420', '#ffd23f', 'jacket:#241a2b:tie:#ffd23f']
];
const rig = () => { const me = new T.Group(); me.rotation.order = 'YXZ'; me.scale.setScalar(1.12); sc.add(me); return { me, J: {}, cur: { ...P0 }, pos: new T.Vector3(.1, .03, .7), W: { path: [], act: 'idle', at: null, until: 0, y: 0, ry: .8, auto: true, end: null, yay: 0, key: '', hop: 0 } } };
let me, J, cur, pos, W; const use = r => ({ me, J, cur, pos, W } = r);
function dress(S) {
  const L = S.look, fitn = Math.min(1, S.lv.body / 120), k = [L.g, L.skin, L.hair, L.hc, S.fit, Math.round(fitn * 8), JSON.stringify(S.wear || {})].join(); if (k === W.key) return; W.key = k; me.clear();
  const sk = SKIN[L.skin], hr = HAIR[L.hc], [top, pant, shoe, ex] = FT[S.fit], f = L.g, sh = (f ? .3 : .33) + fitn * (f ? .05 : .13), ar = .075 + fitn * (f ? .02 : .05), jk = ex.startsWith('jacket') ? ex.split(':') : null, out = jk ? jk[1] : top;
  const hip = J.hip = G(me, 0, .62, 0), tor = J.tor = G(hip, 0, 0, 0);
  B(hip, .4, .2, .27, pant, 0, -.1, 0, .09); B(tor, sh * 1.45, .34, .3 + fitn * .05, out, 0, .3, 0, .13); B(tor, f ? .34 : .4 + (1 - fitn) * .05, .36, .27 + (1 - fitn) * .05, out, 0, .03, 0, .11);
  if (jk) { B(tor, .15, .5, .02, top, 0, .1, .155 + fitn * .02, .008); if (jk[2]) B(tor, .06, .4, .02, jk[3], 0, .16, .17 + fitn * .02, .008) } if (ex === 'stripe') for (const s of [-1, 1]) B(tor, .04, .5, .02, '#fff', s * .13, .08, .15, .008); if (ex === 'hood') B(tor, .4, .14, .2, '#e8b422', 0, .55, -.12, .07);
  C(tor, .075, .085, .14, sk, 0, .6, 0); const hd = J.head = G(tor, 0, .72, 0); B(hd, .5, .48, .46, sk, 0, -.03, 0, .18);
  for (const s of [-1, 1]) { O(hd, .036, '#2b1a18', s * .115, .2, .222, 1, 1.35, .5); O(hd, .05, sk, s * .255, .19, 0, .6, 1, 1); O(hd, .04, '#ff9c86', s * .165, .115, .212, 1.2, .7, .3).castShadow = false; B(hd, .09, .022, .02, hr, s * .115, .275, .222, .005) } const mo = B(hd, .1, .022, .02, '#b3473c', 0, .075, .226, .008); mo.castShadow = false;
  const hh = ['melon', 'aqua'].includes(S.wear?.head) ? 0 : L.hair; if (hh < 4) { B(hd, .54, .2, .5, hr, 0, .32, -.01, .09); B(hd, .54, .36, .16, hr, 0, .1, -.19, .07); for (const s of [-1, 1]) B(hd, .06, .2, .28, hr, s * .25, .21, -.08, .025) }
  if (hh === 1) { B(hd, .4, .14, .3, hr, .06, .46, .06, .06).rotation.z = -.15 } if (hh === 2) { B(hd, .58, .62, .2, hr, 0, -.26, -.2, .09); for (const s of [-1, 1]) B(hd, .1, .5, .2, hr, s * .27, -.18, -.08, .045) } if (hh === 3) { O(hd, .16, hr, 0, .52, -.14); Tor(hd, .1, .03, '#ff6b4a', 0, .46, -.12).rotation.x = PI / 2 } if (hh === 4) { B(hd, .52, .1, .48, hr, 0, .37, 0, .045) }
  for (const s of [-1, 1]) {
    const n = s < 0 ? 'L' : 'R', a = J['a' + n] = G(tor, s * (sh * .72 + ar * .75), .56, 0); O(a, ar * 1.25, out, 0, 0, 0); C(a, ar, ar * .88, .27, out, 0, -.27, 0, 12); const e = J['e' + n] = G(a, 0, -.28, 0); C(e, jk ? ar * .85 : ar * .8, ar * .68, .22, jk ? out : sk, 0, -.22, 0, 12); O(e, ar * .95, sk, 0, -.27, 0);
    const l = J['l' + n] = G(hip, s * .115, 0, 0); C(l, .105 + fitn * .02, .09, .3, pant, 0, -.3, 0, 12); const q = J['k' + n] = G(l, 0, -.3, 0); C(q, .088, .075, .26, pant, 0, -.26, 0, 12); B(q, .16, .12, .3, shoe, 0, -.33, .055, .05)
  }
  wear(S.wear || {}, sk, sh, ar);
  J.bar = weights(G(tor, 0, 0, 0), 0, 2, .5); J.book = G(tor, 0, .22, .4); B(J.book, .34, .03, .26, '#3d8bfd', 0, 0, 0, .008); B(J.book, .3, .035, .23, '#fff', 0, .012, 0, .005); J.book.rotation.x = .7; J.ph = G(J.eR, 0, -.32, .05); B(J.ph, .1, .2, .03, '#241a2b', 0, 0, 0, .01); J.pan = G(J.eR, 0, -.3, .06); C(J.pan, .17, .13, .06, '#2b2130', 0, 0, .28); const hnd = B(J.pan, .04, .04, .28, '#2b2130', 0, .01, .08, .01);
}
// вещи из магазина бреда
function wear(X, sk, sh, ar) {
  const hd = J.head, t = J.tor, w = X.head, b = X.body, f = X.face, k = X.back, both = fn => { for (const s of [-1, 1]) fn(s, s < 0 ? 'L' : 'R') };
  if (w === 'pan') { C(hd, .31, .29, .3, '#8d99a6', 0, .3, 0, 22); C(hd, .33, .33, .04, '#b8c2cc', 0, .3, 0, 22); B(hd, .5, .07, .08, '#2b2130', .52, .42, 0, .03); O(hd, .05, '#2b2130', 0, .63, 0) }
  if (w === 'cone') { B(hd, .62, .06, .62, '#ff6b2e', 0, .42, 0, .03); C(hd, .05, .24, .68, '#ff6b2e', 0, .46, 0, 20); C(hd, .125, .175, .16, '#fff', 0, .72, 0, 20) }
  if (w === 'melon') { O(hd, .37, '#2f9e4f', 0, .3, 0, 1, .82, 1); for (let i = 0; i < 6; i++) { const m = O(hd, .375, '#176b33', 0, .3, 0, .13, .83, 1.005); m.rotation.y = i * PI / 6 } C(hd, .02, .03, .13, '#7a4a34', 0, .58, 0) }
  if (w === 'fish') { const g = G(hd, 0, .56, 0, .25); O(g, .24, '#3d8bfd', 0, 0, 0, 1.75, .75, .6); O(g, .17, '#bfe0ff', 0, -.05, .03, 1.8, .6, .7); const q = B(g, .2, .36, .06, '#ff8a3d', -.48, -.18, 0, .03); q.rotation.z = .2; for (const s of [-1, 1]) { O(g, .055, '#fff', .28, .05, s * .11); O(g, .03, '#1a1420', .31, .06, s * .15) } B(g, .2, .14, .05, '#ff8a3d', 0, .13, 0, .02) }
  if (w === 'nest') { Tor(hd, .27, .09, '#8a5a34', 0, .44, 0).rotation.x = PI / 2; Tor(hd, .22, .08, '#b07a48', 0, .38, 0).rotation.x = PI / 2; for (let i = 0; i < 3; i++) O(hd, .1, ['#fff', '#bfe8e4', '#ffe9b8'][i], Math.cos(i * 2.1) * .1, .5, Math.sin(i * 2.1) * .1, 1, 1.3, 1); O(hd, .1, '#ffd23f', .28, .62, .05); C(hd, .001, .04, .1, '#ff8a3d', .38, .58, .05, 8).rotation.z = -PI / 2 }
  if (w === 'horns') { B(hd, .56, .1, .5, '#7a2f26', 0, .36, 0, .04); both(s => { const a = C(hd, .075, .1, .26, '#fff4e2', s * .34, .3, 0, 12); a.rotation.z = -s * 1.15; const c = C(hd, .005, .075, .32, '#fff4e2', s * .5, .42, 0, 12); c.rotation.z = -s * .15; c.position.y = .6 }); Tor(hd, .06, .016, '#ffd23f', 0, .06, .25) }
  if (w === 'aqua') { const m = O(hd, .47, '#7fdcf0', 0, .2, 0); m.material = glassMat; m.castShadow = false; Tor(hd, .3, .035, '#fff', 0, .56, 0).rotation.x = PI / 2; O(hd, .07, '#ff7a2f', .33, .3, .16, 1.5, .9, .5); B(hd, .06, .1, .02, '#ffd23f', .22, .25, .16, .01); O(hd, .05, '#46b877', -.33, .02, .1, .6, 2, .6); Tor(hd, .3, .05, '#2b2130', 0, -.17, 0).rotation.x = PI / 2 }
  if (f === 'nose') O(hd, .085, '#f23b3b', 0, .13, .26); if (f === 'stache') both(s => { const m = O(hd, .1, '#5a3118', s * .15, .085, .26, 1.7, .62, .6); m.rotation.z = -s * .2; O(hd, .06, '#5a3118', s * .37, .14, .24, 1.3, .8, .7).rotation.z = s * .7; O(hd, .035, '#5a3118', s * .44, .21, .23) });
  if (f === 'avo') { both(s => { O(hd, .12, '#2f7a3d', s * .13, .2, .22, 1, 1.25, .45); O(hd, .1, '#d6ea7c', s * .13, .2, .245, 1, 1.25, .45); O(hd, .05, '#8a4f2a', s * .13, .18, .28) }); B(hd, .08, .03, .03, '#2f7a3d', 0, .22, .26, .01) }
  if (b === 'duck') { const r = Tor(t, .4, .15, '#ffd23f', 0, .02, 0); r.rotation.x = PI / 2; O(t, .17, '#ffd23f', 0, .32, .46); O(t, .11, '#ffd23f', 0, .18, .46, 1, 1.4, 1); B(t, .14, .05, .14, '#ff8a3d', 0, .27, .62, .02); both(s => O(t, .025, '#1a1420', s * .08, .37, .6)); O(t, .1, '#ffe27a', 0, .12, -.52, .8, 1, 1) }
  if (b === 'toast') { B(t, .74, .62, .5, '#dfe5ea', 0, .02, 0, .12); B(t, .76, .06, .52, '#2b2130', 0, -.02, 0, .02); both(s => { const q = B(t, .22, .24, .08, '#d99a4e', s * .24, .55, -.12, .03); B(t, .16, .18, .09, '#f3cf94', s * .24, .58, -.12, .02) }); B(t, .05, .3, .03, '#2b2130', .25, .2, .25, .01); B(t, .13, .06, .08, '#e23c3c', .25, .4, .27, .02); O(t, .05, '#e23c3c', -.2, .2, .25, 1, 1, .4) }
  if (b === 'cactus') { O(t, .4, '#2f9e5a', 0, .27, 0, 1, 1.22, .85); for (let i = 0; i < 22; i++) { const a = i * 2.4, y = -.1 + i * .035; C(t, .002, .014, .1, '#fff4e2', Math.cos(a) * .39 * Math.cos((y - .27) * 1.6), y + .02, Math.sin(a) * .33 * Math.cos((y - .27) * 1.6), 5).rotation.set(Math.sin(a) * 1.4, 0, -Math.cos(a) * 1.4) } both((s, n) => { O(J['e' + n], .13, '#2f9e5a', 0, -.1, 0, 1, 1.5, 1) }); const h = w ? 0 : 1; if (h) { O(hd, .1, '#e0499a', .12, .56, 0); for (let i = 0; i < 5; i++) O(hd, .07, '#ff8ac4', .12 + Math.cos(i * 1.26) * .11, .56, Math.sin(i * 1.26) * .11) } }
  if (b === 'banana') { O(t, .4, '#ffd93b', 0, .22, -.03, .98, 1.35, .8); O(t, .33, '#ffe98a', 0, .2, .07, .8, 1.3, .8); const h = G(t, 0, .7, -.16); O(h, .34, '#ffd93b', 0, .2, -.04, 1.02, 1.35, .72); O(h, .2, '#ffd93b', 0, .62, .04, .8, 1.3, .8).rotation.x = .35; C(h, .05, .07, .2, '#7a5a1a', 0, .78, .13, 10).rotation.x = .5; O(t, .13, '#7a5a1a', 0, -.3, 0, 1, .5, 1) }
  if (X.feet === 'flip') both((s, n) => { const q = B(J['k' + n], .26, .05, .62, '#12a8d8', s * .03, -.34, .24, .025); for (const x of [-.07, .07]) B(J['k' + n], .025, .03, .5, '#0b7fa6', s * .03 + x, -.3, .28, .01) }); if (X.feet === 'bread') both((s, n) => { const q = J['k' + n]; O(q, .15, '#d08a3e', 0, -.25, .09, .95, .85, 1.75); for (let i = 0; i < 3; i++) B(q, .16, .02, .035, '#f6d9a2', 0, -.135 - Math.abs(i - 1) * .012, -.02 + i * .11, .008) });
  if (X.hand) both((s, n) => { const e = J['e' + n]; if (X.hand === 'mitt') { O(e, .15, '#f2432f', 0, -.32, 0, 1, 1.1, .7); for (const d of [-1, 1]) { const q = O(e, .1, '#f2432f', d * .09, -.5, 0, .7, 1.6, .7); q.rotation.z = d * .35 } } else { const q = add(e, new T.Mesh(geos.dia ??= new T.OctahedronGeometry(.18), diaMat), 0, -.32, 0); q.scale.set(1, 1.2, 1); for (const d of [-1, 1]) add(e, new T.Mesh(geos.dia2 ??= new T.OctahedronGeometry(.08), diaMat), d * .12, -.42, .04) } });
  if (k === 'wing') both(s => { const g = G(t, s * .14, .32, -.2); for (let i = 0; i < 4; i++) { const q = O(g, .2, i % 2 ? '#fff' : '#ffe9cf', s * (.2 + i * .13), .1 - i * .06, -.03 * i, .5, 1.45 - i * .2, .3); q.rotation.z = -s * (.5 + i * .22) } }); if (k === 'shell') { const g = G(t, 0, .25, -.38); O(g, .38, '#c9854a', 0, 0, 0, .75, 1, 1); both(s => { Tor(g, .24, .05, '#8a4f2a', s * .2, 0, 0).rotation.y = PI / 2; Tor(g, .11, .05, '#8a4f2a', s * .27, 0, 0).rotation.y = PI / 2 }) }
  if (k === 'jet') { both(s => { C(t, .12, .12, .55, '#e23c3c', s * .15, -.02, -.3, 16); O(t, .12, '#e23c3c', s * .15, .53, -.3); C(t, .06, .1, .1, '#2b2130', s * .15, -.12, -.3, 12); C(t, .09, .005, .3, '#ffb52e', s * .15, -.42, -.3, 10, 1); C(t, .05, .003, .2, '#fff4c9', s * .15, -.31, -.3, 10, 1) }); B(t, .42, .08, .06, '#2b2130', 0, .25, -.2, .02) }
  if (k === 'ufo') { const g = G(t, .1, 1.62, -.35); O(g, .42, '#b7c3cf', 0, 0, 0, 1.25, .3, 1.25); const m = O(g, .24, '#8ff0c0', 0, .1, 0, 1, .95, 1); m.material = glassMat; O(g, .11, '#46c46a', 0, .15, 0, 1, 1.2, 1); for (let i = 0; i < 8; i++) O(g, .04, i % 2 ? '#ffd23f' : '#ff5aa8', Math.cos(i * PI / 4) * .46, -.03, Math.sin(i * PI / 4) * .46, 1, 1, 1, 1) }
}
const glassMat = new T.MeshLambertMaterial({ color: '#9fe8f7', transparent: true, opacity: .38, depthWrite: false }), diaMat = new T.MeshPhongMaterial({ color: '#8fe9ff', emissive: '#2b8fc0', specular: '#ffffff', shininess: 90, flatShading: true });
const P0 = { hy: .62, tx: 0, ty: 0, hx: 0, hz: 0, aLx: 0, aRx: 0, aLz: -.09, aRz: .09, eLx: -.15, eRx: -.15, lLx: 0, lRx: 0, kLx: 0, kRx: 0, lLz: 0, lRz: 0, by: 0 };
const hero = rig(), mate = rig(); mate.on = false; mate.me.visible = false; use(mate);
// девушка: свой образ, живёт в доме после переезда к герою
export const FOLK = { L: null, P: { look: { g: 0, skin: 0, hair: 4, hc: 4 }, fit: 2, lv: { body: 0 }, wear: { face: 'stache' } }, G: { look: { g: 0, skin: 1, hair: 1, hc: 0 }, fit: 5, lv: { body: 70 }, wear: {} } };
export const LERA = { look: { g: 1, skin: 0, hair: 2, hc: 1 }, fit: 3, lv: { body: 10, style: 0 }, wear: {} };
setTimeout(() => { use(mate); dress(LERA); use(hero) });
use(hero);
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
const mid = new T.Vector3(.1, .03, .5);
// выход из комнаты: внутри у двери, коридор, перекрёсток
function way(id) { const [cx, cz] = mids(id), [i, j] = PLAN[id], c = CELL[home] / 2, o = COR[home] / 2, v = (x, z) => new T.Vector3(x, .03, z), q = c + o; if (i !== 1) { const s = i ? -1 : 1, z = cz + (j === 0 ? c - .7 : j === 1 ? c - .7 : -c + .7), x = cx + s * c; const w = [v(x - s * .45, z), v(x + s * o, z)]; if (j !== 1) w.push(v(-s * q, j ? q : -q)); return w } const s = j ? -1 : 1, x = c - .75; return [v(x, cz + s * (c - .4)), v(x, cz + s * q)] }
const around = (a, b) => { if (home < 7) return []; const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, -(a.x * dx + a.z * dz) / L)), px = a.x + dx * t, pz = a.z + dz * t, d = Math.hypot(px, pz); if (d > 1.5) return []; const k = 1.75 / Math.max(.01, d); return [d < .05 ? new T.Vector3(-dz / Math.sqrt(L) * 1.75, .03, dx / Math.sqrt(L) * 1.75) : new T.Vector3(px * k, .03, pz * k)] };
function route(from, id, to) { if (home < 3) return pos.distanceTo(to) < .3 ? [to] : pos.distanceTo(mid) > 1.3 && to.distanceTo(mid) > 1.3 ? [mid.clone(), to] : [to]; if (from === id) return [to]; const A = from ? way(from) : [], Z = way(id).reverse(), a = A.at(-1) || pos; return [...A, ...around(a, Z[0]), ...Z, to] }
const ang = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k };
let time = 0;
export function goTo(id, sec, end) { const a = SP(id), to = new T.Vector3(a.ax, .03, a.az); W.path = route(W.room, id, to); W.room = id; W.next = { id, sec, end }; W.act = 'walk'; W.y = 0; if (end) W.auto = false }
export const busy = () => !W.auto;
export function yay() { W.yay = time + 1.3 }
const open = () => Object.keys(tiers).filter(k => tiers[k] > 0);
function walk(dt) {
  if (W.stand && W.auto) { W.act = 'idle'; W.ry = PI / 4 + Math.sin(time * .9) * .45; W.y = 0; W.until = time + .4; return }
  if (W.path.length) {
    const p = W.path[0], d = Math.hypot(p.x - pos.x, p.z - pos.z), v = (W.auto ? 1.5 : 3) * dt;
    if (d <= v) { pos.copy(p); W.path.shift(); if (!W.path.length) { const n = W.next, a = ST[n.id].a; W.act = ST[n.id].pose; W.ry = a[2]; W.y = a[3] || 0; W.at = n.id; W.until = time + n.sec; W.end = n.end } } else { pos.x += (p.x - pos.x) / d * v; pos.z += (p.z - pos.z) / d * v; W.ry = Math.atan2(p.x - pos.x, p.z - pos.z) }
  } else if (time > W.until) { const e = W.end; W.end = null; W.auto = true; if (e) { W.until = time + 1.4; e() } else { const o = open().filter(k => k !== hero.W.at && k !== mate.W.at && k !== hero.W.next?.id); if (o.length) goTo(o[Math.floor(Math.random() * o.length)], 9 + Math.random() * 9); else { W.act = open()[0] ? ST[open()[0]].pose : 'idle'; W.until = time + 6 } } }
}
function animate(dt) {
  if (!J.hip) return; const y = W.yay > time && W.act !== 'sleep' && W.act !== 'desk' && W.act !== 'zen' && W.act !== 'call'; const o = POSE[y ? 'yay' : W.act](time), k = Math.min(1, dt * 11);
  for (const n in P0) cur[n] = n === 'by' ? (o.by ?? 0) : lerp(cur[n], o[n] ?? P0[n], W.act === 'walk' || W.act === 'lift' ? Math.min(1, dt * 20) : k);
  W.hop = lerp(W.hop, W.path.length ? 0 : W.y, Math.min(1, dt * 7)); me.position.set(pos.x, pos.y + W.hop, pos.z); me.rotation.y = ang(me.rotation.y, W.ry, Math.min(1, dt * 9)); me.rotation.x = lerp(me.rotation.x, W.act === 'sleep' ? -PI / 2 : 0, Math.min(1, dt * 7));
  J.hip.position.y = cur.hy; J.tor.rotation.set(cur.tx, cur.ty, 0); J.head.rotation.set(cur.hx, 0, cur.hz); for (const s of ['L', 'R']) { J['a' + s].rotation.set(cur['a' + s + 'x'], 0, cur['a' + s + 'z']); J['e' + s].rotation.x = cur['e' + s + 'x']; J['l' + s].rotation.set(cur['l' + s + 'x'], 0, cur['l' + s + 'z']); J['k' + s].rotation.x = cur['k' + s + 'x'] }
  J.bar.visible = !!o.bar; J.book.visible = !!o.book; J.ph.visible = !!o.ph; J.pan.visible = !!o.pan; if (o.bar) J.bar.position.set(0, cur.by, .2);
}

export const kit = { route: (a, b) => { const p = pos.clone(), A = SP(a), Z = SP(b); pos.set(A.ax, .03, A.az); const r = [pos.clone(), ...route(a, b, new T.Vector3(Z.ax, .03, Z.az))].map(v => [v.x, v.z]); pos.copy(p); return { r, c: CELL[home], o: COR[home], w: RW } }, G, B, C, O, Tor, tree, palm, yacht, bake, drop, sc, T, M, spin: () => spin };
// карта города вместо дома
let town = null; const TV = { x: 0, z: 0, k: 1 };
export const townAt = () => [TV.x, TV.z];
export function setTown(t, keep) { if (town) drop(town.g); town = t; room.visible = !t; me.visible = !t; mate.me.visible = !t && mate.on; if (t) { sc.add(t.g); if (!keep) { TV.x = t.x; TV.z = t.z; TV.k = 1; V.first = true } } else V.first = true; sun.shadow.camera.left = sun.shadow.camera.bottom = t ? -30 : -13; sun.shadow.camera.right = sun.shadow.camera.top = t ? 30 : 13; sun.shadow.camera.far = t ? 90 : 46; sun.shadow.camera.updateProjectionMatrix() }
export const spot = (x, y, z) => proj(x, y, z);
export function townHit(x, y) { ray.setFromCamera(new T.Vector2(x / cw * 2 - 1, 1 - y / ch * 2), cam); const h = ray.intersectObject(town.g, true)[0]; return h ? [h.point.x, h.point.z] : null }
export const townGo = (x, z) => { TV.x = x; TV.z = z };
// камера: дом вписан в свободное место между верхней панелью и открытой шторкой
const view = { x: 0, y: 0, w: 1, h: 1 }, tgt = new T.Vector3(0, .6, 0), V = { px: 40, x: 0, y: .6, z: 0, cx: 0, cy: 0, zoom: 1, dx: 0, dz: 0, f: null, first: true };
export function setView(x, y, w, h) { Object.assign(view, { x, y, w, h }) }
export function focus(id) { V.f = id; if (id === 'me') { if (W.auto) { W.path = W.path.slice(-1); if (W.path[0] && home > 2 && W.act === 'walk') { pos.copy(W.path[0]) } W.path = []; W.y = 0; W.at = null } } else if (W.stand) W.until = 0; W.stand = id === 'me' }
export function pan(dx, dy) { if (town) { const k = 1 / V.px / Math.SQRT2; TV.x = Math.max(-town.r, Math.min(town.r, TV.x - (dx + dy * 1.7) * k)); TV.z = Math.max(-town.r, Math.min(town.r, TV.z - (-dx + dy * 1.7) * k)); V.x = TV.x; V.z = TV.z; return } const k = 1 / V.px / Math.SQRT2; V.dx -= (dx + dy * 1.7) * k; V.dz -= (-dx + dy * 1.7) * k; const m = RW; V.dx = Math.max(-m, Math.min(m, V.dx)); V.dz = Math.max(-m, Math.min(m, V.dz)) }
export function zoom(k) { if (town) { TV.k = Math.max(.55, Math.min(2, TV.k * k)); return } V.zoom = Math.max(.75, Math.min(2.6, V.zoom * k)) }
let cw = 0, ch = 0, dpr = 0;
const tmp = new T.Vector3();
function camera(dt) {
  const w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1); if (w !== cw || h !== ch || d !== dpr) { cw = w; ch = h; dpr = d; R.setPixelRatio(d); R.setSize(w, h, false); V.first = true }
  let px = Math.min(view.w / Math.min(17.5, Math.max(11.4, RW * 2.83 + .7)), view.h / Math.min(15, Math.max(9.6, RW * 1.75 + 3.6))) * V.zoom, tx = V.dx, ty = home > 6 ? .1 : .3, tz = V.dz; if (V.f === 'me') { px = Math.min(view.w / 3.4, view.h / 3); tx = pos.x; tz = pos.z; ty = 1.15 } else if (V.f) { const q = SP(V.f), s = { p: [q.x, q.z], a: [q.ax, q.az] }; px = Math.min(view.w / 6, view.h / 4.6); tx = lerp(s.p[0], s.a[0], .4); tz = lerp(s.p[1], s.a[1], .4); ty = .85 }
  if (town) { px = Math.max(9.5, Math.min(24, Math.max(w, h * .55) / 34)) * TV.k; tx = TV.x; tz = TV.z; ty = 0; sun.position.set(V.x + 16, 35, V.z + 25); sun.target.position.set(V.x, 0, V.z); sun.target.updateMatrixWorld() } else if (sun.target.position.x || sun.target.position.z || sun.position.y > 20) { sun.position.set(8, 17.6, 12.8); sun.target.position.set(0, 0, 0); sun.target.updateMatrixWorld() }
  const k = V.first ? 1 : Math.min(1, dt * 6); V.first = false; V.px = lerp(V.px, px, k); V.x = lerp(V.x, tx, k); V.y = lerp(V.y, ty, k); V.z = lerp(V.z, tz, k); V.cx = lerp(V.cx, view.x + view.w / 2, k); V.cy = lerp(V.cy, view.y + view.h / 2, k);
  tgt.set(V.x, V.y, V.z); cam.position.copy(tgt).addScaledVector(DIR, 45); cam.lookAt(tgt); cam.left = -V.cx / V.px; cam.right = (w - V.cx) / V.px; cam.top = V.cy / V.px; cam.bottom = -(h - V.cy) / V.px; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
const proj = (x, y, z) => { tmp.set(x, y, z).project(cam); return [(tmp.x + 1) / 2 * cw, (1 - tmp.y) / 2 * ch] };
export const at = id => { const s = SP(id); return proj(s.x, ST[id].h + .25, s.z) };
export const head = () => W.act === 'sleep' ? proj(pos.x - 1.6, 1.7, pos.z) : proj(pos.x, 2.15 + W.hop * .8, pos.z);
const ray = new T.Raycaster();
export function hit(x, y) { ray.setFromCamera(new T.Vector2(x / cw * 2 - 1, 1 - y / ch * 2), cam); let b = null, bd = 1e9; for (const id in stat) { if (!stat[id].parent) continue; const h = ray.intersectObject(stat[id], true)[0]; if (h && h.distance < bd) { bd = h.distance; b = id } } const m = ray.intersectObject(me, true)[0]; if (m && m.distance < bd) return 'me'; const f = tower && ray.intersectObject(tower, true)[0]; return f && f.distance < bd ? 'fund' : b }
export function setNight(n) { hemi.intensity = n ? 1.15 : 1.9; hemi.color.set(n ? '#b9b2f0' : '#ffffff'); sun.intensity = n ? .7 : 2.3; sun.color.set(n ? '#aab4ff' : '#fff0d8'); lamp.intensity = n ? 26 : 0; skyMat.color.set(n ? '#4a4f9c' : '#aee6ff'); document.documentElement.classList.toggle('night', n) }
export function frame(dt, skip) {
  time += dt; if (town) { town.tick(dt, time); camera(dt); R.render(sc, cam); return } if (mate.on) { use(mate); walk(dt); animate(dt); use(hero) } walk(dt); animate(dt); for (let i = pops.length; i--;) { const p = pops[i]; p[1] += dt * 2.4; if (p[1] < 0) continue; const u = Math.min(1, p[1]); p[0].scale.setScalar(u >= 1 ? 1 : 1 + Math.sin(u * PI * 2.5) * .22 * (1 - u) - (1 - u) ** 6 * .6); if (u >= 1) pops.splice(i, 1) }
  for (const [c, x, k] of spin) if (k === 'rot') c.rotation.y = time * 2.2; else if (k === 'bob') { c.position.y = x + Math.sin(time * 1.1) * .06; c.rotation.z = Math.sin(time * .8) * .015 } else c.position.x = x + Math.sin(time * .25 + x) * .3; camera(dt); if (!skip) R.render(sc, cam);
}
export const act = () => W.act;
// только для съёмки картинок: один персонаж или машина без комнаты
export function face(k) { const x = sc.getObjectByName('x'); if (x) sc.remove(x); me.visible = true; dress(k === 'L' ? LERA : FOLK[k]); W.key = ''; thumb(0) }
export function thumb(k) { room.visible = false; mate.me.visible = false; if (k > 99) { me.visible = false; const g = G(sc); g.name = 'x'; sc.getObjectByName('x') !== g && sc.remove(sc.getObjectByName('x')); carBy(g, 0, k - 100); g.position.set(pos.x, .35, pos.z); g.rotation.y = -.25 } else { W.stand = true; time = 0; W.path = []; W.act = 'idle'; W.ry = me.rotation.y = k ? PI * .98 : PI / 4 + .25; animate(0); time = 0 } for (let i = 0; i < 25; i++) camera(.05); R.render(sc, cam) }
