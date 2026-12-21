// Разбор Excel/CSV и нормализация номеров
const XLSX = require('xlsx');

function normalizePhone(raw) {
  let d = String(raw ?? '').replace(/\D/g, '');
  if (d.length === 11 && d.startsWith('8')) d = '7' + d.slice(1);
  if (d.startsWith('00')) d = d.slice(2);                          // 0034... → 34...
  if (d.length === 9 && /^[6789]/.test(d)) d = '34' + d;           // Испания без кода: 612345678 → 34612345678
  if (d.length === 10 && d.startsWith('9')) d = '7' + d;
  if (d.length === 10 && (d.startsWith('8') || d.startsWith('7'))) return null; // российский номер без одной цифры
  if (d.startsWith('7') && d.length !== 11) return null;
  return d.length >= 10 && d.length <= 15 ? d : null;
}

function parseFile(buffer) {
  const wb = XLSX.read(buffer, { type: 'buffer', raw: false });
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' })
    .filter((r) => r.some((c) => String(c).trim()));
  if (!rows.length) return { contacts: [], bad: [] };

  const cols = Math.max(...rows.map((r) => r.length));
  // колонка с телефонами — где больше всего валидных номеров
  let phoneCol = 0, best = -1;
  for (let c = 0; c < cols; c++) {
    const n = rows.filter((r) => normalizePhone(r[c])).length;
    if (n > best) { best = n; phoneCol = c; }
  }
  // колонка с именем — по заголовку, иначе где больше всего текста
  const header = rows[0].map((h) => String(h).toLowerCase());
  let nameCol = header.findIndex((h, i) => i !== phoneCol && /(имя|name|фио|клиент|гость)/.test(h));
  if (nameCol < 0) {
    let bestText = 0;
    for (let c = 0; c < cols; c++) {
      if (c === phoneCol) continue;
      const n = rows.filter((r) => /[a-zа-яё]/i.test(String(r[c])) && !normalizePhone(r[c])).length;
      if (n > bestText) { bestText = n; nameCol = c; }
    }
  }

  const seen = new Set(), contacts = [], bad = [];
  rows.forEach((r, i) => {
    const phone = normalizePhone(r[phoneCol]);
    if (!phone) { if (i > 0 || !/[a-zа-яё]/i.test(String(r[phoneCol]))) bad.push(String(r[phoneCol])); return; }
    if (seen.has(phone)) return;
    seen.add(phone);
    let name = nameCol >= 0 ? String(r[nameCol] ?? '').trim() : '';
    name = name.split(/\s+/)[0] || ''; // только имя, без фамилии
    if (name) name = name[0].toUpperCase() + name.slice(1).toLowerCase();
    contacts.push({ phone, name });
  });
  return { contacts, bad };
}

function render(tpl, name) {
  if (name) return tpl.replace(/\{name\}/g, name);
  return tpl.replace(/\{name\},?\s*/g, '').replace(/^\s*./, (c) => c.toUpperCase());
}

module.exports = { parseFile, normalizePhone, render };
