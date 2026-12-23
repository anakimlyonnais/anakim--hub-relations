# HUB Relations

## Présentation
Variante qui réunit les modules Contacts, Pipeline et Phone Zone de HUB dans un seul écran.

Fonctions : liste triable avec catégories · vue pipeline · liste d'appels préparée d'après les derniers contacts (mélange, récents, anciens) · fiche personne avec suite après l'appel.

Aucune transcription d'appel n'est incluse.

## Code source
- `app/hub-relations.js` : le module.
- `app/hub-relations.css` : ses styles.
- `demo/` : hôte minimal avec des données inventées.

## Compatibilité
Déclarée : Web (Chromium). Réellement testée : Chromium sous Linux, le 2026-12-22. Non testée : Windows, Firefox, Safari, téléphone avec la démo.

## Dépendances
Le module ne fonctionne pas seul : l'application hôte lui passe ses données et quelques fonctions à l'appel de `window.HubRelations({...})`. La liste exacte est dans `demo/demo.js`. Dans HUB, c'est le cœur de l'application (non inclus ici).

## Installation
1. Charger `app/hub-relations.css` et `app/hub-relations.js` dans l'application.
2. Appeler `window.HubRelations({...})` une fois les données prêtes.
3. Gérer les boutons `data-act` et `data-open` (suivi, rendez-vous, fiche complète).

## Tests
Point d'entrée de la démo : `demo/index.html`. Dans le dossier du module : `python3 -m http.server 4173`, puis ouvrir http://127.0.0.1:4173/demo/ et cliquer sur « Démarrer Phone Zone ». Résultat attendu : 5 personnes dans la liste et une liste de 5 appels, sans erreur dans la console.

Résultat observé le 2026-12-22 dans Chromium sans fenêtre, sous Linux : 5 personnes dans la liste, 5 cartes dans le pipeline, la recherche « marc » garde 1 personne, « Démarrer Phone Zone » propose 5 appels, « Suivi 7 jours » transmet l'action à l'hôte, aucune erreur dans la console.

## Limitations connues
- Les catégories Clients et Équipe sont déduites (statut « Terminé » ou vente liée ; nom présent parmi les membres).
- La liste d'appels contient au plus 10 personnes.
- Dans la démo, les actions de suivi sont seulement signalées, pas enregistrées, et l'apparence est plus simple que dans HUB.

## Sécurité
Aucune permission demandée. Aucune requête réseau. Seule préférence gardée dans le navigateur : la vue et l'ordre d'appel choisis.
