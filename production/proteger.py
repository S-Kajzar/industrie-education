#!/usr/bin/env python3
"""Protection d'un exercice ou d'une annale du gabarit interactif — production/proteger.py (gabarit v2).

Dernière étape de la production, dans le projet Claude « Exercices interactifs » : le fichier écrit « en clair »
(correcteurs dans window.__QCFG__, corrections dans la page) devient un fichier v2 PROTÉGÉ, où les réponses sont
illisibles à l'inspection (F12, Ctrl+U, console) avant que l'élève ait validé la question (entraînement) ou remis sa
copie (examen). C'est un encodage, pas un chiffrement : la correction se fait dans le navigateur, et la clé est dans
le fichier. Réponses « illisibles à l'inspection, pas inviolables ».

Ce qui passe dans la charge encodée (<script type="application/json" id="charge-industrie-education">) :
  - le correcteur de chaque question (valeur, tolérances, unités, mots-clés attendus et interdits, références,
    ensembles, oui/non, Chasles) et son bloc .q-expl (réponse attendue, démarche, message d'unité, images) ;
  - pour chaque groupe FAST, les correcteurs de ses cases et son bloc de correction ;
  - pour chaque tracé, son bloc de correction, les libellés de sa grille d'auto-évaluation, et le dessin de
    correction de son fond (fonction « correction » de DECOR), qui sert aussi à l'image imprimée ;
  - les critères recopiés dans __SKCFG__ et les commentaires HTML du corps de la page sont supprimés.
Restent en clair : libellés, parties, barème, dépendances, fonds et annotations des tracés.

Encodage (même spécification dans le moteur du gabarit et dans outils/charge-annale.js) : pour chaque élément, le
JSON (UTF-8) est combiné par XOR à un flux mulberry32 amorcé par FNV-1a 32 bits de « clé:préfixe:identifiant », puis
écrit en base64. La clé (16 octets aléatoires, en hexadécimal) est propre au fichier.

Moteur : un fichier bâti sur le gabarit v1 est mis à niveau (moteur, Grading et style du gabarit v2, pris dans
gabarit-exercice-interactif.html, à côté de cet outil ; les parties propres au sujet, DECOR, DR_NAMES et
CONSEIL_MIN, sont gardées). Un moteur modifié à la main n'est pas reconnu : l'outil refuse.

Usage :
    python3 proteger.py brut.html final.html                    # protège (et met à niveau un fichier v1)
    python3 proteger.py brut.html final.html --fiche fiche.json # ajoute ou remplace la fiche intégrée
    python3 proteger.py --verifier fichier.html                 # dit si le fichier est protégé (code 0) ou non (1)
Un fichier déjà protégé est signalé et recopié tel quel (seule la fiche intégrée peut alors être remplacée).
Bibliothèque standard de Python 3 seulement.
"""

import argparse
import base64
import hashlib
import json
import re
import secrets
import sys
from html.parser import HTMLParser
from pathlib import Path

ICI = Path(__file__).resolve().parent
GABARIT = ICI / "gabarit-exercice-interactif.html"
ID_CHARGE = "charge-industrie-education"
ID_FICHE = "fiche-industrie-education"
TAILLE_MAX = 5 * 1024 * 1024

