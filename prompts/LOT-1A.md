Lot à réaliser : 1-A « Reprise des anciens dépôts » (sous-partie du lot 1 de TRAME.md)

Décisions de Sébastien (8/12/2026)
- Reprendre tous les dépôts de cours de github.com/S-Kajzar, sauf les exceptions ci-dessous.
- Doublons tranchés : RDM est gardé (RDM-traction et RDM-Cisaillement sont supprimés de GitHub) ;
  Reseau-informatique est gardé, reseaux-informatiques est écarté ; qcm-chaine-info-et-energie est gardé,
  QCM-chaine-information est écarté ; acc-test2 est supprimé.
- Toujours écartés : test-groupir et industrie.education (anciennes vitrines), carte-vent-arome (hors sujet),
  test-depot-claude (vide), efficacit-nerg-tique-r-frig-rateur (vide), schema_chaine-energie-information
  (doublon), statique-potence (repris dans STATIQUE), force-moment (repris dans
  Modelisation-des-actions-mecanique), industrie-education (ce dépôt), annales-sources (privé).
- Publics par collection : si + sti2d par défaut. Ajouter bts-ms et bac-pro-mspc pour
  pied-a-coulisse-lecture-vernier, Ajustement, Specification-geometrique, Frottement-et-roulement,
  transmissiondemouvement.
- Thèmes : ceux de l'ancien catalogue (S-Kajzar/industrie.education, catalogue/depots.json).
- Hors de ce lot : pages relais dans les anciens dépôts, domaine, indexation, Umami, Search Console
  (lot 1-B). Les anciens dépôts et l'ancien site ne sont pas touchés.

Avant d'écrire du code
1. Lis CLAUDE.md, TRAME.md, DESIGN.md, README.md, NOTE-DE-LIVRAISON.md, GUIDE-BACK-OFFICE.md, puis
   outils/importer.py, outils/construire.py, outils/annale.py et les tests liés aux contenus repris
   (repris.spec.js, autonomes.spec.js, liens.spec.js, poids.spec.js).
2. Lis l'ancien catalogue (clone S-Kajzar/industrie.education, en lecture seule) : catalogue/depots.json,
   catalogue/contenus.json et outils/catalogue.py. Ils donnent déjà, pour 117 contenus : dépôt, thème, type,
   niveau, titre, mots-clés, adresse (y compris ?ex= des gros dépôts). Réutilise cette extraction au lieu de
   la réécrire.
3. Liste les dépôts publics actuels de S-Kajzar. Un dépôt absent des listes ci-dessus (nouveau depuis le
   25/11) n'est pas repris : signale-le dans le compte rendu.
4. Ajoute au § 7 de TRAME.md la ligne « 1-A Reprise » (le lot 1 garde le reste, renommé « 1-B Bascule »),
   puis enregistre ce prompt dans prompts/LOT-1A.md (premier commit du lot).

Exigences (MoSCoW, chacune testée)
MUST
M1 outils/reprendre.py <depot> [--tous] : clone un ancien dépôt et crée contenus/<collection>/
   (collection.json + un dossier par contenu, contenu.json en mode "repris", index.html copié octet pour octet).
   Identifiants de collection et de contenu : minuscules sans accent, tirets, jamais un nom réservé (TRAME § 3).
   Rejouable : relancé, il met à jour sans dupliquer, et ne touche pas à un champ modifié depuis le back-office
   (statut, image, description, notions…).
M2 Fichiers repris jamais modifiés (TRAME § 5). Pour que leurs liens relatifs marchent quand même :
   - ressources (images, scripts, CSS, PDF, données) recopiées avec leur chemin relatif d'origine à côté du
     fichier qui les utilise ;
   - pour chaque ancien nom de page d'un dépôt (ex. cours-statique-analytique.html), une page de
     correspondance noindex à la même adresse relative, qui renvoie vers la nouvelle URL propre. Cela règle
     l'écart n° 2 du lot 0 (liens d'origine de cadre-velo).
   - Toute ressource chargée depuis un tiers (CDN, police, iframe) est listée, et le contenu passe « à compléter »
     (retenu, pas publié) : jamais de requête tierce sur le site.
