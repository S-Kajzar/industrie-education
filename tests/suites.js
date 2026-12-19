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
  // Lot 1h : seulement des règles valables pour n'importe quel contenu ; la suite passe sur un dépôt sans contenu
  // (critère d'acceptation, outils/critere-publication.js, « Vérifier le code »).
  publication: [
    'annale-parfaite', // annale publiée à 20/20, sur sa page enveloppée
    'autonomes', // fichiers autonomes publiés : l'original plus l'enveloppe, aucun style écrasé
    'indexation', // noindex et robots.txt de chaque page construite
    'liens', // aucun lien interne cassé dans le site construit
    'mobile', // lisible à 360 px, chaque page construite ; un fichier autonome : l'enveloppe n'ajoute rien
    'pages', // pages de TRAME § 3 : h1, lang, titre, description, sans JavaScript
    'poids', // Core Web Vitals de l'accueil (LCP, CLS) ; plus de plafond de poids (13/12/2026)
    'projeter', // calque Projeter (projection)
    'requetes', // aucune requête vers un tiers, sur chaque page construite
    'theme', // mode sombre : système, bouton mémorisé, impression et projection en clair, contrastes AA
    'accroche', // titre de l'accueil tapé au clavier (accroches, faute effacée, mouvement réduit, sans saut)
    'titre', // titre évolutif de l'accueil
  ],
  code: [
    'admin', // admin/config.yml, _site/admin/ et interface de Sveltia sur le dépôt d'essai figé
    'annales-specialites', // annales par spécialité ou option : bulle, liste par session, filtres (site factice)
    'audience', // Top 10 d'après l'audience GoatCounter (dépôts factices) ; thème sombre du gabarit des exercices
    'annale', // enveloppe de l'annale de référence, site d'essai (lot 1h : venu de « publication »)
    'bandeau', // bandeau d'état et « Tester le fichier » (admin/admin.js), API simulée
    'catalogue', // filtres et recherche, site d'essai « démonstration » (lot 1h : venu de « publication »)
    'chaine', // contrôle 20/20 avant construction, sur des fichiers factices
    'coherence', // règles de construction (filières, notions, thèmes, mentions, sources) et leur rendu
    'consentement', // GA4 après « Accepter » seulement, choix gardé, paliers de temps actif (site factice)
    'conformite', // conformité des données au back-office, sans navigateur (outils/conformite-admin.js)
    'contenu', // gabarit « contenu », site d'essai « démonstration » (lot 1h : venu de « publication »)
    'construction', // erreurs de contenu et de code de outils/construire.py, dépôts factices
    'debordement', // aucun texte venu des données ne casse une page (site factice extrême, 360 px)
    'familles', // lot 3a : familles, pages de thème à tuiles et de famille, filtre Famille, modules, anciennes adresses
    'goatcounter', // mesure d'audience GoatCounter configurée (lot 1i), site factice
    'images-annales', // images, crédits, annales et dépôts sur un site factice illustré
    'import', // outils/importer.py sur des dépôts factices
    'mesure', // mesure d'audience, site d'essai (lot 1h : venu de « publication »)
    'outils-ci', // classement des tests, choix de la suite, rapport des tests, workflows
    'protection', // gabarit v2 : réponses illisibles à l'inspection, équivalence v1/v2, 20/20, console, accueil, résultats
    'proteger', // production/proteger.py : mise à niveau v1, refus, idempotence, --fiche, --verifier
    'repris', // contenu repris cadre-velo enveloppé, site d'essai « démonstration » (lot 1h : venu de « publication »)
    'reprise', // outils/reprendre.py (lot 1-A) sur des dépôts factices, et la construction des contenus repris
    'signalement', // lot 3s : formulaire « Signaler une erreur » relié au service (site factice) et service simulé
  ],
};

// Expression régulière des fichiers d'une suite (testMatch d'un projet Playwright).
function motif(suite) {
  return new RegExp(`[\\\\/](${SUITES[suite].map((n) => n.replace(/[-]/g, '\\-')).join('|')})\\.spec\\.js$`);
}

module.exports = { SUITES, motif };
