// Студийная сцена: автосалон, примерочная, гонка, бой с двойником, показ.
import { kit } from './scene.js';
import { car, SPEC } from './cars.js';
const { G, B, C, O, Tor, T, actor, tree, bake } = kit, PI = Math.PI, lerp = (a, b, t) => a + (b - a) * t;
const sc = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .1, 120); const hemi = new T.HemisphereLight('#ffffff', '#8a6f86', .7), key = new T.DirectionalLight('#fff3e0', 2.5), rim = new T.DirectionalLight('#a9c8ff', 2.4);
key.position.set(4, 8, 6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.normalBias = .03; key.shadow.radius = 4; Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 26 }); rim.position.set(-6, 5, -5); sc.add(hemi, key, rim, key.target); sc.environment = kit.ENV; sc.environmentIntensity = .7;
let root = null, st = null; const view = { x: 0, y: 0, w: 1, h: 1 };
export const box = (x, y, w, h) => Object.assign(view, { x, y, w: Math.max(40, w), h: Math.max(40, h) });
const clear = () => { if (root) { root.traverse(o => { if (o.userData.own) o.geometry.dispose() }); sc.remove(root) } root = G(sc) };
const aim = (x, y, z, d, h, w) => { const e = Math.max(1.6, w * .62); if (key.shadow.camera.right !== e) { Object.assign(key.shadow.camera, { left: -e, right: e, top: e, bottom: -e }); key.shadow.camera.updateProjectionMatrix(); key.shadow.normalBias = e * .014 } st.at = [x, y, z]; st.d = d; st.h = h; st.w = w };
function bg(a, b) { const s = document.documentElement.style; s.setProperty('--st1', a); s.setProperty('--st2', b) }
// подиум с подсветкой
function podium(r, c, ring) { const p = G(root); C(p, r * 1.5, r * 1.6, .12, c, 0, -.3, 0, 64); C(p, r, r * 1.04, .18, c, 0, -.18, 0, 64); const t = Tor(p, r * 1.01, .025, ring, 0, -.02, 0, 1); t.rotation.x = PI / 2; t.geometry = new T.TorusGeometry(r * 1.01, .025, 8, 80); return p }
export function carShow(i, paint) {
  const keep = st?.m === 'car' ? st.ry : -.7; clear(); st = { m: 'car', ry: keep, vy: 0 }; bg('#8d9bb8', '#3a3b4d'); podium(2.75, '#33343f', '#ffd23f'); const g = car(i, paint); g.scale.multiplyScalar(.98); root.add(g); st.o = g; aim(0, .55, 0, 15, 2.4, SPEC[i].L * 1.12);
  for (let k = 0; k < 5; k++) { const b = B(root, .12, 5, .12, '#5d667f', -6 + k * 3, -.3, -6, .02); B(root, .05, 4.6, .05, '#cfe0ff', -6 + k * 3, -.1, -5.9, .01, 1) } B(root, 15, .1, .3, '#5d667f', 0, 4.7, -6, .02);
}
export function fit(S) { if (st?.m !== 'fit') { clear(); st = { m: 'fit', ry: .35, vy: 0 }; bg('#f0c9b8', '#b98aa0'); podium(1.05, '#f7ebe4', '#d9267d'); st.a = actor(root); st.a.act('idle'); for (const s of [-1, 1]) { const p = G(root, s * 2.2, -.3, -2.2, -s * .3); B(p, 1.5, 3.6, .1, '#fff4ec', 0, 0, 0, .05); for (let k = 0; k < 7; k++) { B(p, .13, 1.1, .3, ['#241a2b', '#c9b79e', '#4c5a46', '#d9267d', '#8fa7b8', '#efe9df', '#d8772f'][(k + (s > 0 ? 3 : 0)) % 7], -.5 + k * .17, 1.35, .26, .04) } B(p, 1.35, .05, .05, '#d9a441', 0, 2.5, .26, .02) } bake(root.children[1]); bake(root.children.at(-1)); aim(0, .94, 0, 11, 2.25, 1.9) } st.a.dress(S) }
export const cheer = () => { if (st?.a) { st.a.act('yay'); st.t0 = 1.3 } };
// гонка: камера сбоку, дорога едет навстречу
export function race(mine, mp, his) {
  clear(); st = { m: 'race', v: 0, x: 0, d: 0, go: 0 }; bg('#ff9d6b', '#7a4a8c'); const rd = G(root); B(rd, 60, .1, 5.2, '#3b3745', 0, -.1, 0, 0); B(rd, 60, .14, .5, '#e9dfe0', 0, -.1, -2.85, 0); B(rd, 60, .14, .5, '#e9dfe0', 0, -.1, 2.85, 0); B(rd, 60, .08, 8, '#6a8f5a', 0, -.12, -7, 0); B(rd, 60, .08, 14, '#6a8f5a', 0, -.12, 10.1, 0); bake(rd);
  st.sl = []; const put = (f, z, n, gap) => { for (let k = 0; k < n; k++) { const g = G(root, (k - n / 2) * gap, 0, z); f(g, k); bake(g); st.sl.push([g, n * gap, 1]) } }; put(g => B(g, 1.5, .02, .12, '#fff4e2', 0, 0, 0, 0), 0, 12, 3); put(g => { C(g, .05, .07, 3.4, '#4a4658'); B(g, 1, .07, .1, '#4a4658', .4, 3.35, 0, .02); O(g, .13, '#ffe7ad', .85, 3.32, 0, 1.4, .6, 1, 1) }, -3.3, 5, 8); put((g, k) => { const h = 3 + (k * 7 % 5); B(g, 3, h, 2, ['#5a3f6e', '#6d4a7d', '#4a3a66'][k % 3], 0, 0, 0, .05); for (let y = 0; y < h - 1; y += .9) for (const x of [-.9, 0, .9]) if ((k + y * 10 + x) % 3 > .7) B(g, .45, .45, .02, '#ffd98a', x, y + .5, 1.01, 0, 1) }, -9.5, 9, 4.4);
  st.a1 = car(mine, mp); st.a2 = car(his); st.a1.position.z = 1.25; st.a2.position.z = -1.25; root.add(st.a1, st.a2); aim(0, .7, 0, 21, 3.6, 8.2);
}
export const raceSet = (v, d) => { st.v = v; st.dl = d };
// двойник: тот же человек, только забил на себя
export function duel(S) {
  clear(); st = { m: 'duel', sh: 0 }; bg('#6d5a9c', '#c96a6a'); podium(2.6, '#4a3a5c', '#ffd23f'); const h = st.a = actor(root), e = st.b = actor(root); h.dress(S); e.dress({ look: { ...S.look, hc: S.look.hc }, fit: 0, lv: { body: 0 }, wear: { top: 'lazy', pant: 'lazy', feet: 'slip', face: 'stub' } }); h.at(-1.15, PI / 2 - .35); e.at(1.15, -PI / 2 + .35); h.act('guard'); e.act('slouch');
  const p = G(root, 2.5, -.18, -1.6, -.5); B(p, 1.9, .45, .9, '#8a7358', 0, 0, 0, .12); B(p, 1.9, .9, .3, '#8a7358', 0, 0, -.4, .12); B(p, .5, .08, .5, '#d9a35a', -.4, .45, .1, .02); O(p, .1, '#e0632c', -.45, .56, .1, 1.3, .5, 1); const q = G(root, -2.6, -.18, -1.5, .5); B(q, 1.3, .06, .4, '#3a2c40', 0, .5, 0, .02); for (const s of [-.5, .5]) B(q, .08, .5, .3, '#3a2c40', s, 0, 0, .02); for (let k = 0; k < 3; k++) { C(q, .16, .16, .1, '#ff6b4a', -.4 + k * .4, .56, 0).rotation.z = 0; O(q, .13, '#2b2130', -.4 + k * .4, .7, 0) } bake(p); bake(q); aim(0, .98, 0, 13, 2.6, 4.5);
}
export function blow(mine) { const a = mine ? st.a : st.b, b = mine ? st.b : st.a; a.act('punch'); b.act('hurt'); st.sh = .35; st.t0 = .55; st.lunge = mine ? 1 : -1 }
export function duelEnd(win) { st.a.act(win ? 'yay' : 'slouch'); st.b.act(win ? 'down' : 'yay'); st.t0 = 0; st.lunge = 0 }
// показ: герой идёт по подиуму
export function show(S) { clear(); st = { m: 'show', t: 0 }; bg('#2b2036', '#a8436e'); B(root, 2.1, .3, 14, '#f4ece8', 0, -.3, -3, .04); for (const s of [-1, 1]) { B(root, .05, .05, 14, '#ff5aa8', s * 1.07, -.04, -3, .01, 1); const k = G(root); for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) { const x = s * (1.9 + j * .8), z = 3 - i * 1.15; B(k, .45, .6, .35, ['#5a4468', '#463554', '#6d4a7d'][(i + j * 2) % 3], x, -.3 + j * .15, z, .12); O(k, .17, ['#e9c3a0', '#c98757', '#8a5434'][(i * 2 + j) % 3], x, .48 + j * .15, z) } bake(k) } st.a = actor(root); st.a.dress(S); st.a.act('strut'); aim(0, 1.0, 0, 12, 2.6, 2.4) }
export const spin = dx => { if (st?.ry !== undefined) { st.ry += dx * .012; st.vy = dx * .3 } };
export const mode = () => st?.m; export const close = () => { if (root) { root.traverse(o => { if (o.userData.own) o.geometry.dispose() }); sc.remove(root); root = null } st = null };
export function tick(dt, W, H, R) {
  if (!st) return false; const t = (st.time = (st.time || 0) + dt);
  if (st.ry !== undefined) { st.vy *= .93; st.idle = (st.idle || 0) + dt; st.ry += st.vy * dt * .4 + (st.m === 'car' ? dt * .28 : 0) } if (st.m === 'car') st.o.rotation.y = st.ry; if (st.t0 > 0 && (st.t0 -= dt) <= 0) { st.lunge = 0; if (st.m === 'duel') { st.a.act('guard'); st.b.act('slouch') } else st.a.act('idle') }
  if (st.m === 'fit') { st.a.at(0, st.ry); st.a.tick(dt) } if (st.m === 'duel') { const L = st.lunge || 0, u = L ? Math.sin(Math.min(1, (.55 - st.t0) / .55) * PI) : 0; st.a.at(-1.15 + (L > 0 ? u * .75 : 0) - (L < 0 ? u * .3 : 0), PI / 2 - .35); st.b.at(1.15 + (L < 0 ? -u * .75 : 0) + (L > 0 ? u * .35 : 0), -PI / 2 + .35); st.a.tick(dt); st.b.tick(dt); st.sh = Math.max(0, st.sh - dt) }
  if (st.m === 'show') { st.t += dt; const u = Math.min(1, st.t / 4); st.a.at(0, 0, lerp(-6.5, 1.1, u)); if (u >= 1 && !st.ps) { st.ps = 1; st.a.act('pose') } st.a.tick(dt) }
  if (st.m === 'race') { st.x += st.v * dt; for (const [g, span] of st.sl) { g.position.x -= st.v * dt; if (g.position.x < -span / 2) g.position.x += span } st.dx = lerp(st.dx || 0, st.dl || 0, Math.min(1, dt * 3)); st.a1.position.x = st.dx / 2; st.a2.position.x = -st.dx / 2; for (const a of [st.a1, st.a2]) { a.position.y = Math.sin(t * 31 + a.position.z) * .004 * Math.min(1, st.v); for (const w of a.userData.wheels) w.rotation.z -= st.v * dt / a.userData.r } }
  const px = Math.min(view.h / st.h, view.w / st.w), d = st.d, fh = H / px; cam.fov = 2 * Math.atan(fh / 2 / d) * 180 / PI; cam.aspect = W / H; const a = st.m === 'race' ? [.14, .2] : st.m === 'show' ? [0, .1] : st.m === 'duel' ? [0, .15] : st.m === 'fit' ? [0, .08] : [0, .17]; const s = st.sh ? (Math.random() - .5) * st.sh * .3 : 0;
  cam.position.set(st.at[0] + Math.sin(a[0]) * Math.cos(a[1]) * d, st.at[1] + Math.sin(a[1]) * d + s, st.at[2] + Math.cos(a[0]) * Math.cos(a[1]) * d); cam.lookAt(st.at[0] + s, st.at[1], st.at[2]); cam.setViewOffset(W, H, W / 2 - (view.x + view.w / 2), H / 2 - (view.y + view.h / 2), W, H); cam.updateProjectionMatrix(); R.render(sc, cam); return true;
}
