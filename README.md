# Mon matin ☀️

Tableau de bord personnel pour le matin : date, cours du jour, 3 priorités, échéances.
Application web installable (PWA), hors connexion, sans compte ni serveur.
Les données restent sur le téléphone.

## Les fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | La structure de la page |
| `style.css` | L'apparence (couleurs, mode clair/sombre, tailles) |
| `app.js` | L'affichage et les formulaires (ajouter / modifier / supprimer) |
| `logic.js` | Les règles : priorités reportées, ménage du jour, « En cours », jours restants |
| `store.js` | L'enregistrement des données dans le téléphone + export / import |
| `dates.js` | Outils pour les dates en français |
| `ui.js` | Outils d'interface (panneau du bas, messages) |
| `sources/` | D'où viennent les cours et RDV (aujourd'hui : saisie manuelle) |
| `sw.js` | Le mode hors connexion |
| `manifest.json` + `icons/` | Nom et icône pour l'écran d'accueil |

## Essayer sur un ordinateur

Dans un terminal, depuis ce dossier :

```
python3 -m http.server 8000
```

puis ouvrir http://localhost:8000 dans le navigateur.
(Ouvrir directement `index.html` en double-cliquant ne marche pas : les modules JavaScript ont besoin d'un petit serveur.)

## Mettre à jour l'application

Après avoir modifié des fichiers et les avoir renvoyés sur GitHub, la nouvelle version
s'affiche sur le téléphone **au 2e lancement** (le 1er télécharge la mise à jour en arrière-plan).
Si tu ajoutes un nouveau fichier, ajoute-le aussi à la liste `FILES` dans `sw.js` et change
`mon-matin-v1` en `mon-matin-v2`.

## Plus tard : Google Agenda

Tout est prévu dans `sources/index.js` : il suffira de créer `sources/google.js` avec le même
format que `sources/manual.js`, puis de l'ajouter à la liste `sources`. Le reste de l'app n'a pas à changer.
