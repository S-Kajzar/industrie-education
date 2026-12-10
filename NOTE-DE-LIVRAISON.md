# Note de livraison — mode sombre « néon »

Branche `claude/mode-sombre-neon`, repartie de `main` (`81c79ed`). Demande de Sébastien du 10/12/2026 : « faire un dark
mode. noir et couleur néon. » **Aucune nouvelle dépendance.**

## Fait

- **`statique/commun.css`** : jetons sombres (fond noir `#000` / `#0B0D10`, jaune néon `#FFE500`, cyan `#3DD6FF`,
  vert `#39FF88`, rose `#FF5C7A`, orange `#FFA41F`), appliqués aux pages du site seulement (corps `.vitrine` ou
  `.atelier`). Deux déclencheurs : `prefers-color-scheme: dark` (sans JavaScript) et `html[data-theme="sombre"]`
  (choix enregistré) ; `html[data-theme="clair"]` force le clair. Les deux blocs sont dans `@media screen` et exclus en
  mode projection.
- **Nouveaux jetons de rôle** (même valeur qu'avant en clair, aucun changement visible en clair) : `--aplat`,
  `--sur-aplat`, `--sur-aplat-2`, `--grille-bandeau`, `--sur-jaune`, `--sur-vert`, `--fond-donnees`, `--fond-th`,
  `--ombre`, `--lueur`, `--lueur-texte`, `--planche-fusion`, `--planche-filtre`. Ils remplacent les couleurs en dur qui
  restaient (`#fff` du bouton `.btn` et du badge de niveau, `#FBFBF9` de `.data`, `#EEF0EC` des en-têtes de tableau).
- **Halo néon** discret (`--lueur`) : rail du logo, bouton jaune, chiffres jaunes sur aplat, carte survolée (ombre
  portée jaune). Aucun clignotement, aucune animation ajoutée.
- **Planches de fond** (accueil, thème) : en sombre, `invert(1)` + fusion `screen` (traits clairs sur noir) ; images de
  carte et vignettes jamais inversées.
- **Calque Projeter** : jetons clairs redéclarés sur `.projeter` : QR code toujours sombre sur blanc.
- **Bouton « Mode sombre »** (`gabarits/base.html`, classe `.interrupteur` existante, `aria-pressed`) dans l'en-tête
  de toutes les pages du site ; masqué sans JavaScript (le réglage du système s'applique quand même).
  `statique/commun.js` (`theme()`) : bascule, `localStorage` clé `ie-theme`, suit un changement du réglage système.
  Script de 170 octets en tête de `base.html` pour appliquer le choix avant l'affichage (pas de flash blanc).
- **`DESIGN.md`** : nouveau § 2 bis (jetons clair / sombre, règles), en-tête du § 5.

## Testé

- `tests/theme.spec.js` (nouveau, suite « publication », accueil seulement) : les deux blocs sombres identiques ;
  contrastes WCAG AA de 22 couples texte / fond (le plus faible : rouge sur rouge pâle, 5,7:1) et `--trait` 3:1 ;
  système sombre sans JavaScript ; impression et mode projection en clair ; calque Projeter en clair ; bouton :
  bascule, `aria-pressed`, choix gardé après rechargement, aucun cookie.
- Vérifié à la main (captures dans la PR) : accueil, catalogue, thème, annales, enseignants, accueil à 360 px (pas de
  débordement) ; page d'une annale avec système sombre : enveloppe et sujet restent en clair, pas de bouton.
- `npm test` (suite complète) : **979 tests, tous verts** (5,6 min). `npm run test:critere` : **vert** sur les trois
  dépôts factices.

## À faire par Sébastien

- Regarder les captures et dire si le néon est trop ou pas assez marqué (valeurs dans le § 2 bis de `DESIGN.md`).
- Sur téléphone, le bouton ajoute une ligne à l'en-tête (avec « Projeter ») ; dire s'il faut le réduire à une icône.

## Écarts et points à trancher

- **Annales et contenus repris restent en clair**, enveloppe comprise : leur corps n'est pas modifiable (CLAUDE.md,
  TRAME § 5) et leurs figures, DT et DR sont dessinés sur fond blanc. Un passage en sombre demanderait un travail dans
  le gabarit des annales (S-Kajzar/annales-d-pot), à décider à part.
- Le mode sombre introduit un `<script>` en ligne dans `base.html` (lecture de `localStorage`). Aucune politique CSP
  n'existe aujourd'hui ; si une CSP stricte est ajoutée plus tard, il faudra son empreinte (hash) ou un fichier.
- `localStorage` sert seulement à garder un choix fait par l'utilisateur (exempté de consentement par la CNIL) ; la
  mention « sans cookie » reste vraie.

---

# Note de livraison — accroche tapée de l'accueil

Branche `claude/accroche-accueil`, repartie de `main` (`81c79ed`). Demande de Sébastien du 10/12/2026 : une phrase
d'accroche « dans le style du netflix des sciences industrielles », qui change d'une visite à l'autre et arrive comme
si elle était tapée dans une discussion, avec une faute effacée puis reprise. **Aucune nouvelle dépendance.**

## Fait

- **Accueil** (`gabarits/accueil.html`) : bulle `.accueil-bulle` au-dessus du titre évolutif (les deux se cumulent :
  l'accroche change à chaque visite, le titre selon le moment). Sans JavaScript : la première phrase.
- **Frappe** (`statique/commun.js`, `accrocheTapee`) : phrase tirée au hasard, tapée lettre à lettre, faute de trois
  lettres sur des touches voisines (AZERTY) dans un mot d'au moins cinq lettres, trois effacements, reprise ; curseur
  retiré 2,4 s après la fin (≈ 3 à 5 s en tout). Aucun stockage, aucune requête.
- **Accessibilité** : la phrase entière est dans la page dès le chargement (lue par les lecteurs d'écran), la frappe
  est `aria-hidden`. `prefers-reduced-motion` et mode projection : phrase affichée d'un coup. Vidéoprojecteur : texte
  encre sur `--jaune-pale`, 1,25 rem en 600.
- **Sans saut** : toutes les phrases sont empilées (masquées) dans la bulle, qui prend la taille de la plus longue.
- **Données** : `site.json` → `accroches_accueil` (10 phrases, facultatif) ; construction : liste de phrases, 90
  caractères au plus ; `/admin/` → Réglages du site → « Phrases d'accroche de l'accueil ».
- **Documentation** : `DESIGN.md` § 5 et § 7, `TRAME.md` (§ 4, gabarit accueil, réglages), `GUIDE-BACK-OFFICE.md`.

## Testé

- `tests/accroche.spec.js` (suite « publication », valable sans accroche : pas de bulle) : première phrase sans
  JavaScript ; texte final présent dès le chargement et frappe terminée ; exactement trois lettres fausses effacées
  une à une puis reprise ; mouvement réduit sans frappe ; titre immobile pendant la frappe à 360 et 1280 px.
- `npm test` (suite complète) : **978 tests verts**, 1 ignoré (cas « sans accroche », le site en a). `npm run test:critere` : **vert** sur les trois dépôts factices (sans accroche : pas de bulle).

## À faire par Sébastien

- Relire les 10 phrases dans `/admin/` (Réglages du site) et en ajouter ou retirer.
- **« Bienvenue sur le Netflix des sciences industrielles » n'est pas dans la liste** : Netflix est une marque
  renommée. Sur un site qui vend de la visibilité à des sponsors, l'utiliser comme slogan peut être vu comme tirer
  profit de sa renommée (protection des marques renommées, code de la propriété intellectuelle).
  Risque faible en pratique, mais réel et inutile : les phrases livrées gardent l'idée (épisodes, saisons, lecture,
  à la demande) sans le nom. Pour l'ajouter quand même : une ligne dans `/admin/`.

## Écarts

- Aucun.