# Empreintes des moteurs reconnus (Grading + moteur applicatif, hors parties propres au sujet, sans commentaires).
# Celle de la v2 est vérifiée par les tests du dépôt contre production/gabarit-exercice-interactif.html.
MOTEURS = {
    "v1": "3d442494ec6a982d3bf52f5e8e6a54f70bf458f99dd11811eca8ba9686b22498",
    "v2": "2dbcaba3c40cb17f7a5ffcead398a0b34c2a781667047088fba5ece1ec55342c",
    # moteur v2 du 14/12 au 19/12/2026 (tirets longs « — » dans les libellés) : accepté tel quel
    "v2-b": "881fea940c0c7c3bb49e2838a0f9865388f5b352edb681556606f3983cceed0f",
    # moteur v2 d'avant le 14/12/2026 (points non arrondis, rail non défilable) : accepté tel quel
    "v2-a": "9f4cfbcc3c97c99775781fdc193bc10f05509737a8ac6dd8b6d0a10d13ec1c46",
}
STYLES = {
    "v1": "fd1ad8c6ba113cb85b2933444ee3ff8a7ae8c2ae848ba74260539bbcb50d570e",
    "v2": "000cc84cd8d2188f9200c24aa878cd2b00fe8c371a19c583122436d67b4d3cc7",
    # v2 du 14/12/2026 avant le rail défilable : style remplacé par celui du gabarit
    "v2-4": "c26412b2bd57a6e0879e7094322c4323da949f0573019832a7449871302a9335",
    # v2 du 13/12/2026 avant le centrage sur grand écran (panneau ouvert) : style remplacé par celui du gabarit
    "v2-3": "f8f5ae9295b6b753b335e44e7535d4f3a5aa7d165cc5b39d7a2c3d7729c7ebf7",
    # v2 du 11/12/2026 avant le thème sombre : style remplacé par celui du gabarit, repère « ie-theme » ajouté
    "v2-2": "f07d4af279bc58cd38dacfdfda81a7d1286e0520fba452a37d20a6ebdcf91df3",
    # v2 du 10/12/2026 avant le centrage des images : style remplacé par celui du gabarit
    "v2-1": "969f5b8f32f8443908a9e0c03b25d9c6a9fc56aaaf6fc9e16c9f8d0749824fdc",
    # v2 d'avant le 10/12/2026 (textes limités en largeur, figures étirées) : style remplacé par celui du gabarit
    "v2-0": "896803a514e4f44be0dc0ff49fb0609ec6678834229eba35d217f55c6b0eec67",
}
M32 = 0xFFFFFFFF
# Thème sombre (11/12/2026) : repère <meta name="ie-theme"> et script qui lit le réglage du site, avant le <style>.
REPERE_THEME_DEBUT = "<!-- Thème sombre : ce fichier suit le réglage du site"
RE_REPERE_THEME = re.compile(r'<meta\s+name="ie-theme"')


class ErreurProtection(Exception):
    """Fichier refusé : le message dit pourquoi et quoi faire."""


# ---------------------------------------------------------------------------------------------------------------
# Encodage

def graine(texte):
    """FNV-1a 32 bits sur l'UTF-8 du texte."""
    h = 0x811C9DC5
    for o in texte.encode("utf-8"):
        h ^= o
        h = (h * 0x01000193) & M32
    return h


def flux(a):
    """mulberry32 : un entier de 32 bits par tour, identique à l'implémentation JavaScript du moteur."""
    while True:
        a = (a + 0x6D2B79F5) & M32
        x = ((a ^ (a >> 15)) * (1 | a)) & M32
        x = ((x + (((x ^ (x >> 7)) * (61 | x)) & M32)) & M32) ^ x
        yield (x ^ (x >> 14)) & M32


def xor(cle, ident, octets):
    g = flux(graine(f"{cle}:{ident}"))
    sortie, r = bytearray(len(octets)), 0
    for i, o in enumerate(octets):
        if i % 4 == 0:
            r = next(g)
        sortie[i] = o ^ ((r >> (8 * (i % 4))) & 255)
    return bytes(sortie)


