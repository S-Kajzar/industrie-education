# Annales : colonne du sujet centrée sur grand écran (gabarit v2)

## Fait
- `production/gabarit-exercice-interactif.html` : panneau des documents ouvert, la colonne du sujet (900 px) est centrée
  dans la place laissée à gauche du panneau, au lieu d'être collée au bord gauche. Sans effet sous ~1 900 px de large.
- `production/proteger.py` : empreinte du nouveau style (v2) ; l'ancien style devient « v2-3 », mis à niveau par
  `proteger.py` quand on le relance sur un fichier.

## Non fait (décision de Sébastien, 14/12/2026)
- Les annales déjà publiées ne sont pas modifiées : leur refonte est reportée (avec le thème sombre et le chiffrement
  des réponses).

## Testé
- `tests/proteger.spec.js` ; captures 2560 et 1920 px, avant et après (fichiers du projet, captures/annales-grand-ecran/).
