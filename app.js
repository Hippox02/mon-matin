// Point d'entrée : affiche l'écran principal et gère les formulaires.
import { getState, update, subscribe, exportData, importData, resetAll, uid } from './store.js';
import {
  todayISO, addDays, daysBetween, weekdayOf, nowHHMM, formatLong, formatShort, greetingFor, WEEKDAYS,
} from './dates.js';
import {
  MAX_PRIORITIES, dailyCleanup, prioritiesFor, leftovers, shouldOfferCarry, carryOver,
  eventStatuses, deadlineLabel, deadlineLevel,
} from './logic.js';
import { eventsForDate, sourceOf } from './sources/index.js';
import { h, icon, field, openSheet, closeSheet, invalid, toast } from './ui.js';

const $ = (id) => document.getElementById(id);
const ICON_REPEAT = 'M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3';
const ICON_CHECK = 'M5 12.5l4.5 4.5L19 7.5';

let today = todayISO();

// ================= Affichage =================

function render() {
  const s = getState();
  renderHeader(s);
  renderCarry(s);
  renderEvents(s);
  renderPriorities(s);
  renderDeadlines(s);
}

function renderHeader(s) {
  $('date').textContent = formatLong(today);
  const name = s.settings.name;
  $('greeting').textContent = name ? `${greetingFor()} ${name}` : greetingFor();
}

function renderCarry(s) {
  const box = $('carry');
  if (!shouldOfferCarry(s, today)) {
    box.replaceChildren();
    return;
  }
  const items = leftovers(s, today).slice(0, MAX_PRIORITIES);
  const n = items.length;
  box.replaceChildren(
    h('div', { class: 'banner', role: 'region', 'aria-label': 'Priorités non terminées' },
      h('p', { class: 'banner-title' },
        n === 1 ? '1 priorité non terminée' : `${n} priorités non terminées`),
      h('ul', {}, items.map((p) => h('li', {}, p.text))),
      h('p', { class: 'banner-q' }, 'Les reprendre aujourd’hui ?'),
      h('div', { class: 'banner-actions' },
        h('button', { type: 'button', class: 'btn primary', onclick: () => update((st) => carryOver(st, today, true)) }, 'Oui, reprendre'),
        h('button', { type: 'button', class: 'btn ghost', onclick: () => update((st) => carryOver(st, today, false)) }, 'Non'))));
}

function renderEvents(s) {
  const events = eventsForDate(s, today);
  const statuses = eventStatuses(events, nowHHMM());
  const list = $('events');
  if (!events.length) {
    list.replaceChildren(h('li', {}, emptyButton('Rien de prévu aujourd’hui', 'Ajouter un cours ou un RDV', () => editEvent())));
    return;
  }
  list.replaceChildren(...events.map((e, i) => {
    const st = statuses[i];
    return h('li', {},
      h('button', { type: 'button', class: `item event ${st}`, onclick: () => editEvent(e) },
        h('span', { class: 'time' }, h('strong', {}, e.start), e.end && h('span', {}, e.end)),
        h('span', { class: 'body' },
          h('span', { class: 'title' }, e.title),
          (e.place || e.repeat === 'weekly') && h('span', { class: 'meta' },
            e.repeat === 'weekly' && h('span', { class: 'repeat', title: 'Chaque semaine' }, icon(ICON_REPEAT, 14)),
            e.place)),
        st === 'now' && h('span', { class: 'badge now' }, 'En cours'),
        st === 'next' && h('span', { class: 'badge' }, 'Ensuite')));
  }));
}

