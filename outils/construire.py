#!/usr/bin/env python3
"""Construction du site industrie.education.

Lit site.json, catalogue/, contenus/, annales/ et medias/ et écrit le site statique dans _site/ : les pages de
TRAME § 3, statique/ copié sous _/, les fichiers autonomes (contenus repris, annales) enveloppés sans être modifiés
(TRAME § 5 et § 11), les variantes WebP des images (TRAME § 10), sitemap.xml et robots.txt.

Le back-office (lot 1d) est Sveltia CMS, servi par le site à l'adresse /admin/ : la construction y copie le script
du paquet npm @sveltia/cms (dist/sveltia-cms.js et dist/chunks/, sans les fichiers .map), sa traduction française et
admin/config.yml, et génère admin/index.html. /admin/ est hors du site public : noindex, absent du sitemap, interdit
dans robots.txt, jamais lié.

Un thème sans contenu ni annale publiés est traité comme une filière inactive : « Bientôt » sur l'accueil, pas de
page, aucun lien vers lui. Avec --resume FICHIER, un tableau de bord éditorial (comptes seulement) est ajouté à
FICHIER, au format Markdown : c'est le récapitulatif de l'Action GitHub ($GITHUB_STEP_SUMMARY).

Organisation des fiches (les deux sont acceptées, les adresses publiques sont les mêmes) :
  - un dossier par entrée : contenus/<collection>/<id>/contenu.json (+ index.html et ressources),
    annales/<id>/annale.json (+ index.html) ;
  - une fiche à plat, créée par le back-office : contenus/<collection>/<id>.json, annales/<id>.json, avec le fichier
    HTML autonome déposé dans medias/depots/ (champ « fichier »).

Rien n'est publié au statut « brouillon ». Deux sortes d'erreurs (lot 1e) :
  - erreur de contenu, propre à une fiche (titre ou présentation manquants, source, filière, thème ou notion inconnus,
    identifiant en double, fichier autonome invalide, note différente de 20/20…) : toutes les erreurs de la fiche sont
    notées, avec le champ de /admin/ et la correction. Une fiche « relu » fautive est retenue (non publiée, signalée
    « retirée » si elle était en ligne) ; pour un brouillon, ce ne sont que des avertissements. Une fiche illisible
    (JSON invalide) est ignorée et signalée. Le reste du site se construit, sans lien vers les fiches retenues ;
  - erreur de structure ou de code (site.json, catalogue/, gabarit, paquet du back-office…) : la construction s'arrête
    et rien n'est publié.
Une image ne retient jamais sa fiche : crédit complet (saisi dans sa fiche), elle est publiée ; crédit incomplet et
case « J'accepte le risque » cochée, elle est publiée et listée « à régulariser » ; sinon, elle n'est pas publiée (le
bandeau typographique la remplace) et elle est signalée « à corriger ».

Chaque construction écrit l'état de la publication dans _site/admin/etat.json (lu par le bandeau de /admin/) et, avec
--resume, le résumé de publication, qui commence par la rubrique « À corriger ».

Usage :
    python3 outils/construire.py                        # lit le dépôt, écrit _site/
    python3 outils/construire.py --racine D --sortie S  # autre dépôt (tests), autre dossier de sortie
    python3 outils/construire.py --resume "$GITHUB_STEP_SUMMARY"   # dans l'Action : résumé de publication
    python3 outils/construire.py --verifications F      # résultats du contrôle 20/20 (outils/verifier-annales.js)
    python3 outils/construire.py --precedent F          # état de la version en ligne (fiches « retirées »)
    python3 outils/construire.py --import F             # rapport de outils/importer.py, repris dans le résumé
"""

import argparse
import base64
import datetime
import difflib
import hashlib
import html
import json
import os
import posixpath
import re
import shutil
import sys
import unicodedata
from html.parser import HTMLParser
from pathlib import Path
from xml.sax.saxutils import escape as echapper_xml

try:
    from jinja2 import Environment, FileSystemLoader, StrictUndefined, select_autoescape
except ImportError:  # pragma: no cover
    sys.exit("Jinja2 est introuvable : lancez « pip install -r requirements.txt ».")

sys.path.insert(0, str(Path(__file__).resolve().parent))
import annale as controle_autonome  # noqa: E402  (outils/annale.py)
import illustrations  # noqa: E402  (outils/illustrations.py)

DEPOT = Path(__file__).resolve().parent.parent
# Gabarits Jinja2. La variable d'environnement permet aux tests de simuler une erreur de code (gabarit cassé).
GABARITS = Path(os.environ.get("INDUSTRIE_GABARITS") or DEPOT / "gabarits")
# Mesure d'audience (lot 1i) : GoatCounter, compteur « code » de site.json. Le script d'envoi est servi par le site
# (statique/mesure.js) ; le seul hôte extérieur contacté est celui du compteur.
GOATCOUNTER_COMPTEUR = "https://{code}.goatcounter.com/count"
GOATCOUNTER_CODE = r"^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$"
# Umami Cloud (11/12/2026), en parallèle : « umami » de site.json = ID du site (UUID). Envoi par mesure.js, sans script Umami.
UMAMI_ID = r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$"
# Paquet npm du back-office (npm install). La variable d'environnement permet aux tests d'en simuler l'absence.
SVELTIA = Path(os.environ.get("INDUSTRIE_SVELTIA") or DEPOT / "node_modules" / "@sveltia" / "cms")
# Modules que Sveltia charge à la demande depuis unpkg.com et que le site sert lui-même (table d'import de
# admin/index.html) : dépendances du paquet, installées avec lui ; seuls les fichiers utiles et la licence sont copiés.
#   - translittération des noms de fichiers téléversés (accents, œ, ß…) ;
#   - lecture des métadonnées EXIF d'une image téléversée (date de prise de vue) ;
#   - Immutable.js, qui enveloppe les données d'une fiche transmises au champ « Tester le fichier » (lot 1e).
MODULES_ADMIN = {
    "@sindresorhus/transliterate": ("index.js", "replacements.js", "locale-replacements.js", "license"),
    "exifr": ("dist/lite.esm.mjs", "LICENSE"),
    "immutable": ("dist/immutable.es.js", "LICENSE"),
}

# TRAME § 3 : adresses prises par les pages du site. Les identifiants des thèmes et des publics s'y ajoutent.
NOMS_RESERVES = (
    "catalogue", "annales", "labo", "atelier", "maquettes", "methodes", "si", "sti2d", "bac-pro-mspc", "bts-ms", "mecanique",
    "energie", "numerique", "systemes", "habitat", "automatisme", "enseignants", "partenaires", "a-propos", "mentions-legales",
    "credits", "medias", "_", "admin", "classe", "compte",
)

# TRAME § 5 : types de contenu, avec leur libellé (maquette du catalogue). Les annales ont leur propre type de carte.
TYPES = {
    "cours": "Cours",
    "exercice": "Exercice",
    "activite": "Activité",
    "etude": "Étude de cas",
    "qcm": "QCM",
    "formulaire": "Formulaire",
}
TYPE_ANNALE = ("annale", "Annale")
# Lot 3a : ordre des contenus d'une collection et d'une famille : cours, formulaires, exercices et activités (par
# difficulté croissante), QCM, études de cas. Sections d'une page de famille, dans cet ordre : (identifiant, titre,
# types) ; la répartition d'une tuile compte chaque type à part : (type, singulier, pluriel).
RANG_TYPE = {"cours": 0, "formulaire": 1, "exercice": 2, "activite": 2, "qcm": 3, "etude": 4}
SECTIONS_FAMILLE = (
    # Décision de Sébastien (11/12/2026), modèle de ses sites STATIQUE et Modélisation : cours, formulaire, exercices
    # (groupés par « partie », puis « Entraînement » pour les activités et QCM), études de cas. Pas de numérotation.
    ("cours", "Cours", ("cours",)),
    ("formulaires", "Formulaire", ("formulaire",)),
    ("exercices", "Exercices", ("exercice", "activite", "qcm")),
    # 18/12/2026 (Sébastien) : section « Labo » des postes du laboratoire virtuel (« section »: « labo » dans
    # contenu.json), après les exercices.
    ("labo", "Labo", ()),
    ("etudes", "Études de cas", ("etude",)),
)
ENTRAINEMENT = ("activite", "qcm")  # sous-partie « Entraînement » de la section Exercices
REPARTITION = (("cours", "cours", "cours"), ("formulaire", "formulaire", "formulaires"),
               ("exercice", "exercice", "exercices"), ("activite", "activité", "activités"), ("qcm", "QCM", "QCM"),
               ("etude", "étude de cas", "études de cas"))
# Lot 3a : un thème est présenté par familles (page à tuiles, pages de famille, filtre du catalogue) au-delà de ce
# nombre de contenus publiés ; « autres » rassemble les collections sans famille. Décision de Sébastien (11/12/2026) :
# plus de seuil, tout thème qui a des familles est présenté par tuiles, même une famille d'une seule ressource.
SEUIL_FAMILLES = 0
FAMILLE_AUTRES = ("autres", "Autres")
NIVEAUX = (1, 2, 3)
MODES = ("repris", "natif")
STATUTS = ("brouillon", "relu")
# TRAME § 10 : licences acceptées pour une image (liste fermée).
LICENCES = {
    "domaine-public": "Domaine public",
    "cc0": "CC0 (dédiée au domaine public)",
    "oeuvre-personnelle": "Œuvre personnelle",
    "autorisation-ecrite": "Autorisation écrite",
    "pexels": "Licence Pexels",
    "unsplash": "Licence Unsplash",
    # Photos du bandeau et des vignettes de l'accueil fournies par Sébastien (décision du 11/12/2026).
    "pixabay": "Licence Pixabay",
    # Image de carte d'une annale, tirée du sujet lui-même (décision de Sébastien, 10/12/2026) : même licence que le
    # sujet ; le crédit n'est complet qu'avec l'adresse du document d'origine.
    "cc-by-nc-sa-2.0-fr": "CC BY-NC-SA 2.0 FR (sujet éduscol)",
    "etalab-2.0": "Licence ouverte Etalab 2.0 (sujet éduscol)",
    # Capture d'une maquette 3D de l'Atelier, rendue par le code libre Inkworks (décision de Sébastien, 12/12/2026).
    "mit": "Licence MIT (capture d'une maquette 3D de l'Atelier)",
}
LICENCES_SUJET = ("cc-by-nc-sa-2.0-fr", "etalab-2.0")
# Lot 1h : deux banques d'images acceptées, sous leur propre licence (usage commercial et modification permis, sans
# attribution obligatoire ; le site crédite quand même). Leur crédit n'est complet qu'avec l'adresse de la page de la
# photo, sur l'hôte de la banque (sous-domaines compris). Toute autre banque reste interdite.
BANQUES_IMAGES = {"pexels": ("Pexels", "pexels.com"), "unsplash": ("Unsplash", "unsplash.com"),
                  "pixabay": ("Pixabay", "pixabay.com")}


def adresse_de_banque(adresse, licence):
    """Vrai si « adresse » est une page de la banque de la licence (https ou http, hôte pexels.com ou
    *.pexels.com, etc.)."""
    nom_hote = BANQUES_IMAGES[licence][1]
    m = re.match(r"^https?://([^/\s?#:]+)(?::\d+)?(?:[/?#]\S*)?$", adresse or "", re.IGNORECASE)
    if not m:
        return False
    hote = m.group(1).lower().rstrip(".")
    return hote == nom_hote or hote.endswith("." + nom_hote)
# Mentions légales exigées avant l'ouverture aux moteurs (indexable: true) : champ de site.json, libellé du
# back-office (rubrique « Réglages du site »).
# Robots des assistants IA autorisés nommément dans robots.txt (décision de Sébastien du 12/12/2026).
ROBOTS_IA = ("GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "PerplexityBot",
             "Google-Extended")
MENTIONS_OBLIGATOIRES = (
    (("editeur", "nom"), "Nom de l'éditeur"),
    (("editeur", "directeur_publication"), "Directeur de la publication"),
    (("contact",), "Adresse de contact"),
)
# Éditeur non professionnel anonyme (décision de Sébastien du 11/12/2026, LCEN art. 1-1, II, ex-art. 6, III, 2) : seuls
# le nom et l'adresse de l'hébergeur sont exigés ; l'identité de l'éditeur est connue de l'hébergeur. Ne vaut plus dès
# qu'une contrepartie économique apparaît (sponsors) : repasser « editeur_anonyme » à false et remplir l'éditeur.
MENTIONS_OBLIGATOIRES_ANONYME = (
    (("hebergeur", "nom"), "Nom de l'hébergeur"),
    (("hebergeur", "adresse"), "Adresse de l'hébergeur"),
)
# Pages « à venir » (TRAME § 3 et § 6) : identifiant dans catalogue/a-venir.json = adresse de la page.
A_VENIR = ("labo", "atelier")
# Atelier (12/12/2026) : maquettes 3D animées ; section facultative dans catalogue/a-venir.json. Il remplace la
# rubrique « Maquettes » prévue (décision de Sébastien, 12/12/2026) : /maquettes/ renvoie vers /atelier/.
A_VENIR_FACULTATIFS = ("atelier",)
# DESIGN.md § 7 : les six moments du titre d'accueil ; « cours » est le titre par défaut.
MOMENTS = ("cours", "matin", "midi", "soir", "nuit", "week-end")
# Accroches de l'accueil, tapées à la place du titre du moment une visite sur deux (DESIGN.md § 7) : courtes.
ACCROCHE_MAX = 60
# Périodes des accroches : en semaine de 6 h à 18 h ; le soir, la nuit et le week-end.
PERIODES_ACCROCHE = ("journee", "soir")
A_LA_UNE_MIN, A_LA_UNE_MAX = 3, 6
ANNALES_ACCUEIL = 3
# Accueil immersif (11/12/2026, catalogue/accueil.json) : photos du bandeau, vignettes des rubriques, rangées de cartes.
SOURCES_RANGEE = ("a-la-une", "liste", "type", "recents", "annales", "a-venir", "notions", "audience", "thematiques")
CARTES_RANGEE = 8
# Rangées « audience » (Top 10, Ressources populaires ; décision de Sébastien, 11/12/2026) : vraies statistiques
# GoatCounter lues par outils/audience.py dans .cache/audience.json. Une carte n'y entre qu'à partir de
# AUDIENCE_SEUIL visites sur la période ; la rangée reste masquée sous AUDIENCE_MINIMUM cartes : jamais de faux
# classement.
AUDIENCE_SEUIL = 3
AUDIENCE_MINIMUM = 3
VIGNETTES_RUBRIQUES = (("annales", "Annales", "annales/"), ("labo", "Labo", "labo/"))

IDENTIFIANT = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
CHEMIN_IMAGE = re.compile(r"^medias/(cartes|illustrations)/[^/]+\.(jpe?g|png|webp)$", re.IGNORECASE)
CHEMIN_DEPOT = re.compile(r"^medias/depots/[^/]+\.html?$", re.IGNORECASE)
# Nouvelle version d'un fichier autonome, déposée par l'import et en attente de validation (lot 1e).
CHEMIN_A_RELIRE = re.compile(r"^medias/a-relire/[^/]+\.html?$", re.IGNORECASE)
# Dossiers des images téléversées (images orphelines) et du dépôt rapide (fichiers en attente d'import).
DOSSIERS_IMAGES = ("medias/cartes", "medias/illustrations")
DOSSIER_IMPORT = "medias/import"
EXTENSIONS_IMAGES = (".jpg", ".jpeg", ".png", ".webp")
# Longueur de la présentation d'une annale ou de la description d'un contenu (description de la page).
TEXTE_MIN, PRESENTATION_MAX = 20, 300

# Pages de service : (adresse, gabarit de texte, titre, description).
SERVICE = (
    ("a-propos/", "a-propos", "À propos",
     "industrie.education : la connaissance en sciences industrielles pour tous les élèves, sans distinction ni "
     "barrière financière. Gratuit, sans compte, sans cookie."),
    ("contact/", "contact", "Contact",
     "Écrire à industrie.education : signaler une erreur, commenter un exercice ou une annale, exprimer un besoin."),
    ("mentions-legales/", "mentions-legales", "Mentions légales",
     "Mentions légales d’industrie.education : éditeur, hébergeur, données personnelles, source et licence de "
     "chaque image et de chaque annale."),
)

# Pages de service retirées le 11/12/2026 : (ancienne adresse, nouvelle adresse, titre de la page visée). Une page de
# correspondance noindex garde chaque adresse publiée valable (CLAUDE.md : aucune URL publiée ne change).
SERVICE_RETIRES = (
    ("enseignants/", "a-propos/#partager", "À propos"),
    ("partenaires/", "a-propos/", "À propos"),
    ("credits/", "mentions-legales/#sources-et-licences", "Mentions légales"),
)



def alleger_statique(dossier):
    """Retire les commentaires des feuilles de style et des scripts copiés dans _site/_ (poids de l'accueil,
    TRAME § 8 ; correctif de l'accueil, 11/12/2026). Les sources gardent leurs commentaires. CSS : commentaires
    /* … */ et retraits ; JavaScript : seulement les lignes entières de commentaire (« // … » ou « /* … */ »), sans
    toucher au code."""
    for fichier in Path(dossier).glob("*.css"):
        texte = fichier.read_text(encoding="utf-8")
        texte = re.sub(r"/\*.*?\*/", "", texte, flags=re.S)
        texte = re.sub(r"\n\s*\n+", "\n", re.sub(r"(?m)^[ \t]+", "", texte))
        fichier.write_text(texte.lstrip("\n"), encoding="utf-8")
    for fichier in Path(dossier).glob("*.js"):
        lignes = fichier.read_text(encoding="utf-8").split("\n")
        garde = [l for l in lignes if not re.match(r"^\s*(//.*|/\*.*\*/\s*)$", l)]
        fichier.write_text("\n".join(garde), encoding="utf-8")

class ErreurConstruction(Exception):
    """Erreur de structure ou de code ; levée dans le contrôle d'une fiche, c'est une erreur de contenu (Controle)."""

    def __init__(self, message, correction=None):
        super().__init__(message)
        self.correction = correction


# Champs des fiches tels qu'ils s'appellent dans /admin/ (admin/config.yml), avec la correction à faire, en une phrase.
# Les signalements de la construction (résumé, bandeau de /admin/) citent ces libellés.
CORRECTION_FICHIER = ("Faites corriger le fichier dans le projet Claude « Exercices interactifs », puis déposez la "
                      "nouvelle version (rubrique « Dépôt rapide »).")
# Spécialité STI2D (AC, EE, ITEC, SIN) ou option de BTS MS : bulle sur la carte, sections de la page de filière
# (décision de Sébastien, 10/12/2026).
SPECIALITE_MAX = 60
NOMS_SPECIALITES = {  # infobulle du filtre de la page de filière ; la bulle de la carte garde le sigle
    "AC": "AC · Architecture et construction",
    "EE": "EE · Énergies et environnement",
    "ITEC": "ITEC · Innovation technologique et éco-conception",
    "SIN": "SIN · Systèmes d’information et numérique",
}


def lieu_annale(donnees, champ, ou):
    """Lieu de l'épreuve (Métropole, Polynésie…) : filtre de la page de filière, seulement si l'origine est affichée."""
    valeur = donnees.get(champ)
    if vide(valeur):
        return ""
    if not isinstance(valeur, str) or len(valeur.strip()) > 40:
        raise ErreurConstruction(f"Champ « {champ} » invalide dans {ou} : un texte de 40 caractères au plus est attendu.")
    return " ".join(valeur.split())


def specialite_annale(donnees, champ, ou):
    valeur = donnees.get(champ)
    if vide(valeur):
        return ""
    if not isinstance(valeur, str) or len(valeur.strip()) > SPECIALITE_MAX:
        raise ErreurConstruction(f"Champ « {champ} » invalide dans {ou} : un texte de {SPECIALITE_MAX} caractères au "
                                 "plus est attendu.")
    return " ".join(valeur.split())


CHAMPS_ANNALE = {
    "fiche": ("Fiche entière (fichier JSON)", "Rétablissez la version précédente de la fiche sur GitHub (fichier → "
              "History), ou corrigez la syntaxe JSON à l'endroit indiqué."),
    "id": ("Identifiant (adresse de la page)", "Remettez l'identifiant d'origine, qui est le nom du fichier de la fiche "
           "(minuscules sans accent, chiffres et tirets) : il ne se change plus après la création."),
    "titre": ("Titre", "Écrivez le titre de l'annale."),
    "adresse": ("Adresse (champ technique, sur GitHub)", "Corrigez « adresse » sur GitHub : minuscules sans accent, "
                "chiffres et tirets (ex. « sujet-corrige-bts-ms-2026-renovation-energetique-hotel »), ou retirez-la."),
    "presentation": ("Présentation", f"Écrivez deux ou trois phrases ({TEXTE_MIN} à {PRESENTATION_MAX} caractères) : le "
                     "système étudié, les parties, la durée."),
    "fichier": ("Fichier HTML du sujet", "Téléversez le fichier HTML autonome livré par le projet Claude."),
    "publics": ("Filières", "Choisissez au moins une filière."),
    "theme": ("Thème", "Choisissez le thème dans la liste."),
    "notions": ("Notions", "Choisissez les notions dans la liste ; une notion manque ? Ajoutez-la d'abord dans la "
                "rubrique « Notions »."),
    "lieu": ("Lieu de l’épreuve", "Écrivez le lieu en 40 caractères au plus (ex. « Métropole », « Polynésie »), ou "
             "laissez vide."),
    "specialite": ("Spécialité ou option", f"Écrivez la spécialité ou l'option en {SPECIALITE_MAX} caractères au plus "
                   "(ex. « ITEC », « Option A · Systèmes de production »), ou laissez vide."),
    "duree_min": ("Durée conseillée (en minutes)", "Indiquez une durée en minutes, par un nombre entier positif."),
    "afficher_origine": ("Afficher l'origine sur le site", "Cochez ou décochez la case."),
    "source": ("Source et licence du sujet", "Remplissez l'éditeur, l'adresse du document en https:// et la licence ; "
               "pour une autorisation écrite, sa référence."),
    "statut": ("Statut", "Choisissez « Brouillon » ou « Relu »."),
    "mis_a_jour": ("Mis à jour le", "Choisissez la date dans le calendrier."),
    "nouvelle_version": ("Nouvelle version à relire", CORRECTION_FICHIER),
    "requetes": ("Requêtes d'élèves", "Écrivez une requête par ligne."),
}
CHAMPS_CONTENU = {
    **{cle: CHAMPS_ANNALE[cle] for cle in ("fiche", "id", "notions", "duree_min", "statut", "nouvelle_version",
                                          "requetes")},
    "titre": ("Titre", "Écrivez le titre du contenu."),
    "type": ("Type", "Choisissez le type dans la liste."),
    "niveau": ("Niveau", "Choisissez le niveau 1, 2 ou 3, ou laissez vide pour un formulaire."),
    "description": ("Description", f"Écrivez une ou deux phrases ({TEXTE_MIN} caractères au moins) : ce que l'élève "
                    "fait, sur quel système."),
    "mots_cles": ("Mots-clés (recherche du catalogue)", "Écrivez un mot-clé par ligne."),
    "fichier": ("Fichier HTML (nouveau contenu seulement)", "Téléversez le fichier HTML autonome du contenu."),
    "theme": ("Thème (contenus/<collection>/collection.json)", "Corrigez le thème sur GitHub : un identifiant de "
              "catalogue/themes.json."),
    "publics": ("Filières (contenus/<collection>/collection.json)", "Corrigez les filières sur GitHub : des "
                "identifiants de catalogue/publics.json."),
    "mode": ("Mode (champ technique, sur GitHub)", "Corrigez le mode sur GitHub : « repris » ou « natif »."),
    "collection": ("Collection (contenus/<collection>/collection.json, sur GitHub)", "Corrigez collection.json sur "
                   "GitHub (titre, description, thème, filières), ou renommez le dossier de la collection."),
    # Lot 1-A : contenus repris d'un gros dépôt (une seule page « module », un exercice par paramètre ?ex=).
    "ex": ("Exercice du module (champ technique, sur GitHub)", "Corrigez « ex » sur GitHub : l'identifiant ?ex= de "
           "l'exercice dans la page du module (contenus/<collection>/module/)."),
    "module": ("Page du module (champ technique, sur GitHub)", "Corrigez « module » sur GitHub : true pour la page "
               "du module d'un gros dépôt repris."),
    # Lot 3a : famille surchargée, et anciennes adresses du contenu (redirections vers sa page).
    "famille": ("Famille (facultatif)", "Écrivez l'identifiant d'une famille du thème du contenu (rubrique Thèmes → "
                "Familles), « autres », ou laissez vide : la famille de sa collection."),
    "anciennes_adresses": ("Anciennes adresses (redirections)", "Écrivez une adresse par ligne, sous la forme "
                           "collection/identifiant (ex. : ajustement/ajustement), sans le domaine."),
    # 18/12/2026 : carte montrée aussi dans d'autres familles (une seule page, une seule adresse), et section propre.
    "aussi_dans": ("Aussi dans (champ technique, sur GitHub)", "Corrigez « aussi_dans » sur GitHub : une liste de "
                   "« thème/famille » (ex. : numerique/chaine-information)."),
    "section": ("Section (champ technique, sur GitHub)", "Corrigez « section » sur GitHub : « cours », « formulaires », "
                "« exercices », « labo » ou « etudes », ou retirez-la."),
    "adresse": ("Adresse (champ technique, sur GitHub)", "Corrigez « adresse » sur GitHub : minuscules sans accent, "
                "chiffres et tirets (dernier mot de l'adresse de la page)."),
    "ouvrir_ancre": ("Ancre d'ouverture (champ technique, sur GitHub)", "Corrigez « ouvrir_ancre » sur GitHub : "
                     "l'ancre (sans #) de la vue du fichier à ouvrir, ex. formulaire."),
}
# Lot 3a : ancienne adresse d'un contenu remplacé (« collection/identifiant »).
ANCIENNE_ADRESSE = re.compile(r"^/?([a-z0-9]+(?:-[a-z0-9]+)*)/([a-z0-9]+(?:-[a-z0-9]+)*)/?$")
# Lot 1-A : dossier de la page unique d'un gros dépôt repris, et identifiant d'un de ses exercices (?ex=…).
DOSSIER_MODULE = "module"
IDENTIFIANT_EX = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,80}$")
# Ancien nom de page d'un dépôt repris (page de correspondance, lot 1-A).
NOM_PAGE_ORIGINE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,120}\.html?$")


class Controle:
    """Signalements d'une fiche, tous notés au lieu de s'arrêter au premier : champ de /admin/, message, correction en
    une phrase.

    Lot 1g : deux sortes. Une ERREUR retient la fiche (fichier techniquement invalide, annale relue sous 20/20,
    identifiant invalide ou déjà pris, fiche illisible) ; un AVERTISSEMENT (« à compléter ») ne change rien à la
    publication : titre, présentation, filières, thème, notions, source, durée… manquants ou inconnus."""

    def __init__(self, champs):
        self.champs = champs
        self.erreurs = []
        self.avertissements = []

    def noter(self, cle, message, correction=None):
        libelle, par_defaut = self.champs.get(cle, (cle, ""))
        self.erreurs.append({"champ": libelle, "message": str(message).strip(), "correction": correction or par_defaut})

    def avertir(self, cle, message, correction=None):
        libelle, par_defaut = self.champs.get(cle, (cle, ""))
        self.avertissements.append({"champ": libelle, "message": str(message).strip(),
                                    "correction": correction or par_defaut})

    def doux(self, cle, fonction, *arguments, sinon=None, **options):
        """Comme __call__, mais une ErreurConstruction devient un avertissement : la valeur est ignorée (sinon)."""
        try:
            return fonction(*arguments, **options)
        except ErreurConstruction as erreur:
            self.avertir(cle, f"{erreur} Valeur ignorée.", erreur.correction)
            return sinon

    def __call__(self, cle, fonction, *arguments, sinon=None, **options):
        """Appelle fonction ; une ErreurConstruction devient une erreur notée, et sinon est renvoyé."""
        try:
            return fonction(*arguments, **options)
        except ErreurConstruction as erreur:
            self.noter(cle, erreur, erreur.correction)
            return sinon


# ---------------------------------------------------------------------------
# Outils
# ---------------------------------------------------------------------------

def cle_tri(texte):
    """Clé de tri insensible aux accents et à la casse."""
    decompose = unicodedata.normalize("NFD", texte)
    return "".join(ch for ch in decompose if not unicodedata.combining(ch)).casefold()


def identifiant_de(texte):
    """« Option A · Systèmes de production » → « option-a-systemes-de-production »."""
    return re.sub(r"[^a-z0-9]+", "-", cle_tri(texte)).strip("-")


