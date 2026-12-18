# Lot « signaler-vers-contact » (18/12/2026)

Demande de Sébastien du 18/12/2026 : « Signaler / commenter renvoie sur la page Contact ».

## Fait
- `gabarits/_enveloppe.html` (macro `signaler`) : sans service de signalement (`site.json` → `signalement` vide, cas
  actuel), le bouton en bas de chaque ressource est un lien vers `/contact/`, qui ne montre que l'adresse
  (lot « hero-top10-contact »). Plus de formulaire qui ouvre la messagerie du visiteur. Avec le service, le
  formulaire revient tel quel.
- Les boutons « Signaler / commenter » intégrés aux fichiers du gabarit de conversion restent masqués sans service
  (`contact.js` n'est plus chargé), comme hors du site.

## Testé
- `tests/signalement.spec.js` : le test du courriel prérempli est remplacé par « le bouton mène à la page Contact,
  sans formulaire » ; `tests/contenu.spec.js` suit la même règle.
- `npm test` et `npm run test:critere` : voir la PR.

## Écarts
- La branche courriel prérempli de `contact.js` n'est plus utilisée ; gardée tant que le choix du service n'est pas fait.
