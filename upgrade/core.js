// Правила и экономика игры. Без экрана: этот же файл гоняет симуляция баланса.
import { STORY } from './story.js';
export { STORY };
export const SKILLS = [
  { id: 'body', n: 'Тело', item: 'Тренажёр', act: 'Тренировка', ic: 'dumbbell', c: 5, i: .6, home: 0, col: '#ff6b4a', game: 'gym' },
  { id: 'mind', n: 'Ум', item: 'Библиотека', act: 'Чтение', ic: 'book', c: 60, i: 2.5, home: 0, col: '#3d8bfd', game: 'quiz' },
  { id: 'trade', n: 'Трейдинг', item: 'Рабочее место', act: 'Разбор графиков', ic: 'chart', c: 750, i: 22, home: 0, col: '#12a876', game: 'deal' },
  { id: 'sleep', n: 'Сон', item: 'Кровать', act: 'Дневной сон', ic: 'moon', c: 1e4, i: 210, home: 1, col: '#6c63d9' },
  { id: 'food', n: 'Питание', item: 'Кухня', act: 'Готовка', ic: 'pot', c: 1.4e5, i: 2.1e3, home: 1, col: '#f09a1a' },
  { id: 'style', n: 'Стиль', item: 'Гардероб', act: 'Примерка', ic: 'shirt', c: 2e6, i: 2.2e4, home: 2, col: '#e0499a' },
  { id: 'will', n: 'Воля', item: 'Место для медитации', act: 'Медитация', ic: 'flower', c: 3e7, i: 2.4e5, home: 2, col: '#1ba7b8' },
  { id: 'net', n: 'Связи', item: 'Диван для гостей', act: 'Созвон', ic: 'users', c: 4.5e8, i: 2.6e6, home: 3, col: '#a3622c' }
];
export const SK = Object.fromEntries(SKILLS.map(s => [s.id, s]));
const G = 1.15, MARKS = [10, 25, 50, 75, 100, 125, 150, 175, 200];
const H = 3600, D = 24 * H;
// cap: потолок навыков, t: сколько примерно копить на переезд отсюда
export const HOMES = [
  { n: 'Комната в общаге', cap: 25, t: 600 }, { n: 'Студия на окраине', cap: 50, t: 3600 },
  { n: 'Своя однушка', cap: 75, t: 6 * H }, { n: 'Квартира в центре', cap: 100, t: 2.6 * D },
  { n: 'Лофт', cap: 120, t: 15 * D }, { n: 'Таунхаус', cap: 140, t: 45 * D },
  { n: 'Пентхаус', cap: 160, t: 90 * D }, { n: 'Вилла', cap: 180, t: 160 * D },
  { n: 'Дом у океана', cap: 205, t: 260 * D }, { n: 'Свой остров', cap: 1e9, t: 0 }
];
export const HABITS = [
  ...[['body', 'Зарядка с утра'], ['mind', '20 страниц в день'], ['trade', 'Журнал сделок'], ['sleep', 'Отбой до одиннадцати'], ['food', 'Готовлю сам'], ['style', 'Порядок в шкафу'], ['will', 'Холодный душ'], ['net', 'Одно знакомство в неделю']]
    .map(([s, n]) => ({ id: 'h_' + s, n, s, max: 25, c: 10, g: 1.32, d: l => `${SK[s].n}: доход ×${(1 + .5 * l).toFixed(1)}` })),
  { id: 'all', n: 'Планирование недели', max: 30, c: 20, g: 1.3, ic: 'calendar', d: l => `Весь доход +${l * 10}%` },
  { id: 'off', n: 'Пассивный доход', max: 10, c: 15, g: 1.45, ic: 'clock', d: l => `Копится без тебя до ${4 + l * 2} ч` },
  { id: 'en', n: 'Режим дня', max: 10, c: 15, g: 1.45, ic: 'zap', d: l => `Запас энергии ${10 + l * 2}` },
  { id: 'ses', n: 'Фокус без телефона', max: 20, c: 15, g: 1.35, ic: 'target', d: l => `Награда за занятия +${l * 20}%` }
];
export const HB = Object.fromEntries(HABITS.map(h => [h.id, h]));
export const FITS = [
  { n: 'Домашний', c: 0, b: 0 }, { n: 'Спортивный', c: 40, b: 10 }, { n: 'Городской', c: 90, b: 15 }, { n: 'Уличный', c: 160, b: 20 },
  { n: 'Деловой', c: 280, b: 30 }, { n: 'Трейдер с Уолл-стрит', c: 450, b: 40 }, { n: 'Белый костюм', c: 700, b: 55 }, { n: 'Чёрное золото', c: 1200, b: 80 }
];
// магазин бреда: s: куда надевается, b: прибавка к доходу навсегда
export const WEAR = [
  ['pan', 'Кастрюля-шлем', 'head', 20, 2], ['cone', 'Дорожный конус', 'head', 35, 3], ['melon', 'Поларбуза', 'head', 50, 3], ['fish', 'Рыба на макушке', 'head', 75, 4], ['nest', 'Гнездо с яйцами', 'head', 110, 5], ['horns', 'Рога быка с биржи', 'head', 160, 6], ['aqua', 'Аквариум с рыбкой', 'head', 300, 8],
  ['nose', 'Клоунский нос', 'face', 25, 2], ['stache', 'Усы на вырост', 'face', 60, 3], ['avo', 'Очки-авокадо', 'face', 95, 4],
  ['duck', 'Надувная утка', 'body', 70, 4], ['toast', 'Костюм тостера', 'body', 130, 5], ['cactus', 'Костюм кактуса', 'body', 190, 6], ['banana', 'Костюм банана', 'body', 260, 7],
  ['flip', 'Ласты', 'feet', 40, 3], ['bread', 'Тапки из батонов', 'feet', 85, 4],
  ['mitt', 'Клешни краба', 'hand', 120, 5], ['diam', 'Алмазные руки', 'hand', 400, 9],
  ['wing', 'Куриные крылья', 'back', 90, 4], ['shell', 'Дом улитки', 'back', 150, 5], ['jet', 'Ракета из огнетушителей', 'back', 220, 6], ['ufo', 'Личное НЛО', 'back', 500, 10]
  ,['bhood', 'Худи на три размера больше', 'top', 90, 4, 'b'], ['bpuff', 'Дутик-кокон', 'top', 240, 7, 'b'], ['bjean', 'Джинсы шире двери', 'pant', 120, 4, 'b'], ['bsock', 'Кроссовки-носки', 'feet', 140, 5, 'b'], ['bbrick', 'Кирпичи на тройной подошве', 'feet', 260, 7, 'b'], ['bmask', 'Очки-щит', 'face', 110, 4, 'b'], ['bbag', 'Пакет за две зарплаты', 'hand', 180, 6, 'b'],
  ['rcoat', 'Пальто до пола', 'top', 320, 8, 'r'], ['rtee', 'Футболка-простыня', 'top', 100, 4, 'r'], ['rpant', 'Штаны с мотнёй', 'pant', 160, 5, 'r'], ['rgeo', 'Высокие с языком наружу', 'feet', 280, 7, 'r'], ['rplat', 'Платформы на прозрачном каблуке', 'feet', 450, 9, 'r'], ['rcowl', 'Капюшон монаха', 'head', 150, 5, 'r'],
  ['sjack', 'Куртка с патчем', 'top', 300, 8, 's'], ['sknit', 'Свитер с патчем', 'top', 150, 5, 's'], ['scargo', 'Карго с карманом для кармана', 'pant', 130, 5, 's'], ['sboot', 'Треккинговые', 'feet', 110, 4, 's'], ['sbean', 'Бини по самые брови', 'head', 70, 3, 's'], ['scross', 'Сумка через плечо', 'back', 120, 4, 's']
].map(([id, n, s, c, b, br = ''], i) => ({ id, n, s, c, b, br, i }));
// свои бренды с узнаваемым настроением: свёрнутый объём, мрачная драпировка, техничные куртки
export const BRANDS = { b: { n: 'БАЛЕНСА', d: 'Всё огромное, даже ценник', set: 15 }, r: { n: 'РИК ОВЕН', d: 'Чёрное, длинное, драматичное', set: 15 }, s: { n: 'СТОНИК', d: 'Патч на рукаве, руки в карманах', set: 15 } };
export const brandHas = (S, b) => WEAR.filter(w => w.br === b && S.wo.includes(w.id)).length;
export const brandAll = b => WEAR.filter(w => w.br === b).length;
const setPct = S => Object.keys(BRANDS).reduce((a, b) => a + (brandHas(S, b) === brandAll(b) ? BRANDS[b].set : 0), 0);
export const SLOTS = { top: 'Верх', pant: 'Низ', head: 'На голову', face: 'На лицо', body: 'Костюм целиком', feet: 'На ноги', hand: 'На руки', back: 'На спину' };
export const saleId = k => WEAR[(k * 7 + Math.floor(k / 100) * 3) % WEAR.length].id;
export const wearCost = (S, w) => S.day && saleId(S.day.k) === w.id ? Math.ceil(w.c * .6) : w.c;
export function wearBuy(S, id) { const w = WEAR.find(x => x.id === id), c = wearCost(S, w); if (S.wo.includes(id) || S.gems < c) return false; S.gems -= c; S.wo.push(id); S.wear[w.s] = id; return true }
export const RANKS = [[1, 'Новичок'], [8, 'В процессе'], [20, 'Собранный'], [40, 'Уверенный'], [70, 'Профи'], [110, 'Мастер'], [160, 'Наставник'], [220, 'Легенда'], [300, 'Лучшая версия себя']];

