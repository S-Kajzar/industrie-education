// « Signaler une erreur » relié au service de signalement (lot 3s). Suite « code » : site factice et service simulé,
// rien ne part sur le réseau.
//   - Site : avec « signalement » dans site.json, chaque contenu (natif ou repris) porte le formulaire replié, sans
//     donnée personnelle, et À propos porte le formulaire des remarques générales ; l'envoi se fait sans quitter la
//     page et rien n'est envoyé au chargement.
//   - Service (signalement/worker.mjs) : contrôles du formulaire, piège à robots, origine, texte rendu inerte dans
//     le ticket, réponses JSON et HTML.
// Sans « signalement » : lien vers un courriel ou vers À propos (tests/contenu.spec.js).
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test, expect } = require('@playwright/test');
const { depotFactice, construire, servirSite, DONNEES_ESSAI } = require('./outils');

const SERVICE = 'https://signalement.essai.workers.dev/';

test.describe('site avec le service de signalement', () => {
  let racine;
  let serveur;

  test.beforeAll(async () => {
    racine = depotFactice((ecrire) => {
      const reglages = JSON.parse(fs.readFileSync(path.join(DONNEES_ESSAI, 'site.json'), 'utf8'));
      ecrire('site.json', { ...reglages, signalement: SERVICE });
    });
    const resultat = construire(racine);
    if (resultat.status !== 0) throw new Error(resultat.stderr);
    serveur = await servirSite(path.join(racine, '_site'), 4391 + test.info().workerIndex);
  });

  test.afterAll(() => {
    if (serveur) serveur.arreter();
    if (racine) fs.rmSync(racine, { recursive: true, force: true });
  });

  test('formulaire replié en bas d’un contenu : page, contenu, aucun champ personnel', async ({ page }) => {
    const hotes = new Set();
    page.on('request', (r) => { if (!r.url().startsWith(serveur.adresse)) hotes.add(r.url()); });
    await page.goto(`${serveur.adresse}essai/deux/`, { waitUntil: 'networkidle' });
    const boite = page.locator('.contenu-signaler .signaler-boite');
    await expect(boite.locator('summary.signaler')).toHaveText('Signaler une erreur');
    const formulaire = boite.locator('form[data-signaler]');
    await expect(formulaire).toBeHidden();
    await expect(formulaire).toHaveAttribute('action', SERVICE);
    await expect(formulaire).toHaveAttribute('method', 'post');
    await expect(formulaire.locator('input[name="contenu"]')).toHaveValue('deux');
    expect(await formulaire.locator('input[name="page"]').inputValue()).toMatch(/\/essai\/deux\/$/);
    const noms = await formulaire.locator('[name]').evaluateAll((champs) => champs.map((c) => c.name));
    expect(noms.sort()).toEqual(['contenu', 'endroit', 'message', 'page', 'site', 'titre', 'type']);
    await expect(formulaire.locator('input[type="email"]')).toHaveCount(0);
    expect([...hotes], 'aucune requête au chargement').toEqual([]);
  });

  test('envoi sans quitter la page, message de confirmation, formulaire vidé', async ({ page }) => {
    const envois = [];
    await page.route(`${SERVICE}**`, (route) => {
      envois.push(route.request().postData());
      return route.fulfill({ status: 201, contentType: 'application/json', body: '{"ok":true}', headers: { 'Access-Control-Allow-Origin': '*' } });
    });
    await page.goto(`${serveur.adresse}essai/deux/`);
    await page.locator('.contenu-signaler summary').click();
    await page.selectOption('#signaler-type', 'correction');
    await page.fill('#signaler-endroit', 'question 3');
    await page.fill('#signaler-message', 'Le résultat devrait être 12 N et non 1,2 N.');
    await page.getByRole('button', { name: 'Envoyer le signalement' }).click();
    await expect(page.locator('.signaler-etat')).toContainText('Merci');
    await expect(page.locator('#signaler-message')).toHaveValue('');
    expect(page.url()).toMatch(/\/essai\/deux\/$/);
    expect(envois).toHaveLength(1);
    const donnees = new URLSearchParams(envois[0]);
    expect(donnees.get('contenu')).toBe('deux');
    expect(donnees.get('type')).toBe('correction');
    expect(donnees.get('endroit')).toBe('question 3');
    expect(donnees.get('site')).toBe('');
  });

  test('erreur du service : message affiché, texte conservé', async ({ page }) => {
    await page.route(`${SERVICE}**`, (route) => route.fulfill({
      status: 429, contentType: 'application/json', body: '{"ok":false,"erreur":"Trop de signalements aujourd’hui : réessayez demain."}',
      headers: { 'Access-Control-Allow-Origin': '*' },
    }));
    await page.goto(`${serveur.adresse}essai/deux/`);
    await page.locator('.contenu-signaler summary').click();
    await page.fill('#signaler-message', 'Une coquille dans le titre de la partie 2.');
    await page.getByRole('button', { name: 'Envoyer le signalement' }).click();
    await expect(page.locator('.signaler-etat')).toContainText('réessayez demain');
    await expect(page.locator('.signaler-etat')).toHaveAttribute('data-erreur', '');
    await expect(page.locator('#signaler-message')).not.toHaveValue('');
  });

  test('À propos : formulaire ouvert pour une remarque générale', async ({ page }) => {
    await page.goto(`${serveur.adresse}a-propos/`);
    const formulaire = page.locator('#signaler ~ .signaler-boite form[data-signaler]');
    await expect(formulaire).toBeVisible();
    await expect(formulaire.locator('input[name="contenu"]')).toHaveValue('general');
    await expect(formulaire.locator('#signaler-type')).toHaveValue('remarque');
  });

  test('lisible à 360 px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(`${serveur.adresse}essai/deux/`);
    await page.locator('.contenu-signaler summary').click();
    const largeur = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(largeur).toBeLessThanOrEqual(360);
  });
});

