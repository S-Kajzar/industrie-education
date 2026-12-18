// Formulaire de contact (lot 3s ; page Contact et bouton « Signaler / commenter », 13/12/2026). Suite « code » :
// sites factices et service simulé, rien ne part sur le réseau.
//   - Avec service (site.json → « signalement ») : formulaire replié sous chaque contenu, ressource fixée ; page
//     Contact avec la liste des sujets ; « Sujet » affiché seulement pour une erreur ou un commentaire ; envoi sans
//     quitter la page ; aucun champ personnel ; rien n'est envoyé au chargement.
//   - Sans service, avec une adresse de contact : le même formulaire prépare un courriel prérempli.
//   - Service (signalement/worker.mjs) : contrôles, motifs, piège à robots, origine, texte inerte, réponses JSON/HTML.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test, expect } = require('@playwright/test');
const { depotFactice, construire, servirSite, DONNEES_ESSAI } = require('./outils');

const SERVICE = 'https://signalement.essai.workers.dev/';
const CONTACT = 'contact@exemple.test';

function siteFactice(reglages, port) {
  const etat = {};
  test.beforeAll(async () => {
    etat.racine = depotFactice((ecrire) => {
      const base = JSON.parse(fs.readFileSync(path.join(DONNEES_ESSAI, 'site.json'), 'utf8'));
      ecrire('site.json', { ...base, ...reglages });
      // Bouton du gabarit de conversion (production/gabarit-exercice-interactif.html), masqué hors du site.
      ecrire('contenus/essai/deux/index.html', '<p>Contenu factice.</p>\n<button type="button" data-ie-signaler hidden>Signaler / commenter</button>\n');
    });
    const resultat = construire(etat.racine);
    if (resultat.status !== 0) throw new Error(resultat.stderr);
    etat.serveur = await servirSite(path.join(etat.racine, '_site'), port + test.info().workerIndex);
  });
  test.afterAll(() => {
    if (etat.serveur) etat.serveur.arreter();
    if (etat.racine) fs.rmSync(etat.racine, { recursive: true, force: true });
  });
  return etat;
}

