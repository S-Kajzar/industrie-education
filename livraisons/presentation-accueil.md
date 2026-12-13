# Lot « presentation-accueil » : texte de présentation de l'accueil (13/12/2026)

## Fait

- Accueil : paragraphe « Le site en bref » (112 mots, 3 paragraphes) au-dessus de la FAQ, même style que la FAQ,
  pleine largeur. Quatre liens internes : annales, SI, STI2D, BTS MS (`gabarits/accueil.html`, `statique/commun.css`,
  jetons seulement).
- Titre de l'accueil : « industrie.education - Annales corrigées et cours SI, STI2D, BTS » (63 caractères, nom du
  site en tête pour la recherche de marque).
- Meta description : « Cours, exercices interactifs et annales corrigées de sciences industrielles pour le bac SI,
  STI2D et le BTS. Gratuit, sans compte, utilisable en classe. » (`outils/construire.py`, `page_accueil`).
- Maquette validée par Sébastien le 13/12/2026 (captures : `maquettes-accueil/presentation/` du projet).

## Testé

- Suite complète : 1 255 tests verts (construction, 20/20, publication, code).

## Écarts et choix

- Bac Pro retiré du titre et de la description : les filières Bac Pro sont inactives (« Bientôt »). À remettre à
  l'ouverture d'une filière Bac Pro.
- Le texte est écrit dans le gabarit, pas réglable dans `/admin/`.
- Tiret simple « - » dans le titre (plus de tiret long).

## À faire par Sébastien

- Après la mise en ligne : Search Console, Inspection d'URL de l'accueil, puis « Demander l'indexation ».
