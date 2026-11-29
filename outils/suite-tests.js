#!/usr/bin/env node
// Choix de la suite de tests de « Publier le site » (lot 1f).
//
// Suite « publication » (tests du site construit) si rien, depuis la dernière mise en ligne réussie, ne touche au code ;
// suite complète sinon (garde-fou : un code cassé ne part jamais en ligne). Les fichiers comparés vont du commit de la
// dernière exécution réussie de « Publier le site » à la version de main en cours de publication : une exécution
// annulée par la file d'attente (son commit de code est publié par la suivante) est donc prise en compte. Sans
// publication réussie connue (première fois, API indisponible, historique incomplet), suite complète.
//
// Les chemins « code » sont ceux qui déclenchent aussi « Vérifier le code » (.github/workflows/verifier.yml ; les deux
// listes sont comparées par tests/outils-ci.spec.js).
//
// Usage : node outils/suite-tests.js --base SHA [--evenement push|workflow_dispatch] [--sortie $GITHUB_OUTPUT]
//                                    [--resume $GITHUB_STEP_SUMMARY]
// Écrit « suite=publication » ou « suite=complete » dans --sortie ; code de sortie 0.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const DEPOT = path.resolve(__dirname, '..');
const CHEMINS_CODE = [
  'admin/', 'outils/', 'gabarits/', 'statique/', 'tests/', 'production/', 'package.json', 'package-lock.json',
  'playwright.config.js', 'requirements.txt', '.github/',
];

const toucheAuCode = (fichier) => CHEMINS_CODE.some((c) => (c.endsWith('/') ? fichier.startsWith(c) : fichier === c));

// { suite, raison, code } pour une liste de fichiers modifiés (null : liste inconnue).
function choisir(fichiers) {
  if (!Array.isArray(fichiers)) {
    return { suite: 'complete', raison: 'aucune mise en ligne réussie connue à comparer', code: [] };
  }
  const code = fichiers.filter(toucheAuCode);
  if (code.length) {
    return { suite: 'complete', raison: `code modifié : ${code.slice(0, 8).join(', ')}${code.length > 8 ? '…' : ''}`, code };
  }
  return { suite: 'publication', raison: 'contenu seul depuis la dernière mise en ligne', code };
}

function git(...args) {
  return spawnSync('git', args, { cwd: DEPOT, encoding: 'utf8' });
}

// Fichiers modifiés de base à HEAD ; null si la base est absente ou introuvable dans l'historique.
function fichiersModifies(base) {
  if (!/^[0-9a-f]{7,40}$/i.test(base || '')) return null;
  if (git('cat-file', '-e', `${base}^{commit}`).status !== 0) return null;
  const r = git('diff', '--name-only', base, 'HEAD');
  return r.status === 0 ? r.stdout.split('\n').filter(Boolean) : null;
}

if (require.main === module) {
  const option = (nom) => { const i = process.argv.indexOf(nom); return i > 0 ? process.argv[i + 1] : ''; };
  const base = option('--base').trim();
  const evenement = option('--evenement');
  const choix = evenement === 'workflow_dispatch'
    ? { suite: 'complete', raison: 'publication lancée à la main', code: [] }
    : choisir(fichiersModifies(base));
  const libelle = choix.suite === 'publication' ? 'suite « publication » (site construit)' : 'suite complète (code et site)';
  const ligne = `Tests : ${libelle}, ${choix.raison}${base ? ` (depuis ${base.slice(0, 7)})` : ''}.`;
  console.log(ligne);
  if (option('--sortie')) fs.appendFileSync(option('--sortie'), `suite=${choix.suite}\n`);
  if (option('--resume')) fs.appendFileSync(option('--resume'), `${ligne}\n\n`);
}

module.exports = { CHEMINS_CODE, toucheAuCode, choisir, fichiersModifies };
