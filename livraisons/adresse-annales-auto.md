# Adresse « sujet-corrige-… » des annales rendue automatique (19/12/2026)

## Constat
Les 10 annales publiées après la PR 82 (gare de métro ×4, plateau d'essais sous-marins ×4, data center, volière)
étaient restées à /annales/<id>/. `outils/importer.py` écrivait bien `adresse`, mais l'alignement qui suit
(`outils/format-donnees.js --fiches`) ne garde que les champs déclarés dans `admin/config.yml` : `adresse` n'y était
pas déclaré pour les annales, il était jeté. Les 37 annales de la PR 82 l'avaient reçu à la main et étaient signalées
« clé inconnue du back-office » (perdue au premier enregistrement depuis /admin/).

## Fait
- `admin/config.yml` : champ caché `adresse` dans les annales (gardé par l'alignement et par Sveltia).
- 10 fiches : `adresse` posée (sujet-corrige-<filière>-<année>-<id>) ; l'ancienne adresse renvoie vers la nouvelle
  (renvoi automatique de la construction). Fiches d'annales réalignées (ordre des clés seulement).
- Filet de sécurité dans `outils/construire.py` : une annale sans `adresse` dont le titre a la forme
  « <filière> <année> - <système> » est publiée sous sujet-corrige-… quand même ; sinon avertissement dans le résumé
  de publication (« publiée à l'ancienne adresse ») et repli sur l'id. Pas d'échec de construction ni de test : une
  erreur de contenu retient ou signale sa fiche, elle n'arrête pas la publication (CLAUDE.md, lot 1e).
- Tests (suite « code ») : import d'une annale au nouveau titre → `adresse` écrite et gardée après alignement (échoue
  sans le correctif) ; construction d'une annale sans `adresse` → page sujet-corrige-… et renvoi depuis l'id.

## À faire par Sébastien
- Renvoyer le sitemap dans la Search Console une fois la PR en ligne (une fois suffit).

## Écarts
- Hors de ce lot, 118 fichiers de contenus et site.json ne sont pas au format du back-office (ordre des clés, depuis la
  réorganisation du 18/12) : signalé, non corrigé ici.
