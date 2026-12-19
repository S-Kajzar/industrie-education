# Lot « GA4 avec consentement et temps actif » (19/12/2026)

Demande de Sébastien : savoir combien de temps les visiteurs passent sur chaque cours, exercice et annale (Umami
affichait ~25 s : une annale tient sur une seule page, l'écart entre deux pages vues ne mesure rien). Décision du
19/12/2026 : Google Analytics 4 avec bandeau de consentement, GoatCounter gardé, paliers de temps actif dans les deux.

## Fait

- `statique/mesure.js` :
  - **Temps actif** : chrono qui tourne si l'onglet est visible et qu'une action a eu lieu depuis moins de 5 min
    (10 min sur une annale) ; toujours en mode projection ou focus dans un cadre. Paliers 1, 3, 10, 30, 60, 120 min,
    chacun envoyé une fois en événement GoatCounter `temps<chemin><n>min` (pas vers Umami) et, si GA4 est chargé,
    en événement `temps_actif` (`palier_min`). Rien n'attend la fermeture de la page.
  - **Bandeau de consentement** (si `site.json` → `ga4`) : en bas, non bloquant, « Refuser » et « Accepter » de même
    taille, lien vers les mentions légales. Choix gardé 6 mois en localStorage (`ie-consentement`), sans cookie.
    Pas affiché dans un cadre (iframe), ni à l'impression.
  - **GA4** chargé seulement après « Accepter » (`googletagmanager.com/gtag/js`) : adresse de page et provenance sans
    paramètres ni ancre, `allow_google_signals` et `allow_ad_personalization_signals` à false. Retrait de l'accord :
    `ga-disable-<ID>` et cookies `_ga*` effacés. Avant réponse ou après refus : aucune requête vers Google.
- `site.json` : `"ga4": "G-78D4LKTWJ8"` ; champ « ID de mesure Google Analytics 4 » dans les réglages du back-office ;
  contrôle du format dans `outils/construire.py`.
- Pied de page : bouton « Cookies » (rouvre le bandeau) ; « sans cookie » retiré de la mention quand GA4 est actif.
- Mentions légales : partie « Google Analytics, avec votre accord » (finalité, données, durée, signaux coupés,
  transferts, moins de 15 ans), paliers de temps ajoutés aux actions comptées, bouton « modifier mon choix ».
- `CLAUDE.md` et `TRAME.md` : règle « jamais de cookie ni de bandeau, jamais Google Analytics » remplacée par
  l'exception GA4 après consentement. `GUIDE-BACK-OFFICE.md` § 7 : réglages GA4 et où lire les chiffres.
- Tests : `tests/consentement.spec.js` (suite « code ») : aucune requête Google sans réponse ni après refus, choix
  gardé ; gtag.js après Accepter, adresse sans paramètres, signaux coupés ; bouton Cookies ; paliers 1 et 3 min
  envoyés une fois, chrono arrêté sans action (horloge simulée).

## À faire par Sébastien

Dans GA4 (Administration), une fois : conservation 2 mois ; signaux Google désactivés ; données détaillées de
localisation et d'appareil désactivées ; personnalisation des annonces désactivée ; aucune association de produit ;
partage des données décoché ; mesure améliorée sans « Recherche sur le site » ni « Interactions avec les
formulaires ». Détail : `GUIDE-BACK-OFFICE.md` § 7. Les mentions légales annoncent déjà ces réglages.

## Écarts et risques

- **Écart à DESIGN** : le bandeau vit dans un shadow DOM avec sa propre petite feuille de style dans `mesure.js`
  (uniquement des jetons de `commun.css`, hérités) : sans cela, les styles d'une annale (non en couche) écraseraient
  ses boutons. Aucune couleur en dur.
- **Mineurs de moins de 15 ans** : en France, leur consentement doit en principe être donné avec un parent
  (loi Informatique et Libertés, art. 45) ; le bandeau ne peut pas le vérifier. Les mentions le disent.
- Chiffres GA4 partiels (refus, bloqueurs, filtres des lycées) : GoatCounter reste la mesure complète.
- Transferts vers les États-Unis : légaux par le cadre UE–États-Unis, contesté en justice.
- Le conteneur Google Tag Manager du porteur n'est pas utilisé.
