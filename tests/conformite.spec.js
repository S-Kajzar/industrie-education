// Conformité des fichiers de données au back-office, sans navigateur (lot 1f, outils/conformite-admin.js) : clés
// connues de admin/config.yml, format du back-office (outils/format-donnees.js), JSON lisible.
//   - le contrôle accepte le dépôt d'essai figé (tests/donnees/depot-admin/) et y détecte chaque sorte d'écart ;
//   - sur les données RÉELLES, un écart est une affaire de contenu (fichier modifié à la main sur GitHub) : il est
//     signalé dans le résumé de publication (étape « Conformité des données au back-office ») et ici en annotation,
//     sans faire échouer ce test ni arrêter la publication (règle du lot 1e).
// Suite « code ».
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { test, expect } = require('@playwright/test');
const { DEPOT } = require('./outils');
const { DEPOT_ADMIN } = require('./depot-local');
const { ecarts, resume } = require('../outils/conformite-admin');

function copieEssai(modifier) {
  const racine = fs.mkdtempSync(path.join(os.tmpdir(), 'conformite-'));
  fs.cpSync(DEPOT_ADMIN, racine, { recursive: true });
  modifier((rel, texte) => fs.writeFileSync(path.join(racine, rel), texte), (rel) => fs.readFileSync(path.join(racine, rel), 'utf8'));
  return racine;
}

test('dépôt d’essai figé : conforme ; chaque rubrique y a au moins une fiche', () => {
  expect(ecarts(DEPOT_ADMIN)).toEqual([]);
  for (const dossier of ['annales', 'contenus/essai', 'catalogue', 'medias/depots']) {
    expect(fs.readdirSync(path.join(DEPOT_ADMIN, dossier)).length, dossier).toBeGreaterThan(0);
  }
  // Des médias de quelques kilo-octets, jamais une copie du contenu réel.
  for (const f of fs.readdirSync(DEPOT_ADMIN, { recursive: true })) {
    const chemin = path.join(DEPOT_ADMIN, f);
    if (fs.statSync(chemin).isFile()) expect(fs.statSync(chemin).size, f).toBeLessThan(10 * 1024);
  }
});

test('écarts détectés : clé inconnue, format, JSON illisible, liste attendue ; résumé en français', () => {
  const racine = copieEssai((ecrire, lire) => {
    const annale = JSON.parse(lire('annales/annale-essai.json'));
    ecrire('annales/annale-essai.json', `${JSON.stringify({ ...annale, cle_oubliee: 1, source: { ...annale.source, inconnue: 'x' } }, null, 2)}\n`);
    ecrire('annales/annale-brouillon.json', JSON.stringify(JSON.parse(lire('annales/annale-brouillon.json'))));
    ecrire('contenus/essai/natif-essai/contenu.json', '{ "id": "natif-essai", ');
    ecrire('catalogue/notions.json', '{"id": "statique"}\n');
  });
  try {
    const liste = ecarts(racine);
    const par = (f) => liste.filter((e) => e.fichier === f).map((e) => e.message).join('\n');
    expect(par('annales/annale-essai.json')).toContain('Clés inconnues du back-office, perdues au premier enregistrement depuis /admin/ : ');
    expect(par('annales/annale-essai.json')).toContain('annales/annale-essai.json : clé « cle_oubliee »');
    expect(par('annales/annale-essai.json')).toContain('annales/annale-essai.json › source : clé « inconnue »');
    expect(par('annales/annale-brouillon.json')).toContain('pas au format du back-office');
    expect(par('contenus/essai/natif-essai/contenu.json')).toContain('illisible');
    expect(par('catalogue/notions.json')).toContain('une liste [ … ] est attendu');
    expect(liste.every((e) => e.correction)).toBe(true);
    const texte = resume(liste);
    expect(texte.split('\n')[0]).toBe('## Données à aligner sur le back-office (n’arrêtent pas la publication)');
    // En ligne de commande : toujours le code 0, résumé complété seulement s'il y a des écarts.
    const fichier = path.join(racine, 'resume.md');
    const r = spawnSync(process.execPath, [path.join(DEPOT, 'outils', 'conformite-admin.js'), '--racine', racine, '--resume', fichier], { encoding: 'utf8' });
    expect(r.status).toBe(0);
    expect(fs.readFileSync(fichier, 'utf8')).toContain('cle_oubliee');
    const vide = path.join(racine, 'vide.md');
    expect(spawnSync(process.execPath, [path.join(DEPOT, 'outils', 'conformite-admin.js'), '--racine', DEPOT_ADMIN, '--resume', vide]).status).toBe(0);
    expect(fs.existsSync(vide)).toBe(false);
  } finally {
    fs.rmSync(racine, { recursive: true, force: true });
  }
});

test('données réelles du dépôt : comparées à admin/config.yml, écarts signalés sans échec', () => {
  const liste = ecarts(DEPOT);
  for (const e of liste) test.info().annotations.push({ type: 'écart de contenu (non bloquant)', description: `${e.message} → ${e.correction}` });
  // Le contrôle a bien lu les fichiers réels (annales, contenus, catalogue, réglages) ; les écarts éventuels sont
  // des signalements de contenu, publiés dans le résumé, jamais une erreur de test.
  expect(Array.isArray(liste)).toBe(true);
  expect(liste.every((e) => typeof e.fichier === 'string' && e.message && e.correction)).toBe(true);
});
