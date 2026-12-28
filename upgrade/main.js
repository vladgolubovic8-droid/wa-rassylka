// Экран: панели, касания, сохранение, главный цикл.
import * as MU from './music.js';
import * as C from './core.js';
import * as W from './scene.js';
import { build as town, spots } from './town.js';
import { WHO } from './story.js';
import * as ST from './stage.js';
import { SPEC, PAINTS } from './cars.js';
import { EXC } from './duel.js';
import * as GM from './games.js';
import { ic } from './icons.js';
const $ = i => document.getElementById(i), fmt = C.fmt, now = () => Date.now() / 1000, esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
// ресурсы без конца: поставь false, и игра снова считает деньги. Прогресс до включения лежит в upgrade-before
const RICH = true, rich = () => { S.money = 1e60; S.gems = 99999; S.en = Math.max(S.en, C.enMax(S)); if (S.fund) S.fund.m = 1e45 };
const KEY = 'upgrade-me', html = document.documentElement;
// примерка: вещь надета только на время просмотра
let tryW = null; const worn = () => tryW ? { ...S, wear: { ...S.wear, [tryW.s]: tryW.id } } : S, sync = show => { W.sync(worn(), C.SKILLS, show); if (tab === 'me') ST.fit(worn()) };
// объёмные иконки
const IC3 = ['bolt', 'gem', 'cash', 'skill', 'task', 'map', 'shop', 'move', 'boost', 'fund', 'love', 'duel', 'race', 'show', 'gear', 'gift', 'can', 'time', 'news', 'crown'], i3 = k => { const i = IC3.indexOf(k); return `<i class="i3" style="background-position:${i % 5 * 25}% ${Math.floor(i / 5) * 100 / 3}%"></i>` };
const gems = n => `<span class="g">${ic('gem')} ${n}</span>`;

// сохранение: основная копия и запасная прошлая
const good = s => s && s.v === 1 && s.lv && Number.isFinite(s.money);
const heal = s => { const f = C.fresh(), o = { ...f, ...s }; o.lv = { ...f.lv, ...s.lv }; o.st = { ...f.st, ...s.st }; o.look = { ...f.look, ...s.look }; o.hab = { ...s.hab }; if (s.fund) o.fund = { ...s.fund }; return o };
function load() { for (const k of [KEY, KEY + '-2']) try { const s = JSON.parse(localStorage.getItem(k)); if (good(s)) return heal(s) } catch (e) { } return null }
let S = load() || C.fresh(), isNew = !S.born, dead = false, saveOk = true, bk = 0;
if (RICH && S.born) try { if (!localStorage.getItem('upgrade-before')) localStorage.setItem('upgrade-before', localStorage.getItem(KEY)) } catch (e) { }
function save() { if (dead || !S.born) return; S.last = now(); const j = JSON.stringify(S); try { localStorage.setItem(KEY, j); if (now() - bk > 60) { bk = now(); localStorage.setItem(KEY + '-2', j) } saveOk = true } catch (e) { saveOk = false } }
const pack = () => { save(); return btoa(unescape(encodeURIComponent(JSON.stringify(S)))) };
const unpack = t => { try { const s = JSON.parse(decodeURIComponent(escape(atob(t.replace(/\s/g, ''))))); return good(s) ? heal(s) : null } catch (e) { return null } };

// звук
let ac; const tone = (f, t = .09, v = .06, ty = 'triangle', d = 0) => { if (!S.snd) return; try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + d; o.type = ty; o.frequency.value = f; g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(.0008, a + t); o.connect(g).connect(ac.destination); o.start(a); o.stop(a + t) } catch (e) { } };
const snd = k => ({ buy: () => tone(520 + Math.random() * 60), mark: () => [523, 659, 784].forEach((f, i) => tone(f, .16, .07, 'triangle', i * .07)), gem: () => [880, 1320].forEach((f, i) => tone(f, .18, .05, 'sine', i * .08)), ok: () => tone(760, .12), no: () => tone(170, .18, .06, 'square'), move: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, .3, .07, 'triangle', i * .1)) }[k]());

let tt; const toast = t => { $('toast').innerHTML = t; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 2600) };
function fly(t, x, y) { if (document.querySelectorAll('.fl').length > 12) return; const e = document.createElement('div'); e.className = 'fl'; e.innerHTML = t; document.body.append(e); e.style.left = Math.max(8, Math.min(innerWidth - e.offsetWidth - 8, x - e.offsetWidth / 2)) + 'px'; e.style.top = y + 'px'; setTimeout(() => e.remove(), 1200) }
const flyMe = t => { const [x, y] = W.head(); fly(t, x, y - 20) };

// окно поверх игры
let stop = null;
function modal(h, c = '') {  $('toast').classList.remove('on'); stop?.(); stop = null; $('box').className = c; $('box').innerHTML = h; $('mod').classList.add('on'); $('box').scrollTop = 0 }
function closeM() { stop?.(); stop = null; $('mod').classList.remove('on'); $('box').innerHTML = '' }
const on = (id, f) => { const e = $(id); if (e) e.onclick = f };

// нижняя шторка
const TABS = [['sk', 'Навыки', 'skill'], ['ts', 'Задания', 'task'], ['mp', 'Карта', 'map'], ['me', 'Гардероб', 'shop'], ['mv', 'Переезд', 'move']];
let playOn = false, sub = 'brand', mapC = null, tab = null, one = null, mul = 1, sig = '';
$('nav').innerHTML = TABS.map(([k, n, i]) => `<button data-t="${k}">${i3(i)}${n}<u hidden></u></button>`).join('');
$('nav').onclick = e => { const b = e.target.closest('button'); if (b) b.dataset.t === 'mp' ? openMap() : show((tab === 'hb' ? 'sk' : tab) === b.dataset.t && !one ? null : b.dataset.t) };
function show(t, id = null) { if (tryW && t !== 'me') { tryW = null; sync() } if (mapC !== null) closeMap(); tab = t; one = id; sig = ''; html.classList.toggle('sheet', !!t); html.classList.toggle('shop', t === 'me'); if (t === 'me') { ST.fit(worn()); stageOn() } else if (ST.mode() === 'fit') stageOff(); W.focus(t === 'me' ? null : id); document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.t === (t === 'hb' ? 'sk' : t))); if (t) { draw(true); $('bd').scrollTop = 0 } layout() }
const stageOn = () => { html.classList.add('stage'); W.setStage(ST.tick) }, stageOff = () => { html.classList.remove('stage'); W.setStage(null); ST.close() };
function layout() { if (playOn) { const a = $('pt').getBoundingClientRect(), b = $('pb').getBoundingClientRect(), side = b.left > innerWidth * .4; return side ? ST.box(0, a.bottom, b.left, innerHeight - a.bottom) : ST.box(0, a.bottom, innerWidth, b.top - a.bottom) } const setView = (...a) => { W.setView(...a); ST.box(a[0], a[1] + 4, a[2], a[3] - 10) }; const w = innerWidth, h = innerHeight, land = w > h && h <= 560, r = $('sh'), top = $('cash').getBoundingClientRect().bottom; if (land) { const nx = $('nav').getBoundingClientRect().left; setView(0, 44, tab ? nx - r.offsetWidth : nx, h - 44) } else { const b = $('nav').getBoundingClientRect().top; setView(0, tab === 'me' ? 50 : tab ? top : top + 34, w, (tab ? b - r.offsetHeight : b - 56) - (tab === 'me' ? 50 : tab ? top : top + 34)) } }
addEventListener('resize', () => { layout(); setTimeout(layout, 350) });