export const fresh = () => ({
  v: 1, name: '', look: { g: 0, skin: 1, hair: 0, hc: 0 }, money: 12, gems: 0, en: 10, enT: 0, home: 0, top: 0,
  lv: Object.fromEntries(SKILLS.map((s, i) => [s.id, i ? 0 : 1])), hab: {}, own: [0], fit: 0, wo: [], wear: {}, boostTo: 0, boostCd: 0,
  st: { ses: 0, buy: 0, game: 0, perf: 0, idea: 0, deal: 0, dealOk: 0, hab: 0, real: 0, fb: 0, fev: 0, biz: 0, duel: 0, race: 0, show: 0 }, q: [], qn: 0, day: null, streak: 0, clv: 1,
  real: [], fund: null, car: -1, cars: [], paint: {}, twin: 0, race: 0, show: 0, showK: 0, refK: 0, refN: 0, biz: {}, ch: 0, hearts: 0, love: 0, last: 0, snd: true, born: 0
});
export const marks = l => { let k = 0; for (const m of MARKS) if (l >= m) k++; return k + (l > 200 ? Math.floor((l - 200) / 25) : 0) };
export const nextMark = l => MARKS.find(m => m > l) ?? 200 + (Math.floor((l - 200) / 25) + 1) * 25;
export const sum = S => SKILLS.reduce((a, s) => a + S.lv[s.id], 0);
export const clv = S => 1 + Math.floor(sum(S) / 5);
export const rank = S => RANKS.filter(r => clv(S) >= r[0]).pop()[1];
export const cap = S => HOMES[S.home].cap;
export const open = (S, s) => S.home >= s.home;
const hb = (S, id) => S.hab[id] || 0;
export const raw = (s, l) => s.i * l * 2 ** marks(l);
export const homeMul = S => 2 ** S.home * 2.5 ** S.top;
export const fitMul = S => (1 + (S.own.reduce((a, i) => a + FITS[i].b, 0) + WEAR.reduce((a, w) => a + (S.wo.includes(w.id) ? w.b : 0), 0) + setPct(S)) / 100) * (1 + .02 * S.twin);
export const skillInc = (S, id, l = S.lv[id]) => raw(SK[id], l) * homeMul(S) * (1 + .5 * hb(S, 'h_' + id)) * (1 + .1 * hb(S, 'all')) * fitMul(S) * fundMul(S) * cityMul(S) * (1 + .01 * S.hearts) * (1 + .01 * (clv(S) - 1));
export const income = S => SKILLS.reduce((a, s) => a + (S.lv[s.id] ? skillInc(S, s.id) : 0), 0);
export const boosted = (S, now) => S.boostTo > now ? 2 : 1;
export const cost = (S, id, n = 1) => { const s = SK[id], l = S.lv[id]; return s.c * G ** l * (G ** n - 1) / (G - 1) };
export const maxBuy = (S, id) => { const s = SK[id], l = S.lv[id]; const n = Math.floor(Math.log(S.money * (G - 1) / (s.c * G ** l) + 1) / Math.log(G) + 1e-9); return Math.max(0, Math.min(n, cap(S) - l)) };
export function buy(S, id, n) {
  n = Math.min(n, cap(S) - S.lv[id]); if (!open(S, SK[id]) || n < 1) return 0;
  const c = cost(S, id, n); if (S.money < c) return 0;
  const m = marks(S.lv[id]); S.money -= c; S.lv[id] += n; S.st.buy += n; day(S, 'buy', n);
  const up = clv(S) - S.clv; if (up > 0) { S.clv = clv(S); S.gems += up * 3 }
  return { n, mark: marks(S.lv[id]) > m, up: Math.max(0, up) };
}
export const offCap = S => (4 + 2 * hb(S, 'off')) * H;
export const enMax = S => 10 + 2 * hb(S, 'en');
export const sesMul = S => 1 + .2 * hb(S, 'ses');
export const EN_T = 240;
export function tick(S, dt, now) {
  S.money += income(S) * boosted(S, now) * dt;
  if (S.fund) fundTick(S, dt);
  if (S.en < enMax(S)) { S.enT += dt; while (S.enT >= EN_T && S.en < enMax(S)) { S.enT -= EN_T; S.en++ } } else S.enT = 0;
}
// сколько накопилось, пока игра была закрыта
export function away(S, now) {
  const dt = Math.max(0, now - S.last); if (!S.last || dt < 1) return null;
  const t = Math.min(dt, offCap(S)), b = Math.max(0, Math.min(t, S.boostTo - S.last)), m = income(S) * (t + b);
  const fm = S.fund ? fundInc(S) * t : 0; if (S.fund) { S.fund.m += fm; fundEv(S, dt) }
  S.money += m; S.enT += dt; const e = Math.floor(S.enT / EN_T); S.enT %= EN_T; S.en = Math.max(S.en, Math.min(enMax(S), S.en + e));
  return { dt, t, m, fm, full: dt > offCap(S) };
}
export const homeNeed = S => S.home < HOMES.length - 1 ? Math.round(HOMES[S.home].cap * .7) : 0;
const refInc = h => SKILLS.reduce((a, s) => a + (s.home <= h ? raw(s, Math.min(230, Math.round(HOMES[h].cap * .8))) : 0), 0) * 2 ** h * (1 + .5 * h);
export const homeCost = S => S.home < HOMES.length - 1 ? refInc(S.home) * HOMES[S.home].t : refInc(9) * 60 * D * 14 ** S.top;
export const needOk = S => S.home >= 9 || SKILLS.every(s => !open(S, s) || S.lv[s.id] >= homeNeed(S));
export function move(S) {
  const c = homeCost(S); if (S.money < c || !needOk(S)) return false;
  S.money -= c; if (S.home < 9) S.home++; else S.top++; S.gems += 30 + 10 * S.home; S.en = Math.max(S.en, enMax(S)); return true;
}
export const habCost = (S, id) => Math.round(HB[id].c * HB[id].g ** hb(S, id));
export function buyHab(S, id) { const c = habCost(S, id); if (S.gems < c || hb(S, id) >= HB[id].max) return false; S.gems -= c; S.hab[id] = hb(S, id) + 1; S.st.hab++; return true }

