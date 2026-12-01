#!/usr/bin/env node
// Critère d'acceptation de la suite « publication » (lot 1h), lancé par « Vérifier le code » : la suite passe sur des
// dépôts factices, quel que soit le contenu.
//   1. « vide » : aucun contenu (ni démonstration, ni exercice, ni annale) ;
//   2. « hote » : un exercice déposé dont le fichier appelle un autre hôte : sa fiche est retenue, la suite est verte ;
//   3. « debordement » : un exercice déposé qui déborde à 360 px : sa fiche est signalée « à compléter », la suite est
//      verte.
// Pour chacun : dépôt factice (réglages et catalogue du dépôt d'essai figé tests/donnees/depot-admin/), chaîne
// (outils/chaine.js --racine), contrôle de l'état attendu (_site/admin/etat.json), puis la suite « publication »
// (DEPOT_PUBLICATION, serveur de test sur un port à part).
//
// Usage : node outils/critere-publication.js [vide] [hote] [debordement]   (par défaut : les trois)
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const CODE = path.resolve(__dirname, '..');
const ESSAI = path.join(CODE, 'tests', 'donnees', 'depot-admin');

const page = (titre, corps) => '<!DOCTYPE html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n'
  + '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
  + `<title>${titre}</title>\n</head>\n<body>\n<h1>${titre}</h1>\n${corps}\n</body>\n</html>\n`;

// Exercice déposé (fiche relue + fichier autonome), comme après un dépôt rapide.
function exercice(racine, id, titre, html) {
  const ecrire = (rel, texte) => {
    fs.mkdirSync(path.dirname(path.join(racine, rel)), { recursive: true });
    fs.writeFileSync(path.join(racine, rel), texte);
  };
  ecrire('contenus/exercices/collection.json', `${JSON.stringify({ titre: 'Exercices', theme: 'mecanique', publics: ['si'],
    description: 'Exercices déposés pour le critère d’acceptation.' }, null, 2)}\n`);
  ecrire(`contenus/exercices/${id}/contenu.json`, `${JSON.stringify({ id, titre, type: 'exercice',
    description: 'Exercice factice du critère d’acceptation de la suite « publication ».',
    fichier: `/medias/depots/${id}.html`, statut: 'relu' }, null, 2)}\n`);
  ecrire(`medias/depots/${id}.html`, html);
}

const CAS = {
  vide: {
    preparer: () => {},
    verifier: (etat) => (etat.publiees.length === 0 ? '' : `des pages de contenu sont publiées : ${etat.publiees.join(', ')}`),
  },
  hote: {
    // L'appel part d'un script : le contrôle statique (outils/annale.py) ne le voit pas, le contrôle dans le navigateur
    // (outils/controler-fichiers.js) si.
    preparer: (racine) => exercice(racine, 'appel-tiers', 'Exercice qui appelle un autre site', page('Exercice qui appelle un autre site',
      '<p>Énoncé factice.</p>\n<script>\n  var adresse = ["https:", "", "tiers.exemple.test", "mesure.js"].join("/");\n'
      + '  fetch(adresse).catch(function () {});\n</script>')),
    verifier: (etat) => {
      const retenue = etat.a_corriger.fiches_retenues.find((f) => f.fiche === 'contenus/exercices/appel-tiers/contenu.json');
      if (!retenue) return 'la fiche qui appelle un autre hôte n’est pas retenue';
      if (!JSON.stringify(retenue.erreurs).includes('Requête vers tiers.exemple.test : fichier non publié, public mineur')) {
        return `motif inattendu : ${JSON.stringify(retenue.erreurs)}`;
      }
      return etat.publiees.includes('exercices/appel-tiers/') ? 'la fiche est publiée' : '';
    },
  },
  debordement: {
    preparer: (racine) => exercice(racine, 'trop-large', 'Exercice trop large', page('Exercice trop large',
      '<p>Énoncé factice.</p>\n<div style="width:900px">Tableau trop large pour un téléphone.</div>')),
    verifier: (etat) => {
      const signal = etat.a_corriger.a_completer.find((f) => f.fiche === 'contenus/exercices/trop-large/contenu.json');
      if (!signal) return 'la fiche qui déborde n’est pas signalée « à compléter »';
      if (!JSON.stringify(signal.avertissements).includes('déborde de')) return `motif inattendu : ${JSON.stringify(signal.avertissements)}`;
      return etat.publiees.includes('exercices/trop-large/') ? '' : 'la fiche qui déborde n’est pas publiée';
    },
  },
};

function depot(cas) {
  const racine = fs.mkdtempSync(path.join(os.tmpdir(), `critere-${cas}-`));
  fs.copyFileSync(path.join(ESSAI, 'site.json'), path.join(racine, 'site.json'));
  fs.cpSync(path.join(ESSAI, 'catalogue'), path.join(racine, 'catalogue'), { recursive: true });
  // Aucun contenu à la une : le dépôt d'essai en cite trois, absents ici.
  fs.writeFileSync(path.join(racine, 'catalogue', 'a-la-une.json'), '{\n  "contenus": []\n}\n');
  CAS[cas].preparer(racine);
  return racine;
}

function lancer(commande, options, env = {}) {
  return spawnSync(commande, options, { cwd: CODE, stdio: 'inherit', env: { ...process.env, ...env } }).status;
}

const demandes = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const liste = demandes.length ? demandes : Object.keys(CAS);
const bilan = [];
let port = Number(process.env.PORT_CRITERE || 4380);
for (const cas of liste) {
  if (!CAS[cas]) {
    console.error(`Cas inconnu « ${cas} » (cas possibles : ${Object.keys(CAS).join(', ')}).`);
    process.exit(2);
  }
  const racine = depot(cas);
  console.log(`\n=== Critère d'acceptation, dépôt « ${cas} » (${racine}) ===`);
  let probleme = '';
  if (lancer(process.execPath, [path.join(CODE, 'outils', 'chaine.js'), '--racine', racine]) !== 0) {
    probleme = 'la chaîne (20/20, contrôle des fichiers, construction) a échoué';
  } else {
    probleme = CAS[cas].verifier(JSON.parse(fs.readFileSync(path.join(racine, '_site', 'admin', 'etat.json'), 'utf8')));
    if (!probleme) {
      port += 1;
      const statut = lancer(process.execPath, [require.resolve('@playwright/test/cli'), 'test', '--project=publication',
        '--reporter=line'], { DEPOT_PUBLICATION: racine, PORT_TESTS: String(port), CI: '' });
      if (statut !== 0) probleme = 'la suite « publication » a échoué';
    }
  }
  bilan.push([cas, probleme]);
  if (!probleme) fs.rmSync(racine, { recursive: true, force: true });
}
console.log('\nCritère d’acceptation de la suite « publication » :');
for (const [cas, probleme] of bilan) console.log(`  ${probleme ? '✗' : '✓'} dépôt « ${cas} »${probleme ? ` : ${probleme}` : ' : suite verte'}`);
process.exit(bilan.some(([, p]) => p) ? 1 : 0);