const nBuy = id => mul === 'max' ? Math.max(1, C.maxBuy(S, id)) : Math.min(mul, C.cap(S) - S.lv[id]);
function buyBtn(s) {
  const l = S.lv[s.id]; if (!C.open(S, s)) return `<button class="btn dis" data-a="goto">${ic('lock')}Переезд</button>`; if (l >= C.cap(S)) return `<button class="btn dis" data-a="cap">Потолок</button>`;
  const n = l ? nBuy(s.id) : 1, c = C.cost(S, s.id, n); return `<button class="btn ${S.money < c ? 'dis' : ''}" data-buy="${s.id}"><span class="num">$${fmt(c)}<small>${l ? '+' + n + ' ур.' : 'Открыть'}</small></span></button>`;
}
function skillRow(s) {
  const l = S.lv[s.id], op = C.open(S, s), nm = C.nextMark(l), pm = [0, 10, 25, 50, 75, 100, 125, 150, 175, 200].filter(m => m <= l).pop(), p = l >= 200 ? (l % 25) / 25 : (l - pm) / (nm - pm);
  return `<div class="row" style="--c:${op ? s.col : '#a698a8'}"><button class="ico" data-one="${s.id}" aria-label="${s.n}">${ic(s.ic)}</button><div data-one="${s.id}"><b>${s.n}${l ? `, ${l} ур.` : ''}</b><small class="num">${!op ? `Место найдётся: ${C.HOMES[s.home].n.toLowerCase()}` : l ? `$${fmt(C.skillInc(S, s.id))}/с, ×2 на ${nm} ур.` : s.item}</small>${l ? `<div class="bar"><i style="width:${p * 100}%"></i></div>` : ''}</div>${buyBtn(s)}</div>`;
}
const segm = () => `<div class="seg">${[1, 10, 'max'].map(m => `<button data-mul="${m}" class="${m === mul ? 'on' : ''}">${m === 'max' ? 'Макс' : '×' + m}</button>`).join('')}</div>`;
const LK = { hair: ['Короткая', 'С чёлкой', 'Длинные', 'Пучок', 'Ёжик'], g: ['Крепкая фигура', 'Стройная фигура'] };
const lookUI = () => `<h3 class="sec">Фигура</h3><div class="pick">${LK.g.map((n, i) => `<button data-look="g:${i}" class="${S.look.g === i ? 'on' : ''}">${n}</button>`).join('')}</div><h3 class="sec">Причёска</h3><div class="pick">${LK.hair.map((n, i) => `<button data-look="hair:${i}" class="${S.look.hair === i ? 'on' : ''}">${n}</button>`).join('')}</div><h3 class="sec">Цвет волос и кожи</h3><div class="pick">${W.LOOK.HAIR.map((c, i) => `<button class="c ${S.look.hc === i ? 'on' : ''}" style="background:${c}" aria-label="Цвет волос ${i + 1}" data-look="hc:${i}"></button>`).join('')}</div><div class="pick">${W.LOOK.SKIN.map((c, i) => `<button class="c ${S.look.skin === i ? 'on' : ''}" style="background:${c}" aria-label="Цвет кожи ${i + 1}" data-look="skin:${i}"></button>`).join('')}</div>`;
const SW = [['#ff8a5c', '#5b6b8c'], ['#1ba7b8', '#2b2130'], ['#2f8f83', '#fff4e2', '#3d5a99'], ['#ffd23f', '#2b2130'], ['#46557a', '#fff', '#33405e'], ['#2b2130', '#e23c3c', '#fff'], ['#fffaf0', '#2b2130'], ['#1a1420', '#ffd23f']];
const HBG = [['#ffb48a', '#ff8f73'], ['#ffcf87', '#ff9f6b'], ['#a5e3d0', '#5fc2ae'], ['#ffc1b3', '#f28482'], ['#f6b38a', '#e08370'], ['#b8e6e3', '#57b0b4'], ['#ffc0a8', '#e58ba0'], ['#ffe0a3', '#f7a35c'], ['#aef0ea', '#37b6c4'], ['#ffd9b0', '#ff9a86']];
const HT = ['', 'Больше места: можно поставить нормальную кровать и кухню', 'Есть угол под гардероб и медитацию', 'Можно звать людей, открываются «Связи»', 'Кирпич, высокие потолки и центр города', 'Своя земля и тишина', 'Весь город под ногами', 'Бассейн, пальмы и закаты', 'Океан начинается от крыльца', 'Потолка для навыков больше нет'];
const SH = t => `<div class="seg full">${[['sk', 'Навыки'], ['hb', 'Привычки за кристаллы']].map(([k, n]) => `<button data-a="t-${k}" class="${k === t ? 'on' : ''}">${n}</button>`).join('')}</div>`;
const spr = (f, i, c, r) => `<span class="spr" style="background-image:url(${f});background-size:${c * 100}% ${r * 100}%;background-position:${c > 1 ? i % c / (c - 1) * 100 : 0}% ${r > 1 ? Math.floor(i / c) / (r - 1) * 100 : 0}%"></span>`;
const VIEWS = {
  sk() {
    if (one) { const s = C.SK[one], l = S.lv[one], op = C.open(S, s); return [`<h2>${s.n}</h2>${l && op ? segm() : ''}`, skillRow(s) + (l ? `<div style="display:grid;grid-template-columns:${s.game ? '1fr 1fr' : '1fr'};gap:10px;margin-top:6px"><button class="btn in" data-ses="${one}"><span>${s.act}<small>${ic('zap')} 1, доход за ${dsec(45 * C.sesMul(S))}</small></span></button>${s.game ? `<button class="btn gm" data-game="${s.game}"><span>${{ gym: 'Подход', quiz: 'Быстрый счёт', deal: 'Сделка' }[s.game]}<small>${ic('zap')} 2, до 4 ${ic('gem')}</small></span></button>` : ''}</div>` : '') + `<p class="soft" style="margin-top:14px">${s.item}: оборудование меняется на 20, 50 и 100 уровне. На каждой отметке доход удваивается.</p>`] }
    return [`<h2>Навыки</h2>${segm()}`, SH('sk') + C.SKILLS.map(skillRow).join('')];
  },
  ts() {
    const d = S.day, li = (S.streak - 1) % 7; return [`<h2>Задания</h2>`, `<div>${S.q.map((q, i) => { const n = Math.min(q.n, C.qNow(S, q)), ok = n >= q.n; return `<div class="row"><span class="ico" style="--c:${ok ? '#d9267d' : '#2b1a2e'}">${ic(q.k === 'lvl' ? C.SK[q.s].ic : { ses: 'play', game: 'target', buy: 'up', idea: 'bulb', hab: 'repeat', deal: 'chart', perf: 'check', fb: 'bank', fev: 'news', biz: 'map', home: 'home', duel: 'users', race: 'car', show: 'eye' }[q.k])}</span><div><b>${C.qText(q)}</b><small>${n} из ${q.n}</small></div><button class="btn ${ok ? 'gm' : 'dis'}" data-q="${i}">${ic('gem')}${q.r}</button></div>` }).join('')}</div>
<h3 class="sec">Каждый день</h3><p class="soft">Заходишь подряд дней: ${S.streak}</p><div class="days">${C.LOGIN.map((g, i) => `<div class="${i < li || (i === li && d.login) ? 'was' : i === li ? 'on' : ''}"><small>${i + 1}</small>${g}</div>`).join('')}</div>${d.login ? '' : `<button class="btn gm w" data-a="login">Забрать ${ic('gem')}${C.LOGIN[li]}</button>`}
${C.DAILY.map((q, i) => { const n = Math.min(q.n, d.c[q.k] || 0), got = d.got.includes(i); return `<div class="row" style="--c:#ff6b4a;grid-template-columns:1fr auto"><div><b>${q.t}</b><div class="bar"><i style="width:${n / q.n * 100}%"></i></div></div>${got ? `<span class="go">${ic('check')}</span>` : `<button class="btn ${n >= q.n ? 'gm' : 'dis'}" data-d="${i}">${n >= q.n ? ic('gem') + q.r : `${n} из ${q.n}`}</button>`}</div>` }).join('')}
<button class="btn w ${!d.chest && d.got.length === C.DAILY.length ? 'gm' : 'dis'}" data-a="chest">${ic('gift')}${d.chest ? 'Подарок за день получен' : `Все четыре: ещё ${ic('gem')}25`}</button>
<h3 class="sec" style="margin-top:26px">Мои дела</h3><p class="soft">То, что ты делаешь в жизни. Отмечай раз в день: ${gems(5)} и ${ic('zap')} 2, за неделю подряд ещё ${gems(10)}</p>${S.real.map((r, i) => { const dn = r.last === d.k; return `<div class="row"><button class="ico" style="--c:${dn ? '#0f9d6b' : '#c9b9c4'}" data-r="${i}" aria-label="Отметить: ${esc(r.t)}">${ic('check')}</button><div data-r="${i}"><b>${esc(r.t)}</b><small>${dn ? 'Сегодня сделано' : 'Нажми, когда сделаешь'}. Подряд: ${r.s || 0}</small></div><button class="x" style="margin:0" data-rd="${i}" aria-label="Убрать">${ic('trash')}</button></div>` }).join('')}${S.real.length < 8 ? `<button class="btn wh w" data-a="real" style="margin-top:8px">${ic('plus')}Добавить дело</button>` : ''}`];
  },
  fd() {
    const F = S.fund, fl = C.fundLv(S);
    if (!F) { const l = S.lv.trade, can = C.fundCan(S), p = C.fundPrice(S); return [`<h2>Свой фонд</h2>`, `<p>Отдельный бизнес: пять отделов, своя касса и решения по макроновостям. Каждый уровень фонда даёт +3% ко всему личному доходу.</p><div class="ck ${can ? '' : 'n'}">${ic(can ? 'check' : 'hour')}<span>Трейдинг до ${C.FUND_AT} уровня, сейчас ${l}</span></div><div class="ck ${S.money >= p ? '' : 'n'}">${ic(S.money >= p ? 'check' : 'hour')}<span class="num">Регистрация $${fmt(p)}</span></div><button class="btn fu w ${can && S.money >= p ? '' : 'dis'}" style="margin-top:12px" data-a="fopen">Открыть фонд</button>`] }
    return [`<h2>${esc(F.n)}</h2>${segm()}`, `<div class="home" style="--a:#8fdcb8;--z:#4fb79a"><small>Касса фонда</small><div class="big num" style="font-size:28px">$${fmt(F.m)}</div><p class="num">$${fmt(C.fundInc(S))} в секунду. Уровень ${fl}: личный доход +${fl * 3}%</p></div>
<button class="btn w ${F.ev ? 'gm' : 'dis'}" data-a="vote">${ic('news')}<span>Инвесткомитет<small>${F.ev ? `Новостей ждёт: ${F.ev}` : `Следующая новость через ${C.dur(C.FEV_T - F.evT).replace(/(мин) \d+ с$/, '$1')}`}</small></span></button>${F.all ? `<p class="soft" style="margin-top:8px">Верных решений: ${F.ok} из ${F.all}</p>` : ''}
<h3 class="sec">Отделы</h3>${C.DEPS.map((d, i) => { const l = F.lv[i], n = l ? mul === 'max' ? Math.max(1, C.depMax(S, i)) : mul : 1, c = C.depCost(S, i, n); return `<div class="row" style="--c:${d.col}"><span class="ico">${ic(d.ic)}</span><div><b>${d.n}${l ? `, ${l} ур.` : ''}</b><small class="num">${l ? `$${fmt(C.depInc(S, i))}/с, ×2 на ${C.nextMark(l)} ур.` : d.d}</small></div><button class="btn fu ${F.m < c ? 'dis' : ''}" data-fb="${i}"><span class="num">$${fmt(c)}<small>${l ? `+${n} ур.` : 'Нанять'}</small></span></button></div>` }).join('')}<p class="soft">Отделы покупаются из кассы фонда. До следующего уровня фонда: ${10 - F.lv.reduce((a, b) => a + b, 0) % 10} ур. отделов.</p>`];
  },
  hb() { return [`<h2>Привычки</h2><span class="num">${gems(S.gems)}</span>`, SH('hb') + C.HABITS.map(h => { const l = S.hab[h.id] || 0, s = h.s && C.SK[h.s], c = C.habCost(S, h.id), mx = l >= h.max, op = !s || C.open(S, s); return `<div class="row" style="--c:${!op ? '#a698a8' : s ? s.col : '#2b1a2e'}"><span class="ico">${ic(s ? s.ic : h.ic)}</span><div><b>${h.n}${l ? `, ${l} ур.` : ''}</b><small>${op ? l ? h.d(l) + (mx ? '' : `. Дальше ${h.d(l + 1).match(/[×+]?[\d.,]+[%]?( ч)?$/)?.[0] || ''}`) : h.d(1) : `Сначала нужен навык «${s.n}»`}</small></div>${mx ? '<b class="go">Максимум</b>' : `<button class="btn ${op && S.gems >= c ? 'gm' : 'dis'}" data-h="${h.id}">${ic('gem')}${c}</button>`}</div>` }).join('') + `<button class="btn gm w" data-a="shop" style="margin-top:10px">Энергия и ускорения</button>`] },
  me() {
    const T3 = [['brand', 'Бренды'], ['fit', 'База'], ['mad', 'Бред'], ['look', 'Лицо']], sg = `<div class="seg full">${T3.map(([k, n]) => `<button data-a="s-${k}" class="${k === sub ? 'on' : ''}">${n}</button>`).join('')}</div>`, H = [`<h2>Гардероб</h2><span class="num">${gems(S.gems)}</span>`];
    if (sub === 'look') return [...H, `${sg}<p>${esc(S.name)}, ${C.rank(S).toLowerCase()}, ${C.clv(S)} уровень. Доход от уровня +${C.clv(S) - 1}%, от вещей и побед +${Math.round((C.fitMul(S) - 1) * 100)}%.</p>${lookUI()}`];
    if (sub === 'fit') return [...H, `${sg}<p class="soft">Базовые комплекты. Поверх надевай бренды и бред, бонус от купленного действует всегда.</p><div class="fits">${C.FITS.map((f, i) => { const ow = S.own.includes(i); return `<div class="fit ${S.fit === i ? 'on' : ''}"><span class="sw">${SW[i].map(c => `<i style="background:${c}"></i>`).join('')}</span><b>${f.n}</b><small class="soft">${f.b ? `Доход +${f.b}%` : 'Есть сразу'}</small><button class="btn ${ow ? 'wh' : S.gems >= f.c ? 'gm' : 'dis'}" data-f="${i}">${S.fit === i ? 'Надето' : ow ? 'Надеть' : ic('gem') + f.c}</button></div>` }).join('')}</div>`];
    const sale = S.day && C.saleId(S.day.k), card = w => { const ow = S.wo.includes(w.id), on = S.wear[w.s] === w.id, c = C.wearCost(S, w); return `<div class="fit ${tryW?.id === w.id ? 'try' : on ? 'on' : ''}" data-w="${w.id}">${w.br ? spr('img/fash.webp', w.i - 22, 5, 4) : spr('img/wear.webp', w.i, 6, 4)}<b>${w.n}</b><small class="soft">Доход +${w.b}%${!ow && sale === w.id ? ', <b class="g">скидка дня</b>' : ''}</small><button class="btn ${ow ? 'wh' : S.gems >= c ? 'gm' : 'dis'}" data-wb="${w.id}">${on ? 'Снять' : ow ? 'Надеть' : ic('gem') + c}</button></div>` };
    if (sub === 'brand') return [...H, sg + Object.entries(C.BRANDS).map(([k, b]) => `<div class="brand b-${k}"><b>${b.n}</b><span>${b.d}</span><small>Собрано ${C.brandHas(S, k)} из ${C.brandAll(k)}. Вся коллекция: ещё +${b.set}% к доходу</small></div><div class="fits">${C.WEAR.filter(w => w.br === k).map(card).join('')}</div>`).join('')];
    return [...H, `${sg}<p class="soft">Нажми на вещь, чтобы примерить. Собрано ${C.WEAR.filter(w => !w.br && S.wo.includes(w.id)).length} из 22.</p>${Object.entries(C.SLOTS).map(([sl, n]) => { const l = C.WEAR.filter(w => w.s === sl && !w.br); return l.length ? `<h3 class="sec">${n}</h3><div class="fits">${l.map(card).join('')}</div>` : '' }).join('')}`];
  },
  mv() {
    const h = S.home, last = h === 9, c = C.homeCost(S), need = C.homeNeed(S), nx = last ? 9 : h + 1, bg = HBG[nx], ready = C.needOk(S) && S.money >= c, left = (c - S.money) / (C.income(S) || 1);
    const ck = (ok, t) => `<div class="ck ${ok ? '' : 'n'}">${ic(ok ? 'check' : 'hour')}<span>${t}</span></div>`; const op = C.SKILLS.filter(s => C.open(S, s)), lack = op.filter(s => S.lv[s.id] < need);
    return [`<h2>Переезд</h2>`, `<p class="soft">Сейчас: ${C.HOMES[h].n.toLowerCase()}${S.top ? `, вершина ${S.top}` : ''}. ${last ? 'Потолка для навыков нет.' : `Потолок навыков ${C.HOMES[h].cap}.`}</p>${last ? '' : `<div class="hp">${spr('img/homes.webp', nx, 5, 2)}</div>`}<div class="home" style="--a:${bg[0]};--z:${bg[1]}"><h3>${last ? `Вершина ${S.top + 1}` : C.HOMES[nx].n}</h3><p>${last ? 'Новая цель, когда остров уже твой' : HT[nx]}</p></div>${ck(true, `Весь доход ×${last ? '2,5' : 2} навсегда`)}${last ? '' : ck(true, nx === 9 ? 'Навыки без потолка' : `Потолок навыков поднимется до ${C.HOMES[nx].cap}`)}${ck(true, `Подарок ${gems(30 + 10 * Math.min(9, h + 1))}, уровни и вещи остаются`)}<h3 class="sec">Что нужно</h3>${last ? '' : ck(!lack.length, `Навыки до ${need} уровня: ${lack.length ? lack.map(s => `${s.n.toLowerCase()} ${S.lv[s.id]}`).join(', ') : 'готово'}`)}${ck(S.money >= c, `<span class="num">$${fmt(Math.min(S.money, c))} из $${fmt(c)}${S.money < c ? `, при таком доходе ${C.dur(left)}` : ''}</span>`)}<button class="btn w ${ready ? '' : 'dis'}" style="margin-top:10px" data-a="move">${last ? 'Взять вершину' : 'Переехать'}</button><h3 class="sec" style="margin-top:24px">Весь путь</h3><div class="path">${C.HOMES.map((x, i) => `<div class="${i === h ? 'on' : i > h ? 'no' : ''}">${spr('img/homes.webp', i, 5, 2)}<small>${x.n}</small></div>`).join('')}</div>`];
  }
};
const dsec = s => s < 120 ? Math.round(s) + ' с' : Math.round(s / 60) + ' мин';
let hold = 0;
function draw(force) { if (!tab || (!force && hold > performance.now())) return; const [h, b] = VIEWS[tab](), k = h + b; if (k === sig) return; sig = k; $('sh').querySelector('header').innerHTML = h + `<button class="x" data-a="close" aria-label="Закрыть">${ic('x')}</button>`; const y = $('bd').scrollTop; patch($('bd'), b); $('bd').scrollTop = y }
// меняем только строки, которые изменились: кнопка под пальцем остаётся на месте
function patch(el, h) { const t = document.createElement('template'); t.innerHTML = h; const a = [...el.children], b = [...t.content.children]; if (a.length !== b.length) { el.innerHTML = h; return } b.forEach((n, i) => { if (!a[i].isEqualNode(n)) a[i].replaceWith(n) }) }

