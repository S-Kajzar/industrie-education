// « Annale parfaite » (lot 1c, revu au lot 1e) : chaque annale PUBLIÉE obtient 20/20 avec une copie entièrement
// juste, en mode entraînement comme en mode examen, sans erreur JavaScript, sur sa page enveloppée par le site.
//
// Le même contrôle a déjà tourné sur le fichier source avant la construction (outils/verifier-annales.js) : une annale
// relue qui échouait a été retenue, et un brouillon n'a reçu qu'un avertissement. Aucun brouillon n'est donc testé ici
// comme s'il était publié. Si ce test échoue, c'est l'enveloppe du site qui casse une annale : erreur de code.
// Code commun : outils/annale-parfaite.js. Suite « publication » (tests/suites.js) : il porte sur les annales publiées.
// Le contrôle avant construction, sur des fichiers factices, est dans tests/chaine.spec.js (suite « code »).
'use strict';

const { test, expect } = require('@playwright/test');
const { annales } = require('./outils');
const { MODES, verifierCopie } = require('../outils/annale-parfaite');

test.describe('annale parfaite : 20/20 dans les deux modes, sans erreur JavaScript (annales publiées)', () => {
  for (const annale of annales()) {
    for (const [mode, libelle] of Object.entries(MODES)) {
      test(`${annale.id} — ${libelle}`, async ({ page }) => {
        test.setTimeout(120_000);
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(e.message));
        page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
        page.on('dialog', (d) => d.accept());
        await page.goto(annale.chemin);
        expect(await verifierCopie(page, mode), 'copie entièrement juste').toEqual([]);
        expect(erreurs, 'erreurs JavaScript').toEqual([]);
      });
    }
  }
});
