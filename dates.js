// Petits outils pour manipuler les dates.
// Les dates sont stockées en texte au format "AAAA-MM-JJ" (ex. "2026-12-08"),
// et les heures au format "HH:MM" (ex. "08:30").

const pad = (n) => String(n).padStart(2, '0');

/** Transforme un objet Date en "AAAA-MM-JJ" (heure locale du téléphone). */
export function toISO(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayISO() {
  return toISO(new Date());
}

/** "AAAA-MM-JJ" -> objet Date (à minuit, heure locale). */
export function fromISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso, n) {
  const d = fromISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

/** Nombre de jours entre deux dates (b - a). Insensible aux changements d'heure. */
export function daysBetween(a, b) {
  const [ya, ma, da] = a.split('-').map(Number);
  const [yb, mb, db] = b.split('-').map(Number);
  return Math.round((Date.UTC(yb, mb - 1, db) - Date.UTC(ya, ma - 1, da)) / 86400000);
}

/** Jour de la semaine : 0 = dimanche, 1 = lundi, … 6 = samedi. */
export function weekdayOf(iso) {
  return fromISO(iso).getDay();
}

export function nowHHMM(d = new Date()) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const longFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const shortFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });

/** "Mardi 8 décembre" */
export function formatLong(iso) {
  const s = longFmt.format(fromISO(iso));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "ven. 18 déc." */
export function formatShort(iso) {
  return shortFmt.format(fromISO(iso));
}

export function greetingFor(d = new Date()) {
  const h = d.getHours();
  if (h >= 5 && h < 12) return 'Bonjour';
  if (h >= 12 && h < 18) return 'Bon après-midi';
  return 'Bonsoir';
}

/** Lundi en premier, comme en France. [valeur, lettre, nom complet] */
export const WEEKDAYS = [
  [1, 'L', 'lundi'],
  [2, 'M', 'mardi'],
  [3, 'M', 'mercredi'],
  [4, 'J', 'jeudi'],
  [5, 'V', 'vendredi'],
  [6, 'S', 'samedi'],
  [0, 'D', 'dimanche'],
];
