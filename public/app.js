const $ = (id) => document.getElementById(id);
let st = null, msgDirty = false, imgVer = Date.now(), listFilter = null, filterTouched = false;

function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 3500); }
async function api(url, opts = {}) {
  const o = { method: opts.body !== undefined || opts.form ? 'POST' : (opts.method || 'GET'), headers: {} };
  if (opts.method) o.method = opts.method;
  if (opts.form) o.body = opts.form;
  else if (opts.body !== undefined) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(opts.body); }
  const r = await fetch(url, o);
  if (r.status === 401) { location.href = '/login.html'; throw new Error('auth'); }
  const d = r.headers.get('content-type')?.includes('json') ? await r.json() : {};
  if (!r.ok) throw new Error(d.error || 'Ошибка ' + r.status);
  return d;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function render(tpl, name) { return name ? tpl.replace(/\{name\}/g, name) : tpl.replace(/\{name\},?\s*/g, '').replace(/^\s*./, (c) => c.toUpperCase()); }
function fmtPhone(p) { if (p.length === 11 && p[0] === '7') return `+7 ${p.slice(1, 4)} ${p.slice(4, 7)}-${p.slice(7, 9)}-${p.slice(9)}`; if (p.length === 11 && p.startsWith('34')) return `+34 ${p.slice(2, 5)} ${p.slice(5, 8)} ${p.slice(8)}`; return '+' + p; }
function waFmt(t) { return esc(t).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/_([^_\n]+)_/g, '<i>$1</i>'); }

function chip(el, cls, text) { el.className = 'chip ' + cls; el.lastElementChild.textContent = text; }

function preview() {
  $('preview').innerHTML = (st?.image ? `<img src="/api/image?v=${imgVer}">` : '') + waFmt(render($('msg').value, 'Анна'));
}

async function refresh() {
  try { st = await api('/api/state'); } catch { return; }
  // WhatsApp
  const w = st.wa;
  $('waStarting').classList.toggle('hide', w.status !== 'starting' && w.status !== 'disconnected');
  $('waLogin').classList.toggle('hide', w.status !== 'qr');
  $('waReady').classList.toggle('hide', w.status !== 'ready');
  chip($('waChip'), w.status === 'ready' ? 'ok' : w.status === 'qr' ? 'wait' : 'bad', { ready: 'Подключён', qr: 'Нужен вход', starting: 'Запуск…', disconnected: 'Переподключение…' }[w.status]);
  if (w.qr) $('qr').src = w.qr;
  if (w.pairCode) { $('pairCode').textContent = w.pairCode; $('pairBox').classList.remove('hide'); } else $('pairBox').classList.add('hide');
  if (w.me) $('waMe').textContent = fmtPhone(w.me);

  // База и прогресс
  const c = st.counts, done = c.sent + c.no_wa + c.stop + c.failed;
    $('sentN').textContent = c.sent; $('totN').textContent = st.total;
  $('barI').style.width = st.total ? (done / st.total * 100) + '%' : 0;
  $('cPending').textContent = c.pending; $('cFailed').textContent = c.failed; $('cNoWa').textContent = c.no_wa; $('cStop').textContent = c.stop;
  $('today').textContent = st.today; $('limit').textContent = st.settings.dailyLimit;
  const leftToday = Math.max(0, st.settings.dailyLimit - st.today);
  const daysAfter = Math.ceil(Math.max(0, c.pending - leftToday) / st.settings.dailyLimit);
  $('eta').textContent = c.pending ? (daysAfter === 0 ? 'закончим сегодня' : `закончим через ${daysAfter} дн.`) : (st.total ? 'всё отправлено' : '');
  chip($('runChip'), st.running ? (st.waitReason ? 'wait' : 'ok') : '', st.running ? (st.waitReason ? 'Ожидание' : 'Идёт отправка') : 'Остановлена');
  $('waitNote').classList.toggle('hide', !st.waitReason); $('waitNote').textContent = st.waitReason || '';
  $('startBtn').classList.toggle('hide', st.running); $('pauseBtn').classList.toggle('hide', !st.running);
  $('retryBtn').classList.toggle('hide', !c.failed || st.running);

  // База и фильтр
  $('baseInfo').classList.toggle('hide', !st.all);
  $('baseInfo').innerHTML = st.all ? (st.counts.filtered ? `В рассылке <b>${st.total}</b> из ${st.all} гостей (остальные отсеяны фильтром)` : `В рассылке вся база: <b>${st.all}</b> гостей`) : '';
  $('totalChip').textContent = st.all + ' гостей';
  $('filterBox').classList.toggle('hide', !st.hasDates);
  if (st.hasDates && !filterTouched) initFilter();
  $('fClear').classList.toggle('hide', !st.filter);
  $('fVisitsWrap').classList.toggle('hide', st.maxVisits < 2);

  // Сообщение
  if (!msgDirty && document.activeElement !== $('msg')) $('msg').value = st.message;
  $('imgPrev').classList.toggle('hide', !st.image);
  if (st.image) $('imgThumb').src = '/api/image?v=' + imgVer;
  preview();

  // Настройки (не перетирать, пока редактируют)
  if (!document.activeElement?.id?.startsWith('s')) {
    $('sLimit').value = st.settings.dailyLimit; $('sMin').value = st.settings.minDelay; $('sMax').value = st.settings.maxDelay;
    $('sStart').value = st.settings.startHour; $('sEnd').value = st.settings.endHour;
  }
  $('log').innerHTML = st.log.map((l) => `<li><time>${new Date(l.t).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</time><span>${esc(l.text)}</span></li>`).join('') || '<li class="muted">Пока пусто</li>';
}

