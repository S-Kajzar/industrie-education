# Correctif de l'accueil (11/12/2026)

Retours de Sébastien sur l'accueil immersif (PR #41), validés le 11/12/2026 à 16 h 48, puis deux décisions de 18 h :
le plafond de 300 Ko de l'accueil est abandonné (critères Core Web Vitals à la place) et la photo du bandeau doit
être en qualité maximale.

## Fait

- **Titre du bandeau** : Barlow Condensed d'abord (nouveau jeton `--f-affiche`) ; sous Windows, Bahnschrift passait
  devant et changeait la typo par rapport à la maquette. Plus petit (`clamp(2.5rem, 4.4vw, 4.5rem)`), hauteur réservée
  de 2 lignes, phrase et recherche collées au titre.
- **Bandeau moins haut** : 55 % de l'écran (360 à 540 px) ; les vignettes des disciplines sont visibles sans défiler
  sur un écran standard.
- **Rotation sans redite** (localStorage, aucun cookie) :
  - photos : ordre mélangé gardé (« ie-bandeau »), une nouvelle à chaque visite, aucune ne revient avant que toutes
    aient été vues ;
  - titres : le titre du moment et les accroches de la période forment une seule liste parcourue de la même façon
    (« ie-titres-journee », « ie-titres-soir »). La règle « une visite sur deux » est supprimée.
- **Photos** : 57 photos en rotation (HERO.zip), toutes gardées, marques comprises (décision de Sébastien). Retirées :
  le four d'Odeillo (pixelisé), un doublon (satellite) et deux photos dont l'original ne fait que 1280 px de large
  (éolienne « windmill-50512 », « energy-78116 ») : elles seraient floues en plein écran. Repartent des originaux :
  JPEG 2560 px qualité 92 dans le dépôt, puis WebP qualité 86, sans plafond de poids, en 800, 1280, 1920 et 2560 px.
- **Flèches** posées sur les bords des rangées, à hauteur des images (dégradé sombre, chevron blanc), comme sur les
  plateformes vidéo : plus de ligne vide au-dessus des cartes. Masquées aux extrémités et sur écran tactile.
- **Survol** : l'image grossit dans son cadre et le cadre passe en jaune (rose en sombre) ; la carte ne grossit plus,
  le texte n'est plus coupé (la coupe venait du rendu différé `content-visibility`).
- **Cartes moins pâles** (correctif rapide) : fond teinté sous l'image (`--fond-image-carte`, fusion `multiply` : le
  blanc des schémas prend la teinte), cadre de 2 px en `--trait`. Le vrai travail d'illustration reste un chantier à
  part.
- Corrigé au passage : sur téléphone, les vignettes des disciplines faisaient 300 px de haut. Le rendu différé des
  cartes hors écran (`content-visibility`), qui ne servait qu'à tenir les 300 Ko, est retiré : il causait ce défaut,
  la coupe du texte au survol et des décalages de mise en page (CLS).
- **Chargement de la photo** : choisie dans l'en-tête de la page, avant les styles, et préchargée en priorité
  (`preload`, `fetchpriority="high"`) ; polices des titres préchargées (plus de saut du texte quand elles arrivent).
- **Construction** : commentaires retirés de `commun.css` et des scripts copiés dans `_site/_/` (les sources les
  gardent).
- **Critère de poids** (TRAME § 8, CLAUDE.md) : le test « accueil < 300 Ko » est remplacé par « LCP < 2,5 s et
  CLS < 0,1 en 4G mobile simulée » (débit et latence de Lighthouse). La limite de 1 Mo par page reste.
- Documentation : DESIGN.md (§ 2 bis, § 5, § 7), TRAME § 8, GUIDE-BACK-OFFICE.md, aide des accroches dans `/admin/`.

## Testé

- `npm test` et `npm run test:critere` : voir la PR.
- Mesures sur téléphone (412 px) : en 4G (9 Mbit/s, 150 ms), LCP 0,55 à 0,6 s, CLS 0. En 4G lente façon Lighthouse
  (1,6 Mbit/s), LCP 1,5 à 2,6 s selon la photo tirée (la variante 1280 px pèse de 31 à 324 Ko), CLS 0.
- Tests modifiés : `accroche.spec.js` (rotation sans redite à la place de « une visite sur deux »), `titre.spec.js`
  (liste compacte des photos), `poids.spec.js` (LCP et CLS).

## À faire par Sébastien

- Relire l'accueil en ligne sur votre écran : typo du titre, hauteur du bandeau, flèches, cartes teintées.
- Dire si les deux photos de 1280 px doivent revenir malgré tout (elles seraient floues en plein écran).

## Écarts

- Le dépôt grossit de 47 Mo (photos du bandeau en 2560 px, qualité 92). C'est le prix de la qualité demandée.
