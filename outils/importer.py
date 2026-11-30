#!/usr/bin/env python3
"""Import des fichiers HTML déposés (lots 1e et 1g, TRAME § 11) : « Dépôt rapide » du back-office, ou dépôt direct sur
GitHub dans medias/import/.

Lancé par l'Action « Publier le site », dans la même exécution, avant la construction. Pour chaque fichier HTML de
medias/import/ :
  1. contrôles de outils/annale.py (document complet, 5 Mo au plus, aucune ressource extérieure, liens…) ; un fichier
     refusé reste dans medias/import/ et la construction le signale (« À corriger »), sans empêcher l'import des
     autres ; un fichier aux réponses lisibles à l'inspection (gabarit non protégé) ou à l'accueil construit par
     script est importé avec un avertissement (lot 2) ;
  2. PRÉREMPLISSAGE COMPLET (lot 1g) : chaque valeur vient, dans cet ordre, de la fiche intégrée du fichier
     (<script type="application/json" id="fiche-industrie-education">, production/FICHE-INTEGREE.md), des champs du
     formulaire « Dépôt rapide » (medias/import/depot-….json), des valeurs par défaut des Réglages du site
     (site.json → depot_rapide), puis d'une déduction :
       - identifiant tiré du titre (h1), 60 caractères au plus coupés entre deux mots, jamais un nom générique
         (index, exercice, sujet…), rendu unique sur tout le site (-2, -3…) ;
       - titre : le h1 complet ; présentation (annale) ou description (exercice) : le premier paragraphe de l'accueil,
         complet, ou une phrase générée à partir de la configuration du gabarit ;
       - thème déduit des mots-clés de catalogue/themes.json (titre, présentation, titres de parties) ; notions
         rapprochées des libellés et synonymes de catalogue/notions.json ; durée lue dans la configuration du gabarit ;
       - collection d'un exercice créée si elle n'existe pas (collection.json minimal) ;
  3. fiche créée au statut « brouillon », SAUF si Sébastien a coché « Déjà relus et testés : publier dès l'import »
     dans le dépôt : la fiche passe alors en « relu » si son fichier passe les contrôles et le 20/20
     (outils/verifier-annales.js) ; sinon elle reste en brouillon, avec un avertissement. Claude ne coche jamais cette
     case ;
  4. le fichier est rangé dans medias/depots/<id>.html sans être modifié ; les notions inconnues vont dans
     « notions_proposees », jamais créées automatiquement.

Nouvelle version d'une fiche existante : un fichier dont la fiche intégrée donne l'identifiant d'une fiche existante
est rangé dans medias/a-relire/<id>.html et la fiche reçoit « nouvelle_version » ; la version en ligne reste en
ligne. (Un identifiant DÉDUIT du titre, lui, est rendu unique : le fichier crée une nouvelle fiche.) Quand Sébastien
coche « Valider la nouvelle version » et enregistre, l'import suivant remplace l'ancien fichier par le nouveau (même
chemin), supprime le fichier de medias/a-relire/ et retire les deux champs.

Avec --commit, tout cela fait un seul commit (« Import : 3 fiches créées (2 en ligne, 1 en brouillon) »), poussé sur
main. Les fiches créées ou modifiées sont alignées sur le format du back-office (node outils/format-donnees.js).

Réimport (lot 1g) : --reimporter FICHE remet le fichier d'une fiche dans medias/import/ et supprime la fiche, puis
l'importe comme s'il venait d'être déposé (nouvelles règles), en gardant seulement ses filières, choix de Sébastien.
La fiche obtenue est en brouillon. Sert à migrer une fiche créée avant le lot 1g (fiche « index » du 29/11).

Usage : python3 outils/importer.py [--racine DÉPÔT] [--rapport FICHIER.md] [--commit] [--date AAAA-MM-JJ]
                                   [--reimporter annales/<id>.json …]
"""

import argparse
import datetime
import json
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
from html.parser import HTMLParser
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import annale as controle_autonome  # noqa: E402  (outils/annale.py)

DEPOT = Path(__file__).resolve().parent.parent
DOSSIER_IMPORT = "medias/import"
DOSSIER_DEPOTS = "medias/depots"
DOSSIER_A_RELIRE = "medias/a-relire"
ID_BLOC = "fiche-industrie-education"
FORMAT_BLOC = 1
TYPES_BLOC = ("annale", "exercice")
IDENTIFIANT = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
TEXTE_MIN = 20
IDENTIFIANT_MAX = 60
# Noms de fichiers qui ne disent rien du contenu : jamais utilisés comme identifiant.
NOMS_GENERIQUES = {
    "index", "exercice", "exercices", "sujet", "sujets", "annale", "annales", "document", "documents", "page", "pages",
    "fichier", "fichiers", "cours", "td", "tp", "test", "tests", "essai", "copie", "nouveau", "nouvelle", "sans-titre",
    "untitled", "default", "accueil", "home", "main", "export", "brouillon", "final", "version",
}
# Valeurs par défaut proposées quand site.json n'a pas de groupe « depot_rapide » (Réglages du site).
DEFAUTS = {"type": "exercice", "collection": "exercices",
           "source": {"editeur": "industrie.education", "licence": "oeuvre-personnelle"}}
# Auteur des commits de l'Action (compte technique de GitHub, aucune donnée personnelle).
AUTEUR = ("github-actions[bot]", "41898282+github-actions[bot]@users.noreply.github.com")