def encoder(cle, ident, valeur):
    octets = json.dumps(valeur, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    return base64.b64encode(xor(cle, ident, octets)).decode("ascii")


def decoder(cle, ident, b64):
    return json.loads(xor(cle, ident, base64.b64decode(b64)).decode("utf-8"))


# ---------------------------------------------------------------------------------------------------------------
# Lecture du JavaScript : accolades, objets littéraux

def sauter_chaine(texte, i):
    """texte[i] ouvre une chaîne (' " `) : renvoie l'indice qui suit sa fermeture."""
    q, i = texte[i], i + 1
    while i < len(texte):
        if texte[i] == "\\":
            i += 2
            continue
        if texte[i] == q:
            return i + 1
        i += 1
    return i


def sauter_commentaire(texte, i):
    if texte.startswith("//", i):
        j = texte.find("\n", i)
        return len(texte) if j < 0 else j
    if texte.startswith("/*", i):
        j = texte.find("*/", i + 2)
        return len(texte) if j < 0 else j + 2
    return i


def fin_accolade(texte, i):
    """texte[i] == '{' : renvoie l'indice qui suit l'accolade fermante correspondante."""
    profondeur = 0
    while i < len(texte):
        c = texte[i]
        if c in "'\"`":
            i = sauter_chaine(texte, i)
            continue
        j = sauter_commentaire(texte, i)
        if j != i:
            i = j
            continue
        if c == "{":
            profondeur += 1
        elif c == "}":
            profondeur -= 1
            if profondeur == 0:
                return i + 1
        i += 1
    raise ErreurProtection("accolade non fermée dans le moteur : fichier abîmé ?")


def bloc_var(texte, nom):
    """(début, fin) de « var NOM = { … }; » dans le moteur, ou None."""
    m = re.search(r"var\s+" + re.escape(nom) + r"\s*=\s*\{", texte)
    if not m:
        return None
    fin = fin_accolade(texte, m.end() - 1)
    while fin < len(texte) and texte[fin] in " \t":
        fin += 1
    if fin < len(texte) and texte[fin] == ";":
        fin += 1
    return m.start(), fin


CLE_OBJET = re.compile(r"""(?:"([^"]+)"|'([^']+)'|([A-Za-z_$][\w$]*))\s*:\s*""")


def entrees_objet(texte, ouverture):
    """Entrées « clé: { … } » d'un objet littéral (texte[ouverture] == '{') : [(clé, début, fin)]."""
    fin, i, entrees = fin_accolade(texte, ouverture), ouverture + 1, []
    while i < fin - 1:
        c = texte[i]
        if c.isspace() or c == ",":
            i += 1
            continue
        j = sauter_commentaire(texte, i)
        if j != i:
            i = j
            continue
        m = CLE_OBJET.match(texte, i)
        if not m:
            i += 1
            continue
        cle, j = m.group(1) or m.group(2) or m.group(3), m.end()
        if texte[j] == "{":
            k = fin_accolade(texte, j)
            entrees.append((cle, j, k))
            i = k
            continue
        # autre valeur : jusqu'à la virgule de même niveau
        profondeur = 0
        while j < fin - 1:
            c = texte[j]
            if c in "'\"`":
                j = sauter_chaine(texte, j)
                continue
            if c in "([{":
                profondeur += 1
            elif c in ")]}":
                profondeur -= 1
            elif c == "," and profondeur == 0:
                break
            j += 1
        i = j
    return entrees


# ---------------------------------------------------------------------------------------------------------------
# Découpage du fichier

SCRIPT = re.compile(r"<script(\s[^>]*)?>(.*?)</script>", re.S | re.I)


def scripts(texte):
    return [{"debut": m.start(), "fin": m.end(), "attrs": m.group(1) or "", "contenu": m.group(2),
             "debut_contenu": m.start(2), "fin_contenu": m.end(2)} for m in SCRIPT.finditer(texte)]


def script_par_id(texte, ident):
    for s in scripts(texte):
        if re.search(r"""\bid\s*=\s*["']""" + re.escape(ident) + r"""["']""", s["attrs"]):
            return s
    return None


def parties(texte):
    """Style, configuration, Grading et moteur applicatif du fichier."""
    tout = scripts(texte)
    config = next((s for s in tout if "window.__QCFG__" in s["contenu"] and "window.__PARTS__" in s["contenu"]), None)
    grading = next((s for s in tout if "/*GRADING-START*/" in s["contenu"]), None)
    moteur = next((s for s in tout if "var DECOR" in s["contenu"] and "function Sketch" in s["contenu"]), None)
    style = bloc_style(texte)
    if not (config and grading and moteur and style):
        raise ErreurProtection(
            "ce fichier n'est pas bâti sur le gabarit interactif (configuration, moteur Grading ou moteur applicatif "
            "introuvables) : repartir de production/gabarit-exercice-interactif.html.")
    return {"config": config, "grading": grading, "moteur": moteur, "style": style}


def bloc_style(texte):
    """Le vrai bloc <style> : l'en-tête du gabarit cite « <style> » dans un commentaire HTML, et le moteur en
    écrit un dans une chaîne JavaScript (impression d'un document réponse)."""
    i = 0
    while True:
        i = texte.find("<style>", i)
        if i < 0:
            return None
        commentaire, script = texte.rfind("<!--", 0, i), texte.rfind("<script", 0, i)
        dans_commentaire = commentaire >= 0 and texte.find("-->", commentaire) > i
        dans_script = script >= 0 and texte.find("</script>", script) > i
        if not (dans_commentaire or dans_script):
            return re.compile(r"<style>(.*?)</style>", re.S).match(texte, i)
        i += len("<style>")


def normaliser_moteur(grading, moteur):
    for nom in ("DECOR", "DR_NAMES"):
        bloc = bloc_var(moteur, nom)
        if bloc:
            moteur = moteur[:bloc[0]] + f"var {nom} = …;" + moteur[bloc[1]:]
    moteur = re.sub(r"var CONSEIL_MIN = \d+;", "var CONSEIL_MIN = …;", moteur)
    tout = re.sub(r"/\*.*?\*/", " ", grading + "\n" + moteur, flags=re.S)
    return hashlib.sha256(re.sub(r"\s+", " ", tout).strip().encode("utf-8")).hexdigest()


def empreinte_style(style):
    return hashlib.sha256(re.sub(r"\s+", " ", style).strip().encode("utf-8")).hexdigest()


def version_moteur(texte):
    p = parties(texte)
    empreinte = normaliser_moteur(p["grading"]["contenu"], p["moteur"]["contenu"])
    return next((v for v, e in MOTEURS.items() if e == empreinte), None), empreinte


# ---------------------------------------------------------------------------------------------------------------
# Arbre HTML avec positions

VIDES = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}


