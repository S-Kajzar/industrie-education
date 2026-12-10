# Annales : spécialités, options et filtres (10/12/2026)

Demande de Sébastien : distinguer les spécialités STI2D (AC, EE, ITEC, SIN) et les options du BTS MS, et mieux ranger
les annales. Choix de Sébastien : liste unique par filière avec des filtres.

## Fait
- Fiche d'annale : champ facultatif `specialite` (60 caractères au plus ; « ITEC », « Option A · Systèmes de
  production »). Une valeur invalide est ignorée et la fiche listée « à compléter ». Champ ajouté au back-office.
- Carte : bulle bleue avec la spécialité ou l'option (`.badge-specialite`, jetons de `commun.css`).
- Annales triées par session, la plus récente d'abord (puis date de mise à jour, puis titre), sur toutes les pages.
- Page d'une filière : liste unique, barre de filtres « Spécialité » (ou « Option » en BTS MS) et « Session », avec
  le nombre de sujets, compte et message « aucune annale ». Sans JavaScript, toute la liste s'affiche, filtres masqués.
  Infobulle du filtre : nom développé de la spécialité STI2D.
- Les 4 fiches STI2D et BTS MS publiées renseignent `specialite`.

## Testé
- `tests/annales-specialites.spec.js` (suite « code ») : ordre des sessions, options des filtres, filtrage dans le
  navigateur, bulles, spécialité trop longue.
- `npm test` et `npm run test:critere`.

## Écarts à signaler
- TRAME § pages (« annales : index par filière, épreuve, session ») et § 7 (filtres de l'index au lot 3) : la page de
  filière a maintenant ses filtres ; le filtre par épreuve n'est pas fait. À reporter dans TRAME si Sébastien valide.
- Les filtres ne sont pas repris dans l'adresse (pas de `?specialite=`), contrairement au catalogue.
