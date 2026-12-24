// Kravatiler site: static files + quote form + private list of enquiries. No dependencies.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = +process.env.PORT || 3002;
const ROOT = path.join(__dirname, 'public');
const DATA = process.env.DATA_DIR || path.join(__dirname, 'data');
const ADMIN = process.env.ADMIN_PASSWORD || '';
fs.mkdirSync(DATA, { recursive: true });
const QUOTES = path.join(DATA, 'quotes.jsonl');

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml' };
const SEC = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN' };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const send = (res, code, body, type = 'text/plain; charset=utf-8', extra = {}) => { res.writeHead(code, { 'Content-Type': type, ...SEC, ...extra }); res.end(body); };
const clientIp = (req) => (req.socket.remoteAddress === '127.0.0.1' || req.socket.remoteAddress === '::1') && req.headers['x-forwarded-for'] ? req.headers['x-forwarded-for'].split(',')[0].trim() : req.socket.remoteAddress;

const hits = new Map(); // simple limit: 5 enquiries per IP per hour
function limited(ip) {
  const now = Date.now(), list = (hits.get(ip) || []).filter((t) => now - t < 3600e3);
  list.push(now); hits.set(ip, list); return list.length > 5;
}

function readBody(req, max = 20000) {
  return new Promise((ok, bad) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > max) { bad(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => ok(Buffer.concat(chunks).toString('utf8'))); req.on('error', bad);
  });
}

async function quote(req, res) {
  let d;
  try { d = JSON.parse(await readBody(req)); } catch { return send(res, 400, JSON.stringify({ error: 'Could not read the form' }), 'application/json'); }
  if (d.company) return send(res, 200, '{"ok":true}', 'application/json'); // honeypot: bots fill it
  const clean = (v, n) => String(v ?? '').trim().slice(0, n);
  const q = { at: new Date().toISOString(), name: clean(d.name, 120), phone: clean(d.phone, 40), email: clean(d.email, 160), postcode: clean(d.postcode, 16),
    project: clean(d.project, 60), message: clean(d.message, 3000), ip: clientIp(req) };
  if (!q.name || (!q.phone && !q.email)) return send(res, 400, JSON.stringify({ error: 'Please add your name and a phone or email' }), 'application/json');
  if (q.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(q.email)) return send(res, 400, JSON.stringify({ error: 'That email does not look right' }), 'application/json');
  if (limited(q.ip)) return send(res, 429, JSON.stringify({ error: 'Too many enquiries from this connection' }), 'application/json');
  fs.appendFileSync(QUOTES, JSON.stringify(q) + '\n');
  send(res, 200, '{"ok":true}', 'application/json');
}

function admin(req, res) {
  const [type, val] = (req.headers.authorization || '').split(' ');
  const pass = type === 'Basic' ? Buffer.from(val || '', 'base64').toString().split(':').slice(1).join(':') : '';
  const ok = ADMIN && pass.length === ADMIN.length && crypto.timingSafeEqual(Buffer.from(pass), Buffer.from(ADMIN));
  if (!ok) return send(res, 401, 'Login required', 'text/plain', { 'WWW-Authenticate': 'Basic realm="Kravatiler enquiries"' });
  const rows = fs.existsSync(QUOTES) ? fs.readFileSync(QUOTES, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)).reverse() : [];
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Enquiries · Kravatiler</title>
<style>body{margin:0;background:#0b0d14;color:#eef0f5;font:15px/1.5 system-ui,sans-serif}main{max-width:900px;margin:0 auto;padding:24px 16px}
h1{font-size:22px;font-weight:500;margin:0 0 16px}.q{background:#11141c;border:1px solid rgba(238,240,245,.08);border-radius:14px;padding:16px;margin-bottom:12px}
.t{color:#7a8296;font:12px ui-monospace,monospace}.n{font-size:17px;font-weight:500;margin:4px 0}a{color:#5fe0a8}p{color:#a3a9b8;white-space:pre-wrap;margin:8px 0 0}</style>
<main><h1>Enquiries (${rows.length})</h1>${rows.map((q) => `<div class="q"><div class="t">${esc(new Date(q.at).toLocaleString('en-GB', { timeZone: 'Europe/London' }))} · ${esc(q.project)} · ${esc(q.postcode)}</div>
<div class="n">${esc(q.name)}</div>${q.phone ? `<a href="tel:${esc(q.phone)}">${esc(q.phone)}</a> ` : ''}${q.email ? `<a href="mailto:${esc(q.email)}">${esc(q.email)}</a>` : ''}${q.message ? `<p>${esc(q.message)}</p>` : ''}</div>`).join('') || '<p>No enquiries yet</p>'}</main>`;
  send(res, 200, html, 'text/html; charset=utf-8', { 'Cache-Control': 'no-store' });
}

function serveStatic(req, res, urlPath) {
  let p = decodeURIComponent(urlPath);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT)) return send(res, 403, 'Forbidden');
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'Not found');
    const ext = path.extname(file);
    const cache = ext === '.html' ? 'no-cache' : (/[?&]v=/.test(req.url) || ['.woff2', '.jpg', '.png', '.webp'].includes(ext) ? 'public, max-age=2592000' : 'public, max-age=3600');
    res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': cache, ...SEC });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'POST' && url.pathname === '/api/quote') return quote(req, res).catch(() => send(res, 500, '{"error":"Server error"}', 'application/json'));
  if (url.pathname === '/admin') return admin(req, res);
  if (req.method === 'GET' || req.method === 'HEAD') return serveStatic(req, res, url.pathname);
  send(res, 405, 'Method not allowed');
}).listen(PORT, '127.0.0.1', () => console.log(`Kravatiler on http://127.0.0.1:${PORT}`));
