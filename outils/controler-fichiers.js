#!/usr/bin/env node
// Contrôle des fichiers déposés AVANT la construction (lot 1h), dans la chaîne (outils/chaine.js) : chaque fichier
// brut d'un contenu repris, d'un exercice ou d'une annale (et de chaque nouvelle version en attente) est ouvert tel
// quel dans Chromium, à 360 px de large, sans réseau :
//   - requête vers un autre hôte (script, police, image, mesure…, y compris lancée par un script) : notée ; la
//     construction RETIENT la fiche (« Requête vers <hôte> : fichier non publié, public mineur »), le reste du site
//     est publié ;
//   - débordement horizontal à 360 px (au chargement, puis en mode entraînement pour un fichier du gabarit) : noté ;
//     la construction signale la fiche « à compléter », sans effet sur la publication.
// Un défaut d'un fichier déposé ne fait ainsi plus échouer de test (TRAME § 8, CLAUDE.md : la suite « publication »
// passe sur n'importe quel contenu).
//
// Le résultat est écrit en JSON ; outils/construire.py le lit (--controles). Seule une panne du navigateur arrête ce
// contrôle.
//
// Usage : node outils/controler-fichiers.js [--racine DÉPÔT] [--sortie .cache/controles.json]
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('@playwright/test');
const { fichiersAnnales } = require('./annale-parfaite');

const LARGEUR = 360;

function option(nom, defaut) {
  const i = process.argv.indexOf(nom);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : defaut;
}

const nettoyer = (f) => (typeof f === 'string' ? f.trim().replace(/^\/+/, '') : '');

// Fichiers bruts des contenus : fichier déposé (champ « fichier »), sinon index.html d'un contenu repris, et nouvelle
// version en attente. Les contenus natifs (fragments mis en page par le site) sont vérifiés par la suite
// « publication », sur leur page construite.
function fichiersContenus(racine) {
  const base = path.join(racine, 'contenus');
  if (!fs.existsSync(base)) return [];
  const sortie = [];
  for (const collection of fs.readdirSync(base, { withFileTypes: true })) {
    if (!collection.isDirectory() || collection.name.startsWith('.')) continue;
    for (const e of fs.readdirSync(path.join(base, collection.name), { withFileTypes: true })) {
      if (e.name.startsWith('.') || e.name === 'collection.json') continue;
      const fiche = e.isDirectory() ? path.posix.join('contenus', collection.name, e.name, 'contenu.json')
        : e.name.endsWith('.json') ? path.posix.join('contenus', collection.name, e.name) : null;
      if (!fiche || !fs.existsSync(path.join(racine, fiche))) continue;
      let donnees;
      try { donnees = JSON.parse(fs.readFileSync(path.join(racine, fiche), 'utf8')); } catch { continue; }
      if (!donnees || typeof donnees !== 'object') continue;
      const principal = nettoyer(donnees.fichier)
        || (e.isDirectory() && donnees.mode === 'repris' ? path.posix.join('contenus', collection.name, e.name, 'index.html') : '');
      if (principal) sortie.push({ fichier: principal, fiche });
      const nouvelle = nettoyer(donnees.nouvelle_version && donnees.nouvelle_version.fichier);
      if (nouvelle) sortie.push({ fichier: nouvelle, fiche });
    }
  }
  return sortie;
}

async function controler(navigateur, racine, fichier) {
  const contexte = await navigateur.newContext({ locale: 'fr-FR', timezoneId: 'Europe/Paris',
    viewport: { width: LARGEUR, height: 740 } });
  const hotes = new Set();
  await contexte.route(/^(https?|wss?):\/\//, (route) => {
    try { hotes.add(new URL(route.request().url()).host); } catch { /* adresse illisible */ }
    return route.abort();
  });
  const page = await contexte.newPage();
  page.setDefaultTimeout(15_000);
  page.on('dialog', (d) => d.accept());
  const debordement = () => page.evaluate(async () => {
    if (document.fonts) await document.fonts.ready;
    return document.documentElement.scrollWidth - document.documentElement.clientWidth;
  });
  let mesure = 0;
  let erreur = '';
  try {
    await page.goto(pathToFileURL(path.join(racine, fichier)).href, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    mesure = await debordement();
    // Fichier du gabarit interactif : la page qui compte est celle du travail, en entraînement.
    const entrainement = page.locator('[data-mode=training]').first();
    if (await entrainement.count() && await entrainement.isVisible()) {
      await entrainement.click();
      await page.waitForTimeout(200);
      mesure = Math.max(mesure, await debordement());
    }
  } catch (e) {
    erreur = String(e.message || e).split('\n')[0];
  }
  await contexte.close();
  return { hotes: [...hotes].sort(), debordement: Math.max(0, Math.round(mesure)), ...(erreur ? { erreur } : {}) };
}

async function principal() {
  const racine = path.resolve(option('--racine', path.join(__dirname, '..')));
  const sortie = path.resolve(option('--sortie', path.join(racine, '.cache', 'controles.json')));
  const fichiers = new Map();
  for (const f of [...fichiersAnnales(racine), ...fichiersContenus(racine)]) {
    if (fs.existsSync(path.join(racine, f.fichier))) fichiers.set(f.fichier, f.fiche);
  }
  const resultats = {};
  const navigateur = await chromium.launch();
  try {
    for (const [fichier, fiche] of fichiers) {
      resultats[fichier] = { fiche, ...(await controler(navigateur, racine, fichier)) };
      const r = resultats[fichier];
      const defauts = [...r.hotes.map((h) => `requête vers ${h}`), ...(r.debordement ? [`déborde de ${r.debordement} px à ${LARGEUR} px`] : [])];
      console.log(`${defauts.length ? '✗' : '✓'} ${fichier}${defauts.length ? ` : ${defauts.join(', ')}` : ''}`);
    }
  } finally {
    await navigateur.close();
  }
  fs.mkdirSync(path.dirname(sortie), { recursive: true });
  fs.writeFileSync(sortie, `${JSON.stringify({ format: 1, largeur: LARGEUR, resultats }, null, 2)}\n`);
  console.log(`Contrôle des fichiers déposés : ${fichiers.size} fichier(s), résultats dans ${path.relative(process.cwd(), sortie) || sortie}.`);
}

principal().catch((erreur) => {
  console.error(`Contrôle des fichiers déposés impossible : ${erreur.message || erreur}`);
  process.exit(1);
});
