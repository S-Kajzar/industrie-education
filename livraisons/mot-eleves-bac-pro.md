# Mot aux élèves de Bac Pro MSPC et TRPM (12/12/2026)

## Fait
- `catalogue/publics.json` : nouvelle filière `bac-pro-trpm` (inactive) ; champ facultatif `mot_eleves` {titre, texte}
  sur MSPC et TRPM (texte de Sébastien, orthographe corrigée, année de réforme : arrêtés du 9 décembre 2020 publiés
  au BO n° 5 du 4 février 2021, première session 2024 ; dernières annales MEI et TU sur éduscol : 2023).
- `gabarits/annales.html` : encadré `annales-mot` en tête de la page /annales/<filière>/ quand `mot_eleves` existe.
- `statique/commun.css` : style de l'encadré (jetons `--bordure`, `--trait`, `--f-titre`).
- `admin/config.yml` : Bac Pro TRPM dans la liste des filières.
- `catalogue/annales-en-preparation.json` : 5 cartes « Work in progress » (MSPC sujet 0 E2a/E2b, CGM TRPM 2024 à 2026).

## Testé
- `python3 outils/construire.py` : construction sans erreur, 90 signalements comme sur main ; encadré présent sur
  /annales/bac-pro-mspc/ et /annales/bac-pro-trpm/. Suite complète laissée à l'Action « Vérifier le code ».

## À faire par Sébastien
- Relire le texte de l'encadré. Le champ `mot_eleves` n'est pas encore éditable dans /admin/.
