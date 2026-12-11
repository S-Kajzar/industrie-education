# Annale « Levage et déchargement des sacs de linge » au gabarit v2

## Fait
- `medias/depots/levage-dechargement-sacs-linge.html` : fichier v1 mis à niveau par `production/proteger.py`
  (moteur v2, questions pleine largeur, images centrées, réponses protégées). Corps du sujet non réécrit.
- `annales/levage-dechargement-sacs-linge.json` : fiche BTS MS, origine affichée, lieu « Nouvelle-Calédonie »,
  spécialité « Avant 2021 · Ancienne épreuve, spécialité mécanique » (bulle « Avant 2021 » sur la carte, section à
  part sur la page de filière), statut `relu`.

## Testé
- Contrôle 20/20 dans les deux modes : OK. `npm test` : 1014 passés, 1 ignoré.

## À faire par Sébastien
- Vérifier le lieu : l'adresse éduscol enregistrée finit par `-metropole.docx` (code 13-MIE4AFS), alors que la
  demande indique Nouvelle-Calédonie. Corriger `lieu`, `origine.epreuve` et `source.url` si besoin.
- Image de carte : aucune photo ni rendu 3D en couleur dans le sujet (dessins au trait seulement), carte en bandeau
  typographique.

## Écarts
- Le contrôle signale un débordement de 4 px à 360 px (même signalement que la version reprise du dépôt d'origine).
