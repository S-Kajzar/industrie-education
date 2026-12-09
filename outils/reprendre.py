#!/usr/bin/env python3
"""Reprise des anciens dépôts de cours de S-Kajzar (lot 1-A, TRAME § 5 et § 7) en contenus repris du site.

Pour chaque dépôt (liste et décisions : outils/reprise.json), l'outil clone le dépôt (ou le lit dans --source), puis
crée contenus/<collection>/ :
  - collection.json : titre, thème et filières de la collection (TRAME § 5 : thème et publics au niveau de la
    collection), ordre des contenus, et « pages_d_origine » : chaque ancien nom de page du dépôt et le contenu qui le
    remplace ; la construction en tire une page de correspondance noindex à la même adresse relative, dans le dossier
    de chaque contenu repris, pour que les liens relatifs d'origine (cours-statique-analytique.html…) marchent ;
  - un dossier par contenu : contenu.json en mode « repris », index.html copié OCTET POUR OCTET (jamais modifié), et
    les ressources qu'il charge (images, scripts, CSS, PDF, données) avec leur chemin relatif d'origine ;
  - gros dépôt (une seule page avec ?ex=) : la page est copiée une fois dans contenus/<collection>/module/ (fiche
    « module » : publiée, sans carte) ; chaque ?ex= devient une fiche (« ex ») dont la carte mène à
    /<collection>/module/?ex=<id>. Pas de découpage (lot 3).

Métadonnées (TRAME § 5) : titre, type, niveau, mots-clés et description de l'ancien catalogue (reprise.json →
« contenus » de chaque dépôt, extraits de S-Kajzar/industrie.education) ; à défaut, lues dans le dépôt (titre de la
page, premier paragraphe, cartes ?ex= de la page d'accueil d'un gros dépôt), puis la phrase générée par le site.
Source « S-Kajzar/<dépôt> : <fichier> », statut « relu » (contenus déjà testés en classe), notions rapprochées de
catalogue/notions.json par les mots-clés (jamais créées : les mots-clés non rapprochés vont dans le rapport). Les
anciennes vignettes ne sont pas reprises (TRAME § 10) : bandeau typographique.

REJOUABLE : relancé, l'outil met à jour sans dupliquer. Il retient dans outils/reprise-etat.json la valeur qu'il a
écrite pour chaque champ ; un champ dont la valeur a changé depuis (back-office, GitHub) n'est plus touché, de même
qu'un fichier index.html remplacé (nouvelle version validée) et une fiche supprimée (jamais recréée). Un champ déjà
rempli que l'outil n'a pas écrit (contenu repris à la main, comme cadre-velo au lot 0) est gardé.

Contrôles : chaque fichier repris passe par les contrôles des fichiers autonomes (outils/annale.py) ; la
construction retient un fichier qui échoue (ressource d'un autre site, ressource absente…), sans bloquer le reste, et
la chaîne (outils/controler-fichiers.js) retient aussi un fichier qui appelle un autre hôte par script. Le rapport
(outils/rapport-reprise.md, régénéré à chaque reprise) dit, par dépôt : contenus créés, retenus et raison, poids,
ressources d'un autre site, notions non rapprochées, liens internes encore cassés.

Usage : python3 outils/reprendre.py DÉPÔT [DÉPÔT…] | --tous
                                    [--racine DÉPÔT_DU_SITE] [--source DOSSIER] [--config reprise.json]
                                    [--rapport rapport.md] [--etat etat.json]
  --source DOSSIER : lire chaque dépôt dans DOSSIER/<dépôt> (tests, ou clones faits à la main) au lieu de le cloner
  depuis GitHub (clone superficiel dans .cache/reprise/, hors du dépôt).
"""

import argparse
import hashlib
import json
import re
import shutil
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parent))
import annale as controle_autonome  # noqa: E402  (outils/annale.py)
from importer import Catalogue, Lecture, espaces, identifiant, sans_accents  # noqa: E402  (outils/importer.py)

DEPOT = Path(__file__).resolve().parent.parent
CONFIG = Path("outils") / "reprise.json"
ETAT = Path("outils") / "reprise-etat.json"
RAPPORT = Path("outils") / "rapport-reprise.md"
DOSSIER_MODULE = "module"
IDENTIFIANT = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
TYPES = {"cours": "Cours", "exercice": "Exercice", "activite": "Activité", "etude": "Étude de cas", "qcm": "QCM",
         "formulaire": "Formulaire"}
# Phrase générée quand ni le catalogue ni la page ne donnent de description (comme au dépôt rapide).
PHRASES = {"cours": "Cours interactif", "exercice": "Exercice corrigé et interactif",
           "activite": "Activité corrigée et interactive", "etude": "Étude de cas corrigée et interactive",
           "qcm": "QCM corrigé et interactif", "formulaire": "Formulaire interactif"}
TEXTE_MIN = 20
# Description générée d'une collection de plusieurs contenus : ce qu'elle contient, compté par type.
NOMS_DE_TYPE = {"cours": ("cours", "cours"), "exercice": ("exercice", "exercices"), "activite": ("activité", "activités"),
                "etude": ("étude de cas", "études de cas"), "qcm": ("QCM", "QCM"),
                "formulaire": ("formulaire", "formulaires")}