// свой фонд: отдельная касса, отделы и инвесткомитет. Уровень фонда поднимает весь личный доход
const FG = 1.19;
export const FUND_AT = 40, FEV_T = 2 * H, FEV_MAX = 3;
export const DEPS = [
  { n: 'Трейдеры', d: 'Торгуют портфель', ic: 'chart', c: 10, i: .5, col: '#12a876' }, { n: 'Аналитики', d: 'Ищут идеи', ic: 'search', c: 200, i: 4, col: '#3d8bfd' },
  { n: 'Риск-менеджмент', d: 'Держит просадку', ic: 'shield', c: 5000, i: 45, col: '#ff6b4a' }, { n: 'Продажи', d: 'Приводят клиентов', ic: 'mega', c: 1.3e5, i: 550, col: '#e0499a' }, { n: 'Алгоритмы', d: 'Торгуют без сна', ic: 'cpu', c: 4e6, i: 8000, col: '#6c63d9' }
];
export const fundCan = S => !S.fund && S.lv.trade >= FUND_AT;
export const fundPrice = S => income(S) * 300;
export function fundOpen(S, n) { const c = fundPrice(S); if (!fundCan(S) || S.money < c) return false; S.money -= c; S.fund = { n, m: 15, lv: [1, 0, 0, 0, 0], ev: 1, evT: 0, i: 0, ok: 0, all: 0, top: 1 }; S.gems += 20; return true }
export const fundLv = S => S.fund ? 1 + Math.floor(S.fund.lv.reduce((a, b) => a + b, 0) / 10) : 0;
export const fundMul = S => 1 + .03 * fundLv(S);
export const depInc = (S, i, l = S.fund.lv[i]) => raw(DEPS[i], l);
export const fundInc = S => DEPS.reduce((a, _, i) => a + depInc(S, i), 0) * (1 + .1 * (fundLv(S) - 1));
export const depCost = (S, i, n = 1) => DEPS[i].c * FG ** S.fund.lv[i] * (FG ** n - 1) / (FG - 1);
export const depMax = (S, i) => Math.max(0, Math.floor(Math.log(S.fund.m * (FG - 1) / (DEPS[i].c * FG ** S.fund.lv[i]) + 1) / Math.log(FG) + 1e-9));
export function depBuy(S, i, n) { const c = depCost(S, i, n), F = S.fund; if (n < 1 || F.m < c) return 0; const k = marks(F.lv[i]); F.m -= c; F.lv[i] += n; S.st.fb += n; const up = Math.max(0, fundLv(S) - F.top); F.top += up; S.gems += up * 4; return { n, up, mark: marks(F.lv[i]) > k } }
function fundEv(S, dt) { const F = S.fund; if (F.ev >= FEV_MAX) { F.evT = 0; return } F.evT += dt; while (F.evT >= FEV_T && F.ev < FEV_MAX) { F.evT -= FEV_T; F.ev++ } }
function fundTick(S, dt) { S.fund.m += fundInc(S) * dt; fundEv(S, dt) }
// новость, варианты (первый верный), почему
export const NEWS = [
  ['Инфляция вышла заметно ниже прогноза, рынок ждёт скорого снижения ставки.', ['Длинные облигации', 'Доллар', 'Кэш'], 'Ждут снижения ставки: доходности падают, а цены длинных облигаций растут сильнее всего.'],
  ['Инфляция выше прогноза, ЦБ намекает на повышение ставки.', ['Доллар', 'Длинные облигации', 'Акции роста'], 'Высокая ставка тянет деньги в доллар и давит на длинные облигации и дорогие акции роста.'],
  ['Реальные доходности падают, доллар слабеет.', ['Золото', 'Доллар', 'Кэш'], 'Золото не платит процент, поэтому любит низкие реальные ставки и слабый доллар.'],
  ['ОПЕК+ неожиданно сокращает добычу нефти.', ['Нефтяные компании', 'Авиакомпании', 'Длинные облигации'], 'Нефти меньше, цена выше: выигрывают добытчики. Авиакомпании платят больше за топливо, а инфляция бьёт по облигациям.'],
  ['Индексы PMI второй месяц ниже 50, растёт безработица.', ['Длинные облигации', 'Банки', 'Промышленные металлы'], 'Экономика сжимается: деньги идут в госбумаги, а циклические банки и металлы страдают.'],
  ['PMI резко вырос, заказы идут вверх, инфляция спокойная.', ['Циклические акции', 'Золото', 'Кэш'], 'Рост без инфляции лучше всего для циклических компаний: их прибыль растёт первой.'],
  ['Крупный банк на грани, кредитные спреды резко расширились.', ['Короткие госбумаги', 'Мусорные облигации', 'Акции банков'], 'В кредитный стресс уходят в самое надёжное и ликвидное. Рисковый долг и банки продают первыми.'],
  ['VIX взлетел с 14 до 38, на рынке паника.', ['Сократить позиции', 'Удвоить плечо', 'Продать страховку'], 'При высокой волатильности тот же размер позиции несёт больший риск. Сначала режут объём, потом ищут вход.'],
  ['Китай объявил большую программу строительства.', ['Промышленные металлы', 'Доллар', 'Длинные облигации'], 'Китай потребляет около половины мировой меди: стройка поднимает спрос на металлы и сырьевые валюты.'],
  ['ЦБ Японии неожиданно поднял ставку, иена резко растёт.', ['Сократить риск', 'Занять в иене', 'Акции с плечом'], 'Дешёвую иену занимали под покупку активов. Когда она дорожает, эти сделки закрывают и продают всё подряд.'],
  ['Кривая доходности была инвертирована и быстро выравнивается: короткие ставки падают.', ['Короткие и средние облигации', 'Циклические акции', 'Мусорные облигации'], 'Короткие ставки падают, когда рынок ждёт спада и смягчения. Растут бумаги короткого и среднего срока.'],
  ['ФРС снова покупает облигации, ликвидности всё больше.', ['Акции роста', 'Доллар', 'Кэш'], 'Больше ликвидности и ниже ставки: дорожают рисковые активы, особенно акции роста, а доллар слабеет.'],
  ['Отчёт по рынку труда намного сильнее прогноза, ставку снижать не спешат.', ['Доллар', 'Золото', 'Длинные облигации'], 'Сильный рынок труда отодвигает снижение ставки: доходности и доллар вверх, золото и облигации вниз.'],
  ['Дефицит бюджета растёт, аукцион длинных госбумаг прошёл слабо.', ['Короткие бумаги', 'Длинные облигации', 'Акции роста'], 'Инвесторы требуют премию за срок, поэтому длинные доходности растут. Короткий срок страдает меньше.']
];
export function fundVote(S, ok) { const F = S.fund; if (F.ev < 1) return null; F.ev--; F.i++; F.all++; S.st.fev++; if (ok) F.ok++; const m = Math.max(10, fundInc(S) * (ok ? 3600 : 600)), g = ok ? 4 : 1; F.m += m; S.gems += g; return { m, g } }