class Arbre(HTMLParser):
    def __init__(self, texte):
        super().__init__(convert_charrefs=False)
        self.texte = texte
        self.lignes = [0]
        i = texte.find("\n")
        while i >= 0:
            self.lignes.append(i + 1)
            i = texte.find("\n", i + 1)
        self.pile, self.elements = [], []
        self.feed(texte)
        self.close()
        for el in self.pile:
            el["debut_ferm"] = el["fin"] = len(texte)

    def position(self):
        ligne, colonne = self.getpos()
        return self.lignes[ligne - 1] + colonne

    def handle_starttag(self, balise, attributs):
        debut = self.position()
        fin_ouv = debut + len(self.get_starttag_text())
        el = {"balise": balise, "attrs": {k: (v or "") for k, v in attributs}, "debut": debut, "fin_ouv": fin_ouv,
              "debut_ferm": fin_ouv, "fin": fin_ouv}
        el["classes"] = set(el["attrs"].get("class", "").split())
        self.elements.append(el)
        if balise not in VIDES:
            self.pile.append(el)

    def handle_startendtag(self, balise, attributs):
        self.handle_starttag(balise, attributs)
        if balise not in VIDES and self.pile and self.pile[-1]["balise"] == balise:
            self.pile.pop()

    def handle_endtag(self, balise):
        debut = self.position()
        fin = self.texte.index(">", debut) + 1
        for i in range(len(self.pile) - 1, -1, -1):
            if self.pile[i]["balise"] == balise:
                for el in self.pile[i + 1:]:
                    el["debut_ferm"] = el["fin"] = debut
                self.pile[i]["debut_ferm"], self.pile[i]["fin"] = debut, fin
                del self.pile[i:]
                return

    def dans(self, parent, test):
        return [e for e in self.elements if parent["fin_ouv"] <= e["debut"] and e["fin"] <= parent["debut_ferm"] and test(e)]


def avec_attribut(balise_ouvrante, attribut):
    """Ajoute un attribut booléen à une balise ouvrante (texte brut), s'il n'y est pas."""
    if re.search(r"\s" + re.escape(attribut) + r"(\s|=|>|/)", balise_ouvrante):
        return balise_ouvrante
    return balise_ouvrante[:-1].rstrip("/").rstrip() + f" {attribut}>"


# ---------------------------------------------------------------------------------------------------------------
# Mise à niveau, fiche intégrée, protection

