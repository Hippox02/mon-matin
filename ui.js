// Petits outils d'interface : créer des éléments, ouvrir le panneau du bas, afficher un message.

/** Crée un élément HTML. Le texte est toujours inséré tel quel (pas de HTML injecté). */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

/** Fabrique une icône SVG à partir d'un tracé. */
export function icon(d, size = 22) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', d);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '2.4');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  svg.append(path);
  return svg;
}

export function field(label, control, hint) {
  return h('label', { class: 'field' },
    h('span', { class: 'label' }, label),
    control,
    hint && h('span', { class: 'hint' }, hint));
}

/** Bouton qui demande une confirmation au 2e appui (évite les suppressions par erreur). */
export function twoStepButton(label, confirmLabel, onConfirm, cls = 'btn danger') {
  let armed = false;
  let timer;
  const btn = h('button', { type: 'button', class: cls }, label);
  btn.addEventListener('click', () => {
    if (!armed) {
      armed = true;
      btn.textContent = confirmLabel;
      btn.classList.add('armed');
      timer = setTimeout(() => {
        armed = false;
        btn.textContent = label;
        btn.classList.remove('armed');
      }, 4000);
      return;
    }
    clearTimeout(timer);
    onConfirm();
  });
  return btn;
}

// ---- Panneau du bas (bottom sheet) ----

const dialog = document.getElementById('sheet');
let onCloseCurrent = null;

dialog.addEventListener('close', () => {
  const fn = onCloseCurrent;
  onCloseCurrent = null;
  fn?.();
});
// Toucher le fond grisé ferme le panneau.
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) closeSheet();
});

/**
 * Ouvre le panneau du bas.
 * onSubmit(formData, form) : renvoyer false pour garder le panneau ouvert.
 */
export function openSheet({ title, content, submitLabel = 'Enregistrer', onSubmit, onDelete, onClose }) {
  onCloseCurrent = null; // si un autre panneau était ouvert, on le remplace sans déclencher sa fermeture

  const form = h('form', { class: 'sheet-form', autocomplete: 'off' },
    h('div', { class: 'sheet-head' },
      h('h2', {}, title),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Fermer', onclick: closeSheet },
        icon('M6 6l12 12M18 6L6 18'))),
    h('div', { class: 'sheet-body' }, content),
    h('div', { class: 'sheet-actions' },
      onSubmit && h('button', { type: 'submit', class: 'btn primary' }, submitLabel),
      onDelete && twoStepButton('Supprimer', 'Appuie encore pour supprimer', () => {
        onDelete();
        closeSheet();
      })));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (onSubmit(new FormData(form), form) !== false) closeSheet();
  });
  // Efface les messages d'erreur dès qu'on corrige un champ.
  form.addEventListener('input', (e) => e.target.setCustomValidity?.(''));
  form.addEventListener('change', (e) => e.target.setCustomValidity?.(''));

  dialog.setAttribute('aria-label', title);
  dialog.replaceChildren(form);
  if (!dialog.open) dialog.showModal();
  onCloseCurrent = onClose || null;
  dialog.scrollTop = 0;
  const first = form.querySelector('[data-autofocus]');
  if (first) first.focus();
  else form.querySelector('.sheet-head h2')?.setAttribute('tabindex', '-1');
  return form;
}

export function closeSheet() {
  if (dialog.open) dialog.close();
}

/** Affiche une erreur sur un champ et garde le panneau ouvert. */
export function invalid(input, message) {
  input.setCustomValidity(message);
  input.reportValidity();
  return false;
}

// ---- Petit message temporaire ----

let toastTimer;
export function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}