def signaler_tiret_long(c, ou, **textes):
    """19/12/2026 (décision de Sébastien) : pas de tiret long « — » dans le texte d'une fiche (signature d'IA) ;
    signalé dans le résumé de publication, sans rien retenir."""
    for champ, texte in textes.items():
        if isinstance(texte, str) and "—" in texte:
            c.avertir(champ, f"Tiret long « — » dans le champ « {champ} » de {ou}.",
                      "Remplacez-le par un tiret simple « - » (règle du 19/12/2026 : le tiret long passe pour une "
                      "signature d'IA).")


def mots_du_titre(titre):
    """Mots de plus de trois lettres, sans accent ni pluriel simple (« Torseurs » → « torseur »)."""
    return {m.rstrip("s") for m in re.findall(r"[a-z0-9]+", cle_tri(titre)) if len(m) > 3}


def adresse_annale(ident, titre):
    """19/12/2026 : « sujet-corrige-bac-sti2d-2026-<id> », tirée du titre « Bac STI2D 2026 - … » (même forme que
    celle qu'écrit outils/importer.py) ; None si le titre n'a pas cette forme."""
    examen = re.fullmatch(r"((?:Bac|BTS|CAP)\b.*?\b(?:19|20)\d\d) - .+", titre or "")
    adresse = f"sujet-corrige-{identifiant_de(examen.group(1))}-{ident}" if examen else None
    return adresse if adresse and IDENTIFIANT.match(adresse) else None


def pluriel(nombre, mot, mot_pluriel=None):
    """« 1 contenu », « 3 contenus »."""
    return f"{nombre} {mot if nombre <= 1 else (mot_pluriel or mot + 's')}"


def duree(minutes):
    """70 → « 1 h 10 », 15 → « 15 min » (espaces insécables)."""
    heures, reste = divmod(int(minutes), 60)
    if not heures:
        return f"{reste} min"
    if not reste:
        return f"{heures} h"
    return f"{heures} h {reste:02d}"


def vide(valeur):
    """Vide au sens du back-office : absent, null, chaîne vide, liste ou objet vides."""
    return valeur is None or (isinstance(valeur, str) and not valeur.strip()) or valeur == [] or valeur == {}


def compte_cartes(contenus, annales):
    """« 4 contenus », « 1 annale », « 4 contenus, 1 annale »."""
    morceaux = []
    if contenus or not annales:
        morceaux.append(pluriel(contenus, "contenu"))
    if annales:
        morceaux.append(pluriel(annales, "annale"))
    return ", ".join(morceaux)


class Lecteur:
    """Lit les fichiers JSON du dépôt en donnant des messages d'erreur lisibles."""

    def __init__(self, racine):
        self.racine = racine

    def rel(self, chemin):
        try:
            return Path(chemin).relative_to(self.racine).as_posix()
        except ValueError:
            return str(chemin)

    def json(self, chemin, attendu):
        if not chemin.is_file():
            raise ErreurConstruction(f"Fichier manquant : {self.rel(chemin)}.")
        try:
            donnees = json.loads(chemin.read_text(encoding="utf-8"))
        except json.JSONDecodeError as erreur:
            raise ErreurConstruction(
                f"JSON invalide dans {self.rel(chemin)}, ligne {erreur.lineno}, colonne {erreur.colno} : {erreur.msg}."
            ) from None
        if not isinstance(donnees, attendu):
            nature = "un objet { … }" if attendu is dict else "une liste [ … ]"
            if isinstance(attendu, tuple):
                nature = "un objet { … } ou une liste [ … ]"
            raise ErreurConstruction(f"{self.rel(chemin)} doit contenir {nature}.")
        return donnees


def texte_requis(donnees, champ, ou):
    valeur = donnees.get(champ)
    if not isinstance(valeur, str) or not valeur.strip():
        raise ErreurConstruction(f"Champ « {champ} » manquant ou vide dans {ou}.")
    return valeur.strip()


def texte_facultatif(donnees, champ, ou):
    valeur = donnees.get(champ)
    if vide(valeur):
        return ""
    if not isinstance(valeur, (str, int)) or isinstance(valeur, bool):
        raise ErreurConstruction(f"Champ « {champ} » invalide dans {ou} : un texte est attendu.")
    return str(valeur).strip()


def entier(valeur):
    """Entier ou texte de chiffres (le back-office enregistre les listes fermées en texte) ; None sinon."""
    if isinstance(valeur, bool):
        return None
    if isinstance(valeur, int):
        return valeur
    if isinstance(valeur, float) and valeur.is_integer():
        return int(valeur)
    if isinstance(valeur, str) and valeur.strip().isdigit():
        return int(valeur.strip())
    return None


def entier_positif(donnees, champ, ou):
    valeur = donnees.get(champ)
    if vide(valeur):
        return None
    nombre = entier(valeur)
    if nombre is None or nombre < 1:
        raise ErreurConstruction(f"Champ « {champ} » invalide dans {ou} : un nombre entier positif est attendu.")
    return nombre


def niveau_valide(donnees, ou):
    valeur = donnees.get("niveau")
    if vide(valeur):
        return None
    nombre = entier(valeur)
    if nombre not in NIVEAUX:
        raise ErreurConstruction(
            f"Niveau inconnu « {valeur} » dans {ou}. Niveaux possibles : {', '.join(map(str, NIVEAUX))}."
        )
    return nombre


def liste_textes(donnees, champ, ou):
    valeur = donnees.get(champ)
    if vide(valeur):
        return []
    if not isinstance(valeur, list) or not all(isinstance(x, str) for x in valeur):
        raise ErreurConstruction(f"Champ « {champ} » invalide dans {ou} : une liste de textes est attendue.")
    return [x.strip() for x in valeur if x.strip()]


def notions_valides(donnees, ou, notions_connues):
    """Identifiants de notions de la fiche, tous déclarés dans catalogue/notions.json."""
    notions = liste_textes(donnees, "notions", ou)
    messages = []
    for notion in notions:
        if notion in notions_connues:
            continue
        # D'abord les identifiants qui contiennent la saisie (ou y sont contenus), sinon les plus ressemblants.
        proches = [n for n in notions_connues if notion in n or n in notion][:3]
        proches = proches or difflib.get_close_matches(notion, list(notions_connues), n=3, cutoff=0.75)
        messages.append(f"Notion inconnue « {notion} » dans {ou}."
                        + (f" Identifiants proches : {', '.join(proches)}." if proches else ""))
    if messages:
        raise ErreurConstruction(
            " ".join(messages) + " Corrigez l’identifiant, ou ajoutez la notion dans la rubrique « Notions » du "
            "back-office (catalogue/notions.json)."
        )
    return notions


def texte_mesure(donnees, champ, ou, minimum, maximum=None):
    """Texte obligatoire d'une longueur donnée : il sert de description de la page (moteurs de recherche, cartes)."""
    texte = texte_requis(donnees, champ, ou)
    longueur = len(" ".join(texte.split()))
    if longueur < minimum:
        raise ErreurConstruction(f"Champ « {champ} » trop court dans {ou} : {longueur} caractères, {minimum} au moins.")
    if maximum and longueur > maximum:
        raise ErreurConstruction(f"Champ « {champ} » trop long dans {ou} : {longueur} caractères, {maximum} au plus.")
    return texte


def texte_a_completer(donnees, champ, ou, c, minimum, maximum=None):
    """Présentation ou description (lot 1g) : jamais bloquante. Absente, trop courte ou trop longue : avertissement ;
    la page raccourcit elle-même sa description (couper) et en génère une quand le champ est vide."""
    texte = c.doux(champ, texte_facultatif, donnees, champ, ou, sinon="")
    texte = " ".join(texte.split())
    if not texte:
        c.avertir(champ, f"Champ « {champ} » vide dans {ou} : une phrase est générée à partir du titre.")
    elif len(texte) < minimum:
        c.avertir(champ, f"Champ « {champ} » court dans {ou} : {len(texte)} caractères ({minimum} au moins conseillés).")
    elif maximum and len(texte) > maximum:
        c.avertir(champ, f"Champ « {champ} » long dans {ou} : {len(texte)} caractères ({maximum} au plus conseillés) ; "
                         "les moteurs de recherche n'en lisent que le début.")
    return texte


def date_facultative(donnees, champ, ou):
    valeur = texte_facultatif(donnees, champ, ou)
    if valeur and not re.match(r"^\d{4}-\d{2}-\d{2}$", valeur):
        raise ErreurConstruction(f"Champ « {champ} » invalide dans {ou} : date AAAA-MM-JJ attendue.")
    return valeur


def statut_valide(donnees, ou, defaut):
    valeur = donnees.get("statut")
    if vide(valeur):
        return defaut
    if valeur not in STATUTS:
        raise ErreurConstruction(f"Statut inconnu « {valeur} » dans {ou}. Statuts possibles : {', '.join(STATUTS)}.")
    return valeur


CHAMPS_CREDIT = ("licence", "source", "auteur", "reference_autorisation")


def chemin_image(texte, dossier=None):
    """Chemin, depuis la racine du dépôt, de l'image citée par un champ « fichier » ; None si la valeur n'est pas
    une image acceptée.

    Une image de medias/cartes/ ou medias/illustrations/ (avec ou sans « / » initial) ; ou, lot 1h, une image rangée
    dans le DOSSIER DE SA FICHE (dossier : chemin de ce dossier depuis la racine) : nom seul ou chemin relatif à ce
    dossier, comme Sveltia l'écrivait pour une fiche de la rubrique Contenus (« calculatrice-….webp »), ou chemin
    complet à l'intérieur de ce dossier. JPEG, PNG ou WebP, jamais hors du dossier de la fiche."""
    if not isinstance(texte, str) or not texte.strip():
        return None
    brut = texte.strip()
    chemin = brut.lstrip("/")
    if CHEMIN_IMAGE.match(chemin):
        return chemin
    if dossier is None or not chemin.lower().endswith(EXTENSIONS_IMAGES):
        return None
    dossier = dossier.strip("/")
    if brut.startswith("/"):
        candidat = posixpath.normpath(chemin)
    else:
        candidat = posixpath.normpath(posixpath.join(dossier, chemin))
    if dossier and candidat.startswith(dossier + "/") and ".." not in candidat.split("/"):
        return candidat
    return None


def image_declaree(valeur, ou, usage, champ, dossier=None):
    """Objet image d'une fiche (lot 1e) : fichier, alt, crédit (licence, source, auteur, reference_autorisation) et
    case risque_accepte. None quand aucune image n'est choisie.

    Une image ne retient jamais sa fiche : une valeur invalide est notée dans « probleme », et l'image n'est pas
    publiée (classe Images). usage : ce que l'image illustre (page Crédits) ; champ : où la corriger dans /admin/ ;
    dossier : dossier de la fiche, où une image peut aussi être rangée (lot 1h, chemin_image)."""
    if vide(valeur) or (isinstance(valeur, dict) and vide(valeur.get("fichier"))):
        return None
    image = {"fichier": "", "alt": "", **{c: "" for c in CHAMPS_CREDIT}, "risque_accepte": False, "cite_par": ou,
             "usage": usage, "champ": champ, "probleme": None, "etat": None}
    if not isinstance(valeur, dict) or not isinstance(valeur.get("fichier"), str):
        image["fichier"] = str(valeur)[:80]
        image["probleme"] = "valeur invalide : un objet {fichier, alt, licence…} est attendu"
        return image
    for cle in ("alt", *CHAMPS_CREDIT):
        texte = valeur.get(cle)
        image[cle] = texte.strip() if isinstance(texte, str) else ""
    image["risque_accepte"] = valeur.get("risque_accepte") is True
    chemin = chemin_image(valeur["fichier"], dossier)
    image["fichier"] = chemin or valeur["fichier"].strip().lstrip("/")
    if not chemin:
        image["probleme"] = ("fichier refusé : une image JPEG, PNG ou WebP de medias/cartes/, de medias/illustrations/ "
                             "ou du dossier de la fiche est attendue")
    return image


def chemins_images(valeur, dossier=None):
    """Chemins d'images cités par une valeur JSON quelconque (fiche, thème, réglages) : images orphelines. dossier :
    dossier de la fiche, pour une image qui y est rangée (lot 1h)."""
    if isinstance(valeur, dict):
        trouves = set()
        for cle, sous_valeur in valeur.items():
            chemin = chemin_image(sous_valeur, dossier) if cle == "fichier" else None
            if chemin:
                trouves.add(chemin)
            else:
                trouves |= chemins_images(sous_valeur, dossier)
        return trouves
    if isinstance(valeur, list):
        return set().union(*(chemins_images(v, dossier) for v in valeur)) if valeur else set()
    return set()


# ---------------------------------------------------------------------------
# Lecture et vérification des données
# ---------------------------------------------------------------------------

def texte_final_accroche(accroche):
    """Texte final d'une accroche à corrections enchaînées : chaque « [a|b|c] » devient « c »."""
    return re.sub(r"\[([^\[\]]*)\]", lambda m: m.group(1).split("|")[-1], accroche)


def charger_site(lecteur):
    site = lecteur.json(lecteur.racine / "site.json", dict)
    ou = "site.json"
    texte_requis(site, "nom", ou)
    base = texte_requis(site, "base", ou)
    if not (base.startswith("/") and base.endswith("/")):
        raise ErreurConstruction("site.json : « base » doit commencer et finir par « / » (ex. « /industrie-education/ »).")
    origine = texte_requis(site, "origine", ou)
    if not re.match(r"^https?://[^/]+$", origine):
        raise ErreurConstruction("site.json : « origine » doit être de la forme « https://hote », sans « / » final.")
    if not isinstance(site.get("indexable"), bool):
        raise ErreurConstruction("site.json : « indexable » doit valoir true ou false.")
    # IndexNow (audit SEO du 11/12/2026) : clé publique du protocole (32 caractères hexadécimaux), servie à la racine
    # (<clé>.txt) ; outils/indexnow.py signale à Bing les pages modifiées après chaque mise en ligne.
    cle = site.get("indexnow") or ""
    if not isinstance(cle, str) or (cle and not re.fullmatch(r"[0-9a-f]{32}", cle)):
        raise ErreurConstruction("site.json : « indexnow » doit être vide ou une clé de 32 caractères hexadécimaux.")
    site["indexnow"] = cle
    site.pop("umami_script", None)  # ancien réglage, ignoré : l'adresse d'envoi est fixe (mesure.js)
    umami = site.get("umami") or ""
    if not isinstance(umami, str) or (umami.strip() and not re.match(UMAMI_ID, umami.strip().lower())):
        raise ErreurConstruction(
            "site.json : « umami » doit être vide ou contenir l'ID du site Umami "
            "(36 caractères, ex. « 0f3c4b5a-1234-4cde-9abc-0123456789ab »)."
        )
    site["umami"] = umami.strip().lower()
    code = site.get("goatcounter") or ""
    if not isinstance(code, str) or (code.strip() and not re.match(GOATCOUNTER_CODE, code.strip())):
        raise ErreurConstruction(
            "site.json : « goatcounter » doit être vide ou contenir le code du compte GoatCounter "
            "(minuscules, chiffres et tirets, ex. « industrie-education » pour industrie-education.goatcounter.com)."
        )
    site["goatcounter"] = code.strip()
    site["goatcounter_compteur"] = GOATCOUNTER_COMPTEUR.format(code=site["goatcounter"]) if site["goatcounter"] else ""
    # Google Analytics 4 (décision du porteur, 19/12/2026) : « ga4 » = ID de mesure (G-XXXXXXXXXX). mesure.js ne charge
    # gtag.js qu'après « Accepter » sur le bandeau de consentement ; vide = ni bandeau ni Google.
    ga4 = site.get("ga4") or ""
    if not isinstance(ga4, str) or (ga4.strip() and not re.fullmatch(r"G-[A-Z0-9]{4,16}", ga4.strip().upper())):
        raise ErreurConstruction("site.json : « ga4 » doit être vide ou contenir l'ID de mesure GA4 (ex. « G-ABC123DEF4 »).")
    site["ga4"] = ga4.strip().upper()
    for champ in ("editeur", "hebergeur"):
        # Le back-office n'écrit pas un champ facultatif vide : un éditeur entièrement vide peut être absent.
        site[champ] = {} if site.get(champ) is None else site[champ]
        if not isinstance(site[champ], dict):
            raise ErreurConstruction(f"site.json : « {champ} » doit être un objet.")
    for champ in ("nom", "adresse", "directeur_publication"):
        site["editeur"][champ] = site["editeur"].get(champ) or ""
    for champ in ("nom", "adresse"):
        site["hebergeur"][champ] = site["hebergeur"].get(champ) or ""
    if not isinstance(site.get("contact") or "", str):
        raise ErreurConstruction("site.json : « contact » doit être une adresse électronique ou vide.")
    site["contact"] = (site.get("contact") or "").strip()
    # Lot 3s : adresse du service de signalement (Cloudflare Worker, dossier signalement/) qui reçoit le formulaire
    # « Signaler une erreur » et en fait un ticket. Vide : lien vers un courriel prérempli, comme avant.
    adresse = site.get("signalement") or ""
    if not isinstance(adresse, str) or (adresse.strip() and not re.match(r"^https://[a-z0-9.-]+(?::\d+)?(?:/[A-Za-z0-9._~/-]*)?$", adresse.strip())):
        raise ErreurConstruction(
            "site.json : « signalement » doit être vide ou contenir l'adresse https du service de signalement, sans "
            "paramètres (ex. « https://signalement.exemple.workers.dev/ »)."
        )
    site["signalement"] = adresse.strip()
    # Mentions légales : à compléter avant l'ouverture aux moteurs de recherche.
    if not isinstance(site.get("editeur_anonyme", False), bool):
        raise ErreurConstruction("site.json : « editeur_anonyme » doit valoir true ou false.")
    site["editeur_anonyme"] = site.get("editeur_anonyme", False)
    site["mentions_manquantes"] = [
        libelle for chemin, libelle in (MENTIONS_OBLIGATOIRES_ANONYME if site["editeur_anonyme"]
                                        else MENTIONS_OBLIGATOIRES)
        if not str((site[chemin[0]].get(chemin[1]) if len(chemin) > 1 else site[chemin[0]]) or "").strip()
    ]
    if site["indexable"] and site["mentions_manquantes"]:
        raise ErreurConstruction(
            "site.json : « indexable » ne peut pas valoir true tant que les mentions légales sont incomplètes. "
            "Remplissez dans la rubrique « Réglages du site » du back-office : "
            + ", ".join(f"« {m} »" for m in site["mentions_manquantes"]) + "."
        )
    titres = site.get("titres_accueil")
    if not isinstance(titres, dict):
        raise ErreurConstruction("site.json : « titres_accueil » doit être un objet (un titre par moment).")
    manquants = [m for m in MOMENTS if not isinstance(titres.get(m), str) or not titres[m].strip()]
    inconnus = [m for m in titres if m not in MOMENTS]
    if manquants or inconnus:
        raise ErreurConstruction(
            "site.json : « titres_accueil » doit donner un titre pour chacun des six moments : "
            + ", ".join(MOMENTS) + "."
            + (f" Manquants : {', '.join(manquants)}." if manquants else "")
            + (f" Inconnus : {', '.join(inconnus)}." if inconnus else "")
        )
    site["titres_accueil"] = {m: titres[m].replace("\r\n", "\n") for m in MOMENTS}
    # Accroches de l'accueil (facultatives, DESIGN.md § 7) : deux listes, « journee » (en semaine, 6 h – 18 h) et
    # « soir » (le soir, la nuit et le week-end). Des titres courts : un retour à la ligne = un retour à la ligne à
    # l'écran. Une simple liste (ancien format) vaut pour les deux périodes. Sans JavaScript : le titre par défaut.
    brutes = site.get("accroches_accueil") or {}
    if isinstance(brutes, list):
        brutes = {p: brutes for p in PERIODES_ACCROCHE}
    if not isinstance(brutes, dict) or any(p not in PERIODES_ACCROCHE for p in brutes):
        raise ErreurConstruction(
            "site.json : « accroches_accueil » doit donner deux listes : " + ", ".join(PERIODES_ACCROCHE) + "."
        )
    accroches = {}
    for periode in PERIODES_ACCROCHE:
        liste = brutes.get(periode) or []
        if not isinstance(liste, list) or not all(isinstance(a, str) for a in liste):
            raise ErreurConstruction(f"site.json : « accroches_accueil » → « {periode} » doit être une liste de phrases.")
        liste = ["\n".join(" ".join(ligne.split()) for ligne in a.strip().splitlines() if ligne.strip())
                 for a in liste if a.strip()]
        # Corrections enchaînées (11/12/2026) : « comment ça [marche|fonctionne] » est tapé « marche », effacé, puis
        # « fonctionne » ; le texte affiché (h1, lecteurs d'écran) garde la dernière version de chaque crochet.
        liste = [{"frappe": a, "texte": texte_final_accroche(a)} for a in liste]
        trop_longues = [a["texte"] for a in liste if len(a["texte"]) > ACCROCHE_MAX]
        if trop_longues:
            raise ErreurConstruction(
                f"site.json : une accroche de l'accueil tient en {ACCROCHE_MAX} caractères au plus. Trop longue : "
                + ", ".join(f"« {a} »" for a in trop_longues) + "."
            )
        accroches[periode] = liste
    site["accroches_accueil"] = accroches
    site["illustration_accueil"] = image_declaree(site.get("illustration_accueil"), ou, "Planche de l’accueil",
                                                  "Réglages du site → Planche de l'accueil")
    # Valeurs par défaut du dépôt rapide (lot 1g), lues par outils/importer.py ; la construction n'en garde que le
    # thème de repli d'une fiche sans thème. Une valeur d'une autre forme est ignorée, jamais bloquante.
    defauts = site.get("depot_rapide")
    site["depot_rapide"] = defauts if isinstance(defauts, dict) else {}
    return site


def charger_catalogue(lecteur):
    dossier = lecteur.racine / "catalogue"
    themes = lecteur.json(dossier / "themes.json", list)
    publics = lecteur.json(dossier / "publics.json", list)
    a_la_une = lecteur.json(dossier / "a-la-une.json", (dict, list))
    lecteur.json(dossier / "partenaires.json", list)  # vide en V1 : seulement vérifié

    vus = set()
    for i, t in enumerate(themes, 1):
        ou = f"catalogue/themes.json (thème n° {i})"
        if not isinstance(t, dict):
            raise ErreurConstruction(f"{ou} : un objet est attendu.")
        ident = texte_requis(t, "id", ou)
        nom = texte_requis(t, "nom", ou)
        t["court"] = t.get("court") or t["nom"]
        t["exemples"] = liste_textes(t, "exemples", ou)
        t["illustration"] = image_declaree(t.get("illustration"), ou, f"Planche du thème « {nom} »",
                                           f"Thèmes → {nom} → Planche d'illustration")
        t["familles"] = lire_familles(t, ou)
        t["famille_de"] = {col: f for f in t["familles"] for col in f["collections"]}
        if ident in vus:
            raise ErreurConstruction(f"Identifiant en double dans catalogue/themes.json : « {ident} ».")
        vus.add(ident)

    for i, p in enumerate(publics, 1):
        ou = f"catalogue/publics.json (public n° {i})"
        if not isinstance(p, dict):
            raise ErreurConstruction(f"{ou} : un objet est attendu.")
        ident = texte_requis(p, "id", ou)
        texte_requis(p, "nom", ou)
        if not isinstance(p.get("actif"), bool):
            raise ErreurConstruction(f"{ou} : « actif » doit valoir true ou false.")
        if ident in vus:
            raise ErreurConstruction(f"Identifiant en double dans catalogue/ : « {ident} » (thème ou public).")
        vus.add(ident)

    # Le back-office enregistre {"contenus": [...]} ; l'ancienne forme (liste seule) reste acceptée.
    if isinstance(a_la_une, dict):
        a_la_une = a_la_une.get("contenus") or []
    if not isinstance(a_la_une, list) or not all(isinstance(x, str) for x in a_la_une):
        raise ErreurConstruction("catalogue/a-la-une.json : « contenus » doit être une liste d’identifiants de contenus.")
    return themes, publics, [x.strip() for x in a_la_une if x.strip()]


def lire_familles(theme, ou):
    """Lot 3a : familles d'un thème (catalogue/themes.json → « familles », éditables dans /admin/, rubrique Thèmes) :
    regroupements de collections, chacun {id, nom, collections, ordre facultatif, illustration facultative}. Rangées
    par « ordre » (celles qui n'en ont pas ensuite, dans l'ordre du fichier). Une structure invalide arrête la
    construction, comme pour un thème ; les collections sont vérifiées par verifier_familles."""
    valeur = theme.get("familles")
    if vide(valeur):
        return []
    correction = f"Corrigez la famille dans /admin/ (Thèmes → {theme['nom']} → Familles)."
    if not isinstance(valeur, list):
        raise ErreurConstruction(f"{ou} : « familles » doit être une liste de familles.", correction)
    familles, vues = [], set()
    for rang, f in enumerate(valeur, 1):
        ouf = f"{ou}, famille n° {rang}"
        if not isinstance(f, dict):
            raise ErreurConstruction(f"{ouf} : un objet {{\"id\", \"nom\", \"collections\"}} est attendu.", correction)
        ident = texte_requis(f, "id", ouf)
        if not IDENTIFIANT.match(ident):
            raise ErreurConstruction(f"Identifiant de famille invalide « {ident} » ({ouf}) : minuscules sans accent, "
                                     "chiffres et tirets.", correction)
        if ident == FAMILLE_AUTRES[0]:
            raise ErreurConstruction(f"Identifiant de famille réservé « {ident} » ({ouf}) : « {FAMILLE_AUTRES[1]} » "
                                     "rassemble déjà les collections sans famille.", correction)
        if ident in vues:
            raise ErreurConstruction(f"Famille déclarée deux fois dans le thème « {theme['nom']} » : « {ident} ».",
                                     correction)
        vues.add(ident)
        nom = texte_requis(f, "nom", ouf)
        ordre = None
        if not vide(f.get("ordre")):
            ordre = entier(f["ordre"])
            if ordre is None:
                raise ErreurConstruction(f"Champ « ordre » invalide dans {ouf} : un nombre entier est attendu.",
                                         correction)
        familles.append({
            "id": ident, "nom": nom, "theme_id": theme["id"], "autres": False, "ordre": ordre, "rang": rang,
            "collections": list(dict.fromkeys(liste_textes(f, "collections", ouf))),
            "illustration": image_declaree(f.get("illustration"), ouf, f"Illustration de la famille « {nom} »",
                                           f"Thèmes → {theme['nom']} → Familles → {nom} → Illustration"),
        })
    return sorted(familles, key=lambda f: (f["ordre"] is None, f["ordre"] or 0, f["rang"]))


def verifier_familles(lecteur, themes):
    """Lot 3a : chaque collection d'une famille existe (dossier contenus/<collection>/) et n'appartient qu'à une seule
    famille, tous thèmes confondus ; sinon la construction s'arrête (le contenu de la famille serait faux)."""
    dossier = lecteur.racine / "contenus"
    existantes = ({d.name for d in dossier.iterdir() if d.is_dir() and not d.name.startswith(".")}
                  if dossier.is_dir() else set())
    rattachees = {}
    for t in themes:
        for f in t["familles"]:
            ou = f"la famille « {f['nom']} » du thème « {t['nom']} » (catalogue/themes.json)"
            for col in f["collections"]:
                if col not in existantes:
                    raise ErreurConstruction(
                        f"Collection inconnue « {col} » dans {ou} : aucun dossier contenus/{col}/.",
                        f"Dans /admin/ (Thèmes → {t['nom']} → Familles → {f['nom']}), corrigez l'identifiant de la "
                        "collection (le nom de son dossier, visible dans l'adresse de sa page) ou retirez-la.")
                if col in rattachees:
                    autre = rattachees[col]
                    raise ErreurConstruction(
                        f"La collection « {col} » est rattachée à deux familles : {autre} et {ou}.",
                        "Dans /admin/ (rubrique Thèmes → Familles), retirez-la de l'une des deux familles.")
                rattachees[col] = ou


def charger_notions(lecteur):
    """catalogue/notions.json : [{id, nom}], le nom est celui affiché sur les pages (TRAME § 5)."""
    notions = lecteur.json(lecteur.racine / "catalogue" / "notions.json", list)
    resultat = {}
    for i, n in enumerate(notions, 1):
        ou = f"catalogue/notions.json (notion n° {i})"
        if not isinstance(n, dict):
            raise ErreurConstruction(f"{ou} : un objet {{\"id\", \"nom\"}} est attendu.")
        ident = texte_requis(n, "id", ou)
        if not IDENTIFIANT.match(ident):
            raise ErreurConstruction(
                f"Identifiant de notion invalide « {ident} » ({ou}) : minuscules sans accent, chiffres et tirets."
            )
        if ident in resultat:
            raise ErreurConstruction(f"Notion déclarée deux fois dans catalogue/notions.json : « {ident} ».")
        resultat[ident] = texte_requis(n, "nom", ou)
    return resultat


