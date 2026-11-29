// Sveltia CMS en mode « Travailler avec un dépôt local », sans GitHub : une copie de fichiers est placée dans le système
// de fichiers privé du navigateur (OPFS), et le sélecteur de dossier (showDirectoryPicker) la renvoie. Sveltia y lit et
// y écrit les fichiers exactement comme il le ferait dans le dépôt, ce qui permet de vérifier que chaque fiche s'ouvre
// et ce qu'un enregistrement écrit. Ce mode n'est proposé que sur 127.0.0.1 ou localhost.
//
// Lot 1f :
//   - la copie vient d'un dépôt d'essai FIGÉ (tests/donnees/depot-admin/ : quelques fiches de chaque rubrique, des
//     médias de quelques kilo-octets), jamais du contenu réel : les tests de l'interface de /admin/ ne dépendent pas
//     de ce que Sébastien enregistre (la conformité des données réelles est contrôlée sans navigateur,
//     outils/conformite-admin.js) ;
//   - une lecture faite juste après un enregistrement peut tomber pendant que Sveltia écrit le fichier
//     (NotReadableError, exécution n° 20 du 29/11) : lireDepotLocal et listerDepotLocal réessaient pendant 5 secondes
//     au plus, puis échouent avec un message clair. Les tests attendent en plus la valeur voulue (expect.poll) ;
//   - après « Entrée enregistrée. », Sveltia referme la fiche et revient à la liste quelques centaines de
//     millisecondes plus tard : une navigation lancée avant ce retour serait annulée par lui. enregistrerFiche attend
//     ce retour avant de rendre la main.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { expect } = require('@playwright/test');

const DEPOT_ADMIN = path.join(__dirname, 'donnees', 'depot-admin');
const ATTENTE_MAX_MS = 5000;
const PAUSE_MS = 100;
// Erreurs d'un fichier en cours d'écriture (ou remplacé entre deux lectures) : on réessaie.
const ECRITURE_EN_COURS = /NotReadableError|NoModificationAllowedError|InvalidStateError|could not be read/;

// Fichiers du dépôt d'essai (données, fiches, médias), en base64, à placer dans l'OPFS.
function fichiersDuDepot(modifier = (f) => f) {
  return fs.readdirSync(DEPOT_ADMIN, { recursive: true })
    .map((f) => f.split(path.sep).join('/'))
    .filter((f) => fs.statSync(path.join(DEPOT_ADMIN, f)).isFile())
    .sort()
    .map((rel) => modifier({ chemin: rel, b64: fs.readFileSync(path.join(DEPOT_ADMIN, rel)).toString('base64') }));
}

// Données d'un fichier JSON du dépôt d'essai (pour écrire la valeur attendue d'un enregistrement).
const lireDepotAdmin = (rel) => fs.readFileSync(path.join(DEPOT_ADMIN, rel), 'utf8');

async function preparerDepotLocal(page, fichiers = fichiersDuDepot()) {
  await page.evaluate(async (fichiers) => {
    const racine = await navigator.storage.getDirectory();
    for await (const [nom] of racine.entries()) await racine.removeEntry(nom, { recursive: true });
    const depot = await racine.getDirectoryHandle('depot', { create: true });
    await depot.getDirectoryHandle('.git', { create: true });
    for (const { chemin, b64 } of fichiers) {
      const morceaux = chemin.split('/');
      let dossier = depot;
      for (const m of morceaux.slice(0, -1)) dossier = await dossier.getDirectoryHandle(m, { create: true });
      const ecriture = await (await dossier.getFileHandle(morceaux.at(-1), { create: true })).createWritable();
      await ecriture.write(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
      await ecriture.close();
    }
    window.showDirectoryPicker = async () => depot;
  }, fichiers);
}

// Lecture dans l'OPFS avec nouvelles tentatives tant que le fichier est en cours d'écriture.
async function avecTentatives(page, action, quoi) {
  const debut = Date.now();
  for (let essai = 1; ; essai += 1) {
    try {
      return await action();
    } catch (erreur) {
      const message = String((erreur && erreur.message) || erreur);
      if (!ECRITURE_EN_COURS.test(message)) throw erreur;
      if (Date.now() - debut >= ATTENTE_MAX_MS) {
        throw new Error(`${quoi} : toujours illisible dans le dépôt local du navigateur (OPFS) après ${ATTENTE_MAX_MS / 1000} s `
          + `et ${essai} essais. Sveltia n'a pas fini d'écrire le fichier, ou l'écriture a échoué. Dernière erreur : `
          + message.split('\n')[0]);
      }
      await page.waitForTimeout(PAUSE_MS);
    }
  }
}

async function lireDepotLocal(page, chemin) {
  return avecTentatives(page, () => page.evaluate(async (chemin) => {
    let dossier = await (await navigator.storage.getDirectory()).getDirectoryHandle('depot');
    const morceaux = chemin.split('/');
    for (const m of morceaux.slice(0, -1)) dossier = await dossier.getDirectoryHandle(m);
    return (await (await dossier.getFileHandle(morceaux.at(-1))).getFile()).text();
  }, chemin), `Lecture de ${chemin}`);
}

// JSON d'un fichier du dépôt local ; null tant qu'il est vide ou incomplet (écriture en cours), pour expect.poll.
async function lireJSONDepotLocal(page, chemin) {
  const texte = await lireDepotLocal(page, chemin);
  try {
    return JSON.parse(texte);
  } catch {
    return null;
  }
}

async function listerDepotLocal(page, chemin) {
  return avecTentatives(page, () => page.evaluate(async (chemin) => {
    let dossier = await (await navigator.storage.getDirectory()).getDirectoryHandle('depot');
    for (const m of chemin.split('/').filter(Boolean)) dossier = await dossier.getDirectoryHandle(m);
    const noms = [];
    for await (const [nom, h] of dossier.entries()) noms.push(nom + (h.kind === 'directory' ? '/' : ''));
    return noms.sort();
  }, chemin), `Liste de ${chemin}`);
}

// Clic sur « Enregistrer », message de Sveltia, puis retour à la liste (fiche refermée) : la page est stable.
async function enregistrerFiche(page) {
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page.getByText('Entrée enregistrée.')).toBeVisible();
  await page.waitForURL((adresse) => !/\/(entries\/|new\b)/.test(adresse.hash), { timeout: 10_000 });
}

module.exports = {
  DEPOT_ADMIN, ATTENTE_MAX_MS, fichiersDuDepot, lireDepotAdmin, preparerDepotLocal, lireDepotLocal, lireJSONDepotLocal,
  listerDepotLocal, avecTentatives, enregistrerFiche,
};