def contenu_de_collection(types):
    """« 1 cours, 3 exercices et 1 étude de cas » : types comptés, dans l'ordre de NOMS_DE_TYPE."""
    parties = []
    for t, (un, plusieurs) in NOMS_DE_TYPE.items():
        n = types.count(t)
        if n:
            parties.append(f"{n} {un if n == 1 else plusieurs}")
    if len(parties) > 1:
        return ", ".join(parties[:-1]) + " et " + parties[-1]
    return parties[0] if parties else ""
# Ressources qu'un fichier repris peut charger : copiées à côté de lui, avec leur chemin relatif d'origine.
ATTRIBUTS_RESSOURCE = {"src", "href", "srcset", "poster", "data", "background"}
URL_CSS = re.compile(r"""url\(\s*(['"]?)([^'")]+)\1\s*\)|@import\s+(['"])([^'"]+)\3""", re.IGNORECASE)


# ---------------------------------------------------------------------------
# Lecture des pages d'un ancien dépôt
# ---------------------------------------------------------------------------

def noms_reserves():
    try:
        from construire import NOMS_RESERVES  # noqa: E402  (une seule liste, celle de la construction)
        return set(NOMS_RESERVES)
    except Exception:  # noqa: BLE001
        return set()


class Page(HTMLParser):
    """Titre (<title>, h1), premier paragraphe, ressources relatives chargées, liens vers d'autres pages, adresses
    d'autres sites chargées, et cartes ?ex= d'une page d'accueil de gros dépôt (titre h3, mots-clés, rubrique h2)."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title = []
        self.h1 = []
        self.paragraphe = None
        self.ressources = set()
        self.liens = set()
        self.cartes = []
        self._pile = []  # balises ouvertes utiles : title, h1, h2, h3, p, li, article
        self._textes = {}
        self._rubrique = ""
        self._carte = None
        self._dans = None  # « style » ou « script »
        self._n = 0  # numéro de la balise ouverte (clé de son texte)
        self.meta_description = ""
        self._spans = 0  # profondeur des <span>
        self._etiquette = None  # (profondeur, textes) de l'étiquette d'une carte (span.mc-tag : « Exercice 2.3 »)
        self._pastille = None  # (profondeur, textes) de sa pastille (« Niveau 2 », ou un style : « Graphique »)

    def handle_starttag(self, balise, attributs):
        attributs = {n.lower(): (v or "") for n, v in attributs}
        if balise == "meta" and attributs.get("name", "").lower() == "description" and not self.meta_description:
            self.meta_description = espaces(attributs.get("content", ""))
        if balise == "span":
            self._spans += 1
            classes = attributs.get("class", "").split()
            if self._carte is not None:
                if self._etiquette is None and "etiquette" not in self._carte and any("tag" in c for c in classes):
                    self._etiquette = (self._spans, [])
                if "pastille" in classes and self._pastille is None:
                    self._pastille = (self._spans, [])
        for nom, valeur in attributs.items():
            if nom == "style":
                self._css(valeur)
            elif nom in ATTRIBUTS_RESSOURCE and not (balise in ("a", "area") and nom == "href"):
                adresses = [x.strip().split()[0] for x in valeur.split(",") if x.strip()] if nom == "srcset" else [valeur]
                for adresse in adresses:
                    if controle_autonome.est_relative(adresse):
                        self.ressources.add(adresse)
        if balise in ("a", "area"):
            href = attributs.get("href", "").strip()
            if href.startswith("?") and "ex=" in href:
                ex = dict(x.split("=", 1) for x in href[1:].split("#")[0].split("&") if "=" in x).get("ex", "")
                if ex:
                    if self._carte is not None:
                        if not self._carte.get("ex"):
                            self._carte["ex"] = unquote(ex)
                    else:
                        self.cartes.append({"ex": unquote(ex), "titre": "", "mots_cles": [], "rubrique": self._rubrique,
                                            "_lien": True})
                        self._pile.append(("a-ex", len(self.cartes) - 1))
                        self._textes[("a-ex", len(self.cartes) - 1)] = []
                        return
            elif controle_autonome.est_relative(href):
                chemin = unquote(urlsplit(href).path)
                if chemin.lower().endswith((".html", ".htm")):
                    self.liens.add(chemin)
        if balise == "article":
            self._carte = {"ex": None, "titre": "", "mots_cles": [], "rubrique": self._rubrique}
        if balise in ("title", "h1", "h2", "h3", "p", "li"):
            self._n += 1
            cle = (balise, self._n)
            self._pile.append(cle)
            self._textes[cle] = []
        if balise in ("style", "script"):
            self._dans = balise

    def handle_endtag(self, balise):
        if balise in ("style", "script"):
            self._dans = None
        if balise == "span":
            if self._pastille is not None and self._pastille[0] == self._spans and self._carte is not None:
                self._carte["_pastille"] = espaces("".join(self._pastille[1]))
                self._pastille = None
            if self._etiquette is not None and self._etiquette[0] == self._spans and self._carte is not None:
                self._carte["etiquette"] = espaces("".join(self._etiquette[1]))
                self._etiquette = None
            self._spans = max(0, self._spans - 1)
        if balise == "a" and self._pile and self._pile[-1][0] == "a-ex":
            cle = self._pile.pop()
            self.cartes[cle[1]]["titre"] = self.cartes[cle[1]]["titre"] or espaces("".join(self._textes.pop(cle)))
            return
        if balise in ("title", "h1", "h2", "h3", "p", "li"):
            for i in range(len(self._pile) - 1, -1, -1):
                if self._pile[i][0] == balise:
                    cle = self._pile.pop(i)
                    texte = espaces("".join(self._textes.pop(cle, [])))
                    self._finir(balise, texte)
                    break
        if balise == "article" and self._carte is not None:
            if self._carte.get("ex"):
                # Niveau : la pastille « Niveau 2 » (class n2) ; une pastille d'un autre texte (« Graphique ») n'en est
                # pas un.
                m = re.search(r"Niveau\s*([123])", self._carte.get("_pastille", ""))
                self._carte["niveau"] = int(m.group(1)) if m else None
                self._carte["etiquette"] = espaces(self._carte.get("etiquette", ""))
                self.cartes.append(self._carte)
            self._carte = None

    def _finir(self, balise, texte):
        if balise == "title":
            self.title.append(texte)
        elif balise == "h1":
            self.h1.append(texte)
        elif balise == "h2":
            self._rubrique = texte
        elif balise == "h3" and self._carte is not None and not self._carte["titre"]:
            self._carte["titre"] = texte
        elif balise == "li" and self._carte is not None and texte:
            self._carte["mots_cles"].append(texte)
        elif balise == "p" and self.paragraphe is None and len(texte) >= TEXTE_MIN:
            self.paragraphe = texte

    def handle_data(self, texte):
        if self._dans == "style":
            self._css(texte)
            return
        if self._dans == "script":
            return
        if self._pastille is not None:
            self._pastille[1].append(texte)
        elif self._etiquette is not None:
            self._etiquette[1].append(texte)
        for cle in self._pile:
            self._textes.setdefault(cle, []).append(texte)

    def _css(self, texte):
        for m in URL_CSS.finditer(texte):
            adresse = m.group(2) or m.group(4) or ""
            if controle_autonome.est_relative(adresse):
                self.ressources.add(adresse)


def lire_page(chemin):
    page = Page()
    page.feed(chemin.read_text(encoding="utf-8", errors="replace"))
    page.close()
    lecture = Lecture()
    lecture.feed(chemin.read_text(encoding="utf-8", errors="replace"))
    lecture.close()
    page.lecture = lecture
    return page


def titre_de_page(page, defaut):
    """Titre lisible : h1 de l'accueil, sinon premier h1, sinon <title> sans le nom du site."""
    titre = page.lecture.titre() or (page.h1[0] if page.h1 else "")
    if not titre and page.title:
        titre = re.split(r"\s+[—|–-]\s+", page.title[0])[0]
    return espaces(titre) or defaut


