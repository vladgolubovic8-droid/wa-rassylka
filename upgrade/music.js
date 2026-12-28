// Музыка: свои файлы с телефона или встроенный бит. Файлы лежат только в этом браузере (IndexedDB)
const st = { on: true, v: .5, id: 0 }; try { Object.assign(st, JSON.parse(localStorage.getItem('upgrade-music'))) } catch (e) { }
const keep = () => { try { localStorage.setItem('upgrade-music', JSON.stringify(st)) } catch (e) { } };
export let list = []; let db = null, au = null, url = '', started = false, now = null, ch = () => { };
const dbo = f => new Promise((ok, no) => { if (!db) return no(); const t = db.transaction('t', 'readwrite'), r = f(t.objectStore('t')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error) });
const ready = new Promise(ok => { try { const r = indexedDB.open('upgrade-music', 1); r.onupgradeneeded = () => r.result.createObjectStore('t', { keyPath: 'id' }); r.onsuccess = () => { db = r.result; dbo(s => s.getAll()).then(l => { list = l }).catch(() => { }).finally(ok) }; r.onerror = r.onblocked = () => ok() } catch (e) { ok() } });
// бит: 74 удара, половинный темп, тёплые аккорды, глубокий бас
let cx, out, tm = 0, step = 0, at = 0, nz; const S16 = 60 / 74 / 4, hz = n => 440 * 2 ** ((n - 69) / 12), CH = [[45, 60, 64, 67, 71], [41, 57, 60, 64, 67], [38, 57, 60, 65, 69], [40, 56, 59, 62, 67]];
const v1 = (ty, f, a, d, g, o = {}) => { const s = cx.createOscillator(), e = cx.createGain(), l = cx.createBiquadFilter(); s.type = ty; s.frequency.setValueAtTime(o.f0 || f, a); if (o.f0) s.frequency.exponentialRampToValueAtTime(f, a + .06); s.detune.value = o.dt || 0; l.type = 'lowpass'; l.frequency.value = o.lp || 9000; e.gain.setValueAtTime(.0001, a); e.gain.exponentialRampToValueAtTime(g, a + (o.at || .005)); e.gain.exponentialRampToValueAtTime(.0001, a + d); s.connect(l).connect(e).connect(out); s.start(a); s.stop(a + d + .02) };
const hit = (a, d, g, f, ty = 'highpass') => { const s = cx.createBufferSource(), e = cx.createGain(), l = cx.createBiquadFilter(); s.buffer = nz; l.type = ty; l.frequency.value = f; e.gain.setValueAtTime(g, a); e.gain.exponentialRampToValueAtTime(.0001, a + d); s.connect(l).connect(e).connect(out); s.start(a, Math.random() * .5, d) };
function note(n, a) { const s = n % 16, b = Math.floor(n / 16), c = CH[b % 4], q = Math.floor(b / 4) % 4;
  if (!s) c.slice(1).forEach((k, i) => { for (const dt of [-7, 6]) v1('triangle', hz(k), a + i * .02, S16 * 15, .035, { at: .5, lp: 700, dt }) });
  if (q && [0, 7, 10].includes(s)) { v1('sine', hz(c[0] - 12), a, s ? .5 : .95, .32, { f0: hz(c[0]) }); if (!s || s === 10) v1('sine', 46, a, .2, .4, { f0: 130 }) }
  if (q && s === 8) { hit(a, .17, .16, 1700, 'bandpass'); hit(a, .1, .06, 5000) }
  if (q > 1 && (s % 2 === 0 || (b % 2 && s > 12))) hit(a, s === 14 ? .14 : .04, s % 4 ? .035 : .055, 8500);
  if ([3, 6, 11, 14].includes(s) && (b + s) % 3) v1('sine', hz(c[1 + (s + b) % 4] + 12), a, .9, .05, { lp: 2400 }) }
function beat(go) { clearInterval(tm); tm = 0; if (!go) { if (out) out.gain.setTargetAtTime(0, cx.currentTime, .08); return } try { cx ??= new (window.AudioContext || window.webkitAudioContext)(); if (cx.state !== 'running') cx.resume(); if (!nz) { nz = cx.createBuffer(1, cx.sampleRate, cx.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 } if (out) out.disconnect(); out = cx.createGain(); out.gain.value = st.v; out.connect(cx.destination); at = cx.currentTime + .1; tm = setInterval(() => { if (at < cx.currentTime - 1) at = cx.currentTime + .05; while (at < cx.currentTime + .35) { note(step, at + (step % 2 ? S16 * .14 : 0)); step++; at += S16 } }, 100) } catch (e) { } }
export function play(id) { stop(); if (!st.on) return ch(); now = list.find(t => t.id === (id ?? st.id)) || list[0] || null; if (!now) { beat(true); return ch() }
  st.id = now.id; keep(); au ??= new Audio(); au.onended = () => next(); au.onerror = () => { if (!url) return; const l = list.filter(t => !t.bad); if (now) now.bad = true; l.length > 1 ? next() : (now = null, beat(true), ch(true)) }; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(now.f); au.src = url; au.volume = st.v; au.play().catch(() => { started = false }); ch() }
export function next() { const l = list.filter(t => !t.bad), i = l.indexOf(now); if (l.length) play(l[(i + 1) % l.length].id) }
export function stop() { beat(false); au?.pause() }
export const info = () => ({ ...st, now: now?.id, beat: !!tm, playing: !!tm || !!(au && !au.paused) });
export function toggle() { st.on = !st.on; keep(); started = true; play() }
export function vol(v) { st.v = v; keep(); if (au) au.volume = v; if (tm) out.gain.value = v }
export async function add(files) { let n = 0, first = 0, mem = false; for (const f of files) { if (!/^audio\/|^video\/mp4/.test(f.type) && !/\.(mp3|m4a|aac|wav|ogg|flac)$/i.test(f.name)) continue; const t = { id: Date.now() + n, n: f.name.replace(/\.\w+$/, ''), f }; try { await dbo(s => s.put(t)) } catch (e) { mem = true } list.push(t); first ||= t.id; n++ } if (n) { st.on = true; keep(); started = true; play(first) } return { n, mem } }
export async function del(id) { list = list.filter(t => t.id !== id); try { await dbo(s => s.delete(id)) } catch (e) { } if (now?.id === id) play(); else ch() }
export const onChange = f => { ch = f };
// браузер разрешает звук только после первого касания
const first = () => ready.then(() => { if (!started && st.on) { started = true; play() } }); for (const e of ['pointerup', 'touchend', 'keydown']) document.addEventListener(e, () => { if (!started) { cx ??= new (window.AudioContext || window.webkitAudioContext)(); cx.resume(); first() } });
document.addEventListener('visibilitychange', () => { if (!started || !st.on) return; if (document.hidden) stop(); else if (now) au.play().catch(() => { started = false }); else beat(true) });