function doBuy(id, el) {
  if (S.money < C.cost(S, id, S.lv[id] ? nBuy(id) : 1) && mul !== 'max') return false; const r = C.buy(S, id, S.lv[id] ? nBuy(id) : 1); if (!r) return false;
  const b = el?.getBoundingClientRect?.(); snd(r.mark ? 'mark' : 'buy'); if (b && b.width) fly(r.mark ? 'Доход ×2' : '+' + r.n, b.left + b.width / 2, b.top - 14); if (r.up) { toast(`Уровень персонажа ${C.clv(S)}: ${gems(r.up * 3)}`) } if (r.mark) W.yay(); sync(); draw(true); hud(); return true;
}
// удержание кнопки покупает подряд
let rep; const endRep = () => { clearTimeout(rep); rep = 0 }; const up = () => { endRep(); hold = performance.now() + 120 }; addEventListener('pointerup', up); addEventListener('pointercancel', up); $('bd').addEventListener('scroll', endRep, { passive: true });
$('bd').addEventListener('pointerdown', e => { hold = Infinity; const b = e.target.closest('[data-buy]'); if (!b) return; const id = b.dataset.buy; let d = 420; const go = () => { const x = $('bd').querySelector(`[data-buy="${id}"]`); if (rep && doBuy(id, x)) { d = Math.max(70, d * .72); rep = setTimeout(go, d) } else rep = 0 }; endRep(); rep = setTimeout(() => { held = true; go() }, 420); held = false });
let held = false;
$('sh').onclick = e => {
  const b = e.target.closest('[data-a],[data-buy],[data-mul],[data-one],[data-ses],[data-game],[data-q],[data-d],[data-r],[data-rd],[data-h],[data-f],[data-look],[data-fb],[data-wb],[data-w]'); if (!b) return; const D = b.dataset, r = b.getBoundingClientRect(), gem = g => { if (!g) return false; snd('gem'); fly('+' + g + ' ' + ic('gem'), r.left + r.width / 2, r.top - 10); return true };
  if (D.buy) { if (held) { held = false; return } if (!doBuy(D.buy, b)) toast(`Не хватает $${fmt(C.cost(S, D.buy, S.lv[D.buy] ? nBuy(D.buy) : 1) - S.money)}`) }
  else if (D.mul) mul = D.mul === 'max' ? 'max' : +D.mul; else if (D.one) return one ? 0 : show('sk', C.open(S, C.SK[D.one]) ? D.one : null);
  else if (D.ses) return startSes(D.ses); else if (D.game) return startGame(D.game);
  else if (D.q) { if (!gem(C.claimQ(S, +D.q))) toast('Ещё не выполнено') } else if (D.d) { gem(C.claimDay(S, +D.d)) }
  else if (D.r) { const g = C.doReal(S, +D.r, new Date()); if (g) { gem(g); W.yay() } else toast(S.real[D.r].last === S.day.k ? 'Уже отмечено, завтра снова' : 'На сегодня хватит: награда за 5 дел в день') } else if (D.rd) { const i = +D.rd; modal(`<h2>Убрать дело?</h2><p>«${esc(S.real[i].t)}», подряд ${S.real[i].s || 0}</p><button class="btn in w" id="y">Убрать</button><button class="btn wh w" id="n">Оставить</button>`); on('y', () => { S.real.splice(i, 1); closeM(); save(); draw(true) }); on('n', closeM) }
  else if (D.fb) { const i = +D.fb, n = S.fund.lv[i] ? mul === 'max' ? Math.max(1, C.depMax(S, i)) : mul : 1, x = C.depBuy(S, i, n); if (x) { snd(x.mark ? 'mark' : 'buy'); fly(x.mark ? 'Доход ×2' : '+' + x.n, r.left + r.width / 2, r.top - 14); if (x.up) { toast(`Фонд, уровень ${C.fundLv(S)}: ${gems(x.up * 4)}`); sync() } } else toast(`В кассе фонда не хватает $${fmt(C.depCost(S, i, n) - S.fund.m)}`) }
  else if (D.h) { const h = C.HB[D.h]; if (h.s && !C.open(S, C.SK[h.s])) toast('Навык откроется после переезда'); else if (C.buyHab(S, D.h)) { snd('mark'); fly('Лучше', r.left + r.width / 2, r.top - 10) } else toast(`Не хватает ${gems(C.habCost(S, D.h) - S.gems)}`) }
  else if (D.f) { const i = +D.f, f = C.FITS[i]; if (S.own.includes(i)) { S.fit = i; delete S.wear.top; delete S.wear.pant; delete S.wear.feet; tryW = null } else if (S.gems >= f.c) { S.gems -= f.c; S.own.push(i); S.fit = i; snd('mark'); W.yay() } else toast(`Не хватает ${gems(f.c - S.gems)}`); sync() }
  else if (D.wb || D.w) { const w = C.WEAR.find(x => x.id === (D.wb || D.w)), ow = S.wo.includes(w.id); if (D.w) tryW = tryW?.id === w.id ? null : w; else if (ow) { if (S.wear[w.s] === w.id) delete S.wear[w.s]; else S.wear[w.s] = w.id; tryW = null } else if (C.wearBuy(S, w.id)) { tryW = null; snd('mark'); sync(); ST.cheer(); toast(`${w.n}: доход +${w.b}% навсегда`) } else { tryW = w; toast(`Не хватает ${gems(C.wearCost(S, w) - S.gems)}`) } sync() }
  else if (D.look) { const [k, v] = D.look.split(':'); S.look[k] = +v; sync() }
  else if (D.a?.startsWith('s-')) { sub = D.a.slice(2); tryW = null; sync() } else if (D.a?.startsWith('t-')) return show(D.a.slice(2));
  else switch (D.a) {
    case 'close': return show(null); case 'goto': return show('mv'); case 'cap': toast('Это потолок для такого жилья. Дальше после переезда'); break;
    case 'login': gem(C.claimLogin(S)); break; case 'chest': gem(C.claimChest(S)); break; case 'real': return addReal(); case 'fopen': return fundStart(); case 'vote': if (S.fund.ev) return vote(); toast('Новостей пока нет, загляни позже'); break;
    case 'shop': return lavka();
    case 'move': if (C.move(S)) return moving(); else { toast(C.needOk(S) ? `Не хватает $${fmt(C.homeCost(S) - S.money)}` : 'Подтяни навыки до нужного уровня') }
  }
  save(); draw(true); hud();
};
// переезд: занавес, новый дом, мебель появляется по одной
function moving() {
  const h = S.home, t = S.top; save(); show(null); snd('move'); const v = $('van'); v.innerHTML = t ? `<h2>Вершина ${t}</h2>` : `<div class="mv2"><div>${spr('img/homes.webp', h - 1, 5, 2)}<b>Было</b></div><div>${spr('img/homes.webp', h, 5, 2)}<b>Стало</b></div></div><h2>${C.HOMES[h].n}</h2><p>Грузим гантели и книги</p>`; v.className = 'on';
  const op = C.SKILLS.filter(s => s.home === h && !t);
  setTimeout(() => { sync(true); W.zoom(.01); W.zoom(1.34); layout(); hud() }, 700); setTimeout(() => { v.className = ''; W.yay(); for (let i = 0; i < 46; i++) { const e = document.createElement('i'); e.className = 'cf'; e.style.cssText = `left:${Math.random() * 100}%;background:${['#ffd23f', '#d9267d', '#3d8bfd', '#0f9d6b', '#ff6b4a'][i % 5]};animation-delay:${Math.random() * .9}s`; document.body.append(e); setTimeout(() => e.remove(), 4200) } }, 2300);
  setTimeout(() => { modal(`<h2>${t ? `Вершина ${t}` : C.HOMES[h].n}</h2><p>Весь доход вырос в ${t ? '2,5 раза' : '2 раза'}.${op.length ? ` Открыто: ${op.map(s => s.n.toLowerCase()).join(' и ')}.` : ''}${!t && C.CITIES.some(c => c.hs[0] === h) ? ` На карте новый город: ${C.CITIES[C.cityOf(h)].n.toLowerCase()}.` : ''}</p><div class="big">${gems('+' + (30 + 10 * h))}</div><button class="btn w" id="ok">Обживаться</button>`, 'c'); on('ok', closeM) }, t ? 2600 : 6200);
}
// карта города
const pins = $('pins'); let pin = [];
function openMap(c = C.cityOf(S.home)) {
  if (ses) return toast('Сначала закончи занятие'); show(null); mapC = c; html.classList.add('map'); W.setTown(town(c, S)); const X = C.CITIES[c];
  pin = X.biz.map((b, j) => ['b' + j, 'dollar', b[0]]); pin.push(['car', 'car', 'Автосалон'], ['love', 'heart', C.STORY[S.ch]?.city === c ? C.STORY[S.ch].t : 'Кафе']); if (C.cityOf(S.home) === c) pin.push(['home', 'home', 'Мой дом']);
  pins.innerHTML = pin.map(p => `<button class="pin p-${p[0]}" data-p="${p[0]}"><i>${ic(p[1])}</i><span></span></button>`).join(''); $('city').innerHTML = `<b>${X.n}</b><small></small>`; pinUp(); hud(); if (c === 0 && !S.tipMap) { S.tipMap = 1; toast('Двигай карту пальцем. Метки со знаком доллара можно купить') }
}
function closeMap() { mapC = null; html.classList.remove('map'); W.setTown(null); pins.innerHTML = ''; pin = []; layout() }
function pinUp() {
  if (mapC === null) return; const c = mapC, X = C.CITIES[c], opn = C.cityOpen(S, c); set($('city').lastChild, `Куплено ${X.biz.filter((_, j) => C.bizLv(S, c, j)).length} из ${X.biz.length}. Город даёт +${X.biz.reduce((a, _, j) => a + C.BP[C.bizLv(S, c, j)], 0) + (C.cityFull(S, c) ? 5 : 0)}%`);
  pin.forEach((p, i) => { const e = pins.children[i], k = p[0]; let cl = '', t = p[2]; if (k[0] === 'b') { const j = +k[1], l = C.bizLv(S, c, j), can = opn && l < 3 && S.money >= C.bizCost(S, c, j); cl = (l ? ' own' : '') + (can ? ' can' : ''); t = l ? `${p[2]}<br>${'★'.repeat(l)}` : `${p[2]}<br>$${fmt(C.bizCost(S, c, j))}` } else if (k === 'love') cl = C.chReady(S) && C.STORY[S.ch].city === c ? ' can' : ''; else if (k === 'car') { const n = X.cars.filter(q => S.cars.includes(q)).length; t = `Автосалон<br>${n} из ${X.cars.length}` } const q = 'pin p-' + (k[0] === 'b' ? 'b' : k) + cl; if (e.className !== q) e.className = q; set(e.lastChild, t) });
}
function tapPin(k) {
  if (k === 'home') return closeMap(); if (k === 'car') return dealer(mapC); if (k === 'love') return C.STORY[S.ch]?.city === mapC ? story() : toast(S.ch < C.STORY.length ? 'Сейчас история в другом месте' : 'Здесь варят отличный капучино'); biz(mapC, +k[1]);
}
pins.onclick = e => { const b = e.target.closest('.pin'); if (b) tapPin(b.dataset.p) }; $('hm').onclick = closeMap; $('hm').innerHTML = ic('home') + 'Домой'; $('fly').innerHTML = ic('plane') + 'Города';
$('fly').onclick = () => { modal(`<h2>Куда летим?</h2>${C.CITIES.map((c, i) => { const op = C.cityOpen(S, i), n = c.biz.filter((_, j) => C.bizLv(S, i, j)).length; return `<button class="btn ${i === mapC ? 'in' : 'wh'} w" data-c="${i}"><span>${op ? '' : ic('lock') + ' '}${c.n}<small>${op ? `Бизнесов ${n} из 5, машин ${c.cars.filter(q => S.cars.includes(q)).length} из ${c.cars.length}` : `Откроется: ${C.HOMES[c.hs[0]].n.toLowerCase()}`}</small></span></button>` }).join('')}<button class="btn w" id="ok">Остаться</button>`); on('ok', closeM); $('box').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const i = +b.dataset.c; if (!C.cityOpen(S, i)) return toast('Сначала переезд'); closeM(); openMap(i) }) };
function biz(c, j) {
  const [n, own, , say] = C.CITIES[c].biz[j], l = C.bizLv(S, c, j), p = C.bizCost(S, c, j), mx = l > 2, can = S.money >= p, left = (p - S.money) / (C.income(S) || 1);
  modal(`<h2>${n}</h2><p>${l ? ['', 'Теперь это твоё дело.', 'Уже две точки, дела идут.', 'Целая сеть, лучше не бывает.'][l] : `Владелец: ${own}. «${say}»`}</p><div class="ck">${ic('check')}<span class="num">${l ? `Приносит $${fmt(C.bizInc(S, l))}/с, это +${C.BP[l]}% к доходу` : `Будет приносить $${fmt(C.bizInc(S, 1))}/с, это +${C.BP[1]}% к доходу`}</span></div>${l && !mx ? `<div class="ck n">${ic('up')}<span class="num">${l === 1 ? 'Вторая точка' : 'Сеть по городу'}: станет +${C.BP[l + 1]}%</span></div>` : ''}${mx ? '' : `<button class="btn w ${can ? '' : 'dis'}" id="y"><span class="num">${l ? 'Расширить' : 'Выкупить'} за $${fmt(p)}${can ? '' : `<small>Накопится через ${C.dur(left)}</small>`}</span></button>`}<button class="btn wh w" id="n">Закрыть</button>`);
  on('n', closeM); on('y', () => { const r = C.bizBuy(S, c, j); if (!r) return toast(`Не хватает $${fmt(p - S.money)}`); snd(r.full ? 'move' : 'mark'); if (!l) { const x = pinXY(); W.setTown(town(c, S), 1); W.townGo(...x) } save(); if (r.full) { modal(`<h2>${C.CITIES[c].n} твой</h2><p>Все пять бизнесов куплены. Город даёт ещё +5% к доходу.</p><div class="big">${gems('+' + r.g)}</div><button class="btn w" id="ok">Отлично</button>`, 'c'); on('ok', closeM) } else { closeM(); toast(`${n}: ${gems('+' + r.g)}`) } pinUp(); hud() });
}
const pinXY = () => W.townAt();
// экран со студией: сверху название, снизу управление
function play(top, bot) { playOn = true; html.classList.add('stage', 'play'); if (top !== null) $('pt').innerHTML = top; if (bot !== null) $('pb').innerHTML = bot; W.setStage(ST.tick); layout() }
function endPlay() { gen++; clearInterval(pt); cancelAnimationFrame(praf); playOn = false; html.classList.remove('play'); $('pt').innerHTML = $('pb').innerHTML = ''; stageOff(); layout(); hud(); save() }
let pt = 0, praf = 0, gen = 0; const later = (f, ms) => { const g = gen; setTimeout(() => { if (g === gen && playOn) f() }, ms) }; const exit = `<button class="x" id="px" aria-label="Выйти">${ic('x')}</button>`;
function dealer(c, at = null) {
  const X = C.CITIES[c], L = X.cars; let k = Math.max(0, L.indexOf(at ?? S.car)), col = S.paint[L[k]] || 0;
  const go = d => { k = (k + d + L.length) % L.length; col = S.paint[L[k]] || 0; draw() };
  const draw = () => {
    const i = L[k], q = SPEC[i], ow = S.cars.includes(i), p = C.carCost(i), m = (n, v, t) => `<div><small>${n}</small><b class="num">${t}</b><i style="--w:${Math.max(6, Math.min(100, v))}%"></i></div>`; ST.carShow(i, col);
    play(`<div><small>${X.n}, салон ${k + 1} из ${L.length}</small><h2>${C.CARS[i].replace('Mercedes-Benz', '<span style="white-space:nowrap">Mercedes-Benz</span>')}</h2></div>${exit}`, `<div class="pn"><button class="x" id="p1" aria-label="Предыдущая">${ic('left')}</button><div class="paints">${PAINTS.map((x, n) => `<button data-n="${n}" class="${n === col ? 'on' : ''}" style="background:${x || q.c}" aria-label="Цвет ${n + 1}"></button>`).join('')}</div><button class="x" id="p2" aria-label="Следующая">${ic('right')}</button></div><div class="spec">${m('Мощность', q.hp / 15, q.hp + ' л.с.')}${m('До сотни', 100 - q.s * 4.6, String(q.s).replace('.', ',') + ' с')}${m('Для гонок', C.carPow(i) / 1.5, Math.round(C.carPow(i)))}</div><button class="btn w ${ow ? S.car === i && (S.paint[i] || 0) === col ? 'wh' : 'in' : S.money >= p ? '' : 'dis'}" id="pb1"><span class="num">${ow ? S.car === i ? (S.paint[i] || 0) === col ? 'Стоит у дома' : 'Перекрасить' : 'Поставить у дома' : `Купить за $${fmt(p)}<small>Доход +2% навсегда</small>`}</span></button>${S.car === i ? '<button class="btn gm w" id="pb2">В гонку</button>' : ''}`);
    on('px', endPlay); on('p1', () => go(-1)); on('p2', () => go(1)); $('pb').querySelectorAll('[data-n]').forEach(b => b.onclick = () => { col = +b.dataset.n; draw() }); on('pb2', raceStart);
    on('pb1', () => { if (S.cars.includes(i)) { S.car = i; S.paint[i] = col } else if (C.carBuy(S, i)) { S.paint[i] = col; snd('move'); toast(`${C.CARS[i]} твоя, ${gems('+5')}`) } else return toast(`Не хватает $${fmt(p - S.money)}`); sync(); save(); draw() });
  };
  draw();
}
const bars = (a, b) => `<div class="vs"><div><small>Ты</small><i style="--w:${a / 1.5}%"></i></div><div><small>Соперник</small><i style="--w:${b / 1.5}%;--c:#ff6b4a"></i></div></div>`;
// гонка: пять переключений, лови зелёную зону
function raceStart() {
  if (ses) return toast('Сначала закончи занятие'); if (S.car < 0) { toast('Для гонки нужна машина, автосалон на карте'); if (mapC === null) openMap(); return }
  if (tab) show(null); const [n, hc] = C.rival(S), my = C.carPow(S.car), his = C.carPow(hc); ST.race(S.car, S.paint[S.car] || 0, hc);
  play(`<div><small>Гонка ${S.race + 1}</small><h2>${n}</h2></div>${exit}`, `<p>${C.CARS[S.car]} против ${C.CARS[hc]}. Нажимай «Передача», когда стрелка в зелёной зоне: пять раз.</p>${bars(my, his)}<button class="btn w" id="go"><span>На старт<small>${ic('zap')} 2, есть ${S.en}</small></span></button>`); on('px', endPlay);
  on('go', () => {
    if (S.en < 2) return lavka(); S.en -= 2; hud(); let g = 0, x = 0, adv = 0, last = 0, wait = 1.5, lock = true; const N = 5, w = .17 + Math.max(-.06, Math.min(.1, (my - his) / 400)), c = .8, hq = .6 + Math.max(-.2, Math.min(.25, (his - my) / 220));
    $('px')?.remove(); $('pb').innerHTML = `<div class="tach"><i style="left:${(c - w / 2) * 100}%;width:${w * 100}%"></i><i style="left:${(c - w / 7) * 100}%;width:${w / 3.5 * 100}%"></i><b></b></div><div class="dots">${'<i></i>'.repeat(N)}</div><button class="btn w" id="sh1">Приготовься</button>`; layout(); const nd = $('pb').querySelector('.tach b'), dt = $('pb').querySelectorAll('.dots i'), bt = $('sh1');
    const shift = () => { if (lock) return; const d = Math.abs(x - c), q = d < w / 7 + .008 ? 1 : d <= w / 2 + .01 ? .75 : .2; dt[g].className = q > .5 ? 'y' : 'n'; snd(q > .5 ? 'ok' : 'no'); fly(q === 1 ? 'Идеально' : q > .5 ? 'Хорошо' : x < c ? 'Рано' : 'Поздно', innerWidth / 2, innerHeight * .42); adv += q - hq; g++; x = .12; lock = true; wait = .28; if (g >= N) { bt.textContent = 'Финиш'; wait = 1.7 } };
    bt.onpointerdown = shift; bt.onclick = e => { if (!e.detail) shift() };
    const run = t => { const d = Math.min(.05, (t - last) / 1000 || 0); last = t; if (wait > 0 && (wait -= d) <= 0) { if (g >= N) { const win = adv >= 0, r = C.raceEnd(S, win); endPlay(); snd(win ? 'move' : 'ok'); modal(`<h2>${win ? 'Финиш первым' : 'Чуть-чуть не хватило'}</h2><p>${win ? `${n} просит реванш. Следующий: ${C.rival(S)[0]}, ${C.CARS[C.rival(S)[1]]}.` : `${n} впереди на ${Math.max(1, Math.round(-adv * 4))} м. Поможет машина мощнее или точнее нажатия.`}</p><div class="big">${gems('+' + r.g)}</div><div class="num">+$${fmt(r.m)}</div><button class="btn w" id="ag">Ещё заезд</button><button class="btn wh w" id="ok">Готово</button>`, 'c'); on('ok', closeM); on('ag', () => { closeM(); raceStart() }); return } lock = false; bt.textContent = 'Передача' }
      if (!lock) { x += d * (.62 + g * .09); if (x >= 1) { x = 1; shift() } } nd.style.left = x * 100 + '%'; ST.raceSet(g >= N ? 26 : lock && !g ? 0 : 8 + g * 4 + x * 3, adv * 2.2); praf = requestAnimationFrame(run) }; praf = requestAnimationFrame(run);
  });
}
// бой с тем, кто забил: он сыплет отговорками, ты отвечаешь
function duelStart() {
  if (ses) return toast('Сначала закончи занятие'); if (tab) show(null); const n = S.twin, can = C.twinCan(S), nm = C.TWIN[n % C.TWIN.length], need = C.twinHits(S); ST.duel(S);
  const top = (a, b) => `<div><small>Тот, кто забил, ${n + 1} ступень</small><h2>«${nm}»</h2>${a === undefined ? '' : `<div class="hp2"><span>${ic('heart').repeat(a)}</span><i style="--w:${b / need * 100}%"></i></div>`}</div>`;
  play(top() + exit, `<p>Это ты, но сдался в первый же день. Пока ты поднял ${S.st.buy} уровней навыков, он посмотрел ${Math.floor(S.st.buy * .7) + 6} серий. Отвечай на отговорки так, как ответил бы ты сегодняшний.</p><p class="soft">Нужно ударов: ${need}, чем выше твой уровень, тем меньше. Победа даёт +2% к доходу навсегда. Побед: ${S.twin}.</p>${can ? `<button class="btn w" id="go"><span>Выйти против себя<small>${ic('zap')} 2, есть ${S.en}</small></span></button>` : `<button class="btn w dis" id="go">Нужен ${C.twinNeed(n)} уровень, у тебя ${C.clv(S)}</button>`}`); on('px', endPlay);
  on('go', () => {
    if (!can) return toast('Прокачай навыки, и двойник снова попадётся'); if (S.en < 2) return lavka(); S.en -= 2; hud(); let hp = 3, hit = 0, i = 0; const Q = EXC.map(q => [Math.random(), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]), T = 11;
    const next = () => { const [e, ...a] = Q[i++ % Q.length], o = a.map((x, k) => [Math.random(), x, !k]).sort((a, b) => a[0] - b[0]); let left = T, done = false; play(top(hp, need - hit), `<div class="exc">${e}</div><div class="tm"><i></i></div>${o.map(([, [t, s], ok], k) => `<button class="btn wh w an" data-k="${k}" style="--c:${C.SK[s].col}"><em>${ic(C.SK[s].ic)}</em><span>${t}</span></button>`).join('')}`);
      const say = (k) => { if (done) return; done = true; clearInterval(pt); const ok = k !== null && o[k][2], bs = $('pb').querySelectorAll('.an'); bs.forEach((b, j) => b.classList.add(o[j][2] ? 'yes' : j === k ? 'nope' : 'dim')); if (ok) hit++; else hp--; ST.blow(ok); snd(ok ? 'mark' : 'no'); fly(ok ? 'В точку' : k === null ? 'Время вышло' : 'Отговорка', innerWidth / 2, innerHeight * .3); $('pt').innerHTML = top(hp, need - hit);
        later(() => { if (hit < need && hp > 0) return next(); const win = hp > 0, r = C.twinEnd(S, win); ST.duelEnd(win); snd(win ? 'move' : 'no'); save(); hud(); play(null, `<h2>${win ? 'Ты сильнее себя вчерашнего' : 'Сегодня он победил'}</h2><p>${win ? 'Доход +2% навсегда.' : 'Он доволен и снова лёг. Возвращайся, когда разозлишься.'} ${gems('+' + r.g)}</p><button class="btn w" id="ag">${win ? 'Следующая ступень' : 'Реванш'}</button><button class="btn wh w" id="ok">Готово</button>`); on('ag', duelStart); on('ok', endPlay) }, ok ? 1050 : 1700) };
      $('pb').querySelectorAll('.an').forEach(b => b.onclick = () => say(+b.dataset.k)); const bar = $('pb').querySelector('.tm i'); clearInterval(pt); pt = setInterval(() => { if (document.hidden) return; left -= .1; bar.style.transform = `scaleX(${Math.max(0, left / T)})`; if (left <= 0) say(null) }, 100) };
    next();
  });
}
// показ: три судьи, у каждого своё желание на сегодня
function showStart() {
  if (ses) return toast('Сначала закончи занятие'); const w = C.wishes(S), can = C.showCan(S), sc = k => C.wishScore(S, w[k][1]); show(null); ST.fit(S);
  play(`<div><small>${can ? 'Показ дня' : 'Следующий показ завтра'}</small><h2>Угоди трём судьям</h2></div>${exit}`, `${w.map(([p, q]) => `<div class="say">${pic(p)}<div><b>${WHO[p]}</b><p>${C.wishText(q)}</p></div></div>`).join('')}<div class="ans" style="grid-template-columns:1fr 1fr"><button class="btn wh" id="dr">Переодеться</button><button class="btn ${can ? 'gm' : 'dis'}" id="go">На подиум</button></div><p class="soft">Лучший результат: ${S.show} из 30</p>`); on('px', endPlay); on('dr', () => { endPlay(); show('me') });
  on('go', () => { if (!can) return toast('Сегодня уже выступал, новые желания завтра'); ST.show(S); play('<div><h2>Твой выход</h2></div>', `<div class="cards">${w.map(([p]) => `<div>${pic(p)}<b>?</b></div>`).join('')}</div>`); const r = C.showEnd(S); save(); const b = $('pb').querySelectorAll('.cards b'); r.p.forEach((v, i) => later(() => { b[i].textContent = v; b[i].className = 'pop'; snd(v > 7 ? 'mark' : 'ok') }, 4300 + i * 750));
    later(() => { play(`<div><h2>${r.t >= 30 ? 'Зал встал' : r.t >= 20 ? 'Аплодисменты' : 'Вежливые хлопки'}</h2></div>`, `<div class="cards">${w.map(([p], i) => `<div>${pic(p)}<b>${r.p[i]}</b></div>`).join('')}</div><div class="big c">${gems('+' + r.g)}</div><button class="btn w" id="ok">Готово</button>`); on('ok', endPlay) }, 6900) });
}
const pic = k => spr('img/who.webp', 'LPGZ'.indexOf(k), 4, 1);
// лавка: энергия и ускорения
function lavka() {
  const c = C.enCost(S), mx = C.enMax(S), row = (i, n, d, id, p, ok) => `<div class="row">${i3(i)}<div><b>${n}</b><small class="num">${d}</small></div><button class="btn ${ok ? 'gm' : 'dis'}" data-g="${id}">${ic('gem')}${p}</button></div>`, g = C.GEMS;
  modal(`<div class="mh"><h2>Лавка</h2><span class="num">${gems(S.gems)}</span></div><div class="enb">${i3('can')}<div><b class="num">Энергия ${S.en} из ${mx}</b><small>${S.en >= mx ? 'Полная. Купленная ложится сверху' : `Плюс одна через ${C.dur(C.EN_T - S.enT)}`}</small></div><button class="btn gm ${S.gems >= c ? '' : 'dis'}" data-g="en"><span>+10<small>${ic('gem')} ${c}</small></span></button></div><div>${g.filter(x => x.h).map(x => row('time', x.t, `Сразу +$${fmt(C.income(S) * x.h * 3600)}`, x.id, x.c, S.gems >= x.c)).join('')}${row('boost', g[3].t, 'Можно копить подряд', 'x2', g[3].c, S.gems >= g[3].c)}${S.fund ? row('news', g[4].t, `Новостей ждёт: ${S.fund.ev} из 3`, 'ev', g[4].c, S.gems >= g[4].c && S.fund.ev < 3) : ''}</div><p class="soft">Кристаллы дают задания, бои, гонки, показы и твои дела из жизни. За деньги ничего не продаётся.</p><button class="btn w wh" id="ok">Закрыть</button>`); on('ok', closeM);
  $('box').querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const id = b.dataset.g, t = b.getBoundingClientRect(); if (id === 'en') { const n = C.enBuy(S); if (!n) return toast(`Не хватает ${gems(c - S.gems)}`); snd('gem'); fly('+10 ' + ic('zap'), t.left, t.top) } else { const r = C.gemBuy(S, id, now()); if (!r) return toast(id === 'ev' && S.fund.ev > 2 ? 'Сначала разбери три новости' : 'Не хватает кристаллов'); snd('mark'); fly(r.m ? '+$' + fmt(r.m) : 'Есть', t.left, t.top) } save(); hud(); const y = $('box').scrollTop; lavka(); $('box').scrollTop = y });
}
// сюжет
function story() {
  const c = C.STORY[S.ch]; if (!c) return toast('История рассказана. Но жизнь продолжается'); if (!C.chReady(S)) return modal(`<h2>${c.t}</h2><p>Продолжение истории откроется, когда будет: ${C.chLack(S).join(', ')}.</p><button class="btn w" id="ok">Понятно</button>`), on('ok', closeM);
  let i = 0; const line = (k, t) => `<div class="say ${k === 'M' ? 'me' : ''}">${k === 'M' ? '' : pic(k)}<div><b>${k === 'M' ? esc(S.name) : WHO[k]}</b><p>${t}</p></div></div>`;
  const step = () => { const last = i === c.s.length - 1; modal(`<h2>${c.t}</h2>${c.s.slice(Math.max(0, i - 1), i + 1).map(x => line(...x)).join('')}${last ? c.pick.map((p, k) => `<button class="btn ${c.cost && S.gems < c.cost ? 'dis' : 'wh'} w" data-v="${k}"><span>${p[0]}${c.cost ? `<small>Кольцо: ${ic('gem')} ${c.cost}</small>` : ''}</span></button>`).join('') + (c.cost && S.gems < c.cost ? '<button class="btn wh w" id="n">Вернусь позже</button>' : '') : '<button class="btn w" id="nx">Дальше</button>'}`); on('n', closeM); on('nx', () => { i++; snd('buy'); step() });
    $('box').querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const k = +b.dataset.v, p = c.pick[k]; if (!C.chDone(S, k)) return toast(`На кольцо не хватает ${gems(c.cost - S.gems)}`); snd('mark'); save(); sync(); hud(); const who = c.s.filter(x => x[0] !== 'M').at(-1)[0];
      modal(`<h2>${c.t}</h2>${line('M', p[0])}${line(who, p[2])}<div class="big">${gems('+' + c.g)}${p[1] ? ` <span class="g">${ic('heart')} +${p[1]}</span>` : ''}</div>${c.love === 1 ? '<p>Лера теперь живёт с тобой. Загляни домой.</p>' : ''}${p[1] ? `<p class="soft">Каждое сердце добавляет 1% к доходу. Всего ${S.hearts}.</p>` : ''}<button class="btn w" id="ok">Дальше живём</button>`); on('ok', () => { closeM(); if (mapC !== null) openMap(mapC) }) }) };
  step();
}
$('st').onclick = () => { if (C.chReady(S) && mapC === null) { const c = C.STORY[S.ch].city; if (C.cityOpen(S, c)) openMap(c) } story() };
function addReal() {
  const idea = ['Тренировка', 'Читал 20 минут', 'Заполнил журнал сделок', 'Лёг до полуночи', 'Без сделок на эмоциях', 'Прогулка'].filter(t => !S.real.some(r => r.t === t));
  modal(`<h2>Новое дело</h2><p class="soft">Что хочешь делать каждый день?</p><input type="text" id="rt" maxlength="40" placeholder="Например, тренировка" autocomplete="off"><div class="pick" style="margin:0">${idea.map(t => `<button>${t}</button>`).join('')}</div><button class="btn w" id="y">Добавить</button><button class="btn wh w" id="n">Отмена</button>`);
  $('box').querySelectorAll('.pick button').forEach(b => b.onclick = () => $('rt').value = b.textContent); on('n', closeM); on('y', () => { const t = $('rt').value.trim(); if (!t) return $('rt').focus(); S.real.push({ t, s: 0, last: 0, c: 0 }); closeM(); save(); draw(true) });
}

