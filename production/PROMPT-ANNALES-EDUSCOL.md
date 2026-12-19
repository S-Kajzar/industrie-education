# Annales éduscol → annales interactives industrie.education

Prompt pour le projet Claude « Exercices interactifs ». Ce projet garde ses instructions et son gabarit tels quels.

## Mode d'emploi

1. **Une seule fois** : coller le bloc A à la fin des instructions du projet.
2. **Sélection** (une conversation pour 8 à 10 sujets) : coller le bloc B en remplissant les crochets. Claude propose et classe les sujets, puis s'arrête. Tu choisis et tu télécharges les fichiers.
3. **Adaptation** (une conversation par annale) : déposer les fichiers (le .docx de préférence au .pdf), coller le bloc C.
4. **Relecture et dépôt** : suivre le bloc D. L'annale arrive avec sa fiche déjà remplie : en `brouillon`, ou en ligne si tu coches « Déjà relus et testés » au dépôt, après ta vérification.

Pour dépenser les tokens utilement : lance une sélection longue (10 candidats), puis enchaîne les adaptations, une par conversation. Ce qui limite le rythme, c'est ta relecture, pas Claude.

---

## Bloc A : compléments permanents aux instructions du projet

```text
COMPLÉMENTS INDUSTRIE.EDUCATION
Ils s'ajoutent aux instructions ci-dessus. En cas de conflit, ces compléments priment.

SOURCES AUTORISÉES
- sti.eduscol.education.fr (sujets d'examen et de concours) : licence CC BY-NC-SA 2.0 FR.
- eduscol.education.gouv.fr (annales du baccalauréat général et technologique) : Licence Ouverte etalab 2.0.
- Toute autre source est exclue, sauf si je fournis une autorisation écrite. Sont notamment exclus : la base nationale des sujets de l'enseignement professionnel (bnseep, Réseau Canopé), les sites académiques, les éditeurs et les sites de corrigés privés.
- Les contenus de tiers inclus dans un sujet (documentation constructeur, photos créditées, logos) ne sont pas couverts par ces licences.

CONTENUS DE TIERS
- Logos et marques d'entreprise : supprimés.
- Nom de l'entreprise ou du site réel : neutralisé (« une blanchisserie industrielle »), sauf s'il est nécessaire à une question.
- Photos de personnes : supprimées.
- Extraits de documentation constructeur : conservés seulement s'ils servent à répondre à une question, et réduits à l'extrait utile. Liste-les dans la note de livraison, section « Contenus de tiers ».

CRÉDIT ET LICENCE
- Le texte affiché reste neutre : aucun diplôme, aucune session, aucun code ni intitulé d'épreuve. Seule la fiche intégrée, invisible, porte l'origine.
  Depuis le 10/12/2026, le site affiche cette origine sur la fiche avec les intitulés d'éduscol, le sujet est repris en entier (sciences
  physiques comprises), sa construction est respectée (figures sous les questions) et les DR sont tournés dans le sens de la lecture :
  voir « Fidélité au sujet d'origine » dans INSTRUCTIONS-PROJET.md.
- Il porte une seule ligne de crédit, en petit, en bas de la page d'accueil, à la place prévue par le gabarit v2 (paragraphe .home-credit), en plus de la source de la fiche intégrée, qui donne la ligne de crédit du site :
  - source sti.eduscol : « Adaptation interactive d'un sujet publié sur éduscol STI (ministère de l'Éducation nationale), licence CC BY-NC-SA 2.0 FR. Adaptation : industrie.education, sous la même licence. »
  - source eduscol, annales du bac : « D'après un document publié sur éduscol (ministère de l'Éducation nationale), Licence Ouverte etalab 2.0. Adaptation : industrie.education. »
- Le crédit complet (diplôme, épreuve, session, URL) va dans la fiche intégrée, invisible à l’affichage, jamais dans le texte affiché.

CONTRAINTES DU SITE
- Fichier HTML de 3 Mo au plus, car c'est la limite d'envoi du back-office. S'il dépasse, réduis les images (largeur, quantification) ; ne découpe jamais le sujet.
- Aucune ressource externe, aucune requête réseau, aucune police web.
- Nom du fichier : <identifiant>.html, sans préfixe « exercice- ». L'identifiant compte 3 à 6 mots, en minuscules, sans accents, avec des tirets, et décrit le système. Il devient l'adresse /annales/<identifiant>/ et ne changera plus.
- Livre le fichier PROTÉGÉ (python3 proteger.py brut.html final.html, étape 8 des instructions), et aussi le fichier en clair, le script de génération et le fichier de contenu : une correction après relecture ne doit pas obliger à tout refaire. Réponses « illisible à l'inspection, pas inviolable ».

FICHE INTÉGRÉE AU FICHIER (remplissage automatique de la fiche du site)
Place dans le <head> du HTML, juste avant </head>, le bloc invisible <script type="application/json" id="fiche-industrie-education"> (le gabarit v2 le contient, avec des champs vides à remplir). FICHE-INTEGREE.md, joint au projet, est la référence de ce bloc : suis-le, sans recopier ici sa liste de champs. Rappels :
- Tout y est facultatif sauf "format": 1. Le site déduit lui-même ce qui manque (identifiant tiré du titre, présentation, thème, notions, durée) ; le bloc sert à donner ce qu'il ne peut pas deviner.
- Remplis toujours la source d'une annale (editeur, url exacte du fichier source, licence) : l'attribution des sujets d'éduscol est obligatoire. Remplis aussi type, id, publics, theme, notions (identifiants connus seulement ; les autres dans notions_proposees), origine, requetes et pistes_image.
- Pour un exercice ("type": "exercice") : remplis aussi niveau et collection, l'identifiant de la collection du site où le ranger (par exemple "statique") ; sans collection, le site prend celle du dépôt, sinon celle de ses Réglages.
- Titre et presentation : en entier, sans les raccourcir ; aucune limite de longueur, le site raccourcit lui-même son titre de page et sa description.
- Jamais de tiret long « — » dans le texte produit : tiret simple « - » (décision du 19/12/2026).
- id : celui d'une fiche existante fait du fichier sa nouvelle version à relire ; un nouvel id crée une nouvelle fiche.
- Aucun statut dans le bloc : seul Sébastien publie (statut « Relu », ou case « Déjà relus et testés » cochée au dépôt).
- Le bloc doit être du JSON valide (vérifie-le dans le script de génération).

LIVRABLES EN PLUS DU HTML ET DE LA NOTE DE LIVRAISON
1. « Fiche de relecture » : les 5 à 15 points que je dois vérifier moi-même, du plus risqué au moins risqué. Pour chacun, donne la question concernée et ce qu'il faut regarder. Points visés : écarts avec le corrigé officiel, réponses sans corrigé officiel, tolérances choisies, questions reformulées, ajoutées ou supprimées, contenus de tiers conservés.
2. « Tests » : un sujet entièrement juste donne 20/20 avant et après protection (montre la sortie des tests), aucune erreur ni aucun avertissement dans la console, bloc de fiche valide, compte rendu de proteger.py (fichier protégé, taille en Mo).
```

