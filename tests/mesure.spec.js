// Mesure d'audience (lot 1c) : cinq événements au plus, envoyés par commun.js via goatcounter.count(), seulement
// si window.goatcounter.count existe (mesure.js, lot 1i) ; seule donnée : l'identifiant de la page. Ici,
// window.goatcounter est simulé (le site de test n'a pas de code GoatCounter). Les boutons des annales
// sont reconnus à leur libellé, depuis l'enveloppe, sans rien ajouter au fichier. Recherche et filtres n'envoient pas d'événement : l'adresse suffit, et elle n'est réécrite
// qu'après une pause dans la frappe (l'historique ne garde pas une adresse par lettre).
//
// Correctif du lot 1g : ces tests portent sur un site d'essai figé (l'annale de référence, copiée dans
// tests/donnees/annale-reference/, et un exercice factice), jamais sur le contenu réel. Supprimer la dernière annale
// publiée, ou un contenu de démonstration, depuis le back-office ne peut donc plus bloquer la publication.
//
// Lot 2 : avec le gabarit v2 (<html data-gabarit="2">), la copie corrigée est comptée sur l'événement
// « industrie-education:resultat » de la remise, et non plus sur le clic (version protégée de la référence).
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { test: base, expect } = require('@playwright/test');
const { ANNALE_REFERENCE, depotFactice, construire, servirSite } = require('./outils');
const { REFERENCE_V2 } = require('./protection-outils');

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
// La même, protégée sur le gabarit v2 (lot 2).
const ANNALE_V2 = { ...ANNALE, id: 'annale-mesure-v2', fichier: 'medias/depots/annale-mesure-v2.html' };
const CHEMIN_ANNALE_V2 = `annales/${ANNALE_V2.id}/`;

// Site d'essai, construit et servi une fois par processus de test.
const test = base.extend({
  essai: [async ({}, utiliser, infos) => { // eslint-disable-line no-empty-pattern
    const racine = depotFactice((ecrire, dossier) => {
      fs.mkdirSync(path.join(dossier, 'medias', 'depots'), { recursive: true });
      fs.copyFileSync(ANNALE_REFERENCE, path.join(dossier, ANNALE.fichier));
      ecrire(`annales/${ANNALE.id}.json`, ANNALE);
      fs.copyFileSync(REFERENCE_V2, path.join(dossier, ANNALE_V2.fichier));
      ecrire(`annales/${ANNALE_V2.id}.json`, ANNALE_V2);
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

// window.goatcounter simulé : il note les événements sous la forme [nom, { page }]. Tout autre envoi qu'un événement
// est une erreur. window.print est neutralisé (« Imprimer ma copie »).
async function simulerGoatCounter(page) {
  await page.addInitScript(() => {
    window.__evenements = [];
    window.goatcounter = {
      count: (vars) => window.__evenements.push(vars.event === true ? [vars.path, { page: vars.title }] : ['?', vars]),
    };
    window.print = () => {};
  });
}
const evenements = (page) => page.evaluate(() => window.__evenements);

test('annale : entraînement, impression, examen et copie corrigée comptés une fois, avec l’identifiant seul', async ({ page, essai }) => {
  await simulerGoatCounter(page);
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

test('gabarit v2 : copie corrigée comptée une fois, à la remise (événement du gabarit), pas au premier clic', async ({ page, essai }) => {
  await simulerGoatCounter(page);
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.addInitScript(() => {
    window.__resultats = [];
    window.addEventListener('industrie-education:resultat', (e) => window.__resultats.push(e.detail));
  });
  await aller(page, essai, CHEMIN_ANNALE_V2);
  expect(await page.evaluate(() => document.documentElement.getAttribute('data-gabarit'))).toBe('2');
  // Entraînement : une question validée envoie un résultat, jamais une copie corrigée.
  await page.locator('[data-mode=training]').click();
  const q1 = page.locator('.q[data-q]:not(.fast-q)').first();
  await q1.locator('.q-input').fill('0');
  await q1.locator('.btn-validate').click();
  expect(await page.evaluate(() => window.__resultats.length)).toBeGreaterThan(0);
  expect(await evenements(page)).toEqual([['annale-entrainement', { page: ANNALE_V2.id }]]);

  await aller(page, essai, CHEMIN_ANNALE_V2);
  await page.getByRole('button', { name: 'Composer en mode examen' }).click();
  await page.click('#exam-submit'); // « J'ai fini, je fais corriger ma copie » : avertissement seulement
  expect(await evenements(page)).toEqual([['annale-examen', { page: ANNALE_V2.id }]]);
  await page.click('#exam-submit'); // « Confirmer… » : remise de la copie
  await expect.poll(() => evenements(page)).toEqual([
    ['annale-examen', { page: ANNALE_V2.id }],
    ['annale-copie-corrigee', { page: ANNALE_V2.id }],
  ]);
  const resultats = await page.evaluate(() => window.__resultats);
  expect(resultats.at(-1)).toMatchObject({ id: 'levage-dechargement-sacs-linge', mode: 'exam', question: null, termine: true });
  expect(erreurs).toEqual([]);
});

test('Projeter : un événement « projeter » avec l’identifiant de la page', async ({ page, essai }) => {
  await simulerGoatCounter(page);
  await aller(page, essai, '');
  await page.getByRole('button', { name: 'Partager la page via un QR-Code' }).click();
  await expect(page.locator('.projeter-qr svg')).toBeVisible();
  await aller(page, essai, CHEMIN_ANNALE);
  await page.locator('.enveloppe-tete').getByRole('button', { name: 'Partager la page via un QR-Code' }).click();
  expect(await evenements(page)).toEqual([['projeter', { page: ANNALE.id }]]);
});

test('sans window.goatcounter : rien n’est envoyé et rien ne casse', async ({ page, essai }) => {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.addInitScript(() => { window.print = () => {}; });
  await aller(page, essai, CHEMIN_ANNALE);
  expect(await page.evaluate(() => typeof window.goatcounter)).toBe('undefined');
  await page.locator('[data-mode=training]').click();
  await page.getByRole('button', { name: 'Imprimer ma copie' }).first().click();
  await page.locator('.enveloppe-tete').getByRole('button', { name: 'Partager la page via un QR-Code' }).click();
  expect(erreurs).toEqual([]);
});

test('recherche et filtres : aucun événement ; l’adresse garde les paramètres, réécrite une fois après la frappe', async ({ page, essai }) => {
  await simulerGoatCounter(page);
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
  await page.getByRole('button', { name: 'Partager la page via un QR-Code' }).click();
  await expect(page.locator('.projeter-adresse')).toContainText('catalogue/?q=cadre');
});