M3 Les 7 gros dépôts (RDM, CINEMATIQUE, Energetique, Reseau-informatique, Habitat-durable,
   Chaine-Fonctionnelle, Frottement-et-roulement), une seule page avec ?ex= : le fichier est copié une fois
   dans contenus/<collection>/module/ ; chaque ?ex= devient une fiche (contenu.json) dont la carte et l'URL
   pointent vers /<collection>/module/?ex=<id>. Pas de découpage (lot 3). Si ce montage contredit le code de
   construction, propose le plus simple, fais-le, et note-le en écart.
M4 Métadonnées : titre, type, niveau, mots-clés, description de l'ancien catalogue. Description vide : la
   déduire du premier paragraphe de la page, sinon la phrase générée par le site (comme au dépôt rapide).
   Champ source "S-Kajzar/<depot> : <fichier>". Statut : relu (contenus déjà testés en classe). Thème et
   publics au niveau de la collection. Notions : rapprochées de catalogue/notions.json par les mots-clés ;
   les notions manquantes vont dans un rapport, jamais créées automatiquement.
M5 Les anciennes vignettes ne sont pas reprises (licences non vérifiées, TRAME § 10) : bandeau
   typographique.
M6 Contrôles : chaque fichier repris passe par les contrôles des fichiers autonomes. Un fichier qui échoue
   est retenu (fiche « à compléter » avec la raison) et ne bloque jamais la publication du reste.
M7 Tests : reprendre.py est testé sur des dépôts factices (page simple, pages multiples avec ressources
   partagées, gros dépôt ?ex=, ressource tierce, relance sans doublon, champ modifié conservé). Aucun test ne
   dépend du contenu réel ni du réseau (règle du lot 1h). npm test entier vert, npm run test:critere vert.
SHOULD
S1 Rapport de reprise (outils/rapport-reprise.md, régénéré) : par dépôt, contenus créés, retenus et raison,
   poids, ressources tierces, notions non rapprochées, liens internes encore cassés.
S2 Accueil : catalogue/a-la-une.json rempli avec 6 contenus repris (2 cours, 3 exercices, 1 étude),
   à la place des démonstrations.
S3 Les contenus de démonstration (demo-leviers, demo-binaire, demo-rendement) ne sont plus publiés (statut
   brouillon), sans être supprimés ; les tests qui s'en servaient utilisent les dépôts factices.
WON'T
Pages relais dans les anciens dépôts, découpage des gros dépôts, refonte des fichiers repris, images de cartes,
indexation, domaine, Umami.

Règles
- Réalise 1-A, et seulement lui. Pas de nouvelle dépendance sans le justifier dans la note.
- Décide seul ce qui est technique et réversible, et note-le dans les écarts ; arrête-toi et pose la question
  seulement si une décision contredit TRAME.md.
- Le dépôt est public : n'y verse aucune donnée d'élève, aucun fichier hors des dépôts repris.
- Commits par étape (outil, puis tests, puis reprise réelle par lots de dépôts, puis documentation).

Fin du lot
1. TRAME.md (état de 1-A), README.md, GUIDE-BACK-OFFICE.md (comment relancer une reprise), NOTE-DE-LIVRAISON.md.
2. Branche de travail, une pull request.
3. Compte rendu court : nombre de collections et de contenus publiés et retenus (avec les raisons), poids
   total ajouté au dépôt, tests (nombre, résultat), dépôts non repris et pourquoi, écarts, et ce que je dois
   vérifier en préproduction (liste de 10 contenus représentatifs à ouvrir, dont un par gros dépôt).
4. Arrête-toi là.
