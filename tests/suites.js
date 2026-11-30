// Deux suites de tests (lot 1f), lues par playwright.config.js (un projet Playwright par suite) et par
// tests/outils-ci.spec.js, qui vérifie que chaque fichier *.spec.js appartient à une suite et une seule.
//
// « publication » : ce qui vérifie le SITE CONSTRUIT avec le contenu réel. Lancée à chaque poussée sur main par
//   « Publier le site », même pour un simple enregistrement de fiche depuis /admin/.
// « code » : ce qui ne dépend que du code (interface de /admin/, bandeau, import, construction et chaîne sur des
//   données d'essai, outils de l'intégration continue). Lancée, avec la précédente (npm test, suite complète), sur
//   chaque pull request et sur chaque poussée sur main qui touche au code (« Vérifier le code », et « Publier le site »
//   avant la mise en ligne : garde-fou).
//
// Un nouveau fichier de tests s'ajoute à l'une des deux listes (checklist de CLAUDE.md).
'use strict';

const SUITES = {
  publication: [
    'annale-parfaite', // annale publiée à 20/20, sur sa page enveloppée
    'annale', // enveloppe de l'annale de référence (fichier réel du dépôt)
    'catalogue', // filtres et recherche sur les cartes publiées
    'contenu', // contenus natifs publiés
    'indexation', // noindex et robots.txt de chaque page construite
    'liens', // aucun lien interne cassé dans le site construit
    'mesure', // mesure d'audience sur les pages publiées
    'mobile', // lisible à 360 px, chaque page construite
    'pages', // pages de TRAME § 3 : h1, lang, titre, description, sans JavaScript
    'poids', // poids de l'accueil et des pages construites
    'projeter', // calque Projeter (projection)
    'repris', // contenu repris enveloppé
    'requetes', // aucune requête vers un tiers, sur chaque page construite
    'titre', // titre évolutif de l'accueil
  ],
  code: [
    'admin', // admin/config.yml, _site/admin/ et interface de Sveltia sur le dépôt d'essai figé
    'bandeau', // bandeau d'état et « Tester le fichier » (admin/admin.js), API simulée
    'chaine', // contrôle 20/20 avant construction, sur des fichiers factices
    'coherence', // règles de construction (filières, notions, thèmes, mentions, sources) et leur rendu
    'conformite', // conformité des données au back-office, sans navigateur (outils/conformite-admin.js)
    'construction', // erreurs de contenu et de code de outils/construire.py, dépôts factices
    'debordement', // aucun texte venu des données ne casse une page (site factice extrême, 360 px)
    'images-annales', // images, crédits, annales et dépôts sur un site factice illustré
    'import', // outils/importer.py sur des dépôts factices
    'outils-ci', // classement des tests, choix de la suite, rapport des tests, workflows
    'protection', // gabarit v2 : réponses illisibles à l'inspection, équivalence v1/v2, 20/20, console, accueil, résultats
    'proteger', // production/proteger.py : mise à niveau v1, refus, idempotence, --fiche, --verifier
    'umami', // mesure d'audience configurée, site factice
  ],
};

// Expression régulière des fichiers d'une suite (testMatch d'un projet Playwright).
function motif(suite) {
  return new RegExp(`[\\\\/](${SUITES[suite].map((n) => n.replace(/[-]/g, '\\-')).join('|')})\\.spec\\.js$`);
}

module.exports = { SUITES, motif };
