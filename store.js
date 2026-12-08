// Enregistrement des données sur le téléphone (localStorage).
// Rien ne part sur Internet : tout reste dans le navigateur de l'appareil.

const KEY = 'mon-matin';
const SCHEMA = 1; // à augmenter si un jour la forme des données change

function empty() {
  return {
    schema: SCHEMA,
    settings: { name: '', welcomed: false },
    events: [],      // cours et rendez-vous saisis à la main
    priorities: [],  // { id, text, done, date }
    deadlines: [],   // { id, title, date }
    carry: { answeredOn: null }, // jour où l'on a répondu à « reprendre les priorités d'hier ? »
  };
}

export function uid() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

const str = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isTime = (v) => typeof v === 'string' && /^\d{2}:\d{2}$/.test(v);
const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);

/** Vérifie et nettoie des données (au chargement ou à l'import d'une sauvegarde). */
export function normalize(raw) {
  const s = empty();
  if (!raw || typeof raw !== 'object') return s;

  s.settings.name = str(raw.settings?.name, 40);
  s.settings.welcomed = !!raw.settings?.welcomed;
  s.carry.answeredOn = isDate(raw.carry?.answeredOn) ? raw.carry.answeredOn : null;

  s.events = list(raw.events)
    .map((e) => ({
      id: str(e.id, 64) || uid(),
      title: str(e.title, 80),
      start: isTime(e.start) ? e.start : '',
      end: isTime(e.end) ? e.end : '',
      place: str(e.place, 80),
      repeat: e.repeat === 'weekly' ? 'weekly' : 'once',
      date: isDate(e.date) ? e.date : '',
      weekdays: [...new Set((Array.isArray(e.weekdays) ? e.weekdays : [])
        .map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6))],
    }))
    .filter((e) => e.title && e.start && (e.repeat === 'weekly' ? e.weekdays.length : e.date));

  s.priorities = list(raw.priorities)
    .map((p) => ({ id: str(p.id, 64) || uid(), text: str(p.text, 100), done: !!p.done, date: p.date }))
    .filter((p) => p.text && isDate(p.date));

  s.deadlines = list(raw.deadlines)
    .map((d) => ({ id: str(d.id, 64) || uid(), title: str(d.title, 80), date: d.date }))
    .filter((d) => d.title && isDate(d.date));

  return s;
}

function load() {
  try {
    return normalize(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return empty();
  }
}

let state = load();
const listeners = new Set();

export function getState() {
  return state;
}

/** Modifie les données, les enregistre, puis prévient l'écran de se redessiner. */
export function update(change) {
  change(state);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Enregistrement impossible', err);
  }
  listeners.forEach((fn) => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
}

// ---- Sauvegarde / restauration ----

export function exportData() {
  return JSON.stringify({ app: 'mon-matin', exportedAt: new Date().toISOString(), data: state }, null, 2);
}

export function importData(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Ce fichier n'est pas lisible.");
  }
  if (parsed?.app !== 'mon-matin' || !parsed.data) {
    throw new Error("Ce fichier n'est pas une sauvegarde Mon matin.");
  }
  const next = normalize(parsed.data);
  next.settings.welcomed = true;
  update((s) => Object.assign(s, next));
}

export function resetAll() {
  const keepName = { ...empty(), settings: { name: '', welcomed: true } };
  update((s) => Object.assign(s, keepName));
}
