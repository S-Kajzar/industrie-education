# industrie.education — Design system

Ce document fait foi pour tout ce qui se voit. Il est extrait de la charte « atelier » déjà utilisée par 32 dépôts
de cours sur 37 (référence : Chaîne fonctionnelle, cours 1), et complété pour l'accueil, le catalogue, le mobile et
la projection. Les valeurs sont codées une seule fois, dans `statique/commun.css`. Aucune page ne redéfinit une
couleur, une police ou une épaisseur de trait en dur.

## 1. Deux registres, une seule charte

| Registre | Pages | Fond | Ton |
|---|---|---|---|
| **Vitrine** | Accueil, pages de service | Papier blanc | Minimaliste : grille de 12 colonnes, très grands titres, peu d'éléments |
| **Atelier** | Catalogue (sous l'en-tête), public, thème, collection, contenu, annale | Béton | Dense et outillé : cartes papier bordées de noir, sections numérotées |

Le passage de l'un à l'autre se fait par les mêmes signatures : rail jaune, bordures noires de 2 px, titres DIN
condensés, carrés noirs à chiffre jaune.

## 2. Couleurs

| Jeton | Valeur | Usage |
|---|---|---|
| `--beton` | `#E3E5E0` | Fond du registre atelier |
| `--papier` | `#FFFFFF` | Fond de la vitrine, des cartes et des parties |
| `--encre` | `#1C2530` | Texte, bordures, carrés de numéro, bandeau des cartes |
| `--encre-2` | `#46525C` | Texte secondaire (contraste 8:1 sur blanc, 6,3:1 sur béton) |
| `--trait` | `#A5ADAA` | Bordures secondaires, éléments désactivés |
| `--trait-fin` | `#D3D8D5` | Séparateurs fins |
| `--jaune` | `#F2B705` | **Couleur de marque** : rails, fonds de bouton principal, badge de type, chiffres sur fond encre |
| `--jaune-pale` | `#FFF3C4` | Survol, élément sélectionné |
| `--bleu` | `#1F5FA8` | Chaîne d'information, liens dans le texte, focus clavier |
| `--orange` | `#B26A00` | Chaîne d'énergie |
| `--vert` / `--vert-pale` | `#1B7A43` / `#E2F1E7` | Réponse juste, badge de niveau |
| `--rouge` / `--rouge-pale` | `#B42318` / `#FBE6E4` | Réponse fausse, erreur |

Règles :
- **Le jaune n'est jamais une couleur de texte sur fond clair** (contraste 1,8:1). Il sert de fond (texte encre
  dessus : 8,5:1), de rail, de soulignement, ou de chiffre sur fond encre.
- Juste et faux portent toujours un symbole en plus de la couleur : ✓ et ✕.
- Une couleur par sens : bleu = information, orange = énergie. Elles ne servent pas de décoration.

## 2 bis. Mode sombre « néon rétro »

Fond en plusieurs noirs, accents néon rétro : **rose** (marque, rails, boutons, badges), **vert** (chiffres sur aplat),
**orange** (titres des bandeaux de carte). Le jaune disparaît en sombre (décision de Sébastien, 10/12/2026). Il ne
concerne que les **pages du site** (corps `.vitrine` ou `.atelier`) : un fichier autonome (contenu repris, annale) garde
ses propres couleurs, en clair, avec son enveloppe, pour que les figures, les DT et les DR restent tels qu'ils ont été
dessinés.

- **Exercices produits à partir du 11/12/2026** (décision de Sébastien) : le gabarit
  `production/gabarit-exercice-interactif.html` embarque le thème sombre. Il porte le repère
  `<meta name="ie-theme" content="clair sombre">` et le même petit script que `base.html` (clé `ie-theme`), puis
  redéfinit ses jetons avec les valeurs sombres ci-dessous ; figures, documents et fonds de tracé gardent un fond
  blanc (`--fond-image`), comme sur papier. Quand l'enveloppe voit ce repère, son en-tête, sa fiche et son pied
  passent aussi en sombre (`commun.css`). Les contenus déjà publiés ne changent pas (à transformer plus tard).

- **Déclenchement** : réglage du système (`prefers-color-scheme: dark`, en CSS seul, sans JavaScript), sauf choix
  enregistré par le bouton « Mode sombre » de l'en-tête (`html[data-theme="sombre"|"clair"]`). Le choix est gardé dans
  `localStorage` (clé `ie-theme`), jamais dans un cookie ; un petit script en tête de `base.html` l'applique avant
  l'affichage (pas de flash).