// карта: в каждом городе чужие бизнесы и автосалон. h: с какого дома город открыт, hs: по меркам каких домов цены
export const CITIES = [
  { n: 'Родной городок', hs: [0, 0, 1, 1, 1], cars: [0, 1, 2, 3], biz: [['Ларёк с шаурмой', 'Тимур', 'shop', 'Забирай. Рецепт соуса в подарок, но никому ни слова.'], ['Автомойка', 'Семёныч', 'hall', 'Я двадцать лет мою чужие машины. Пора помыть свою.'], ['Цветочный', 'Тётя Галя', 'shop', 'Только кактус не продавай, он тут главный.'], ['Компьютерный клуб', 'Гоша', 'shop', 'Продаю. Я наконец прошёл все игры.'], ['Хлебозавод', 'Пётр Ильич', 'plant', 'Печь капризная, как жена. Но хлеб отличный.']] },
  { n: 'Областной центр', hs: [2, 2, 3, 3, 3], cars: [4, 5, 6, 7], biz: [['Кофейня', 'Марина', 'shop', 'Имена на стаканчиках путай обязательно. Гости это любят.'], ['Фитнес-клуб', 'Толик Банка', 'hall', 'Беру деньги и ухожу в йогу. Не смейся.'], ['Автосервис', 'братья Кулиевы', 'hall', 'Если стучит, сделай музыку громче. Шутка. Почти.'], ['Кинотеатр', 'Инна Львовна', 'dome', 'Последний ряд не продавай пенсионерам, они там спорят.'], ['Мебельная фабрика', 'Захар', 'plant', 'Одна ножка у каждого стола короче. Это традиция.']] },
  { n: 'Столица', hs: [4, 4, 5, 5, 5], cars: [8, 9, 10, 11], biz: [['Ресторан', 'шеф Арно', 'dome', 'Порции маленькие, счёт большой. Ты справишься.'], ['IT-студия', 'Кирилл и Кирилл', 'glass', 'Всё работает, пока не трогаешь серверную.'], ['Клиника', 'доктор Вайс', 'hall', 'Пациенты довольны, бухгалтер нет.'], ['Торговый центр', 'Аркадий Б.', 'mall', 'Эскалатор едет только вверх. Символично.'], ['Телеканал', 'Градов', 'tower', 'Канал убыточный. Так я тебе и сказал правду.']] },
  { n: 'Снежный курорт', hs: [6, 6, 6, 6, 6], cars: [12, 13, 14], biz: [['Горнолыжный склон', 'Ханс', 'lodge', 'Медведь на третьей трассе добрый. Обычно.'], ['Глинтвейн-бар', 'Снежана', 'shop', 'Рецепт простой: больше корицы, меньше вопросов.'], ['Термальные источники', 'мастер Кэндзи', 'dome', 'Вода горячая, цена прохладная.'], ['Канатная дорога', 'дед Мороз (настоящий)', 'tower', 'Не спрашивай. Просто подпиши до января.'], ['Ледовая арена', 'Градов', 'stad', 'Лёд растает, а долг останется. Забирай.']] },
  { n: 'Побережье', hs: [7, 7, 8, 8, 8], cars: [15, 16, 17], biz: [['Пляжный бар', 'Маркус', 'shop', 'Музыка до рассвета, соседи до суда.'], ['Яхт-клуб', 'капитан Белла', 'port', 'Все яхты на ходу. Кроме той, что под водой.'], ['Отель', 'мадам Роза', 'mall', 'Номер 13 не сдавай. Там живу я.'], ['Аквапарк', 'Лука', 'stad', 'Горки быстрые, страховка обязательная.'], ['Порт', 'Градов', 'port', 'Честная цена. Впервые в жизни.']] },
  { n: 'Архипелаг', hs: [9, 9, 9, 9, 9], cars: [18, 19], biz: [['Киностудия', 'режиссёр Дюпон', 'hall', 'Главную роль сыграет твой кот. Это в договоре.'], ['Авиакомпания', 'Амелия', 'glass', 'Пять самолётов и один дирижабль для души.'], ['Жемчужная ферма', 'старик Тао', 'dome', 'Жемчуг растёт медленно. Как и всё хорошее.'], ['Космодром', 'профессор Ким', 'rocket', 'До Луны далеко, до прибыли ближе.'], ['Биржа', 'совет директоров', 'tower', 'Вы начинали с двух гантелей? Невероятно.']] }
];
export const CARS = ['LADA 2101', 'ГАЗ-24 «Волга»', 'Daewoo Matiz', 'Toyota Hilux', 'Volkswagen Golf GTI', 'Volvo V60', 'Toyota Land Cruiser', 'BMW M4', 'Mercedes-Benz S 600', 'Tesla Model S', 'Mercedes-AMG G 63', 'Maybach Pullman', 'Porsche 911 Cabriolet', 'Jeep Wrangler', 'Ferrari F8', 'Mercedes 300 SL', 'Lamborghini Aventador', 'Rolls-Royce Cullinan', 'Bugatti Chiron', 'Tesla Cybertruck'];
export const cityOf = h => CITIES.reduce((a, c, i) => c.hs[0] <= h ? i : a, 0);
export const cityOpen = (S, i) => S.home >= CITIES[i].hs[0];
export const bizLv = (S, c, j) => S.biz[c + '-' + j] || 0;
export const bizN = S => Object.keys(S.biz).length;
const hT = h => refInc(h) * (HOMES[h].t || 60 * D);
export const bizCost = (S, c, j) => hT(CITIES[c].hs[j]) * [.12, .22, .3, .45, .65][j] * 3.5 ** bizLv(S, c, j);
export const BP = [0, 3, 5, 7];
export const cityFull = (S, c) => CITIES[c].biz.every((_, j) => bizLv(S, c, j) > 0);
export const cityPct = S => Object.values(S.biz).reduce((a, l) => a + BP[l], 0) + CITIES.reduce((a, _, i) => a + (cityFull(S, i) ? 5 : 0), 0) + S.cars.length * 2;
const cityMul = S => 1 + cityPct(S) / 100;
export const bizInc = (S, l) => income(S) / cityMul(S) * BP[l] / 100;
export function bizBuy(S, c, j) { const p = bizCost(S, c, j), l = bizLv(S, c, j); if (!cityOpen(S, c) || l > 2 || S.money < p) return null; const f = cityFull(S, c); S.money -= p; S.biz[c + '-' + j] = l + 1; S.st.biz++; const full = !f && cityFull(S, c), g = (l ? 3 : 6) + (full ? 40 : 0); S.gems += g; return { g, full } }
export const carCity = i => CITIES.findIndex(c => c.cars.includes(i));
export const carCost = i => { const c = CITIES[carCity(i)], k = c.cars.indexOf(i); return hT(c.hs[k > 1 ? 4 : 0]) * [.1, .3, .4, .8][k] };
export function carBuy(S, i) { const p = carCost(i); if (S.cars.includes(i) || !cityOpen(S, carCity(i)) || S.money < p) return false; S.money -= p; S.cars.push(i); S.car = i; S.gems += 5; return true }
// сюжет
export const chLack = S => { const c = STORY[S.ch]; if (!c) return null; const n = c.need, o = []; if (S.home < (n.h || 0)) o.push(HOMES[n.h].n.toLowerCase()); if (bizN(S) < (n.b || 0)) o.push(`бизнесов ${bizN(S)} из ${n.b}`); if (S.cars.length < (n.c || 0)) o.push('своя машина'); if (clv(S) < (n.l || 0)) o.push(`${n.l} уровень персонажа`); return o };
export const chReady = S => S.ch < STORY.length && !chLack(S).length;
export function chDone(S, k) { const c = STORY[S.ch]; if (!chReady(S) || S.gems < (c.cost || 0)) return false; S.gems += c.g - (c.cost || 0); S.hearts += c.pick[k][1]; if (c.love) S.love = c.love; S.ch++; return true }