// фонд
function fundStart() {
  if (!C.fundCan(S)) return toast(`Нужен трейдинг ${C.FUND_AT} уровня`); if (S.money < C.fundPrice(S)) return toast(`Не хватает $${fmt(C.fundPrice(S) - S.money)}`);
  modal(`<h2>Как назовёшь фонд?</h2><input type="text" id="fn" maxlength="18" value="${esc(S.name)} Капитал" autocomplete="off"><button class="btn fu w" id="y">Открыть за $${fmt(C.fundPrice(S))}</button><button class="btn wh w" id="n">Отмена</button>`);
  on('n', closeM); on('y', () => { const n = $('fn').value.trim() || 'Мой фонд'; if (!C.fundOpen(S, n)) return toast('Не хватает денег'); closeM(); snd('move'); sync(); W.yay(); toast(`Фонд открыт: ${gems(20)}`); save(); draw(true); hud() });
}
function vote() {
  const F = S.fund, N = C.NEWS.length, q = C.NEWS[(F.i * 5 + Math.floor(S.born) % N) % N], o = q[1].map((t, i) => [Math.random(), t, i]).sort((a, b) => a[0] - b[0]);
  modal(`<h2>Инвесткомитет</h2><p style="font-size:19px;font-weight:600;line-height:1.3">${q[0]}</p><p class="soft">Куда ставим фонд?</p>${o.map(x => `<button class="btn wh w" data-v="${x[2]}">${x[1]}</button>`).join('')}`);
  $('box').querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const ok = b.dataset.v === '0', r = C.fundVote(S, ok); if (!r) return closeM(); snd(ok ? 'mark' : 'no'); save(); hud();
    modal(`<h2>${ok ? 'Верный расчёт' : 'Мимо'}</h2><p>${ok ? '' : `Лучше было: <b>${q[1][0].toLowerCase()}</b>. `}${q[2]}</p><div class="big num">+$${fmt(r.m)}</div><p>в кассу фонда и ${gems('+' + r.g)}</p><p class="soft">Это типичная реакция из учебника. Живой рынок может пойти иначе, если новость уже в цене.</p>${F.ev ? `<button class="btn gm w" id="nx">Следующая новость</button>` : ''}<button class="btn wh w" id="ok">Готово</button>`, 'c'); on('nx', vote); on('ok', () => { closeM(); draw(true) }) });
}
$('fd').onclick = () => show('fd');

