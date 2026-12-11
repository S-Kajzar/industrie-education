// Mesure d'audience configurée (lot 1i) : avec un code GoatCounter dans site.json (site factice, compteur simulé), le
// seul hôte extérieur contacté est celui du compteur, sur chaque page, et le programme d'envoi (_/mesure.js) est
// servi par le site. Suite « code » (tests/suites.js) : le site factice ne dépend pas du contenu réel. Sans
// GoatCounter, aucune requête tierce : tests/requetes.spec.js. Événements des annales : tests/mesure.spec.js.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { test, expect } = require('@playwright/test');
const { depotFactice, construire, servirSite } = require('./outils');

const CODE = 'essai-ie';
const HOTE = `${CODE}.goatcounter.com`;
// Image 1×1 renvoyée par le compteur simulé (rien ne part sur le réseau).
const GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');

test.describe('avec GoatCounter configuré', () => {
  let racine;
  let serveur;

  test.beforeAll(async () => {
    racine = depotFactice((ecrire) => {
      const reglages = JSON.parse(fs.readFileSync(path.join(__dirname, 'donnees', 'depot-admin', 'site.json'), 'utf8'));
      ecrire('site.json', { ...reglages, goatcounter: CODE });
    });
    const resultat = construire(racine);
    if (resultat.status !== 0) throw new Error(resultat.stderr);
    serveur = await servirSite(path.join(racine, '_site'), 4291 + test.info().workerIndex);
  });

  test.afterAll(() => {
    if (serveur) serveur.arreter();
    if (racine) fs.rmSync(racine, { recursive: true, force: true });
  });

  // Compteur simulé ; envois notés (paramètres de chaque requête). allow_local : le site d'essai est sur 127.0.0.1.
  async function preparer(context, page, { local = true } = {}) {
    const envois = [];
    const hotes = new Set();
    await context.route(`https://${HOTE}/**`, (route) => {
      envois.push(Object.fromEntries(new URL(route.request().url()).searchParams));
      return route.fulfill({ contentType: 'image/gif', body: GIF });
    });
    if (local) await page.addInitScript(() => { window.goatcounter = { allow_local: true }; });
    const origine = new URL(serveur.adresse).origin;
    page.on('request', (r) => { if (!r.url().startsWith(`${origine}/`) && !/^(data|blob|about):/.test(r.url())) hotes.add(new URL(r.url()).host); });
    return { envois, hotes };
  }

  test('seul l’hôte du compteur GoatCounter est contacté, une page vue par page', async ({ context, page }) => {
    const { envois, hotes } = await preparer(context, page);
    const pages = fs.readdirSync(path.join(racine, '_site'), { recursive: true })
      .filter((f) => f.endsWith('index.html') && !f.startsWith('_') && !f.startsWith('admin'))
      .map((f) => f.replace(/index\.html$/, '').split(path.sep).join('/'));
    expect(pages.length).toBeGreaterThan(20);
    for (const chemin of pages) {
      await page.goto(serveur.adresse + chemin, { waitUntil: 'networkidle' });
      expect(await page.locator(`script[src*="_/mesure.js"][data-goatcounter="https://${HOTE}/count"]`).count(), chemin).toBe(1);
    }
    expect([...hotes]).toEqual([HOTE]);
    expect(envois.length).toBe(pages.length);
    for (const envoi of envois) {
      expect(envoi.p).toMatch(/^\/[^?#]*$/);
      expect(envoi.e).toBeUndefined();
      expect(Object.keys(envoi).sort()).toEqual(expect.arrayContaining(['p', 's', 'rnd']));
    }
  });

  test('page vue : chemin sans paramètres ni ancre, provenance sans paramètres, rien d’autre', async ({ context, page }) => {
    const { envois } = await preparer(context, page);
    const base = new URL(serveur.adresse);
    await page.goto(`${serveur.adresse}catalogue/?q=secret-eleve#haut`, { waitUntil: 'networkidle', referer: 'https://ent.exemple.test/cours?jeton=123' });
    expect(envois).toHaveLength(1);
    const [envoi] = envois;
    expect(envoi.p).toBe(`${base.pathname}catalogue/`);
    expect(envoi.r).toBe('https://ent.exemple.test/cours');
    expect(envoi.t).toBe(await page.title());
    expect(Object.keys(envoi).sort()).toEqual(['b', 'p', 'r', 'rnd', 's', 't']);
    // Navigateur piloté (navigator.webdriver) : signalé comme robot, GoatCounter l'écarte.
    expect(Number(envoi.b)).toBeGreaterThanOrEqual(150);
    expect(JSON.stringify(envois)).not.toContain('secret');
  });

  test('événement : nom dans « path », identifiant de la page en titre, sans provenance', async ({ context, page }) => {
    const { envois } = await preparer(context, page);
    await page.goto(serveur.adresse, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Partager la page via un QR-Code' }).first().click();
    await expect.poll(() => envois.length).toBe(2);
    expect(envois[1]).toMatchObject({ p: 'projeter', t: 'accueil', e: 'true' });
    expect(envois[1].r).toBeUndefined();
  });

  test('depuis l’ordinateur du développeur (127.0.0.1) : rien n’est envoyé', async ({ context, page }) => {
    const { envois, hotes } = await preparer(context, page, { local: false });
    await page.goto(serveur.adresse, { waitUntil: 'networkidle' });
    expect(await page.evaluate(() => typeof window.goatcounter.count)).toBe('function');
    expect(envois).toEqual([]);
    expect([...hotes]).toEqual([]);
  });
});
