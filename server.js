const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const store = require('./store');
const { parseFile, normalizePhone, render } = require('./contacts');
const WA = require('./wa');

const PORT = process.env.PORT || 3000;
const PASSWORD = process.env.PASSWORD;
if (!PASSWORD) { console.error('Задай пароль: PASSWORD=...'); process.exit(1); }

const S = () => store.state;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (a, b) => Math.floor(a + Math.random() * (b - a + 1));

// ---------- WhatsApp ----------
const wa = new WA({
  onLog: store.log,
  onStop: (phone) => {
    const c = S().contacts.find((x) => x.phone === normalizePhone(phone));
    if (c && c.status !== 'stop') { c.status = 'stop'; c.at = new Date().toISOString(); store.log(`${phone} отписался (СТОП)`); }
  },
});
wa.init();

// ---------- Отправщик ----------
let loopActive = false;
let waitReason = '';

async function wait(ms) { // прерываемая пауза
  const end = Date.now() + ms;
  while (Date.now() < end && S().running) await sleep(Math.min(1000, end - Date.now()));
}

async function loop() {
  if (loopActive) return;
  loopActive = true;
  let sinceLong = 0;
  try {
    while (S().running) {
      const st = S().settings;
      const next = S().contacts.find((c) => c.status === 'pending');
      if (!next) { S().running = false; waitReason = ''; store.log('🏁 Рассылка завершена'); break; }
      if (wa.status !== 'ready') { waitReason = 'Ждём подключения WhatsApp'; await wait(5000); continue; }
      const h = new Date().getHours();
      if (h < st.startHour || h >= st.endHour) { waitReason = `Вне рабочего времени (${st.startHour}:00–${st.endHour}:00), продолжу сам`; await wait(60000); continue; }
      if (store.dailyCount() >= st.dailyLimit) { waitReason = `Дневной лимит ${st.dailyLimit} исчерпан, продолжу завтра в ${st.startHour}:00`; await wait(60000); continue; }

      waitReason = '';
      try {
        const res = await wa.send(next.phone, render(S().message, next.name), S().image && path.join(store.DATA_DIR, 'uploads', S().image));
        next.status = res; next.error = null;
        if (res === 'sent') S().daily.count++;
        store.log(res === 'sent' ? `✅ ${next.phone} ${next.name}` : `⛔ ${next.phone} — нет WhatsApp`);
      } catch (e) {
        next.status = 'failed'; next.error = e.message;
        store.log(`❌ ${next.phone}: ${e.message}`);
      }
      next.at = new Date().toISOString();
      store.save();

      if (++sinceLong >= st.pauseEvery) { sinceLong = 0; waitReason = `Перерыв ${st.longPauseMin} мин (защита от бана)`; await wait(st.longPauseMin * 60000); }
      else await wait(rand(st.minDelay, st.maxDelay) * 1000);
    }
  } finally { loopActive = false; waitReason = ''; store.save(); }
}
if (S().running) loop(); // продолжить после перезапуска сервера

// ---------- Веб ----------
const app = express();
app.set('trust proxy', 'loopback'); // за Caddy (HTTPS)
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

const secretFile = path.join(store.DATA_DIR, 'secret');
if (!fs.existsSync(secretFile)) fs.writeFileSync(secretFile, crypto.randomBytes(32).toString('hex'));
const TOKEN = crypto.createHmac('sha256', fs.readFileSync(secretFile, 'utf8')).update(PASSWORD).digest('hex');
const authed = (req) => (req.headers.cookie || '').split(/;\s*/).includes('auth=' + TOKEN);

const fails = new Map(); // защита от перебора пароля
app.post('/login', (req, res) => {
  const ip = req.ip, f = fails.get(ip) || { n: 0, until: 0 };
  if (f.until > Date.now()) return res.redirect('/login.html?e=wait');
  const ok = typeof req.body.password === 'string' && req.body.password.length === PASSWORD.length &&
    crypto.timingSafeEqual(Buffer.from(req.body.password), Buffer.from(PASSWORD));
  if (!ok) { f.n++; if (f.n >= 5) { f.until = Date.now() + 15 * 60000; f.n = 0; } fails.set(ip, f); return res.redirect('/login.html?e=1'); }
  fails.delete(ip);
  res.setHeader('Set-Cookie', `auth=${TOKEN}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${60 * 60 * 24 * 60}${req.secure || req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`);
  res.redirect('/');
});
app.get('/logout', (req, res) => { res.setHeader('Set-Cookie', 'auth=; Path=/; Max-Age=0'); res.redirect('/login.html'); });
app.get('/login.html', (req, res) => res.sendFile(path.join(__dirname, 'public', 'login.html')));
app.use((req, res, next) => {
  if (authed(req)) return next();
  if (req.path.startsWith('/api/')) return res.status(401).json({ error: 'auth' });
  res.redirect('/login.html');
});
app.use(express.static(path.join(__dirname, 'public')));

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