# Paragraphe qui n'est pas une description : fil d'Ariane, menu, consigne d'interface, page d'attente.
PARAGRAPHE_NAVIGATION = re.compile(r"^(accueil|retour|menu|les séries|pour apprendre en avançant|test de connaissances)"
                                   r"|·|en cours d.édition", re.IGNORECASE)
EN_EDITION = re.compile(r"en cours d.édition", re.IGNORECASE)


def description_de_page(page):
    """Description lue dans la page : sa balise meta description, sinon son premier paragraphe utile ; "" sinon."""
    for texte in (page.meta_description, page.lecture.presentation, page.paragraphe):
        texte = espaces(texte or "")
        if len(texte) >= TEXTE_MIN and not PARAGRAPHE_NAVIGATION.search(texte):
            return texte
    return ""


def en_edition(page):
    """Page d'attente de l'ancien dépôt (« Ce cours est en cours d'édition ») : reprise en brouillon."""
    return any(EN_EDITION.search(t or "") for t in (page.meta_description, page.lecture.presentation, page.paragraphe))


def nettoyer_titre(titre):
    """« Exercice — ACV de l'alimentation » → « ACV de l'alimentation » ; « Statique — cours et exercices
    interactifs » → « Statique »."""
    titre = espaces(titre)
    titre = re.sub(r"^(exercice|qcm|cours)\s*[—–-]\s*", "", titre, flags=re.IGNORECASE)
    titre = re.split(r"\s+[—–|]\s+", titre)[0]
    titre = re.sub(r"\s*:\s*(cours et )?exercices?( interactifs?)?$", "", titre, flags=re.IGNORECASE)
    return titre.strip()


def type_de_rubrique(texte, defaut="exercice"):
    t = sans_accents(texte)
    for mot, type_ in (("cours", "cours"), ("qcm", "qcm"), ("formulaire", "formulaire"), ("etude", "etude"),
                       ("activit", "activite"), ("atelier", "activite"), ("exercice", "exercice")):
        if mot in t:
            return type_
    return defaut


def type_de_fichier(nom, titre=""):
    """Type d'une page : préfixe du nom de fichier (« qcm-… »), sinon premier mot du titre (« QCM — … »)."""
    for t, mot_entier in ((sans_accents(Path(nom).stem), False), (sans_accents(titre).strip(), True)):
        for prefixe, type_ in (("cours", "cours"), ("qcm", "qcm"), ("formulaire", "formulaire"), ("etude", "etude"),
                               ("activite", "activite"), ("exercice", "exercice"), ("exo", "exercice")):
            if re.match(rf"{prefixe}(?![a-z])" if mot_entier else prefixe, t):
                return type_
    return "exercice"


# « Exercice — ACV de l'alimentation » : le type est déjà dit par la carte.
PREFIXE_DE_TYPE = re.compile(r"^(exercice|qcm|cours)\s*[—–-]\s*", re.IGNORECASE)