// занятия и мини-игры
let ses = null; const SES = 6;
function startSes(id) { if (ses) return toast('Сначала закончи текущее занятие'); if (S.en < 1) return noEn(); ses = { id, t: 0, on: false }; show(null); W.goTo(id, SES, () => { const r = C.session(S, id); ses = null; if (r) { snd('ok'); flyMe('+$' + fmt(r.m)); W.yay() } save(); hud() }) }
const noEn = () => { toast('Энергия кончилась'); lavka() };
function startGame(k) {
  if (S.en < 2) return noEn(); S.en -= 2; if (k === 'deal') S.st.deal++; hud(); save(); modal(''); stop = GM[k]($('box'), (score, txt, res) => {
    stop?.(); stop = null; if (res) S.st.dealOk += res.filter(Boolean).length; const r = C.gameEnd(S, k, score); snd(score >= .6 ? 'mark' : 'ok'); save(); hud();
    modal(`<h2>${score >= 1 ? 'Без единой ошибки' : score >= .6 ? 'Хорошо' : 'Есть куда расти'}</h2><p>${txt}</p><div class="big num">+$${fmt(r.m)}</div>${r.g ? `<div class="big">${gems('+' + r.g)}</div>` : ''}<button class="btn w ${S.en < 2 ? 'dis' : ''}" id="ag"><span>Ещё раз<small>${ic('zap')} 2, осталось ${S.en}</small></span></button><button class="btn wh w" id="ok">Готово</button>`, 'c'); on('ok', () => { closeM(); W.yay(); draw(true) }); on('ag', () => S.en < 2 ? noEn() : startGame(k));
  }, snd);
}

