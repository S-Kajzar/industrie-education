# Accueil : nouvelle version des styles vue tout de suite (11/12/2026)

Après la PR #43, Sébastien voyait toujours l'ancien accueil (bandeau haut, Bahnschrift, texte coupé au survol), alors
que le site en ligne servait bien la nouvelle version (vérifié à 1366 × 768). Son navigateur gardait l'ancien
`commun.css` en cache : son adresse ne changeait pas.

## Fait

- Les adresses de `commun.css`, `commun.js`, `projeter.js` et `mesure.js` portent l'empreinte du fichier
  (`commun.css?v=<10 caractères>`), sur les pages du site, l'enveloppe des contenus repris et les pages de
  correspondance. À chaque changement de style, le navigateur charge la nouvelle version.
- Tests adaptés à l'adresse versionnée : `repris.spec.js`, `goatcounter.spec.js`, `construction.spec.js`.

## Testé

- `npm test` et `npm run test:critere` : voir la PR.

## À faire par Sébastien

- Pour voir l'accueil corrigé tout de suite : Ctrl + F5 (une fois). Après cette PR, plus besoin.
