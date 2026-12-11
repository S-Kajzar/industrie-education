# Lot « SEO et ouverture aux moteurs » (11/12/2026)

Suite de l'audit SEO du 11/12/2026 (annales STI2D). Sébastien a validé toutes les recommandations, sauf la production
de nouvelles annales, et demandé l'ouverture aux moteurs au plus vite, en restant anonyme.

## Fait

- **Adresse du site** : `site.json` → `origine` = `https://industrie.education`, `base` = `/` (le site est servi à la
  racine du domaine depuis le 11/12). Corrige le sitemap, le robots.txt (`Disallow: /admin/`) et la page 404, dont
  les liens absolus visaient `/industrie-education/`. `admin/config.yml` : `site_url` et `preview_path` accordés.
- **Ouverture aux moteurs** : `indexable` = true. robots.txt ouvert avec le sitemap ; seul le catalogue reste noindex.
- **Éditeur anonyme** : nouveau réglage `editeur_anonyme` (site.json et back-office, « Réglages du site »). Coché :
  mentions légales d'un éditeur non professionnel anonyme (LCEN, art. 1-1, II, ex-art. 6, III, 2), seuls le nom et
  l'adresse de l'hébergeur sont exigés pour `indexable`. Décoché : règle d'avant (éditeur, directeur, contact).
- **Adresse canonique, Open Graph, JSON-LD** (`gabarits/_referencement.html`, `Constructeur.referencement()`) sur
  chaque page indexable, annales et contenus repris compris : `<link rel="canonical">`, `og:*` (image = vignette de
  carte), `BreadcrumbList` (fil d'Ariane) et `LearningResource` (filières, type, image, `isBasedOn` = sujet
  d'origine, date de mise à jour). Rien n'est chargé : aucune requête vers un tiers.
- **Pages par session** : `/annales/<filière>/<année>/` (ex. `/annales/sti2d/2025/`), titre « Annales STI2D 2025 :
  sujets corrigés et interactifs », liens « Par session » sans JavaScript sur la page de la filière. Seulement les
  sessions dont l'origine est affichée.
- **Maillage** : une page de contenu liste les annales qui travaillent les mêmes notions (« S'entraîner sur un sujet
  d'examen », 5 au plus), inverse du « Pour réviser » des annales.

## Testé

- `npm test` : suite complète verte. Nouveau test « canonical et données structurées » (suite publication) ; test
  « éditeur anonyme » (construction). Test robots.txt du dépôt factice corrigé (il lisait la base du site réel).
- `npm run test:critere` : vert. Le dépôt d'essai `tests/donnees/depot-admin/site.json` passe aussi à la base `/`.

## À faire par Sébastien

1. Après la mise en ligne : Google Search Console (propriété « Domaine » industrie.education, vérification par
   enregistrement TXT chez OVH), puis envoyer `https://industrie.education/sitemap.xml`. Même chose dans Bing
   Webmaster Tools (import depuis Search Console possible).
2. Vérifier que le compte GitHub qui publie le site porte bien ton identité : c'est la condition de l'anonymat
   (l'hébergeur doit pouvoir t'identifier).
3. Dès qu'un sponsor paie : décocher « Éditeur non professionnel anonyme » et remplir l'éditeur (l'anonymat ne vaut
   plus avec une contrepartie économique).

## Écarts et points à trancher

- **CLAUDE.md, règle « Annales, tant que le site n'est pas ouvert »** : avec `indexable` = true, elle ne s'applique
  plus. Les annales produites depuis annales-d-pot repassent par la relecture (statut `relu` posé par Sébastien
  seul). Non modifié ici : à confirmer avec Sébastien.
- **Favicon** : toujours `data:,`. Laissé au fil « favicon » (choix de la variante en attente).
- **Hors de ce lot** (même audit, à suivre) : poids des annales (images en base64 dans le HTML, 0,7 à 2,8 Mo, à
  traiter dans le gabarit d'annales-d-pot), IndexNow pour Bing, liens des anciens sites s-kajzar.github.io vers les
  nouvelles pages.
- `medias/depots/test-taille-3mo.html` : fichier de test présent dans le dépôt, non lié ; à supprimer si inutile.