// верхняя панель и метки над местами
$('gear').innerHTML = i3('gear'); $('du').onclick = duelStart; $('ra').onclick = raceStart; $('sw').onclick = showStart; $('idea').innerHTML = ic('bulb');
$('tags').innerHTML = C.SKILLS.map(s => `<button class="tag" id="t-${s.id}" style="--c:${s.col}"></button>`).join(''); const tags = C.SKILLS.map(s => $('t-' + s.id)), tsig = {};
const set = (e, h) => { if (e._h !== h) { e._h = h; e.innerHTML = h } };
function hud() {
  const t = now(), l = C.clv(S), b = C.boosted(S, t); set($('lv').firstChild, l); $('lv').style.setProperty('--p', C.sum(S) % 5 * 20 + '%'); set($('nm'), `${esc(S.name || 'Ты')}<small>${C.rank(S)}</small>`);
  set($('en'), `${i3('bolt')}${S.en}<em>${ic('plus')}</em>`); set($('gm'), `${i3('gem')}${S.gems}<em>${ic('plus')}</em>`); set($('cash').lastChild, `$${fmt(C.income(S) * b)} в секунду`);
  const rail = (id, k, txt, off, n) => { const e = $(id); e.className = 'rb' + (off ? ' off' : ''); set(e, `${i3(k)}<span>${txt}</span>${n ? `<u>${n}</u>` : ''}`) }, sm = x => C.dur(x).replace(/ \d+ с$/, m => x < 600 ? m : '');
  rail('boost', 'boost', b > 1 ? sm(S.boostTo - t) : t > S.boostCd ? 'Доход ×2' : sm(S.boostCd - t), b <= 1 && t <= S.boostCd, b <= 1 && t > S.boostCd ? 1 : 0);
  const F = S.fund; $('fd').hidden = !S.lv.trade; rail('fd', 'fund', F ? `Фонд ${C.fundLv(S)}` : 'Фонд', !F && !C.fundCan(S), F ? F.ev : C.fundCan(S) ? 1 : 0);
  const cp = C.STORY[S.ch], rd = C.chReady(S); $('st').hidden = !cp; if (cp) rail('st', 'love', 'История', !rd, rd ? 1 : 0); $('du').hidden = !S.lv.mind; rail('du', 'duel', 'Двойник', !C.twinCan(S), C.twinCan(S) ? 1 : 0); $('ra').hidden = !S.cars.length; rail('ra', 'race', 'Гонка', S.en < 2, 0); $('sw').hidden = !S.wo.length; rail('sw', 'show', 'Показ', !C.showCan(S), C.showCan(S) ? 1 : 0); pinUp();
  C.SKILLS.forEach((s, i) => { const e = tags[i], lv = S.lv[s.id], op = C.open(S, s), up = op && lv < C.cap(S) && S.money >= C.cost(S, s.id); e.hidden = !op; e.style.display = op ? '' : 'none'; e.className = 'tag' + (lv ? '' : ' no') + (up ? ' up' : ''); set(e, `${ic(s.ic)}<span class="num">${lv || '$' + fmt(s.c)}</span>`); e.setAttribute('aria-label', s.n) });
  const q = S.q.map((q, i) => [Math.min(1, C.qNow(S, q) / q.n), q, i]).sort((a, b) => S.qn <= 12 ? (b[0] >= 1) - (a[0] >= 1) || a[2] - b[2] : b[0] - a[0])[0]; if (q) { const ok = q[0] >= 1; $('q').className = ok ? 'ok' : ''; $('q').dataset.i = q[2]; $('q').style.setProperty('--w', q[0] * 100 + '%'); set($('q'), `<span>${ok ? 'Готово: ' : ''}${C.qText(q[1])}<i></i></span><b class="g">${ic('gem')} ${q[1].r}</b>`) }
  const hbN = C.HABITS.filter(h => (S.hab[h.id] || 0) < h.max && (!h.s || C.open(S, C.SK[h.s])) && S.gems >= C.habCost(S, h.id)).length, N = { sk: hbN, ts: S.q.filter(q => C.qNow(S, q) >= q.n).length + (S.day ? (!S.day.login) + C.DAILY.filter((d, i) => !S.day.got.includes(i) && (S.day.c[d.k] || 0) >= d.n).length + (!S.day.chest && S.day.got.length === 4) : 0), mp: C.CITIES.reduce((a, c, i) => a + (C.cityOpen(S, i) ? c.biz.filter((_, j) => C.bizLv(S, i, j) < 3 && S.money >= C.bizCost(S, i, j)).length : 0), 0), me: 0, mv: C.needOk(S) && S.money >= C.homeCost(S) ? 1 : 0 };
  document.querySelectorAll('#nav button').forEach(b => { const u = b.lastChild, n = N[b.dataset.t]; u.hidden = !n; u.textContent = n });
}
$('who').onclick = () => show('me'); $('gm').onclick = lavka; $('en').onclick = lavka;
$('boost').onclick = () => { const t = now(); if (S.boostTo > t) return toast('Доход уже удвоен'); if (S.boostCd > t) return toast(`Снова бесплатно через ${C.dur(S.boostCd - t)}`); S.boostTo = t + 1800; S.boostCd = t + 4 * 3600; snd('mark'); W.yay(); toast('Доход ×2 на 30 минут'); save(); hud() };
$('q').onclick = () => { const i = +$('q').dataset.i, q = S.q[i]; if (!q) return; const g = C.claimQ(S, i); if (g) { snd('gem'); fly('+' + g + ' ' + ic('gem'), innerWidth / 2, innerHeight - 160); save(); return hud() } if (q.k === 'lvl') show('sk', q.s); else if (q.k === 'home') show('mv'); else if (q.k === 'hab') show('hb'); else if (q.k === 'fb' || q.k === 'fev') show('fd'); else if (q.k === 'biz') openMap(); else if (q.k === 'duel') duelStart(); else if (q.k === 'race') raceStart(); else if (q.k === 'show') showStart(); else if (q.k === 'buy') show('sk'); else if (q.k === 'idea') toast('Идея появится над головой персонажа, нажми на неё'); else if (q.k === 'deal') { if (S.lv.trade) show('sk', 'trade'); else show('sk') } else show('sk', 'body') };
// музыка: свои треки или встроенный бит
function musicUI(bad) {
  const m = $('mu'); if (!m) return; const s = MU.info();
  m.innerHTML = `<h3>Музыка</h3><div class="ans" style="grid-template-columns:1fr 1fr"><button class="btn in" id="mt">${s.on ? 'Выключить' : 'Включить'}</button><label class="btn w" for="mf" style="margin:0">Добавить треки</label></div><input type="file" id="mf" accept="audio/*,.mp3,.m4a,.wav" multiple hidden><input type="range" id="mv" min="0" max="1" step=".05" value="${s.v}" aria-label="Громкость музыки" style="width:100%;height:44px;accent-color:#d9267d"><p class="soft">${bad ? 'Этот файл не играет. Возьми обычный MP3 или M4A без защиты.' : MU.list.length ? 'Треки лежат только на этом телефоне.' : 'Сейчас играет встроенный бит. Добавь свои MP3 или M4A, и играть будут они.'}</p>${MU.list.map(t => `<div style="display:flex;gap:8px;margin-top:8px"><button class="btn ${s.on && t.id === s.now ? 'in' : 'wh'}" data-mp="${t.id}" style="flex:1;min-width:0;justify-content:flex-start"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(t.n)}</span></button><button class="btn wh" data-md="${t.id}" aria-label="Удалить ${esc(t.n)}">${ic('x')}</button></div>`).join('')}`;
  $('mt').onclick = MU.toggle; $('mv').oninput = e => MU.vol(+e.target.value); $('mf').onchange = async e => { const r = await MU.add([...e.target.files]); toast(!r.n ? 'Нужен звуковой файл: MP3 или M4A' : r.mem ? 'Играет, но браузер не сохранил трек' : `Добавлено треков: ${r.n}`); musicUI() };
  m.querySelectorAll('[data-mp]').forEach(b => b.onclick = () => { if (!MU.info().on) MU.toggle(); MU.play(+b.dataset.mp) }); m.querySelectorAll('[data-md]').forEach(b => b.onclick = () => MU.del(+b.dataset.md));
}
MU.onChange(musicUI);
$('gear').onclick = () => {
  const st = matchMedia('(display-mode:standalone)').matches || navigator.standalone, inA = self !== top || /claude/.test(location.hostname);
  modal(`<h2>Настройки</h2><div id="mu"></div><button class="btn wh w" id="sn">Звук: ${S.snd ? 'включён' : 'выключен'}</button>${st || inA ? '' : `<div><h3>На экран «Домой»</h3><p>iPhone: в Safari нажми «Поделиться», потом «На экран Домой». Android: в меню Chrome выбери «Установить приложение».</p></div>`}<div><h3>Перенести прогресс</h3><p class="soft">Скопируй код здесь и вставь в игре на другом телефоне или по другому адресу.</p></div><textarea id="cd" rows="3" placeholder="Вставь сюда код"></textarea><div class="ans" style="grid-template-columns:1fr 1fr"><button class="btn in" id="cp">Скопировать мой код</button><button class="btn in" id="ps">Загрузить код</button></div>${saveOk ? '' : '<p style="color:#c42a2a">Браузер не даёт сохранять прогресс. Проверь, что это не приватная вкладка.</p>'}<button class="btn wh w" id="rs">Начать заново</button><button class="btn w" id="ok">Готово</button>`);
  musicUI(); on('ok', closeM); on('sn', () => { S.snd = !S.snd; $('sn').textContent = `Звук: ${S.snd ? 'включён' : 'выключен'}`; if (S.snd) snd('ok'); save() });
  on('cp', async () => { const t = pack(); $('cd').value = t; try { await navigator.clipboard.writeText(t); toast('Код скопирован') } catch (e) { $('cd').select(); toast('Код в поле: выдели и скопируй') } });
  on('ps', () => { const s = unpack($('cd').value); if (!s) return toast('Код не подошёл. Скопируй его целиком'); modal(`<h2>Загрузить этот прогресс?</h2><p>${esc(s.name)}, ${C.clv(s)} уровень, ${C.HOMES[s.home]?.n.toLowerCase()}. Текущий прогресс здесь заменится.</p><button class="btn w" id="y">Загрузить</button><button class="btn wh w" id="n">Отмена</button>`); on('n', closeM); on('y', () => { S = s; save(); dead = true; location.reload() }) });
  on('rs', () => { modal(`<h2>Начать заново?</h2><p>Пропадёт всё: ${C.clv(S)} уровень, ${S.gems} кристаллов, ${C.HOMES[S.home].n.toLowerCase()}. Вернуть можно будет только по коду.</p><button class="btn in w" id="y">Стереть и начать</button><button class="btn wh w" id="n">Оставить</button>`); on('n', closeM); on('y', () => { dead = true; try { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '-2') } catch (e) { } location.reload() }) });
};