def mettre_a_niveau(texte, gabarit=GABARIT):
    """Moteur v1 → moteur v2 du gabarit (Grading, moteur applicatif, style), en gardant DECOR, DR_NAMES et
    CONSEIL_MIN du sujet."""
    if not gabarit.is_file():
        raise ErreurProtection(f"gabarit v2 introuvable ({gabarit}) : placez gabarit-exercice-interactif.html à côté "
                               "de proteger.py pour mettre à niveau un fichier v1.")
    modele = gabarit.read_text(encoding="utf-8")
    p, g = parties(texte), parties(modele)
    nouveau = g["moteur"]["contenu"]
    for nom in ("DR_NAMES", "DECOR"):
        ancien_bloc, bloc_v2 = bloc_var(p["moteur"]["contenu"], nom), bloc_var(nouveau, nom)
        if ancien_bloc and bloc_v2:
            nouveau = nouveau[:bloc_v2[0]] + p["moteur"]["contenu"][ancien_bloc[0]:ancien_bloc[1]] + nouveau[bloc_v2[1]:]
    conseil = re.search(r"var CONSEIL_MIN = \d+;", p["moteur"]["contenu"])
    if conseil:
        nouveau = re.sub(r"var CONSEIL_MIN = \d+;", conseil.group(0), nouveau, count=1)
    remplacements = [(p["moteur"]["debut_contenu"], p["moteur"]["fin_contenu"], nouveau),
                     (p["grading"]["debut_contenu"], p["grading"]["fin_contenu"], g["grading"]["contenu"])]
    notes = []
    style_v = next((v for v, e in STYLES.items() if e == empreinte_style(p["style"].group(1))), None)
    if style_v in ("v1", "v2-0", "v2-1", "v2-2", "v2-3", "v2-4"):
        remplacements.append((p["style"].start(1), p["style"].end(1), g["style"].group(1)))
        # Le style du gabarit porte le thème sombre (11/12/2026) : le fichier reçoit aussi le repère et le script qui
        # lisent le réglage du site (clé « ie-theme »), placés juste avant le bloc <style>.
        if not RE_REPERE_THEME.search(texte):
            debut_theme = modele.find(REPERE_THEME_DEBUT)
            fin_theme = g["style"].start(0)
            if debut_theme >= 0:
                remplacements.append((p["style"].start(0), p["style"].start(0), modele[debut_theme:fin_theme]))
    elif style_v is None:
        notes.append("style modifié à la main : conservé tel quel (non mis à niveau)")
    for debut, fin, remplacement in sorted(remplacements, reverse=True):
        texte = texte[:debut] + remplacement + texte[fin:]
    return texte, notes


CHAMPS_FICHE = ("titre", "presentation", "publics", "theme", "notions", "notions_proposees", "duree_min", "niveau",
                "origine", "source", "requetes", "pistes_image", "collection")


def bloc_fiche(chemin):
    """Fiche intégrée (format 1, production/FICHE-INTEGREE.md) tirée d'une fiche du site (annales/<id>.json ou
    contenus/<collection>/<id>/contenu.json)."""
    fiche = json.loads(Path(chemin).read_text(encoding="utf-8"))
    if not isinstance(fiche, dict) or not fiche.get("id"):
        raise ErreurProtection(f"{chemin} : fiche du site invalide (objet JSON avec un « id » attendu).")
    annale = "annales" in Path(chemin).resolve().parts or fiche.get("type") in (None, "annale")
    bloc = {"format": 1, "type": "annale" if annale else "exercice", "id": fiche["id"]}
    if not annale and not fiche.get("presentation") and fiche.get("description"):
        fiche = {**fiche, "presentation": fiche["description"]}
    for champ in CHAMPS_FICHE:
        if champ in fiche and fiche[champ] not in (None, "", [], {}):
            bloc[champ] = fiche[champ]
    texte = json.dumps(bloc, ensure_ascii=False, indent=2).replace("</", "<\\/")
    return f'<script type="application/json" id="{ID_FICHE}">{texte}</script>'


def poser_fiche(texte, chemin):
    nouveau = bloc_fiche(chemin)
    existant = script_par_id(texte, ID_FICHE)
    if existant:
        return texte[:existant["debut"]] + nouveau + texte[existant["fin"]:]
    i = texte.lower().find("</head>")
    if i < 0:
        raise ErreurProtection("balise </head> introuvable : impossible de placer la fiche intégrée.")
    return texte[:i] + nouveau + "\n" + texte[i:]


