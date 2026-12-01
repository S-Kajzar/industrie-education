// Site d'essai « démonstration » (lot 1h) : copie FIGÉE des contenus de démonstration (collections demo-leviers,
// demo-binaire, demo-rendement) et du contenu repris statique/cadre-velo, dans tests/donnees/site-demo/, avec les
// réglages et le catalogue du dépôt d'essai figé (tests/donnees/depot-admin/). Les tests de comportement qui
// s'appuient sur ces contenus précis (gabarit « contenu », catalogue, contenu repris) y passent : supprimer un contenu
// de démonstration depuis /admin/ ne peut plus bloquer la publication (écart n° 2 du correctif du lot 1g).
//
// Le site est construit et servi une fois par processus de test (fixture de « worker ») ; baseURL le désigne, si bien
// que page.goto('catalogue/') ouvre le catalogue du site d'essai.
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test: base, expect } = require('@playwright/test');
const { DONNEES_ESSAI, construire, servirSite } = require('./outils');

const SOURCE = path.join(__dirname, 'donnees', 'site-demo');
const lire = (fichier) => JSON.parse(fs.readFileSync(fichier, 'utf8'));
const site = lire(path.join(DONNEES_ESSAI, 'site.json'));
const themes = lire(path.join(DONNEES_ESSAI, 'catalogue', 'themes.json'));
const publics = lire(path.join(DONNEES_ESSAI, 'catalogue', 'publics.json'));
const sousDossiers = (dossier) => fs.readdirSync(dossier, { withFileTypes: true })
  .filter((e) => e.isDirectory() && !e.name.startsWith('.')).map((e) => e.name).sort();

// Collections et contenus du site d'essai (tous relus : tous publiés), comme tests/outils.js pour le dépôt.
function collections() {
  return sousDossiers(path.join(SOURCE, 'contenus')).map((id) => {
    const collection = lire(path.join(SOURCE, 'contenus', id, 'collection.json'));
    return {
      id,
      ...collection,
      contenus: sousDossiers(path.join(SOURCE, 'contenus', id)).map((c) => {
        const contenu = lire(path.join(SOURCE, 'contenus', id, c, 'contenu.json'));
        return { ...contenu, theme: contenu.theme || collection.theme, publics: contenu.publics || collection.publics,
          collection: id, chemin: `${id}/${c}/` };
      }),
    };
  });
}
const contenus = () => collections().flatMap((c) => c.contenus).filter((c) => c.statut !== 'brouillon');
// Cartes du catalogue : contenus publiés (le site d'essai n'a pas d'annale).
const cartesCatalogue = () => contenus();

// Contenu repris figé (lecture du fichier d'origine, hors enveloppe).
const CADRE_VELO = path.join(SOURCE, 'contenus', 'statique', 'cadre-velo', 'index.html');

const test = base.extend({
  demo: [async ({}, utiliser, infos) => { // eslint-disable-line no-empty-pattern
    const racine = fs.mkdtempSync(path.join(os.tmpdir(), 'site-demo-'));
    fs.copyFileSync(path.join(DONNEES_ESSAI, 'site.json'), path.join(racine, 'site.json'));
    fs.cpSync(path.join(DONNEES_ESSAI, 'catalogue'), path.join(racine, 'catalogue'), { recursive: true });
    fs.writeFileSync(path.join(racine, 'catalogue', 'a-la-une.json'),
      `${JSON.stringify({ contenus: ['cadre-velo', 'moment-force', 'treuil', 'qcm-octets', 'brouette', 'compter-binaire'] }, null, 2)}\n`);
    fs.cpSync(path.join(SOURCE, 'contenus'), path.join(racine, 'contenus'), { recursive: true });
    const resultat = construire(racine);
    if (resultat.status !== 0) throw new Error(`Site d'essai « démonstration » : construction impossible.\n${resultat.stderr}`);
    const serveur = await servirSite(path.join(racine, '_site'), 4500 + infos.workerIndex);
    await utiliser({ adresse: serveur.adresse, racine });
    serveur.arreter();
    fs.rmSync(racine, { recursive: true, force: true });
  }, { scope: 'worker' }],
  baseURL: async ({ demo }, utiliser) => { await utiliser(demo.adresse); },
});

module.exports = { test, expect, SOURCE, CADRE_VELO, site, themes, publics, collections, contenus, cartesCatalogue };
