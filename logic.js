// Les règles de l'application, séparées de l'affichage pour être faciles à lire et à tester.

export const MAX_PRIORITIES = 3;

/** Ménage du jour : on retire ce qui est passé et terminé. */
export function dailyCleanup(state, today) {
  // Priorités des jours précédents déjà faites -> on les retire.
  state.priorities = state.priorities.filter((p) => p.date >= today || !p.done);
  // Échéances dépassées -> on les retire.
  state.deadlines = state.deadlines.filter((d) => d.date >= today);
  // Rendez-vous ponctuels passés -> on les retire (les cours hebdomadaires restent).
  state.events = state.events.filter((e) => e.repeat === 'weekly' || e.date >= today);
}

export function prioritiesFor(state, today) {
  return state.priorities.filter((p) => p.date === today);
}

/** Priorités des jours précédents non terminées (les plus récentes d'abord). */
export function leftovers(state, today) {
  return state.priorities
    .filter((p) => p.date < today && !p.done)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function shouldOfferCarry(state, today) {
  return leftovers(state, today).length > 0 && state.carry.answeredOn !== today;
}

/** accept = true : on reprend les priorités non faites (dans la limite de 3). */
export function carryOver(state, today, accept) {
  if (accept) {
    const free = MAX_PRIORITIES - prioritiesFor(state, today).length;
    leftovers(state, today).slice(0, Math.max(0, free)).forEach((p) => { p.date = today; });
  }
  state.priorities = state.priorities.filter((p) => p.date >= today);
  state.carry.answeredOn = today;
}

const toMin = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

/**
 * Pour chaque événement (déjà trié par heure), indique s'il est
 * 'past' (passé), 'now' (en cours), 'next' (le prochain) ou 'later'.
 * Sans heure de fin, on compte 1 heure.
 */
export function eventStatuses(events, now) {
  const n = toMin(now);
  let nextGiven = false;
  return events.map((e) => {
    const start = toMin(e.start);
    const end = e.end ? toMin(e.end) : start + 60;
    if (end <= n) return 'past';
    if (start <= n) return 'now';
    if (!nextGiven) { nextGiven = true; return 'next'; }
    return 'later';
  });
}

export function deadlineLabel(days) {
  if (days <= 0) return "Aujourd'hui";
  if (days === 1) return 'Demain';
  return `Dans ${days} jours`;
}

export function deadlineLevel(days) {
  if (days <= 0) return 'urgent';
  if (days <= 3) return 'soon';
  return 'later';
}