def valeur_js(contenu, nom):
    """(valeur, début, fin) de « window.NOM = <JSON> » dans le script de configuration."""
    m = re.search(r"window\." + re.escape(nom) + r"\s*=\s*", contenu)
    if not m:
        raise ErreurProtection(f"window.{nom} introuvable dans la configuration du sujet.")
    try:
        valeur, fin = json.JSONDecoder().raw_decode(contenu, m.end())
    except ValueError as erreur:
        raise ErreurProtection(f"window.{nom} n'est pas du JSON valide ({erreur}) : régénérer le fichier.") from None
    return valeur, m.end(), fin


def json_script(valeur):
    return json.dumps(valeur, ensure_ascii=False).replace("</", "<\\/")


def proteger_texte(texte):
    """Fichier v2 en clair → fichier v2 protégé. Renvoie (texte, compte rendu)."""
    p = parties(texte)
    config = p["config"]
    qcfg, q_debut, q_fin = valeur_js(config["contenu"], "__QCFG__")
    skcfg, s_debut, s_fin = valeur_js(config["contenu"], "__SKCFG__")
    cle = secrets.token_hex(16)
    charge = {"v": 2, "k": cle, "q": {}, "f": {}, "s": {}, "d": {}}
    edits = []
    compte = {"questions": 0, "fast": 0, "cases": 0, "traces": 0, "dessins": 0}

    arbre = Arbre(texte)
    fin_corps = config["debut"]

    def bloc_expl(el):
        expl = next(iter(arbre.dans(el, lambda e: e["balise"] == "div" and "q-expl" in e["classes"])), None)
        if not expl:
            return None
        contenu = texte[expl["fin_ouv"]:expl["debut_ferm"]]
        ouvrante = avec_attribut(avec_attribut(texte[expl["debut"]:expl["fin_ouv"]], "hidden"), "data-chiffre")
        edits.append((expl["debut"], expl["fin"], ouvrante + "</div>"))
        return contenu

    graders_vus = set()
    for el in [e for e in arbre.elements if e["debut"] < fin_corps]:
        if el["balise"] == "div" and "q" in el["classes"] and "data-q" in el["attrs"] and "fast-q" not in el["classes"]:
            ident = el["attrs"]["data-q"]
            if ident not in qcfg:
                raise ErreurProtection(f"question « {ident} » absente de __QCFG__.")
            charge["q"][ident] = encoder(cle, "q:" + ident, {"g": qcfg[ident].get("grader"), "e": bloc_expl(el)})
            graders_vus.add(ident)
            compte["questions"] += 1
        elif "fast-q" in el["classes"]:
            if not el["attrs"].get("id"):
                raise ErreurProtection("groupe FAST sans attribut id : impossible de l'associer à sa charge.")
            cases = [e["attrs"]["data-q"] for e in arbre.dans(el, lambda e: e["balise"] == "input" and "data-q" in e["attrs"])]
            manquantes = [c for c in cases if c not in qcfg]
            if manquantes:
                raise ErreurProtection(f"cases FAST absentes de __QCFG__ : {', '.join(manquantes)}.")
            charge["f"][el["attrs"]["id"]] = encoder(cle, "f:" + el["attrs"]["id"],
                                                     {"g": {c: qcfg[c].get("grader") for c in cases}, "e": bloc_expl(el)})
            graders_vus.update(cases)
            compte["fast"] += 1
            compte["cases"] += len(cases)
        elif "sketch" in el["classes"] and "data-sketch" in el["attrs"]:
            ident = el["attrs"]["data-sketch"]
            criteres, se = None, next(iter(arbre.dans(el, lambda e: e["balise"] == "div" and "selfeval" in e["classes"])), None)
            if se:
                labels = arbre.dans(se, lambda e: e["balise"] == "label" and "se-item" in e["classes"])
                criteres = "".join(texte[l["debut"]:l["fin"]] for l in labels)
                edits.extend((l["debut"], l["fin"], "") for l in labels)
                edits.append((se["debut"], se["fin_ouv"], avec_attribut(texte[se["debut"]:se["fin_ouv"]], "data-chiffre")))
            expl = next(iter(e for e in arbre.dans(el, lambda e: e["balise"] == "div" and "q-expl" in e["classes"])
                             if not se or not (se["debut"] <= e["debut"] < se["fin"])), None)
            contenu = None
            if expl:
                contenu = texte[expl["fin_ouv"]:expl["debut_ferm"]]
                ouvrante = avec_attribut(avec_attribut(texte[expl["debut"]:expl["fin_ouv"]], "hidden"), "data-chiffre")
                edits.append((expl["debut"], expl["fin"], ouvrante + "</div>"))
            charge["s"][ident] = encoder(cle, "s:" + ident, {"e": contenu, "c": criteres})
            compte["traces"] += 1

    # Questions de __QCFG__ sans élément dans la page : leur correcteur est encodé quand même.
    for ident, q in qcfg.items():
        if ident not in graders_vus and "grader" in q:
            charge["q"][ident] = encoder(cle, "q:" + ident, {"g": q["grader"], "e": None})

    # Dessins de correction des tracés (DECOR) : la fonction passe dans la charge.
    moteur = p["moteur"]
    bloc = bloc_var(moteur["contenu"], "DECOR")
    if bloc:
        ouverture = moteur["contenu"].index("{", bloc[0])
        for nom, debut, fin in entrees_objet(moteur["contenu"], ouverture):
            entree = moteur["contenu"][debut:fin]
            m = re.search(r"correction\s*:\s*function\s*\(\s*([A-Za-z_$][\w$]*)?\s*\)\s*\{", entree)
            if not m:
                continue
            corps_fin = fin_accolade(entree, m.end() - 1)
            charge["d"][nom] = encoder(cle, "d:" + nom, {"p": m.group(1) or "c", "b": entree[m.end():corps_fin - 1]})
            a = moteur["debut_contenu"] + debut + m.start()
            edits.append((a, moteur["debut_contenu"] + debut + corps_fin, 'correction: "chiffre"'))
            compte["dessins"] += 1

    # Configuration : correcteurs et critères retirés.
    q_clair = {k: {c: v for c, v in q.items() if c != "grader"} for k, q in qcfg.items()}
    s_clair = {k: {c: v for c, v in s.items() if c != "criteria"} for k, s in skcfg.items()}
    edits.append((config["debut_contenu"] + q_debut, config["debut_contenu"] + q_fin, json_script(q_clair)))
    edits.append((config["debut_contenu"] + s_debut, config["debut_contenu"] + s_fin, json_script(s_clair)))
    # Charge, juste avant la configuration.
    edits.append((config["debut"], config["debut"],
                  f'<script type="application/json" id="{ID_CHARGE}">{json_script(charge)}</script>\n'))

    for debut, fin, remplacement in sorted(edits, key=lambda e: (e[0], e[1]), reverse=True):
        texte = texte[:debut] + remplacement + texte[fin:]

    # Commentaires HTML du corps (ils peuvent porter une réponse) : supprimés.
    corps = re.search(r"<body[^>]*>", texte)
    charge_debut = texte.index(f'<script type="application/json" id="{ID_CHARGE}"')
    if corps:
        milieu = re.sub(r"<!--.*?-->\n?", "", texte[corps.end():charge_debut], flags=re.S)
        texte = texte[:corps.end()] + milieu + texte[charge_debut:]
    return texte, compte


