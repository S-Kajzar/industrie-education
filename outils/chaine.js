#!/usr/bin/env node
// Chaîne de publication (lot 1e), dans l'Action comme dans « npm test » :
//   1. contrôle 20/20 des fichiers d'annales (outils/verifier-annales.js) ;
//   2. lot 1h : contrôle des fichiers déposés (outils/controler-fichiers.js) : requête vers un autre hôte, débordement
//      horizontal à 360 px ;
//   3. construction (outils/construire.py), qui retient les annales relues qui échouent au 20/20 et les fiches dont le
//      fichier appelle un autre hôte, et note les avertissements ;
// puis, hors de ce script, les tests (Playwright) sur le site construit.
// L'import des fichiers déposés (outils/importer.py) se fait avant, dans l'Action seulement (il fait un commit).
//
// Les options sont transmises à outils/construire.py (--resume, --precedent, --import…). Lot 1h : --racine DÉPÔT
// traite un autre dépôt (dépôts factices du critère d'acceptation, outils/critere-publication.js).
// Usage : node outils/chaine.js [--racine DÉPÔT] [options de outils/construire.py]
'use strict';

const path = require('node:path');
const { spawnSync } = require('node:child_process');

const DEPOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const i = args.indexOf('--racine');
const racine = i >= 0 && args[i + 1] ? path.resolve(args[i + 1]) : DEPOT;
const VERIFICATIONS = path.join(racine, '.cache', 'verifications.json');
const CONTROLES = path.join(racine, '.cache', 'controles.json');

function lancer(commande, options) {
  const r = spawnSync(commande, options, { cwd: DEPOT, stdio: 'inherit' });
  if (r.error) throw r.error;
  return r.status;
}

const verification = lancer(process.execPath, [path.join(__dirname, 'verifier-annales.js'), '--racine', racine,
  '--sortie', VERIFICATIONS]);
if (verification !== 0) process.exit(verification);
const controle = lancer(process.execPath, [path.join(__dirname, 'controler-fichiers.js'), '--racine', racine,
  '--sortie', CONTROLES]);
if (controle !== 0) process.exit(controle);
const reste = i >= 0 ? [...args.slice(0, i), ...args.slice(i + 2)] : args;
process.exit(lancer('python3', [path.join(__dirname, 'construire.py'), '--racine', racine, '--verifications', VERIFICATIONS,
  '--controles', CONTROLES, ...reste]));