// энергия и ускорения за кристаллы: первые заправки за день дешёвые, дальше цена растёт
const refN = S => S.day && S.refK === S.day.k ? S.refN : 0;
export const enCost = S => Math.min(60, 10 + 5 * refN(S));
export function enBuy(S) { const c = enCost(S), n = refN(S); if (S.gems < c) return 0; S.gems -= c; S.en += 10; S.refK = S.day?.k || 0; S.refN = n + 1; return 10 }
export const GEMS = [{ id: 'w2', t: 'Рывок на 2 часа', c: 40, h: 2 }, { id: 'w8', t: 'Рывок на 8 часов', c: 120, h: 8 }, { id: 'w24', t: 'Рывок на сутки', c: 280, h: 24 }, { id: 'x2', t: 'Доход ×2 на час', c: 30 }, { id: 'ev', t: 'Срочный инвесткомитет', c: 12 }];
export function gemBuy(S, id, now) { const g = GEMS.find(x => x.id === id); if (S.gems < g.c || (id === 'ev' && (!S.fund || S.fund.ev > 2))) return null; S.gems -= g.c; if (g.h) { const m = income(S) * g.h * H; S.money += m; if (S.fund) S.fund.m += fundInc(S) * g.h * H; return { m } } if (id === 'x2') S.boostTo = Math.max(now, S.boostTo) + H; else S.fund.ev++; return {} }
// двойник: тот, кто забил. Уровень двойника открывается вместе с уровнем героя
export const TWIN = ['Начну с понедельника', 'Ещё пять минуточек', 'Последняя серия', 'Завтра точно', 'Мне и так нормально', 'Это всё гены', 'Рынок против меня', 'Потом отыграюсь', 'Нет времени', 'Все так живут', 'Я просто устал', 'Почти собрался'];
export const twinNeed = n => 4 + n * 9 + Math.max(0, n - 20) * 3;
export const twinCan = S => clv(S) >= twinNeed(S.twin);
export const twinHits = S => Math.max(3, 6 - Math.floor((clv(S) - twinNeed(S.twin)) / 12));
export function twinEnd(S, win) { S.st.duel++; if (!win) { S.gems += 1; return { g: 1 } } S.twin++; const g = 10 + Math.min(25, S.twin); S.gems += g; return { g } }
// гонки: соперники по порядку, решают машина и чувство момента
export const RIVALS = [['Сосед Вадик', 0], ['Таксист Рустам', 1], ['Бариста Валера', 2], ['Арбузный барон', 3], ['Толик Банка', 4], ['Доставщик Лёва', 5], ['Прораб Захар', 6], ['Ночной Костик', 7], ['Шофёр Градова', 8], ['Блогер Макс', 9], ['Охрана Градова', 10], ['Ди-джей Пони', 12], ['Лыжник Ханс', 13], ['Итальянец Лука', 14], ['Коллекционер', 15], ['Принц', 16], ['Градов лично', 17], ['Профессор Ким', 18], ['Человек из будущего', 19]];
export const carPow = i => 40 + 60 * Math.min(1, carHp[i] / 1000) + (12 - Math.min(12, carS[i])) * 5;
const carHp = [64, 95, 51, 150, 245, 250, 415, 510, 612, 1020, 585, 630, 480, 285, 720, 215, 770, 600, 1500, 845], carS = [20, 19, 17, 12, 6.3, 6.9, 6.7, 3.9, 4.5, 2.1, 4.5, 6.5, 3.5, 7.6, 2.9, 8.8, 2.8, 5.2, 2.4, 2.7];
export const rival = S => RIVALS[S.race % RIVALS.length];
export function raceEnd(S, win) { S.st.race++; day(S, 'game', 1); const m = pay(S, win ? 240 : 60); S.money += m; let g = 1; if (win) { g = 6 + Math.min(14, S.race); S.race++ } S.gems += g; return { g, m } }
// показ: у каждого судьи своё желание, раз в день
const WISH = [['br', 'b'], ['br', 'r'], ['br', 's'], ['slot', 'head'], ['slot', 'back'], ['slot', 'face'], ['slot', 'hand'], ['mad', 2], ['n', 4], ['rich', 500]];
export const wishes = S => { const k = S.day?.k || 1, a = WISH[k % 3], b = WISH[3 + k % 4], c = WISH[7 + Math.floor(k / 4) % 3]; return [['L', a], ['P', b], ['G', c]] };
export const wishText = ([k, v]) => ({ br: () => `Хочу видеть ${BRANDS[v].n}. Чем больше вещей, тем лучше`, slot: () => ({ head: 'Без головного убора человек простудится', back: 'На спине должно что-то быть. Рюкзак, крылья, хоть дом', face: 'Лицо надо чем-то украсить', hand: 'Пустые руки у серьёзных людей не бывают' })[v], mad: () => 'Удиви меня. Нужны хотя бы две вещи из отдела бреда', n: () => 'Образ должен быть полным: хотя бы четыре вещи', rich: () => 'Сколько всё это стоит? Меньше 500 кристаллов не смотрю' })[k]();
export function wishScore(S, [k, v]) { const it = Object.values(S.wear).map(i => WEAR.find(w => w.id === i)).filter(Boolean), f = { br: () => it.filter(w => w.br === v).length / 3, slot: () => it.some(w => w.s === v) ? 1 : 0, mad: () => it.filter(w => !w.br).length / v, n: () => it.length / v, rich: () => it.reduce((a, w) => a + w.c, 0) / v }[k](); return Math.round(3 + 7 * Math.min(1, f)) }
export const showCan = S => S.day && S.showK !== S.day.k;
export function showEnd(S) { const p = wishes(S).map(w => wishScore(S, w[1])), t = p.reduce((a, b) => a + b, 0), g = Math.round(t * .8) + (t >= 30 ? 10 : 0); S.showK = S.day.k; S.st.show++; S.gems += g; S.show = Math.max(S.show, t); return { p, t, g } }

