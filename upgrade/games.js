// Мини-игры. Каждая сообщает результат от 0 до 1.
import { ic } from './icons.js';
const rnd = (a, b) => a + Math.random() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1)), one = a => a[ri(0, a.length - 1)], shuf = a => a.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const dots = (n, res) => `<div class="dots">${Array.from({ length: n }, (_, i) => `<i class="${i < res.length ? (res[i] ? 'y' : 'n') : i === res.length ? 'c' : ''}"></i>`).join('')}</div>`;

export function gym(box, end, snd) {
  let res = [], raf, x = 0, d = 1, w, c, sp, lock = false, last = 0; const N = 5;
  const next = () => { w = .27 - res.length * .032; c = rnd(.22, .78); sp = .75 + res.length * .16; x = 0; d = 1; lock = false; box.innerHTML = `<h2>Подход: ${res.length + 1} из ${N}</h2><p>Нажми «Жми», когда полоска в зелёной зоне.</p>${dots(N, res)}<div class="gym"><i style="left:${(c - w / 2) * 100}%;width:${w * 100}%"></i><i style="left:${(c - w / 6) * 100}%;width:${w / 3 * 100}%"></i><b></b></div><button class="btn w" id="hit">Жми</button>`; box.querySelector('#hit').onpointerdown = hit; box.querySelector('#hit').onclick = e => { if (!e.detail) hit() } };
  const hit = () => { if (lock) return; lock = true; const ok = Math.abs(x - c) <= w / 2 + .01; res.push(ok); snd(ok ? 'ok' : 'no'); box.querySelector('.dots').outerHTML = dots(N, res); setTimeout(() => { if (res.length < N) next(); else { cancelAnimationFrame(raf); end(res.filter(Boolean).length / N, `Чистых повторов: ${res.filter(Boolean).length} из ${N}`) } }, 480) };
  const loop = t => { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!lock) { x += d * sp * dt; if (x > 1) { x = 1; d = -1 } if (x < 0) { x = 0; d = 1 } const b = box.querySelector('.gym b'); if (b) b.style.left = x * 100 + '%' } raf = requestAnimationFrame(loop) };
  next(); raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
}

const f = x => (Math.round(x * 100) / 100).toLocaleString('ru-RU');
const near = (a, ks) => { const o = [a]; for (const k of shuf(ks)) { const v = Math.round(a * k * 100) / 100; if (o.length < 3 && !o.includes(v)) o.push(v) } return shuf(o) };
const QZ = [
  () => { const d = ri(1, 20) * 500, r = one([1, 2, 3]); return [`Депозит $${f(d)}, риск на сделку ${r}%. Сколько можно потерять?`, d * r / 100, '$', [2, .5, 1.5, 3]] },
  () => { const s = one([1, 2, 2.5, 4, 5]), r = ri(1, 8) * 50; return [`Риск $${r}, стоп ${f(s)}% от цены входа. Какой объём позиции?`, r / s * 100, '$', [.1, 2, .5, 1.25]] },
  () => { const r = ri(1, 9) * 20, k = one([2, 3, 4]); return [`Риск $${r}, соотношение 1 к ${k}. Какая прибыль на тейке?`, r * k, '$', [.5, 1.5, 2, .75]] },
  () => { const a = ri(4, 30) * 10, p = one([5, 10, 20, 25]); return [`Цена была ${a}, выросла на ${p}%. Сколько стала?`, a * (1 + p / 100), '', [.95, 1.05, 1.1, .9]] },
  () => { const p = one([10, 20, 50]); return [`Счёт просел на ${p}%. Сколько нужно заработать, чтобы вернуться в ноль?`, Math.round(p / (100 - p) * 1000) / 10, '%', [.8, 1.35, .5, 1.7]] },
  () => { const a = ri(5, 20) * 10, b = a - ri(1, 4) * 10; return [`Купил поровну штук по ${a} и по ${b}. Какая средняя цена?`, (a + b) / 2, '', [1.06, .94, 1.12]] },
  () => { const k = one([1, 2, 3]); return [`Соотношение риска к прибыли 1 к ${k}. Какой процент сделок нужен, чтобы выйти в ноль?`, Math.round(1000 / (1 + k)) / 10, '%', [1.4, .7, 1.8, .5]] },
  () => { const w = ri(3, 7), k = 2, r = 100; return [`10 сделок по $${r} риска, ${w} закрылись по 2R, остальные по стопу. Итог?`, w * r * k - (10 - w) * r, '$', [1.5, .5, 2, .25]] }
];
export function quiz(box, end, snd) {
  const N = 5, qs = shuf(QZ).slice(0, N), res = []; let tm;
  const next = () => {
    const [t, a, u, ks] = qs[res.length](), show = v => u === '$' ? (v < 0 ? '−$' : '$') + f(Math.abs(v)) : f(v) + u; let opts = near(a, ks); for (let i = 1; opts.length < 3; i++) opts.push(a + i * 100);
    box.innerHTML = `<h2>Быстрый счёт</h2>${dots(N, res)}<p style="font-size:19px;font-weight:600;line-height:1.3;min-height:3.9em">${t}</p><div class="ans">${opts.map((o, i) => `<button class="btn wh" data-i="${i}">${show(o)}</button>`).join('')}</div>`;
    box.querySelectorAll('.ans button').forEach(b => b.onclick = () => { if (tm) return; const ok = opts[b.dataset.i] === a; res.push(ok); snd(ok ? 'ok' : 'no'); box.querySelectorAll('.ans button').forEach((q, i) => { if (opts[i] === a) q.style.cssText = 'background:#0f9d6b;color:#fff'; else if (q === b) q.style.cssText = 'background:#e23c3c;color:#fff' }); box.querySelector('.dots').outerHTML = dots(N, res); tm = setTimeout(() => { tm = 0; res.length < N ? next() : end(res.filter(Boolean).length / N, `Верных ответов: ${res.filter(Boolean).length} из ${N}`) }, ok ? 650 : 1500) });
  };
  next(); return () => clearTimeout(tm);
}

