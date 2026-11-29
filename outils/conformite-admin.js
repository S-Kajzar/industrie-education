#!/usr/bin/env node
// Conformité des fichiers de données au back-office (lot 1f), sans navigateur : chaque fichier que /admin/ modifie
// (fiches d'annales et de contenus, notions, thèmes, accueil, réglages) est comparé à admin/config.yml.
//   - JSON lisible, objet ou liste selon la rubrique ;
//   - aucune clé inconnue de la configuration (elle serait perdue au premier enregistrement depuis /admin/) ;
//   - format du back-office (outils/format-donnees.js) : sinon, le premier enregistrement réécrit tout le fichier et le
//     commit montre un diff sans rapport avec la modification.
//
// Ce contrôle remplace l'ouverture de chaque fiche réelle dans Sveltia (tests du lot 1d). Un écart est une affaire de
// CONTENU (fichier modifié à la main sur GitHub) : il est signalé dans le résumé de publication, il n'arrête jamais
// la publication. Le code du contrôle est testé sur le dépôt d'essai figé (tests/conformite.spec.js, suite « code »).
//
// Usage : node outils/conformite-admin.js [--racine DÉPÔT] [--resume FICHIER.md]   (code de sortie toujours 0)
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { configuration, fichiersGeres, formater } = require('./format-donnees');

const DEPOT = path.resolve(__dirname, '..');
const CORRECTION_FORMAT = 'Dans une session Claude Code : « node outils/format-donnees.js --ecrire », puis commit.';

function clesInconnues(objet, champs, ou, sortie) {
  if (!objet || typeof objet !== 'object' || Array.isArray(objet)) return;
  for (const [cle, v] of Object.entries(objet)) {
    const champ = champs.find((c) => c.name === cle);
    if (!champ) {
      sortie.push(`${ou} : clé « ${cle} »`);
      continue;
    }
    if (champ.widget === 'object' && champ.fields) clesInconnues(v, champ.fields, `${ou} › ${cle}`, sortie);
    if (champ.widget === 'list' && champ.fields && Array.isArray(v)) v.forEach((x) => clesInconnues(x, champ.fields, `${ou} › ${cle}`, sortie));
  }
}

// Écarts entre les données d'un dépôt et admin/config.yml (celle du code) : [{ fichier, message, correction }].
function ecarts(depot = DEPOT, config = configuration()) {
  const liste = [];
  for (const [fichier, champs, enListe] of fichiersGeres(config, depot)) {
    let texte;
    let donnees;
    try {
      texte = fs.readFileSync(path.join(depot, fichier), 'utf8');
      donnees = JSON.parse(texte);
    } catch (erreur) {
      liste.push({ fichier, message: `${fichier} : illisible (${String(erreur.message).split('\n')[0]}).`,
        correction: 'Rétablissez la version précédente du fichier (guide du back-office, « Annuler une modification »).' });
      continue;
    }
    if (enListe !== Array.isArray(donnees)) {
      liste.push({ fichier, message: `${fichier} : ${enListe ? 'une liste [ … ]' : 'un objet { … }'} est attendu.`,
        correction: 'Rétablissez la version précédente du fichier (guide du back-office, « Annuler une modification »).' });
      continue;
    }
    const inconnues = [];
    for (const objet of enListe ? donnees : [donnees]) clesInconnues(objet, champs, fichier, inconnues);
    if (inconnues.length) {
      liste.push({ fichier, message: `Clés inconnues du back-office, perdues au premier enregistrement depuis /admin/ : ${inconnues.join(', ')}.`,
        correction: 'Retirez ces clés sur GitHub, ou faites-les ajouter à admin/config.yml (session Claude Code).' });
    }
    if (formater(texte, champs, enListe) !== texte) {
      liste.push({ fichier, message: `${fichier} : pas au format du back-office ; le premier enregistrement depuis /admin/ réécrira tout le fichier.`,
        correction: CORRECTION_FORMAT });
    }
  }
  return liste;
}

function resume(liste) {
  if (!liste.length) return '';
  return ['## Données à aligner sur le back-office (n’arrêtent pas la publication)', '',
    ...liste.map((e) => `- \`${e.fichier}\` : ${e.message} → ${e.correction}`), ''].join('\n');
}

if (require.main === module) {
  const option = (nom) => { const i = process.argv.indexOf(nom); return i > 0 ? process.argv[i + 1] : null; };
  try {
    const liste = ecarts(path.resolve(option('--racine') || DEPOT));
    for (const e of liste) console.log(`écart : ${e.message}`);
    if (!liste.length) console.log('Données conformes au back-office (admin/config.yml).');
    if (option('--resume') && liste.length) fs.appendFileSync(option('--resume'), `${resume(liste)}\n`);
  } catch (erreur) {
    // Contrôle d'information : une panne ne doit jamais arrêter la publication.
    console.log(`Contrôle de conformité impossible : ${erreur.message}`);
  }
}

module.exports = { ecarts, resume };