test.describe('service de signalement (worker)', () => {
  let service;
  const env = { DEPOT: 'proprietaire/tickets', ORIGINES: 'https://s-kajzar.github.io', GITHUB_TOKEN: 'jeton-essai' };
  const valide = {
    page: 'https://s-kajzar.github.io/industrie-education/essai/deux/?x=1#q3', contenu: 'deux', titre: 'Contenu deux',
    type: 'correction', endroit: 'question 3', message: 'Le résultat devrait être 12 N et non 1,2 N.', site: '',
  };
  const requete = (champs, accept = 'application/json') => new Request('https://service.test/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: accept, Origin: 'https://s-kajzar.github.io' },
    body: new URLSearchParams(champs).toString(),
  });

  test.beforeAll(async () => {
    service = await import(pathToFileURL(path.join(__dirname, '..', 'signalement', 'worker.mjs')).href);
  });

  async function envoyer(champs, accept) {
    const appels = [];
    const origine = globalThis.fetch;
    globalThis.fetch = async (url, options) => { appels.push({ url, options }); return new Response('{}', { status: 201 }); };
    try {
      const reponse = await service.traiter(requete(champs, accept), env);
      return { reponse, appels };
    } finally {
      globalThis.fetch = origine;
    }
  }

  test('signalement valide : une issue « à trier » dans le dépôt des tickets, sans paramètre d’adresse', async () => {
    const { reponse, appels } = await envoyer(valide);
    expect(reponse.status).toBe(201);
    expect(await reponse.json()).toEqual({ ok: true });
    expect(reponse.headers.get('Access-Control-Allow-Origin')).toBe('https://s-kajzar.github.io');
    expect(appels).toHaveLength(1);
    expect(appels[0].url).toBe('https://api.github.com/repos/proprietaire/tickets/issues');
    const issue = JSON.parse(appels[0].options.body);
    expect(issue.labels).toEqual(['à trier', 'correction']);
    expect(issue.title).toBe('[correction] Contenu deux — question 3');
    expect(issue.body).toContain('https://s-kajzar.github.io/industrie-education/essai/deux/\n');
    expect(issue.body).not.toContain('x=1');
  });

  test('piège à robots : réponse « merci », aucun ticket', async () => {
    const { reponse, appels } = await envoyer({ ...valide, site: 'https://spam.example' });
    expect(reponse.status).toBe(200);
    expect(appels).toHaveLength(0);
  });

  test('refus : autre origine, type inconnu, message trop court ou trop long, contenu invalide', async () => {
    for (const champs of [
      { ...valide, page: 'https://ailleurs.example/page/' },
      { ...valide, type: 'autre' },
      { ...valide, message: 'court' },
      { ...valide, message: 'x'.repeat(1001) },
      { ...valide, contenu: '../../etc' },
    ]) {
      const { reponse, appels } = await envoyer(champs);
      expect(reponse.status, JSON.stringify(champs).slice(0, 80)).toBe(400);
      expect(appels).toHaveLength(0);
    }
  });

  test('message rendu inerte : ni clôture de bloc, ni mention, ni lien actifs', async () => {
    const message = 'Voir @quelquun et [lien](https://x.example)\n~~~~\n# Titre injecté\n```';
    const { body } = service.issue({ ...valide, page: 'https://s-kajzar.github.io/a/', message });
    const bloc = body.split('**Message du visiteur**')[1];
    const lignes = bloc.split('\n');
    const ouverture = lignes.indexOf('~~~~text');
    const fermeture = lignes.indexOf('~~~~', ouverture + 1);
    expect(ouverture).toBeGreaterThan(-1);
    // Le seul « ~~~~ » seul sur sa ligne est la clôture ajoutée par le service, après tout le message.
    expect(lignes.slice(ouverture + 1, fermeture).join('\n')).toContain('# Titre injecté');
    expect(lignes.slice(fermeture + 1).join('\n')).not.toContain('Titre injecté');
  });

  test('envoi sans JavaScript : page HTML de remerciement avec retour à la page', async () => {
    const { reponse } = await envoyer(valide, 'text/html');
    expect(reponse.headers.get('Content-Type')).toContain('text/html');
    const html = await reponse.text();
    expect(html).toContain('Merci');
    expect(html).toContain('href="https://s-kajzar.github.io/industrie-education/essai/deux/?x=1#q3"');
  });

  test('autre méthode que POST : refusée', async () => {
    const reponse = await service.traiter(new Request('https://service.test/'), env);
    expect(reponse.status).toBe(405);
  });
});