def pluriel(nombre, mot, mot_pluriel=None):
    return f"{nombre} {mot if nombre <= 1 else (mot_pluriel or mot + 's')}"


def sans_accents(texte):
    texte = unicodedata.normalize("NFD", str(texte))
    return "".join(c for c in texte if not unicodedata.combining(c)).lower().replace("œ", "oe").replace("æ", "ae")


def identifiant(texte):
    """« Système de levage (v2).html » → « systeme-de-levage-v2 »."""
    return re.sub(r"[^a-z0-9]+", "-", sans_accents(texte)).strip("-")


def identifiant_court(texte, maximum=IDENTIFIANT_MAX):
    """Identifiant de 60 caractères au plus, coupé entre deux mots (jamais au milieu d'un mot)."""
    ident = identifiant(texte)
    if len(ident) <= maximum:
        return ident
    coupe = ident.rfind("-", 0, maximum + 1)
    return ident[:coupe] if coupe > 0 else ident[:maximum]


def espaces(texte):
    return " ".join(str(texte).split())


def duree_texte(minutes):
    """75 → « 1 h 15 », 20 → « 20 min »."""
    heures, reste = divmod(int(minutes), 60)
    if not heures:
        return f"{reste} min"
    return f"{heures} h" if not reste else f"{heures} h {reste:02d}"


class Lecture(HTMLParser):
    """Bloc de métadonnées, titre (h1 de l'accueil, sinon premier h1), premier paragraphe de l'accueil (#home) et
    texte des scripts (configuration du gabarit)."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.bloc = None
        self.scripts = []
        self.h1 = []  # (id, texte)
        self.presentation = None
        self._script = None  # ("bloc" | "script", morceaux)
        self._h1 = None
        self._p = None
        self._home = 0  # profondeur dans l'élément id="home" (0 : dehors)

    def handle_starttag(self, balise, attributs):
        attributs = {nom: (valeur or "") for nom, valeur in attributs}
        if self._home:
            self._home += 1
        elif attributs.get("id") == "home":
            self._home = 1
        if balise == "script":
            est_bloc = attributs.get("id") == ID_BLOC and attributs.get("type", "").lower() == "application/json"
            self._script = ("bloc" if est_bloc else "script", [])
        elif balise == "h1":
            self._h1 = (attributs.get("id", ""), [])
        elif balise == "p" and self._home and self.presentation is None:
            self._p = []

    def handle_endtag(self, balise):
        if balise == "script" and self._script:
            nature, morceaux = self._script
            if nature == "bloc" and self.bloc is None:
                self.bloc = "".join(morceaux)
            elif nature == "script":
                self.scripts.append("".join(morceaux))
            self._script = None
        elif balise == "h1" and self._h1:
            self.h1.append((self._h1[0], espaces("".join(self._h1[1]))))
            self._h1 = None
        elif balise == "p" and self._p is not None:
            texte = espaces("".join(self._p))
            self._p = None
            if texte:
                self.presentation = texte
        if self._home:
            self._home -= 1

    def handle_data(self, texte):
        if self._script:
            self._script[1].append(texte)
        if self._h1:
            self._h1[1].append(texte)
        if self._p is not None:
            self._p.append(texte)

    def titre(self):
        return next((t for i, t in self.h1 if i == "home-title" and t), None) or next((t for _, t in self.h1 if t), "")


def configuration_gabarit(scripts, nom):
    """Valeur JSON affectée à window.<nom> dans un script du gabarit (ex. __PARTS__ = [...]) ; None sinon."""
    for texte in scripts:
        m = re.search(r"(?:window\.)?" + re.escape(nom) + r"\s*=\s*", texte)
        if m:
            try:
                return json.JSONDecoder().raw_decode(texte, m.end())[0]
            except ValueError:
                return None
    return None


def compter(texte, termes):
    """Nombre de termes (déjà sans accents) présents dans le texte, en mots entiers, au singulier ou au pluriel."""
    n = 0
    for terme in termes:
        if terme and re.search(r"(?<![a-z0-9])" + re.escape(terme) + r"(?:s|x)?(?![a-z0-9])", texte):
            n += 1
    return n


class Catalogue:
    """Listes du site (catalogue/), valeurs par défaut du dépôt rapide (site.json) et fiches existantes du dépôt."""

    def __init__(self, racine):
        self.racine = racine
        lire = lambda f: json.loads((racine / "catalogue" / f).read_text(encoding="utf-8"))  # noqa: E731
        self.publics = [p["id"] for p in lire("publics.json")]
        themes = lire("themes.json")
        self.themes = [t["id"] for t in themes]
        # Mots-clés de chaque thème (rubrique Thèmes de /admin/), sans accents, pour proposer un thème.
        self.mots_cles = {t["id"]: [sans_accents(m).strip() for m in t.get("mots_cles") or [] if isinstance(m, str)]
                          for t in themes}
        notions = lire("notions.json")
        self.notions = {n["id"]: n["nom"] for n in notions}
        # Libellé, synonymes et identifiant (tirets → espaces) de chaque notion, sans accents.
        self.termes_notions = {
            n["id"]: [sans_accents(x).strip() for x in [n["nom"], n["id"].replace("-", " "), *(n.get("synonymes") or [])]
                      if isinstance(x, str) and x.strip()]
            for n in notions}
        self.collections = sorted(d.name for d in (racine / "contenus").iterdir()
                                  if d.is_dir() and (d / "collection.json").is_file())
        try:
            site = json.loads((racine / "site.json").read_text(encoding="utf-8"))
        except (OSError, ValueError):
            site = {}
        defauts = site.get("depot_rapide") if isinstance(site.get("depot_rapide"), dict) else None
        self.defauts = DEFAUTS if defauts is None else defauts
        try:
            from construire import NOMS_RESERVES  # noqa: E402  (une seule liste, celle de la construction)
        except Exception:  # noqa: BLE001  (construction indisponible : on garde les noms du catalogue)
            NOMS_RESERVES = ()
        self.reserves = {*NOMS_RESERVES, *self.themes, *self.publics}

    def identifiants_pris(self):
        """Identifiants déjà utilisés sur tout le site : annales, contenus de toutes les collections, collections."""
        pris = set(self.reserves) | set(self.collections)
        dossier = self.racine / "annales"
        if dossier.is_dir():
            pris |= {f.stem for f in dossier.glob("*.json")} | {d.name for d in dossier.iterdir() if d.is_dir()}
        for collection in self.collections:
            base = self.racine / "contenus" / collection
            pris |= {d.name for d in base.iterdir() if d.is_dir()} | {f.stem for f in base.glob("*.json")
                                                                         if f.name != "collection.json"}
        return pris

    def fiche_existante(self, ident):
        """Chemin de la fiche d'annale ou de contenu qui porte cet identifiant, ou None."""
        for chemin in (self.racine / "annales" / f"{ident}.json", self.racine / "annales" / ident / "annale.json"):
            if chemin.is_file():
                return chemin
        for collection in self.collections:
            for chemin in (self.racine / "contenus" / collection / ident / "contenu.json",
                           self.racine / "contenus" / collection / f"{ident}.json"):
                if chemin.is_file():
                    return chemin
        return None

    def fichiers_cites(self):
        """Fichiers HTML cités par les fiches (champ « fichier ») : un fichier déposé ne les écrase jamais."""
        cites = set()
        for fiche in [*(self.racine / "annales").glob("*.json"), *(self.racine / "contenus").glob("*/*/contenu.json"),
                      *(self.racine / "contenus").glob("*/*.json")]:
            try:
                valeur = json.loads(fiche.read_text(encoding="utf-8")).get("fichier")
            except (OSError, ValueError, AttributeError):
                continue
            if isinstance(valeur, str):
                cites.add(valeur.strip().lstrip("/"))
        return cites

    # --- déductions ---

    def theme_deduit(self, titre, presentation, parties):
        """Thème dont les mots-clés reviennent le plus (titre × 3, présentation × 2, titres de parties × 1) ; None si
        aucun mot-clé n'est reconnu. À égalité, l'ordre de catalogue/themes.json."""
        textes = [(sans_accents(titre), 3), (sans_accents(presentation), 2), (sans_accents(" ".join(parties)), 1)]
        scores = {t: sum(compter(texte, self.mots_cles[t]) * poids for texte, poids in textes) for t in self.themes}
        meilleur = max(self.themes, key=lambda t: (scores[t], -self.themes.index(t)), default=None)
        return meilleur if meilleur and scores[meilleur] > 0 else None

    def notions_deduites(self, *textes):
        texte = sans_accents(" ".join(textes))
        return [n for n, termes in self.termes_notions.items() if compter(texte, termes)]


