Lot à réaliser : 3a « Sous-familles et pages de thème allégées » (sous-partie du lot 3 de TRAME.md)

Décisions de Sébastien (9/12/2026)
- Sous-familles : tableau ci-dessous (id, nom, collections). Affichées seulement pour un thème de plus de
  15 contenus publiés (Mécanique, Énergie, Numérique). Systèmes et Habitat restent comme aujourd'hui.
  mecanique : statique-actions (statique, modelisation-des-actions-mecanique) ; rdm (rdm) ;
    cinematique (cinematique) ; liaisons-schemas (schemacinematique) ; frottement (frottement-et-roulement) ;
    cotation-metrologie (ajustement, specification-geometrique, pied-a-coulisse-lecture-vernier) ;
    mouvement (transmissiondemouvement, transformationdemouvement) ;
    etudes-systemes (etude-systeme-dechargement-et-levage-de-linge)
  energie : energetique (energetique) ; rendements-ressources (rendement-voiture, ressources-energetique,
    refrigirateur-efficacite-energetique, math-conversion-puissancede10-pourcentage) ;
    energie-electrique (chaine-energie-electricite, solaire-pv)
  numerique : reseaux (reseau-informatique, binaire-hexa-ipv4-ipv6) ; capteurs-conversion (capteurs, can,
    labo-tp-chaine-information) ; logique-algorithmique (logique-combinatoire, algorithmie)
- Doublons du dépôt rapide (collection exercices) : la version déposée remplace la version reprise.
  exercices/ajustements → collection ajustement ; exercices/pied-a-coulisse-et-micrometre →
  pied-a-coulisse-lecture-vernier ; exercices/reseaux-informatiques-… → reseau-informatique (reste
  brouillon). Les fiches reprises remplacées passent en brouillon (pas supprimées) et leur ancienne adresse
  renvoie vers la nouvelle. exercices/ajustements-2 : supprimé.

Avant d'écrire du code
1. Lis CLAUDE.md, TRAME.md, DESIGN.md, NOTE-DE-LIVRAISON.md (lot 1-A), gabarits/liste.html, catalogue.html,
   collection.html, outils/construire.py et les tests de pages, de catalogue et de liens.
2. Ajoute au § 7 de TRAME.md la ligne « 3a Sous-familles » et enregistre ce prompt dans prompts/LOT-3A.md.

Exigences (MoSCoW, chacune testée)
MUST
M1 Données : catalogue/themes.json reçoit "familles" (id, nom, collections, ordre, illustration
   facultative). Une collection appartient à une famille au plus ; contenu.json peut surcharger sa famille
   (comme le thème et les publics). Collection inconnue ou rattachée deux fois : la construction refuse
   (test). Éditable dans /admin/, rubrique Thèmes.
M2 Page de thème avec familles (/mecanique/) : titre, puis une tuile par famille (nom, nombre de contenus,
   répartition cours / exercices / QCM / études, 3 titres en exemple, illustration ou bandeau
   typographique). Aucune carte de contenu sur cette page. Une collection sans famille va dans « Autres ».
   La page reste sous 300 Ko et s'affiche sans JavaScript.
M3 Page de famille /<theme>/<famille>/ : fil d'Ariane, cours d'abord, puis exercices et activités par
   difficulté croissante, puis QCM, puis études de cas. Une famille d'une seule collection n'a pas de page :
   sa tuile mène à la page de la collection (pas de contenu en double pour les moteurs). Pages au sitemap,
   titre et description uniques.
M4 Catalogue : filtre « Famille » qui dépend du thème choisi (?theme=mecanique&famille=rdm), sans
   JavaScript comme les autres filtres.
M5 Les contenus techniques « module » (fichier partagé des gros dépôts, lot 1-A) n'ont pas de carte, ne
   sont pas comptés et ne sont pas au sitemap ; leurs adresses ?ex= marchent toujours.
M6 Doublons : appliquer les décisions ci-dessus, avec les pages de correspondance.
SHOULD
S1 Page de collection : même ordre que M3 (cours, exercices par difficulté, QCM, études).
S2 Accueil : l'index des thèmes annonce le nombre de familles et de contenus.
WON'T
Illustrations (lot 3b), notions et maillage, mode projection, découpage des gros dépôts.

Règles et fin de lot : celles de CLAUDE.md (tests indépendants du contenu réel, npm test vert,
npm run test:critere vert, une PR, NOTE-DE-LIVRAISON.md, compte rendu court : nombre de contenus par
famille, pages créées, écarts). Puis arrête-toi.