- **Toujours en clair** : impression (`@media screen` seulement), mode projection (`data-mode="projection"`, lisibilité
  à 3 m) et calque Projeter (QR code sombre sur blanc).
- **Nuances de noir** pour situer les zones sans cadres blancs : fond de page, surfaces (en-tête, cartes, filtres),
  aplats (carrés de numéro, bandeaux) et bordures grises discrètes. Seuls les champs et boutons gardent une bordure
  contrastée (3:1).
- Mêmes jetons, autres valeurs ; plusieurs rôles de `--encre` et de `--jaune` sont séparés pour que rien ne s'inverse mal :

| Jeton | Clair | Sombre | Usage |
|---|---|---|---|
| `--beton` / `--papier` / `--aplat` | `#E3E5E0` / `#FFFFFF` / `#1C2530` | `#07080B` / `#12151B` / `#1C212A` | Fond de page, surfaces, aplats |
| `--encre` / `--encre-2` | `#1C2530` / `#46525C` | `#ECEFF3` / `#A9B4BE` | Texte |
| `--bordure` | `#1C2530` | `#2E3540` | Cadres et séparateurs principaux (les 2 px de la charte) |
| `--bordure-controle` | `#1C2530` | `#6B7682` | Cadre des champs et boutons (3:1 au moins) |
| `--trait` / `--trait-fin` | `#A5ADAA` / `#D3D8D5` | `#6B7682` / `#262C35` | Traits secondaires |
| `--jaune` / `--jaune-pale` | `#F2B705` / `#FFF3C4` | **rose** `#FF4FA3` / `#2A1020` | Marque : rails, boutons, badges ; survol |
| `--chiffre` | jaune | **vert** `#39FF88` | Chiffres sur aplat, en-têtes de filtre |
| `--titre-bandeau` | jaune | **orange** `#FF9F1C` | Collection dans le bandeau de carte |
| `--bleu`, `--vert`, `--rouge`, `--orange` | charte | `#3DD6FF`, `#39FF88`, `#FF5C7A`, `#FF9F1C` | Mêmes sens, versions néon |
| `--sur-aplat` / `--sur-jaune` / `--sur-vert` | `#FFFFFF` / `#1C2530` / `#FFFFFF` | `#FFFFFF` / `#0B0D10` / `#0B0D10` | Texte posé sur aplat, rose ou vert |
| `--ombre` | encre | rose | Ombre portée au survol d'une carte |
| `--contour-carte`, `--lueur-carte` | `--trait-fin`, aucune | cyan `#3DD6FF`, halo cyan | Contour des images de carte et des vignettes de l'accueil |
| `--voile-bandeau`, `--voile-bandeau-2`, `--sur-photo` | noir à 86 % et 55 %, blanc | mêmes valeurs | Voile et texte du bandeau d'accueil, flèches des rangées |
| `--contour-carte` | `--trait` | cyan néon `#3DD6FF` | Cadre 2 px de l'image des cartes de l'accueil |
| `--fond-image-carte` | `#E8EEF4` | `#B4BEC9` | Fond teinté sous l'image des cartes de l'accueil (fusion `multiply`) : le blanc des schémas prend la teinte |
| `--lueur`, `--lueur-texte` | aucune | halo rose ; halo vert | Rail du logo, bouton principal, carte survolée ; chiffres |
| `--planche-fusion` / `--planche-filtre` | `multiply` / aucun | `screen` / `invert(1)` | Planche de fond : traits clairs sur noir |

Règles :
- Contrastes WCAG AA vérifiés par `tests/theme.spec.js` : texte 4,5:1 au moins, bordures de champs et traits 3:1.
- La règle « jamais de jaune sur fond clair » reste entière en clair.
- Le halo néon reste discret ; aucun clignotement.
- Les images de carte et les vignettes ne sont jamais inversées ; seules les planches de fond (opacité 0,2 à 0,25) le
  sont, sinon la fusion `multiply` les ferait disparaître sur le noir.

## 3. Typographie

| Jeton | Pile | Usage |
|---|---|---|
| `--f-titre` | `"Bahnschrift", "Barlow Condensed", "DIN Alternate", "Roboto Condensed", "Arial Narrow", sans-serif` | Titres, numéros, badges, boutons |
| `--f-texte` | `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` | Texte courant |