// идеи: появляются раз в минуту-полторы и висят 20 секунд
let idT = 40, idOn = 0; $('idea').onclick = () => { if (!idOn) return; idOn = 0; idT = 60 + Math.random() * 40; $('idea').style.display = 'none'; const r = C.idea(S), [x, y] = W.head(); snd('gem'); fly(r.g ? '+' + r.g + ' ' + ic('gem') : '+$' + fmt(r.m), x, y - 40); save(); hud() };

// касания сцены: двигать, приближать двумя пальцами, нажать на предмет
const P = new Map(); let moved = 0, pd = 0; const cv = $('cv');
cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) moved = 0; pd = 0 };
cv.onpointermove = e => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (ST.mode()) { if (P.size === 1) ST.spin(dx); moved = 99; return } if (P.size === 1) { if (moved > 8 && !one && tab !== 'me') W.pan(dx, dy) } else { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) W.zoom(d / pd); pd = d; moved = 99 } };
cv.onpointerup = cv.onpointercancel = e => { P.delete(e.pointerId); pd = 0; if (e.type === 'pointerup' && moved < 9 && !P.size && !ST.mode()) { if (mapC !== null) { const p = W.townHit(e.clientX, e.clientY); if (p) { let b = null, m = 3; for (const k in spots) { const d = Math.hypot(spots[k][0] - p[0], spots[k][2] - p[1]); if (d < m) { m = d; b = k } } if (b && pin.some(q => q[0] === b)) tapPin(b) } return } const h = W.hit(e.clientX, e.clientY); if (h === 'me') show('me'); else if (h === 'fund') show('fd'); else if (h) show('sk', h); else if (tab) show(null) } };
cv.onwheel = e => { W.zoom(e.deltaY > 0 ? .92 : 1.08) };
$('tags').onclick = e => { const b = e.target.closest('.tag'); if (b) show('sk', b.id.slice(2)) }; document.addEventListener('gesturestart', e => e.preventDefault());