def charger_accueil(lecteur, themes):
    """catalogue/accueil.json (11/12/2026) : photos du bandeau principal (une tirée au hasard à chaque visite),
    vignettes des thèmes et des rubriques, rangées de cartes. Fichier absent : accueil sans photo, rangées par défaut.
    Une image ne retient jamais l'accueil : sans crédit complet, elle n'est pas publiée (Images)."""
    chemin = lecteur.racine / "catalogue" / "accueil.json"
    donnees = lecteur.json(chemin, dict) if chemin.is_file() else {}
    ou = "catalogue/accueil.json"
    bandeau = [image_declaree(v, ou, "Photo du bandeau de l’accueil", "Accueil → Photos du bandeau")
               for v in (donnees.get("bandeau") or []) if isinstance(v, dict)]
    vignettes_brutes = donnees.get("vignettes") if isinstance(donnees.get("vignettes"), dict) else {}
    noms = {t["id"]: t["nom"] for t in themes} | {k: n for k, n, _ in VIGNETTES_RUBRIQUES} | {"atelier": "Atelier"}
    vignettes = {k: image_declaree(v, ou, f"Vignette « {noms.get(k, k)} » de l’accueil", "Accueil → Vignettes")
                 for k, v in vignettes_brutes.items()}
    # Pages harmonisées avec l'accueil (11/12/2026) : photo du bandeau de chaque page (Annales, Labo, À propos,
    # Mentions légales) et vignette de chaque filière (carrousel de la page Annales).
    def images_de(cle, quoi):
        brutes = donnees.get(cle) if isinstance(donnees.get(cle), dict) else {}
        return {k: i for k, i in ((k, image_declaree(v, ou, f"{quoi} « {k} »", "Accueil → Photos des pages"))
                                  for k, v in brutes.items()) if i}
    pages = images_de("pages", "Photo du bandeau de la page")
    filieres = images_de("filieres", "Vignette de la filière")
    rangees = []
    for i, r in enumerate(donnees.get("rangees") or RANGEES_DEFAUT, 1):
        if not isinstance(r, dict) or r.get("source") not in SOURCES_RANGEE or vide(r.get("titre")):
            raise ErreurConstruction(f"{ou} (rangée n° {i}) : un objet {{\"titre\", \"source\"}} est attendu ; "
                                     f"sources possibles : {', '.join(SOURCES_RANGEE)}.")
        rangees.append({"titre": r["titre"].strip(), "source": r["source"],
                        "types": [t for t in r.get("types") or [] if isinstance(t, str)],
                        "contenus": [x for x in r.get("contenus") or [] if isinstance(x, str) and x.strip()],
                        "classement": r.get("classement") is True,
                        "periode": str(r.get("periode") or 7)})
    return {"bandeau": [b for b in bandeau if b], "vignettes": {k: v for k, v in vignettes.items() if v},
            "rangees": rangees, "pages": pages, "filieres": filieres}


RANGEES_DEFAUT = [
    {"titre": "Top 10 du moment", "source": "audience", "periode": "7", "classement": True},
    {"titre": "Thématiques", "source": "thematiques"},
]


def dates_ajout(racine):
    """Date du premier commit de chaque fiche (contenus/, annales/) : « Derniers contenus ajoutés ». Sans historique
    git (copie sans .git, clone superficiel), dictionnaire vide ou partiel : la rangée s'appuie alors sur la date de
    mise à jour, quand la fiche en donne une."""
    import subprocess
    try:
        sortie = subprocess.run(["git", "-C", str(racine), "log", "--diff-filter=A", "--format=@%cs", "--name-only",
                                 "--", "contenus", "annales"], capture_output=True, text=True, timeout=60).stdout
    except (OSError, subprocess.SubprocessError):
        return {}
    dates, courante = {}, ""
    for ligne in sortie.splitlines():
        if ligne.startswith("@"):
            courante = ligne[1:]
        elif ligne.strip():
            dates[ligne.strip()] = courante  # du plus récent au plus ancien : la dernière vue est la première ajoutée
    return dates


def dates_modification(racine):
    """Date du dernier commit de chaque fichier de contenus/, annales/ et medias/depots/ : « lastmod » du sitemap
    (TRAME § 12.1). Sans historique git : dictionnaire vide, le sitemap s'écrit sans lastmod."""
    import subprocess
    try:
        sortie = subprocess.run(["git", "-C", str(racine), "log", "--format=@%cs", "--name-only",
                                 "--", "contenus", "annales", "medias/depots"],
                                capture_output=True, text=True, timeout=60).stdout
    except (OSError, subprocess.SubprocessError):
        return {}
    dates, courante = {}, ""
    for ligne in sortie.splitlines():
        if ligne.startswith("@"):
            courante = ligne[1:]
        elif ligne.strip():
            dates.setdefault(ligne.strip(), courante)  # du plus récent au plus ancien : la première vue est la dernière
    return dates


def charger_a_venir(lecteur):
    """catalogue/a-venir.json : Labo et Maquettes « à venir » (titre, promesse, planche facultative)."""
    donnees = lecteur.json(lecteur.racine / "catalogue" / "a-venir.json", dict)
    sections = []
    for ident in A_VENIR:
        ou = f"catalogue/a-venir.json ({ident})"
        section = donnees.get(ident)
        if section is None and ident in A_VENIR_FACULTATIFS:
            continue
        if not isinstance(section, dict):
            raise ErreurConstruction(f"{ou} : un objet {{\"titre\", \"promesse\"}} est attendu.")
        titre = texte_requis(section, "titre", ou)
        sections.append({
            "id": ident,
            "titre": titre,
            "promesse": texte_requis(section, "promesse", ou),
            "illustration": image_declaree(section.get("illustration"), ou, f"Planche de la page « {titre} »",
                                           f"Accueil → Labo et Maquettes (à venir) → {titre} → Planche d'illustration"),
            "chemin": f"{ident}/",
            # Chantier Labo (11/12/2026) : outils déjà en ligne regroupés dans la rubrique. Dès qu'un contenu publié
            # y est cité, la page n'est plus « à venir » : elle liste ses cartes.
            "ids_contenus": identifiants_section(section.get("contenus"), ou),
            "contenus": [],
        })
    return sections


def identifiants_section(valeur, ou):
    if valeur is None:
        return []
    if not isinstance(valeur, list) or not all(isinstance(x, str) for x in valeur):
        raise ErreurConstruction(f"{ou} : « contenus » doit être une liste d’identifiants de contenus.")
    return [x.strip() for x in valeur if x.strip()]


def theme_connu(valeur, themes_par_id, ou):
    if vide(valeur):
        raise ErreurConstruction(f"Champ « theme » manquant dans {ou}.")
    if valeur not in themes_par_id:
        raise ErreurConstruction(
            f"Thème inconnu « {valeur} » dans {ou}. Thèmes possibles : {', '.join(themes_par_id)}."
        )
    return themes_par_id[valeur]


def publics_connus(valeurs, publics_par_id, ou):
    if not isinstance(valeurs, list) or not valeurs:
        raise ErreurConstruction(f"Champ « publics » manquant dans {ou} : une liste d’au moins un public est attendue.")
    resultat = []
    for valeur in valeurs:
        if valeur not in publics_par_id:
            raise ErreurConstruction(
                f"Public inconnu « {valeur} » dans {ou}. Publics possibles : {', '.join(publics_par_id)}."
            )
        if publics_par_id[valeur] not in resultat:
            resultat.append(publics_par_id[valeur])
    return resultat


def lire_publics(valeurs, publics_par_id, ou, c, cle="publics"):
    """Filières d'une fiche (lot 1g) : les identifiants inconnus sont ignorés et signalés ; aucune filière n'est pas
    une erreur (la fiche est publiée, hors des pages de filière)."""
    if vide(valeurs):
        return []
    if not isinstance(valeurs, list):
        valeurs = [valeurs]
    resultat, inconnus = [], []
    for valeur in valeurs:
        if valeur in publics_par_id:
            if publics_par_id[valeur] not in resultat:
                resultat.append(publics_par_id[valeur])
        else:
            inconnus.append(str(valeur))
    if inconnus:
        c.avertir(cle, f"Filière inconnue ignorée dans {ou} : {', '.join(f'« {i} »' for i in inconnus)}. Filières "
                       f"possibles : {', '.join(publics_par_id)}.")
    return resultat


def lire_theme(valeur, themes_par_id, ou, c, defaut, cle="theme"):
    """Thème d'une fiche (lot 1g) : absent ou inconnu, la fiche est classée dans le thème par défaut (Réglages du
    site → Valeurs par défaut du dépôt rapide) et signalée."""
    if not vide(valeur) and valeur in themes_par_id:
        return themes_par_id[valeur]
    if vide(valeur):
        c.avertir(cle, f"Aucun thème dans {ou} : la fiche est classée provisoirement dans « {defaut['nom']} ».")
    else:
        c.avertir(cle, f"Thème inconnu « {valeur} » dans {ou}, ignoré : la fiche est classée provisoirement dans "
                       f"« {defaut['nom']} ». Thèmes possibles : {', '.join(themes_par_id)}.")
    return defaut


def lire_notions(donnees, ou, notions_connues, c):
    """Notions d'une fiche (lot 1g) : un identifiant inconnu est ignoré et signalé, avec les identifiants proches."""
    notions = c.doux("notions", liste_textes, donnees, "notions", ou, sinon=[])
    connues = [n for n in notions if n in notions_connues]
    for notion in notions:
        if notion in notions_connues:
            continue
        # D'abord les identifiants qui contiennent la saisie (ou y sont contenus), sinon les plus ressemblants.
        proches = [n for n in notions_connues if notion in n or n in notion][:3]
        proches = proches or difflib.get_close_matches(notion, list(notions_connues), n=3, cutoff=0.75)
        c.avertir("notions", f"Notion inconnue « {notion} » dans {ou}, ignorée."
                             + (f" Identifiants proches : {', '.join(proches)}." if proches else ""),
                  "Choisissez la notion dans la liste, ou ajoutez-la d'abord dans la rubrique « Notions ».")
    return list(dict.fromkeys(connues))


def nom_du_systeme(titre):
    """« BTS MS 2026 - Rénovation énergétique d'un hôtel » (titre de fiche d'annale depuis le 19/12/2026) ou l'ancien
    « Rénovation énergétique d'un hôtel — BTS MS 2026 » : « Rénovation énergétique d'un hôtel »."""
    trouve = re.fullmatch(r"(?:Bac|BTS|CAP)\b.*?\b(?:19|20)\d\d - (.+)", titre.strip())
    return trouve.group(1) if trouve else titre.split(" — ")[0]


def diplome_public(public):
    """« Bac SI », « Bac STI2D », « BTS MS », « Bac Pro TRPM » : le nom de la filière tel qu'on le cherche."""
    nom = public["nom"]
    return nom if nom.split()[0] in ("Bac", "BTS", "CAP") else f"Bac {nom}"


def couper(texte, maximum, fin="…"):
    """Texte raccourci à « maximum » caractères au plus (lot 1g) : en fin de phrase si une phrase complète tient dans
    les deux tiers de la place, sinon entre deux mots, suivi de « … ». Jamais au milieu d'un mot."""
    texte = " ".join(str(texte).split())
    if len(texte) <= maximum:
        return texte
    limite = texte[:maximum - len(fin) + 1]
    phrases = [m.end() for m in re.finditer(r"[.!?](?=\s)", limite)]
    if phrases and phrases[-1] >= maximum * 2 // 3:
        return limite[:phrases[-1]]
    coupe = limite.rfind(" ")
    if coupe < maximum // 3:
        coupe = maximum - len(fin)
    return limite[:coupe].rstrip(" ,;:–—-") + fin


TITRE_PAGE_MAX = 60
TITRE_ANNALE_MAX = 70
DESCRIPTION_PAGE_MAX = 160


def fichier_depose(lecteur, donnees, ou, obligatoire):
    """Champ « fichier » : chemin d'un fichier HTML autonome déposé dans medias/depots/."""
    valeur = donnees.get("fichier")
    if vide(valeur):
        if obligatoire:
            raise ErreurConstruction(
                f"Champ « fichier » manquant dans {ou} : téléversez le fichier HTML autonome (medias/depots/)."
            )
        return None
    if not isinstance(valeur, str) or not CHEMIN_DEPOT.match(valeur.strip().lstrip("/")):
        raise ErreurConstruction(f"Champ « fichier » invalide dans {ou} : un fichier .html de medias/depots/ est attendu.")
    chemin = lecteur.racine / valeur.strip().lstrip("/")
    if not chemin.is_file():
        raise ErreurConstruction(f"Fichier introuvable : {lecteur.rel(chemin)} (cité par {ou}).")
    return chemin


def charger_contenus(lecteur, themes, publics, reserves, notions, verifications=None, theme_defaut=None):
    """Collections et contenus (TRAME § 5). Une erreur retient la fiche (ou toute la collection si son nom ou
    collection.json sont inutilisables) ; un avertissement (lot 1g) ne change rien à la publication. Renvoie les
    collections publiées, les contenus publiés par identifiant, les fiches retenues, les brouillons et les fiches
    publiées « à compléter » (avec leurs avertissements), et les alertes."""
    theme_defaut = theme_defaut or themes[0]
    themes_par_id = {t["id"]: t for t in themes}
    publics_par_id = {p["id"]: p for p in publics}
    dossier_contenus = lecteur.racine / "contenus"
    resultat = {"collections": [], "publies": {}, "retenues": [], "brouillons": [], "alertes": [],
                "images_citees": set(), "notions_proposees": [], "nouvelles_versions": [], "a_completer": []}
    # Lot 1h : un dépôt sans aucun contenu (toutes les collections supprimées depuis /admin/) se construit aussi.
    if not dossier_contenus.is_dir():
        return resultat
    vus = {}

    for dossier in sorted(d for d in dossier_contenus.iterdir() if d.is_dir() and not d.name.startswith(".")):
        nom = dossier.name
        # Une fiche par dossier (<id>/contenu.json) ou à plat (<id>.json, créée par Pages CMS ou à la main).
        fiches = []
        for element in sorted(dossier.iterdir()):
            if element.name.startswith("."):
                continue
            if element.is_dir():
                fiches.append(("dossier", element))
            elif element.suffix == ".json" and element.name != "collection.json":
                fiches.append(("plat", element))

        ou = f"contenus/{nom}/collection.json"
        c = Controle(CHAMPS_CONTENU)
        if nom in reserves:
            c.noter("collection", f"Nom de collection réservé : « {nom} » (contenus/{nom}/) : cette adresse appartient "
                                  f"déjà à une page du site. Noms réservés : {', '.join(sorted(reserves))}.",
                    "Renommez le dossier de la collection sur GitHub.")
        if not IDENTIFIANT.match(nom):
            c.noter("collection", f"Nom de collection invalide : « {nom} » (contenus/{nom}/) : minuscules sans accent, "
                                  "chiffres et tirets.", "Renommez le dossier de la collection sur GitHub.")
        donnees = c("collection", lecteur.json, dossier / "collection.json", dict) or {}
        # Lot 1g : titre, description, thème et filières d'une collection manquants ou inconnus sont des avertissements.
        titre_collection = c.doux("collection", texte_requis, donnees, "titre", ou, sinon="") or nom.replace("-", " ").capitalize()
        description_collection = c.doux("collection", texte_requis, donnees, "description", ou, sinon="")
        if not description_collection:
            description_collection = f"{titre_collection} : contenus corrigés et interactifs de sciences industrielles."
        collection = {
            "id": nom,
            "titre": titre_collection,
            "description": description_collection,
            "theme": lire_theme(donnees.get("theme"), themes_par_id, ou, c, theme_defaut, cle="collection"),
            "publics": lire_publics(donnees.get("publics"), publics_par_id, ou, c, cle="collection"),
            "contenus": [],
            "chemin": f"{nom}/",  # 18/12/2026 : page de la famille quand la collection n'a plus de page à elle
        }
        if c.avertissements:
            resultat["a_completer"].append({"fiche": ou, "id": nom, "titre": titre_collection, "rubrique": "Contenus",
                                            "statut": "relu", "avertissements": c.avertissements})
        if c.erreurs:
            c.noter("collection", f"Les {pluriel(len(fiches), 'contenu')} de la collection ne sont pas publiés tant "
                                  "qu’elle est invalide.")
            resultat["retenues"].append({"fiche": ou, "id": nom, "titre": collection["titre"], "rubrique": "Contenus",
                                         "chemin": f"{nom}/", "type": None, "statut": "relu", "erreurs": c.erreurs})
            for organisation, chemin in fiches:
                fiche = chemin / "contenu.json" if organisation == "dossier" else chemin
                try:
                    resultat["images_citees"] |= chemins_images(json.loads(fiche.read_text(encoding="utf-8")),
                                                                lecteur.rel(fiche.parent))
                except (OSError, ValueError):
                    pass
            continue

        contenus, connus = [], set()
        for organisation, chemin in fiches:
            lu = charger_contenu(lecteur, organisation, chemin, collection, themes_par_id, publics_par_id, notions,
                                 verifications)
            resultat["a_completer"] += lu["a_completer"]
            resultat["images_citees"] |= lu["images_citees"]
            signal = lu["signalement"]
            resultat["notions_proposees"] += signal.get("notions_proposees", [])
            if signal["nouvelle_version"]:
                resultat["nouvelles_versions"].append({**signal["nouvelle_version"], "fiche": signal["fiche"],
                                                       "titre": signal["titre"], "rubrique": signal["rubrique"]})
            connus.add(signal["id"])
            # Lot 1-A : la page du module d'un gros dépôt s'appelle « module » dans chaque collection (son adresse est
            # /<collection>/module/) : elle échappe à l'unicité des identifiants sur tout le site.
            cle_unique = f"{nom}/{DOSSIER_MODULE}" if signal["id"] == DOSSIER_MODULE else signal["id"]
            if cle_unique in vus:
                signal["erreurs"].append({
                    "champ": CHAMPS_CONTENU["id"][0],
                    "message": f"Identifiant en double : « {signal['id']} » est déjà celui de {vus[cle_unique]}.",
                    "correction": "Chaque contenu doit avoir un identifiant unique sur tout le site : créez la fiche "
                                  "sous un autre identifiant.",
                })
            else:
                vus[cle_unique] = signal["fiche"]
            if signal["statut"] == "illisible":
                resultat["retenues"].append(signal)  # fiche ignorée : statut inconnu, rien n'est publié
            elif signal["statut"] != "relu":
                resultat["brouillons"].append(signal)
            elif signal["erreurs"] or lu["contenu"] is None:
                resultat["retenues"].append(signal)
            else:
                resultat["publies"][signal["id"]] = lu["contenu"]
                contenus.append(lu["contenu"])

        # Lot 1-A : la page du module d'un gros dépôt est publiée sans carte ; ses exercices (?ex=) ne sont publiés que
        # si elle l'est (sinon leur carte mènerait à une page absente).
        modules = [x for x in contenus if x["module"]]
        contenus = [x for x in contenus if not x["module"]]
        module_publie = any(x["id"] == DOSSIER_MODULE for x in modules)
        for x in [x for x in contenus if x["ex"]]:
            if not module_publie:
                contenus.remove(x)
                del resultat["publies"][x["id"]]
                resultat["retenues"].append({
                    "fiche": f"contenus/{nom}/{x['id']}/contenu.json", "id": x["id"], "titre": x["titre"],
                    "rubrique": "Contenus", "chemin": x["chemin"], "type": x["type"], "statut": "relu",
                    "erreurs": [{"champ": CHAMPS_CONTENU["ex"][0],
                                 "message": f"La page du module (contenus/{nom}/{DOSSIER_MODULE}/) n'est pas publiée : "
                                            f"l'exercice « {x['id']} » ne l'est pas non plus.",
                                 "correction": "Corrigez ou publiez la fiche « module » de la collection."}]})
        collection["modules"] = modules
        collection["pages_d_origine"] = lire_pages_d_origine(donnees.get("pages_d_origine"), ou, resultat["alertes"])

        collection["contenus"] = ordonner(contenus, donnees.get("ordre"), ou, resultat["alertes"], connus)
        if not collection["contenus"]:
            print(f"Attention : la collection « {nom} » ne contient aucun contenu publié.", file=sys.stderr)
        for i, contenu in enumerate(collection["contenus"]):
            contenu["position"] = i  # lot 3a : place dans la collection, qui départage les contenus d'une famille
            contenu["precedent"] = collection["contenus"][i - 1] if i > 0 else None
            contenu["suivant"] = collection["contenus"][i + 1] if i + 1 < len(collection["contenus"]) else None
        resultat["collections"].append(collection)

    return resultat


def lire_pages_d_origine(valeur, ou, alertes):
    """Lot 1-A : anciens noms de pages d'un dépôt repris (collection.json → « pages_d_origine ») : {nom.html :
    identifiant du contenu qui la remplace, ou "" pour la page de la collection}. Une entrée invalide est ignorée et
    signalée, sans rien retenir."""
    if vide(valeur):
        return {}
    if not isinstance(valeur, dict):
        alertes.append({"objet": ou, "message": f"{ou} : « pages_d_origine » doit être un objet {{nom.html : "
                                                 "identifiant}} ; ignoré.",
                        "correction": "Relancez la reprise (outils/reprendre.py) ou corrigez collection.json."})
        return {}
    pages = {}
    for nom, cible in valeur.items():
        if not (isinstance(nom, str) and NOM_PAGE_ORIGINE.match(nom) and isinstance(cible, str)
                and (cible == "" or IDENTIFIANT.match(cible))):
            alertes.append({"objet": ou, "message": f"{ou} : page d'origine ignorée « {str(nom)[:60]} »",
                            "correction": "Un nom de fichier .html, et l'identifiant d'un contenu (ou vide)."})
            continue
        pages[nom] = cible
    return pages


def essayer_enveloppe(chemin, ou):
    """Un fichier autonome publié est enveloppé sans être modifié : ses balises <head> et <body> doivent le permettre."""
    envelopper(chemin.read_text(encoding="utf-8"), ou, "", "", "")


CORRECTION_HOTE = ("Faites retirer du fichier tout appel à un autre site (script, police, image, mesure d'audience), "
                   "dans le projet Claude, puis déposez-le de nouveau (Dépôt rapide).")


def controler_fichier(lecteur, controle, chemin, dossier_ressources, verifications, cle="fichier"):
    """Fichier autonome d'une fiche : contrôles de outils/annale.py, enveloppe possible, note de 20/20 (résultats de
    outils/verifier-annales.js, s'ils sont fournis) ; lot 1h : requêtes vers un autre hôte et débordement à 360 px du
    fichier brut ouvert dans le navigateur (outils/controler-fichiers.js, s'il a tourné)."""
    ou = lecteur.rel(chemin)
    problemes = controle_autonome.controler(chemin, ou, dossier_ressources)
    for probleme in problemes:
        controle.noter(cle, probleme, CORRECTION_FICHIER)
    if not problemes:
        controle(cle, essayer_enveloppe, chemin, ou)
        # Lot 2 : fichier déposé (medias/depots/, medias/a-relire/) aux réponses lisibles à l'inspection ou à l'accueil
        # construit par script. Avertissements « à compléter », jamais une retenue (TRAME § 11 : la première règle
        # pourra devenir bloquante). Les contenus repris dans leur dossier ne sont pas concernés.
        if dossier_ressources is None:
            texte = chemin.read_text(encoding="utf-8")
            if controle_autonome.reponses_lisibles(texte):
                controle.avertir(cle, f"{ou} : {controle_autonome.MESSAGE_REPONSES_LISIBLES}.",
                                 "Dans le projet Claude, lancez « python3 proteger.py brut.html final.html » (s'il "
                                 "refuse un moteur non reconnu, faites régénérer le fichier sur le gabarit v2), puis "
                                 "déposez le fichier protégé (Dépôt rapide) : il arrive en nouvelle version à relire.")
            if controle_autonome.accueil_construit_par_script(texte):
                controle.avertir(cle, f"{ou} : {controle_autonome.MESSAGE_ACCUEIL_SCRIPT}.",
                                 "Faites régénérer le fichier sur le gabarit v2 dans le projet Claude (accueil écrit dans "
                                 "le HTML), puis déposez-le (Dépôt rapide).")
    verification = (verifications or {}).get(ou) or {}
    # Lot 1h : un fichier qui appelle un autre hôte n'est pas publié (public mineur, CLAUDE.md) ; le reste du site l'est.
    for hote in verification.get("hotes") or []:
        controle.noter(cle, f"Requête vers {hote} : fichier non publié, public mineur ({ou}).", CORRECTION_HOTE)
    debordement = verification.get("debordement")
    if isinstance(debordement, (int, float)) and not isinstance(debordement, bool) and debordement > 0:
        controle.avertir(cle, f"{ou} : la page déborde de {debordement:g} px à 360 px de large (téléphone) : elle défile "
                              "de côté.",
                         "Faites corriger la mise en page dans le projet Claude (largeurs fixes, tableaux ou images "
                         "trop larges), puis déposez la nouvelle version (Dépôt rapide).")
    if verification and not verification.get("ok", True):
        controle.noter(cle, f"{ou} : une copie entièrement juste n’obtient pas 20/20 : "
                            + " ; ".join(verification.get("erreurs") or ["note inattendue"]),
                       "Faites corriger les questions citées dans le projet Claude « Exercices interactifs », puis "
                       "déposez la nouvelle version.")


def lire_nouvelle_version(lecteur, donnees, ou, verifications, champs):
    """Champ « nouvelle_version » (import, lot 1e) : fichier en attente de relecture dans medias/a-relire/, jamais
    publié avant sa validation. Ses problèmes sont des avertissements : la version en ligne reste en ligne."""
    valeur = donnees.get("nouvelle_version")
    if vide(valeur):
        return None
    c = Controle(champs)
    fichier = valeur.get("fichier") if isinstance(valeur, dict) else None
    fichier = fichier.strip().lstrip("/") if isinstance(fichier, str) else ""
    if not CHEMIN_A_RELIRE.match(fichier):
        c.noter("nouvelle_version", f"Nouvelle version invalide dans {ou} : un fichier .html de medias/a-relire/ est "
                                    "attendu.")
    elif not (lecteur.racine / fichier).is_file():
        c.noter("nouvelle_version", f"Nouvelle version introuvable : {fichier} (citée par {ou}).")
    else:
        controler_fichier(lecteur, c, lecteur.racine / fichier, None, verifications, cle="nouvelle_version")
    deposee = valeur.get("deposee_le") if isinstance(valeur, dict) else ""
    return {"fichier": fichier, "deposee_le": deposee if isinstance(deposee, str) else "",
            "avertissements": [*c.erreurs, *c.avertissements]}


