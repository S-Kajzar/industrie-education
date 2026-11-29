// Tests du site (npm test) : la construction écrit _site/, puis Playwright le sert localement
// (tests/serveur.js, comme GitHub Pages) et le vérifie dans Chromium. Aucun accès au réseau.
//
// Deux projets, un par suite (lot 1f, tests/suites.js) :
//   npx playwright test                        # suite complète (npm test)
//   npx playwright test --project=publication  # site construit seulement (npm run test:publication)
//   npx playwright test --project=code         # code seulement
// En intégration continue (CI défini) : une nouvelle tentative par test ; un test réussi à la seconde est « instable »
// (listé dans le résumé de publication par outils/rapport-tests.js, d'après .cache/resultats-tests.json).
'use strict';

const { defineConfig } = require('@playwright/test');
const { base } = require('./site.json');
const { motif } = require('./tests/suites');

const PORT = Number(process.env.PORT_TESTS || 4173);
const ADRESSE = `http://127.0.0.1:${PORT}${base}`;
const CI = !!process.env.CI;

module.exports = defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.js',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? [['list'], ['github'], ['json', { outputFile: '.cache/resultats-tests.json' }]] : 'list',
  use: {
    baseURL: ADRESSE,
    browserName: 'chromium',
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    trace: 'off',
  },
  projects: [
    { name: 'publication', testMatch: motif('publication') },
    { name: 'code', testMatch: motif('code') },
  ],
  webServer: {
    command: 'node tests/serveur.js',
    env: { PORT: String(PORT) },
    url: ADRESSE,
    reuseExistingServer: !CI,
  },
});