def ressources_utilisees(dossier, page, depart="."):
    """Ressources relatives chargées par une page (et, pour une feuille CSS, celles qu'elle charge), qui existent dans
    le dépôt : chemins relatifs au dossier du dépôt, jamais hors de lui."""
    trouvees, a_voir = set(), [(depart, r) for r in page.ressources]
    racine = dossier.resolve()
    while a_voir:
        base, adresse = a_voir.pop()
        chemin = unquote(urlsplit(adresse).path)
        if not chemin:
            continue
        cible = (dossier / base / chemin).resolve()
        if racine not in cible.parents or not cible.is_file():
            continue
        rel = cible.relative_to(racine).as_posix()
        if rel in trouvees:
            continue
        trouvees.add(rel)
        if cible.suffix.lower() == ".css":
            css = Page()
            css._css(cible.read_text(encoding="utf-8", errors="replace"))
            a_voir += [(Path(rel).parent.as_posix(), r) for r in css.ressources]
    return sorted(trouvees)


def empreinte(chemin):
    return hashlib.sha256(Path(chemin).read_bytes()).hexdigest()


# ---------------------------------------------------------------------------
# Plan de reprise d'un dépôt
# ---------------------------------------------------------------------------

def vide(valeur):
    return valeur is None or valeur == "" or valeur == [] or valeur == {}


def plan_du_depot(nom, dossier, reglages, reserves):
    """Contenus à créer pour un dépôt : [{id, fichier, ex, titre, type, niveau, mots_cles, description}], page du
    module (gros dépôt) et anciens noms de pages. Les « contenus » de reprise.json (ancien catalogue) font foi ; à
    défaut, ils sont lus dans le dépôt."""
    collection = reglages.get("collection") or identifiant(nom)
    if collection in reserves:
        collection = f"{collection}-cours"
    pages = sorted(p.name for p in dossier.iterdir() if p.is_file() and p.suffix.lower() in (".html", ".htm"))
    lues = {p: lire_page(dossier / p) for p in pages}
    accueil = "index.html" if "index.html" in pages else None
    cartes = [c for c in (lues[accueil].cartes if accueil else []) if c.get("ex")]
    gros = reglages.get("gros")
    if gros is None:
        gros = len({c["ex"] for c in cartes}) >= 2
    catalogue = reglages.get("contenus") or []
    contenus = []
    if catalogue:
        for entree in catalogue:
            fichier = entree.get("fichier") or accueil
            if fichier not in lues:
                continue
            contenus.append({**entree, "fichier": fichier, "ex": entree.get("ex") or None})
        if gros and not any(c["ex"] for c in contenus):
            gros = False
    else:
        if gros:
            vues = set()
            # Cartes de la page d'accueil (article : titre h3, mots-clés) d'abord, puis simples liens ?ex=.
            retenues = []
            for carte in sorted(cartes, key=lambda c: bool(c.get("_lien"))):
                if carte["ex"] in vues:
                    continue
                vues.add(carte["ex"])
                retenues.append(carte)
            titres = [c["titre"] for c in retenues]
            for carte in retenues:
                etiquette = carte.get("etiquette") or ""
                # Étiquette de la carte (« Exercice 2.3 », « QCM 1.1 », « Atelier ») : type, et titre distinct quand
                # plusieurs cartes ont le même (« Traction (exercice 2.3) »).
                titre = carte["titre"] or carte["ex"]
                if etiquette and titres.count(carte["titre"]) > 1:
                    titre = f"{titre} ({etiquette[0].lower()}{etiquette[1:]})"
                type_ = type_de_rubrique(etiquette, "") or type_de_rubrique(carte.get("rubrique", ""))
                # Niveau : pastille « Niveau 2 » de la carte, sinon le suffixe -n1, -n2, -n3 de l'identifiant ?ex=.
                suffixe = re.search(r"-n([123])$", carte["ex"])
                niveau = carte.get("niveau") or (int(suffixe.group(1)) if suffixe else None)
                contenus.append({"fichier": accueil, "ex": carte["ex"], "titre": titre, "type": type_,
                                 "mots_cles": carte["mots_cles"], "niveau": niveau})
            autres = [p for p in pages if p != accueil]
        elif len(pages) == 1:
            autres = pages
        else:
            # Plusieurs pages : celle d'accueil est un menu (la page de la collection la remplace).
            autres = [p for p in pages if p != accueil] or pages
        for p in autres:
            contenus.append({"fichier": p, "ex": None, "titre": titre_de_page(lues[p], Path(p).stem),
                             "type": type_de_fichier(p, titre_de_page(lues[p], ""))})
    # Identifiants : ceux du catalogue, sinon le nom du fichier (index.html d'un dépôt d'une page : la collection),
    # sinon l'identifiant ?ex=.
    for c in contenus:
        if not c.get("id"):
            if c["ex"]:
                c["id"] = identifiant(c["ex"])
            elif c["fichier"] == accueil and len(pages) == 1:
                c["id"] = collection
            else:
                c["id"] = identifiant(Path(c["fichier"]).stem)
        if c["id"] in reserves or (c["id"] == DOSSIER_MODULE and not c.get("_module")):
            c["id"] = f"{c['id']}-contenu"
    module = accueil if gros else None
    return {"depot": nom, "collection": collection, "pages": pages, "lues": lues, "accueil": accueil,
            "module": module, "contenus": contenus}