def charger_contenu(lecteur, organisation, chemin, collection, themes_par_id, publics_par_id, notions, verifications):
    """Une fiche de contenu, contrôlée en entier. Renvoie {contenu (None si non publié), signalement, images_citees}."""
    if organisation == "dossier":
        fiche = chemin / "contenu.json"
        ident_attendu = chemin.name
    else:
        fiche = chemin
        ident_attendu = chemin.stem
    ou = lecteur.rel(fiche)
    c = Controle(CHAMPS_CONTENU)
    signal = {"fiche": ou, "id": ident_attendu, "titre": ident_attendu, "rubrique": "Contenus",
              "chemin": f"{collection['id']}/{ident_attendu}/", "type": None, "statut": "relu", "erreurs": c.erreurs,
              "fichier": None, "nouvelle_version": None, "image": None}
    resultat = {"contenu": None, "signalement": signal, "images_citees": set(), "a_completer": []}
    if organisation == "dossier" and not fiche.is_file():
        signal["statut"] = "illisible"
        c.noter("fiche", f"Fichier manquant : {ou} (chaque dossier d’une collection est un contenu).",
                "Créez la fiche du contenu, ou supprimez le dossier sur GitHub.")
        return resultat
    donnees = c("fiche", lecteur.json, fiche, dict)
    if donnees is None:
        signal["statut"] = "illisible"
        return resultat
    resultat["images_citees"] = chemins_images(donnees, lecteur.rel(fiche.parent))
    signal["notions_proposees"] = notions_proposees(donnees, ou)
    signal["statut"] = c("statut", statut_valide, donnees, ou, "relu", sinon="brouillon")

    ident = c("id", texte_requis, donnees, "id", ou, sinon=ident_attendu)
    if ident != ident_attendu:
        lieu = "son dossier" if organisation == "dossier" else "son fichier"
        c.noter("id", f"L’identifiant « {ident} » de {ou} doit être le nom de {lieu} (« {ident_attendu} »).")
    elif not IDENTIFIANT.match(ident):
        c.noter("id", f"Identifiant invalide « {ident} » ({ou}) : minuscules sans accent, chiffres et tirets.")
    ident = ident_attendu
    titre = c.doux("titre", texte_requis, donnees, "titre", ou, sinon="")
    signal["titre"] = titre or ident
    if not titre:
        titre = ident.replace("-", " ").capitalize()
    type_ = c.doux("type", type_valide, donnees, ou, sinon="exercice")
    signal["type"] = type_
    depose = c("fichier", fichier_depose, lecteur, donnees, ou, organisation == "plat")
    if organisation == "plat" or not vide(donnees.get("fichier")):
        mode = "repris"  # un fichier déposé par le back-office est toujours un fichier autonome
    else:
        mode = donnees.get("mode") or "repris"
        if mode not in MODES:
            c.avertir("mode", f"Mode inconnu « {mode} » dans {ou}, « repris » appliqué. Modes possibles : "
                              f"{', '.join(MODES)}.")
            mode = "repris"
    source_html = dossier_ressources = None
    # Lot 1-A : exercice d'un module (gros dépôt repris) : pas de page propre, sa carte mène à la page du module
    # (/<collection>/module/?ex=<id>), publiée par la fiche « module » de la même collection.
    ex = donnees.get("ex")
    if not vide(ex):
        if not isinstance(ex, str) or not IDENTIFIANT_EX.match(ex.strip()):
            c.noter("ex", f"Identifiant d'exercice invalide « {str(ex)[:60]} » dans {ou} : lettres, chiffres, tirets, "
                          "points ou soulignés.")
            ex = None
        else:
            ex = ex.strip()
    else:
        ex = None
    # 11/12/2026 : variante pour les modules qui ouvrent un exercice par l'ancre (#niv1, #cours-lecture) au lieu de
    # ?ex= : « ancre » remplace « ex » ; la carte mène à /<collection>/module/#<ancre>.
    par_ancre = False
    ancre = donnees.get("ancre")
    if ex is None and not vide(ancre):
        if isinstance(ancre, str) and IDENTIFIANT_EX.match(ancre.strip()):
            ex, par_ancre = ancre.strip(), True
        else:
            c.noter("ex", f"Ancre invalide « {str(ancre)[:60]} » dans {ou} : lettres, chiffres, tirets, points ou "
                          "soulignés.")
    if ex:
        if not vide(donnees.get("fichier")):
            c.noter("ex", f"{ou} : un exercice de module (« ex ») n'a pas de fichier HTML à lui.",
                    "Retirez le fichier de la fiche, ou retirez « ex » sur GitHub.")
    elif depose:
        source_html = depose
    elif organisation == "dossier" and vide(donnees.get("fichier")):
        source_html, dossier_ressources = chemin / "index.html", chemin
        if not source_html.is_file():
            c.noter("fichier", f"Fichier manquant : {lecteur.rel(source_html)}.")
            source_html = None
    signal["fichier"] = lecteur.rel(source_html) if source_html else None

    # Thème et filières : ceux du contenu, sinon ceux de sa collection (un identifiant inconnu est ignoré).
    theme = (lire_theme(donnees["theme"], themes_par_id, ou, c, collection["theme"]) if not vide(donnees.get("theme"))
             else collection["theme"])
    publics = lire_publics(donnees.get("publics"), publics_par_id, ou, c) or collection["publics"]
    famille = lire_famille(donnees.get("famille"), theme, collection, ou, c)
    anciennes = lire_anciennes_adresses(donnees.get("anciennes_adresses"), ou, c,
                                        f"{collection['id']}/{ident}/")
    aussi_dans = c.doux("aussi_dans", liste_textes, donnees, "aussi_dans", ou, sinon=[])
    # 18/12/2026 : dernier mot de l'adresse /<thème>/<famille>/<adresse>/ (site.json → adresses « familles ») ; à
    # défaut, l'identifiant du contenu.
    adresse = donnees.get("adresse")
    if not vide(adresse) and not (isinstance(adresse, str) and IDENTIFIANT.match(adresse)):
        c.avertir("adresse", f"Adresse invalide « {str(adresse)[:60]} » dans {ou}, ignorée : l'identifiant est pris.")
        adresse = None
    # 18/12/2026 : fichier repris à plusieurs vues (#formulaire, #exercices) : la page de la fiche ouvre celle-ci.
    ouvrir_ancre = donnees.get("ouvrir_ancre")
    if not vide(ouvrir_ancre) and not (isinstance(ouvrir_ancre, str) and IDENTIFIANT_EX.match(ouvrir_ancre)):
        c.avertir("ouvrir_ancre", f"Ancre d'ouverture invalide « {str(ouvrir_ancre)[:40]} » dans {ou}, ignorée.")
        ouvrir_ancre = None
    section = donnees.get("section")
    sections_connues = [ident_section for ident_section, _, _ in SECTIONS_FAMILLE]
    if not vide(section) and section not in sections_connues:
        c.avertir("section", f"Section inconnue « {str(section)[:40]} » dans {ou}, ignorée. Sections possibles : "
                             f"{', '.join(sections_connues)}.")
        section = None
    mots_cles = c.doux("mots_cles", liste_textes, donnees, "mots_cles", ou, sinon=[])
    requetes = c.doux("requetes", liste_textes, donnees, "requetes", ou, sinon=[])
    description = texte_a_completer(donnees, "description", ou, c, TEXTE_MIN)
    signaler_tiret_long(c, ou, titre=titre, description=description)
    if not description:
        description = f"{titre} : {TYPES[type_].lower()} corrigé et interactif de sciences industrielles."
    niveau = c.doux("niveau", niveau_valide, donnees, ou)
    partie = donnees.get("partie").strip() if isinstance(donnees.get("partie"), str) and donnees.get("partie").strip() else None
    duree_min = c.doux("duree_min", entier_positif, donnees, "duree_min", ou)
    notions_contenu = lire_notions(donnees, ou, notions, c)
    if source_html and mode == "natif":
        if re.search(r"<\s*(html|head|body)[\s>]", source_html.read_text(encoding="utf-8"), re.IGNORECASE):
            c.noter("fichier", f"{lecteur.rel(source_html)} : un contenu natif est un fragment, sans <html>, <head> ni "
                               "<body> (le gabarit « contenu » les fournit).", "Retirez ces balises du fragment.")
    elif source_html:
        controler_fichier(lecteur, c, source_html, dossier_ressources, verifications)
    signal["nouvelle_version"] = lire_nouvelle_version(lecteur, donnees, ou, verifications, CHAMPS_CONTENU)
    signal["image"] = image_declaree(donnees.get("image"), ou, f"Carte du contenu « {titre or ident} »",
                                     "Image de la carte", lecteur.rel(fiche.parent))
    if signal["statut"] != "relu":
        c.erreurs.extend(c.avertissements)  # brouillon : tout n'est qu'avertissement
        return resultat
    if c.erreurs:
        return resultat
    if c.avertissements:
        resultat["a_completer"].append({"fiche": ou, "id": ident, "titre": titre, "rubrique": "Contenus",
                                        "statut": "relu", "avertissements": c.avertissements})

    contenu = {
        "id": ident,
        "titre": titre,
        "description": description,
        "ex": ex,
        # Lot 1-A : page du module d'un gros dépôt repris : publiée, sans carte (ses exercices ont les leurs).
        "module": donnees.get("module") is True and not ex,
        "page": True,
        # 14/12/2026 (référencement) : un exercice de module a sa propre adresse /<collection>/<id>/ : copie de la page
        # du module qui ouvre directement l'exercice (?ex= ou ancre), avec titre, canonical et sitemap. L'ancienne
        # adresse /<collection>/module/?ex=… (ou #ancre) y renvoie.
        "dans_module": {"cle": ex, "ancre": par_ancre} if ex else None,
        "type": type_,
        "type_nom": TYPES[type_],
        "niveau": niveau,
        "section": section or None,  # 18/12/2026 : section propre (« labo ») sur les pages de famille
        "ouvrir_ancre": ouvrir_ancre or None,
        "adresse": adresse or ident,
        "aussi_dans": aussi_dans,  # 18/12/2026 : « thème/famille » où la carte est montrée aussi
        "partie": partie,  # sous-partie des exercices sur les pages de famille et de collection (11/12/2026)
        "duree_min": duree_min,
        "mots_cles": mots_cles,
        "notions": notions_contenu,
        "image": signal["image"],
        "mode": mode,
        "statut": "relu",
        "theme": theme,
        "publics": publics,
        "collection": collection,
        "famille": famille,
        "anciennes_adresses": anciennes,
        "chemin": f"{collection['id']}/{ident}/",
        "html": source_html,
        "ressources": dossier_ressources if organisation == "dossier" else None,
        "dossier_ressources": dossier_ressources,
        "source": ou,
        "bandeau": collection["titre"],
        "sous_titre": collection["titre"],
        "precedent": None,
        "suivant": None,
        "retour": {"sens": "Toute la collection", "libelle": collection["titre"], "chemin": f"{collection['id']}/"},
        "fil": [
            {"libelle": theme["court"], "chemin": f"{theme['id']}/"},
            {"libelle": collection["titre"], "chemin": f"{collection['id']}/"},
            {"libelle": titre, "chemin": None},
        ],
    }
    # Texte lu par la recherche du catalogue (normalisé dans le navigateur : minuscules, sans accents).
    contenu["texte"] = " ".join(
        [titre, description, *mots_cles, *requetes, *(notions[n] for n in notions_contenu),
         collection["titre"], theme["nom"], theme["court"], contenu["type_nom"], *(p["nom"] for p in publics),
         *([famille["nom"]] if famille else [])]
    )
    resultat["contenu"] = contenu
    return resultat


def lire_famille(valeur, theme, collection, ou, c):
    """Lot 3a : famille d'un contenu : « famille » de contenu.json (une famille de son thème, ou « autres »), sinon
    celle de sa collection dans son thème ; à défaut, aucune (None : « Autres »). Une famille inconnue est ignorée et
    signalée, sans retenir la fiche."""
    par_id = {f["id"]: f for f in theme["familles"]}
    if not vide(valeur):
        ident = valeur.strip() if isinstance(valeur, str) else ""
        if ident in par_id:
            return par_id[ident]
        if ident == FAMILLE_AUTRES[0]:
            return None
        c.avertir("famille", f"Famille inconnue « {str(valeur)[:60]} » dans {ou}, ignorée : le contenu reste dans la "
                             f"famille de sa collection. Familles du thème « {theme['nom']} » : "
                             f"{', '.join([*par_id, FAMILLE_AUTRES[0]])}.")
    return theme["famille_de"].get(collection["id"])


def lire_anciennes_adresses(valeur, ou, c, propre):
    """Lot 3a : anciennes adresses d'un contenu (« collection/identifiant »), celles des fiches qu'il remplace : la
    construction y écrit une page de correspondance vers lui. Une adresse invalide est ignorée et signalée."""
    if vide(valeur):
        return []
    if not isinstance(valeur, list):
        valeur = [valeur]
    adresses = []
    for texte in valeur:
        trouve = ANCIENNE_ADRESSE.match(texte.strip()) if isinstance(texte, str) else None
        chemin = f"{trouve.group(1)}/{trouve.group(2)}/" if trouve else None
        if not chemin or chemin == propre:
            c.avertir("anciennes_adresses", f"Ancienne adresse invalide « {str(texte)[:80]} » dans {ou}, ignorée : "
                                            "« collection/identifiant » d'une autre page est attendu.")
        elif chemin not in adresses:
            adresses.append(chemin)
    return adresses


def notions_proposees(donnees, ou):
    """Champ « notions_proposees » (import, lot 1e) : notions absentes de catalogue/notions.json, proposées par le
    projet Claude. Elles ne sont jamais créées automatiquement : le résumé les liste."""
    valeur = donnees.get("notions_proposees")
    if not isinstance(valeur, list):
        return []
    return [{"id": str(n.get("id") or "").strip(), "nom": str(n.get("nom") or "").strip(), "fiche": ou}
            for n in valeur if isinstance(n, dict) and (n.get("id") or n.get("nom"))]


def type_valide(donnees, ou):
    type_ = texte_requis(donnees, "type", ou)
    if type_ not in TYPES:
        raise ErreurConstruction(f"Type inconnu « {type_} » dans {ou}. Types possibles : {', '.join(TYPES)}.")
    return type_


def credit_annale(source):
    """Ligne de crédit d'une annale publiée, à partir de sa source (contrôlée par outils/annale.py)."""
    licence = controle_autonome.LICENCES_ANNALE[source["licence"]]
    editeur = str(source.get("editeur") or "").strip()
    avant, _, apres = licence["credit"].partition("{editeur}")
    return {
        "editeur": editeur,
        "url": str(source.get("url") or "").strip(),
        "licence": source["licence"],
        "licence_nom": licence["nom"],
        "reference_autorisation": str(source.get("reference_autorisation") or "").strip(),
        # Ligne de crédit : « avant », puis le nom de l'éditeur (lien vers la source) s'il figure dans le modèle.
        "avant": avant,
        "avec_editeur": "{editeur}" in licence["credit"],
        "apres": apres,
    }


def charger_annales(lecteur, themes, publics, reserves_annales, notions, verifications=None, theme_defaut=None):
    """annales/<id>.json (back-office) ou annales/<id>/annale.json : fiches des annales (TRAME § 11), contrôlées en
    entier. Renvoie les annales publiées, les fiches retenues et les brouillons (avec leurs avertissements)."""
    themes_par_id = {t["id"]: t for t in themes}
    publics_par_id = {p["id"]: p for p in publics}
    theme_defaut = theme_defaut or themes[0]
    resultat = {"publiees": [], "retenues": [], "brouillons": [], "images_citees": set(), "notions_proposees": [],
                "nouvelles_versions": [], "a_completer": [], "sources_a_regulariser": []}
    dossier = lecteur.racine / "annales"
    if not dossier.is_dir():
        return resultat
    fiches = []
    for element in sorted(dossier.iterdir()):
        if element.name.startswith("."):
            continue
        if element.is_dir():
            fiches.append(("dossier", element / "annale.json", element.name, element))
        elif element.suffix == ".json":
            fiches.append(("plat", element, element.stem, None))

    vus = {}
    for organisation, fiche, ident_attendu, dossier_annale in fiches:
        ou = lecteur.rel(fiche)
        c = Controle(CHAMPS_ANNALE)
        signal = {"fiche": ou, "id": ident_attendu, "titre": ident_attendu, "rubrique": "Annales",
                  "chemin": f"annales/{ident_attendu}/", "type": TYPE_ANNALE[0], "statut": "brouillon",
                  "erreurs": c.erreurs, "fichier": None, "nouvelle_version": None, "image": None, "sans_source": False}
        donnees = c("fiche", lecteur.json, fiche, dict)
        if donnees is None:
            signal["statut"] = "illisible"
            resultat["retenues"].append(signal)
            continue
        resultat["images_citees"] |= chemins_images(donnees, lecteur.rel(fiche.parent))
        resultat["notions_proposees"] += notions_proposees(donnees, ou)
        # Sans statut, une annale reste un brouillon : la publication demande « relu » (TRAME § 11).
        signal["statut"] = c("statut", statut_valide, donnees, ou, "brouillon", sinon="brouillon")

        ident = c("id", texte_requis, donnees, "id", ou, sinon=ident_attendu)
        if ident != ident_attendu:
            lieu = "son dossier" if organisation == "dossier" else "son fichier"
            c.noter("id", f"L’identifiant « {ident} » de {ou} doit être le nom de {lieu} (« {ident_attendu} »).")
        elif not IDENTIFIANT.match(ident):
            c.noter("id", f"Identifiant invalide « {ident} » ({ou}) : minuscules sans accent, chiffres et tirets.")
        ident = ident_attendu
        if ident in reserves_annales:
            c.noter("id", f"Identifiant d’annale réservé « {ident} » ({ou}) : /annales/{ident}/ est la page d’une "
                          "filière.", "Créez l'annale sous un autre identifiant.")
        if ident in vus:
            c.noter("id", f"Identifiant d’annale en double : « {ident} » ({vus[ident]} et {ou}).",
                    "Créez l'annale sous un autre identifiant.")
        vus.setdefault(ident, ou)
        # 19/12/2026 (référencement, décision de Sébastien) : adresse de la page, écrite une fois dans la fiche
        # (« sujet-corrige-bts-ms-2026-<id> ») et figée ensuite ; l'ancienne /annales/<id>/ y renvoie. À défaut, l'id.
        adresse = donnees.get("adresse")
        if not vide(adresse) and not (isinstance(adresse, str) and IDENTIFIANT.match(adresse)
                                      and adresse not in reserves_annales):
            c.avertir("adresse", f"Adresse invalide « {str(adresse)[:60]} » dans {ou}, ignorée : l'identifiant est pris.")
            adresse = None

        depose = c("fichier", fichier_depose, lecteur, donnees, ou, organisation == "plat")
        source_html = dossier_ressources = None
        if depose:
            source_html = depose
        elif organisation == "dossier" and vide(donnees.get("fichier")):
            source_html, dossier_ressources = dossier_annale / "index.html", dossier_annale
            if not source_html.is_file():
                c.noter("fichier", f"Fichier manquant : {lecteur.rel(source_html)}.")
                source_html = None
        signal["fichier"] = lecteur.rel(source_html) if source_html else None

        titre = c.doux("titre", texte_requis, donnees, "titre", ou, sinon="")
        signal["titre"] = titre or ident
        if not titre:
            titre = ident.replace("-", " ").capitalize()
        presentation = texte_a_completer(donnees, "presentation", ou, c, TEXTE_MIN, PRESENTATION_MAX)
        signaler_tiret_long(c, ou, titre=titre, presentation=presentation)
        if not presentation:
            presentation = f"{titre} : annale corrigée et interactive de sciences industrielles."
        publics_annale = lire_publics(donnees.get("publics"), publics_par_id, ou, c)
        if not publics_annale:
            c.avertir("publics", f"Aucune filière dans {ou} : l’annale est publiée, mais n’apparaît sur aucune page de "
                                 "filière.")
        theme = lire_theme(donnees.get("theme"), themes_par_id, ou, c, theme_defaut)
        origine = donnees.get("origine") if isinstance(donnees.get("origine"), dict) else {}
        afficher = donnees.get("afficher_origine")
        if not vide(afficher) and not isinstance(afficher, bool):
            c.avertir("afficher_origine", f"Champ « afficher_origine » invalide dans {ou} : true ou false attendu ; "
                                          "l’origine n’est pas affichée.")
        afficher = afficher is True
        # Sans adresse dans la fiche (fiche créée hors de l'import, ou champ perdu), la même forme est déduite du titre
        # « <filière> <année> - <système> » (règle des titres du 19/12/2026). Sinon, l'id.
        adresse = adresse or adresse_annale(ident, titre)
        if not adresse:
            c.avertir("adresse", f"Annale publiée à l’ancienne adresse /annales/{ident}/ ({ou}) : son titre n’a pas la "
                                 "forme « BTS MS 2026 - Système ».",
                      "Donnez au titre la forme « <filière> <année> - <système> » : l’adresse "
                      "/annales/sujet-corrige-<filière>-<année>-<id>/ en est tirée, l’ancienne y renvoie.")
            adresse = ident
        mis_a_jour = c.doux("mis_a_jour", date_facultative, donnees, "mis_a_jour", ou, sinon="")
        notions_annale = lire_notions(donnees, ou, notions, c)
        duree_min = c.doux("duree_min", entier_positif, donnees, "duree_min", ou)
        requetes = c.doux("requetes", liste_textes, donnees, "requetes", ou, sinon=[])
        specialite = c.doux("specialite", specialite_annale, donnees, "specialite", ou, sinon="")
        lieu = c.doux("lieu", lieu_annale, donnees, "lieu", ou, sinon="")
        # Lot 1g : la source n'est plus obligatoire, même au statut « relu ». Sans source complète, l'annale est
        # publiée sans ligne de crédit et listée « source à régulariser » (comme une image à régulariser).
        problemes_source = controle_autonome.controler_source(donnees.get("source"), ou)
        signal["sans_source"] = bool(problemes_source)
        if source_html:
            controler_fichier(lecteur, c, source_html, dossier_ressources, verifications)
        signal["nouvelle_version"] = lire_nouvelle_version(lecteur, donnees, ou, verifications, CHAMPS_ANNALE)
        if signal["nouvelle_version"]:
            resultat["nouvelles_versions"].append({**signal["nouvelle_version"], "fiche": ou,
                                                   "titre": titre or ident, "rubrique": "Annales"})
        signal["image"] = image_declaree(donnees.get("image"), ou, f"Carte de l’annale « {titre or ident} »",
                                         "Image de la carte", lecteur.rel(fiche.parent))
        if signal["statut"] != "relu":
            for probleme in problemes_source:
                c.avertir("source", probleme)
            c.erreurs.extend(c.avertissements)  # brouillon : tout n'est qu'avertissement
            resultat["brouillons"].append(signal)
            continue
        if c.erreurs:
            resultat["retenues"].append(signal)
            continue
        if c.avertissements:
            resultat["a_completer"].append({"fiche": ou, "id": ident, "titre": titre, "rubrique": "Annales",
                                            "statut": "relu", "avertissements": c.avertissements})
        if problemes_source:
            resultat["sources_a_regulariser"].append({
                "fiche": ou, "titre": titre, "chemin": f"annales/{adresse}/",
                "message": " ".join(problemes_source),
                "correction": "Remplissez « Source et licence du sujet » dans la fiche : éditeur, adresse du document "
                              "d’origine et licence (attribution obligatoire pour un sujet d’éduscol)."})

        session = origine.get("session")
        origine_texte = " ".join(
            str(x).strip() for x in (origine.get("diplome"), session, origine.get("epreuve")) if not vide(x)
        )
        montrer = afficher and bool(origine_texte)
        filieres = ", ".join(p["nom"] for p in publics_annale)
        annale = {
            "id": ident,
            "titre": titre,
            "presentation": presentation,
            "type": TYPE_ANNALE[0],
            "type_nom": TYPE_ANNALE[1],
            "niveau": None,
            "duree_min": duree_min,
            "notions": notions_annale,
            "image": signal["image"],
            "credit": None if problemes_source else credit_annale(donnees["source"]),
            "theme": theme,
            "publics": publics_annale,
            "filieres": filieres,
            "origine_texte": origine_texte if montrer else "",
            "specialite": specialite,
            # Bulle de la carte : sigle ou « Option B » (la carte garde une hauteur fixe) ; libellé entier en infobulle.
            "specialite_court": specialite.split(" · ")[0],
            "lieu": lieu if montrer else "",
            # La session ne sert au tri et au filtre que si l'origine est affichée (sinon, rien ne la révèle).
            "session": session if montrer and isinstance(session, int) and not isinstance(session, bool) else 0,
            "mis_a_jour": mis_a_jour,
            "chemin": f"annales/{adresse}/",
            "html": source_html,
            "dossier_ressources": dossier_ressources,
            "source": ou,
            "bandeau": "Annales",
            "sous_titre": " · ".join(x for x in (filieres, origine_texte if montrer else "") if x),
            "precedent": None,
            "suivant": None,
            "retour": {"sens": "Toutes les annales", "libelle": "Annales", "chemin": "annales/"},
            "fil": [
                {"libelle": "Annales", "chemin": "annales/"},
                *([{"libelle": publics_annale[0]["nom"], "chemin": f"annales/{publics_annale[0]['id']}/"}]
                  if publics_annale else []),
                # 19/12/2026 (maillage) : la page de la session (/annales/<filière>/<année>/), quand elle existe.
                *([{"libelle": str(session), "chemin": f"annales/{publics_annale[0]['id']}/{session}/"}]
                  if publics_annale and montrer and isinstance(session, int) and not isinstance(session, bool)
                  and session else []),
                {"libelle": titre, "chemin": None},
            ],
        }
        # Recherche du catalogue : l'origine n'y figure que si elle est affichée.
        annale["texte"] = " ".join(
            [titre, presentation, *requetes, *(notions[n] for n in notions_annale), theme["nom"], theme["court"],
             TYPE_ANNALE[1], filieres, specialite, annale["origine_texte"]]
        )
        resultat["publiees"].append(annale)

    # Les sessions les plus récentes d'abord, puis la date de mise à jour, puis le titre (10/12/2026 : la session
    # range les annales ; sans session, après les autres).
    annales = resultat["publiees"]
    annales.sort(key=lambda a: cle_tri(a["titre"]))
    annales.sort(key=lambda a: (a["session"], a["mis_a_jour"]), reverse=True)
    for i, annale in enumerate(annales):
        annale["precedent"] = annales[i - 1] if i > 0 else None
        annale["suivant"] = annales[i + 1] if i + 1 < len(annales) else None
    return resultat


def ordre_par_defaut(contenu, position=None):
    """Lot 3a (TRAME § 6) : cours, formulaires, exercices et activités, QCM, études de cas ; dans chaque type, par
    niveau croissant (sans niveau en dernier), puis par la place du contenu dans « ordre » de collection.json, puis
    par titre."""
    rang = (position or {}).get(contenu["id"], len(position or {}))
    return (RANG_TYPE.get(contenu["type"], 2), contenu["niveau"] or 99, rang, cle_tri(contenu["titre"]))


def sections_famille(contenus):
    """Sections d'une page de famille ou de collection (SECTIONS_FAMILLE), dans l'ordre reçu. La section Exercices
    est découpée en sous-parties : d'abord les « partie » de contenu.json (dans l'ordre d'apparition ; sans partie :
    groupe sans titre), puis « Entraînement » (activités et QCM)."""
    sections = []
    for ident, titre, types in SECTIONS_FAMILLE:
        # 18/12/2026 : « section » d'un contenu (ex. labo, ou cours pour un outil) l'emporte sur son type.
        liste = [c for c in contenus if c.get("section") == ident or (not c.get("section") and c["type"] in types)]
        if not liste:
            continue
        groupes = []
        if ident == "exercices":
            exercices = [c for c in liste if c["type"] not in ENTRAINEMENT]
            for partie in dict.fromkeys(c.get("partie") for c in exercices):
                groupes.append({"titre": partie, "contenus": [c for c in exercices if c.get("partie") == partie]})
            groupes.sort(key=lambda g: g["titre"] is None)
            entrainement = [c for c in liste if c["type"] in ENTRAINEMENT]
            if entrainement:
                groupes.append({"titre": "Entraînement", "contenus": entrainement})
        else:
            groupes.append({"titre": None, "contenus": liste})
        sections.append({"id": ident, "titre": titre, "contenus": liste, "groupes": groupes})
    return sections


def repartition(contenus):
    """Lot 3a : « 2 cours · 9 exercices · 1 QCM » : chaque type compté, dans l'ordre d'une collection."""
    morceaux = []
    for type_, un, plusieurs in REPARTITION:
        nombre = sum(1 for c in contenus if c["type"] == type_)
        if nombre:
            morceaux.append(pluriel(nombre, un, plusieurs))
    return " · ".join(morceaux)


def alerte(objet, message, correction):
    """Signalement qui ne concerne pas une fiche précise (accueil, ordre d'une collection…)."""
    return {"objet": objet, "message": message, "correction": correction}


def ordonner(contenus, ordre, ou, alertes, connus=()):
    """Ordre d'une collection (ordre_par_defaut). Lot 3a : « ordre » de collection.json ne fait plus que départager
    les contenus de même type et de même niveau (l'ordre d'origine d'un dépôt repris, par exemple). Les contenus non
    publiés (brouillons, fiches retenues) sont sautés ; un identifiant qui n'est aucun contenu de la collection est
    signalé."""
    if vide(ordre):
        return sorted(contenus, key=ordre_par_defaut)
    if not isinstance(ordre, list) or not all(isinstance(x, str) for x in ordre):
        alertes.append(alerte(ou, f"Champ « ordre » invalide dans {ou} : une liste d’identifiants est attendue ; "
                                  "l’ordre par défaut est appliqué.", "Corrigez « ordre » sur GitHub."))
        return sorted(contenus, key=ordre_par_defaut)
    par_id = {c["id"]: c for c in contenus}
    for ident in ordre:
        if ident not in par_id and ident not in connus:
            alertes.append(alerte(ou, f"« ordre » de {ou} cite « {ident} », qui n’est pas un contenu de la collection.",
                                  "Retirez cet identifiant de « ordre » sur GitHub."))
    position = {i: rang for rang, i in enumerate(i for i in dict.fromkeys(ordre) if i in par_id)}
    return sorted(contenus, key=lambda c: ordre_par_defaut(c, position))


def choisir_contenus_section(section, contenus_par_id, alertes):
    """Contenus d'une rubrique (catalogue/a-venir.json → <section> → contenus) : un contenu non publié n'est pas
    affiché et il est signalé ; il n'empêche jamais la publication."""
    objet = f"Accueil → Labo et Maquettes → {section['titre']}"
    choisis = []
    for ident in dict.fromkeys(section["ids_contenus"]):
        cle = ident.strip("/").split("/")[-1]
        contenu = contenus_par_id.get(cle)
        if contenu is None or (ident.count("/") and contenu["chemin"] != ident.strip("/") + "/"):
            alertes.append(alerte(objet, f"« {ident} » n’est pas un contenu publié (brouillon, fiche retenue ou "
                                         f"identifiant inconnu) : il n’est pas affiché dans « {section['titre']} ».",
                                  "Retirez-le de la rubrique, ou publiez le contenu."))
            continue
        choisis.append(contenu)
    return choisis