function start() {
  let pick = `<h2>Кто будет расти?</h2><p>Начинаешь в комнате в общаге с парой гантелей. Дальше всё зависит от тебя.</p><input type="text" id="un" maxlength="14" placeholder="Имя" autocomplete="off"><div id="lk"></div><button class="btn w" id="ok">Начать</button>`; modal(pick);
  const d = () => { $('lk').innerHTML = lookUI() }; d(); $('lk').onclick = e => { const b = e.target.closest('[data-look]'); if (!b) return; const [k, v] = b.dataset.look.split(':'); S.look[k] = +v; sync(); d() };
  on('ok', () => { S.name = $('un').value.trim() || 'Герой'; S.born = now(); closeM(); snd('mark'); W.yay(); save(); hud(); navigator.storage?.persist?.().catch(() => { }) });
}
const TAUNT = ['Ну зачем вернулся? Хорошо же лежали.', 'Я тут без тебя сериал досмотрел. Все девять сезонов.', 'Давай сегодня ничего не делать. Опять.', 'Я твою яичницу съел. И диван продавил.', 'Рынок упал, поднялся, а я проспал и то, и другое.'];
function back() { const r = C.away(S, now()); S.last = now(); if (r && r.dt > 90 && r.m > 1) { modal(`<h2>Пока тебя не было</h2><p>Прошло ${C.dur(r.dt).replace(/ \d+ с$/, '')}. Навыки работали и заработали:</p><div class="big num">$${fmt(r.m)}</div>${r.fm ? `<p class="num">И в кассу фонда: $${fmt(r.fm)}</p>` : ''}${r.full ? `<p class="soft">Больше ${C.dur(C.offCap(S)).replace(' 0 мин', '')} не копится. Привычка «Пассивный доход» увеличит запас.</p>` : ''}<div class="say" style="text-align:left">${pic('Z')}<div><b>Тот, кто забил</b><p>${TAUNT[Math.floor(Math.random() * TAUNT.length)]}</p></div></div><button class="btn w" id="ok">Забрать</button>`, 'c'); on('ok', () => { closeM(); snd('gem') }) } day() }
function day() { if (C.newDay(S, new Date()) && S.born) save(); const h = new Date().getHours(); W.setNight(h >= 21 || h < 6) }

C.fillQ(S); if (S.born) back(); else day(); sync(); hud(); layout(); if (isNew) start();
let lt = performance.now(), acc = 0, sv = 0, ht = 0;
function loop(t) {
  requestAnimationFrame(loop); if (document.hidden) return; acc = t - lt; if (acc < 24) return; const dt = Math.min(1, acc / 1000); lt = t;
  if (S.born) { C.tick(S, dt, now()); if (RICH) rich() } W.frame(Math.min(.06, dt)); set($('cash').firstChild, RICH ? '$ без конца' : '$' + fmt(S.money));
  if ((ht += dt) > .25) { ht = 0; hud(); draw() } if ((sv += dt) > 5) { sv = 0; save(); day() }
  if (mapC !== null) pin.forEach((p, i) => { const q = spots[p[0]], [x, y] = W.spot(...q); pins.children[i].style.transform = `translate(${(x - 22).toFixed(1)}px,${(y - 52).toFixed(1)}px)` });
  if (!tab && !playOn && mapC === null) C.SKILLS.forEach((s, i) => { if (!C.open(S, s)) return; const [x, y] = W.at(s.id), e = tags[i], w = e.offsetWidth; e.style.transform = `translate(${Math.max(4, Math.min(innerWidth - w - 4, x - w / 2)).toFixed(1)}px,${(y - 16).toFixed(1)}px)` });
  const [hx, hy] = W.head(); if (S.born && !tab && !playOn && mapC === null && !$('mod').classList.contains('on')) { if (idOn) { if ((idOn -= dt) <= 0) { idOn = 0; idT = 50; $('idea').style.display = 'none' } } else if (!ses && (idT -= dt) <= 0) { idOn = 20; $('idea').style.display = 'grid' } } if (idOn) { $('idea').style.display = tab || playOn || mapC !== null ? 'none' : 'grid'; $('idea').style.transform = `translate(${hx - 26}px,${hy - 62 + Math.sin(t / 250) * 4}px)` }
  const se = $('ses'); if (ses && !tab) { if (W.act() !== 'walk') ses.t += dt; se.style.display = 'block'; set(se, `${C.SK[ses.id].act}<i></i>`); se.style.setProperty('--w', Math.min(100, ses.t / SES * 100) + '%'); se.style.transform = `translate(${hx - 56}px,${hy - 44}px)` } else se.style.display = 'none';
}
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else { lt = performance.now(); if (S.born) { if ($('mod').classList.contains('on')) { C.away(S, now()); S.last = now(); day() } else back() } hud(); draw() } }); addEventListener('pagehide', save); addEventListener('pageshow', () => { lt = performance.now() });
requestAnimationFrame(t => { lt = t - 30; loop(t); $('ld').remove(); layout() }); document.fonts?.ready.then(layout);
if (self === top && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
if (/[?&]test/.test(location.search)) self.T = { ST, lavka, duelStart, raceStart, showStart, endPlay, openMap, story, biz, dealer, get S() { return S }, C, W, show, hud, draw, sync };