def vide(valeur):
    """Valeur absente : None, texte blanc, liste vide, ou objet dont toutes les valeurs sont vides (bloc d'exemple du
    gabarit v2 laissé tel quel : « source » aux champs vides)."""
    if valeur is None:
        return True
    if isinstance(valeur, str):
        return not valeur.strip()
    if isinstance(valeur, list):
        return not valeur
    if isinstance(valeur, dict):
        return all(vide(v) for v in valeur.values())
    return False


def valeur_depot(cle, *sources):
    """Première valeur non vide parmi les sources (fiche intégrée, formulaire, Réglages), et son origine."""
    for nom, source in sources:
        valeur = source.get(cle) if isinstance(source, dict) else None
        if not vide(valeur):
            return valeur, nom
    return None, None


class Importeur:
    def __init__(self, racine, date):
        self.racine = racine
        self.date = date
        self.catalogue = Catalogue(racine)
        self.creees, self.nouvelles, self.validees, self.refuses = [], [], [], []
        self.modifies = set()  # chemins relatifs touchés (commit)
        self.fiches_a_aligner = set()
        self.pris = self.catalogue.identifiants_pris()
        self.collections_creees = []
        self.reimportees = []

    def rel(self, chemin):
        return Path(chemin).relative_to(self.racine).as_posix()

    # --- nouvelles versions validées ---

    def valider_nouvelles_versions(self):
        """Fiches dont la case « Valider la nouvelle version » est cochée : le nouveau fichier remplace l'ancien."""
        fiches = [*(self.racine / "annales").glob("*.json"), *(self.racine / "annales").glob("*/annale.json"),
                  *(self.racine / "contenus").glob("*/*/contenu.json")]
        for fiche in sorted(fiches):
            try:
                donnees = json.loads(fiche.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                continue
            if not isinstance(donnees, dict) or donnees.get("valider_nouvelle_version") is not True:
                continue
            nouvelle = donnees.get("nouvelle_version") if isinstance(donnees.get("nouvelle_version"), dict) else {}
            source = str(nouvelle.get("fichier") or "").strip().lstrip("/")
            donnees.pop("valider_nouvelle_version", None)
            if not source or not (self.racine / source).is_file():
                self.validees.append({"fiche": self.rel(fiche), "message": "case cochée sans nouvelle version à valider "
                                                                         "(case décochée)"})
                donnees.pop("nouvelle_version", None)
                self.ecrire_fiche(fiche, donnees)
                continue
            actuel = str(donnees.get("fichier") or "").strip().lstrip("/")
            if not actuel:
                actuel = (self.rel(fiche.parent / "index.html") if fiche.name in ("annale.json", "contenu.json")
                          and (fiche.parent / "index.html").is_file() else f"{DOSSIER_DEPOTS}/{fiche.stem}.html")
                if not (self.racine / actuel).is_file() and fiche.name not in ("annale.json", "contenu.json"):
                    donnees["fichier"] = "/" + actuel
            (self.racine / actuel).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(self.racine / source, self.racine / actuel)
            (self.racine / source).unlink()
            self.modifies |= {actuel, source}
            donnees.pop("nouvelle_version", None)
            if fiche.parent.name == "annales" or fiche.name == "annale.json":
                donnees["mis_a_jour"] = self.date
            self.ecrire_fiche(fiche, donnees)
            self.validees.append({"fiche": self.rel(fiche), "message": f"nouvelle version validée : {actuel} remplacé, "
                                                                     f"{source} supprimé"})

    # --- réimport d'une fiche existante (migration, lot 1g) ---

    def reimporter(self, fiche):
        """Remet le fichier d'une fiche dans medias/import/, avec un formulaire de dépôt qui garde ses filières, et
        supprime la fiche : l'import suivant (même exécution) la recrée selon les règles actuelles, en brouillon."""
        chemin = (self.racine / fiche).resolve()
        donnees = json.loads(chemin.read_text(encoding="utf-8"))
        source = self.racine / str(donnees.get("fichier") or "").strip().lstrip("/")
        if not source.is_file():
            raise SystemExit(f"Réimport impossible : fichier introuvable pour {fiche}.")
        dossier = self.racine / DOSSIER_IMPORT
        dossier.mkdir(parents=True, exist_ok=True)
        cible = dossier / source.name
        shutil.move(str(source), str(cible))
        formulaire = {"fichiers": [f"/{DOSSIER_IMPORT}/{source.name}"]}
        if isinstance(donnees.get("publics"), list) and donnees["publics"]:
            formulaire["publics"] = donnees["publics"]
        (dossier / f"depot-reimport-{chemin.stem}.json").write_text(
            json.dumps(formulaire, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        chemin.unlink()
        self.modifies |= {self.rel(chemin), self.rel(source)}
        self.reimportees.append({"fiche": self.rel(chemin), "fichier": self.rel(source)})

    # --- fichiers déposés ---

    def entrees_depot(self, dossier):
        """Formulaires « Dépôt rapide » (medias/import/depot-….json) : {nom de fichier : champs du formulaire}."""
        options = {}
        for entree in sorted(dossier.glob("*.json")):
            try:
                donnees = json.loads(entree.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                donnees = {}
            fichiers = donnees.get("fichiers") if isinstance(donnees, dict) else None
            for f in fichiers if isinstance(fichiers, list) else ([fichiers] if isinstance(fichiers, str) else []):
                if isinstance(f, str) and f.strip():
                    options[Path(f.strip()).name] = {k: v for k, v in donnees.items() if k != "fichiers"}
        return options

    def importer(self):
        dossier = self.racine / DOSSIER_IMPORT
        if not dossier.is_dir():
            return
        options = self.entrees_depot(dossier)
        vus = set()
        for fichier in sorted(dossier.iterdir()):
            if fichier.name.startswith(".") or not fichier.is_file():
                continue
            if fichier.suffix.lower() == ".json":
                # Entrée de la rubrique « Dépôt rapide » : lue ci-dessus (champs du formulaire), puis supprimée.
                fichier.unlink()
                self.modifies.add(self.rel(fichier))
                continue
            if fichier.suffix.lower() not in (".html", ".htm"):
                self.refuses.append({"fichier": self.rel(fichier), "problemes": ["seuls les fichiers HTML se déposent ici"]})
                continue
            self.importer_fichier(fichier, vus, options.get(fichier.name, {}))
        self.publier_relus()

    def importer_fichier(self, fichier, vus, formulaire):
        ou = self.rel(fichier)
        problemes = controle_autonome.controler(fichier, ou)
        if problemes:
            self.refuses.append({"fichier": ou, "problemes": problemes})
            return
        texte = fichier.read_text(encoding="utf-8")
        lecture = Lecture()
        lecture.feed(texte)
        lecture.close()
        notes, a_completer, bloc = [], [], None
        # Lot 2 : réponses lisibles à l'inspection (gabarit non protégé), accueil construit par script. Ce sont des
        # avertissements : l'import a lieu quand même.
        if controle_autonome.reponses_lisibles(texte):
            notes.append(f"**Attention** : {controle_autonome.MESSAGE_REPONSES_LISIBLES}")
        if controle_autonome.accueil_construit_par_script(texte):
            notes.append(f"**Attention** : {controle_autonome.MESSAGE_ACCUEIL_SCRIPT}")
        if lecture.bloc is not None:
            try:
                bloc = json.loads(lecture.bloc)
            except ValueError as erreur:
                notes.append(f"fiche intégrée illisible ({erreur}) : valeurs tirées du fichier à la place")
            if bloc is not None and (not isinstance(bloc, dict) or bloc.get("format") != FORMAT_BLOC):
                notes.append(f"fiche intégrée d’un format inconnu (format {FORMAT_BLOC} attendu) : valeurs tirées du "
                             "fichier à la place")
                bloc = None
        formulaire = formulaire if isinstance(formulaire, dict) else {}
        fiche, explicite = self.preremplir(bloc or {}, formulaire, lecture, fichier, notes, a_completer)
        ident = fiche["id"]
        if explicite and ident in vus:
            self.refuses.append({"fichier": ou, "problemes": [f"même identifiant « {ident} » qu’un autre fichier de ce "
                                                              "dépôt : déposez-le seul, à la publication suivante"]})
            return
        if explicite:
            existante = self.catalogue.fiche_existante(ident)
            if existante:
                self.nouvelle_version(fichier, existante, ident, notes)
                vus.add(ident)
                return
        vus.add(ident)
        self.pris.add(ident)
        type_ = fiche.pop("_type")
        collection = fiche.pop("_collection", None)
        if type_ == "exercice":
            self.collection(collection, fiche, notes)
            chemin_fiche = self.racine / "contenus" / collection / ident / "contenu.json"
        else:
            chemin_fiche = self.racine / "annales" / f"{ident}.json"
        cible = self.cible_depot(ident)
        fiche["fichier"] = "/" + cible
        (self.racine / cible).parent.mkdir(parents=True, exist_ok=True)
        shutil.move(str(fichier), str(self.racine / cible))
        self.modifies |= {ou, cible}
        self.ecrire_fiche(chemin_fiche, fiche)
        relire = formulaire.get("deja_relus") is True
        self.creees.append({"fiche": self.rel(chemin_fiche), "chemin": chemin_fiche, "titre": fiche.get("titre") or ident,
                            "depuis": ou, "fichier": cible, "bloc": bloc is not None, "a_completer": a_completer,
                            "notes": notes, "proposees": fiche.get("notions_proposees", []), "type": type_,
                            "gabarit": configuration_gabarit(lecture.scripts, "__QCFG__") is not None,
                            "relire": relire, "statut": "brouillon"})

    def identifiant_libre(self, base):
        ident, n = base, 2
        while ident in self.pris:
            suffixe = f"-{n}"
            ident = base[:IDENTIFIANT_MAX - len(suffixe)].rstrip("-") + suffixe
            n += 1
        return ident

    def preremplir(self, bloc, formulaire, lecture, fichier, notes, a_completer):
        """Fiche complète, préremplie (lot 1g) : fiche intégrée > formulaire de dépôt > Réglages > déduction.
        Renvoie (fiche, identifiant explicite)."""
        cat = self.catalogue
        sources = (("fiche intégrée", bloc), ("formulaire", formulaire), ("Réglages", cat.defauts))
        parties = configuration_gabarit(lecture.scripts, "__PARTS__")
        parties = parties if isinstance(parties, list) else []
        questions = configuration_gabarit(lecture.scripts, "__QCFG__")
        traces = configuration_gabarit(lecture.scripts, "__SKCFG__")
        titres_parties = [espaces(p.get("title") or p.get("titre") or "") for p in parties if isinstance(p, dict)]

        # Type
        type_, origine_type = valeur_depot("type", *sources)
        if type_ not in TYPES_BLOC:
            if type_:
                notes.append(f"type « {type_} » inconnu ({origine_type}) : exercice")
            type_ = "exercice"
        annale = type_ == "annale"

        # Titre et présentation, complets
        titre = espaces(bloc.get("titre") or "") or lecture.titre()
        if not titre:
            a_completer.append("titre")
        presentation = espaces(bloc.get("presentation") or "") or espaces(lecture.presentation or "")
        duree = bloc.get("duree_min")
        if not (isinstance(duree, int) and not isinstance(duree, bool) and duree > 0):
            duree = sum(p["minutes"] for p in parties) if parties and all(
                isinstance(p, dict) and isinstance(p.get("minutes"), int) for p in parties) else None
        if len(presentation) < TEXTE_MIN:
            volume = [pluriel(len(x), mot) for x, mot in ((questions, "question"), (traces, "tracé"))
                      if isinstance(x, (list, dict)) and len(x)]
            # « Exercice corrigé et interactif : <titre>. 15 questions et 4 tracés, 1 h 15 conseillée. »
            morceaux = [" et ".join(volume)] if volume else []
            if duree:
                morceaux.append(f"{duree_texte(duree)} conseillée")
            phrase = (f"{'Annale corrigée et interactive' if annale else 'Exercice corrigé et interactif'} : "
                      f"{(titre or fichier.stem).rstrip('.')}.")
            presentation = phrase + (" " + ", ".join(morceaux) + "." if morceaux else "")
            notes.append("présentation générée (aucun paragraphe d’accueil de 20 caractères dans le fichier)")

        # Identifiant : fiche intégrée, sinon titre, sinon nom de fichier (jamais générique), unique sur le site.
        ident = str(bloc.get("id") or "").strip()
        explicite = bool(IDENTIFIANT.match(ident))
        if ident and not explicite:
            notes.append(f"identifiant de la fiche intégrée invalide « {ident} » : tiré du titre")
        if not explicite:
            base = identifiant_court(titre) if titre else ""
            if not base or base in NOMS_GENERIQUES:
                base = identifiant_court(fichier.stem)
            if not base or base in NOMS_GENERIQUES:
                base = f"depot-{self.date}"
            ident = self.identifiant_libre(base)
            if ident != base:
                notes.append(f"identifiant « {base} » déjà pris : « {ident} »")
        fiche = {"_type": type_, "id": ident}
        if titre:
            fiche["titre"] = titre
        fiche["presentation" if annale else "description"] = presentation

        # Filières
        publics, origine_publics = valeur_depot("publics", *sources)
        publics = publics if isinstance(publics, list) else ([publics] if publics else [])
        inconnus = [p for p in publics if p not in cat.publics]
        publics = [p for p in dict.fromkeys(publics) if p in cat.publics]
        if inconnus:
            notes.append(f"filière inconnue ignorée ({origine_publics}) : " + ", ".join(map(str, inconnus)))
        if publics:
            fiche["publics"] = publics
        else:
            a_completer.append("filières (publiée sans filière)")

        # Thème : fiche intégrée, formulaire, puis déduction par mots-clés, puis Réglages.
        theme, origine_theme = valeur_depot("theme", ("fiche intégrée", bloc), ("formulaire", formulaire))
        if theme and theme not in cat.themes:
            notes.append(f"thème inconnu ignoré ({origine_theme}) : {theme}")
            theme = None
        if not theme:
            theme = cat.theme_deduit(titre, presentation, titres_parties)
            if theme:
                a_completer.append(f"thème proposé automatiquement « {theme} » : à vérifier")
            else:
                defaut = cat.defauts.get("theme") if isinstance(cat.defauts, dict) else None
                theme = defaut if defaut in cat.themes else None
                if theme:
                    a_completer.append(f"thème par défaut « {theme} » (aucun mot-clé reconnu) : à vérifier")
                else:
                    a_completer.append("thème")
        if theme:
            fiche["theme"] = theme

        # Notions : celles de la fiche intégrée (identifiants connus), sinon rapprochées du texte.
        notions, proposees = self.notions(bloc.get("notions"), [
            {"id": str(n.get("id") or "").strip(), "nom": str(n.get("nom") or "").strip()}
            for n in bloc.get("notions_proposees") or [] if isinstance(n, dict)], notes)
        if not notions and not bloc.get("notions"):
            notions = cat.notions_deduites(titre, presentation, *titres_parties)
            if notions:
                a_completer.append("notions proposées automatiquement (" + ", ".join(notions) + ") : à vérifier")
        if notions:
            fiche["notions"] = notions
        if proposees:
            fiche["notions_proposees"] = proposees

        if duree:
            fiche["duree_min"] = duree
        if not annale and bloc.get("niveau") in (1, 2, 3):
            fiche["niveau"] = bloc["niveau"]
        if not annale:
            fiche["type"] = "exercice"

        # Origine (annale), source
        if annale and isinstance(bloc.get("origine"), dict):
            origine = {k: bloc["origine"][k] for k in ("diplome", "epreuve", "session") if bloc["origine"].get(k)}
            if origine:
                fiche["origine"] = origine
        if annale:
            fiche["afficher_origine"] = False
        source, origine_source = valeur_depot("source", *sources)
        source = source if isinstance(source, dict) else {}
        source = {k: espaces(source.get(k) or "") for k in ("editeur", "url", "licence", "reference_autorisation")
                  if espaces(source.get(k) or "")}
        if source:
            fiche["source"] = source
            if origine_source != "fiche intégrée":
                notes.append(f"source : {origine_source} ({source.get('editeur', '?')}, {source.get('licence', '?')})")
        if annale and controle_autonome.controler_source(source, "dépôt"):
            a_completer.append("source à régulariser (publiée sans ligne de crédit)")

        for champ in ("requetes", "pistes_image"):
            valeurs = [espaces(x) for x in bloc.get(champ) or [] if isinstance(x, str) and espaces(x)]
            if valeurs:
                fiche[champ] = valeurs
        fiche["statut"] = "brouillon"
        if annale:
            fiche["mis_a_jour"] = self.date
        # Collection d'un exercice : fiche intégrée, formulaire, Réglages, sinon « exercices ».
        collection, _ = valeur_depot("collection", *sources)
        collection = str(collection or "").strip()
        if not IDENTIFIANT.match(collection):
            if collection:
                notes.append(f"collection invalide « {collection} » : « {DEFAUTS['collection']} »")
            collection = DEFAUTS["collection"]
        fiche["_collection"] = collection
        return fiche, explicite

    def collection(self, nom, fiche, notes):
        """Collection d'un exercice, créée si elle n'existe pas (collection.json minimal : la construction la publie)."""
        dossier = self.racine / "contenus" / nom
        if (dossier / "collection.json").is_file():
            return
        donnees = {"titre": nom.replace("-", " ").capitalize(), "theme": fiche.get("theme") or self.catalogue.themes[0]}
        if fiche.get("publics"):
            donnees["publics"] = fiche["publics"]
        donnees["description"] = "Exercices corrigés et interactifs de sciences industrielles, déposés depuis le projet " \
                                 "Claude « Exercices interactifs »."
        dossier.mkdir(parents=True, exist_ok=True)
        (dossier / "collection.json").write_text(json.dumps(donnees, ensure_ascii=False, indent=2) + "\n",
                                                 encoding="utf-8")
        self.modifies.add(self.rel(dossier / "collection.json"))
        self.catalogue.collections = sorted({*self.catalogue.collections, nom})
        self.collections_creees.append(nom)
        notes.append(f"collection « {nom} » créée")

    def cible_depot(self, ident):
        """medias/depots/<id>.html ; un fichier déjà cité par une fiche n'est jamais écrasé."""
        cites = self.catalogue.fichiers_cites()
        cible, n = f"{DOSSIER_DEPOTS}/{ident}.html", 2
        while cible in cites or (self.racine / cible).exists():
            cible, n = f"{DOSSIER_DEPOTS}/{ident}-{n}.html", n + 1
        return cible

    def nouvelle_version(self, fichier, existante, ident, notes):
        cible = f"{DOSSIER_A_RELIRE}/{ident}.html"
        remplacee = (self.racine / cible).is_file()
        (self.racine / cible).parent.mkdir(parents=True, exist_ok=True)
        shutil.move(str(fichier), str(self.racine / cible))
        donnees = json.loads(existante.read_text(encoding="utf-8"))
        donnees["nouvelle_version"] = {"fichier": "/" + cible, "deposee_le": self.date}
        donnees.pop("valider_nouvelle_version", None)
        self.ecrire_fiche(existante, donnees)
        self.modifies |= {self.rel(fichier), cible}
        self.nouvelles.append({"fiche": self.rel(existante), "titre": donnees.get("titre") or ident, "fichier": cible,
                               "remplacee": remplacee, "notes": notes})

    def notions(self, valeurs, proposees, notes):
        connues, autres = [], list(proposees)
        for n in valeurs if isinstance(valeurs, list) else []:
            n = str(n).strip()
            if n in self.catalogue.notions:
                connues.append(n)
            elif n and not any(p.get("id") == n for p in autres):
                autres.append({"id": n, "nom": n})
        if autres:
            notes.append("notions proposées (non créées) : " + ", ".join(p.get("nom") or p.get("id") for p in autres))
        return list(dict.fromkeys(connues)), autres

    # --- « Déjà relus et testés » ---

    def publier_relus(self):
        """Case « Déjà relus et testés » cochée dans le dépôt : « relu » pour chaque fiche dont le fichier passe le
        contrôle 20/20 (deux modes, sans erreur JavaScript) ; sinon la fiche reste en brouillon, avec un avertissement.
        Un exercice qui n'est pas bâti sur le gabarit interactif n'a pas de 20/20 : ses contrôles techniques suffisent."""
        candidates = [c for c in self.creees if c["relire"]]
        if not candidates:
            return
        a_verifier = [c for c in candidates if c["gabarit"] or c["type"] == "annale"]
        resultats, panne = {}, None
        if a_verifier:
            try:
                with tempfile.TemporaryDirectory() as dossier:
                    sortie = Path(dossier) / "verifications.json"
                    r = subprocess.run(["node", str(DEPOT / "outils" / "verifier-annales.js"), "--racine", str(self.racine),
                                        "--sortie", str(sortie), "--fichiers", *(c["fichier"] for c in a_verifier)],
                                       capture_output=True, text=True, timeout=900)
                    if r.returncode != 0 or not sortie.is_file():
                        raise RuntimeError((r.stderr or r.stdout).strip().splitlines()[-1:] or ["sans message"])
                    resultats = json.loads(sortie.read_text(encoding="utf-8")).get("resultats", {})
            except (OSError, ValueError, RuntimeError, subprocess.SubprocessError) as erreur:
                panne = str(erreur)
        for c in candidates:
            if c in a_verifier:
                resultat = resultats.get(c["fichier"])
                if panne or not resultat:
                    c["notes"].append("**Attention** : « déjà relus » coché, mais le contrôle 20/20 n’a pas pu tourner "
                                      f"({panne or 'aucun résultat'}) : la fiche reste en brouillon")
                    continue
                if not resultat.get("ok"):
                    c["notes"].append("**Attention** : « déjà relus » coché, mais une copie entièrement juste n’obtient "
                                      "pas 20/20 (" + " ; ".join(resultat.get("erreurs", [])[:3]) + ") : la fiche reste "
                                      "en brouillon")
                    continue
            else:
                c["notes"].append("contrôle 20/20 sans objet (fichier hors du gabarit interactif)")
            donnees = json.loads(c["chemin"].read_text(encoding="utf-8"))
            donnees["statut"] = "relu"
            self.ecrire_fiche(c["chemin"], donnees)
            c["statut"] = "relu"

    # --- écriture ---

    def ecrire_fiche(self, chemin, donnees):
        chemin.parent.mkdir(parents=True, exist_ok=True)
        chemin.write_text(json.dumps(donnees, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        self.modifies.add(self.rel(chemin))
        self.fiches_a_aligner.add(chemin)

    def aligner(self):
        """Format du back-office (clés dans l'ordre de admin/config.yml…), pour qu'un enregistrement ne change rien."""
        if self.fiches_a_aligner:
            subprocess.run(["node", str(DEPOT / "outils" / "format-donnees.js"), "--fiches",
                            *map(str, sorted(self.fiches_a_aligner))], check=True)

    def message(self):
        morceaux = []
        if self.creees:
            en_ligne = sum(1 for c in self.creees if c["statut"] == "relu")
            texte = pluriel(len(self.creees), "fiche créée", "fiches créées")
            if en_ligne == len(self.creees):
                texte += " (en ligne)" if en_ligne == 1 else " (toutes en ligne)"
            elif en_ligne:
                texte += f" ({en_ligne} en ligne, {len(self.creees) - en_ligne} en brouillon)"
            else:
                texte += " en brouillon"
            morceaux.append(texte)
        if self.nouvelles:
            morceaux.append(pluriel(len(self.nouvelles), "nouvelle version", "nouvelles versions") + " à relire")
        if self.reimportees:
            morceaux.insert(0, pluriel(len(self.reimportees), "fiche réimportée", "fiches réimportées"))
        validees = [v for v in self.validees if v["message"].startswith("nouvelle version validée")]
        if validees:
            morceaux.append(pluriel(len(validees), "nouvelle version validée", "nouvelles versions validées"))
        return "Import : " + ", ".join(morceaux) if morceaux else ("Import : dépôt rapide vidé" if self.modifies else "")

    def rapport(self):
        """Rapport Markdown, repris dans le résumé de publication."""
        if not (self.creees or self.nouvelles or self.validees or self.refuses):
            return ""
        lignes = ["## Import de cette publication", ""]
        for r in self.reimportees:
            lignes.append(f"- Fiche réimportée selon les règles du dépôt rapide : `{r['fiche']}` supprimée, fichier "
                          f"`{r['fichier']}` importé de nouveau (filières gardées).")
        for c in self.creees:
            etat = "en ligne (« Relu »)" if c["statut"] == "relu" else "en brouillon"
            lignes.append(f"- Fiche créée {etat} : `{c['fiche']}` (« {c['titre']} »), fichier `{c['fichier']}`, "
                          + ("fiche intégrée lue." if c["bloc"] else "sans fiche intégrée."))
            if c["a_completer"]:
                lignes.append("  - À compléter dans /admin/ : " + " ; ".join(c["a_completer"]) + ".")
            lignes += [f"  - {n}." for n in c["notes"]]
        for n in self.nouvelles:
            lignes.append(f"- Nouvelle version à relire pour `{n['fiche']}` (« {n['titre']} ») : `{n['fichier']}`"
                          + (" (remplace une version précédente non validée)." if n["remplacee"] else "."))
            lignes += [f"  - {note}." for note in n["notes"]]
        for v in self.validees:
            lignes.append(f"- `{v['fiche']}` : {v['message']}.")
        for r in self.refuses:
            lignes.append(f"- Fichier refusé, laissé dans `{DOSSIER_IMPORT}/` : `{r['fichier']}`.")
            lignes += [f"  - {p}" for p in r["problemes"][:8]]
        return "\n".join(lignes) + "\n"


def git(racine, *arguments, verifier=True):
    return subprocess.run(["git", *arguments], cwd=racine, check=verifier, capture_output=True, text=True)


def commiter(racine, message, chemins):
    """Un seul commit pour tout l'import, poussé sur main ; en cas de course avec un autre envoi, le commit est rejoué
    sur la nouvelle tête. Échec définitif : l'import est abandonné (les fichiers restent dans medias/import/ et seront
    importés à la publication suivante)."""
    git(racine, "add", "-A", "--", *sorted(chemins))
    nom, courriel = AUTEUR
    git(racine, "-c", f"user.name={nom}", "-c", f"user.email={courriel}", "commit", "-q", "-m", message)
    for essai in range(4):
        if git(racine, "push", "origin", "HEAD:main", verifier=False).returncode == 0:
            print(f"Commit poussé sur main : « {message} ».")
            return True
        if git(racine, "pull", "--rebase", "-q", "origin", "main", verifier=False).returncode != 0:
            git(racine, "rebase", "--abort", verifier=False)
            break
    print("Attention : l’import n’a pas pu être poussé sur main ; il est abandonné et sera refait à la publication "
          "suivante.", file=sys.stderr)
    git(racine, "fetch", "-q", "origin", "main", verifier=False)
    git(racine, "reset", "-q", "--hard", "origin/main", verifier=False)
    return False


def main(arguments=None):
    analyseur = argparse.ArgumentParser(description="Importe les fichiers HTML déposés dans medias/import/.")
    analyseur.add_argument("--racine", type=Path, default=DEPOT, help="dépôt à traiter (par défaut : ce dépôt)")
    analyseur.add_argument("--rapport", type=Path, default=None, help="fichier Markdown où écrire le rapport")
    analyseur.add_argument("--commit", action="store_true", help="un commit pour tout l'import, poussé sur main")
    analyseur.add_argument("--date", default=None, help="date des fiches (AAAA-MM-JJ), par défaut aujourd'hui")
    analyseur.add_argument("--reimporter", nargs="+", default=[], metavar="FICHE",
                           help="fiches à réimporter selon les règles actuelles (chemins relatifs au dépôt)")
    options = analyseur.parse_args(arguments)
    racine = options.racine.resolve()
    importeur = Importeur(racine, options.date or datetime.date.today().isoformat())
    for fiche in options.reimporter:
        importeur.reimporter(fiche)
    if options.reimporter:
        # Les identifiants libérés par les fiches supprimées redeviennent disponibles.
        importeur.catalogue = Catalogue(racine)
        importeur.pris = importeur.catalogue.identifiants_pris()
    importeur.valider_nouvelles_versions()
    importeur.importer()
    importeur.aligner()
    rapport = importeur.rapport()
    print(rapport or "Import : aucun fichier déposé, aucune nouvelle version à valider.")
    if options.rapport:
        options.rapport.parent.mkdir(parents=True, exist_ok=True)
        options.rapport.write_text(rapport, encoding="utf-8")
    message = importeur.message()
    if options.commit and message and importeur.modifies:
        commiter(racine, message, importeur.modifies)
    return 0


if __name__ == "__main__":
    sys.exit(main())
