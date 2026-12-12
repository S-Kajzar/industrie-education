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
const { DEPOT, SITE, contenus, annales, stylesDuCorps, commeExternalise } = require('./outils');

const ENVELOPPE = /<!-- début de l’enveloppe industrie\.education -->[\s\S]*?<!-- fin de l’enveloppe industrie\.education -->/g;

const AUTONOMES = [
  ...contenus().filter((c) => c.mode === 'repris' || c.fichier)
    .map((c) => [c.chemin, c.fichier ? path.join(DEPOT, c.fichier) : path.join(DEPOT, 'contenus', c.chemin, 'index.html')]),
  ...annales().map((a) => [a.chemin, a.fichier ? path.join(DEPOT, a.fichier) : path.join(DEPOT, 'annales', a.id, 'index.html')]),
];

test.describe('le fichier publié est l’original, plus les seuls ajouts de l’enveloppe', () => {
  for (const [chemin, original] of AUTONOMES) {
    test(chemin, () => {
      const source = fs.readFileSync(original, 'utf8');
      const publie = fs.readFileSync(path.join(SITE, chemin, 'index.html'), 'utf8');
      const blocs = publie.match(ENVELOPPE) || [];
      // Une annale reçoit en plus, en premier, le titre et la description du site juste après <meta charset>.
      const annale = chemin.startsWith('annales/');
      const [debutTete, tete, haut, bas, ...reste] = annale ? blocs : ['', ...blocs];
      expect(reste).toHaveLength(0);
      expect(bas).toBeTruthy();
      if (annale) expect(debutTete).toContain('<title>');
      // Annale : images intégrées servies à côté de la page (outils/outils.js, commeExternalise).
      expect(publie.replace(ENVELOPPE, '')).toBe(annale ? commeExternalise(source) : source);
      // Tête juste avant </head>, bandeau juste après <body…>, pied juste avant le dernier </body>. Le texte d'un
      // script peut contenir « </head> » ou « <body> » (annale qui imprime ses documents réponses) : on vérifie ce qui
      // entoure chaque bloc, pas la première occurrence de la balise.
      expect(publie.startsWith('</head>', publie.indexOf(tete) + tete.length)).toBe(true);
      expect(publie.slice(0, publie.indexOf(haut))).toMatch(/<body[^>]*>$/);
      expect(publie.indexOf(bas) + bas.length).toBe(publie.lastIndexOf('</body>'));
      if (annale) expect(publie.slice(0, publie.indexOf(debutTete))).toMatch(/<meta charset[^>]*>$|<head[^>]*>$/i);
    });
  }
});

test.describe('aucun style écrasé, élément par élément', () => {
  for (const [chemin, original] of AUTONOMES) {
    test(chemin, async ({ browser, baseURL }) => {
      const avant = await stylesDuCorps(browser, `file://${original}`);
      const apres = await stylesDuCorps(browser, new URL(chemin, baseURL).href);
      expect(apres.length).toBe(avant.length);
      const differences = avant.map((o, i) => [i, o, apres[i]]).filter(([, o, e]) => o !== e).slice(0, 5);
      expect(differences).toEqual([]);
    });
  }
});
