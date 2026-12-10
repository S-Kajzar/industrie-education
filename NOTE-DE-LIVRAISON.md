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