---

## Bloc B : phase 1, sélection

```text
PHASE 1 — SÉLECTION. Ne produis aucun HTML dans cette conversation.

PARAMÈTRES
- Filière visée : [BTS MS | Bac Pro MSPC | STI2D | SI]
- Thème ou notions souhaités (facultatif) : [...]
- Sujets déjà adaptés ou écartés, à exclure : [ex. BTS MI 2013, E4, levage et déchargement des sacs de linge]
- Nombre de propositions : [10]

MÉTHODE
1. Cherche sur les deux sources autorisées : sti.eduscol.education.fr, et les annales du bac sur eduscol.education.gouv.fr.
   - Les pages de liste de sti.eduscol refusent souvent la lecture automatique. Passe par la recherche web (ex. « site:sti.eduscol.education.fr BTS maintenance des systèmes sujet corrigé ») et par les pages « sti.eduscol.education.fr/print/<numéro> ».
   - Ne donne que des URL que tu as réellement vues dans un résultat. Si tu ne peux pas ouvrir un document, dis-le.
2. Élimine les candidats qui viennent d'une source non autorisée, les sujets incomplets (dossier technique ou documents réponses manquants), les sujets déjà faits et les épreuves orales ou pratiques.
3. Note chaque candidat sur 12 (0, 1 ou 2 par critère) :
   a. Utilité pour l'élève : épreuve écrite du référentiel en vigueur (2) ; ancien référentiel, notions toujours au programme (1) ; hors programme actuel (0).
   b. Corrigé officiel : complet (2), partiel (1), absent (0).
   c. Autocorrection : questions convertibles en valeur, référence, ensemble, oui/non ou mots-clés ≥ 70 % (2) ; de 40 à 70 % (1) ; moins de 40 % (0).
   d. Coût de production : .docx disponible, 2 tracés au plus, 25 pages au plus (2) ; une condition manque (1) ; deux ou plus manquent (0).
   e. Attrait du système : réel, actuel, parlant pour un élève de 16 à 20 ans (2) ; abstrait ou daté (0).
   f. Contenus de tiers : peu (2) ; quelques extraits constructeur (1) ; lourds, comme des photos de marque ou des catalogues entiers (0).

RESTITUTION
- Un tableau classé avec : rang, système (titre neutre proposé), diplôme · épreuve · session, durée, questions estimées, tracés, corrigé (oui / partiel / non), format, licence, score sur 12, risque principal.
- Ta recommandation (un sujet) en 3 lignes : pourquoi lui, et ce qui sera difficile.
- Pour le sujet recommandé et pour le n° 2 : la liste exacte des fichiers à télécharger (sujet, dossier technique, dossier de présentation, documents réponses, corrigé), avec leur URL, en préférant le .docx au .pdf.
- Un journal de sélection de 10 lignes au plus, à conserver : candidats gardés pour plus tard, avec leur score et leur URL.

Ensuite, arrête-toi et attends mon choix.
```