# ---------------------------------------------------------------------------
# Écriture rejouable
# ---------------------------------------------------------------------------

class Reprise:
    def __init__(self, racine, config, etat_chemin, source=None, proprietaire="S-Kajzar"):
        self.racine = racine
        self.config = config
        self.etat_chemin = etat_chemin
        self.etat = json.loads(etat_chemin.read_text(encoding="utf-8")) if etat_chemin.is_file() else {}
        self.etat.setdefault("format", 1)
        self.etat.setdefault("fiches", {})
        self.etat.setdefault("depots", {})
        self.source = source
        self.proprietaire = config.get("proprietaire") or proprietaire
        self.catalogue = Catalogue(racine)
        self.reserves = noms_reserves()
        self.a_aligner = []

    def rel(self, chemin):
        return Path(chemin).relative_to(self.racine).as_posix()

    # --- dépôt d'origine ---

    def obtenir(self, nom):
        if self.source:
            dossier = Path(self.source) / nom
            if not dossier.is_dir():
                raise SystemExit(f"Dépôt introuvable : {dossier}.")
            return dossier
        cache = self.racine / ".cache" / "reprise" / nom
        adresse = f"https://github.com/{self.proprietaire}/{nom}"
        if (cache / ".git").is_dir():
            subprocess.run(["git", "-C", str(cache), "fetch", "-q", "--depth", "1", "origin"], check=True)
            subprocess.run(["git", "-C", str(cache), "reset", "-q", "--hard", "FETCH_HEAD"], check=True)
        else:
            cache.parent.mkdir(parents=True, exist_ok=True)
            subprocess.run(["git", "clone", "-q", "--depth", "1", adresse, str(cache)], check=True,
                           env={**__import__("os").environ, "GIT_LFS_SKIP_SMUDGE": "1"})
        return cache

    # --- champs ---

    def poser(self, chemin, donnees, cle, valeur, gardes):
        """Écrit un champ sauf s'il a été modifié depuis la dernière reprise, ou rempli sans elle."""
        etat = self.etat["fiches"].setdefault(self.rel(chemin), {"champs": {}})["champs"]
        actuel = donnees.get(cle)
        if cle in etat:
            if actuel != etat[cle] and not (vide(actuel) and vide(etat[cle])):
                gardes.append(cle)
                return
        elif not vide(actuel):
            if actuel != valeur:
                gardes.append(cle)
            return
        if vide(valeur):
            donnees.pop(cle, None)
            etat.pop(cle, None)
        else:
            donnees[cle] = valeur
            etat[cle] = valeur

    def fiche(self, chemin, valeurs, ordre_cles):
        """Fiche JSON (contenu.json, collection.json) mise à jour champ par champ ; renvoie (créée, champs gardés)."""
        cree = not chemin.is_file()
        donnees = json.loads(chemin.read_text(encoding="utf-8")) if not cree else {}
        gardes = []
        for cle in ordre_cles:
            if cle in valeurs:
                self.poser(chemin, donnees, cle, valeurs[cle], gardes)
        chemin.parent.mkdir(parents=True, exist_ok=True)
        texte = json.dumps(donnees, ensure_ascii=False, indent=2) + "\n"
        if cree or chemin.read_text(encoding="utf-8") != texte:
            chemin.write_text(texte, encoding="utf-8")
        self.etat["fiches"][self.rel(chemin)]["cree_par_reprise"] = (
            self.etat["fiches"][self.rel(chemin)].get("cree_par_reprise", False) or cree)
        return cree, gardes

    def supprimee(self, chemin):
        """Fiche créée par une reprise précédente, supprimée depuis (back-office) : jamais recréée."""
        trace = self.etat["fiches"].get(self.rel(chemin))
        return bool(trace and trace.get("cree_par_reprise")) and not chemin.is_file()

    def copier_page(self, source, cible, rapport):
        """index.html copié octet pour octet, sauf s'il a été remplacé depuis la dernière reprise (nouvelle version
        validée) ou s'il existait déjà, différent, sans elle."""
        trace = self.etat["fiches"].setdefault(self.rel(cible.parent / "contenu.json"), {"champs": {}})
        attendue = empreinte(source)
        if cible.is_file():
            actuelle = empreinte(cible)
            if actuelle == attendue:
                trace["index"] = attendue
                return
            if trace.get("index") != actuelle:
                rapport["fichiers_gardes"].append(self.rel(cible))
                return
        cible.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, cible)
        trace["index"] = attendue

    # --- un dépôt ---

    def reprendre(self, nom):
        reglages = self.config.get("depots", {}).get(nom)
        if reglages is None:
            raise SystemExit(f"Dépôt « {nom} » absent de {CONFIG} : ajoutez-le (avec ses décisions) avant de le "
                             "reprendre.")
        dossier = self.obtenir(nom)
        plan = plan_du_depot(nom, dossier, reglages, self.reserves)
        col = plan["collection"]
        base = self.racine / "contenus" / col
        rapport = {"depot": nom, "collection": col, "crees": [], "mis_a_jour": [], "supprimes": [], "gardes": {},
                   "brouillons": [],
                   "retenus": [], "tiers": [], "notions": [], "notions_ecartees": [], "liens_casses": [], "fichiers_gardes": [], "octets": 0}
        pris = self.identifiants_pris(col)
        themes_des_notions = self.themes_des_notions(col)

        # Titre et thème de la collection : reprise.json (ancien catalogue), sinon la page d'accueil du dépôt.
        accueil = plan["lues"].get(plan["accueil"]) if plan["accueil"] else None
        # Plusieurs pages ou gros dépôt : le <title> de la page d'accueil ; une seule page : son titre.
        if (plan["module"] or len(plan["pages"]) > 1) and accueil and accueil.title:
            titre_collection = nettoyer_titre(accueil.title[0])
        elif plan["contenus"]:
            titre_collection = nettoyer_titre(plan["contenus"][0].get("titre") or titre_de_page(plan["lues"][plan["contenus"][0]["fichier"]], nom))
        else:
            titre_collection = nom
        titre_collection = reglages.get("titre") or titre_collection or nom
        theme = reglages.get("theme")
        if not theme:
            textes = " ".join(c.get("titre") or "" for c in plan["contenus"])
            theme = self.catalogue.theme_deduit(titre_collection, textes, []) or self.catalogue.defauts.get("theme")
            rapport["theme_deduit"] = theme
        publics = reglages.get("publics") or self.config.get("publics_par_defaut") or ["si", "sti2d"]

        # Contenus
        ordre, pages_d_origine, types, descriptions = [], {}, [], []
        for c in plan["contenus"]:
            ident = c["id"]
            while ident in pris:
                ident = f"{col}-{ident}" if not ident.startswith(f"{col}-") else f"{ident}-2"
            c["id"] = ident
            pris.add(ident)
            fiche = base / ident / "contenu.json"
            if self.supprimee(fiche):
                rapport["supprimes"].append(ident)
                continue
            page = plan["lues"][c["fichier"]]
            titre = espaces(c.get("titre") or "") or titre_de_page(page, ident)
            titre = PREFIXE_DE_TYPE.sub("", titre) or titre
            type_ = c.get("type") if c.get("type") in TYPES else "exercice"
            description = espaces(c.get("description") or "")
            if not description and not c["ex"]:
                description = description_de_page(page)
            if len(description) < TEXTE_MIN:
                sujet = re.sub(rf"^{re.escape(TYPES[type_])}\s*:\s*", "", titre, flags=re.IGNORECASE) or titre
                description = f"{PHRASES[type_]} : {sujet.rstrip('.')}."
            mots_cles = [espaces(m) for m in c.get("mots_cles") or [] if espaces(m)]
            notions = []
            for n in self.catalogue.notions_deduites(titre, " ; ".join(mots_cles)):
                if n in themes_des_notions and theme not in themes_des_notions[n]:
                    rapport["notions_ecartees"].append(f"{ident} : {n}")
                else:
                    notions.append(n)
            for m in mots_cles:
                if not self.catalogue.notions_deduites(m):
                    rapport["notions"].append(m)
            niveau = c.get("niveau") if c.get("niveau") in (1, 2, 3) else None
            source = f"{self.proprietaire}/{nom} : {c['fichier']}" + (f"?ex={c['ex']}" if c["ex"] else "")
            # Statut « relu » : contenus testés en classe ; une page d'attente de l'ancien dépôt reste en brouillon.
            statut = "relu"
            if not c["ex"] and en_edition(page):
                statut = "brouillon"
                rapport["brouillons"].append(f"{ident} : page « en cours d'édition » dans l'ancien dépôt")
            valeurs = {"id": ident, "titre": titre, "type": type_, "niveau": niveau, "description": description,
                       "mots_cles": mots_cles, "notions": notions, "mode": "repris", "source": source,
                       "statut": statut, "ex": c["ex"]}
            if not c["ex"]:
                self.copier_page(dossier / c["fichier"], fiche.parent / "index.html", rapport)
                rapport["octets"] += self.copier_ressources(dossier, page, fiche.parent)
                self.controler(fiche.parent / "index.html", fiche.parent, rapport)
                pages_d_origine[c["fichier"]] = ident
            cree, gardes = self.fiche(fiche, valeurs, list(valeurs))
            self.a_aligner.append(fiche)
            (rapport["crees"] if cree else rapport["mis_a_jour"]).append(ident)
            if gardes:
                rapport["gardes"][ident] = gardes
            ordre.append(ident)
            if statut == "relu":
                types.append(type_)
                descriptions.append(description)

        # Description de la collection : reprise.json ; une seule page, la sienne ; plusieurs, celle de la page
        # d'accueil (module ou menu), sinon ce qu'elle contient.
        enumeration = contenu_de_collection(types)
        description_collection = reglages.get("description")
        if not description_collection and not plan["module"] and len(plan["pages"]) == 1 and descriptions:
            description_collection = descriptions[0]
        if not description_collection and accueil is not None:
            lue = description_de_page(accueil)
            description_collection = lue if len(lue) >= TEXTE_MIN else ""
        if not description_collection:
            description_collection = (f"{titre_collection.rstrip('.')} : {enumeration}, interactifs." if enumeration
                                      else f"{titre_collection.rstrip('.')} : cours et exercices interactifs.")

        # Page du module d'un gros dépôt : publiée, sans carte.
        if plan["module"]:
            fiche = base / DOSSIER_MODULE / "contenu.json"
            page = plan["lues"][plan["module"]]
            if not self.supprimee(fiche):
                self.copier_page(dossier / plan["module"], fiche.parent / "index.html", rapport)
                rapport["octets"] += self.copier_ressources(dossier, page, fiche.parent)
                self.controler(fiche.parent / "index.html", fiche.parent, rapport)
                # Page sans carte : son titre est celui de la collection, sa description dit ce qu'elle contient.
                valeurs = {"id": DOSSIER_MODULE, "titre": titre_collection, "type": "activite",
                           "description": f"{titre_collection.rstrip('.')} : tout le module en une seule page"
                                          + (f" ({enumeration})." if enumeration else "."),
                           "mode": "repris", "source": f"{self.proprietaire}/{nom} : {plan['module']}",
                           "statut": "relu", "module": True}
                cree, gardes = self.fiche(fiche, valeurs, list(valeurs))
                self.a_aligner.append(fiche)
                (rapport["crees"] if cree else rapport["mis_a_jour"]).append(DOSSIER_MODULE)
                if gardes:
                    rapport["gardes"][DOSSIER_MODULE] = gardes
            pages_d_origine[plan["module"]] = DOSSIER_MODULE
        # Anciens noms de pages : chacun mène au contenu qui le remplace, sinon à la page de la collection.
        for p in plan["pages"]:
            pages_d_origine.setdefault(p, "")
        # Liens d'origine vers une page absente du dépôt : encore cassés.
        for p, lue in plan["lues"].items():
            for lien in sorted(lue.liens):
                if Path(lien).name not in plan["pages"] and not (dossier / lien).is_file():
                    rapport["liens_casses"].append(f"{p} → {lien}")

        valeurs = {"titre": titre_collection, "theme": theme, "publics": publics,
                   "description": description_collection,
                   "ordre": ordre, "pages_d_origine": dict(sorted(pages_d_origine.items()))}
        cree, gardes = self.fiche(base / "collection.json", valeurs, list(valeurs))
        if gardes:
            rapport["gardes"]["collection.json"] = gardes
        rapport["notions"] = sorted(set(rapport["notions"]), key=str.lower)
        self.etat["depots"][nom] = rapport
        return rapport

    def themes_des_notions(self, collection):
        """Thèmes où chaque notion du catalogue sert déjà (AUTRES collections). Une notion n'est rapprochée que dans un
        de ses thèmes : le mot-clé « Liaisons » d'un cours de réseau n'est pas la liaison mécanique."""
        themes = {}
        contenus = self.racine / "contenus"
        for col in sorted(contenus.iterdir()) if contenus.is_dir() else []:
            if not col.is_dir() or col.name == collection:
                continue
            try:
                theme = json.loads((col / "collection.json").read_text(encoding="utf-8")).get("theme")
            except (OSError, ValueError, AttributeError):
                continue
            for f in col.glob("*/contenu.json"):
                try:
                    notions = json.loads(f.read_text(encoding="utf-8")).get("notions") or []
                except (OSError, ValueError, AttributeError):
                    continue
                for n in notions if isinstance(notions, list) and theme else []:
                    themes.setdefault(n, set()).add(theme)
        return themes

    def identifiants_pris(self, collection):
        """Identifiants de contenus et d'annales des AUTRES collections (unicité sur tout le site)."""
        pris = set()
        dossier = self.racine / "annales"
        if dossier.is_dir():
            pris |= {f.stem for f in dossier.glob("*.json")} | {d.name for d in dossier.iterdir() if d.is_dir()}
        contenus = self.racine / "contenus"
        if contenus.is_dir():
            for col in contenus.iterdir():
                if col.is_dir() and col.name != collection:
                    pris |= {d.name for d in col.iterdir() if d.is_dir()}
                    pris |= {f.stem for f in col.glob("*.json") if f.name != "collection.json"}
        return pris

    def copier_ressources(self, dossier, page, cible):
        octets = 0
        for rel in ressources_utilisees(dossier, page):
            if rel in ("index.html", "contenu.json"):
                continue
            destination = cible / rel
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(dossier / rel, destination)
            octets += destination.stat().st_size
        return octets + (cible / "index.html").stat().st_size if (cible / "index.html").is_file() else octets

    def controler(self, fichier, dossier, rapport):
        """Contrôles des fichiers autonomes (outils/annale.py) : un fichier qui échoue sera retenu par la
        construction ; les adresses d'autres sites sont listées."""
        problemes = controle_autonome.controler(fichier, self.rel(fichier), dossier)
        if problemes:
            rapport["retenus"].append({"fichier": self.rel(fichier), "problemes": problemes[:8]})
        for p in problemes:
            m = re.search(r"(?:ressource extérieure interdite|adresse extérieure dans un script)[^:]*: (\S+)", p)
            if m:
                rapport["tiers"].append(f"{self.rel(fichier)} : {m.group(1)}")

    # --- fin ---

    def aligner(self):
        if self.a_aligner:
            subprocess.run(["node", str(DEPOT / "outils" / "format-donnees.js"), "--fiches",
                            *map(str, sorted(set(self.a_aligner)))], check=True)

    def enregistrer(self, rapport_chemin):
        self.etat_chemin.parent.mkdir(parents=True, exist_ok=True)
        self.etat_chemin.write_text(json.dumps(self.etat, ensure_ascii=False, indent=2, sort_keys=True) + "\n",
                                    encoding="utf-8")
        rapport_chemin.parent.mkdir(parents=True, exist_ok=True)
        rapport_chemin.write_text(rapport_markdown(self.etat, self.config), encoding="utf-8")