// --- действия ---
const act = (fn) => async (e) => { const b = e?.currentTarget; if (b) b.disabled = true; try { await fn(); } catch (err) { if (err.message !== 'auth') toast('⚠️ ' + err.message); } finally { if (b) b.disabled = false; refresh(); } };

$('pairBtn').onclick = act(async () => { const d = await api('/api/pair', { body: { phone: $('pairPhone').value } }); $('pairCode').textContent = d.code; $('pairBox').classList.remove('hide'); });
$('pairCode').onclick = () => { navigator.clipboard?.writeText($('pairCode').textContent.replace('-', '')); toast('Код скопирован'); };
$('waOut').onclick = act(async () => { if (confirm('Отвязать номер от платформы? Рассылка встанет на паузу.')) await api('/api/wa-logout', { body: {} }); });

$('file').onchange = act(async () => {
  const f = $('file').files[0]; if (!f) return;
  const fd = new FormData(); fd.append('file', f);
  try {
    const d = await api('/api/contacts', { form: fd });
    $('fileRes').innerHTML = `<div class="note ok">Загружено номеров: <b>${d.count}</b>${d.badCount ? `<br>Пропущено некорректных: ${d.badCount} (${esc(d.bad.slice(0, 5).join(', '))}${d.badCount > 5 ? '…' : ''})` : ''}</div>` +
      `<div class="muted">Пример: ${d.sample.map((s) => esc(fmtPhone(s.phone) + (s.name ? ' — ' + s.name : '') + (s.lastVisit ? ' · ' + fmtD(s.lastVisit) : '') + (s.visits > 1 ? ' · визитов: ' + s.visits : ''))).join('<br>')}</div>` +
      (d.hasDates ? `<div class="note ok" style="margin-top:8px">Нашёл даты визитов (колонка «${esc(d.dateColumn)}»)${d.multi ? `. У ${d.multi} гостей несколько визитов, посчитал их` : ''}. Ниже настрой, кому отправлять 👇</div>` : '');
  } finally { $('file').value = ''; filterTouched = false; }
});

$('msg').oninput = () => { msgDirty = true; preview(); };
$('insName').onclick = () => { const t = $('msg'), p = t.selectionStart ?? t.value.length; t.value = t.value.slice(0, p) + '{name}' + t.value.slice(p); msgDirty = true; t.focus(); preview(); };
$('saveMsg').onclick = act(async () => { await api('/api/message', { body: { message: $('msg').value } }); msgDirty = false; toast('Текст сохранён'); });
$('img').onchange = act(async () => { const f = $('img').files[0]; if (!f) return; const fd = new FormData(); fd.append('image', f); await api('/api/image', { form: fd }); imgVer = Date.now(); $('img').value = ''; toast('Картинка загружена'); });
$('imgDel').onclick = act(async () => { await api('/api/image', { method: 'DELETE' }); });

