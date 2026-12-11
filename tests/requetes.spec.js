// Public mineur : aucune requête vers un autre hôte que le site lui-même (GoatCounter vide), sur chaque page,
// y compris quand on ouvre le calque Projeter (bibliothèque QR) ou qu'on filtre le catalogue. Suite « publication »
// (tests/suites.js). Avec GoatCounter configuré (site factice, compteur simulé) : tests/goatcounter.spec.js, suite « code ».
'use strict';

const fs = require('node:fs');
const { test, expect } = require('@playwright/test');
const { pagesConstruites, fichierDePage, site } = require('./outils');

function surveiller(page, baseURL) {
  const origine = new URL(baseURL).origin;
  const autres = [];
  page.on('request', (requete) => {
    const adresse = requete.url();
    if (!adresse.startsWith(`${origine}/`) && !/^(data|blob|about):/.test(adresse)) autres.push(adresse);
  });
  page.on('dialog', (d) => d.accept());
  return autres;
}

test.describe('aucune requête vers un autre hôte', () => {
  for (const chemin of pagesConstruites()) {
    test(chemin || '(accueil)', async ({ page, baseURL }) => {
      const autres = surveiller(page, baseURL);
      await page.goto(chemin, { waitUntil: 'networkidle' });
      expect(autres).toEqual([]);
    });
  }

  // Lot 1h : le parcours « contenu repris en entraînement » passe sur le site d'essai (tests/repris.spec.js) ; un fichier
  // déposé qui appelle un autre hôte est retenu par la chaîne (outils/controler-fichiers.js), jamais publié.
  test('Projeter et catalogue filtré', async ({ page, baseURL }) => {
    const autres = surveiller(page, baseURL);
    await page.goto('', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Partager la page via un QR-Code' }).click();
    await expect(page.locator('.projeter-qr svg')).toBeVisible();
    await page.goto('catalogue/?theme=mecanique&q=velo', { waitUntil: 'networkidle' });
    expect(autres).toEqual([]);
  });
});

test('pas de mesure d’audience tant que site.json ne donne pas de code GoatCounter', () => {
  test.skip(Boolean(site.goatcounter), 'GoatCounter est configuré dans site.json');
  for (const chemin of pagesConstruites()) {
    expect(fs.readFileSync(fichierDePage(chemin), 'utf8'), chemin).not.toMatch(/goatcounter|mesure\.js|umami/i);
  }
});