- **Barlow Condensed est auto-hébergée** (`statique/polices/`, licence OFL), en 600, 700 et 800. Jamais de lien vers
  Google Fonts : le site s'adresse à des mineurs et ne fait aucune requête vers un tiers (sauf la mesure d'audience).
- Bahnschrift reste en tête de pile : sur les PC Windows des salles de classe, elle est déjà installée.
- Chiffres tabulaires partout (`font-variant-numeric: tabular-nums`).

| Niveau | Taille | Graisse | Police |
|---|---|---|---|
| Titre d'accueil | `clamp(3.75rem, 9vw, 9.25rem)`, interligne 0,88 | 800 | titre |
| H1 de page | `clamp(2.5rem, 5vw, 4.5rem)`, interligne 0,9 | 800 | titre |
| H2 de partie | 1,45 rem | 700 | titre |
| Titre de carte | 1,5 rem, interligne 1,05 | 700 | titre |
| Texte courant | 1 rem (16 px), interligne 1,55 | 400 | texte |
| Petit texte, métadonnées | 0,875 rem | 400–600 | texte |
| Badge | 0,75 rem | 700 | texte |

## 4. Espacements, traits, grille

- Échelle d'espacement (rem) : 0,25 · 0,5 · 0,75 · 1 · 1,25 · 1,75 · 2,5 · 3,5 · 4.
- Traits : 2 px `--encre` pour les cadres principaux ; 1 px `--trait-fin` pour les séparateurs ; rail jaune de 8 px
  (cartes) ou 10 px (titres de page).
- Pas d'arrondi (au plus 2 px sur les boutons, comme dans la charte). Pas d'ombre, sauf l'ombre portée pleine
  `4px 4px 0 var(--encre)` au survol d'une carte.
- Vitrine : grille de 12 colonnes, gouttière 20 px, marges 40 px (16 px sur téléphone), largeur max. 1360 px.
- Contenus : colonne de lecture de 900 px max., comme dans la charte.

## 5. Composants

