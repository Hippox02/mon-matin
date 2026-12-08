// Source « manuelle » : les cours et rendez-vous que tu saisis toi-même.
import { weekdayOf } from '../dates.js';

export const manualSource = {
  id: 'manual',
  label: 'Saisie manuelle',
  editable: true, // on peut modifier / supprimer depuis l'application

  /** Renvoie les événements prévus le jour `iso` ("AAAA-MM-JJ"). */
  getEventsForDate(state, iso) {
    const wd = weekdayOf(iso);
    return state.events
      .filter((e) => (e.repeat === 'weekly' ? e.weekdays.includes(wd) : e.date === iso))
      .map((e) => ({ ...e, source: this.id }));
  },
};
