// Lisible à 360 px de large : aucun défilement horizontal sur chaque page construite par le site (accueil et
// catalogue en tête), y compris le calque Projeter.
// Lot 1h : pour un fichier autonome (contenu repris, exercice ou annale déposés), seule l'enveloppe est vérifiée :
// elle n'ajoute aucun débordement à celui du fichier brut. Un fichier qui déborde lui-même est signalé « à
// compléter » par la chaîne (outils/controler-fichiers.js), sans faire échouer de test. Les parcours qui supposent
// un contenu précis (contenu repris en entraînement, filtres du catalogue) passent sur le site d'essai
// « démonstration » : tests/repris.spec.js, tests/catalogue.spec.js.
'use strict';

const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test, expect } = require('@playwright/test');
const { DEPOT, pagesConstruites, contenus, annales } = require('./outils');

test.use({ viewport: { width: 360, height: 740 } });

const debordement = (page) => page.evaluate(async () => {
  await document.fonts.ready;
  return document.documentElement.scrollWidth - document.documentElement.clientWidth;
});

// Fichier brut de chaque page autonome publiée.
const BRUTS = new Map([
  ...contenus().filter((c) => c.mode === 'repris' || c.fichier)
    .map((c) => [c.chemin, c.fichier ? path.join(DEPOT, c.fichier) : path.join(DEPOT, 'contenus', c.chemin, 'index.html')]),
  ...annales().map((a) => [a.chemin, a.fichier ? path.join(DEPOT, a.fichier) : path.join(DEPOT, 'annales', a.id, 'index.html')]),
]);

const PRIORITAIRES = ['', 'catalogue/'];
const pages = [...PRIORITAIRES, ...pagesConstruites().filter((c) => !PRIORITAIRES.includes(c))];

for (const chemin of pages) {
  const brut = BRUTS.get(chemin);
  test(`${chemin || '(accueil)'} : ${brut ? 'l’enveloppe n’ajoute aucun débordement' : 'pas de défilement horizontal'} à 360 px`, async ({ page }) => {
    page.on('dialog', (d) => d.accept());
    if (!brut) {
      await page.goto(chemin);
      expect(await debordement(page)).toBeLessThanOrEqual(0);
      return;
    }
    await page.goto(pathToFileURL(brut).href);
    const original = await debordement(page);
    await page.goto(chemin);
    expect(await debordement(page)).toBeLessThanOrEqual(Math.max(0, original));
  });
}

test('calque Projeter à 360 px', async ({ page }) => {
  await page.goto('');
  await page.locator('.site-tete [data-projeter]').click();
  await expect(page.locator('.projeter-qr svg')).toBeVisible();
  expect(await debordement(page)).toBeLessThanOrEqual(0);
  const boite = await page.locator('.projeter-qr').boundingBox();
  expect(boite.x).toBeGreaterThanOrEqual(0);
  expect(boite.x + boite.width).toBeLessThanOrEqual(360);
});