def rapport_markdown(etat, config):
    """Rapport de reprise (outils/rapport-reprise.md), régénéré à chaque reprise à partir de l'état de toutes les
    reprises : par dépôt, contenus, retenus et raison, poids, ressources d'autres sites, notions non rapprochées,
    liens internes encore cassés."""
    depots = etat.get("depots", {})
    total = sum(r.get("octets", 0) for r in depots.values())
    lignes = ["# Rapport de reprise des anciens dépôts (lot 1-A)", "",
              "Régénéré par `python3 outils/reprendre.py` à chaque reprise ; ne pas modifier à la main.", "",
              f"{len(depots)} dépôt(s) repris, {sum(len(r.get('crees', [])) + len(r.get('mis_a_jour', [])) for r in depots.values())} "
              f"fiche(s), {total / 1024 / 1024:.1f} Mo de fichiers repris.", ""]
    ecartes = config.get("ecartes") or {}
    if ecartes:
        lignes += ["## Dépôts écartés", ""] + [f"- `{d}` : {r}" for d, r in sorted(ecartes.items(), key=lambda x: x[0].lower())] + [""]
    for nom in sorted(depots, key=str.lower):
        r = depots[nom]
        lignes += [f"## {nom} → `contenus/{r['collection']}/`", ""]
        lignes.append(f"- Fiches créées : {len(r['crees'])} ; mises à jour : {len(r['mis_a_jour'])} ; "
                      f"poids : {r['octets'] / 1024:.0f} Ko.")
        if r.get("theme_deduit"):
            lignes.append(f"- Thème déduit des mots-clés (absent de l'ancien catalogue) : `{r['theme_deduit']}`, à vérifier.")
        if r.get("brouillons"):
            lignes.append("- En brouillon : " + " ; ".join(r["brouillons"]) + ".")
        if r["supprimes"]:
            lignes.append("- Supprimées depuis le back-office, non recréées : " + ", ".join(f"`{x}`" for x in r["supprimes"]) + ".")
        for ident, champs in sorted(r["gardes"].items()):
            lignes.append(f"- `{ident}` : champs modifiés depuis la reprise, gardés : {', '.join(champs)}.")
        for f in r["fichiers_gardes"]:
            lignes.append(f"- `{f}` : fichier différent de l'ancien dépôt, gardé (remplacé depuis, ou repris à la main).")
        if r["retenus"]:
            lignes.append("- **Retenus par les contrôles** (non publiés, « à corriger » dans le bandeau) :")
            for x in r["retenus"]:
                lignes.append(f"  - `{x['fichier']}` : " + " ; ".join(x["problemes"][:3]))
        if r["tiers"]:
            lignes.append("- **Ressources d'un autre site** (contenu retenu) : " + " ; ".join(r["tiers"][:10]) + ".")
        if r["notions"]:
            lignes.append("- Mots-clés sans notion du catalogue (rien n'est créé) : " + ", ".join(r["notions"][:30]) + ".")
        if r.get("notions_ecartees"):
            lignes.append("- Notions non rapprochées (elles servent dans un autre thème) : "
                          + ", ".join(r["notions_ecartees"]) + ".")
        if r["liens_casses"]:
            lignes.append("- Liens internes encore cassés (page absente du dépôt) : " + " ; ".join(r["liens_casses"][:15]) + ".")
        lignes.append("")
    return "\n".join(lignes)