test.describe('site avec le service de signalement', () => {
  const etat = siteFactice({ signalement: SERVICE, contact: CONTACT }, 4391);
  const adresse = (chemin) => etat.serveur.adresse + chemin;

  test('bouton replié en bas d’un contenu : ressource fixée, aucun champ personnel, rien au chargement', async ({ page }) => {
    const hotes = new Set();
    page.on('request', (r) => { if (!r.url().startsWith(etat.serveur.adresse)) hotes.add(r.url()); });
    await page.goto(adresse('essai/deux/'), { waitUntil: 'networkidle' });
    const boite = page.locator('.contenu-signaler .signaler-boite');
    await expect(boite.locator('summary.signaler')).toHaveText('Signaler / commenter');
    await expect(boite.locator('summary')).toHaveClass(/btn-contour/);
    const formulaire = boite.locator('form[data-signaler]');
    await expect(formulaire).toBeHidden();
    await expect(formulaire).toHaveAttribute('action', SERVICE);
    await expect(formulaire.locator('input[name="contenu"]')).toHaveValue('deux');
    await expect(formulaire.locator('.signaler-ressource')).toContainText('Contenu deux');
    expect(await formulaire.locator('input[name="page"]').inputValue()).toMatch(/\/essai\/deux\/$/);
    const noms = await formulaire.locator('[name]').evaluateAll((champs) => champs.map((c) => c.name));
    expect(noms.sort()).toEqual(['contenu', 'endroit', 'message', 'motif', 'page', 'profil', 'site', 'titre']);
    await expect(formulaire.locator('input[type="email"]')).toHaveCount(0);
    expect([...hotes], 'aucune requête au chargement').toEqual([]);
  });

  test('bouton du gabarit de conversion : affiché sur le site, ouvre le formulaire de l’enveloppe', async ({ page }) => {
    await page.goto(adresse('essai/deux/'));
    const bouton = page.locator('[data-ie-signaler]');
    await expect(bouton).toBeVisible();
    await bouton.click();
    await expect(page.locator('.contenu-signaler form[data-signaler]')).toBeVisible();
    await expect(page.locator('#signaler-motif')).toBeFocused();
  });

  test('« Sujet » seulement pour une erreur ou un commentaire ; renvoi vers l’adresse pour une réponse', async ({ page }) => {
    await page.goto(adresse('essai/deux/'));
    await page.locator('.contenu-signaler summary').click();
    const sujet = page.locator('[data-si-sujet]');
    const reponse = page.locator('[data-si-reponse]');
    await expect(sujet).toBeVisible();
    await expect(reponse).toBeHidden();
    await page.selectOption('#signaler-motif', 'autre');
    await expect(sujet).toBeHidden();
    await expect(reponse).toBeVisible();
    await expect(reponse.locator('a')).toHaveAttribute('href', new RegExp(`^mailto:${CONTACT}\\?subject=`));
    await page.selectOption('#signaler-motif', 'commentaire');
    await expect(sujet).toBeVisible();
  });

  test('envoi sans quitter la page, message de confirmation, formulaire vidé', async ({ page }) => {
    const envois = [];
    await page.route(`${SERVICE}**`, (route) => {
      envois.push(route.request().postData());
      return route.fulfill({ status: 201, contentType: 'application/json', body: '{"ok":true}', headers: { 'Access-Control-Allow-Origin': '*' } });
    });
    await page.goto(adresse('essai/deux/'));
    await page.locator('.contenu-signaler summary').click();
    await page.selectOption('#signaler-motif', 'erreur');
    await page.selectOption('#signaler-profil', 'eleve');
    await page.fill('#signaler-endroit', 'question 3');
    await page.fill('#signaler-message', 'Le résultat devrait être 12 N et non 1,2 N.');
    await page.getByRole('button', { name: 'Envoyer' }).click();
    await expect(page.locator('.signaler-etat')).toContainText('Merci');
    await expect(page.locator('#signaler-message')).toHaveValue('');
    expect(page.url()).toMatch(/\/essai\/deux\/$/);
    expect(envois).toHaveLength(1);
    const donnees = new URLSearchParams(envois[0]);
    expect(Object.fromEntries(donnees)).toMatchObject({ contenu: 'deux', motif: 'erreur', profil: 'eleve', endroit: 'question 3', site: '' });
  });

  test('motif sans sujet : envoyé comme « le site en général »', async ({ page }) => {
    const envois = [];
    await page.route(`${SERVICE}**`, (route) => {
      envois.push(route.request().postData());
      return route.fulfill({ status: 201, contentType: 'application/json', body: '{"ok":true}', headers: { 'Access-Control-Allow-Origin': '*' } });
    });
    await page.goto(adresse('essai/deux/'));
    await page.locator('.contenu-signaler summary').click();
    await page.selectOption('#signaler-motif', 'besoin');
    await page.fill('#signaler-message', 'Il manque un cours sur les engrenages.');
    await page.getByRole('button', { name: 'Envoyer' }).click();
    await expect(page.locator('.signaler-etat')).toContainText('Merci');
    const donnees = new URLSearchParams(envois[0]);
    expect(donnees.get('contenu')).toBe('general');
    expect(donnees.has('endroit')).toBe(false);
  });

  test('erreur du service : message affiché, texte conservé', async ({ page }) => {
    await page.route(`${SERVICE}**`, (route) => route.fulfill({
      status: 429, contentType: 'application/json', body: '{"ok":false,"erreur":"Trop de messages aujourd’hui : réessayez demain."}',
      headers: { 'Access-Control-Allow-Origin': '*' },
    }));
    await page.goto(adresse('essai/deux/'));
    await page.locator('.contenu-signaler summary').click();
    await page.fill('#signaler-message', 'Une coquille dans le titre de la partie 2.');
    await page.getByRole('button', { name: 'Envoyer' }).click();
    await expect(page.locator('.signaler-etat')).toContainText('réessayez demain');
    await expect(page.locator('.signaler-etat')).toHaveAttribute('data-erreur', '');
    await expect(page.locator('#signaler-message')).not.toHaveValue('');
  });

  test('page Contact : lien dans le pied de page, formulaire ouvert, sujets par thème', async ({ page }) => {
    await page.goto(adresse(''));
    await page.locator('.pied-liens').getByRole('link', { name: 'Contact' }).click();
    await expect(page).toHaveURL(/\/contact\/$/);
    const formulaire = page.locator('form[data-signaler]');
    await expect(formulaire).toBeVisible();
    const sujet = formulaire.locator('#signaler-contenu');
    await expect(sujet).toHaveValue('general');
    expect(await sujet.locator('optgroup').count()).toBeGreaterThan(0);
    for (const id of ['un', 'deux', 'trois']) await expect(sujet.locator(`option[value="${id}"]`)).toHaveCount(1);
    await expect(page.locator('main')).toContainText(CONTACT);
  });

  test('lisible à 360 px (contenu et page Contact)', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(adresse('essai/deux/'));
    await page.locator('.contenu-signaler summary').click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    await page.goto(adresse('contact/'));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  });
});

