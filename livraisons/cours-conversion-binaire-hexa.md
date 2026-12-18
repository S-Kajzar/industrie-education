# Lot « cours de conversion décimal, binaire, hexadécimal » (18/12/2026)

Demande de Sébastien du 18/12/2026 : un cours « Apprendre à convertir Décimal Binaire Hexadécimal » dans la famille
Chaîne d'information, au gabarit en vigueur, qui reprend strictement sa méthode (4 méthodes, fournies en capture),
précédé de « À savoir faire par cœur sur ton brouillon pour l'évaluation » ; et un exercice interactif d'entraînement
sur des nombres jusqu'à 255, en carte distincte.

## Fait

- Nouvelle collection `numeration` (« Convertir en décimal, binaire et hexadécimal »), rangée dans la famille
  `numerique/chaine-information` (`catalogue/themes.json`). Deux fiches, au statut **brouillon** :
  - `convertir-decimal-binaire-hexadecimal` (cours, 6 parties, 13 questions, 55 min) : à savoir par cœur (tableau
    des puissances de 2, correspondance binaire/hexadécimal de 0 à 15), méthodes 1 à 4 avec leurs étapes recopiées
    et leurs exemples, puis « entre décimal et hexadécimal, on passe par le binaire » ;
  - `exercices-conversion-decimal-binaire-hexadecimal` (exercice, 5 parties, 22 conversions de 0 à 255, 40 min),
    chaque correction refait la démarche de la méthode (tableau, soustractions, groupes de 4 bits).
- Manipulations interactives du cours (script en ligne, aucune requête) : tableaux à refaire de mémoire avec
  vérification, bits cliquables (méthode 1), décimal vers binaire pas à pas (méthode 2), groupes de 4 bits en direct
  (méthodes 3 et 4). Masquées à l'impression. Couleurs : jetons du gabarit seulement (clair et sombre).
- Gabarit v2 (`production/gabarit-exercice-interactif.html`), fichiers protégés par `production/proteger.py`, rangés
  dans `medias/depots/`. Générateur réutilisable : `/mnt/project-files/numeration/generateur/` (fichiers du projet).
- Images de cartes `medias/cartes/numeration-*.webp` : dessinées à partir des tableaux du cours (licence
  `oeuvre-personnelle`, auteur « industrie.education »).

## Exemples des captures corrigés (méthode gardée)

- Méthode 1 : le titre annonçait « 1100010100111101 en hexadécimal » alors que le tableau convertit 0100000100011001
  en décimal : titre aligné sur le tableau (0100000100011001 = 16665).
- Méthode 4 : E = 14 = 8 + 4 + 2 (et non 18), 7 = 0111, E = 1110 ; A7E5 = 1010011111100101.
- Méthodes 2 et 3 vérifiées : 33874 = 1000010001010010, 1100010100111101 = C53D.

## Testé

- Contrôle 20/20 (`outils/verifier-annales.js --fichiers`) : 20/20 dans les deux modes pour les deux fichiers.
- `proteger.py` : aucun problème au contrôle du site. Console sans erreur, clair et sombre ; à 360 px, le seul
  dépassement (4 px) vient du cartouche du gabarit, comme sur les cours d'automatisme ; les tableaux larges défilent
  dans leur cadre.
- `npm test` (fiches passées en « relu » le temps du test) : 1 802 réussis, aucun échec.

## À faire par Sébastien

- Relire le cours et l'exercice, puis passer les deux fiches en « Relu » (ou demander à Claude de le faire).

## Écarts

- Réponses acceptées : binaire sur 8 bits ou sans les zéros de tête, hexadécimal en majuscules ou minuscules, avec
  ou sans « 0x », « h » ou indice (16).