function renderPriorities(s) {
  const items = prioritiesFor(s, today);
  const done = items.filter((p) => p.done).length;
  $('prio-count').textContent = items.length ? `${done}/${items.length}` : '';

  const rows = items.map((p) => h('li', { class: `prio${p.done ? ' done' : ''}` },
    h('button', {
      type: 'button', class: 'check', role: 'checkbox', 'aria-checked': String(p.done),
      'aria-label': `${p.done ? 'Décocher' : 'Cocher'} : ${p.text}`,
      onclick: () => update((st) => {
        const x = st.priorities.find((q) => q.id === p.id);
        if (x) x.done = !x.done;
      }),
    }, icon(ICON_CHECK, 20)),
    h('button', { type: 'button', class: 'prio-text', onclick: () => editPriority(p) }, p.text)));

  for (let i = items.length; i < MAX_PRIORITIES; i++) {
    rows.push(h('li', {},
      h('button', { type: 'button', class: 'slot', onclick: () => editPriority() },
        h('span', { class: 'slot-plus', 'aria-hidden': 'true' }, '+'),
        `Ajouter une priorité`)));
  }
  $('priorities').replaceChildren(...rows);
}

function renderDeadlines(s) {
  const items = [...s.deadlines]
    .filter((d) => d.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
  const list = $('deadlines');
  if (!items.length) {
    list.replaceChildren(h('li', {}, emptyButton('Aucune échéance à venir', 'Ajouter une échéance', () => editDeadline())));
    return;
  }
  list.replaceChildren(...items.map((d) => {
    const days = daysBetween(today, d.date);
    return h('li', {},
      h('button', { type: 'button', class: 'item deadline', onclick: () => editDeadline(d) },
        h('span', { class: 'body' },
          h('span', { class: 'title' }, d.title),
          h('span', { class: 'meta' }, formatShort(d.date))),
        h('span', { class: `pill ${deadlineLevel(days)}` }, deadlineLabel(days))));
  }));
}

function emptyButton(text, action, onclick) {
  return h('button', { type: 'button', class: 'empty', onclick },
    h('span', {}, text),
    h('span', { class: 'empty-action' }, `+ ${action}`));
}

// ================= Formulaires =================

function textInput(name, value, attrs = {}) {
  return h('input', { type: 'text', name, value: value ?? '', enterkeyhint: 'done', ...attrs });
}

function editEvent(ev) {
  if (ev && sourceOf(ev)?.editable === false) {
    toast(`Cet événement vient de « ${sourceOf(ev).label} » : modifie-le là-bas.`);
    return;
  }
  const isNew = !ev;
  const e = ev ?? { title: '', start: '', end: '', place: '', repeat: 'once', date: today, weekdays: [weekdayOf(today)] };
  const weekdays = e.weekdays?.length ? e.weekdays : [weekdayOf(e.date || today)];

  const dateInput = h('input', { type: 'date', name: 'date', value: e.date || today });
  const dateField = field('Date', dateInput);
  const dayChecks = WEEKDAYS.map(([v, short, long]) => h('label', { class: 'chip' },
    h('input', { type: 'checkbox', name: 'weekday', value: v, checked: weekdays.includes(v), 'aria-label': long }),
    h('span', { 'aria-hidden': 'true' }, short)));
  const daysField = h('fieldset', { class: 'field' },
    h('legend', { class: 'label' }, 'Quels jours ?'),
    h('div', { class: 'chips' }, dayChecks),
    !isNew && e.repeat === 'weekly' && h('span', { class: 'hint' }, 'Les changements s’appliquent à toutes les semaines.'));

  const radio = (value, label) => h('label', { class: 'seg' },
    h('input', { type: 'radio', name: 'repeat', value, checked: e.repeat === value }),
    h('span', {}, label));
  const repeat = h('div', { class: 'segmented' }, radio('once', 'Une fois'), radio('weekly', 'Chaque semaine'));

  const setMode = (m) => {
    dateField.hidden = m === 'weekly';
    daysField.hidden = m !== 'weekly';
    dateInput.required = m !== 'weekly';
  };
  repeat.addEventListener('change', (evt) => setMode(evt.target.value));

  const startInput = h('input', { type: 'time', name: 'start', value: e.start, required: true });
  const endInput = h('input', { type: 'time', name: 'end', value: e.end });

  openSheet({
    title: isNew ? 'Nouveau cours / RDV' : 'Modifier',
    content: [
      field('Titre', textInput('title', e.title, { required: true, maxlength: 80, placeholder: 'Ex. : Amphi de droit', 'data-autofocus': isNew })),
      h('div', { class: 'row2' }, field('Début', startInput), field('Fin', endInput, 'Facultatif')),
      field('Lieu', textInput('place', e.place, { maxlength: 80, placeholder: 'Facultatif — ex. : Salle B204' })),
      h('div', { class: 'field' }, h('span', { class: 'label' }, 'Répétition'), repeat),
      dateField,
      daysField,
    ],
    onSubmit: (fd) => {
      const mode = fd.get('repeat');
      const start = fd.get('start');
      const end = fd.get('end');
      const days = fd.getAll('weekday').map(Number);
      if (end && end <= start) return invalid(endInput, 'La fin doit être après le début.');
      if (mode === 'weekly' && !days.length) return invalid(dayChecks[0].querySelector('input'), 'Choisis au moins un jour.');

      const data = {
        title: fd.get('title').trim(),
        start,
        end,
        place: fd.get('place').trim(),
        repeat: mode,
        date: mode === 'weekly' ? '' : fd.get('date'),
        weekdays: mode === 'weekly' ? days : [],
      };
      update((st) => {
        if (isNew) st.events.push({ id: uid(), ...data });
        else Object.assign(st.events.find((x) => x.id === e.id) ?? {}, data);
      });
      toast(isNew ? 'Ajouté ✓' : 'Modifié ✓');
    },
    onDelete: !isNew && (() => update((st) => { st.events = st.events.filter((x) => x.id !== e.id); })),
  });
  setMode(e.repeat);
}

function editPriority(p) {
  const isNew = !p;
  if (isNew && prioritiesFor(getState(), today).length >= MAX_PRIORITIES) {
    toast('Tu as déjà 3 priorités aujourd’hui. Termine ou supprime-en une.');
    return;
  }
  openSheet({
    title: isNew ? 'Nouvelle priorité' : 'Modifier la priorité',
    content: field('Ma priorité', textInput('text', p?.text, {
      required: true, maxlength: 100, placeholder: 'Ex. : Relire le chapitre 3', 'data-autofocus': true,
    })),
    onSubmit: (fd) => {
      const text = fd.get('text').trim();
      update((st) => {
        if (isNew) st.priorities.push({ id: uid(), text, done: false, date: today });
        else {
          const x = st.priorities.find((q) => q.id === p.id);
          if (x) x.text = text;
        }
      });
    },
    onDelete: !isNew && (() => update((st) => { st.priorities = st.priorities.filter((q) => q.id !== p.id); })),
  });
}

function editDeadline(d) {
  const isNew = !d;
  openSheet({
    title: isNew ? 'Nouvelle échéance' : 'Modifier l’échéance',
    content: [
      field('Quoi ?', textInput('title', d?.title, {
        required: true, maxlength: 80, placeholder: 'Ex. : Partiel de maths', 'data-autofocus': isNew,
      })),
      field('Pour quand ?', h('input', { type: 'date', name: 'date', required: true, min: today, value: d?.date ?? addDays(today, 7) })),
    ],
    onSubmit: (fd) => {
      const data = { title: fd.get('title').trim(), date: fd.get('date') };
      update((st) => {
        if (isNew) st.deadlines.push({ id: uid(), ...data });
        else Object.assign(st.deadlines.find((x) => x.id === d.id) ?? {}, data);
      });
      toast(isNew ? 'Échéance ajoutée ✓' : 'Modifié ✓');
    },
    onDelete: !isNew && (() => update((st) => { st.deadlines = st.deadlines.filter((x) => x.id !== d.id); })),
  });
}

function openChooser() {
  const full = prioritiesFor(getState(), today).length >= MAX_PRIORITIES;
  const choice = (label, sub, fn, disabled) => h('button', { type: 'button', class: 'choice', onclick: fn, disabled },
    h('span', { class: 'title' }, label), h('span', { class: 'meta' }, sub));
  openSheet({
    title: 'Ajouter',
    content: h('div', { class: 'choices' },
      choice('Cours ou rendez-vous', 'Une fois ou chaque semaine', () => editEvent()),
      choice('Priorité du jour', full ? 'Déjà 3 priorités aujourd’hui' : 'À cocher quand c’est fait', () => editPriority(), full),
      choice('Échéance', 'Examen, rendu, inscription…', () => editDeadline())),
  });
}

function openSettings() {
  const s = getState();
  const fileInput = h('input', { type: 'file', accept: 'application/json,.json', class: 'sr', 'aria-label': 'Choisir un fichier de sauvegarde' });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (!confirm('Remplacer toutes les données actuelles par cette sauvegarde ?')) return;
    try {
      importData(await file.text());
      closeSheet();
      toast('Sauvegarde importée ✓');
    } catch (err) {
      closeSheet();
      toast(err.message);
    }
  });

  openSheet({
    title: 'Réglages',
    content: [
      field('Ton prénom', textInput('name', s.settings.name, { maxlength: 40, placeholder: 'Pour le message d’accueil', autocomplete: 'given-name' })),
      h('div', { class: 'field' },
        h('span', { class: 'label' }, 'Sauvegarde'),
        h('span', { class: 'hint' }, 'Tes données restent uniquement sur ce téléphone. Exporte-les de temps en temps (dans Fichiers ou iCloud) pour ne rien perdre.'),
        h('div', { class: 'stack' },
          h('button', { type: 'button', class: 'btn', onclick: exportFile }, 'Exporter mes données'),
          h('button', { type: 'button', class: 'btn', onclick: () => fileInput.click() }, 'Importer une sauvegarde'),
          fileInput)),
      h('div', { class: 'field' },
        h('span', { class: 'label' }, 'Zone sensible'),
        h('button', {
          type: 'button', class: 'btn danger',
          onclick: () => {
            if (confirm('Effacer tous tes cours, priorités et échéances ? Cette action est définitive.')) {
              resetAll();
              closeSheet();
              toast('Tout a été effacé');
            }
          },
        }, 'Tout effacer')),
    ],
    onSubmit: (fd) => {
      update((st) => { st.settings.name = fd.get('name').trim().slice(0, 40); });
    },
  });
}

