# Note de livraison — page Contact et bouton « Signaler / commenter »

Branche `claude/page-contact`, repartie de `main` (`3013e53`). Conception validée par Sébastien le 13/12/2026
(« Valider tel quel »). **Aucune nouvelle dépendance.**

## Fait

- **Adresse de contact** : `site.json` → `contact` = contact@industrie.education (mentions légales, page Contact,
  courriels préremplis).
- **Page Contact** (`/contact/`, `gabarits/service/contact.html`), lien dans le pied de page à côté des Mentions
  légales : texte d'accueil ouvert à tous, formulaire ouvert, adresse pour les demandes qui attendent une réponse,
  rappel des données. À propos renvoie vers elle (rubrique « Signaler une erreur, écrire » ; ancre `#signaler`
  gardée).
- **Formulaire** (`gabarits/_enveloppe.html`, macro `formulaire_contact`) : motif (erreur, commentaire sur un sujet,
  besoin, partenariat, autre), profil facultatif (élève, enseignant, entreprise, autre), sujet (ressource fixée sur
  une ressource ; liste des contenus et annales publiés par thème sur la page Contact) et question concernée,
  affichés seulement pour une erreur ou un commentaire ; message ; champ piège. **Aucun champ d'adresse** : pour une
  réponse (partenariat, autre), renvoi vers un courriel prérempli.
- **Bouton « Signaler / commenter »** (bouton à contour) sous chaque contenu natif, contenu repris et annale, à la
  place du lien discret ; il ouvre le formulaire sur place. Gabarit de conversion
  (`production/gabarit-exercice-interactif.html`) : bouton `[data-ie-signaler]` masqué au pied du récapitulatif, que
  `commun.js` affiche sur le site et relie au formulaire (hors du site, il reste masqué ; moteur et style inchangés,
  empreintes de `proteger.py` intactes). Consigne ajoutée à `production/INSTRUCTIONS-PROJET.md`.
- **Sans service de signalement** (état actuel, `site.json` → `signalement` vide) : le formulaire prépare un
  courriel prérempli (objet : motif et sujet ; corps : profil, sujet, question, page, message) vers l'adresse de
  contact. Avec le service : ticket privé étiqueté par motif.
- **Service** (`signalement/worker.mjs`) : motifs et profils contrôlés ; hors erreur et commentaire, sujet forcé à
  « le site en général », sans endroit ; étiquettes `à trier` + motif. **Correction automatique** (`corriger.yml`)
  réservée aux tickets `erreur` et `commentaire`.
- **Script à part** (`statique/contact.js`) : le code du formulaire quitte `commun.js` et n'est chargé que par les
  pages qui portent le formulaire. L'accueil était à 998 Ko sur `main` (photo de bandeau de 324 Ko), juste sous la
  limite de 1 Mo ; il s'allège ici d'environ 2 Ko au lieu de la dépasser.
- Mentions légales, `DESIGN.md`, `TRAME.md` (lot 3t), `signalement/LISEZMOI.md` mis à jour.

## Testé

- `tests/signalement.spec.js` (16 tests) : bouton et formulaire, ressource fixée, aucun champ personnel, aucune
  requête au chargement, bouton du gabarit de conversion, affichage selon le motif, envoi (avec et sans sujet),
  erreur du service, page Contact (pied de page, sujets par thème), 360 px, courriel prérempli sans service ; service
  (motifs, profil, sujet général, refus, texte inerte, réponse HTML).
- `tests/contenu.spec.js`, `tests/repris.spec.js` : libellé et cible du bouton ; page Contact ajoutée aux pages
  attendues et au site extrême (`debordement`).
- `npm test` (suite complète) : 1 261 verts, 1 échec (poids de l'accueil, 1 002 866 octets pour 1 000 000), corrigé par
  `contact.js` ; puis `poids`, `requetes`, `liens`, `protection`, `signalement`, `contenu`, `repris` (312 tests),
  `debordement` et `outils-ci` relancés : verts. `npm run test:critere` : vert.

## À faire par Sébastien

Rien de plus que les étapes déjà prévues de `signalement/LISEZMOI.md` (service Cloudflare). Le dépôt des tickets a
reçu le nouveau `corriger.yml` et les étiquettes des motifs.

## Écarts

- **Plus de plafond de poids** (décision de Sébastien du 13/12/2026) : le test « aucune page > 1 Mo » est retiré de
  `tests/poids.spec.js` et la limite de `TRAME.md` § 8 (et de la copie du projet). Restent le LCP et le CLS de
  l'accueil (critères de Google), le WebP, le chargement différé et le budget des images de carte. La photo du
  bandeau garde sa qualité maximale.
- Sans service, le courriel prérempli passe par la messagerie du visiteur : son adresse est alors visible de
  Sébastien (choix du visiteur, comme pour tout courriel). Le formulaire le dit (« Rien ne part tant que vous ne
  l'envoyez pas »).
- Les fichiers déjà publiés n'ont pas le bouton du gabarit ; le bouton de l'enveloppe, juste en dessous, les couvre.