async function saveMsgIfDirty() { if (msgDirty) { await api('/api/message', { body: { message: $('msg').value } }); msgDirty = false; } }
$('testBtn').onclick = act(async () => { await saveMsgIfDirty(); await api('/api/test', { body: { phone: $('testPhone').value } }); toast('✅ Тест отправлен, проверь WhatsApp'); });
$('startBtn').onclick = act(async () => {
  await saveMsgIfDirty();
  if (!confirm(`Запустить рассылку на ${st.counts.pending} номеров?`)) return;
  await api('/api/start', { body: {} }); toast('Рассылка запущена. Можно закрыть страницу, она продолжится на сервере.');
});
$('pauseBtn').onclick = act(async () => { await api('/api/pause', { body: {} }); });
$('retryBtn').onclick = act(async () => { await api('/api/retry', { body: {} }); });
$('resetBtn').onclick = act(async () => { if (confirm('Сбросить статусы для новой рассылки?')) { await api('/api/reset', { body: {} }); toast('Готово. Измени текст и запускай.'); } });
$('saveSet').onclick = act(async () => {
  await api('/api/settings', { body: { dailyLimit: $('sLimit').value, minDelay: $('sMin').value, maxDelay: $('sMax').value, startHour: $('sStart').value, endHour: $('sEnd').value } });
  toast('Настройки сохранены');
});

document.querySelectorAll('.stats div').forEach((d) => d.onclick = async () => {
  const s = d.dataset.s, L = $('list');
  if (listFilter === s) { listFilter = null; L.classList.add('hide'); return; }
  listFilter = s;
  const items = await api('/api/contacts?status=' + s);
  L.innerHTML = items.length ? items.map((c) => `<div><span>${esc(fmtPhone(c.phone))} ${esc(c.name || '')}</span><span class="muted">${esc(c.error || fmtD(c.lastVisit) || '')}</span></div>`).join('') : '<div class="muted">Пусто</div>';
  L.classList.remove('hide');
});

// --- фильтр по дате визита ---
const fmtD = (d) => d ? d.split('-').reverse().join('.') : '';
function monthsAgo(m) { const d = new Date(); d.setMonth(d.getMonth() - m); return d.toLocaleDateString('sv-SE'); }
function initFilter() {
  filterTouched = true;
  const f = st.filter;
  $('fSince').value = f?.since || monthsAgo(6);
  $('fVisits').value = f?.minVisits || 1;
  $('fMax').value = f?.max || '';
  markQuick(); preview2();
}
function markQuick() {
  document.querySelectorAll('#fQuick button').forEach((b) => b.classList.toggle('on', +b.dataset.m ? $('fSince').value === monthsAgo(+b.dataset.m) : !$('fSince').value));
}
function filterBody() { return { since: $('fSince').value || null, minVisits: $('fVisits').value, max: $('fMax').value }; }
let pvT;
function preview2() {
  if (st?.dateRange) $('fRange').textContent = `Даты визитов в базе: с ${fmtD(st.dateRange.min)} по ${fmtD(st.dateRange.max)}`;
  clearTimeout(pvT);
  pvT = setTimeout(async () => {
    try {
      const d = await api('/api/filter/preview', { body: filterBody() });
      $('fPreview').innerHTML = `Под фильтр: <b>${d.count}</b> гостей` + (d.toSend !== d.count ? ` (ещё не отправлено: ${d.toSend})` : '') + (d.toSend ? ` · уйдёт примерно за <b>${d.days}</b> дн.` : '');
    } catch {}
  }, 250);
}
document.querySelectorAll('#fQuick button').forEach((b) => b.onclick = () => { $('fSince').value = +b.dataset.m ? monthsAgo(+b.dataset.m) : ''; markQuick(); preview2(); });
['fSince', 'fVisits', 'fMax'].forEach((id) => $(id).oninput = () => { markQuick(); preview2(); });
$('fMaxAuto').onclick = () => {
  const now = new Date(), end = new Date(now.getFullYear(), 11, 31);
  const days = Math.max(1, Math.round((end - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5) + (now.getHours() < st.settings.endHour ? 1 : 0));
  $('fMax').value = days * st.settings.dailyLimit - st.today;
  toast(`${days} дн. × ${st.settings.dailyLimit} в день`); preview2();
};
$('fApply').onclick = act(async () => { const d = await api('/api/filter', { body: filterBody() }); toast(`Готово: в очереди ${d.selected} гостей`); });
$('fClear').onclick = act(async () => { await api('/api/filter/clear', { body: {} }); filterTouched = false; toast('Фильтр снят'); });

refresh(); setInterval(refresh, 3000);