async function exportFile() {
  const name = `mon-matin-sauvegarde-${today}.json`;
  const blob = new Blob([exportData()], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  // Sur iPhone, le menu « Partager » permet d'enregistrer dans Fichiers / iCloud.
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Sauvegarde Mon matin' });
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function welcome() {
  openSheet({
    title: 'Bienvenue 👋',
    content: [
      h('p', { class: 'intro' }, 'Mon matin te montre ta journée en un coup d’œil : tes cours, tes 3 priorités et tes échéances.'),
      field('Comment tu t’appelles ?', textInput('name', '', { maxlength: 40, placeholder: 'Ton prénom', autocomplete: 'given-name', 'data-autofocus': true })),
    ],
    submitLabel: 'C’est parti',
    onSubmit: (fd) => update((st) => { st.settings.name = fd.get('name').trim().slice(0, 40); }),
    onClose: () => update((st) => { st.settings.welcomed = true; }),
  });
}

// ================= Démarrage =================

/** Appelé au lancement et à chaque fois qu'on revient sur l'app (ex. le lendemain matin). */
function refresh() {
  const now = todayISO();
  if (now !== today || !refresh.done) {
    today = now;
    refresh.done = true;
    update((st) => dailyCleanup(st, today)); // redessine l'écran
  } else {
    render(); // met à jour « En cours / Ensuite » et le message d'accueil
  }
}

subscribe(render);
refresh();

$('fab').addEventListener('click', openChooser);
$('settings-btn').addEventListener('click', openSettings);
document.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.add === 'event') editEvent();
  else editDeadline();
}));
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') refresh();
});
setInterval(refresh, 60 * 1000);

if (!getState().settings.welcomed) welcome();

// Mode hors connexion
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Service worker non installé', err));
}
// Demande au navigateur de ne pas effacer nos données automatiquement.
navigator.storage?.persist?.().catch(() => {});