function dateRange(list) {
  let min = null, max = null;
  for (const c of list) if (c.lastVisit) { if (!min || c.lastVisit < min) min = c.lastVisit; if (!max || c.lastVisit > max) max = c.lastVisit; }
  return min ? { min, max } : null;
}

// Фильтр: {since:'YYYY-MM-DD'|null, minVisits:int, max:int|null}
function cleanFilter(b = {}) {
  const since = /^\d{4}-\d{2}-\d{2}$/.test(b.since || '') ? b.since : null;
  const minVisits = Math.max(1, parseInt(b.minVisits, 10) || 1);
  const max = parseInt(b.max, 10) > 0 ? parseInt(b.max, 10) : null;
  return { since, minVisits, max };
}
function matchList(f) { // кто проходит фильтр (контакты уже отсортированы: свежие первыми)
  const ok = S().contacts.filter((c) => (!f.since || (c.lastVisit && c.lastVisit >= f.since)) && (c.visits || 1) >= f.minVisits);
  return f.max ? ok.slice(0, f.max) : ok;
}
function applyFilter(f) {
  const keep = new Set(matchList(f).map((c) => c.phone));
  let sel = 0;
  S().contacts.forEach((c) => {
    if (c.status !== 'pending' && c.status !== 'filtered') return; // отправленных не трогаем
    c.status = keep.has(c.phone) ? 'pending' : 'filtered';
    if (c.status === 'pending') sel++;
  });
  S().filter = f; store.save();
  return sel;
}

app.get('/api/state', (req, res) => {
  const s = S(), counts = { pending: 0, sent: 0, failed: 0, no_wa: 0, stop: 0, filtered: 0 };
  s.contacts.forEach((c) => counts[c.status]++);
  res.json({
    wa: { status: wa.status, qr: wa.qr, pairCode: wa.pairCode, me: wa.me },
    counts, total: s.contacts.length - counts.filtered, all: s.contacts.length, running: s.running, waitReason,
    hasDates: s.contacts.some((c) => c.lastVisit), filter: s.filter || null,
    dateRange: dateRange(s.contacts), maxVisits: s.contacts.reduce((m, c) => Math.max(m, c.visits || 1), 1),
    today: store.dailyCount(), settings: s.settings, message: s.message, image: !!s.image,
    log: s.log.slice(0, 60),
  });
});

app.get('/api/contacts', (req, res) => {
  const f = req.query.status;
  res.json(S().contacts.filter((c) => !f || c.status === f).slice(0, 1000));
});

app.post('/api/contacts', upload.single('file'), (req, res) => {
  if (S().running) return res.status(400).json({ error: 'Сначала поставь рассылку на паузу' });
  if (!req.file) return res.status(400).json({ error: 'Файл не выбран' });
  let parsed;
  try { parsed = parseFile(req.file.buffer); } catch (e) { return res.status(400).json({ error: 'Не удалось прочитать файл: ' + e.message }); }
  if (!parsed.contacts.length) return res.status(400).json({ error: 'В файле не нашлось номеров телефонов' });
  const old = new Map(S().contacts.map((c) => [c.phone, c]));
  S().contacts = parsed.contacts.map((c) => {
    const o = old.get(c.phone);
    return o && !['pending', 'filtered'].includes(o.status) ? { ...c, status: o.status, at: o.at, error: o.error } : { ...c, status: 'pending' };
  });
  S().filter = null;
  const multi = parsed.contacts.filter((c) => c.visits > 1).length;
  store.log(`📂 Загружено ${parsed.contacts.length} гостей${parsed.hasDates ? ` (даты визитов: колонка «${parsed.dateColumn}»)` : ''}${parsed.bad.length ? `, пропущено некорректных: ${parsed.bad.length}` : ''}`);
  store.save();
  res.json({ ok: true, count: parsed.contacts.length, hasDates: parsed.hasDates, dateColumn: parsed.dateColumn, multi, bad: parsed.bad.slice(0, 20), badCount: parsed.bad.length, sample: parsed.contacts.slice(0, 5) });
});

app.post('/api/filter/preview', (req, res) => {
  const f = cleanFilter(req.body);
  const list = matchList(f);
  const done = list.filter((c) => !['pending', 'filtered'].includes(c.status)).length;
  res.json({ count: list.length, toSend: list.length - done, days: Math.ceil((list.length - done) / S().settings.dailyLimit) });
});
app.post('/api/filter', (req, res) => {
  if (S().running) return res.status(400).json({ error: 'Сначала поставь рассылку на паузу' });
  const f = cleanFilter(req.body);
  const n = applyFilter(f);
  store.log(`🔎 Фильтр: ${f.since ? 'визит с ' + f.since.split('-').reverse().join('.') : 'все даты'}${f.minVisits > 1 ? ', от ' + f.minVisits + ' визитов' : ''}${f.max ? ', не больше ' + f.max : ''} → в очереди ${n}`);
  res.json({ ok: true, selected: n });
});
app.post('/api/filter/clear', (req, res) => {
  if (S().running) return res.status(400).json({ error: 'Сначала поставь рассылку на паузу' });
  S().contacts.forEach((c) => { if (c.status === 'filtered') c.status = 'pending'; });
  S().filter = null; store.log('🔎 Фильтр снят: в очереди вся база'); store.save(); res.json({ ok: true });
});

