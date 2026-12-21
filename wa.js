// Подключение к WhatsApp (реальное или MOCK для проверки интерфейса)
const path = require('path');
const QRCode = require('qrcode');
const { DATA_DIR } = require('./store');

class WA {
  constructor({ onStop, onLog }) {
    this.status = 'starting'; // starting | qr | ready | disconnected
    this.qr = null;
    this.pairCode = null;
    this.me = null;
    this.onStop = onStop;
    this.onLog = onLog;
  }

  async init() {
    if (process.env.MOCK) return this.initMock();
    const { Client, LocalAuth } = require('whatsapp-web.js');
    this.client = new Client({
      authStrategy: new LocalAuth({ dataPath: path.join(DATA_DIR, 'session') }),
      puppeteer: {
        headless: true,
        executablePath: process.env.CHROME_PATH || undefined,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
      },
    });
    const c = this.client;
    c.on('qr', async (qr) => { this.status = 'qr'; this.qr = await QRCode.toDataURL(qr, { margin: 1, width: 300 }); });
    c.on('code', (code) => { this.pairCode = code.length === 8 ? code.slice(0, 4) + '-' + code.slice(4) : code; });
    c.on('ready', () => {
      this.status = 'ready'; this.qr = null; this.pairCode = null; this.me = c.info?.wid?.user || null;
      this.onLog(`WhatsApp подключён (${this.me})`);
    });
    c.on('disconnected', (r) => {
      this.status = 'disconnected'; this.onLog(`WhatsApp отключён: ${r}. Переподключение...`);
      setTimeout(() => this.restart(), 5000);
    });
    c.on('message', async (msg) => {
      if (!/^\s*(стоп|stop)\s*[.!]?\s*$/i.test(msg.body || '')) return;
      try { const ct = await msg.getContact(); this.onStop(ct.number || msg.from.split('@')[0]); } catch {}
    });
    await c.initialize().catch((e) => { this.onLog('Ошибка запуска WhatsApp: ' + e.message); this.status = 'disconnected'; });
  }

  // вход по номеру телефона: WhatsApp → Связанные устройства → Привязать по номеру телефона
  async pair(phone) {
    if (process.env.MOCK) {
      this.pairCode = 'K7QX-92MD';
      clearTimeout(this.mockT);
      this.mockT = setTimeout(() => { this.status = 'ready'; this.qr = null; this.pairCode = null; this.me = phone; this.onLog('WhatsApp подключён (MOCK)'); }, 8000);
      return this.pairCode;
    }
    if (this.status !== 'qr') throw new Error('Дождись, пока WhatsApp загрузится (появится QR), и попробуй снова');
    const code = await this.client.requestPairingCode(phone, true);
    this.pairCode = code.length === 8 ? code.slice(0, 4) + '-' + code.slice(4) : code;
    return this.pairCode;
  }

  async restart() {
    try { await this.client?.destroy(); } catch {}
    this.status = 'starting'; this.pairCode = null;
    this.init();
  }

  async logout() {
    if (process.env.MOCK) { this.status = 'qr'; return this.initMock(); }
    try { await this.client.logout(); } catch {}
    this.restart();
  }

  // returns 'sent' | 'no_wa'; throws on error
  async send(phone, text, imagePath) {
    if (process.env.MOCK) return this.sendMock(phone);
    const { MessageMedia } = require('whatsapp-web.js');
    const wid = await this.client.getNumberId(phone);
    if (!wid) return 'no_wa';
    if (imagePath) await this.client.sendMessage(wid._serialized, MessageMedia.fromFilePath(imagePath), { caption: text });
    else await this.client.sendMessage(wid._serialized, text);
    return 'sent';
  }

  // ---- MOCK ----
  async initMock() {
    this.status = 'qr';
    this.qr = await QRCode.toDataURL('MOCK-QR-' + Date.now(), { margin: 1, width: 300 });
    this.pairCode = null;
  }
  async sendMock(phone) {
    await new Promise((r) => setTimeout(r, 300));
    if (phone.endsWith('0')) return 'no_wa';
    if (phone.endsWith('13')) throw new Error('тестовая ошибка');
    return 'sent';
  }
}

module.exports = WA;
