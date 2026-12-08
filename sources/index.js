// Toutes les « sources » de cours et rendez-vous sont réunies ici.
//
// Chaque source est un objet avec :
//   id                      identifiant court, ex. 'manual' ou 'google'
//   label                   nom affiché
//   editable                true si on peut modifier ses événements dans l'app
//   getEventsForDate(state, iso)
//                           renvoie une liste d'événements de la forme
//                           { id, title, start: "HH:MM", end: "HH:MM" ou "", place, source }
//
// PLUS TARD — Google Agenda :
//   1. créer sources/google.js qui exporte `googleSource` avec le même format
//      (editable: false, et une fonction async refresh() qui télécharge l'agenda
//      et le garde en mémoire sur le téléphone pour le mode hors connexion) ;
//   2. l'ajouter dans la liste ci-dessous. Le reste de l'application n'a pas à changer.
import { manualSource } from './manual.js';

export const sources = [manualSource];

export function eventsForDate(state, iso) {
  return sources
    .flatMap((s) => s.getEventsForDate(state, iso))
    .sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
}

export function sourceOf(event) {
  return sources.find((s) => s.id === event.source);
}
