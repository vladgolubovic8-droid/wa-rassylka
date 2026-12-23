// Разбор Excel/CSV: телефоны, имена, даты визитов
const XLSX = require('xlsx');

function normalizePhone(raw) {
  if (raw instanceof Date) return null;
  let d = String(raw ?? '').replace(/\D/g, '');
  if (d.length === 11 && d.startsWith('8')) d = '7' + d.slice(1);
  if (d.startsWith('00')) d = d.slice(2);                          // 0034... → 34...
  if (d.length === 9 && /^[6789]/.test(d)) d = '34' + d;           // Испания без кода: 612345678 → 34612345678
  if (d.length === 10 && d.startsWith('9')) d = '7' + d;
  if (d.length === 10 && (d.startsWith('8') || d.startsWith('7'))) return null; // российский номер без одной цифры
  if (d.startsWith('7') && d.length !== 11) return null;
  return d.length >= 10 && d.length <= 15 ? d : null;
}

const pad = (n) => String(n).padStart(2, '0');
function ymd(y, m, d) {
  if (y < 100) y += 2000;
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  return `${y}-${pad(m)}-${pad(d)}`;
}
// → 'YYYY-MM-DD' или null. Формат дня: сначала день (Испания/Россия)
function parseDate(v) {
  if (v instanceof Date && !isNaN(v)) {
    const t = new Date(v.getTime() + 12 * 3600e3);
    return ymd(t.getFullYear(), t.getMonth() + 1, t.getDate());
  }
  if (typeof v === 'number' && v > 30000 && v < 80000) { // серийная дата Excel
    const t = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 864e5);
    return ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
  }
  const s = String(v ?? '').trim();
  let m = s.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
  if (m) return ymd(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[-./](\d{1,2})[-./](\d{2}|\d{4})(?!\d)/);
  if (m) {
    let d = +m[1], mo = +m[2];
    if (mo > 12 && d <= 12) [d, mo] = [mo, d];
    return ymd(+m[3], mo, d);
  }
  return null;
}

const isText = (v) => typeof v === 'string' && /[a-zа-яё]/i.test(v) && !normalizePhone(v);

function parseFile(buffer) {
  const wb = XLSX.read(buffer, { type: 'buffer', cellDates: true });
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '', raw: true })
    .filter((r) => r.some((c) => String(c).trim()));
  if (!rows.length) return { contacts: [], bad: [], hasDates: false };

  const cols = Math.max(...rows.map((r) => r.length));
  const header = rows[0].map((h) => String(h).toLowerCase());
  const countCol = (fn, skip) => {
    let best = -1, col = -1;
    for (let c = 0; c < cols; c++) {
      if (skip.includes(c)) continue;
      const n = rows.filter((r) => fn(r[c])).length;
      if (n > best) { best = n; col = c; }
    }
    return [col, best];
  };

  // телефоны: колонка с наибольшим числом валидных номеров
  let [phoneCol] = countCol(normalizePhone, []);
  const hp = header.findIndex((h) => /(тел|phone|móvil|movil|tel[eé]fono|номер)/.test(h));
  if (hp >= 0 && rows.filter((r) => normalizePhone(r[hp])).length >= rows.length * 0.5) phoneCol = hp;

  // имя: по заголовку, иначе колонка с текстом
  let nameCol = header.findIndex((h, i) => i !== phoneCol && /(имя|name|nombre|фио|клиент|гость|cliente)/.test(h));
  if (nameCol < 0) { const [c, n] = countCol(isText, [phoneCol]); nameCol = n > 0 ? c : -1; }

  // дата визита: по заголовку, иначе колонка, где больше 30% дат
  let dateCol = header.findIndex((h, i) => i !== phoneCol && i !== nameCol && /(дат|date|fecha|визит|visit|última|ultima|reserva|брон)/.test(h));
  if (dateCol >= 0 && rows.slice(1).filter((r) => parseDate(r[dateCol])).length === 0) dateCol = -1;
  if (dateCol < 0) {
    const [c, n] = countCol(parseDate, [phoneCol, nameCol]);
    if (n >= rows.length * 0.3) dateCol = c;
  }

  const byPhone = new Map(), bad = [];
  rows.forEach((r, i) => {
    const phone = normalizePhone(r[phoneCol]);
    if (!phone) {
      const raw = String(r[phoneCol] ?? '').trim();
      if (raw && !(i === 0 && /[a-zа-яё]/i.test(raw))) bad.push(raw);
      return;
    }
    let name = nameCol >= 0 && !(r[nameCol] instanceof Date) ? String(r[nameCol] ?? '').trim() : '';
    name = name.split(/\s+/)[0] || '';
    if (name) name = name[0].toUpperCase() + name.slice(1).toLowerCase();
    const date = dateCol >= 0 ? parseDate(r[dateCol]) : null;
    const c = byPhone.get(phone);
    if (!c) byPhone.set(phone, { phone, name, lastVisit: date, visits: 1 });
    else {
      c.visits++;
      if (!c.name && name) c.name = name;
      if (date && (!c.lastVisit || date > c.lastVisit)) c.lastVisit = date;
    }
  });

  const contacts = [...byPhone.values()];
  const hasDates = contacts.some((c) => c.lastVisit);
  // сначала самые свежие и частые гости
  contacts.sort((a, b) => (b.lastVisit || '').localeCompare(a.lastVisit || '') || b.visits - a.visits);
  return { contacts, bad, hasDates, dateColumn: dateCol >= 0 ? String(rows[0][dateCol]) : null };
}

function render(tpl, name) {
  if (name) return tpl.replace(/\{name\}/g, name);
  return tpl.replace(/\{name\},?\s*/g, '').replace(/^\s*./, (c) => c.toUpperCase());
}

module.exports = { parseFile, normalizePhone, parseDate, render };