test.describe('site sans service, avec une adresse de contact', () => {
  const etat = siteFactice({ signalement: '', contact: CONTACT }, 4421);

  test('le formulaire prépare un courriel prérempli (motif, sujet, message)', async ({ page }) => {
    await page.goto(`${etat.serveur.adresse}essai/deux/`);
    const formulaire = page.locator('.contenu-signaler form[data-signaler]');
    await expect(formulaire).toHaveAttribute('data-courriel', CONTACT);
    await page.locator('.contenu-signaler summary').click();
    await page.fill('#signaler-message', 'La réponse de la question 2 est fausse.');
    const [requete] = await Promise.all([
      page.waitForEvent('request', (r) => r.url().startsWith('mailto:'), { timeout: 5000 }).catch(() => null),
      page.getByRole('button', { name: 'Préparer le courriel' }).click(),
    ]);
    await expect(page.locator('.signaler-etat')).toContainText('messagerie');
    if (requete) {
      const url = new URL(requete.url());
      expect(url.pathname).toBe(CONTACT);
      expect(url.searchParams.get('subject')).toBe('Signaler une erreur : Contenu deux');
      expect(url.searchParams.get('body')).toContain('La réponse de la question 2 est fausse.');
    }
  });

  test('page Contact : seulement l’adresse, ni formulaire ni rubrique « Vos données » (18/12/2026)', async ({ page }) => {
    await page.goto(`${etat.serveur.adresse}contact/`);
    await expect(page.locator('main form')).toHaveCount(0);
    await expect(page.locator(`main a[href="mailto:${CONTACT}"]`)).toHaveCount(1);
    await expect(page.locator('#donnees')).toHaveCount(0);
  });
});

test.describe('service de signalement (worker)', () => {
  let service;
  const env = { DEPOT: 'proprietaire/tickets', ORIGINES: 'https://s-kajzar.github.io', GITHUB_TOKEN: 'jeton-essai' };
  const valide = {
    page: 'https://s-kajzar.github.io/industrie-education/essai/deux/?x=1#q3', contenu: 'deux', titre: 'Contenu deux',
    motif: 'erreur', profil: 'enseignant', endroit: 'question 3', message: 'Le résultat devrait être 12 N et non 1,2 N.', site: '',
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
    expect(issue.labels).toEqual(['à trier', 'erreur']);
    expect(issue.title).toBe('[erreur] Contenu deux — question 3');
    expect(issue.body).toContain('**Profil** : enseignant ou formateur');
    expect(issue.body).toContain('**validé**');
    expect(issue.body).toContain('https://s-kajzar.github.io/industrie-education/essai/deux/\n');
    expect(issue.body).not.toContain('x=1');
  });

  test('piège à robots : réponse « merci », aucun ticket', async () => {
    const { reponse, appels } = await envoyer({ ...valide, site: 'https://spam.example' });
    expect(reponse.status).toBe(200);
    expect(appels).toHaveLength(0);
  });

  test('motif sans sujet : ticket « le site en général », sans endroit ni correction automatique', async () => {
    const { reponse, appels } = await envoyer({ ...valide, motif: 'partenariat', profil: 'entreprise' });
    expect(reponse.status).toBe(201);
    const issue = JSON.parse(appels[0].options.body);
    expect(issue.labels).toEqual(['à trier', 'partenariat']);
    expect(issue.title).toBe('[partenariat] Le site en général');
    expect(issue.body).toContain('Demande sans correction automatique');
    expect(issue.body).not.toContain('question 3');
  });

  test('refus : autre origine, motif ou profil inconnu, message trop court ou trop long, contenu invalide', async () => {
    for (const champs of [
      { ...valide, page: 'https://ailleurs.example/page/' },
      { ...valide, motif: 'spam' },
      { ...valide, profil: 'directeur' },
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