---

## Bloc C : phase 2, adaptation

```text
PHASE 2 — ADAPTATION
- Fichiers déposés : [sujet, dossier technique, dossier de présentation, documents réponses, corrigé]
- Source : [URL des fichiers] — Licence : [CC BY-NC-SA 2.0 FR | etalab 2.0]
- Diplôme · épreuve · session, pour la fiche uniquement : [...]
- Parties à garder : [toutes | ex. partie sciences de l'ingénieur seule | partie commune + partie spécifique ITEC]
- Filières visées sur le site : [...]
- Identifiant proposé : [ex. pont-roulant-atelier]. Garde-le, sauf s'il est trompeur.

Applique les instructions du projet et les compléments industrie.education, sans me demander de validation.

Avant de commencer, estime si une seule conversation suffit. Si ce n'est pas le cas, dis-le et propose un découpage (par exemple parties 1 et 2, puis 3 à 5). À la fin de la première conversation, livre alors le script de génération et le fichier de contenu, pour que la suivante reprenne exactement au même point.

ORDRE DE LIVRAISON
1. <identifiant>.html, avec la fiche intégrée
2. La note de livraison, avec la section « Contenus de tiers »
3. La fiche de relecture
4. Les tests
5. Le script de génération et le fichier de contenu
```

---

## Bloc D : après la livraison (pour toi)

1. **Relire** : fais le sujet en mode entraînement, avec la fiche de relecture à côté. C'est l'étape longue, et elle ne se délègue pas.
2. **Corriger** : dans la même conversation, liste tes corrections. Claude régénère à partir du script.
3. **Déposer** : dans `/admin/`, rubrique « Dépôt rapide », choisis le HTML (jusqu'à 10 à la fois) et enregistre : rien d'autre à saisir. La fiche se crée seule, à partir du bloc intégré (et des valeurs par défaut pour ce qui manque).
4. **Publier** : si toutes les réponses sont déjà vérifiées, coche « Déjà relus et testés : publier dès l'import » au dépôt (la fiche passe en `relu` si le 20/20 passe) ; sinon la fiche arrive en `brouillon`, et tu la passes en `relu` après vérification.
5. **Archiver** : garde la note de livraison et le journal de sélection.