def etat(texte):
    """« protégé », « clair » (gabarit en clair) ou « autre » (pas un fichier du gabarit)."""
    if "window.__QCFG__" not in texte:
        return "autre"
    charge = script_par_id(texte, ID_CHARGE)
    config = next((s for s in scripts(texte) if "window.__QCFG__" in s["contenu"]), None)
    graders = bool(config and re.search(r'"grader"\s*:', config["contenu"]))
    expl_pleines = any(m.group(2).strip() for m in re.finditer(r'<div class="q-expl"([^>]*)>(.*?)</div>', texte, re.S)
                       if "data-chiffre" not in m.group(1))
    return "protégé" if charge and not graders and not expl_pleines else "clair"


def taille(octets):
    return f"{octets / 1024 / 1024:.2f} Mo".replace(".", ",")


def controle_site(chemin):
    """outils/annale.py du dépôt, s'il est à portée (dans le projet Claude, il ne l'est pas)."""
    outils = ICI.parent / "outils"
    if not (outils / "annale.py").is_file():
        return None
    sys.path.insert(0, str(outils))
    import annale  # noqa: E402
    return annale.controler(chemin, str(chemin))


def main(arguments=None):
    analyseur = argparse.ArgumentParser(description="Protège un exercice ou une annale du gabarit interactif (v2).")
    analyseur.add_argument("entree", type=Path, help="fichier HTML en clair (gabarit v1 ou v2)")
    analyseur.add_argument("sortie", type=Path, nargs="?", help="fichier HTML protégé à écrire")
    analyseur.add_argument("--fiche", type=Path, help="fiche du site (JSON) : ajoute ou remplace la fiche intégrée")
    analyseur.add_argument("--verifier", action="store_true", help="dit seulement si le fichier est protégé")
    analyseur.add_argument("--gabarit", type=Path, default=GABARIT, help="gabarit v2 (mise à niveau d'un fichier v1)")
    options = analyseur.parse_args(arguments)
    try:
        texte = options.entree.read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError) as erreur:
        print(f"Fichier illisible : {options.entree} ({erreur}).", file=sys.stderr)
        return 2
    if options.verifier:
        e = etat(texte)
        print({"protégé": f"{options.entree} : protégé (gabarit v2) : réponses illisibles à l'inspection.",
               "clair": f"{options.entree} : NON protégé : réponses lisibles à l'inspection. Lancez « python3 "
                        "proteger.py brut.html final.html ».",
               "autre": f"{options.entree} : pas un fichier du gabarit interactif."}[e])
        return 0 if e == "protégé" else 1
    if not options.sortie:
        analyseur.error("indiquez le fichier à écrire (ou --verifier).")
    avant = len(texte.encode("utf-8"))
    try:
        if etat(texte) == "protégé":
            if options.fiche:
                texte = poser_fiche(texte, options.fiche)
            options.sortie.write_text(texte, encoding="utf-8")
            print(f"{options.entree} : déjà protégé, laissé tel quel" + (" (fiche intégrée remplacée)" if options.fiche
                                                                          else "") + f" → {options.sortie}.")
            return 0
        version, empreinte = version_moteur(texte)
        if version is None:
            raise ErreurProtection(
                "moteur non reconnu (modifié à la main ?) : ni le moteur v1 ni le moteur v2 du gabarit. Reprenez les deux "
                "blocs de script du gabarit (production/gabarit-exercice-interactif.html) sans les modifier, ne réécrivez "
                f"que le contenu du sujet, DECOR et DR_NAMES, puis relancez. (Empreinte : {empreinte[:12]}.)")
        notes = []
        if version == "v1":
            texte, notes = mettre_a_niveau(texte, options.gabarit)
            notes.insert(0, "moteur v1 remplacé par le moteur v2 du gabarit")
        if options.fiche:
            texte = poser_fiche(texte, options.fiche)
            notes.append(f"fiche intégrée tirée de {options.fiche}")
        texte, compte = proteger_texte(texte)
    except ErreurProtection as erreur:
        print(f"Protection refusée : {options.entree} : {erreur}", file=sys.stderr)
        return 1
    options.sortie.write_text(texte, encoding="utf-8")
    apres = len(texte.encode("utf-8"))
    print(f"Fichier protégé : {options.entree} → {options.sortie}")
    for note in notes:
        print(f"  - {note}")
    print(f"  - {compte['questions']} questions, {compte['fast']} groupe(s) FAST ({compte['cases']} cases), "
          f"{compte['traces']} tracé(s) protégés, dont {compte['dessins']} dessin(s) de correction")
    print(f"  - taille : {taille(avant)} → {taille(apres)}")
    problemes = controle_site(options.sortie)
    if problemes is None:
        print("  - contrôle du site (outils/annale.py) : non disponible ici")
    elif problemes:
        print("  - contrôle du site (outils/annale.py) : " + str(len(problemes)) + " problème(s)")
        for p in problemes[:10]:
            print(f"      {p}")
        return 1
    else:
        print("  - contrôle du site (outils/annale.py) : aucun problème")
    if apres > TAILLE_MAX:
        print(f"  - ATTENTION : plus de {taille(TAILLE_MAX)} : le site refusera ce fichier.")
        return 1
    print("  Réponses illisibles à l'inspection, pas inviolables. Relancez le contrôle 20/20 sur ce fichier.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