def choisir_a_la_une(identifiants, contenus_par_id, alertes):
    """Contenus à la une (catalogue/a-la-une.json) : un contenu non publié (brouillon, fiche retenue, inconnu) n'est
    pas affiché et il est signalé ; la une n'empêche jamais la publication."""
    objet = "Accueil → Contenus à la une"
    choisis = []
    for ident in dict.fromkeys(identifiants):
        # Identifiant seul (« cadre-velo ») ou précédé de la collection (« statique/cadre-velo »).
        cle = ident.strip("/").split("/")[-1]
        contenu = contenus_par_id.get(cle)
        if contenu is None or (ident.count("/") and contenu["chemin"] != ident.strip("/") + "/"):
            alertes.append(alerte(objet, f"« {ident} » n’est pas un contenu publié (brouillon, fiche retenue ou "
                                         "identifiant inconnu) : il n’est pas affiché sur l’accueil.",
                                  "Retirez-le de la une, ou publiez le contenu."))
            continue
        choisis.append(contenu)
    if len(identifiants) != len(set(identifiants)):
        alertes.append(alerte(objet, "Un contenu est cité deux fois à la une : il n’est affiché qu’une fois.",
                              "Retirez le doublon."))
    if not A_LA_UNE_MIN <= len(choisis) <= A_LA_UNE_MAX:
        alertes.append(alerte(objet, f"La une affiche {pluriel(len(choisis), 'contenu')} ; il en faut de "
                                     f"{A_LA_UNE_MIN} à {A_LA_UNE_MAX}.",
                              f"Choisissez de {A_LA_UNE_MIN} à {A_LA_UNE_MAX} contenus publiés."))
    return choisis[:A_LA_UNE_MAX]


# ---------------------------------------------------------------------------
# Enveloppe des fichiers autonomes (TRAME § 5 et § 11)
# ---------------------------------------------------------------------------

class Reperes(HTMLParser):
    """Repère les vraies balises <head>, <meta charset>, </head>, <body> et </body> (le texte des scripts et des
    styles est ignoré)."""

    def __init__(self, source):
        super().__init__(convert_charrefs=False)
        self.debuts_lignes = [0] + [i + 1 for i, ch in enumerate(source) if ch == "\n"]
        self.debuts_head = []
        self.meta_charset = None
        self.fins_head = []
        self.debuts_body = []
        self.fins_body = []
        self.bases = 0

    def position(self):
        ligne, colonne = self.getpos()
        return self.debuts_lignes[ligne - 1] + colonne

    def fin_balise(self):
        return self.position() + len(self.get_starttag_text())

    def handle_starttag(self, balise, attributs):
        if balise == "head":
            self.debuts_head.append(self.fin_balise())
        elif balise == "meta" and self.meta_charset is None and not self.fins_head:
            noms = {nom.lower(): (valeur or "").lower() for nom, valeur in attributs}
            if "charset" in noms or noms.get("http-equiv") == "content-type":
                self.meta_charset = self.fin_balise()
        elif balise == "body":
            self.debuts_body.append(self.fin_balise())
        elif balise == "base":
            self.bases += 1

    def handle_startendtag(self, balise, attributs):
        self.handle_starttag(balise, attributs)

    def handle_endtag(self, balise):
        if balise == "head":
            self.fins_head.append(self.position())
        elif balise == "body":
            self.fins_body.append(self.position())


IMAGE_INTEGREE = re.compile(
    r'(<img\b[^>]*?\ssrc=")data:image/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=\s]+)(")', re.IGNORECASE)
IMAGE_INTEGREE_MIN = 4096  # octets : en dessous (pictogrammes), l'image reste dans la page
IMAGES_IMMEDIATES = 2  # premières images chargées tout de suite (haut de page, LCP) ; les suivantes à la demande


def externaliser_images(source, dossier, prefixe="i/"):
    """Audit SEO du 11/12/2026 : les images d'une annale sont intégrées en base64 (0,7 à 2,8 Mo par page, 85 % du
    poids). À la publication, chaque balise <img> visible dont l'image dépasse IMAGE_INTEGREE_MIN est écrite à côté
    de la page (dossier/i/<empreinte>.<ext>, mise en cache par le navigateur) et sa source devient ce fichier ; à
    partir de la troisième, loading="lazy". Mêmes pixels, même affichage. Le contenu des <script> (corrections
    encodées) n'est jamais touché. Le fichier déposé (medias/depots/) n'est pas modifié. Renvoie la page."""
    morceaux = re.split(r"(<script\b.*?</script>)", source, flags=re.IGNORECASE | re.DOTALL)
    ecrites = {}

    def remplacer(m):
        donnees = base64.b64decode(re.sub(r"\s", "", m.group(3)))
        if len(donnees) < IMAGE_INTEGREE_MIN:
            return m.group(0)
        ext = {"jpg": "jpeg"}.get(m.group(2).lower(), m.group(2).lower())
        nom = f"{hashlib.sha256(donnees).hexdigest()[:12]}.{'jpg' if ext == 'jpeg' else ext}"
        if nom not in ecrites:
            (dossier / "i").mkdir(parents=True, exist_ok=True)
            (dossier / "i" / nom).write_bytes(donnees)
            ecrites[nom] = len(ecrites)
        balise = f"{m.group(1)}{prefixe}{nom}{m.group(4)}"
        # Une image cachée (fond de tracé « sk-bg », lu par le moteur du gabarit) ne se charge jamais en « lazy » :
        # elle reste chargée tout de suite, sinon la zone de tracé reste blanche.
        cachee = re.search(r"\shidden\b|class=\"[^\"]*\bsk-", m.group(0), re.IGNORECASE)
        if (ecrites[nom] >= IMAGES_IMMEDIATES and not cachee
                and not re.search(r"\sloading=", m.group(1), re.IGNORECASE)):
            balise = balise.replace("<img", '<img loading="lazy" decoding="async"', 1)
        return balise

    for i in range(0, len(morceaux), 2):  # indices pairs : hors <script>
        morceaux[i] = IMAGE_INTEGREE.sub(remplacer, morceaux[i])
    return "".join(morceaux)


def envelopper(source, ou, tete, haut, bas, debut_tete=""):
    """Insère debut_tete juste après <meta charset> (ou <head>), tete avant </head>, haut après <body…> et bas avant
    </body> ; le reste du fichier est inchangé."""
    reperes = Reperes(source)
    reperes.feed(source)
    reperes.close()
    if (len(reperes.fins_head) != 1 or len(reperes.debuts_body) != 1 or len(reperes.fins_body) != 1
            or len(reperes.debuts_head) != 1):
        raise ErreurConstruction(
            f"{ou} : un fichier autonome doit avoir des balises <head>, </head>, <body> et </body> explicites et "
            "uniques, pour être enveloppé sans modifier son corps."
        )
    if reperes.bases:
        raise ErreurConstruction(f"{ou} : la balise <base> d’un fichier autonome n’est pas prise en charge.")
    debut_head = reperes.meta_charset or reperes.debuts_head[0]
    fin_head, debut_body, fin_body = reperes.fins_head[0], reperes.debuts_body[0], reperes.fins_body[0]
    if not debut_head <= fin_head < debut_body <= fin_body:
        raise ErreurConstruction(f"{ou} : balises <head> et <body> dans un ordre inattendu.")
    entete = source[debut_head:fin_head]
    # 19/12/2026 (référencement) : quand l'enveloppe donne le titre et la description de la page, ceux de l'en-tête du
    # fichier sont retirés (une page = un seul <title>, une seule description). Le corps n'est jamais touché.
    if TITRE_ENTETE.search(debut_tete):
        entete = TITRE_ENTETE.sub("", entete)
    if DESCRIPTION_ENTETE.search(debut_tete):
        entete = DESCRIPTION_ENTETE.sub("", entete)
    return (source[:debut_head] + debut_tete + entete + tete + source[fin_head:debut_body]
            + haut + source[debut_body:fin_body] + bas + source[fin_body:])


TITRE_ENTETE = re.compile(r"[ \t]*<title\b[^>]*>.*?</title\s*>[ \t]*\n?", re.I | re.S)
DESCRIPTION_ENTETE = re.compile(r"[ \t]*<meta\b(?=[^>]*\bname\s*=\s*[\"']?description\b)[^>]*>[ \t]*\n?", re.I)


# ---------------------------------------------------------------------------
# Images (TRAME § 10)
# ---------------------------------------------------------------------------

class Images:
    """Images des pages publiées (TRAME § 10, lot 1e). Chacune est jugée sur son crédit, saisi dans la fiche, et sur
    la case « J'accepte le risque » :
      - crédit complet (licence de la liste fermée, et référence pour une autorisation écrite) : publiée, citée sur
        /mentions-legales/ (section Crédits) ;
      - crédit absent ou incomplet, case cochée : publiée, absente des crédits, listée « à régulariser » ;
      - sinon, ou licence hors liste, fichier introuvable ou illisible : non publiée (bandeau typographique),
        signalée « à corriger ».
    Une image ne retient jamais sa fiche. Texte alternatif vide : image décorative (alt="")."""

    def __init__(self, lecteur):
        self.lecteur = lecteur
        self.cache = lecteur.racine / ".cache" / "images"
        self.sortie = None
        self.publiees = {}
        self.evaluees = []

    def diagnostic(self, image):
        """(état, message, correction) ; état : « publiee », « a-regulariser » ou « non-publiee »."""
        fichier = image["fichier"]
        if image["probleme"]:
            return ("non-publiee", f"Image « {fichier} » : {image['probleme']}.",
                    "Choisissez de nouveau l'image dans le champ, ou retirez-la.")
        if not (self.lecteur.racine / fichier).is_file():
            return ("non-publiee", f"Image introuvable : {fichier}.",
                    "Téléversez de nouveau l'image dans le champ, ou retirez-la de la fiche.")
        licence = image["licence"]
        if licence and licence not in LICENCES:
            return ("non-publiee", f"Licence non acceptée « {licence} » pour {fichier}.",
                    "Choisissez une licence de la liste (domaine public, CC0, œuvre personnelle, autorisation écrite, "
                    "licence Pexels, Unsplash ou Pixabay, licence du sujet pour une annale) ou retirez l'image : la case de risque ne couvre pas une licence "
                    "refusée.")
        if not licence:
            manque = "licence manquante"
        elif licence == "autorisation-ecrite" and not image["reference_autorisation"]:
            manque = "référence de l’autorisation écrite manquante"
        elif licence in LICENCES_SUJET and not image["source"]:
            manque = "adresse du sujet d’origine manquante"
        elif licence in BANQUES_IMAGES and not adresse_de_banque(image["source"], licence):
            nom, hote = BANQUES_IMAGES[licence]
            manque = (f"adresse de la page de la photo sur {nom} manquante" if not image["source"] else
                      f"adresse de la page de la photo hors de {hote} : « {image['source']} »")
        else:
            manque = ""
        if not manque:
            return ("publiee", "", "")
        banque = (f" Pour une photo {BANQUES_IMAGES[licence][0]} : collez dans « Source de l'image » l'adresse de sa "
                  f"page sur {BANQUES_IMAGES[licence][1]}." if licence in BANQUES_IMAGES else "")
        if image["risque_accepte"]:
            return ("a-regulariser", f"Image {fichier} publiée sans crédit complet ({manque}), case "
                                     "« J’accepte le risque » cochée.",
                    "Complétez le crédit dès que possible (licence, auteur, adresse de la source), puis décochez la "
                    "case." + banque)
        return ("non-publiee", f"Image {fichier} sans crédit complet ({manque}) : non publiée, le bandeau "
                               "typographique la remplace.",
                "Cochez la case « J’accepte le risque : image publiée sans crédit » ou complétez le crédit." + banque)

    def evaluer(self, image):
        """Image d'une page publiée : son état décide de sa publication et des signalements."""
        if image is None or image["etat"]:
            return
        image["etat"], image["message"], image["correction"] = self.diagnostic(image)
        self.evaluees.append(image)

    def publier(self, image, profil):
        """Renvoie {alt, variantes: [{chemin, largeur, hauteur}], largeur, hauteur} et copie les variantes ; None pour
        une image non publiée."""
        if image is None or image["etat"] == "non-publiee":
            return None
        cle = (image["fichier"], profil)
        if cle not in self.publiees:
            source = self.lecteur.racine / image["fichier"]
            try:
                variantes = illustrations.variantes(source, profil, self.cache)
            except illustrations.ErreurImage as erreur:
                image["etat"] = "non-publiee"
                image["message"] = f"Image {image['fichier']} : {erreur}."
                image["correction"] = "Téléversez une autre version de l'image (JPEG, PNG ou WebP lisible)."
                return None
            dossier = Path(image["fichier"]).parent.as_posix()
            if not dossier.startswith("medias/"):
                # Image rangée dans le dossier de sa fiche (lot 1h) : publiée sous /medias/fiches/, hors des adresses
                # des pages (« medias » est un nom réservé).
                dossier = f"medias/fiches/{dossier}"
            sorties = []
            for v in variantes:
                cible = self.sortie / dossier / v["nom"]
                cible.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(v["fichier"], cible)
                sorties.append({"chemin": f"{dossier}/{v['nom']}", "largeur": v["largeur"], "hauteur": v["hauteur"]})
            self.publiees[cle] = sorties
        sorties = self.publiees[cle]
        return {"alt": image["alt"], "variantes": sorties, "largeur": sorties[0]["largeur"],
                "hauteur": sorties[0]["hauteur"]}


# ---------------------------------------------------------------------------
# Construction
# ---------------------------------------------------------------------------


def filtres_annales(annales):
    """Page d'une filière (10/12/2026) : options des filtres « spécialité ou option » (sigle ou libellé de la fiche,
    ordre alphabétique : AC, EE, ITEC, SIN ; Option A, B…) et « session » (la plus récente d'abord), avec leurs
    nombres d'annales."""
    specialites = sorted({a["specialite"] for a in annales if a["specialite"]}, key=cle_tri)
    sessions = sorted({a["session"] for a in annales if a["session"]}, reverse=True)
    return {
        "titre_specialite": "Option" if specialites and all(cle_tri(n).startswith("option") for n in specialites)
        else "Spécialité",
        "specialites": [{"valeur": n, "court": n.split(" · ")[0], "nom": NOMS_SPECIALITES.get(n, n),
                         "nb": sum(1 for a in annales if a["specialite"] == n)} for n in specialites],
        "sessions": [{"valeur": n, "nb": sum(1 for a in annales if a["session"] == n)} for n in sessions],
        "lieux": [{"valeur": n, "nb": sum(1 for a in annales if a["lieu"] == n)}
                  for n in sorted({a["lieu"] for a in annales if a["lieu"]},
                                  key=lambda n: (cle_tri(n) != "metropole", cle_tri(n)))],
    }