| Composant | Description | Classe |
|---|---|---|
| En-tête du site | Bande blanche pleine largeur, bordure basse 2 px. Logo : rail jaune + « industrie.education » en titre 800. Liens en titre 700 majuscules : Accueil, Catalogue, Annales, Labo (rubrique en cours soulignée de jaune). À droite, deux icônes de 44 px en `--encre-2` : QR code (ouvre le calque Projeter, info-bulle « Partager la page via un QR-Code ») et lune / soleil (mode sombre, § 2 bis, info-bulle « Mode sombre »). Sans JavaScript, les icônes gardent leur place, invisibles. Sur téléphone, les liens passent sur une seconde ligne | `.site-tete`, `.site-outils`, `.icone`, `.infobulle` |
| Pied de page | Liens de service, mention « gratuit, sans compte, sans cookie » | `.site-pied` |
| Bandeau d'accueil | (11/12/2026, maquette A) Pleine largeur, 360 à 540 px de haut (55 % de l'écran : les vignettes des disciplines restent visibles sans défiler, correctif du 11/12/2026). Photo de fond parmi celles de `catalogue/accueil.json` → `bandeau`, en rotation sans redite (ordre mélangé gardé dans `localStorage` « ie-bandeau », sans cookie ; une seule téléchargée ; sans JavaScript, la première), voile sombre dégradé de gauche à droite (`--voile-bandeau` → `--voile-bandeau-2` → transparent ; sur téléphone, de bas en haut). À gauche, en `--sur-photo` : moment, grand titre tapé (§ 7) en `--f-affiche` (Barlow Condensed d'abord, même sous Windows) `clamp(2.5rem, 4.4vw, 4.5rem)`, hauteur réservée de 2 lignes, puis phrase et recherche sans espace ajouté. Contraste vérifié sur chaque photo : 3:1 sous le titre, 4,5:1 sous la phrase | `.bandeau-accueil` |
| Vignettes des disciplines | Sous le bandeau : une vignette photo 16/9 par thème actif, puis Annales et Labo ; nom en titre 800 majuscules sur dégradé sombre, coins arrondis de 6 px ; au survol, la photo grossit de 6 % dans son cadre. Un thème sans contenu publié n'a pas de vignette | `.rangee-disciplines`, `.vignette` |
| Rangée de cartes | Accueil : titre de rangée (titre 800, 1,625 rem), lien « Tout voir ». Flèches posées sur les bords de la rangée, à hauteur des images (au moins 48 px de large, chevron blanc sur dégradé `--voile-bandeau`) : la gauche sur la marge, la droite sur la carte suivante qui dépasse ; révélées par JavaScript, masquées aux extrémités et sur écran tactile. Aucune ligne réservée au-dessus des cartes. Cartes en ligne, défilement horizontal au doigt, aimanté ; 6 cartes visibles au-delà de 1600 px, 5, 4, 3, puis 1,6 sur téléphone. Toute la largeur de l'écran, marge latérale `--marge`. Rangées et sources dans `catalogue/accueil.json` → `rangees` ; une rangée vide n'est pas affichée | `.rangee`, `.rangee-defile`, `.piste`, `.rangee-fleche` |
| Carte d'une rangée | Sans cadre : image ou bandeau typographique à bord de 2 px `--contour-carte` et coins de 4 px, image sur fond `--fond-image-carte`, puis badges (type, niveau, discipline), titre sur 2 lignes. Au survol : l'image grossit de 8 % dans son cadre, le cadre passe en `--jaune`, la collection s'affiche ; la carte garde sa taille (aucun texte coupé). En sombre, contour néon cyan `#3DD6FF` et halo (`--lueur-carte`) : les images à fond blanc ne tranchent plus sur le noir. Top 10 : grand chiffre détouré devant la carte | `.accueil .piste .carte`, `.carte-rang` |
| Notion à maîtriser | Case bordée 2 px à rail jaune en haut : nom de la notion, nombre de ressources ; mène à la recherche du catalogue | `.notion` |
| Titre de page | H1 sur rail jaune, sous-titre en `--encre-2` | `.page-titre` |
| Recherche | Champ bordé 2 px + bouton jaune collé | `.recherche` |
| Bloc de filtres | En-tête encre à texte jaune, options en lignes de 44 px min., sélection en `--jaune-pale` + gras | `.filtre` |
| Carte de contenu | Bordure 2 px, rail jaune gauche 8 px, en tête **l'image de la carte si elle existe, sinon le bandeau typographique**, puis badges, titre, collection | `.carte` |
| Image de carte | Format 16/9 recadré, fond blanc, bordure basse 2 px encre, `loading="lazy"`, texte alternatif ; même hauteur que le bandeau pour que la grille reste alignée | `.carte-image` |
| Bandeau typographique | Fond encre tramé d'un quadrillage de 16 px (papier millimétré, `--encre-2` à 45 %), thème en petites capitales grises, collection en titre jaune. Utilisé quand la carte n'a pas d'image : la trame en fait un visuel fini, pas un emplacement vide | `.carte-bandeau` |
| Badges | Type : fond jaune. Niveau : fond vert, texte blanc. Thème : bordure `--trait` | `.badge`, `.badge-niveau`, `.badge-theme` |
| Bouton principal | Fond jaune, bordure encre 2 px, texte encre | `.btn-jaune` |
| Bouton secondaire | Fond encre, texte blanc (bouton `.btn` de la charte) | `.btn` |
| Cartouche, partie, barre de question, données, retour juste/faux | Repris tels quels de la charte (`.cartouche`, `.part`, `.part-num`, `.qbar`, `.data`) | — |
| Calque Projeter | Plein écran, QR code d'au moins 60 % de la hauteur, adresse, « Copier le lien », Échap | `.projeter` |
| Bouton « Signaler / commenter » | Bouton à contour (`.btn-contour`, comme « Imprimer »), centré en bas de chaque contenu, annale et fichier repris (13/12/2026 : remplace le lien discret). Il ouvre sur place un formulaire replié (`<details>`) : cadre 2 px sur fond papier, 36 rem au plus, champs de 44 px, motif, profil facultatif, sujet (ressource fixée sur une ressource, liste par thème sur la page Contact) affiché seulement pour une erreur ou un commentaire, renvoi vers l'adresse de contact (filet jaune) pour une demande qui attend une réponse, avertissement « ni nom ni adresse » en `--encre-2`, état d'envoi à filet vert (rouge en cas d'erreur). Ouvert d'office sur la page Contact. Jetons seulement : suit le thème clair et le thème sombre. Masqué en projection. Les fichiers du gabarit de conversion portent un bouton `[data-ie-signaler]` masqué, que le site affiche et relie à ce formulaire | `.signaler`, `.signaler-boite`, `.signaler-formulaire` |
| Illustration de fond | Planche technique traitée (§ 9) derrière le titre d'accueil ou d'une page de thème | `.illustration-fond` |
| Bloc « Bientôt » | Accueil : rangée « Ça arrive bientôt » (cartes, photo de `catalogue/accueil.json` → `vignettes`) pour les sections encore à venir. Pages `/labo/` et `/maquettes/` : la promesse en grand titre dans un cadre à rail jaune, surmontée de « Bientôt » ; aucune date, aucun formulaire | `.bientot`, `.bientot-page` |
| Fiche d'annale | Bandeau compact au-dessus du fichier autonome, dans l'enveloppe : fond papier, rail jaune de 10 px, texte 0,875 rem. Surtitre en petites capitales `--encre-2` (« Annale corrigée et interactive · filières »), puis en ligne : durée, filières, thème, notions (libellé et valeur en gras), « Pour réviser » (liens bleus), ligne de crédit. Pas de titre ni de présentation : ceux du fichier suivent juste en dessous. Sur téléphone : interligne 1,35, marges de 8 px, surtitre en 0,75 rem ; au plus 300 px de haut à 360 px, même avec une police de repli large (DejaVu Sans). À 1280 × 800, le titre du sujet reste au premier écran. Masquée en projection et à l'impression | `.enveloppe-fiche` |
| Ligne de crédit | Dernière ligne de la fiche d'annale, 0,75 rem, `--encre-2`, lien bleu sur le nom de l'éditeur ; toujours affichée, quel que soit `afficher_origine`. Reprise sur la page Crédits | `.enveloppe-fiche-credit`, `.credit-ligne` |
| Avis « sans JavaScript » | Dans l'en-tête de l'enveloppe d'un fichier autonome (contenu repris, annale), affiché seulement si JavaScript est désactivé (`<noscript>`) : une ligne pleine largeur, texte encre en gras, filet jaune de 2 px au-dessus. « Cette ressource est interactive : activez JavaScript dans le navigateur pour l'afficher. » | `.enveloppe-sans-js` |

## 6. Comportements

- **Focus clavier** : contour bleu 3 px, décalé de 2 px, sur tout élément interactif.
- **Cibles tactiles** : 44 × 44 px au minimum.
- **Mouvement** : transitions de 150 à 250 ms, supprimées si `prefers-reduced-motion`.
- **Mobile (< 640 px)** : la grille de 12 colonnes devient une colonne ; les filtres du catalogue se replient dans
  un bouton « Filtres » ; le sommaire d'un contenu devient une barre en haut de page.
- **Mode projection** (`html[data-mode="projection"]`, interrupteur dans l'en-tête des contenus et touche P) :
  fond blanc, texte de base 20 px, traits de 3 px, navigation masquée. Pour la lisibilité à 3 m.
- **Impression** : A4, marges 12 mm, fond blanc, navigation masquée (règles de la charte).
- **Textes longs** (lot 1g) : tout texte venu des données (titres, présentations, crédits, sources, adresses, noms
  de fichiers, notions, mentions légales) passe à la ligne, même un mot de 200 caractères (jeton `--coupure`, hérité
  par tout le site et par les pièces de l'enveloppe, jamais par le corps d'un fichier autonome) ; aucune page ne
  défile horizontalement à 360 px. Sur une carte, le titre est tronqué à 4 lignes et le nom de collection à 2
  (jetons `--lignes-carte-titre`, `--lignes-carte-texte`) ; la page garde le texte entier. Le titre d'onglet est
  raccourci à 60 caractères entre deux mots, la description pour les moteurs à 160.

## 7. Titre d'accueil évolutif

Calculé dans le navigateur à partir de l'heure locale, sans donnée personnelle. La page est livrée avec le titre par
défaut (lu par les moteurs et sans JavaScript), puis le script le remplace. La hauteur du titre est réservée pour
éviter tout saut. Les titres vivent dans `site.json`.

| Moment | Titre |
|---|---|
| Samedi, dimanche | Le week-end aussi, ça tourne. |
| 6 h – 8 h | Bien réveillé ? Un exercice avant le cours. |
| 8 h – 12 h, 14 h – 17 h (par défaut) | Comprendre comment ça marche. |
| 12 h – 14 h | Pause midi. Cinq minutes, un exercice. |
| 17 h – 22 h | Ce soir, on s'entraîne ! |
| 22 h – 6 h | Encore debout ? Un dernier pour la route. |

**Titre tapé au clavier** (décisions de Sébastien, 10/12/2026). Le grand titre arrive comme tapé au clavier :
lettre à lettre (40 à 95 ms par lettre, pause après la ponctuation), avec une faute de trois lettres sur des touches
voisines (AZERTY) dans un mot d'au moins cinq lettres (jamais le premier), effacées une à une puis reprises ; curseur
de la couleur du texte, retiré 2,4 s après la fin. Le titre du moment et les accroches de `site.json` →
`accroches_accueil` de la période forment une seule liste, parcourue sans redite, une par visite (correctif du
11/12/2026 : ordre mélangé gardé dans `localStorage` « ie-titres-<période> », sans cookie ; le titre du moment ouvre
le premier tour ; aucun élément ne revient avant que tous aient été vus). Listes des périodes : `journee` en
semaine de 6 h à 18 h (ton de conversation, questions courtes : « Par quoi on commence ? »), `soir` le soir, la nuit
et le week-end (ton plus joueur : « Binge-watchez les torseurs. ») (même format que les titres : courte, retour à la
ligne libre, 60 caractères au plus). Le h1 reçoit tout de suite le texte final (lecteurs d'écran), transparent
pendant la frappe ; la frappe est une copie `aria-hidden` dans la même case. Les accroches sont empilées, masquées,
avec les six titres : la hauteur réservée est celle du plus haut, rien ne bouge. Sans JavaScript : le titre par
défaut. Mouvement réduit ou mode projection : titre affiché d'un coup. Aucun stockage.

**Corrections enchaînées** (11/12/2026). Dans une accroche, des versions entre crochets séparées par `|` sont tapées
l'une après l'autre : « On regarde comment ça [marche|fonctionne] » tape « marche », marque une pause, l'efface lettre
à lettre puis tape « fonctionne ». Plusieurs versions donnent plusieurs corrections (« on vise le
[15|16.5|19.99 !!|20 !!] ») ; la pause avant la dernière correction est plus longue (1,3 s, sinon 0,75 s). Le h1 et
les lecteurs d'écran n'ont que la version finale. Pas de faute de frappe au hasard dans ces accroches.

## 8. Ce qu'on ne fait pas

- Pas d'image de carte sans licence déclarée (TRAME § 10) ; pas de scan de manuel.
- Pas d'image générée par IA, pas d'image de banque sous licence propriétaire, sauf Pexels et Unsplash avec l'adresse
  de la photo (voir § 9).
- Pas de police, d'image ou de script chargé depuis un tiers (la mesure d'audience GoatCounter, quand elle est configurée, n'envoie qu'une requête à son compteur ; son programme est servi par le site).
- Pas de couleur en dur dans une page : uniquement les jetons.
- Pas de texte jaune sur fond clair.
- Pas d'animation qui bloque la lecture ou l'usage en classe.

Maquettes de référence : canvas « industrie.education — Directions visuelles », page « M1 — Gabarits »
(accueil et catalogue).

## 9. Illustrations

Une seule famille d'images : **planches techniques anciennes** (gravures de mécanismes, machines, métiers), du
domaine public ou sous CC0. Elles disent littéralement « comprendre comment ça marche » et s'accordent avec l'encre
de la charte. Sources et circuit : TRAME § 10.

| Usage | Traitement | Placement |
|---|---|---|
| Accueil, derrière le titre | Niveaux de gris, fond blanc, opacité 0,18 à 0,25 ou fusion `multiply` | Moitié droite du bandeau, débordant sous le titre ; jamais sous la recherche |
| Page de thème | Idem, opacité 0,25 | En tête, à droite du titre sur rail |
| Labo, Maquettes (à venir) | Encre pleine, cadre noir 2 px | Bloc « Bientôt » de l'accueil et pages de section |
| Articles | Encre pleine, légende avec crédit | Dans le corps |

Règles :
- Le titre posé sur une illustration garde un contraste d'au moins 4,5:1 sur toute sa surface (test automatique).
- Sur téléphone (< 640 px), l'illustration d'accueil passe au-dessus du titre, en bandeau de 120 px de haut.
- Une illustration n'est jamais colorisée en jaune ; le jaune reste réservé aux rails, boutons et surlignages.
- Une seule illustration chargée par page en tête ; les autres en chargement différé (`loading="lazy"`).
- Images de cartes (lot 1h) : pas d'image de banque sous licence propriétaire, sauf Pexels et Unsplash avec l'adresse
  de la photo (licence `pexels`, `unsplash` ou `pixabay`, crédit saisi dans la fiche). Ni personne reconnaissable, ni marque ou
  logo visible.
