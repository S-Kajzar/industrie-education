# Accueil immersif (11/12/2026)

Chantiers 2, 3, 4 et 8 de la liste du 11/12/2026. Maquette A retenue par Sébastien (bandeau photo, fondu sombre côté
texte), bandeau fin des disciplines retiré : les disciplines ne sont plus qu'en vignettes sous le bandeau.

## Fait

- **En-tête** : Accueil, Catalogue, Annales, Labo ; « Projeter » devient une icône QR discrète (info-bulle « Partager
  la page via un QR-Code »), sur le site et dans l'enveloppe des contenus ; « Mode sombre » devient une icône lune /
  soleil. Enseignants retiré de la navigation.
- **Bandeau principal** pleine largeur : une photo tirée au hasard parmi 10 (une seule téléchargée), voile sombre à
  gauche, titre tapé, phrase, recherche. Test ajouté : contraste du texte sur chacune des 10 photos, à 360 et 1280 px.
- **Vignettes des disciplines** : 5 thèmes, Annales, Labo, défilement horizontal à flèches.
- **Rangées** (`catalogue/accueil.json`) : À la une, Top 10 du moment, Cours incontournables, Derniers contenus
  ajoutés, Exercices pour s'entraîner, Annales, Ressources populaires, Ça arrive bientôt, Notions à maîtriser.
  Défilement au doigt, flèches, 6 à 1,6 cartes visibles selon la largeur, toute la largeur de l'écran.
- **Cartes** : image, type, niveau, discipline, titre ; agrandies au survol avec la collection. En sombre, contour néon
  cyan autour des images à fond blanc (jetons `--contour-carte`, `--lueur-carte`).
- **Accroches à corrections enchaînées** : syntaxe `[a|b|c]` ; « On regarde comment ça [marche|fonctionne] » et
  « Pour l'éval, on vise le [15|16.5|19.99 !!|20 !!] » ajoutées à `site.json`.
- **Licence Pixabay** ajoutée à la liste fermée (construction, `/admin/`, CLAUDE.md, TRAME § 10, DESIGN, guide) : les
  photos sont créditées avec l'adresse de leur page sur pixabay.com.
- Images : 10 photos de bandeau et 8 vignettes, réduites (JPEG 2000 px / 1200 px dans `medias/illustrations/`,
  variantes WebP à la construction). Écartées pour marque lisible : casque NLMK, robot Kawasaki, Porsche, Nissan,
  train DB, et par prudence deux photos d'ouvriers à logo de maillot et le tunnel (camion siglé).

## Testé

- `npm test` : voir la PR. Poids de l'accueil : environ 290 Ko au premier affichage (budget 300 Ko) ; pour tenir, la
  photo du bandeau est plafonnée à 38 Ko en 1280 px, les vignettes à 7,5 Ko, 8 cartes par rangée, rendu différé des
  rangées hors écran (`content-visibility`).

## À faire par Sébastien

- **Top 10 du moment** et **Ressources populaires** sont masquées tant qu'elles n'ont pas de liste (aucun chiffre
  d'audience n'est encore lu par le site) : remplir `contenus` dans `catalogue/accueil.json`, ou décider de les
  alimenter plus tard depuis GoatCounter / Umami.
- Vérifier les 10 photos du bandeau (visages gardés, comme demandé) et les crédits Pixabay dans les mentions légales
  (PR des pages de service).

## Écarts et points ouverts

- « Derniers contenus ajoutés » se fonde sur la date du premier commit de chaque fiche (historique complet dans
  l'Action « Publier »). Sans historique (Action « Vérifier », clone superficiel), la rangée ne garde que les annales
  datées.
- La planche d'accueil (`site.json` → `illustration_accueil`) n'est plus affichée ; le réglage reste lu.
- Bloc « Filières » (SI, STI2D…) retiré de l'accueil : non demandé dans la refonte. À remettre en rangée si utile.
- `catalogue/accueil.json` n'est pas encore éditable dans `/admin/`.
