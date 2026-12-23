// Хранение всего состояния в data/state.json
const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
fs.mkdirSync(path.join(DATA_DIR, 'uploads'), { recursive: true });
const FILE = path.join(DATA_DIR, 'state.json');

const defaults = {
  contacts: [], // {phone, name, status: pending|sent|failed|no_wa|stop, error, at}
  message: "{name}, с наступающим Новым годом! 🎄✨\n\nСпасибо, что в этом году выбирали нас: ради ваших улыбок за нашими столами мы и работаем каждый день.\n\nПусть 2027 год будет щедрым на тёплые встречи, вкусные моменты и поводы для праздника. Здоровья вам и вашим близким, удачи во всех делах и только приятных сюрпризов!\n\n🎁 Наш подарок: при посещении в январе покажите это сообщение и получите десерт от шефа в подарок.\n\nС любовью, команда ресторана «НАЗВАНИЕ» ❤️\n📞 +7 900 000-00-00\n\nЧтобы не получать рассылку, ответьте «СТОП».",
  image: null,
  settings: { dailyLimit: 200, minDelay: 15, maxDelay: 35, startHour: 10, endHour: 21, pauseEvery: 25, longPauseMin: 5 },
  running: false,
  filter: null,
  daily: { date: '', count: 0 },
  log: [],
};

let state = { ...defaults };
try {
  const saved = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  state = { ...defaults, ...saved, settings: { ...defaults.settings, ...saved.settings } };
} catch {}

let timer = null;
function save() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    fs.writeFileSync(FILE + '.tmp', JSON.stringify(state));
    fs.renameSync(FILE + '.tmp', FILE);
  }, 300);
}

function log(text) {
  state.log.unshift({ t: new Date().toISOString(), text });
  state.log = state.log.slice(0, 200);
  save();
}

function today() {
  return new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD в часовом поясе сервера (TZ)
}
function dailyCount() {
  if (state.daily.date !== today()) state.daily = { date: today(), count: 0 };
  return state.daily.count;
}

module.exports = { get state() { return state; }, save, log, dailyCount, DATA_DIR };
