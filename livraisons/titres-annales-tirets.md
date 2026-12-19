# Lot « titres-annales-tirets » (19/12/2026)

Demandes de Sébastien du 19/12 : cartes d'annales titrées par l'examen d'abord, plus de tiret long « — », en-tête des
annales cohérent avec le référencement.

## Fait

- **Titres des 36 fiches d'annales** : « BTS MS 2026 - Rénovation énergétique d'un hôtel » au lieu de « Rénovation
  énergétique d'un hôtel — BTS MS 2026 ». La carte, le fil d'Ariane et le titre de page en profitent.
  `titre_annale` et la liste des sujets en préparation lisent les deux formats (`nom_du_systeme`).
- **Tiret simple « - » à la place de « — »** : suffixe des titres de page (« … - industrie.education »), titres des
  pages de famille et de contenu, pages de correspondance, back-office, titres et descriptions des fiches (8 fichiers
  JSON en plus des annales), libellés du moteur du gabarit v2 (« Partie 1 - … », « unité incorrecte - ½ point »,
  « examen - copie non corrigée »).
- **Empreinte du moteur v2** mise à jour dans `production/proteger.py` (v2 = 2dbcaba3…) ; l'ancienne (881fea94…)
  reste acceptée sous « v2-b » : les annales publiées et celles en cours de conversion passent toujours.
- **En-tête des annales** : surtitre « Sujet d'examen corrigé et interactif » ; l'origine (diplôme, session, épreuve)
  n'y est plus répétée, elle reste sur la ligne « Origine ».
- **Adresses des annales** (décision de Sébastien du 19/12) : champ « adresse » dans les 36 fiches,
  /annales/sujet-corrige-<diplôme>-<année>-<id>/ (ex. /annales/sujet-corrige-bts-ms-2026-renovation-energetique-hotel-extension/).
  L'ancienne /annales/<id>/ devient une page de correspondance (renvoi immédiat + canonique) ; les renvois de
  catalogue/redirections.json qui visaient une annale vont directement à la nouvelle adresse (pas de chaîne).
  `outils/importer.py` écrit l'adresse à l'import d'une nouvelle annale dont le titre commence par « <diplôme>
  <année> - » ; elle est figée ensuite (un titre modifié ne la change pas).
- **Consignes** : CLAUDE.md (titre des fiches, règle du tiret simple), production/INSTRUCTIONS-PROJET.md,
  FICHE-INTEGREE.md, PROMPT-ANNALES-EDUSCOL.md. Hors de ce dépôt : CLAUDE.md d'annales-d-pot (commit e58cc85),
  cadre des agents, prompt Copilot et kit M365 (fichiers du projet).

## Testé

- `npm test` complet, deux passes : 1 820 tests verts avant les adresses, puis 1 616 verts après (0 échec).

## Écarts

- Le corps des contenus repris et des annales déjà publiées n'est pas modifié (règle « corps non modifié », et refonte
  des annales publiées en attente) : leurs tirets longs restent jusqu'à cette refonte.
- Le champ « adresse » des annales n'est pas déclaré dans admin/config.yml (comme celui des contenus depuis le
  18/12) : à surveiller si une fiche enregistrée depuis le back-office le perdait (l'annale reviendrait à
  /annales/<id>/, l'ancienne adresse, toujours valide).