app.post('/api/message', (req, res) => {
  if (typeof req.body.message !== 'string' || !req.body.message.trim()) return res.status(400).json({ error: 'Пустой текст' });
  S().message = req.body.message.slice(0, 4000); store.save(); res.json({ ok: true });
});

app.post('/api/image', upload.single('image'), (req, res) => {
  if (!req.file || !/^image\/(jpeg|png|webp)$/.test(req.file.mimetype)) return res.status(400).json({ error: 'Нужна картинка JPG или PNG' });
  const name = 'menu' + ({ 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' })[req.file.mimetype];
  if (S().image) fs.rmSync(path.join(store.DATA_DIR, 'uploads', S().image), { force: true });
  fs.writeFileSync(path.join(store.DATA_DIR, 'uploads', name), req.file.buffer);
  S().image = name; store.save(); res.json({ ok: true });
});
app.delete('/api/image', (req, res) => {
  if (S().image) fs.rmSync(path.join(store.DATA_DIR, 'uploads', S().image), { force: true });
  S().image = null; store.save(); res.json({ ok: true });
});
app.get('/api/image', (req, res) => S().image ? res.sendFile(path.join(store.DATA_DIR, 'uploads', S().image)) : res.sendStatus(404));

app.post('/api/settings', (req, res) => {
  const s = S().settings, b = req.body;
  const num = (v, min, max, d) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d; };
  s.dailyLimit = num(b.dailyLimit, 1, 1000, s.dailyLimit);
  s.minDelay = num(b.minDelay, 5, 600, s.minDelay);
  s.maxDelay = Math.max(s.minDelay, num(b.maxDelay, 5, 600, s.maxDelay));
  s.startHour = num(b.startHour, 0, 23, s.startHour);
  s.endHour = Math.max(s.startHour + 1, num(b.endHour, 1, 24, s.endHour));
  store.save(); res.json({ ok: true, settings: s });
});

app.post('/api/test', async (req, res) => {
  const phone = normalizePhone(req.body.phone);
  if (!phone) return res.status(400).json({ error: 'Неверный номер' });
  if (wa.status !== 'ready') return res.status(400).json({ error: 'WhatsApp не подключён' });
  try {
    const r = await wa.send(phone, render(S().message, req.body.name || 'Анна'), S().image && path.join(store.DATA_DIR, 'uploads', S().image));
    if (r === 'no_wa') return res.status(400).json({ error: 'У этого номера нет WhatsApp' });
    store.log(`🧪 Тест отправлен на ${phone}`); res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/start', (req, res) => {
  if (!S().contacts.some((c) => c.status === 'pending')) return res.status(400).json({ error: 'Некому отправлять: загрузи базу или сбрось статусы' });
  S().running = true; store.log('▶️ Рассылка запущена'); store.save(); loop(); res.json({ ok: true });
});
app.post('/api/pause', (req, res) => { S().running = false; store.log('⏸ Пауза'); store.save(); res.json({ ok: true }); });
app.post('/api/retry', (req, res) => {
  let n = 0; S().contacts.forEach((c) => { if (c.status === 'failed') { c.status = 'pending'; n++; } });
  store.log(`🔁 Повторить ошибки: ${n}`); store.save(); res.json({ ok: true, n });
});
app.post('/api/reset', (req, res) => {
  if (S().running) return res.status(400).json({ error: 'Сначала пауза' });
  S().contacts.forEach((c) => { if (c.status !== 'stop' && c.status !== 'no_wa') { c.status = 'pending'; c.error = null; } });
  if (S().filter) applyFilter(S().filter);
  store.log('🆕 Новая рассылка: статусы сброшены (отписавшиеся и номера без WhatsApp пропускаются)'); store.save(); res.json({ ok: true });
});
app.post('/api/pair', async (req, res) => {
  const phone = normalizePhone(req.body.phone);
  if (!phone) return res.status(400).json({ error: 'Неверный номер' });
  try { res.json({ ok: true, code: await wa.pair(phone) }); } catch (e) { res.status(400).json({ error: e.message }); }
});
app.post('/api/wa-logout', async (req, res) => { S().running = false; await wa.logout(); store.log('Выход из WhatsApp'); res.json({ ok: true }); });

app.listen(PORT, () => console.log(`Платформа: http://localhost:${PORT}${process.env.MOCK ? ' (MOCK)' : ''}`));