// награды
export const pay = (S, sec) => Math.max(5, income(S) * sec);
export function session(S, id) { if (S.en < 1) return null; S.en--; S.st.ses++; day(S, 'ses', 1); const m = pay(S, 45) * sesMul(S); S.money += m; return { m } }
export function gameEnd(S, k, score) {
  S.st.game++; day(S, 'game', 1); if (score >= 1) S.st.perf++;
  const m = pay(S, 30 + 330 * score) * sesMul(S), g = score >= 1 ? 4 : score >= .6 ? 2 : score > 0 ? 1 : 0; S.money += m; S.gems += g; return { m, g };
}

// задания: первые идут по порядку и учат играть, дальше собираются под текущий уровень
const INTRO = [
  { k: 'lvl', s: 'body', n: 5, r: 5 }, { k: 'ses', n: 1, r: 5 }, { k: 'lvl', s: 'mind', n: 1, r: 5 }, { k: 'game', n: 1, r: 8 }, { k: 'hab', n: 1, r: 8 },
  { k: 'lvl', s: 'body', n: 10, r: 8 }, { k: 'lvl', s: 'trade', n: 1, r: 8 }, { k: 'deal', n: 1, r: 10 }, { k: 'lvl', s: 'mind', n: 10, r: 8 }, { k: 'home', n: 1, r: 15 }
];
const CNT = ['ses', 'game', 'buy', 'idea', 'hab', 'deal', 'perf', 'fb', 'fev', 'biz', 'duel', 'race', 'show'];
export function qNow(S, q) { return q.k === 'lvl' ? S.lv[q.s] : q.k === 'home' ? S.home + S.top : S.st[q.k] - q.b }
export function qText(q) {
  return { lvl: () => q.n === 1 ? `Открой навык «${SK[q.s].n}»` : `«${SK[q.s].n}» до ${q.n} уровня`, home: () => 'Переезд в место получше', ses: () => `Проведи занятия: ${q.n}`, game: () => `Сыграй в мини-игры: ${q.n}`, buy: () => `Подними уровни навыков: ${q.n}`, idea: () => `Поймай идеи в комнате: ${q.n}`, hab: () => `Улучши привычки: ${q.n}`, deal: () => `Разбери графики в «Сделке»: ${q.n}`, duel: () => `Выйди против двойника: ${q.n}`, race: () => `Проедь гонку: ${q.n}`, show: () => `Сходи на показ: ${q.n}`, biz: () => `Купи или расширь бизнес на карте: ${q.n}`, fb: () => `Прокачай отделы фонда: ${q.n}`, fev: () => `Проведи инвесткомитеты: ${q.n}`, perf: () => `Пройди мини-игру без ошибок: ${q.n}` }[q.k]();
}
export function fillQ(S, rnd = Math.random) {
  while (S.q.length < 3) {
    let q;
    if (S.qn < INTRO.length) q = { ...INTRO[S.qn] };
    else {
      const used = S.q.map(x => x.k + (x.s || '')), top = cap(S), pool = [];
      for (const s of SKILLS) if (open(S, s) && S.lv[s.id] < top && !used.includes('lvl' + s.id)) { const l = S.lv[s.id]; pool.push({ k: 'lvl', s: s.id, n: l ? Math.min(top, (Math.floor(l / 5) + 1 + (rnd() < .4)) * 5) : 1, r: 8 + Math.floor(l / 20) }) }
      for (const [k, a, b, r] of [['ses', 5, 10, 7], ['game', 2, 4, 9], ['buy', 15, 40, 7], ['idea', 2, 4, 6], ['deal', 1, 3, 9], ['hab', 1, 2, 9], ['perf', 1, 1, 12], ...(twinCan(S) ? [['duel', 1, 1, 10]] : []), ...(S.cars.length ? [['race', 1, 2, 10]] : []), ...(CITIES.some((c, i) => cityOpen(S, i) && c.biz.some((_, j) => bizLv(S, i, j) < 3)) ? [['biz', 1, 2, 12]] : []), ...(S.fund ? [['fb', 5, 15, 9], ['fev', 1, 2, 10]] : [])]) if (!used.includes(k)) pool.push({ k, n: a + Math.floor(rnd() * (b - a + 1)), r });
      if (S.q.some(x => x.k === 'lvl') && rnd() < .6) { const c = pool.filter(p => p.k !== 'lvl'); q = c[Math.floor(rnd() * c.length)] } else q = pool[Math.floor(rnd() * pool.length)];
    }
    if (CNT.includes(q.k)) q.b = S.st[q.k];
    S.qn++; S.q.push(q);
  }
}
export function claimQ(S, i) { const q = S.q[i]; if (!q || qNow(S, q) < q.n) return 0; S.q.splice(i, 1); S.gems += q.r; fillQ(S); return q.r }

