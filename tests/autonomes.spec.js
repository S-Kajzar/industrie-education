// Fichiers autonomes publiés (contenus repris, exercices et annales déposés), quels qu'ils soient : seule l'enveloppe
// est vérifiée (correctif du lot 1g, lot 1h). Pour chacun :
//   - le fichier publié est l'original, plus les seuls ajouts de l'enveloppe, à leur place ;
//   - chaque élément du corps a exactement les mêmes styles calculés qu'avec le fichier d'origine (pièces de
//     l'enveloppe ignorées).
// Un défaut du fichier lui-même (requête vers un autre hôte, débordement à 360 px) est relevé par la chaîne
// (outils/controler-fichiers.js) : la fiche est retenue ou signalée, aucun test n'échoue. Suite « publication » : elle
// passe sur un dépôt sans contenu (aucun test alors) comme sur le contenu réel.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { test, expect } = require('@playwright/test');
const { SITE, stylesDuCorps, commeExternalise, autonomes, sansTitreDuFichier } = require('./outils');

const ENVELOPPE = /<!-- début de l’enveloppe industrie\.education -->[\s\S]*?<!-- fin de l’enveloppe industrie\.education -->/g;

const AUTONOMES = autonomes();

test.describe('le fichier publié est l’original, plus les seuls ajouts de l’enveloppe', () => {
  for (const [chemin, original, genre, , images] of AUTONOMES) {
    test(chemin, () => {
      const source = fs.readFileSync(original, 'utf8');
      const publie = fs.readFileSync(path.join(SITE, chemin, 'index.html'), 'utf8');
      const blocs = publie.match(ENVELOPPE) || [];
      // Une annale reçoit en plus, en premier, le titre et la description du site juste après <meta charset>.
      const annale = chemin.startsWith('annales/');
      // Module et ses ressources (14/12/2026) : en premier, le script qui donne son adresse à chaque ressource.
      // 19/12/2026 : tout fichier autonome hors page de module reçoit aussi le titre et la description de sa fiche.
      const enTete = annale || genre || blocs.length === 4;
      if (genre !== 'module') expect(blocs, 'titre de la fiche en tête de <head>').toHaveLength(4);
      const [debutTete, tete, haut, bas, ...reste] = enTete ? blocs : ['', ...blocs];
      expect(reste).toHaveLength(0);
      expect(bas).toBeTruthy();
      if (annale || !genre) expect(debutTete).toContain('<title>');
      if (genre === 'vue') expect(debutTete).toContain('vue ouverte par cette page');
      else if (genre) expect(debutTete).toContain('adresse propre de chaque exercice');
      if (genre === 'vue') expect(debutTete).toContain('<title>');
      // Annale, module : images intégrées servies à côté de la page (outils/outils.js, commeExternalise) ; ressource
      // d'un module : celles de la page du module.
      if (genre === 'exercice') expect(debutTete).toContain('<title>');
      expect(publie.replace(ENVELOPPE, '')).toBe(sansTitreDuFichier(genre === 'exercice' ? commeExternalise(source, images)
        : (annale || (genre && genre !== 'vue') ? commeExternalise(source) : source), enTete ? debutTete : ''));
      // Tête juste avant </head>, bandeau juste après <body…>, pied juste avant le dernier </body>. Le texte d'un
      // script peut contenir « </head> » ou « <body> » (annale qui imprime ses documents réponses) : on vérifie ce qui
      // entoure chaque bloc, pas la première occurrence de la balise.
      expect(publie.startsWith('</head>', publie.indexOf(tete) + tete.length)).toBe(true);
      expect(publie.slice(0, publie.indexOf(haut))).toMatch(/<body[^>]*>$/);
      expect(publie.indexOf(bas) + bas.length).toBe(publie.lastIndexOf('</body>'));
      if (enTete) expect(publie.slice(0, publie.indexOf(debutTete))).toMatch(/<meta charset[^>]*>$|<head[^>]*>$/i);
    });
  }
});

test.describe('aucun style écrasé, élément par élément', () => {
  for (const [chemin, original, , cle] of AUTONOMES) {
    test(chemin, async ({ browser, baseURL }) => {
      // Ressource d'un module : le fichier du module ouvert sur cette ressource (?ex= ou #ancre) ; fichier à plusieurs
      // vues : ouvert sur la vue de la fiche (#ancre).
      const avant = await stylesDuCorps(browser, `file://${original}${cle || ''}`);
      const apres = await stylesDuCorps(browser, new URL(chemin, baseURL).href);
      expect(apres.length).toBe(avant.length);
      const differences = avant.map((o, i) => [i, o, apres[i]]).filter(([, o, e]) => o !== e).slice(0, 5);
      expect(differences).toEqual([]);
    });
  }
});
