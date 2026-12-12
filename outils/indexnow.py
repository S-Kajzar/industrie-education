#!/usr/bin/env python3
"""IndexNow (audit SEO du 11/12/2026) : après la mise en ligne, signale à Bing (et aux moteurs du protocole IndexNow :
Yandex, Seznam, Naver…) les pages du sitemap créées ou modifiées depuis la version précédente.

Usage : python3 outils/indexnow.py --precedent <indexnow.json de la version en ligne, avant déploiement>
        [--site _site] [--essai]

- Ne fait rien si site.json → indexable vaut false ou si « indexnow » (la clé) est vide.
- Compare _site/indexnow.json (empreintes écrites par outils/construire.py) au fichier --precedent ; absent ou
  illisible : toutes les pages sont signalées (première fois).
- Une seule requête POST à https://api.indexnow.org/indexnow (10 000 adresses au plus), sans aucune donnée de
  visiteur. N'échoue jamais : une erreur est écrite et le code de sortie reste 0 (la publication est déjà faite).
- --essai : affiche ce qui serait envoyé, sans rien envoyer.
"""
import argparse
import json
import sys
import urllib.request
from pathlib import Path

DEPOT = Path(__file__).resolve().parent.parent
POINT = "https://api.indexnow.org/indexnow"
MAX = 10000


def lire(chemin):
    try:
        return json.loads(Path(chemin).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def a_signaler(actuelles, precedentes):
    return sorted(u for u, e in actuelles.items() if precedentes.get(u) != e)[:MAX]


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("--precedent", default="")
    p.add_argument("--site", default=str(DEPOT / "_site"))
    p.add_argument("--essai", action="store_true")
    a = p.parse_args(argv)
    site = lire(DEPOT / "site.json")
    cle = site.get("indexnow") or ""
    if not site.get("indexable") or not cle:
        print("IndexNow : rien à faire (site non indexable ou clé vide).")
        return 0
    actuelles = lire(Path(a.site) / "indexnow.json")
    adresses = a_signaler(actuelles, lire(a.precedent) if a.precedent else {})
    if not adresses:
        print("IndexNow : aucune page modifiée.")
        return 0
    racine = site["origine"] + site["base"]
    corps = {"host": site["origine"].split("://", 1)[1], "key": cle, "keyLocation": f"{racine}{cle}.txt",
             "urlList": adresses}
    if a.essai:
        print(json.dumps(corps, ensure_ascii=False, indent=1))
        return 0
    requete = urllib.request.Request(POINT, data=json.dumps(corps).encode("utf-8"), method="POST",
                                     headers={"Content-Type": "application/json; charset=utf-8"})
    try:
        with urllib.request.urlopen(requete, timeout=30) as r:
            print(f"IndexNow : {len(adresses)} page(s) signalée(s), réponse {r.status}.")
    except Exception as erreur:  # noqa: BLE001 : jamais bloquant
        print(f"IndexNow : envoi impossible ({erreur}). Rien n'est bloqué ; nouvel essai à la prochaine publication.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