export const dkey = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
export const DAILY = [{ k: 'ses', n: 5, t: 'Проведи 5 занятий', r: 6 }, { k: 'game', n: 3, t: 'Сыграй 3 мини-игры', r: 8 }, { k: 'buy', n: 20, t: 'Подними 20 уровней', r: 6 }, { k: 'idea', n: 3, t: 'Поймай 3 идеи', r: 5 }];
export const LOGIN = [10, 12, 15, 18, 22, 26, 50];
export function newDay(S, date) {
  const k = dkey(date); if (S.day && S.day.k >= k) return false;
  const y = new Date(date); y.setDate(y.getDate() - 1);
  S.streak = S.day && S.day.k === dkey(y) ? S.streak + 1 : 1;
  S.day = { k, c: {}, got: [], login: false, chest: false }; return true;
}
function day(S, k, n) { if (S.day) S.day.c[k] = (S.day.c[k] || 0) + n }
export function idea(S, rnd = Math.random) { S.st.idea++; day(S, 'idea', 1); if (rnd() < .3) { S.gems += 2; return { g: 2 } } const m = pay(S, 60); S.money += m; return { m } }
export function claimDay(S, i) { const d = DAILY[i]; if (S.day.got.includes(i) || (S.day.c[d.k] || 0) < d.n) return 0; S.day.got.push(i); S.gems += d.r; return d.r }
export function claimLogin(S) { if (S.day.login) return 0; S.day.login = true; const g = LOGIN[(S.streak - 1) % 7]; S.gems += g; return g }
export function claimChest(S) { if (S.day.chest || S.day.got.length < DAILY.length) return 0; S.day.chest = true; S.gems += 25; return 25 }
export const REAL_R = 5, REAL_MAX = 5;
export function doReal(S, i, date) {
  const r = S.real[i], k = dkey(date); if (!r || r.last === k || S.real.filter(x => x.last === k).length >= REAL_MAX) return 0;
  const y = new Date(date); y.setDate(y.getDate() - 1); r.s = r.last === dkey(y) ? r.s + 1 : 1; r.last = k; r.c = (r.c || 0) + 1; S.st.real++;
  const g = REAL_R + (r.s % 7 === 0 ? 10 : 0); S.gems += g; S.en += 2; return g;
}

const SUF = ['', 'К', 'М', 'Млрд', 'Трлн', 'Квдр', 'Квнт', 'Скст', 'Сптл', 'Октл', 'Ннлн', 'Дцлн', 'Ундц', 'Дуод', 'Трдц'];
export function fmt(x) {
  if (!(x > 0)) return '0'; if (x < 1000) return x < 10 ? String(Math.floor(x * 10) / 10).replace('.', ',') : String(Math.floor(x));
  const e = Math.floor(Math.log10(x) / 3 + 1e-12); if (e >= SUF.length) return x.toExponential(2).replace('.', ',').replace('e+', 'e');
  const v = x / 1000 ** e; return (v < 100 ? Math.floor(v * (v < 10 ? 100 : 10)) / (v < 10 ? 100 : 10) : Math.floor(v)).toString().replace('.', ',') + ' ' + SUF[e];
}
export const dur = s => { s = Math.ceil(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h >= 48 ? `${Math.floor(h / 24)} дн ${h % 24} ч` : h ? `${h} ч ${m} мин` : m ? `${m} мин ${s % 60} с` : `${s} с` };