class Constructeur:
    def __init__(self, racine, sortie, verifications=None, precedentes=None, dernier_import=None):
        self.racine = racine
        self.sortie = sortie
        self.lecteur = Lecteur(racine)
        self.pages = []
        # Lignes du bandeau de /admin/ écrites par l'import de cette publication (lot 1h : image posée, fichier déjà
        # déposé, titre déjà utilisé), lues à côté du rapport d'import (--import rapport.md → rapport.json).
        self.dernier_import = dernier_import or []
        # Résultats du contrôle 20/20 (outils/verifier-annales.js), par fichier ; pages en ligne à la version précédente.
        self.verifications = verifications or {}
        self.precedentes = set(precedentes or ())
        self.env = Environment(
            loader=FileSystemLoader(str(GABARITS)),
            autoescape=select_autoescape(["html"]),
            undefined=StrictUndefined,
            keep_trailing_newline=True,
        )
        self.env.filters["pluriel"] = pluriel
        # Version des fichiers de _/ dans leur adresse (« commun.css?v=<empreinte> ») : un navigateur qui garde
        # l'ancienne feuille de style en cache charge la nouvelle dès qu'elle change (correctif du 11/12/2026).
        self.versions_statique = {}
        self.env.globals["v"] = lambda nom: f"?v={self.versions_statique[nom]}" if nom in self.versions_statique else ""
        self.env.filters["duree"] = duree
        self.env.filters["notion"] = lambda ident: self.notions[ident]
        self.env.filters["compte_cartes"] = compte_cartes

    # --- données ---

    def charger(self):
        self.site = charger_site(self.lecteur)
        self.themes, self.publics, ids_une = charger_catalogue(self.lecteur)
        verifier_familles(self.lecteur, self.themes)
        self.notions = charger_notions(self.lecteur)
        self.a_venir = charger_a_venir(self.lecteur)
        # Lien « Atelier » de la navigation : seulement si la section existe dans catalogue/a-venir.json.
        self.env.globals["avec_atelier"] = any(s["id"] == "atelier" for s in self.a_venir)
        self.accueil = charger_accueil(self.lecteur, self.themes)
        self.notes_images = {}
        reserves = set(NOMS_RESERVES) | {t["id"] for t in self.themes} | {p["id"] for p in self.publics}
        # Thème de repli d'une fiche sans thème (lot 1g) : celui des valeurs par défaut du dépôt rapide.
        par_id = {t["id"]: t for t in self.themes}
        self.theme_defaut = par_id.get(self.site["depot_rapide"].get("theme")) or self.themes[0]
        contenus = charger_contenus(self.lecteur, self.themes, self.publics, reserves, self.notions,
                                    self.verifications, self.theme_defaut)
        annales = charger_annales(self.lecteur, self.themes, self.publics, {p["id"] for p in self.publics},
                                  self.notions, self.verifications, self.theme_defaut)
        self.collections, self.contenus_par_id = contenus["collections"], contenus["publies"]
        self.annales = annales["publiees"]
        # Ancienne adresse /annales/<id>/ d'une annale qui a reçu son adresse propre (19/12/2026) : renvoi.
        self.renvois_annales = [(f"annales/{a['id']}/", a["chemin"]) for a in self.annales
                                if a["chemin"] != f"annales/{a['id']}/"]
        self.retenues = [*contenus["retenues"], *annales["retenues"]]
        self.brouillons = [*contenus["brouillons"], *annales["brouillons"]]
        self.nouvelles_versions = [*contenus["nouvelles_versions"], *annales["nouvelles_versions"]]
        self.notions_proposees = [*contenus["notions_proposees"], *annales["notions_proposees"]]
        self.a_completer = [*contenus["a_completer"], *annales["a_completer"]]
        self.sources_a_regulariser = annales["sources_a_regulariser"]
        self.alertes = contenus["alertes"]
        self.a_la_une = choisir_a_la_une(ids_une, self.contenus_par_id, self.alertes)
        for section in self.a_venir:
            section["contenus"] = choisir_contenus_section(section, self.contenus_par_id, self.alertes)
        self.verifier_back_office()
        # Fiche retenue alors qu'elle était en ligne : « retirée du site ».
        for signal in self.retenues:
            signal["etait_en_ligne"] = signal["chemin"] in self.precedentes

        rang_theme = {t["id"]: i for i, t in enumerate(self.themes)}
        self.collections.sort(key=lambda c: (rang_theme[c["theme"]["id"]], cle_tri(c["titre"])))
        # Ordre du catalogue : thème, collection, puis ordre de la collection ; les annales ensuite.
        self.contenus = [c for col in self.collections for c in col["contenus"]]
        self.contenus.sort(key=lambda c: rang_theme[c["theme"]["id"]])  # tri stable
        # Un thème sans contenu ni annale publiés est traité comme une filière inactive : pas de page, pas de lien.
        for t in self.themes:
            t["nb"] = sum(1 for c in self.contenus if c["theme"] is t)
            t["nb_annales"] = sum(1 for a in self.annales if a["theme"] is t)
            t["actif"] = bool(t["nb"] or t["nb_annales"])
        for p in self.publics:
            p["nb"] = sum(1 for c in self.contenus if p in c["publics"])
            p["nb_annales"] = sum(1 for a in self.annales if p in a["publics"])
            # Filière encore « Bientôt » alors qu'une carte publiée la vise : signalé, jamais bloquant.
            if not p["actif"] and (p["nb"] or p["nb_annales"]):
                visees = [c["titre"] for c in [*self.contenus, *self.annales] if p in c["publics"]]
                self.alertes.append(alerte(
                    "catalogue/publics.json", f"La filière « {p['nom']} » est inactive (« Bientôt » sur l’accueil) mais "
                    f"{pluriel(len(visees), 'page publiée la vise', 'pages publiées la visent')} : "
                    + ", ".join(f"« {v} »" for v in visees[:5]) + ".",
                    f"Passez « actif » à true pour « {p['id']} » dans catalogue/publics.json (sur GitHub), ou retirez "
                    "cette filière des fiches."))

        self.redirections_auto = []
        self.adresses_par_familles()
        self.preparer_familles()

        # Liens entre annales et contenus publiés par les notions (« Pour réviser »).
        for annale in self.annales:
            notions = set(annale["notions"])
            lies = [c for c in self.contenus if notions & set(c["notions"])]
            annale["contenus_lies"] = sorted(lies, key=lambda c: (c["type"] != "cours", cle_tri(c["titre"])))
        # Et l'inverse (audit SEO du 11/12/2026) : d'un contenu vers les annales des mêmes notions, les plus récentes
        # d'abord (ordre de self.annales), cinq au plus.
        for contenu in self.contenus:
            notions = set(contenu["notions"])
            contenu["annales_liees"] = [a for a in self.annales if notions & set(a["notions"])][:5]
        # 19/12/2026 (maillage, plan SEO) : d'un cours vers les exercices de sa collection ou des mêmes notions, d'un
        # exercice (ou d'une autre ressource) vers les cours de sa collection ou des mêmes notions ; même collection
        # d'abord, puis le plus de notions communes ; cinq exercices ou trois cours au plus.
        for contenu in self.contenus:
            notions = set(contenu["notions"])
            cours = contenu["type"] == "cours"
            voisins = [c for c in self.contenus if c is not contenu
                       and (c["collection"]["id"] == contenu["collection"]["id"] or notions & set(c["notions"]))
                       and (c["type"] != "cours" if cours else c["type"] == "cours")]
            mots = mots_du_titre(contenu["titre"])
            voisins.sort(key=lambda c: (c["collection"]["id"] != contenu["collection"]["id"],
                                        -len(notions & set(c["notions"])), -len(mots & mots_du_titre(c["titre"])),
                                        cle_tri(c["titre"])))
            contenu["contenus_voisins"] = voisins[:5 if cours else 3]

        # Images des pages publiées : crédit saisi dans la fiche, ou case de risque (classe Images). Les images des
        # brouillons sont seulement diagnostiquées, en avertissement.
        self.images = Images(self.lecteur)
        self.dates_ajout = None
        self.sources_page = {}  # chemin publié → fichiers sources (relatifs au dépôt), pour le lastmod du sitemap
        for objet in [*self.contenus, *self.annales]:
            self.images.evaluer(objet["image"])
        for theme in self.themes:
            self.images.evaluer(theme["illustration"])
            for famille in theme["tuiles"]:
                self.images.evaluer(famille["illustration"])
        for section in self.a_venir:
            self.images.evaluer(section["illustration"])
        self.images.evaluer(self.site["illustration_accueil"])
        for image in [*self.accueil["bandeau"], *self.accueil["vignettes"].values(),
                      *self.accueil["pages"].values(), *self.accueil["filieres"].values()]:
            self.images.evaluer(image)
        for signal in self.brouillons:
            if signal.get("image"):
                etat, message, correction = self.images.diagnostic(signal["image"])
                if etat != "publiee":
                    signal["erreurs"].append({"champ": "Image de la carte", "message": message,
                                              "correction": correction})

        # Images téléversées que plus aucune fiche ne cite, fichiers déposés qui n'ont pas été importés.
        citees = contenus["images_citees"] | annales["images_citees"] | {
            i["fichier"] for i in [*(t["illustration"] for t in self.themes), *(s["illustration"] for s in self.a_venir),
                                   *(f["illustration"] for t in self.themes for f in t["familles"]),
                                   self.site["illustration_accueil"], *self.accueil["bandeau"],
                                   *self.accueil["vignettes"].values(), *self.accueil["pages"].values(),
                                   *self.accueil["filieres"].values()] if i}
        self.orphelines = []
        for dossier in DOSSIERS_IMAGES:
            if (self.racine / dossier).is_dir():
                self.orphelines += [f"{dossier}/{f.name}" for f in sorted((self.racine / dossier).iterdir())
                                    if f.suffix.lower() in EXTENSIONS_IMAGES and f"{dossier}/{f.name}" not in citees]
        self.orphelines += self.images_de_fiches_orphelines(citees)
        self.non_importes = []
        if (self.racine / DOSSIER_IMPORT).is_dir():
            for fichier in sorted((self.racine / DOSSIER_IMPORT).iterdir()):
                if fichier.name.startswith(".") or fichier.suffix.lower() == ".json":
                    continue
                ou = self.lecteur.rel(fichier)
                if fichier.suffix.lower() in (".html", ".htm"):
                    problemes = controle_autonome.controler(fichier, ou)
                elif fichier.suffix.lower() in EXTENSIONS_IMAGES:
                    # Lot 1h : une image s'importe avec son fichier HTML (champ « Image de la carte » du dépôt rapide).
                    problemes = [f"{ou} : image en attente ; elle s'importe avec son fichier HTML. Si celui-ci a été "
                                 "refusé, corrigez-le et redéposez les deux ensemble (Dépôt rapide)."]
                else:
                    problemes = [f"{ou} : seuls les fichiers HTML se déposent ici."]
                self.non_importes.append({"fichier": ou, "problemes": problemes})

    def adresses_par_familles(self):
        """18/12/2026 (décision de Sébastien) : avec site.json → « adresses » : « familles », un contenu rangé dans une
        famille a pour adresse /<thème>/<famille>/<adresse>/ (fil d'Ariane Accueil > discipline > famille > ressource).
        Son ancienne adresse /<collection>/<id>/ devient une redirection. Les pages de module (?ex=) et les contenus
        sans famille gardent la leur. Une collection dont tous les contenus sont dans une même famille n'a plus de page :
        son adresse renvoie vers celle de la famille. Sans ce réglage, rien ne change (dépôts d'essai)."""
        if self.site.get("adresses") != "familles":
            return
        prises = {}
        for collection in self.collections:
            familles = set()
            for c in collection["contenus"]:
                f = c["famille"]
                if not f:
                    familles.add(None)
                    continue
                t = c["theme"]
                familles.add((t["id"], f["id"]))
                ancien, nouveau = c["chemin"], f"{t['id']}/{f['id']}/{c['adresse']}/"
                if nouveau in prises:
                    raise ErreurConstruction(
                        f"{c['source']} : l'adresse /{nouveau} est déjà celle de « {prises[nouveau]} ».",
                        "Donnez à l'un des deux contenus une autre « adresse » dans son contenu.json (sur GitHub).")
                prises[nouveau] = c["titre"]
                c["chemin"] = nouveau
                if ancien != nouveau and ancien not in c["anciennes_adresses"]:
                    c["anciennes_adresses"].append(ancien)
                famille_chemin = f"{t['id']}/{f['id']}/"
                c["retour"] = {"sens": "Toute la famille", "libelle": f["nom"], "chemin": famille_chemin}
                c["fil"] = [{"libelle": t["court"], "chemin": f"{t['id']}/"},
                            {"libelle": f["nom"], "chemin": famille_chemin}, {"libelle": c["titre"], "chemin": None}]
            if len(familles) == 1 and None not in familles:
                theme_id, famille_id = familles.pop()
                collection["chemin"] = f"{theme_id}/{famille_id}/"
                collection["sans_page"] = True
                self.redirections_auto.append((f"{collection['id']}/", collection["chemin"]))

    def preparer_familles(self):
        """Lot 3a : un thème de plus de SEUIL_FAMILLES contenus publiés, et qui a des familles, est présenté par tuiles :
        une par famille ayant des contenus publiés, puis « Autres » (contenus sans famille). Une tuile mène à la page
        de la famille (/<thème>/<famille>/), ou à la page de sa collection quand tous ses contenus en viennent. Ordre
        d'une famille : celui d'une collection (ordre_par_defaut), puis l'ordre des collections dans la famille."""
        collections_par_id = {c["id"]: c for c in self.collections}
        rang_collection = {c["id"]: i for i, c in enumerate(self.collections)}
        for t in self.themes:
            for f in t["familles"]:
                for col in f["collections"]:
                    autre = collections_par_id.get(col)
                    if autre and autre["contenus"] and not any(c["theme"] is t for c in autre["contenus"]):
                        self.alertes.append(alerte(
                            "catalogue/themes.json", f"La collection « {col} » (thème « {autre['theme']['nom']} ») "
                            f"est rangée dans la famille « {f['nom']} » du thème « {t['nom']} » : aucun de ses contenus "
                            f"n’est du thème « {t['nom']} », la famille ne les montre pas.",
                            f"Dans /admin/ (Thèmes → Familles), rangez-la dans une famille du thème "
                            f"« {autre['theme']['nom']} »."))
        connues = {f"{t['id']}/{f['id']}" for t in self.themes for f in t["familles"]}
        for c in self.contenus:
            for cle in c["aussi_dans"]:
                if cle not in connues:
                    self.alertes.append(alerte(
                        c["source"], f"« aussi_dans » de « {c['titre']} » : famille inconnue « {cle} », ignorée.",
                        f"Écrivez « thème/famille » parmi : {', '.join(sorted(connues))}."))
        for t in self.themes:
            t["avec_familles"] = bool(t["familles"]) and t["nb"] > SEUIL_FAMILLES
            t["tuiles"] = []
            if not t["avec_familles"]:
                continue
            du_theme = [c for c in self.contenus if c["theme"] is t]
            autres = {"id": FAMILLE_AUTRES[0], "nom": FAMILLE_AUTRES[1], "theme_id": t["id"], "autres": True,
                      "collections": [], "illustration": None}
            for c in du_theme:
                c["famille_filtre"] = (c["famille"] or autres)["id"]  # filtre Famille du catalogue
            for f in [*t["familles"], autres]:
                contenus = [c for c in du_theme if (c["famille"] or autres) is f]
                # 18/12/2026 : cartes d'autres familles (« aussi_dans »), sans page en double : elles mènent à leur
                # adresse unique.
                cle = f"{t['id']}/{f['id']}"
                contenus += [c for c in self.contenus if cle in c["aussi_dans"] and c not in contenus]
                if not contenus:
                    continue
                place = {col: i for i, col in enumerate(f["collections"])}
                contenus.sort(key=lambda c: (
                    RANG_TYPE.get(c["type"], 2), c["niveau"] or 99,
                    place.get(c["collection"]["id"], len(place) + rang_collection[c["collection"]["id"]]),
                    c["position"]))
                collections = list(dict.fromkeys(c["collection"]["id"] for c in contenus))
                une_seule = len(collections) == 1 and self.site.get("adresses") != "familles"
                f.update({
                    "contenus": contenus,
                    "nb": len(contenus),
                    "repartition": repartition(contenus),
                    "exemples": [c["titre"] for c in contenus[:3]],
                    "page": not une_seule,
                    "chemin": f"{collections[0]}/" if une_seule else f"{t['id']}/{f['id']}/",
                    "sections": sections_famille(contenus),
                })
                t["tuiles"].append(f)

    def images_de_fiches_orphelines(self, citees):
        """Lot 1h : images rangées dans le dossier d'une fiche (contenus/, annales/), comme Sveltia les enregistrait
        pour la rubrique Contenus, que ni la fiche ni une page du même dossier (contenu natif ou repris, qui peut
        afficher ses propres images) ne citent plus."""
        orphelines = []
        for racine in ("contenus", "annales"):
            if not (self.racine / racine).is_dir():
                continue
            for image in sorted((self.racine / racine).rglob("*")):
                if not image.is_file() or image.suffix.lower() not in EXTENSIONS_IMAGES:
                    continue
                chemin = self.lecteur.rel(image)
                if chemin in citees:
                    continue
                pages = [f for f in image.parent.iterdir() if f.suffix.lower() in (".html", ".htm", ".md", ".css")]
                if any(image.name in f.read_text(encoding="utf-8", errors="replace") for f in pages):
                    continue
                orphelines.append(chemin)
        return orphelines

    def verifier_back_office(self):
        """Le back-office /admin/ demande le paquet npm @sveltia/cms et admin/config.yml."""
        self.admin_config = self.racine / "admin" / "config.yml"
        if not self.admin_config.is_file():
            self.admin_config = DEPOT / "admin" / "config.yml"  # dépôts factices des tests
        if not self.admin_config.is_file():
            raise ErreurConstruction("Fichier manquant : admin/config.yml (configuration du back-office).")
        manifeste = SVELTIA / "package.json"
        if not (SVELTIA / "dist" / "sveltia-cms.js").is_file() or not manifeste.is_file():
            raise ErreurConstruction(
                "le back-office ne peut pas être construit : le paquet npm @sveltia/cms est introuvable "
                f"({SVELTIA}). Lancez « npm ci » (ou « npm install ») à la racine du dépôt, puis recommencez."
            )
        self.sveltia_version = json.loads(manifeste.read_text(encoding="utf-8"))["version"]
        # Dépôt GitHub (backend.repo de admin/config.yml) : le bandeau d'état interroge son API publique.
        depot = re.search(r"^\s+repo:\s*([\w.-]+/[\w.-]+)\s*$", self.admin_config.read_text(encoding="utf-8"), re.M)
        self.depot_github = depot.group(1) if depot else ""
        # Modules servis par le site (MODULES_ADMIN) : l'adresse unpkg attendue porte la version écrite dans le script.
        script = (SVELTIA / "dist" / "sveltia-cms.js").read_text(encoding="utf-8")
        racine_modules = SVELTIA.parent.parent if SVELTIA.parent.name.startswith("@") else SVELTIA.parent
        self.modules_admin = []
        for paquet, fichiers in MODULES_ADMIN.items():
            attendu = re.search(f'(?:"{re.escape(paquet)}"|\\b{re.escape(paquet)}):`' + r"\^?([0-9][0-9.]*)`", script)
            dossier = racine_modules / paquet
            if attendu and all((dossier / f).is_file() for f in fichiers):
                self.modules_admin.append({
                    "dossier": dossier, "fichiers": fichiers, "nom": paquet.split("/")[-1],
                    "adresse": f"https://unpkg.com/{paquet}@{attendu.group(1)}/",
                })

    def ecrire_admin(self):
        """/admin/ : script et morceaux de Sveltia CMS (sans .map), traduction française, configuration, page."""
        cible = self.sortie / "admin"
        (cible / "locales").mkdir(parents=True)
        dist = SVELTIA / "dist"
        shutil.copy2(dist / "sveltia-cms.js", cible / "sveltia-cms.js")
        shutil.copytree(dist / "chunks", cible / "chunks", ignore=shutil.ignore_patterns("*.map"))
        shutil.copy2(SVELTIA / "locales" / "fr.json", cible / "locales" / "fr.json")
        # Licence MIT de Sveltia CMS, à joindre à toute copie du logiciel.
        shutil.copy2(SVELTIA / "LICENSE.txt", cible / "LICENSE.txt")
        shutil.copy2(self.admin_config, cible / "config.yml")
        for module in self.modules_admin:
            for fichier in module["fichiers"]:
                destination = cible / "modules" / module["nom"] / fichier
                destination.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(module["dossier"] / fichier, destination)
        page = self.env.get_template("admin.html").render(site=self.site, version=self.sveltia_version,
                                                          modules=self.modules_admin, depot=self.depot_github)
        (cible / "index.html").write_text(page, encoding="utf-8")
        # Bandeau d'état et champ « Télécharger pour tester » (admin/admin.js), avec les jetons de couleur et de police
        # de statique/commun.css (leurs valeurs ne sont écrites que là).
        shutil.copy2(DEPOT / "admin" / "admin.js", cible / "admin.js")
        css = (DEPOT / "statique" / "commun.css").read_text(encoding="utf-8")
        jetons = re.search(r":root\s*\{[^}]*\}", css)
        (cible / "admin.css").write_text(
            "/* Jetons copiés de statique/commun.css par outils/construire.py. */\n" + (jetons.group(0) if jetons else "")
            + "\n\n" + (DEPOT / "admin" / "admin.css").read_text(encoding="utf-8"), encoding="utf-8")
        # État de la publication, lu par le bandeau.
        (cible / "etat.json").write_text(json.dumps(self.etat(), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    def preparer_images(self):
        self.images.sortie = self.sortie
        for objet in [*self.contenus, *self.annales]:
            objet["image_publiee"] = self.images.publier(objet["image"], "carte")
        for theme in self.themes:
            theme["planche"] = self.images.publier(theme["illustration"], "theme")
            theme["vignette"] = self.images.publier(theme["illustration"], "vignette")
            for famille in theme["tuiles"]:
                famille["image_publiee"] = self.images.publier(famille["illustration"], "carte")
        for section in self.a_venir:
            section["planche"] = self.images.publier(section["illustration"], "theme")
            section["vignette"] = self.images.publier(section["illustration"], "vignette")
        self.site["planche_accueil"] = self.images.publier(self.site["illustration_accueil"], "accueil")
        self.accueil["photos"] = [p for p in (self.images.publier(b, "bandeau") for b in self.accueil["bandeau"]) if p]
        self.accueil["vignettes_publiees"] = {k: self.images.publier(v, "vignette-photo")
                                              for k, v in self.accueil["vignettes"].items()}
        self.accueil["pages_publiees"] = {k: self.images.publier(v, "bandeau") for k, v in self.accueil["pages"].items()}
        # 18/12/2026 (Sébastien) : la tuile Annales d'une page de discipline porte la photo du bandeau de la page
        # Annales (accueil.json → pages.annales), recadrée comme une carte.
        bandeau_annales = self.accueil["pages"].get("annales")
        self.accueil["annales_carte"] = self.images.publier(
            {**bandeau_annales, "alt": bandeau_annales.get("alt") or "Bureau avec un ordinateur portable et un carnet"},
            "carte") if bandeau_annales else None
        self.accueil["filieres_publiees"] = {k: self.images.publier(v, "vignette-photo")
                                             for k, v in self.accueil["filieres"].items()}

    # --- écriture ---

    def preparer_sortie(self):
        """Prépare un dossier de travail voisin de la sortie : la sortie n'est remplacée qu'en fin de construction
        réussie, si bien qu'une construction arrêtée ne laisse jamais un site à moitié écrit."""
        sortie = self.sortie
        if sortie == self.racine or sortie in self.racine.parents:
            raise ErreurConstruction(f"Dossier de sortie refusé : {sortie}.")
        if sortie.exists():
            if not sortie.is_dir():
                raise ErreurConstruction(f"La sortie {sortie} existe et n’est pas un dossier.")
            if any(sortie.iterdir()) and not (sortie / "sitemap.xml").is_file():
                raise ErreurConstruction(
                    f"Le dossier {sortie} n’est pas vide et ne ressemble pas à un site construit : supprimez-le à la main."
                )
        self.travail = sortie.with_name(sortie.name + ".en-cours")
        if self.travail.exists():
            shutil.rmtree(self.travail)
        self.travail.mkdir(parents=True)
        self.sortie = self.travail
        self.sortie_finale = sortie

    def publier_sortie(self):
        if self.sortie_finale.exists():
            shutil.rmtree(self.sortie_finale)
        self.travail.rename(self.sortie_finale)
        self.sortie = self.sortie_finale

    def prefixe(self, chemin):
        """Chemin relatif vers la racine du site ; absolu pour 404.html, servie à n'importe quelle adresse."""
        if chemin == "404.html":
            return self.site["base"]
        profondeur = chemin.count("/")
        return "../" * profondeur if profondeur else "./"

    def url_absolue(self, chemin):
        return self.site["origine"] + self.site["base"] + chemin

    def referencement(self, chemin, titre, description, ressource=None, fil=None, faq=None):
        """Audit SEO du 11/12/2026 : adresse canonique, aperçu de partage (Open Graph) et données structurées
        (BreadcrumbList ; LearningResource pour un contenu ou une annale). Adresses absolues, construites depuis
        site.json (origine + base) ; aucune requête vers un tiers. L'image de partage est la vignette de carte."""
        url = self.url_absolue(chemin)
        image = None
        if ressource and ressource.get("image_publiee"):
            image = self.url_absolue(max(ressource["image_publiee"]["variantes"], key=lambda v: v.get("largeur", 0))["chemin"])
        graphe = []
        if fil:
            elements = [{"libelle": "Accueil", "chemin": ""}, *fil]
            graphe.append({
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": i, "name": e["libelle"],
                     **({"item": self.url_absolue(e["chemin"])} if e["chemin"] is not None else {})}
                    for i, e in enumerate(elements, 1)
                ],
            })
        if ressource:
            objet = {
                "@type": "LearningResource",
                "name": ressource["titre"],
                "description": couper(description, DESCRIPTION_PAGE_MAX),
                "url": url,
                "inLanguage": "fr",
                "isAccessibleForFree": True,
                "learningResourceType": ressource["type_nom"],
                "educationalLevel": [p["nom"] for p in ressource["publics"]],
                "publisher": {"@type": "Organization", "name": self.site["nom"],
                              "url": self.url_absolue("")},
            }
            if image:
                objet["image"] = image
            credit = ressource.get("credit")
            if credit and credit.get("url"):
                objet["isBasedOn"] = credit["url"]
            if ressource.get("mis_a_jour"):
                objet["dateModified"] = str(ressource["mis_a_jour"])
            graphe.append(objet)
        if faq:
            # Questions et réponses visibles sur la page (référencement par les IA, 12/12/2026).
            graphe.append({"@type": "FAQPage", "mainEntity": [
                {"@type": "Question", "name": q["q"], "acceptedAnswer": {"@type": "Answer", "text": q["r"]}}
                for q in faq]})
        donnees = ""
        if graphe:
            # « </ » échappé : le bloc ne peut pas fermer la balise <script> qui le contient.
            donnees = json.dumps({"@context": "https://schema.org", "@graph": graphe}, ensure_ascii=False,
                                 separators=(",", ":")).replace("</", "<\\/")
        return {"url": url, "titre": titre, "description": couper(description, DESCRIPTION_PAGE_MAX),
                "image": image, "type": "article" if ressource else "website", "donnees": donnees}

    def ecrire(self, chemin, texte):
        cible = self.sortie / (chemin if chemin.endswith(".html") else chemin + "index.html")
        cible.parent.mkdir(parents=True, exist_ok=True)
        cible.write_text(texte, encoding="utf-8")

    def rendre(self, gabarit, chemin, titre, description, registre="atelier", hors_index=False, **contexte):
        """hors_index : page noindex, hors du sitemap (catalogue, décision de Sébastien du 11/12/2026)."""
        page = self.env.get_template(gabarit).render(
            site=self.site,
            racine=self.prefixe(chemin),
            chemin=chemin,
            url_absolue=self.url_absolue(chemin),
            # Lot 1g : titre raccourci entre deux mots (60 caractères au plus) avant le suffixe du site ;
            # description de 160 caractères au plus, coupée en fin de phrase ou entre deux mots.
            titre_document=titre if chemin == "" else f"{couper(titre, TITRE_PAGE_MAX)} - {self.site['nom']}",
            description=couper(description, DESCRIPTION_PAGE_MAX),
            registre=registre,
            avec_bande=contexte.pop("avec_bande", registre == "atelier"),
            rubrique=contexte.pop("rubrique", ""),
            hors_index=hors_index,
            ref=None if chemin == "404.html" or hors_index else self.referencement(
                chemin, titre, description, contexte.get("c"), contexte.get("fil") or (contexte.get("c") or {}).get("fil"),
                contexte.get("faq")),
            **contexte,
        )
        self.ecrire(chemin, page)
        if chemin != "404.html" and not hors_index:
            self.pages.append(chemin)

    # --- pages ---

    def construire(self):
        self.charger()
        self.preparer_sortie()
        try:
            # gabarits/ vient toujours de ce dépôt ; statique/ aussi quand le dépôt lu n'en a pas (dépôts de test).
            statique = self.racine / "statique" if (self.racine / "statique").is_dir() else DEPOT / "statique"
            shutil.copytree(statique, self.sortie / "_")
            alleger_statique(self.sortie / "_")
            self.versions_statique = {f.name: hashlib.sha256(f.read_bytes()).hexdigest()[:10]
                                      for f in (self.sortie / "_").glob("*.*") if f.suffix in (".css", ".js")}
            self.preparer_images()
            self.page_accueil()
            self.page_catalogue()
            for theme in self.themes:
                if theme["actif"]:
                    self.page_theme(theme)
                for famille in theme["tuiles"]:
                    if famille["page"]:
                        self.page_famille(theme, famille)
            for public in self.publics:
                self.page_public(public)
            for collection in self.collections:
                # Lot 1g : une collection sans contenu publié (ses contenus sont en brouillon, ou elle vient d'être
                # créée par l'import) n'a pas de page, comme un thème sans contenu.
                if collection["contenus"] and not collection.get("sans_page"):
                    self.page_collection(collection)
                for contenu in [*collection["contenus"], *collection["modules"]]:
                    if contenu.get("dans_module"):
                        self.page_exercice_module(contenu, collection)
                    elif contenu["page"]:
                        self.page_contenu(contenu)
                self.pages_de_correspondance(collection)
            self.pages_annales()
            for annale in self.annales:
                self.page_annale(annale)
            for section in self.a_venir:
                if section["contenus"]:
                    self.page_rubrique(section)
                else:
                    self.page_a_venir(section)
            self.pages_service()
            self.pages_des_anciennes_adresses()
            self.pages_des_redirections()
            self.ecrire_admin()  # hors du sitemap : self.pages n'en garde pas trace
            self.ecrire_sitemap_robots()
        except BaseException:
            shutil.rmtree(self.travail, ignore_errors=True)
            raise
        self.publier_sortie()
        return self.bilan()

    def page_accueil(self):
        self.rendre(
            "accueil.html", "",
            f"{self.site['nom']} - Annales corrigées et cours SI, STI2D, BTS",
            "Cours, exercices interactifs et annales corrigées de sciences industrielles pour le bac SI, STI2D et le "
            "BTS. Gratuit, sans compte, utilisable en classe.",
            registre="vitrine", avec_bande=False, rubrique="accueil", faq=self.faq_accueil(),
            titres=self.site["titres_accueil"], accroches=self.site["accroches_accueil"], nb_contenus=len(self.contenus),
            photos=self.accueil["photos"], disciplines=self.disciplines_accueil(), rangees=self.rangees_accueil(),
        )

    def disciplines_accueil(self):
        """Vignettes sous le bandeau : un thème actif par vignette, puis Annales, Labo et Atelier (photo, sinon bandeau
        typographique)."""
        photos = self.accueil["vignettes_publiees"]
        liste = [{"nom": t["nom"], "chemin": f"{t['id']}/", "photo": photos.get(t["id"]), "nb": t["nb"] + t["nb_annales"]}
                 for t in self.themes if t["actif"]]
        if self.annales:
            liste.append({"nom": "Annales", "chemin": "annales/", "photo": photos.get("annales"), "nb": len(self.annales)})
        liste.append({"nom": "Labo", "chemin": "labo/", "photo": photos.get("labo"), "nb": None})
        if self.env.globals["avec_atelier"]:
            liste.append({"nom": "Atelier", "chemin": "atelier/", "photo": photos.get("atelier"), "nb": None})
        return liste

    def note_illustration(self, carte):
        """Note de 0 à 1 de l'image d'une carte (11/12/2026, en attendant le chantier des illustrations) : part de
        pixels colorés et de pixels non blancs. Photo ou rendu 3D en couleur : note haute ; schéma au trait sur fond
        blanc : note basse ; carte sans image (bandeau) : -1. Sert à mettre en avant à l'accueil les mieux illustrées."""
        image = carte.get("image_publiee")
        if not image:
            return -1.0
        cle = image["variantes"][0]["chemin"]
        if cle not in self.notes_images:
            from PIL import Image
            try:
                with Image.open(self.sortie / cle) as ouverte:
                    petite = ouverte.convert("RGB").resize((64, 36))
            except OSError:
                self.notes_images[cle] = 0.0
                return 0.0
            pixels = list(petite.getdata())
            colores = sum(1 for r, v, b in pixels if max(r, v, b) - min(r, v, b) > 40) / len(pixels)
            pleins = sum(1 for r, v, b in pixels if (r + v + b) / 3 < 215) / len(pixels)
            self.notes_images[cle] = round(0.6 * colores + 0.4 * pleins, 3)
        return self.notes_images[cle]

    def mieux_illustrees(self, cartes):
        """Les cartes les mieux illustrées d'abord (tri stable : à note égale, l'ordre d'origine est gardé)."""
        return sorted(cartes, key=lambda c: -self.note_illustration(c))

    def visites(self, periode):
        """Visites par chemin (sans la base du site ni barres obliques) sur la période (« 7 » ou « 30 » jours),
        d'après .cache/audience.json. Sans fichier (pas de jeton, essai local, dépôt factice) : {}."""
        fichier = self.racine / ".cache" / "audience.json"
        try:
            brutes = json.loads(fichier.read_text(encoding="utf-8"))["periodes"][periode]
        except (OSError, ValueError, KeyError, TypeError):
            return {}
        base = self.site["base"].strip("/")
        visites = {}
        correspondances = self.correspondances_audience()
        if not isinstance(brutes, dict):
            return visites
        for chemin, nb in brutes.items():
            if not isinstance(chemin, str) or not isinstance(nb, int):
                continue
            chemin = chemin.strip("/")
            if base and (chemin == base or chemin.startswith(base + "/")):
                chemin = chemin[len(base):].strip("/")
            chemin = correspondances.get(chemin, chemin)
            visites[chemin] = visites.get(chemin, 0) + nb
        return visites

    def correspondances_audience(self):
        """19/12/2026 : ancienne adresse → adresse actuelle (chemins sans barres obliques), pour compter les visites
        d'une page avant un changement d'adresse (adresses par familles, adresse propre des annales, redirections
        du catalogue, anciennes adresses des fiches). Sans cela, le Top 10 se vide à chaque changement d'adresse."""
        brutes = [*self.redirections_auto, *self.renvois_annales]
        fichier = self.racine / "catalogue" / "redirections.json"
        if fichier.is_file():
            try:
                brutes += list((json.loads(fichier.read_text(encoding="utf-8")).get("redirections") or {}).items())
            except (OSError, ValueError, AttributeError):
                pass
        modules = [m for col in self.collections for m in col.get("modules", [])]
        for contenu in [*self.contenus, *modules]:
            brutes += [(a, contenu["chemin"]) for a in contenu.get("anciennes_adresses") or []]
        table = {}
        for ancienne, cible in brutes:
            if isinstance(ancienne, str) and isinstance(cible, str) and ancienne.strip("/"):
                table[ancienne.strip("/")] = cible.strip("/")
        for ancienne in table:  # chaînes de renvois (ancienne → intermédiaire → actuelle), sans boucle
            cible, vues = table[ancienne], {ancienne}
            while cible in table and cible not in vues:
                vues.add(cible)
                cible = table[cible]
            table[ancienne] = cible
        return table

    def par_audience(self, cartes, periode):
        """Cartes classées par visites sur la période (« 7 » ou « 30 » jours), d'après .cache/audience.json.
        Sans fichier (pas de jeton, essai local, dépôt factice) : aucune carte, la rangée est masquée."""
        par_chemin = {c["chemin"].strip("/"): c for c in cartes}
        compte = {}
        for chemin, nb in self.visites(periode).items():
            carte = par_chemin.get(chemin)
            if carte is not None:
                compte[chemin] = (compte.get(chemin, (0, carte))[0] + nb, carte)
        classees = sorted(compte.values(), key=lambda x: -x[0])
        return [c for nb, c in classees if nb >= AUDIENCE_SEUIL]

    def rangees_accueil(self):
        """Rangées de cartes de l'accueil, dans l'ordre de catalogue/accueil.json ; une rangée vide n'est pas affichée
        (« Top 10 » et « Ressources populaires » restent vides tant qu'aucun classement n'est saisi)."""
        cartes = [c for c in [*self.contenus, *self.annales] if not c.get("module")]
        par_id = {c["id"]: c for c in cartes}
        resultat = []
        for r in self.accueil["rangees"]:
            elements, genre = [], "cartes"
            if r["source"] == "a-la-une":
                elements = self.mieux_illustrees(list(self.a_la_une))
            elif r["source"] == "liste":
                elements = [par_id[i.strip("/").split("/")[-1]] for i in r["contenus"]
                            if i.strip("/").split("/")[-1] in par_id][:10 if r["classement"] else CARTES_RANGEE]
            elif r["source"] == "type":
                elements = [c for c in self.contenus if c["type"] in r["types"] and not c.get("module")]
                elements = self.mieux_illustrees(elements)[:CARTES_RANGEE]
            elif r["source"] == "recents":
                if self.dates_ajout is None:
                    self.dates_ajout = dates_ajout(self.racine)
                datees = [(self.dates_ajout.get(c["source"]) or c.get("mis_a_jour") or "", c) for c in cartes]
                elements = [c for d, c in sorted((x for x in datees if x[0]), key=lambda x: x[0], reverse=True)]
                # Seulement les cartes illustrées (11/12/2026), les plus récentes d'abord.
                elements = [c for c in elements if c.get("image_publiee")][:CARTES_RANGEE]
            elif r["source"] == "annales":
                elements = self.mieux_illustrees(self.annales)[:CARTES_RANGEE]
            elif r["source"] == "a-venir":
                genre = "a-venir"
                photos = self.accueil["vignettes_publiees"]
                elements = [{**s, "photo": photos.get(s["id"])} for s in self.a_venir if not s.get("contenus")]
            elif r["source"] == "audience":
                elements = self.par_audience(cartes, r["periode"])[:10 if r["classement"] else CARTES_RANGEE]
                if len(elements) < AUDIENCE_MINIMUM:
                    elements = []
            elif r["source"] == "notions":
                genre = "notions"
                compte = {}
                for c in cartes:
                    for n in c.get("notions") or []:
                        compte[n] = compte.get(n, 0) + 1
                elements = [{"nom": self.notions[n], "nb": nb} for n, nb in
                            sorted(compte.items(), key=lambda x: -x[1]) if n in self.notions][:CARTES_RANGEE]
            elif r["source"] == "thematiques":
                for t in self.rangees_thematiques():
                    resultat.append({**t, "classement": False, "id": f"rangee-{len(resultat) + 1}"})
                continue
            if elements:
                resultat.append({"titre": r["titre"], "genre": genre, "classement": r["classement"],
                                 "elements": elements, "tout": None, "id": f"rangee-{len(resultat) + 1}"})
        return resultat

    def rangees_thematiques(self):
        """Refonte de l'accueil (décision de Sébastien, 14/12/2026) : une rangée par discipline active, avec les cartes
        de ses familles (pas les ressources), puis Annales, Labo et Atelier. Rangées et cartes classées par visites
        GoatCounter sur 30 jours : une discipline compte sa page, celles de ses familles et de ses ressources (page du
        module comprise) ; une famille, sa page et ses ressources. Sous AUDIENCE_SEUIL visites, un élément compte 0 :
        tant que les données sont maigres, l'ordre par défaut (catalogue/themes.json, puis Annales, Labo, Atelier)
        est gardé (tri stable)."""
        visites = self.visites("30")

        def score(chemins):
            total = sum(visites.get(c.strip("/"), 0) for c in set(chemins))
            return total if total >= AUDIENCE_SEUIL else 0

        def chemins_contenus(contenus):
            liste = []
            for c in contenus:
                liste.append(c["chemin"])
                if c.get("dans_module"):  # visites de la page du module (anciennes adresses ?ex= ou #ancre)
                    liste.append(f"{c['collection']['id']}/{DOSSIER_MODULE}/")
            return liste

        rangees = []
        for t in self.themes:
            if not t["actif"] or not t.get("tuiles"):
                continue
            familles = []
            # « Autres » (contenus sans famille, sans illustration) reste sur la page du thème, pas à l'accueil.
            for f in (x for x in t["tuiles"] if not x.get("autres")):
                chemins = [f["chemin"], *chemins_contenus(f["contenus"])]
                familles.append((score(chemins), f, chemins))
            familles.sort(key=lambda x: -x[0])
            chemins_theme = [f"{t['id']}/", *(c for _, _, ch in familles for c in ch)]
            rangees.append((score(chemins_theme), {
                "titre": t["nom"], "genre": "familles", "tout": f"{t['id']}/",
                "elements": [{**f, "theme_court": t["court"]} for _, f, _ in familles]}))
        if self.annales:
            annales = self.mieux_illustrees(self.annales)
            par_visites = sorted(annales, key=lambda a: -score([a["chemin"]]))
            chemins = ["annales/", *(a["chemin"] for a in self.annales),
                       *(c for c in visites if c == "annales" or c.startswith("annales/"))]
            rangees.append((score(chemins), {"titre": "Annales", "genre": "cartes", "tout": "annales/",
                                             "elements": par_visites[:CARTES_RANGEE]}))
        for section in self.a_venir:
            contenus = section.get("contenus") or []
            if not contenus:
                continue
            par_visites = sorted(contenus, key=lambda c: -score(chemins_contenus([c])))
            chemins = [section["chemin"], *chemins_contenus(contenus)]
            rangees.append((score(chemins), {"titre": section["titre"], "genre": "cartes", "tout": section["chemin"],
                                             "elements": par_visites}))
        rangees.sort(key=lambda x: -x[0])
        return [r for _, r in rangees if r["elements"]]

    def page_catalogue(self):
        cartes = [*self.contenus, *self.annales]

        def compte(test):
            return sum(1 for c in cartes if test(c))

        niveaux = sorted({c["niveau"] for c in cartes if c["niveau"]})
        types = [*TYPES.items(), TYPE_ANNALE] if self.annales else list(TYPES.items())
        options = {
            # Un thème sans carte publiée est affiché « bientôt », comme une filière inactive.
            "themes": [{"valeur": t["id"], "libelle": t["nom"], "nb": compte(lambda c, t=t: c["theme"] is t),
                        "inactif": not t["actif"]} for t in self.themes],
            "types": [{"valeur": k, "libelle": v, "nb": compte(lambda c, k=k: c["type"] == k), "inactif": False}
                      for k, v in types],
            # Une filière encore « bientôt » devient choisissable dès qu'elle a une carte (une annale, par exemple).
            "publics": [{"valeur": p["id"], "libelle": p["nom"], "nb": compte(lambda c, p=p: p in c["publics"]),
                         "inactif": not p["actif"] and not compte(lambda c, p=p: p in c["publics"])}
                        for p in self.publics],
            "niveaux": [{"valeur": str(n), "libelle": f"Niveau {n}", "nb": compte(lambda c, n=n: c["niveau"] == n),
                         "inactif": False} for n in niveaux],
            # Lot 3a : familles des thèmes présentés par familles, proposées seulement quand leur thème est choisi.
            "familles": [{"valeur": f["id"], "libelle": f["nom"], "nb": f["nb"], "theme": t["id"], "inactif": False}
                         for t in self.themes for f in t["tuiles"]],
        }
        self.rendre(
            "catalogue.html", "catalogue/", "Catalogue",
            "Tous les contenus de sciences industrielles : cours, exercices, activités, études de cas, QCM, "
            "formulaires et annales, à filtrer par thème, type, filière et niveau.",
            rubrique="catalogue", contenus=cartes, options=options, avec_annales=bool(self.annales),
            # Décision de Sébastien (11/12/2026) : un seul chemin (accueil, thème, famille, contenu). Le catalogue sort
            # du menu ; il reste la page des résultats de la recherche, non indexée et hors du sitemap.
            hors_index=True,
        )

    def groupes(self, test):
        groupes = []
        for collection in self.collections:
            contenus = [c for c in collection["contenus"] if test(c)]
            if contenus:
                groupes.append({"collection": collection, "contenus": contenus})
        return groupes

    def page_theme(self, theme):
        exemples = ", ".join(theme["exemples"])
        if theme["avec_familles"]:
            # Lot 3a : une tuile par famille, aucune carte de contenu ; les annales du thème ont leur tuile.
            familles = [f for f in theme["tuiles"] if not f["autres"]]
            self.rendre(
                "theme.html", f"{theme['id']}/", theme["nom"],
                f"{theme['nom']} : {exemples}. {pluriel(len(familles), 'famille')} de cours et d’exercices de sciences "
                "industrielles.",
                h1=theme["nom"], theme=theme,
                lignes=[f"{exemples} · {pluriel(len(familles), 'famille')} · "
                        f"{compte_cartes(theme['nb'], theme['nb_annales'])}"],
                annales=[a for a in self.annales if a["theme"] is theme], planche=theme["planche"],
                image_annales=self.accueil.get("annales_carte"),
            )
            return
        self.rendre(
            "liste.html", f"{theme['id']}/", theme["nom"],
            f"{theme['nom']} : {exemples}. Cours et exercices de sciences industrielles.",
            h1=theme["nom"], lignes=[f"{exemples} · {compte_cartes(theme['nb'], theme['nb_annales'])}"],
            groupes=self.groupes(lambda c: c["theme"] is theme),
            annales=[a for a in self.annales if a["theme"] is theme], lien_annales="annales/",
            message_vide="Contenus en préparation pour ce thème.", planche=theme["planche"],
        )

    def page_famille(self, theme, famille):
        """Lot 3a : /<thème>/<famille>/ : fil d'Ariane, puis les contenus par sections (SECTIONS_FAMILLE)."""
        homonymes = sum(1 for f in theme["tuiles"] if f["nom"] == famille["nom"])
        nom = famille["nom"] if homonymes == 1 else f"{famille['nom']} ({famille['id']})"
        self.rendre(
            "famille.html", famille["chemin"], f"{nom} - {theme['court']}",
            f"{nom} ({theme['nom']}) : {famille['repartition']}, corrigés et interactifs. "
            + ", ".join(famille["exemples"]) + ".",
            h1=famille["nom"], theme=theme, famille=famille,
            fil=[{"libelle": theme["court"], "chemin": f"{theme['id']}/"}, {"libelle": famille["nom"], "chemin": None}],
        )

    def page_public(self, public):
        if public["actif"]:
            ligne = compte_cartes(public["nb"], public["nb_annales"])
        else:
            ligne = "Bientôt : les contenus de cette filière sont en préparation."
        self.rendre(
            "liste.html", f"{public['id']}/", public["nom"],
            f"Cours, exercices et études de cas de sciences industrielles pour {public['nom']}.",
            h1=public["nom"], lignes=[ligne],
            groupes=self.groupes(lambda c: public in c["publics"]),
            annales=[a for a in self.annales if public in a["publics"]], lien_annales=f"annales/{public['id']}/",
            message_vide="Contenus en préparation pour cette filière.", planche=None,
        )

    def page_collection(self, collection):
        self.rendre(
            "collection.html", f"{collection['id']}/", collection["titre"], collection["description"],
            collection=collection, sections=sections_famille(collection["contenus"]),
        )

    def page_contenu(self, contenu):
        source = contenu["html"].read_text(encoding="utf-8")
        chemin = contenu["chemin"]
        if contenu["mode"] == "natif":
            if re.search(r"<\s*(html|head|body)[\s>]", source, re.IGNORECASE):
                raise ErreurConstruction(
                    f"{self.lecteur.rel(contenu['html'])} : un contenu natif est un fragment, sans <html>, "
                    "<head> ni <body> (le gabarit « contenu » les fournit)."
                )
            self.rendre(
                "contenu.html", chemin, f"{contenu['titre']} - {contenu['collection']['titre']}",
                contenu["description"], c=contenu, corps=source,
            )
        else:
            module = self.env.get_template("_enveloppe.html").module
            racine = self.prefixe(chemin)
            ref = None if contenu["module"] else self.referencement(
                chemin, self.titre_ressource(contenu, contenu["collection"]), contenu["description"], contenu,
                contenu["fil"])
            # 19/12/2026 (référencement) : titre et description de la fiche en tête de <head> ; ceux du fichier, qui
            # dataient de l'ancien site, sont retirés de l'en-tête (corps inchangé).
            debut_tete = "" if contenu["module"] else str(module.debut_tete(
                self.titre_ressource(contenu, contenu["collection"]),
                couper(contenu["description"], DESCRIPTION_PAGE_MAX)))
            if contenu["module"]:
                # 14/12/2026 : images intégrées sorties dans module/i/, partagées avec les pages des exercices ;
                # l'ancienne adresse d'un exercice (?ex=… ou #ancre) renvoie vers sa page.
                source = externaliser_images(source, self.sortie / chemin)
                script = self.aiguillage_module(contenu["collection"], None, racine)
                if script:
                    debut_tete = str(module.debut_tete_module(script))
            elif contenu["ouvrir_ancre"]:
                # 18/12/2026 : sans ancre, la page ouvre la vue de la fiche ; titre et description de la fiche en tête
                # de <head> (le fichier, inchangé, garde les siens après).
                script = (f'<script>/* industrie.education : vue ouverte par cette page */if(!location.hash)history.'
                          f'replaceState(null,"",location.pathname+location.search+"#"+'
                          f'{json.dumps(contenu["ouvrir_ancre"])});</script>')
                debut_tete = str(module.debut_tete_module(
                    script, f"{contenu['titre']} - {contenu['collection']['titre']}",
                    couper(contenu["description"], DESCRIPTION_PAGE_MAX)))
            page = envelopper(
                source, self.lecteur.rel(contenu["html"]),
                str(module.tete(racine, self.site, ref)),
                str(module.haut(contenu, racine, self.site)),
                str(module.bas(contenu, racine, self.site, self.url_absolue(chemin))),
                debut_tete,
            )
            self.ecrire(chemin, page)
            if not contenu["module"]:  # lot 3a : la page d'un module (?ex=) est publiée, hors du sitemap
                self.pages.append(chemin)
                self.noter_sources(chemin, contenu["source"], contenu["html"])
        if contenu["ressources"]:
            self.copier_ressources(contenu)

    def exercices_du_module(self, collection):
        return [c for c in collection["contenus"] if c.get("dans_module")]

    def aiguillage_module(self, collection, exercice, racine):
        """14/12/2026 : script placé en tête de la page du module (exercice None) ou de la page d'un exercice, avant
        tout script du fichier. Page du module : ?ex=X (ou #X à l'ouverture) connu → page de l'exercice X. Page d'un
        exercice : sans ?ex= (ou sans ancre), l'adresse reçoit celle de l'exercice, que le moteur du module lit ; un
        lien interne vers un autre exercice (?ex=Y) mène à sa page, « ? » ou ?ex= vide à l'accueil du module.
        18/12/2026 : les pages des exercices ne sont plus forcément voisines de celle du module (adresses par famille) :
        les cibles sont écrites depuis la racine du site (racine = préfixe relatif de la page qui porte le script)."""
        exercices = self.exercices_du_module(collection)
        if not exercices:
            return ""

        def table(par_ancre):
            return json.dumps({c["dans_module"]["cle"]: c["chemin"] for c in exercices
                               if c["dans_module"]["ancre"] is par_ancre},
                              ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
        r = json.dumps(racine)
        accueil = json.dumps(f"{racine}{collection['id']}/{DOSSIER_MODULE}/")
        if exercice is None:
            code = (f'var r={r},t={table(False)},a={table(True)},x=new URLSearchParams(location.search).get("ex"),'
                    'h=decodeURIComponent(location.hash.slice(1));'
                    'if(x&&t[x])location.replace(r+t[x]+location.hash);'
                    'else if(!x&&h&&a[h])location.replace(r+a[h]+location.search);')
        elif exercice["dans_module"]["ancre"]:
            code = (f'if(!location.hash)history.replaceState(null,"",location.pathname+location.search+"#"+'
                    f'{json.dumps(exercice["dans_module"]["cle"])});')
        else:
            code = (f'var r={r},m={accueil},t={table(False)},s={json.dumps(exercice["dans_module"]["cle"])},'
                    'x=new URLSearchParams(location.search).get("ex"),sans=location.href.split("#")[0];'
                    'if(x===null&&!/\\?$/.test(sans))history.replaceState(null,"","?ex="+encodeURIComponent(s)+location.hash);'
                    'else if(!x)location.replace(m);'
                    'else if(x!==s)location.replace(t[x]?r+t[x]+location.hash:m+"?ex="+encodeURIComponent(x)+location.hash);')
        return f'<script>/* industrie.education : adresse propre de chaque exercice */(function(){{{code}}})()</script>'

    @staticmethod
    def titre_ressource(contenu, collection):
        """« Lecture du micromètre, exercice corrigé - Pied à coulisse… » : le type et « corrigé » dans le titre, sauf
        si le titre de la fiche les dit déjà (« Traction : cours de RDM (1.1) »)."""
        nature = {"exercice": "exercice corrigé", "qcm": "QCM corrigé", "etude": "étude de cas corrigée",
                  "cours": "cours"}.get(contenu["type"], contenu["type_nom"].lower())
        deja = re.search(rf"\b{re.escape(cle_tri(nature.split()[0]))}", cle_tri(contenu["titre"]))
        titre = contenu["titre"] if deja else f"{contenu['titre']}, {nature}"
        return couper(f"{titre} - {collection['titre']}", TITRE_ANNALE_MAX)

    def page_exercice_module(self, contenu, collection):
        """14/12/2026 (référencement) : page d'un exercice de module, /<collection>/<id>/ : la page du module,
        enveloppée avec la fiche de l'exercice (titre, description, canonical, données structurées), qui ouvre
        directement l'exercice. Fichier inchangé : le titre et la description de l'exercice sont placés en tête de <head>
        (comme pour une annale) ; les images intégrées sont celles, partagées, de la page du module (<collection>/module/i/)."""
        modules = [m for m in collection["modules"] if m["id"] == DOSSIER_MODULE]
        if not modules or not modules[0]["html"]:
            return
        module_fiche = modules[0]
        chemin = contenu["chemin"]
        source = module_fiche["html"].read_text(encoding="utf-8")
        racine = self.prefixe(chemin)
        source = externaliser_images(source, self.sortie / f"{collection['id']}/{DOSSIER_MODULE}/",
                                     f"{racine}{collection['id']}/{DOSSIER_MODULE}/i/")
        # 19/12/2026 (référencement) : le type et « corrigé » dans le titre, les mots que tapent les élèves
        # (« lecture pied à coulisse exercice »), raccourci entre deux mots (TITRE_ANNALE_MAX).
        titre_page = self.titre_ressource(contenu, collection)
        module = self.env.get_template("_enveloppe.html").module
        ref = self.referencement(chemin, titre_page, contenu["description"], contenu, contenu["fil"])
        page = envelopper(
            source, self.lecteur.rel(module_fiche["html"]),
            str(module.tete(racine, self.site, ref)),
            str(module.haut(contenu, racine, self.site, fiche_ressource=collection["titre"])),
            str(module.bas(contenu, racine, self.site, self.url_absolue(chemin))),
            str(module.debut_tete_module(self.aiguillage_module(collection, contenu, racine), titre_page,
                                         couper(contenu["description"], DESCRIPTION_PAGE_MAX))),
        )
        self.ecrire(chemin, page)
        self.pages.append(chemin)
        self.noter_sources(chemin, contenu["source"], module_fiche["html"])

    def pages_de_correspondance(self, collection):
        """Lot 1-A (TRAME § 5) : dans le dossier de chaque contenu repris de la collection, une page noindex par ancien
        nom de page de son dépôt (cours-statique-analytique.html…), qui renvoie vers la nouvelle adresse : les liens
        relatifs d'origine du fichier, jamais modifié, mènent ainsi à la bonne page. Cible non publiée : la page de la
        collection. Un nom déjà pris dans le dossier (index.html, ressource) est laissé tel quel. Hors du sitemap."""
        if not collection["pages_d_origine"]:
            return
        publies = {c["id"]: c for c in [*collection["contenus"], *collection["modules"]]}
        gabarit = self.env.get_template("correspondance.html")
        for contenu in publies.values():
            if not contenu["page"] or contenu["mode"] != "repris" or contenu.get("dans_module"):
                continue
            dossier = self.sortie / contenu["chemin"]
            racine = self.prefixe(contenu["chemin"])
            for nom, cible in sorted(collection["pages_d_origine"].items()):
                if (dossier / nom).exists():
                    continue
                visee = publies.get(cible)
                chemin = visee["chemin"] if visee and visee is not contenu else (
                    contenu["chemin"] if visee is contenu else collection["chemin"])
                titre = visee["titre"] if visee else collection["titre"]
                (dossier / nom).write_text(gabarit.render(site=self.site, racine=racine, cible=f"{racine}{chemin}",
                                                          titre=titre, ancien=nom,
                                                          canonique=self.url_absolue(chemin)), encoding="utf-8")

    def pages_des_anciennes_adresses(self):
        """Lot 3a : à chaque ancienne adresse d'un contenu (« anciennes_adresses », fiche qu'il remplace), une page de
        correspondance noindex vers lui, hors du sitemap. Une adresse encore prise par une page publiée (la fiche
        remplacée n'est pas passée en brouillon) est laissée telle quelle et signalée."""
        gabarit = self.env.get_template("correspondance.html")
        ecrites = {}
        # 11/12/2026 : une page de module (mini-site découpé) peut aussi remplacer d'anciennes adresses.
        modules = [m for col in self.collections for m in col.get("modules", [])]
        for contenu in [*self.contenus, *modules]:
            for chemin in contenu["anciennes_adresses"]:
                fichier = self.sortie / chemin / "index.html"
                if chemin in ecrites or fichier.exists():
                    occupe = f"la redirection vers « {ecrites[chemin]} »" if chemin in ecrites else "une page publiée"
                    self.alertes.append(alerte(
                        contenu["source"], f"Ancienne adresse « {chemin} » de « {contenu['titre']} » : c'est encore "
                        f"{occupe}, la redirection n'est pas écrite.",
                        "Passez en brouillon la fiche que ce contenu remplace, ou retirez l'adresse de ses anciennes "
                        "adresses."))
                    continue
                racine = self.prefixe(chemin)
                fichier.parent.mkdir(parents=True, exist_ok=True)
                fichier.write_text(gabarit.render(site=self.site, racine=racine, cible=f"{racine}{contenu['chemin']}",
                                                  titre=contenu["titre"], ancien=chemin,
                                                  canonique=self.url_absolue(contenu["chemin"])), encoding="utf-8")
                ecrites[chemin] = contenu["titre"]

    def pages_des_redirections(self):
        """18/12/2026 (réorganisation des disciplines) : catalogue/redirections.json → « redirections », objet
        { ancienne adresse : nouvelle adresse } (chemins sans domaine, ex. « systemes/ » : « energie/ »), pour les pages
        qui ne sont pas des fiches (discipline, famille, collection supprimées) ou qui mènent à une annale. Une page de
        correspondance noindex par ancienne adresse, hors du sitemap. Une adresse encore prise par une page publiée,
        ou une cible qui n'est pas une page du site, est signalée et sautée. Fichier facultatif."""
        fichier = self.racine / "catalogue" / "redirections.json"
        donnees = dict(self.redirections_auto)  # pages de collection remplacées par leur famille
        donnees.update(self.renvois_annales)
        if fichier.is_file():
            donnees.update(self.lecteur.json(fichier, dict).get("redirections") or {})
        gabarit = self.env.get_template("correspondance.html")
        for ancienne, cible in sorted(donnees.items()):
            ancienne = ancienne.strip("/") + "/"
            cible = "" if cible.strip("/") == "" else cible.strip("/") + "/"
            cible = dict(self.renvois_annales).get(cible, cible)  # jamais de chaîne de renvois vers une annale
            page = self.sortie / ancienne / "index.html"
            if page.exists():
                self.alertes.append(alerte("catalogue/redirections.json", f"Redirection « {ancienne} » : l'adresse est "
                                           "encore une page publiée, la redirection n'est pas écrite.",
                                           "Retirez cette ligne, ou la page qui occupe l'adresse."))
                continue
            if not (self.sortie / cible / "index.html").exists():
                self.alertes.append(alerte("catalogue/redirections.json", f"Redirection « {ancienne} » : la cible "
                                           f"« {cible} » n'est pas une page du site, la redirection n'est pas écrite.",
                                           "Corrigez la cible (chemin d'une page publiée, sans domaine)."))
                continue
            trouve = re.search(r"<title>(.*?)</title>", (self.sortie / cible / "index.html").read_text(encoding="utf-8"),
                               re.S)
            titre = re.sub(r"\s[—-]\s" + re.escape(self.site["nom"]) + r"$", "", html.unescape(trouve.group(1)).strip()) \
                if trouve else self.site["nom"]
            racine = self.prefixe(ancienne)
            page.parent.mkdir(parents=True, exist_ok=True)
            page.write_text(gabarit.render(site=self.site, racine=racine, cible=f"{racine}{cible}", titre=titre,
                                           ancien=ancienne, canonique=self.url_absolue(cible)), encoding="utf-8")

    def copier_ressources(self, contenu):
        cible = self.sortie / contenu["chemin"]
        for element in sorted(contenu["ressources"].iterdir()):
            if element.name in ("contenu.json", "index.html") or element.name.startswith("."):
                continue
            if element.is_dir():
                shutil.copytree(element, cible / element.name)
            else:
                shutil.copy2(element, cible / element.name)

    def noter_sources(self, chemin, fiche, html):
        """Fichiers dont dépend une page (fiche et fichier HTML), pour le lastmod du sitemap."""
        sources = [str(fiche).split(" (")[0]]
        if html:
            sources.append(self.lecteur.rel(html))
        self.sources_page[chemin] = sources

    def titre_annale(self, annale):
        """Titre de la page d'une annale (TRAME § 12.1, révisé le 19/12/2026 pour le référencement) : les mots que tapent
        les élèves d'abord, « Sujet {diplôme} {session} {option ou spécialité} {lieu} corrigé », puis le système étudié.
        Exemple : « Sujet BTS MS 2025 option D corrigé - Élévateur à ciseaux pour PMR ». Google coupe vers
        60 caractères : le tout est raccourci entre deux mots (TITRE_ANNALE_MAX), au détriment du nom du système.
        Sans origine affichée, ou sans « {diplôme} {session} - » en tête du titre de la fiche, l'ancien modèle reste."""
        # Titre de fiche « BTS MS 2026 - Rénovation énergétique d'un hôtel » (19/12/2026), ou ancien
        # « Rénovation énergétique d'un hôtel — BTS MS 2026 ».
        trouve = re.fullmatch(r"((?:Bac|BTS|CAP)\b.*?\b(?:19|20)\d\d) - (.+)", annale["titre"])
        if trouve:
            examen, systeme = trouve.groups()
        else:
            systeme, _, examen = annale["titre"].rpartition(" — ")
        if not annale["origine_texte"] or not systeme:
            titre = f"{couper(annale['titre'], TITRE_PAGE_MAX)} : sujet corrigé interactif"
            if annale["filieres"]:
                titre += f" ({annale['filieres']})"
            if annale["origine_texte"]:
                titre += f" - {annale['origine_texte']}"
            return f"{titre} - {self.site['nom']}"
        court = annale.get("specialite_court") or ""
        if court.lower().startswith("option "):
            court = "option " + court.split(" ", 1)[1]
        elif not re.fullmatch(r"[A-Z0-9]{2,5}|[EU]\d{1,2}[a-z]?", court):
            court = ""
        if court and court in examen.split():
            court = ""
        # « Métropole » est le cas par défaut : seuls les autres centres (Polynésie, Centres étrangers, Concours
        # général…) sont cherchés avec leur nom ; ils passent avant le nom du système, raccourci au besoin.
        lieu = annale.get("lieu") or ""
        if lieu.lower().startswith("métropole"):
            lieu = ""
        tete = " ".join(x for x in ("Sujet", examen, court, lieu, "corrigé") if x)
        titre = f"{tete} - {systeme}"
        return couper(titre, TITRE_ANNALE_MAX)

    def page_annale(self, annale):
        """Le fichier autonome, enveloppé ; la fiche indexable est placée au-dessus de lui, dans l'enveloppe."""
        chemin = annale["chemin"]
        source = externaliser_images(annale["html"].read_text(encoding="utf-8"), self.sortie / chemin)
        module = self.env.get_template("_enveloppe.html").module
        racine = self.prefixe(chemin)
        page = envelopper(
            source, self.lecteur.rel(annale["html"]),
            str(module.tete(racine, self.site, self.referencement(
                chemin, annale["titre"], annale["presentation"], annale, annale["fil"]))),
            str(module.haut(annale, racine, self.site, avec_fiche=True)),
            str(module.bas(annale, racine, self.site, self.url_absolue(chemin))),
            debut_tete=str(module.debut_tete(self.titre_annale(annale), couper(annale["presentation"],
                                                                                 DESCRIPTION_PAGE_MAX))),
        )
        self.ecrire(chemin, page)
        self.pages.append(chemin)
        self.noter_sources(chemin, annale["source"], annale["html"])
        if annale["dossier_ressources"]:
            cible = self.sortie / chemin
            for element in sorted(annale["dossier_ressources"].iterdir()):
                if element.name in ("annale.json", "index.html") or element.name.startswith("."):
                    continue
                (shutil.copytree if element.is_dir() else shutil.copy2)(element, cible / element.name)

    def annales_en_preparation(self):
        """Sujets en stock, pas encore convertis (catalogue/annales-en-preparation.json, tiré de l'inventaire du dépôt
        des annales ; décision de Sébastien, 11/12/2026) : par filière, titre et année seulement, cartes « Work in
        progress » sans lien. Un sujet déjà publié (même titre de système) est écarté. Fichier absent : rien."""
        chemin = self.lecteur.racine / "catalogue" / "annales-en-preparation.json"
        try:
            donnees = json.loads(chemin.read_text(encoding="utf-8")) if chemin.exists() else {}
        except ValueError:
            self.alertes.append(alerte("catalogue/annales-en-preparation.json", "JSON invalide : fichier ignoré.",
                                       "Corrigez le fichier sur GitHub."))
            donnees = {}
        sujets = donnees.get("sujets") if isinstance(donnees, dict) else None
        publies = {cle_tri(nom_du_systeme(a["titre"])) for a in self.annales}
        par_filiere = {p["id"]: [] for p in self.publics}
        for s in sujets if isinstance(sujets, list) else []:
            if not isinstance(s, dict) or s.get("filiere") not in par_filiere or vide(s.get("titre")):
                continue
            if cle_tri(s["titre"].strip()) in publies:
                continue
            par_filiere[s["filiere"]].append({"titre": s["titre"].strip(), "annee": s.get("annee") or ""})
        return par_filiere

    # --- questions et réponses des pages pivots (référencement par les IA, décision de Sébastien du 12/12/2026) ---
    # Courtes, factuelles, tirées des données du site ; affichées sur la page et reprises en FAQPage (JSON-LD).

    def faq_accueil(self):
        filieres = ", ".join(p["nom"] for p in self.publics if p["actif"])
        return [
            {"q": f"Qu’est-ce que {self.site['nom']} ?",
             "r": "Un site gratuit de cours, d’exercices interactifs, d’études de cas et d’annales corrigées en sciences "
                  f"industrielles et technologiques, pour les élèves et les enseignants ({filieres})."},
            {"q": "Faut-il créer un compte ?",
             "r": "Non. Tout est accessible sans compte, sans cookie et sans publicité ciblée."},
            {"q": "Combien de ressources sont disponibles ?",
             "r": f"{pluriel(len(self.contenus), 'contenu')} et {pluriel(len(self.annales), 'annale corrigée', 'annales corrigées')}, "
                  "complétés au fil de l’année."},
            {"q": "Peut-on utiliser les ressources en classe ?",
             "r": "Oui : projeter une page, l’imprimer pour une séance et partager son lien sont libres en classe et pour "
                  "le travail personnel des élèves."},
        ]

    def faq_annales(self):
        avec = [p["nom"] for p in self.publics if p["nb_annales"]]
        faq = [
            {"q": "Que contiennent les annales ?",
             "r": "Des sujets d’examen officiels publiés par éduscol, transformés en entraînement interactif : en mode "
                  "entraînement, chaque question se corrige à la validation ; en mode examen, la correction arrive à la "
                  "remise de la copie."},
            {"q": "Les annales sont-elles gratuites ?", "r": "Oui, sans compte et sans inscription."},
        ]
        if avec:
            faq.append({"q": "Pour quelles filières ?", "r": f"Annales disponibles : {', '.join(avec)}."})
        return faq

    def faq_filiere(self, nom, annales, sessions):
        if not annales:
            return []
        return [
            {"q": f"Où trouver des annales {nom} corrigées ?",
             "r": f"Ici : {pluriel(len(annales), 'sujet')} {nom}"
                  + (f" (sessions {', '.join(map(str, sessions))})" if sessions else "")
                  + ", corrigés question par question, en entraînement ou en conditions d’examen."},
            {"q": f"Les sujets {nom} sont-ils officiels ?",
             "r": "Oui : chaque annale reprend un sujet officiel publié par éduscol ; la source et la licence sont citées "
                  "sur sa page."},
        ]

    def faq_session(self, nom, session, annales):
        return [
            {"q": f"Où trouver les sujets {nom} {session} corrigés ?",
             "r": f"{pluriel(len(annales), 'sujet')} {nom} {session} en version interactive corrigée : "
                  + "; ".join(a["titre"] for a in annales) + "."},
            {"q": "Comment s’entraîner sur ces sujets ?",
             "r": "Choisis le mode entraînement pour une correction à chaque question, ou le mode examen pour une "
                  "correction à la remise de la copie."},
        ]

    def pages_annales(self):
        lignes = ["Sujets d’examen corrigés et interactifs, par filière."]
        preparation = self.annales_en_preparation()
        self.rendre(
            "annales.html", "annales/", "Annales interactives",
            "Annales de sciences industrielles, corrigées et interactives, classées par filière.",
            registre="vitrine", avec_bande=False, rubrique="annales", h1="Annales interactives", lignes=lignes, photo_page=self.accueil["pages_publiees"].get("annales"),
            filiere=None, publics=self.publics, annales=self.annales, preparation=preparation,
            sessions_filiere=[], session_page=None, faq=self.faq_annales(),
            photos_filieres=self.accueil["filieres_publiees"],
        )
        for public in self.publics:
            annales = [a for a in self.annales if public in a["publics"]]
            nom = public.get("nom_annales") or public["nom"]
            # Audit SEO du 11/12/2026 : une page par session (/annales/<filière>/<année>/), liée sans JavaScript
            # depuis la page de la filière. Seulement les sessions dont l'origine est affichée (session non nulle).
            sessions = sorted({a["session"] for a in annales if a["session"]}, reverse=True)
            photo_filiere = (self.accueil["filieres_publiees"].get(public["id"])
                             and self.images.publier(self.accueil["filieres"][public["id"]], "bandeau"))
            self.rendre(
                "annales.html", f"annales/{public['id']}/", f"Annales {nom}",
                f"Annales {nom} de sciences industrielles, corrigées et interactives."
                if annales else f"Annales {nom} de sciences industrielles : premières annales en préparation.",
                registre="vitrine", avec_bande=False, rubrique="annales", h1=f"Annales {nom}",
                lignes=[public.get("nom_long") or ("Annales interactives" if annales else "Premières annales en préparation.")],
                filiere=public, publics=self.publics, annales=annales, filtres=filtres_annales(annales),
                preparation=preparation[public["id"]],
                sessions_filiere=sessions, session_page=None,
                photo_page=photo_filiere, faq=self.faq_filiere(nom, annales, sessions),
            )
            for session in sessions:
                du_jour = [a for a in annales if a["session"] == session]
                specialites = sorted({a["specialite_court"] for a in du_jour if a["specialite_court"]}, key=cle_tri)
                self.rendre(
                    "annales.html", f"annales/{public['id']}/{session}/",
                    # 19/12/2026 : les mots que tapent les élèves (« sujet … corrigé »), le diplôme en entier.
                    f"Sujets {diplome_public(public)} {session} corrigés"
                    + (f" : {', '.join(codes)}" if (codes := [x for x in specialites if re.fullmatch(
                        r"Option [A-Z]|[A-Z0-9]{2,5}|[EU]\d{1,2}[a-z]?", x) and x not in public["nom"].split()])
                       else " et interactifs"),
                    f"Sujets d'examen {public['nom']} {session} corrigés et interactifs"
                    + (f" ({', '.join(specialites)})" if specialites else "")
                    + " : entraînement question par question, gratuit et sans compte.",
                    registre="vitrine", avec_bande=False, rubrique="annales",
                    h1=f"Sujets {diplome_public(public)} {session} corrigés", lignes=[pluriel(len(du_jour), "sujet")],
                    photo_page=photo_filiere,
                    filiere=public, publics=self.publics, annales=du_jour, filtres=filtres_annales(du_jour),
                    sessions_filiere=sessions, session_page=session, preparation=[],
                    faq=self.faq_session(public["nom"], session, du_jour),
                    fil=[{"libelle": "Annales", "chemin": "annales/"},
                         {"libelle": public["nom"], "chemin": f"annales/{public['id']}/"},
                         {"libelle": str(session), "chemin": None}],
                )

    def page_a_venir(self, section):
        """/labo/ et /atelier/ tant qu'ils sont « à venir » : promesse, sans date ni formulaire (TRAME § 6)."""
        self.rendre(
            "vitrine-section.html", section["chemin"], section["titre"], section["promesse"],
            registre="vitrine", avec_bande=False, section=section,
        )

    def page_rubrique(self, section):
        """/labo/ et /atelier/ dès qu'un contenu publié y est cité : promesse et cartes des outils."""
        contenus = section["contenus"]
        self.rendre(
            "rubrique.html", section["chemin"], section["titre"], section["promesse"],
            registre="vitrine", avec_bande=False, rubrique=section["id"], h1=section["titre"], photo_page=self.accueil["pages_publiees"].get(section["id"]),
            lignes=[section["promesse"], pluriel(len(contenus), "outil")], section=section, contenus=contenus,
        )

    def pages_service(self):
        annales = sorted(self.annales, key=lambda a: cle_tri(a["titre"]))
        # Page Contact : liste « Sujet » du formulaire, ressources publiées par thème (ordre des thèmes), puis titre.
        sujets = []
        for theme in self.themes:
            liste = [c for c in [*self.contenus, *self.annales] if c["theme"] is theme]
            if liste:
                sujets.append((theme["nom"], sorted(((c["id"], c["titre"]) for c in liste), key=lambda x: cle_tri(x[1]))))
        for chemin, page, titre, description in SERVICE:
            self.rendre(
                "service.html", chemin, titre, description, registre="vitrine", avec_bande=False,
                h1=titre, sous_titre="", page=page, annales=annales, sujets=sujets,
                photo_page=self.accueil["pages_publiees"].get(chemin.strip("/")),
            )
        self.rendre(
            "service.html", "404.html", "Page introuvable", "Cette page n’existe pas ou a changé d’adresse.",
            registre="vitrine", avec_bande=False, h1="Page introuvable", sous_titre="", page="404",
            annales=annales,
        )
        gabarit = self.env.get_template("correspondance.html")
        retires = SERVICE_RETIRES + ((("maquettes/", "atelier/", "Atelier"),) if self.env.globals["avec_atelier"] else ())
        for ancien, cible, titre in retires:
            racine = self.prefixe(ancien)
            fichier = self.sortie / ancien / "index.html"
            fichier.parent.mkdir(parents=True, exist_ok=True)
            fichier.write_text(gabarit.render(site=self.site, racine=racine, cible=f"{racine}{cible}", titre=titre,
                                              ancien=f"/{ancien}", canonique=self.url_absolue(cible)), encoding="utf-8")

    def ecrire_llms(self):
        """llms.txt (proposition llmstxt.org, 12/12/2026) : présentation du site et liens vers les pages pivots, en
        Markdown, pour les assistants IA. Écrit seulement quand le site est ouvert aux moteurs."""
        u = self.url_absolue
        lignes = [f"# {self.site['nom']}", "",
                  "> Cours, exercices interactifs, études de cas et annales corrigées en sciences industrielles et "
                  "technologiques (SI, STI2D, Bac Pro MSPC, BTS MS). Gratuit, sans compte, sans cookie. Contenus en "
                  "français, testés en classe.", "",
                  "## Annales corrigées et interactives", "",
                  f"- [Toutes les annales]({u('annales/')}): sujets officiels d’éduscol en entraînement interactif"]
        for p in self.publics:
            if p["nb_annales"]:
                nom = p.get("nom_annales") or p["nom"]
                lignes.append(f"- [Annales {nom}]({u('annales/' + p['id'] + '/')}): {pluriel(p['nb_annales'], 'sujet')}")
        for a in self.annales:
            lignes.append(f"- [{a['titre']}]({u(a['chemin'])}): {couper(a['presentation'], DESCRIPTION_PAGE_MAX)}")
        lignes += ["", "## Cours et exercices", ""]
        for t in self.themes:
            if t.get("actif"):
                lignes.append(f"- [{t['nom']}]({u(t['id'] + '/')})")
        lignes += ["", "## Informations", "", f"- [Mentions légales et licences]({u('mentions-legales/')})",
                   f"- [Plan du site (sitemap)]({u('sitemap.xml')})"]
        (self.sortie / "llms.txt").write_text("\n".join(lignes) + "\n", encoding="utf-8")

    def ecrire_sitemap_robots(self):
        lignes = ['<?xml version="1.0" encoding="UTF-8"?>',
                  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
        dates = dates_modification(self.racine) if self.sources_page else {}
        for chemin in self.pages:
            jours = [dates[f] for f in self.sources_page.get(chemin, ()) if dates.get(f)]
            date = f"<lastmod>{max(jours)}</lastmod>" if jours else ""
            lignes.append(f"  <url><loc>{echapper_xml(self.url_absolue(chemin))}</loc>{date}</url>")
        lignes.append("</urlset>")
        (self.sortie / "sitemap.xml").write_text("\n".join(lignes) + "\n", encoding="utf-8")
        admin = f"{self.site['base']}admin/"
        if self.site["indexable"]:
            # Robots des assistants IA nommés explicitement (décision de Sébastien du 12/12/2026) : même règle que les
            # moteurs, citer le site dans leurs réponses.
            robots = "".join(f"User-agent: {r}\n" for r in ("*", *ROBOTS_IA))
            robots += (f"Allow: /\n# Back-office, hors du site public.\nDisallow: {admin}\n\n"
                       f"Sitemap: {self.url_absolue('sitemap.xml')}\n")
            self.ecrire_llms()
        else:
            robots = ("# Préproduction : indexation interdite (site.json, « indexable » : false).\nUser-agent: *\n"
                      f"Disallow: /\n# Back-office, hors du site public.\nDisallow: {admin}\n")
        (self.sortie / "robots.txt").write_text(robots, encoding="utf-8")
        # Favicon à la racine : certains navigateurs et lecteurs de flux demandent /favicon.ico sans lire la page.
        icone = self.sortie / "_" / "icones" / "favicon.ico"
        if icone.is_file():
            shutil.copy2(icone, self.sortie / "favicon.ico")
        if self.site["indexable"] and self.site["indexnow"]:
            # Fichier de clé IndexNow, et empreinte de chaque page du sitemap (version en ligne : outils/indexnow.py
            # compare pour ne signaler que les pages modifiées). Les paramètres de version (?v=) sont ignorés.
            (self.sortie / f"{self.site['indexnow']}.txt").write_text(self.site["indexnow"], encoding="utf-8")
            empreintes = {}
            for chemin in self.pages:
                fichier = self.sortie / (chemin if chemin.endswith(".html") else chemin + "index.html")
                texte = re.sub(r"\?v=[0-9a-f]+", "", fichier.read_text(encoding="utf-8"))
                empreintes[self.url_absolue(chemin)] = hashlib.sha256(texte.encode("utf-8")).hexdigest()[:16]
            (self.sortie / "indexnow.json").write_text(json.dumps(empreintes, indent=0, sort_keys=True) + "\n",
                                                        encoding="utf-8")

    # --- état de la publication (lot 1e) ---

    def etat(self):
        """État de la publication, écrit dans _site/admin/etat.json : lu par le bandeau de /admin/, par le résumé de
        publication et par la construction suivante (--precedent). Aucune donnée personnelle : des chemins de
        fichiers, des titres et des messages, déjà lisibles dans le dépôt public."""
        if getattr(self, "_etat", None):
            return self._etat

        def fiche(signal):
            return {"fiche": signal["fiche"], "titre": signal["titre"], "rubrique": signal["rubrique"],
                    "statut": signal["statut"], "etait_en_ligne": signal.get("etait_en_ligne", False),
                    "erreurs": signal["erreurs"]}

        def image(i):
            return {"fichier": i["fichier"], "usage": i["usage"], "fiche": i["cite_par"], "champ": i["champ"],
                    "message": i["message"], "correction": i["correction"]}

        evaluees = self.images.evaluees
        a_corriger = {
            "fiches_retenues": [fiche(s) for s in self.retenues],
            "brouillons": [fiche(s) for s in self.brouillons if s["erreurs"]],
            "nouvelles_versions": [{k: v for k, v in n.items()} for n in self.nouvelles_versions
                                   if n["avertissements"]],
            "images_non_publiees": [image(i) for i in evaluees if i["etat"] == "non-publiee"],
            "images_orphelines": [{
                "fichier": f, "message": f"{f} : téléversée mais citée par aucune fiche.",
                "correction": ("Supprimez-la (Ressources → Images de cartes ou Planches), ou choisissez-la dans une "
                               "fiche." if f.startswith("medias/") else
                               "Image rangée dans le dossier d'une fiche : supprimez-la sur GitHub, ou choisissez-la de "
                               "nouveau dans la fiche (elle arrivera dans medias/cartes/).")} for f in self.orphelines],
            "fichiers_non_importes": [{
                "fichier": n["fichier"], "problemes": n["problemes"],
                "message": (f"{n['fichier']} : refusé à l’import." if n["problemes"] else
                            f"{n['fichier']} : en attente d’import (la prochaine publication le traitera)."),
                "correction": (CORRECTION_FICHIER + " Supprimez ensuite ce fichier (Ressources → Dépôt rapide)."
                               if n["problemes"] else "")} for n in self.non_importes],
            "notions_proposees": [{
                **n, "correction": "Si elle convient, ajoutez-la dans la rubrique « Notions », puis choisissez-la "
                                   "dans la fiche."} for n in self.notions_proposees],
            # Lot 1g : fiches publiées avec des champs à compléter (rien n'est bloqué).
            "a_completer": self.a_completer,
            "autres": self.alertes,
        }
        # Lot 1-A : la page du module d'un gros dépôt est publiée (sans carte) ; ses exercices ?ex= n'ont pas de page.
        publiees = sorted([*(c["chemin"] for c in self.contenus if c["page"]),
                           *(m["chemin"] for col in self.collections for m in col["modules"]),
                           *(a["chemin"] for a in self.annales)])
        self._etat = {
            "format": 1,
            "construit_le": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
            "publiees": publiees,
            # Lot 3a : pages de famille (/<thème>/<famille>/), lues par les tests de la suite « publication ».
            "pages_de_famille": [f["chemin"] for t in self.themes for f in t["tuiles"] if f["page"]],
            # 18/12/2026 : adresse de chaque contenu publié (« collection/dossier » → chemin), et collections sans page
            # (adresses par famille), lues par les tests.
            "adresses": {f"{c['collection']['id']}/{c['id']}": c["chemin"] for c in self.contenus},
            "collections_sans_page": sorted(col["id"] for col in self.collections if col.get("sans_page")),
            "comptes": {
                "publiees": len(publiees),
                "fiches_retenues": len(a_corriger["fiches_retenues"]),
                "a_corriger": sum(len(v) for v in a_corriger.values()),
                "images_a_regulariser": sum(1 for i in evaluees if i["etat"] == "a-regulariser"),
                "sources_a_regulariser": len(self.sources_a_regulariser),
                "brouillons": len(self.brouillons),
                "nouvelles_versions": len(self.nouvelles_versions),
            },
            "a_corriger": a_corriger,
            "images_a_regulariser": [image(i) for i in evaluees if i["etat"] == "a-regulariser"],
            "sources_a_regulariser": self.sources_a_regulariser,
            "nouvelles_versions": self.nouvelles_versions,
            # Lot 1h : ce que l'import de cette publication a fait des images et des doublons (bandeau de /admin/).
            "dernier_import": self.dernier_import,
        }
        return self._etat

    def resume(self, rapport_import=""):
        """Résumé de publication (Markdown, récapitulatif de l'Action) : « À corriger » d'abord, puis les images à
        régulariser, le rapport d'import et le tableau de bord éditorial."""
        etat = self.etat()
        a = etat["a_corriger"]

        def erreurs(liste, retrait="  "):
            return [f"{retrait}- *{e['champ']}* : {e['message']} → {e['correction']}" for e in liste]

        lignes = ["## À corriger", ""]
        if a["fiches_retenues"]:
            lignes += ["### Fiches retenues (non publiées)", ""]
            for f in a["fiches_retenues"]:
                retiree = " **Retirée du site** : elle était en ligne." if f["etait_en_ligne"] else ""
                lignes += [f"- **{f['rubrique']} : « {f['titre']} »** (`{f['fiche']}`).{retiree}", *erreurs(f["erreurs"])]
            lignes.append("")
        if a["brouillons"]:
            lignes += ["### Brouillons : avertissements (rien n’est publié)", ""]
            for f in a["brouillons"]:
                lignes += [f"- **{f['rubrique']} : « {f['titre']} »** (`{f['fiche']}`)", *erreurs(f["erreurs"])]
            lignes.append("")
        if a["nouvelles_versions"]:
            lignes += ["### Nouvelles versions à relire : avertissements", ""]
            for n in a["nouvelles_versions"]:
                lignes += [f"- **« {n['titre']} »** (`{n['fichier']}`)", *erreurs(n["avertissements"])]
            lignes.append("")
        if a["images_non_publiees"]:
            lignes += ["### Images non publiées (le bandeau typographique les remplace)", ""]
            lignes += [f"- `{i['fichier']}` ({i['usage']}, `{i['fiche']}`, champ « {i['champ']} ») : {i['message']} → "
                       f"{i['correction']}" for i in a["images_non_publiees"]]
            lignes.append("")
        if a["images_orphelines"]:
            lignes += ["### Images orphelines", ""]
            lignes += [f"- {i['message']} → {i['correction']}" for i in a["images_orphelines"]]
            lignes.append("")
        if a["fichiers_non_importes"]:
            lignes += ["### Fichiers déposés non importés", ""]
            for n in a["fichiers_non_importes"]:
                lignes.append(f"- {n['message']}" + (f" → {n['correction']}" if n["correction"] else ""))
                lignes += [f"  - {p}" for p in n["problemes"][:8]]
            lignes.append("")
        if a["notions_proposees"]:
            lignes += ["### Notions proposées (jamais créées automatiquement)", ""]
            lignes += [f"- « {n['nom']} » (`{n['id']}`), proposée par `{n['fiche']}` → {n['correction']}"
                       for n in a["notions_proposees"]]
            lignes.append("")
        if a["a_completer"]:
            lignes += ["### À compléter (fiches publiées, rien n’est bloqué)", ""]
            for f in a["a_completer"]:
                lignes += [f"- **{f['rubrique']} : « {f['titre']} »** (`{f['fiche']}`)", *erreurs(f["avertissements"])]
            lignes.append("")
        if a["autres"]:
            lignes += ["### Autres", ""]
            lignes += [f"- *{x['objet']}* : {x['message']} → {x['correction']}" for x in a["autres"]]
            lignes.append("")
        if len(lignes) == 2:
            lignes += ["Rien à corriger.", ""]
        lignes += ["## Images à régulariser", ""]
        lignes += ([f"- `{i['fichier']}` ({i['usage']}, `{i['fiche']}`) : {i['message']} → {i['correction']}"
                    for i in etat["images_a_regulariser"]] or ["Aucune."])
        lignes.append("")
        lignes += ["## Sources à régulariser", ""]
        lignes += ([f"- « {s['titre']} » (`{s['fiche']}`), publiée sans ligne de crédit : {s['message']} → {s['correction']}"
                    for s in etat["sources_a_regulariser"]] or ["Aucune."])
        lignes.append("")
        if etat["nouvelles_versions"]:
            lignes += ["## Nouvelles versions à relire", ""]
            lignes += [f"- « {n['titre']} » (`{n['fiche']}`) : `{n['fichier']}`, déposée le {n['deposee_le'] or '?'}. "
                       "Téléchargez-la depuis la fiche, testez-la, puis cochez « Valider la nouvelle version »."
                       for n in etat["nouvelles_versions"]]
            lignes.append("")
        if rapport_import.strip():
            lignes += [rapport_import.strip(), ""]
        return "\n".join(lignes) + "\n" + self.tableau_de_bord()

    def tableau_de_bord(self):
        """Tableau de bord éditorial (Markdown) : des comptes, aucun secret."""
        types = [*TYPES.items(), TYPE_ANNALE]
        publies = {k: 0 for k, _ in types}
        brouillons = {k: 0 for k, _ in types}
        for c in [*self.contenus, *self.annales]:
            publies[c["type"]] += 1
        sans_type = 0
        for b in self.brouillons:
            if b.get("type") in brouillons:
                brouillons[b["type"]] += 1
            else:
                sans_type += 1
        lignes = ["## Tableau de bord éditorial", "", "| Type | Publiés | Brouillons |", "|---|---:|---:|"]
        for cle, libelle in types:
            if publies[cle] or brouillons[cle]:
                lignes.append(f"| {libelle} | {publies[cle]} | {brouillons[cle]} |")
        if sans_type:
            lignes.append(f"| Type non renseigné | 0 | {sans_type} |")
        lignes.append(f"| **Total** | **{sum(publies.values())}** | **{sum(brouillons.values()) + sans_type}** |")
        cartes = [*self.contenus, *self.annales]
        sans_image = sum(1 for c in cartes if not c.get("image_publiee"))
        sans_source = sum(1 for b in self.brouillons if b["type"] == TYPE_ANNALE[0] and b.get("sans_source"))
        poids = self.poids_accueil()
        manquantes = self.site["mentions_manquantes"]
        comptes = self.etat()["comptes"]
        lignes += [
            "",
            f"- Fiches retenues : **{comptes['fiches_retenues']}** (voir « À corriger »)",
            f"- Images à régulariser : **{comptes['images_a_regulariser']}**",
            f"- Annales sans source : **{sans_source}** en brouillon, **{comptes['sources_a_regulariser']}** publiées "
            "(sources à régulariser)",
            f"- Cartes sans image : **{sans_image}** sur {len(cartes)} (bandeau typographique à la place)",
            "- Planche de l’accueil : " + ("**présente**" if self.site.get("planche_accueil") else "**absente**"),
            f"- Poids de l’accueil : **{poids / 1000:.0f} ko** au premier affichage (estimation : page, styles, "
            "scripts, polices et planches ; indicatif : le critère est le LCP, TRAME § 8)",
            "- Mentions légales : " + ("**complètes**" if not manquantes else
                                       "**incomplètes** (Réglages du site : " + ", ".join(manquantes) + ")"),
            "- Ouvert aux moteurs de recherche (indexable) : " + ("**oui**" if self.site["indexable"] else
                                                                  "**non** (préproduction)"),
            "- Mesure d’audience : " + (" + ".join(n for n, v in (("**GoatCounter**", self.site["goatcounter"]), ("**Umami**", self.site["umami"]), ("**GA4 après consentement**", self.site["ga4"])) if v) or "**aucune**"),
            "",
        ]
        return "\n".join(lignes)

    def poids_accueil(self):
        """Octets chargés au premier affichage de l'accueil : la page, ses styles et scripts, les polices de
        commun.css et la plus grande variante de chaque planche non différée (estimation haute)."""
        sortie = self.sortie
        page = (sortie / "index.html").read_text(encoding="utf-8")
        fichiers = {sortie / "index.html"}
        for adresse in re.findall(r'(?:href|src)="\./(_/[^"?]+\.(?:css|js))(?:\?v=[0-9a-f]+)?"', page):
            fichiers.add(sortie / adresse)
        css = (sortie / "_" / "commun.css").read_text(encoding="utf-8")
        fichiers |= {sortie / "_" / m for m in re.findall(r'url\("?([^")]+\.woff2)"?\)', css)}
        for balise in re.findall(r"<img\b[^>]*>", page):
            if 'loading="lazy"' in balise:
                continue
            variantes = re.findall(r"\./(medias/[^\s,\"]+) \d+w", balise)
            if variantes:
                fichiers.add(sortie / variantes[-1])
        return sum(f.stat().st_size for f in fichiers if f.is_file())

    def bilan(self):
        repris = sum(1 for c in self.contenus if c["mode"] == "repris")
        lignes = [
            f"Site construit dans {self.lecteur.rel(self.sortie)}/ : {len(self.pages) + 1} pages, "
            f"{pluriel(len(self.collections), 'collection')}, {pluriel(len(self.contenus), 'contenu')} "
            f"(dont {repris} autonome{'s' if repris > 1 else ''}), {pluriel(len(self.annales), 'annale')}, "
            f"{pluriel(len(self.images.publiees), 'image')} traitée{'s' if len(self.images.publiees) > 1 else ''}.",
            "Indexation : " + ("autorisée." if self.site["indexable"] else "interdite (noindex, robots.txt fermé)."),
            "Mesure d’audience : " + (" + ".join(n for n, v in (("GoatCounter", self.site["goatcounter"]), ("Umami", self.site["umami"]), ("GA4 après consentement", self.site["ga4"])) if v) + "." if (self.site["goatcounter"] or self.site["umami"] or self.site["ga4"]) else "aucune (site.json, « goatcounter » et « umami » vides)."),
        ]
        brouillons = [b["fiche"] for b in self.brouillons]
        if brouillons:
            lignes.append(f"Brouillons non publiés ({len(brouillons)}) : " + ", ".join(brouillons) + ".")
        if self.retenues:
            lignes.append(f"Fiches retenues, non publiées ({len(self.retenues)}) : "
                          + ", ".join(r["fiche"] for r in self.retenues) + " (voir « À corriger » dans le résumé).")
            for r in self.retenues:
                lignes += [f"  {r['fiche']} — {e['champ']} : {e['message']}" for e in r["erreurs"]]
        comptes = self.etat()["comptes"]
        if comptes["a_corriger"] > len(self.retenues):
            lignes.append(f"À corriger : {comptes['a_corriger']} signalements en tout (résumé, bandeau de /admin/).")
        a_renseigner = [] if self.site["editeur_anonyme"] else [
            f"editeur.{k}" for k, v in self.site["editeur"].items() if not v]
        if not self.site["contact"] and not self.site["editeur_anonyme"]:
            a_renseigner.append("contact")
        if a_renseigner:
            lignes.append("À renseigner dans site.json : " + ", ".join(a_renseigner) + ".")
        vides = [t["nom"] for t in self.themes if not t["actif"]]
        if vides:
            lignes.append(f"Thèmes sans contenu publié (« Bientôt », sans page) : {', '.join(vides)}.")
        return "\n".join(lignes)


def main(arguments=None):
    analyseur = argparse.ArgumentParser(description="Construit le site industrie.education dans _site/.")
    analyseur.add_argument("--racine", type=Path, default=DEPOT,
                           help="dossier du dépôt à lire (par défaut : ce dépôt)")
    analyseur.add_argument("--sortie", type=Path, default=None,
                           help="dossier à écrire (par défaut : <racine>/_site)")
    analyseur.add_argument("--resume", type=Path, default=None,
                           help="fichier Markdown où ajouter le résumé de publication ($GITHUB_STEP_SUMMARY)")
    analyseur.add_argument("--verifications", type=Path, default=None,
                           help="résultats du contrôle 20/20 des annales (outils/verifier-annales.js)")
    analyseur.add_argument("--precedent", type=Path, default=None,
                           help="etat.json de la version en ligne : une fiche retenue qui y figure est « retirée »")
    analyseur.add_argument("--controles", type=Path, default=None,
                           help="contrôle des fichiers déposés (outils/controler-fichiers.js) : hôtes, débordement")
    analyseur.add_argument("--import", dest="rapport_import", type=Path, default=None,
                           help="rapport Markdown de outils/importer.py, repris dans le résumé")
    options = analyseur.parse_args(arguments)
    racine = options.racine.resolve()
    sortie = (options.sortie or racine / "_site").resolve()

    def resumer(texte):
        if options.resume:
            with options.resume.open("a", encoding="utf-8") as fichier:
                fichier.write(texte + "\n")

    def lire(chemin, quoi):
        """Fichier facultatif d'une étape précédente : absent ou illisible, il est ignoré (jamais bloquant)."""
        if not chemin:
            return None
        try:
            texte = chemin.read_text(encoding="utf-8")
            return json.loads(texte) if chemin.suffix == ".json" else texte
        except (OSError, ValueError) as erreur:
            print(f"Attention : {quoi} ignoré ({chemin} : {erreur}).", file=sys.stderr)
            return None

    verifications = lire(options.verifications, "résultat du contrôle 20/20") or {}
    # Lot 1h : hôtes appelés et débordement à 360 px de chaque fichier déposé, ajoutés aux résultats par fichier.
    controles = lire(options.controles, "contrôle des fichiers déposés") or {}
    resultats = dict(verifications.get("resultats") or {}) if isinstance(verifications, dict) else {}
    for fichier, controle in ((controles.get("resultats") or {}) if isinstance(controles, dict) else {}).items():
        if isinstance(controle, dict):
            resultats[fichier] = {**resultats.get(fichier, {}), "hotes": controle.get("hotes") or [],
                                  "debordement": controle.get("debordement") or 0}
    precedent = lire(options.precedent, "état de la version en ligne") or {}
    rapport_import = lire(options.rapport_import, "rapport d’import") or ""
    lignes_import = []
    if options.rapport_import and options.rapport_import.with_suffix(".json").is_file():
        donnees_import = lire(options.rapport_import.with_suffix(".json"), "lignes de l’import") or {}
        lignes_import = [{"fichier": str(x.get("fichier") or ""), "fiche": str(x.get("fiche") or ""),
                          "message": str(x.get("message") or "")}
                         for x in (donnees_import.get("lignes") if isinstance(donnees_import, dict) else None) or []
                         if isinstance(x, dict) and x.get("message")]
    constructeur = Constructeur(racine, sortie, verifications=resultats,
                                precedentes=precedent.get("publiees") if isinstance(precedent, dict) else None,
                                dernier_import=lignes_import)
    try:
        print(constructeur.construire())
    except ErreurConstruction as erreur:
        print(f"Construction arrêtée : {erreur}", file=sys.stderr)
        # Lot 3a : une erreur que le back-office peut corriger (familles d'un thème) porte sa correction.
        if erreur.correction:
            print(f"À faire : {erreur.correction}", file=sys.stderr)
            suite = f"**À faire :** {erreur.correction}\n\n"
        else:
            suite = ("C’est une erreur de structure ou de code, à transmettre telle quelle dans une session Claude "
                     "Code.\n\n")
        resumer("## À corriger\n\n**Publication arrêtée.** Rien n’a été mis en ligne ; le site précédent reste en "
                f"place. {suite}```\nConstruction arrêtée : {erreur}\n```\n")
        return 1
    except Exception as erreur:  # erreur de code (gabarit, programme) : rien n'est publié
        import traceback
        traceback.print_exc()
        resumer("## À corriger\n\n**Publication arrêtée.** Rien n’a été mis en ligne ; le site précédent reste en "
                "place. C’est une erreur de code, à transmettre telle quelle dans une session Claude Code.\n\n```\n"
                f"{type(erreur).__name__} : {erreur}\n```\n")
        return 1
    resumer(constructeur.resume(rapport_import))
    return 0


if __name__ == "__main__":
    sys.exit(main())
