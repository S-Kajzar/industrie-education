# Gabarit d'annale : points arrondis et bandeau DT/DR défilable (14/12/2026)

Demande de Sébastien (14/12/2026, exemple : concours général STI2D 2025, attraction aquatique).

## Fait
- Points : tous les totaux affichés passent par `pts()` (arrondi à 2 décimales, virgule française :
  « 7,1 » au lieu de « 7.099999999999999 ») ; l'export des résultats arrondit aussi.
- Bandeau des dossiers (rail DT/DR/DP) : défilable à la molette, au doigt et par une barre fine ; quand il déborde,
  deux boutons ▲ ▼ apparaissent en haut et en bas (grisés en bout de course). Un onglet cliqué ou appelé depuis
  une question est ramené dans la zone visible.
- `production/proteger.py` : nouvelles empreintes moteur et style v2 ; l'ancien moteur (`v2-a`) reste accepté,
  l'ancien style (`v2-4`) est remplacé à la mise à niveau.

## Testé
- tests/proteger.spec.js et tests/annale.spec.js : 12/12.
- Sujet du concours général STI2D 2025 mis à niveau localement (33 onglets) : flèches visibles à 1600×900,
  ▼ amène au dernier onglet ; récapitulatif en « 5,5 », « 9,45 ».

## Pas fait (décision de Sébastien)
- Annales déjà publiées : non modifiées. Les deux points rejoignent la refonte en attente (centrage grand écran,
  thème sombre, chiffrement des réponses).