def main(arguments=None):
    analyseur = argparse.ArgumentParser(description="Reprend les anciens dépôts de cours en contenus repris.")
    analyseur.add_argument("depots", nargs="*", help="noms des dépôts (ex. STATIQUE)")
    analyseur.add_argument("--tous", action="store_true", help="tous les dépôts de outils/reprise.json")
    analyseur.add_argument("--racine", type=Path, default=DEPOT, help="dépôt du site (par défaut : ce dépôt)")
    analyseur.add_argument("--source", type=Path, default=None, help="dossier qui contient les dépôts à reprendre")
    analyseur.add_argument("--config", type=Path, default=None, help="liste des dépôts et décisions (reprise.json)")
    analyseur.add_argument("--rapport", type=Path, default=None, help="rapport Markdown (outils/rapport-reprise.md)")
    analyseur.add_argument("--etat", type=Path, default=None, help="état des reprises (outils/reprise-etat.json)")
    options = analyseur.parse_args(arguments)
    racine = options.racine.resolve()
    config_chemin = options.config or racine / CONFIG
    config = json.loads(Path(config_chemin).read_text(encoding="utf-8"))
    noms = sorted(config.get("depots", {}), key=str.lower) if options.tous else options.depots
    if not noms:
        analyseur.error("indiquez un dépôt, ou --tous")
    for nom in noms:
        if nom in (config.get("ecartes") or {}):
            raise SystemExit(f"Dépôt « {nom} » écarté : {config['ecartes'][nom]}.")
    reprise = Reprise(racine, config, options.etat or racine / ETAT, options.source)
    for nom in noms:
        r = reprise.reprendre(nom)
        print(f"{nom} → contenus/{r['collection']}/ : {len(r['crees'])} créée(s), {len(r['mis_a_jour'])} mise(s) à "
              f"jour, {len(r['retenus'])} fichier(s) qui échouent aux contrôles, {r['octets'] / 1024:.0f} Ko.")
    reprise.aligner()
    reprise.enregistrer(options.rapport or racine / RAPPORT)
    return 0


if __name__ == "__main__":
    sys.exit(main())
