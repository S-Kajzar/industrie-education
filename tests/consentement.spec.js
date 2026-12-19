// Google Analytics 4 avec consentement et temps actif par page (19/12/2026). Site factice avec un code GoatCounter
// et un ID GA4 (compteur et gtag.js simulés : rien ne part sur le réseau). Vérifie : aucune requête vers Google avant
// la réponse ni après un refus ; gtag.js chargé seulement après « Accepter », adresse sans paramètres, signaux Google
// coupés ; choix gardé et modifiable (bouton « Cookies ») ; paliers de temps actif envoyés une fois chacun, et le
// chrono s'arrête sans action. Suite « code » (tests/suites.js).
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { test, expect } = require('@playwright/test');
const { depotFactice, construire, servirSite } = require('./outils');

const CODE = 'essai-ie';
const HOTE = `${CODE}.goatcounter.com`;
const GA4 = 'G-ESSAI12345';
const GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');

test.describe('GA4 avec consentement, temps actif', () => {
  let racine;
  let serveur;

  test.beforeAll(async () => {
    racine = depotFactice((ecrire) => {
      const reglages = JSON.parse(fs.readFileSync(path.join(__dirname, 'donnees', 'depot-admin', 'site.json'), 'utf8'));
      ecrire('site.json', { ...reglages, goatcounter: CODE, ga4: GA4 });
    });
    const resultat = construire(racine);
    if (resultat.status !== 0) throw new Error(resultat.stderr);
    serveur = await servirSite(path.join(racine, '_site'), 4391 + test.info().workerIndex);
  });

  test.afterAll(() => {
    if (serveur) serveur.arreter();
    if (racine) fs.rmSync(racine, { recursive: true, force: true });
  });

  async function preparer(context, page) {
    const envois = [];
    const google = [];
    await context.route(`https://${HOTE}/**`, (route) => {
      envois.push(Object.fromEntries(new URL(route.request().url()).searchParams));
      return route.fulfill({ contentType: 'image/gif', body: GIF });
    });
    await context.route('https://www.googletagmanager.com/**', (route) => {
      google.push(route.request().url());
      return route.fulfill({ contentType: 'text/javascript', body: '/* gtag simulé */' });
    });
    await page.addInitScript(() => { window.goatcounter = { allow_local: true }; });
    const origine = new URL(serveur.adresse).origin;
    const hotes = new Set();
    page.on('request', (r) => { if (!r.url().startsWith(`${origine}/`) && !/^(data|blob|about):/.test(r.url())) hotes.add(new URL(r.url()).host); });
    return { envois, google, hotes };
  }

  const bandeau = (page) => page.getByRole('region', { name: 'Mesure d’audience' });

  test('sans réponse, puis après « Refuser » : aucune requête vers Google, choix gardé', async ({ context, page }) => {
    const { google, hotes } = await preparer(context, page);
    await page.goto(`${serveur.adresse}catalogue/?q=secret`, { waitUntil: 'networkidle' });
    await expect(bandeau(page)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Refuser' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Accepter' })).toBeVisible();
    expect(google).toEqual([]);
    await page.getByRole('button', { name: 'Refuser' }).click();
    await expect(bandeau(page)).toHaveCount(0);
    await page.reload({ waitUntil: 'networkidle' });
    await expect(bandeau(page)).toHaveCount(0);
    expect(google).toEqual([]);
    expect([...hotes]).toEqual([HOTE]);
    expect(await page.evaluate(() => document.cookie)).toBe('');
  });

  test('« Accepter » : gtag.js chargé, adresse sans paramètres, signaux Google coupés ; choix modifiable', async ({ context, page }) => {
    const { google } = await preparer(context, page);
    await page.goto(`${serveur.adresse}catalogue/?q=secret#haut`, { waitUntil: 'networkidle' });
    expect(google).toEqual([]);
    await page.getByRole('button', { name: 'Accepter' }).click();
    await expect.poll(() => google.length).toBe(1);
    expect(google[0]).toBe(`https://www.googletagmanager.com/gtag/js?id=${GA4}`);
    const config = await page.evaluate((id) => {
      const ligne = window.dataLayer.map((a) => Array.from(a)).find((a) => a[0] === 'config' && a[1] === id);
      return ligne && ligne[2];
    }, GA4);
    expect(config.page_location).toBe(`${new URL(serveur.adresse).origin}${new URL(serveur.adresse).pathname}catalogue/`);
    expect(config.allow_google_signals).toBe(false);
    expect(config.allow_ad_personalization_signals).toBe(false);
    // Page suivante : GA4 chargé sans bandeau.
    await page.goto(serveur.adresse, { waitUntil: 'networkidle' });
    await expect(bandeau(page)).toHaveCount(0);
    expect(google).toHaveLength(2);
    // Bouton « Cookies » du pied de page : le bandeau revient ; « Refuser » coupe GA4.
    await page.getByRole('button', { name: 'Cookies' }).click();
    await expect(bandeau(page)).toBeVisible();
    await page.getByRole('button', { name: 'Refuser' }).click();
    expect(await page.evaluate((id) => window[`ga-disable-${id}`], GA4)).toBe(true);
    await page.reload({ waitUntil: 'networkidle' });
    expect(google).toHaveLength(2);
  });

  test('temps actif : un événement par palier, chemin et palier seulement ; le chrono s’arrête sans action', async ({ context, page }) => {
    const { envois } = await preparer(context, page);
    await page.clock.install();
    await page.goto(`${serveur.adresse}catalogue/?q=secret`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Refuser' }).click();
    const paliers = () => envois.filter((e) => e.e === 'true' && /^temps\//.test(e.p)).map((e) => e.p);
    const chemin = `${new URL(serveur.adresse).pathname}catalogue/`;
    await page.mouse.move(10, 10);
    await page.clock.runFor(65000);
    await expect.poll(paliers).toEqual([`temps${chemin}1min`]);
    // Sans action : le temps compte encore 5 min après la dernière action, puis s'arrête (3 min atteint, pas 10).
    await page.clock.runFor(15 * 60000);
    await expect.poll(paliers).toEqual([`temps${chemin}1min`, `temps${chemin}3min`]);
    const actif = await page.evaluate(() => window.goatcounter.temps_actif());
    expect(actif).toBeLessThanOrEqual(5 * 60000 + 10000);
    expect(JSON.stringify(envois)).not.toContain('secret');
  });
});
