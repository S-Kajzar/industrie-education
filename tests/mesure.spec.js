// Mesure d'audience (lot 1c) : cinq événements au plus, envoyés par commun.js via umami.track(), seulement si
// window.umami existe ; seule propriété : l'identifiant de la page. Ici, window.umami est simulé (le site de test n'a
// pas d'identifiant Umami). Les boutons des annales sont reconnus à leur libellé, depuis l'enveloppe, sans rien
// ajouter au fichier. Recherche et filtres n'envoient pas d'événement : l'adresse suffit, et elle n'est réécrite
// qu'après une pause dans la frappe (Umami compte une page vue à chaque changement d'adresse).
//
// Correctif du lot 1g : ces tests portent sur un site d'essai figé (l'annale de référence, copiée dans
// tests/donnees/annale-reference/, et un exercice factice), jamais sur le contenu réel. Supprimer la dernière annale
// publiée, ou un contenu de démonstration, depuis le back-office ne peut donc plus bloquer la publication.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { test: base, expect } = require('@playwright/test');
const { ANNALE_REFERENCE, depotFactice, construire, servirSite } = require('./outils');

// Fiche figée de l'annale d'essai (seuls l'identifiant et le chemin servent ici).
const ANNALE = {
  id: 'annale-mesure',
  titre: 'Système de levage et de déchargement des sacs de linge',
  presentation: 'Annale d’essai pour la mesure d’audience : le fichier de référence, enveloppé par le site.',
  fichier: 'medias/depots/annale-mesure.html',
  publics: ['bts-ms'], theme: 'mecanique', duree_min: 300,
  source: { editeur: 'éduscol STI', url: 'https://sti.eduscol.education.fr/', licence: 'cc-by-nc-sa-2.0-fr' },
  statut: 'relu',
};
const CHEMIN_ANNALE = `annales/${ANNALE.id}/`;

// Site d'essai, construit et servi une fois par processus de test.
const test = base.extend({
  essai: [async ({}, utiliser, infos) => { // eslint-disable-line no-empty-pattern
    const racine = depotFactice((ecrire, dossier) => {
      fs.mkdirSync(path.join(dossier, 'medias', 'depots'), { recursive: true });
      fs.copyFileSync(ANNALE_REFERENCE, path.join(dossier, ANNALE.fichier));
      ecrire(`annales/${ANNALE.id}.json`, ANNALE);
      const publics = JSON.parse(fs.readFileSync(path.join(dossier, 'catalogue', 'publics.json'), 'utf8'));
      ecrire('catalogue/publics.json', publics.map((p) => (p.id === 'bts-ms' ? { ...p, actif: true } : p)));
      // Un exercice, pour la recherche et le filtre par type du catalogue.
      ecrire('contenus/essai/un/contenu.json', {
        id: 'un', titre: 'Cadre de vélo tout terrain', type: 'exercice', niveau: 3,
        description: 'Contenu factice pour la recherche du catalogue.', mode: 'natif',
      });
    });
    const resultat = construire(racine);
    if (resultat.status !== 0) throw new Error(resultat.stderr);
    const serveur = await servirSite(path.join(racine, '_site'), 4400 + infos.workerIndex);
    await utiliser({ adresse: serveur.adresse });
    serveur.arreter();
    fs.rmSync(racine, { recursive: true, force: true });
  }, { scope: 'worker' }],
});

const aller = (page, essai, chemin) => page.goto(new URL(chemin, essai.adresse).href);

// window.umami simulé : il note les événements. window.print est neutralisé (« Imprimer ma copie »).
async function simulerUmami(page) {
  await page.addInitScript(() => {
    window.__evenements = [];
    window.umami = { track: (nom, donnees) => window.__evenements.push([nom, donnees]) };
    window.print = () => {};
  });
}
const evenements = (page) => page.evaluate(() => window.__evenements);

test('annale : entraînement, impression, examen et copie corrigée comptés une fois, avec l’identifiant seul', async ({ page, essai }) => {
  await simulerUmami(page);
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  page.on('dialog', (d) => d.accept());
  await aller(page, essai, CHEMIN_ANNALE);
  await page.getByRole('button', { name: 'Commencer l’entraînement' }).or(page.getByRole('button', { name: 'Commencer l\'entraînement' })).first().click();
  await page.getByRole('button', { name: 'Imprimer ma copie' }).first().click();
  expect(await evenements(page)).toEqual([
    ['annale-entrainement', { page: ANNALE.id }],
    ['annale-impression', { page: ANNALE.id }],
  ]);

  await aller(page, essai, CHEMIN_ANNALE);
  await page.getByRole('button', { name: 'Composer en mode examen' }).click();
  await page.click('#exam-submit'); // « J'ai fini, je fais corriger ma copie »
  await page.click('#exam-submit'); // « Confirmer… » : pas de second événement
  expect(await evenements(page)).toEqual([
    ['annale-examen', { page: ANNALE.id }],
    ['annale-copie-corrigee', { page: ANNALE.id }],
  ]);
  expect(erreurs).toEqual([]);
});

test('Projeter : un événement « projeter » avec l’identifiant de la page', async ({ page, essai }) => {
  await simulerUmami(page);
  await aller(page, essai, '');
  await page.getByRole('link', { name: 'Projeter' }).click();
  await expect(page.locator('.projeter-qr svg')).toBeVisible();
  await aller(page, essai, CHEMIN_ANNALE);
  await page.locator('.enveloppe-tete').getByRole('link', { name: 'Projeter' }).click();
  expect(await evenements(page)).toEqual([['projeter', { page: ANNALE.id }]]);
});

test('sans window.umami : rien n’est envoyé et rien ne casse', async ({ page, essai }) => {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.addInitScript(() => { window.print = () => {}; });
  await aller(page, essai, CHEMIN_ANNALE);
  expect(await page.evaluate(() => typeof window.umami)).toBe('undefined');
  await page.locator('[data-mode=training]').click();
  await page.getByRole('button', { name: 'Imprimer ma copie' }).first().click();
  await page.locator('.enveloppe-tete').getByRole('link', { name: 'Projeter' }).click();
  expect(erreurs).toEqual([]);
});

test('recherche et filtres : aucun événement ; l’adresse garde les paramètres, réécrite une fois après la frappe', async ({ page, essai }) => {
  await simulerUmami(page);
  await page.addInitScript(() => {
    window.__reecritures = 0;
    const original = history.replaceState.bind(history);
    history.replaceState = (...args) => { window.__reecritures += 1; return original(...args); };
  });
  await aller(page, essai, 'catalogue/');
  await page.locator('#q-catalogue').pressSequentially('cadre', { delay: 40 });
  await expect(page).toHaveURL(/\/catalogue\/\?q=cadre$/);
  expect(await page.evaluate(() => window.__reecritures)).toBe(1);
  await page.locator('[data-filtre="type"][data-valeur="exercice"]').click();
  await expect(page).toHaveURL(/\?q=cadre&type=exercice$/);
  expect(await page.evaluate(() => window.__reecritures)).toBe(2);
  expect(await evenements(page)).toEqual([]);
});

test('avant de projeter, l’adresse en attente est écrite : le QR code reprend la recherche', async ({ page, essai }) => {
  await aller(page, essai, 'catalogue/');
  await page.locator('#q-catalogue').fill('cadre');
  await page.getByRole('link', { name: 'Projeter' }).click();
  await expect(page.locator('.projeter-adresse')).toContainText('catalogue/?q=cadre');
});
