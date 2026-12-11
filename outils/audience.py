#!/usr/bin/env python3
"""Lit l'audience des pages dans GoatCounter et l'écrit dans .cache/audience.json (Top 10 de l'accueil).

Décision de Sébastien, 11/12/2026 : le « Top 10 du moment » vient des vraies statistiques, jamais d'une liste
inventée. Ce script tourne dans l'Action « Publier le site », avant la construction, avec le jeton de lecture
GoatCounter rangé dans les secrets du dépôt (GOATCOUNTER_TOKEN). Il n'est jamais exécuté dans le navigateur : aucune
requête vers un tiers depuis le site, aucun jeton exposé.

Sortie : {"periodes": {"7": {"/chemin/": visiteurs, …}, "30": {…}}, "lu_le": "AAAA-MM-JJ"}. Sans jeton, sans code
GoatCounter ou en cas d'erreur réseau : aucun fichier écrit, le Top 10 reste masqué, la publication continue.

API : GET https://<code>.goatcounter.com/api/v0/stats/hits?start=…&end=…&limit=100 (en-tête Authorization: Bearer).
"""

import datetime
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

DEPOT = Path(__file__).resolve().parent.parent
SORTIE = DEPOT / ".cache" / "audience.json"
PERIODES = (7, 30)


def lire(code, jeton, jours, maintenant):
    debut = (maintenant - datetime.timedelta(days=jours)).strftime("%Y-%m-%dT%H:00:00Z")
    fin = maintenant.strftime("%Y-%m-%dT%H:00:00Z")
    adresse = f"https://{code}.goatcounter.com/api/v0/stats/hits?" + urllib.parse.urlencode(
        {"start": debut, "end": fin, "limit": 100})
    requete = urllib.request.Request(adresse, headers={"Authorization": f"Bearer {jeton}",
                                                       "Content-Type": "application/json"})
    with urllib.request.urlopen(requete, timeout=30) as reponse:
        donnees = json.load(reponse)
    return {h["path"]: int(h.get("count") or 0) for h in donnees.get("hits") or []
            if not h.get("event") and isinstance(h.get("path"), str)}


def detail(erreur):
    """Corps de la réponse d'erreur de GoatCounter (message court, jamais le jeton)."""
    if isinstance(erreur, urllib.error.HTTPError):
        try:
            return " : " + erreur.read(300).decode("utf-8", "replace").strip()
        except Exception:
            return ""
    return ""


def diagnostic(code, jeton):
    """Après un échec : ce que GoatCounter dit du jeton (nom, permissions, sites autorisés), pour le résumé."""
    requete = urllib.request.Request(f"https://{code}.goatcounter.com/api/v0/me",
                                     headers={"Authorization": f"Bearer {jeton}"})
    try:
        with urllib.request.urlopen(requete, timeout=30) as reponse:
            info = json.load(reponse).get("token") or {}
        print(f"Audience : jeton « {info.get('name')} », permissions {info.get('permissions')}, "
              f"sites {info.get('sites')}.")
    except Exception as erreur:
        print(f"Audience : /api/v0/me impossible ({erreur}{detail(erreur)}).")


def main():
    jeton = os.environ.get("GOATCOUNTER_TOKEN", "").strip()
    code = json.loads((DEPOT / "site.json").read_text(encoding="utf-8")).get("goatcounter") or ""
    if not jeton or not code:
        print("Audience : pas de jeton GOATCOUNTER_TOKEN ou pas de code GoatCounter, Top 10 masqué.")
        return 0
    maintenant = datetime.datetime.now(datetime.timezone.utc)
    try:
        periodes = {str(j): lire(code, jeton, j, maintenant) for j in PERIODES}
    except Exception as erreur:  # réseau, jeton refusé, réponse inattendue : la publication continue
        print(f"Audience : lecture impossible ({erreur}{detail(erreur)}), Top 10 masqué.")
        diagnostic(code, jeton)
        return 0
    SORTIE.parent.mkdir(parents=True, exist_ok=True)
    SORTIE.write_text(json.dumps({"periodes": periodes, "lu_le": maintenant.date().isoformat()},
                                 ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Audience : {len(periodes['7'])} pages vues sur 7 jours, {len(periodes['30'])} sur 30 jours.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