// Графики: ситуация рисуется по плану, продолжение чаще идёт по нему, но не всегда
const path = (pts, n) => { const o = []; for (let i = 0; i < pts.length - 1; i++) { const m = Math.round(n * (pts[i + 1][0] - pts[i][0])); for (let k = 0; k < m; k++) o.push(pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k / m) } o.push(pts.at(-1)[1]); return o };
const SET = [
  { a: 'long', p: [[0, .12], [.22, .42], [.36, .3], [.62, .72], [.8, .54], [1, .57]], w: 'Восходящий тренд, минимумы растут, цена откатилась к прошлой поддержке. По тренду тут лонг.' },
  { a: 'short', p: [[0, .88], [.2, .58], [.36, .7], [.62, .28], [.82, .46], [1, .43]], w: 'Нисходящий тренд, максимумы снижаются, откат вверх выдохся. По тренду тут шорт.' },
  { a: 'long', lv: .6, p: [[0, .4], [.12, .58], [.26, .38], [.42, .59], [.56, .42], [.76, .78], [.93, .63], [1, .65]], w: 'Цена пробила сопротивление и вернулась к нему сверху. Уровень держит: лонг от ретеста.' },
  { a: 'short', lv: .4, p: [[0, .6], [.12, .42], [.26, .62], [.42, .41], [.56, .58], [.76, .22], [.93, .37], [1, .35]], w: 'Поддержку пробили, цена вернулась к ней снизу и не прошла. Это шорт от ретеста.' },
  { a: 'short', lv: .66, p: [[0, .4], [.16, .64], [.32, .42], [.5, .65], [.66, .46], [.88, .84], [.95, .58], [1, .56]], w: 'Ложный пробой: собрали стопы над уровнем и сразу вернулись под него. Тут шорт.' },
  { a: 'long', lv: .34, p: [[0, .6], [.16, .36], [.32, .58], [.5, .35], [.66, .54], [.88, .16], [.95, .42], [1, .44]], w: 'Ложный пробой вниз: стопы собрали и цену выкупили обратно. Тут лонг.' },
  { a: 'skip', lv: .72, lv2: .28, p: [[0, .5], [.12, .7], [.28, .3], [.44, .69], [.6, .31], [.76, .68], [.9, .42], [1, .5]], w: 'Боковик, цена посередине диапазона. До обеих границ далеко, преимущества нет: лучше пропустить.' },
  { a: 'skip', p: [[0, .5], [.2, .54], [.4, .47], [.6, .53], [.8, .48], [1, .51]], w: 'Движения нет, сплошной шум. Вход тут наугад, лучше остаться вне рынка.' }
];
const NM = { long: 'Лонг', short: 'Шорт', skip: 'Пропустить' };
export function deal(box, end, snd) {
  const N = 3, set = shuf(SET), res = [], pick = [set.find(s => s.a !== 'skip'), ...set.filter(s => s.a === 'skip').slice(0, Math.random() < .6 ? 1 : 0)]; for (const s of set) if (pick.length < N && !pick.includes(s) && s.a !== 'skip') pick.push(s); const list = shuf(pick); let raf, sum = 0;
  const next = () => {
    const s = list[res.length], base = path(s.p, 34), cs = []; let o = base[0]; for (const v of base) { const c = v + rnd(-.022, .022); cs.push([o, c, Math.max(o, c) + rnd(.004, .03), Math.min(o, c) - rnd(.004, .03)]); o = c }
    const E = o, ST = .11, win = Math.random() < .72, dir = s.a === 'long' ? 1 : s.a === 'short' ? -1 : 0, fut = [];
    const T = dir ? (win ? dir * ST * 2.15 : -dir * ST * 1.15) : 0; for (let i = 1; i <= 11; i++) { const c = E + (dir ? T * i / 11 : Math.sin(i * 1.3) * .06) + (i === 11 ? 0 : rnd(-.02, .02)); fut.push([o, c, Math.max(o, c) + rnd(.004, .015), Math.min(o, c) - rnd(.004, .015)]); o = c }
    box.innerHTML = `<h2>Сделка ${res.length + 1} из ${N}</h2>${dots(N, res)}<canvas id="ch" height="210"></canvas><div id="dq"><p style="margin-bottom:10px">Что делаешь? Стоп 1R, тейк 2R.</p><div class="ans"><button class="btn" data-a="long">${ic('long')}Лонг</button><button class="btn" style="background:#d93636;box-shadow:inset 0 -4px 0 #a51f1f" data-a="short">${ic('short')}Шорт</button><button class="btn wh" data-a="skip">Мимо</button></div></div>`;
    const cv = box.querySelector('#ch'), g = cv.getContext('2d'), W = cv.clientWidth, H = innerHeight < 300 ? 105 : innerHeight < 480 ? 130 : 210, dp = Math.min(2, devicePixelRatio || 1); cv.width = W * dp; cv.height = H * dp; cv.style.height = H + 'px'; g.scale(dp, dp);
    const all = cs.concat(fut), lo = Math.min(...all.map(c => c[3]), E - ST * 2.1), hi = Math.max(...all.map(c => c[2]), E + ST * 2.1), Y = v => H - 10 - (v - lo) / (hi - lo) * (H - 20), cw = (W - 12) / (cs.length + 12);
    const draw = (n, my) => {
      g.fillStyle = '#14211f'; g.fillRect(0, 0, W, H); g.strokeStyle = '#ffffff14'; g.lineWidth = 1; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(0, H * i / 5); g.lineTo(W, H * i / 5); g.stroke() } const X = 6 + cs.length * cw;
      if (my && my !== 'skip') { const d = my === 'long' ? 1 : -1; g.fillStyle = '#ff5f4f38'; g.fillRect(X, Math.min(Y(E), Y(E - d * ST)), W - X, Math.abs(Y(E) - Y(E - d * ST))); g.fillStyle = '#35e0a138'; g.fillRect(X, Math.min(Y(E), Y(E + d * ST * 2)), W - X, Math.abs(Y(E) - Y(E + d * ST * 2))) }
      if (my) for (const l of [s.lv, s.lv2]) if (l) { g.strokeStyle = '#ffd23f'; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(0, Y(l)); g.lineTo(W, Y(l)); g.stroke(); g.setLineDash([]) }
      all.slice(0, cs.length + n).forEach((c, i) => { const x = 6 + i * cw + cw / 2; g.fillStyle = g.strokeStyle = c[1] >= c[0] ? '#35e0a1' : '#ff6b5e'; g.beginPath(); g.moveTo(x, Y(c[2])); g.lineTo(x, Y(c[3])); g.stroke(); g.fillRect(x - cw * .34, Math.min(Y(c[0]), Y(c[1])), cw * .68, Math.max(1.5, Math.abs(Y(c[0]) - Y(c[1])))) })
    };
    draw(0);
    box.querySelectorAll('.ans button').forEach(b => b.onclick = () => {
      const my = b.dataset.a, ok = my === s.a; box.querySelector('#dq').innerHTML = '<p>Смотрим, куда пошла цена</p>'; let n = 0, t0 = performance.now();
      const run = t => { n = Math.min(11, Math.floor((t - t0) / 95)); draw(n, my); if (n < 11) raf = requestAnimationFrame(run); else {
        res.push(ok); snd(ok ? 'ok' : 'no'); const R = my === 'skip' ? 0 : dir ? (my === s.a) === win ? 2 : -1 : 0; const r2 = my !== 'skip' && dir && my !== s.a && !win ? 1 : R; sum += r2; const fin = my === 'skip' ? 'Без сделки.' : r2 > 0 ? `Результат +${r2}R.` : r2 < 0 ? 'Сработал стоп, −1R.' : 'Цена никуда не ушла, 0R.';
        box.querySelector('.dots').outerHTML = dots(N, res); box.querySelector('#dq').innerHTML = `<p><b class="${ok ? 'go' : ''}" ${ok ? '' : 'style="color:#c42a2a"'}>${ok ? 'Верное решение.' : 'Правильно: ' + NM[s.a].toLowerCase() + '.'}</b> ${fin} ${s.w}${ok && r2 < 0 ? ' Стоп бывает и у верных входов, поэтому риск всегда ограничен.' : ''}</p><button class="btn w" style="margin-top:12px" id="nx">${res.length < N ? 'Дальше' : 'Итог'}</button>`; box.querySelector('#nx').onclick = () => res.length < N ? next() : end(res.filter(Boolean).length / N, `Верных решений: ${res.filter(Boolean).length} из ${N}, итог ${sum > 0 ? '+' : sum < 0 ? '−' : ''}${Math.abs(sum)}R. Графики придуманы для тренировки, это не сигналы.`, res) } };
      raf = requestAnimationFrame(run) });
  };
  next(); return () => cancelAnimationFrame(raf);
}
