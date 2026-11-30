// Outil de protection production/proteger.py (lot 2), sans navigateur, sur les fichiers de tests/donnees/ et le gabarit
// de production/ : moteur v1 remplacé par celui du gabarit v2, moteur inconnu refusé, idempotence, option --fiche,
// option --verifier, sortie acceptée par outils/annale.py ; empreintes des moteurs v1 et v2 à jour.
// Suite « code ».
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { test, expect } = require('@playwright/test');
const { DEPOT } = require('./outils');
const P = require('./protection-outils');

const annalePy = (fichier) => spawnSync('python3', [path.join(DEPOT, 'outils', 'annale.py'), fichier], { encoding: 'utf8' });
// Fonctions de proteger.py, appelées depuis Python (empreintes, état).
function python(code) {
  const r = spawnSync('python3', ['-c', `import sys, json\nsys.path.insert(0, ${JSON.stringify(path.join(DEPOT, 'production'))})\nimport proteger\n${code}`], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr);
  return JSON.parse(r.stdout);
}

let dossier;
test.beforeEach(() => { dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'proteger-')); });
test.afterEach(() => fs.rmSync(dossier, { recursive: true, force: true }));
const dans = (nom) => path.join(dossier, nom);

test('empreintes : celle du moteur v2 est celle du gabarit de production/, celle de la v1 celle de l’annale de référence', () => {
  const r = python(`
from pathlib import Path
v2 = proteger.version_moteur(Path(${JSON.stringify(P.GABARIT)}).read_text(encoding="utf-8"))
v1 = proteger.version_moteur(Path(${JSON.stringify(P.REFERENCE_V1)}).read_text(encoding="utf-8"))
p = proteger.parties(Path(${JSON.stringify(P.GABARIT)}).read_text(encoding="utf-8"))
print(json.dumps({"v2": v2[0], "v1": v1[0], "style": proteger.empreinte_style(p["style"].group(1)) == proteger.STYLES["v2"]}))`);
  // Si ce test échoue après une modification du moteur du gabarit : mettre à jour MOTEURS et STYLES dans proteger.py.
  expect(r).toEqual({ v2: 'v2', v1: 'v1', style: true });
});

test('fichier v1 : moteur remplacé par celui du gabarit v2, réponses protégées, compte rendu, sortie acceptée par annale.py', () => {
  const r = P.proteger(P.REFERENCE_V1, dans('v2.html'));
  expect(r.status, r.stderr).toBe(0);
  expect(r.stdout).toContain('moteur v1 remplacé par le moteur v2 du gabarit');
  expect(r.stdout).toMatch(/32 questions, 1 groupe\(s\) FAST \(7 cases\), 4 tracé\(s\) protégés/);
  expect(r.stdout).toMatch(/taille : 1,77 Mo → 1,8\d Mo/);
  expect(r.stdout).toContain('illisibles à l\'inspection, pas inviolables');
  const sortie = fs.readFileSync(dans('v2.html'), 'utf8');
  expect(sortie).toContain('setAttribute("data-gabarit", "2")');
  expect(sortie).toContain('id="charge-industrie-education"');
  expect(sortie).not.toMatch(/"grader"\s*:/);
  expect(python(`print(json.dumps(proteger.version_moteur(open(${JSON.stringify(dans('v2.html'))}, encoding="utf-8").read())[0]))`)).toBe('v2');
  const controle = annalePy(dans('v2.html'));
  expect(controle.status, controle.stdout).toBe(0);
  expect(controle.stdout).toContain('prêt à publier.');
  expect(controle.stdout).not.toContain('Réponses lisibles');
  // --verifier : 0 pour un fichier protégé, 1 pour un fichier en clair.
  expect(P.proteger('--verifier', dans('v2.html')).status).toBe(0);
  const clair = P.proteger('--verifier', P.REFERENCE_V1);
  expect(clair.status).toBe(1);
  expect(clair.stdout).toContain('NON protégé');
});

test('moteur inconnu (modifié à la main) : refusé avec un message clair, rien n’est écrit', () => {
  const texte = fs.readFileSync(P.GABARIT, 'utf8').replace('var CONSEIL_MIN = 300;', 'var CONSEIL_MIN = 300;\n  var bricolage = true;');
  fs.writeFileSync(dans('modifie.html'), texte);
  const r = P.proteger(dans('modifie.html'), dans('sortie.html'));
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('moteur non reconnu');
  expect(r.stderr).toContain('production/gabarit-exercice-interactif.html');
  expect(fs.existsSync(dans('sortie.html'))).toBe(false);
  // Un fichier qui n'est pas du gabarit : refusé aussi.
  fs.writeFileSync(dans('autre.html'), '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>X</title></head><body><h1>X</h1></body></html>');
  const autre = P.proteger(dans('autre.html'), dans('sortie.html'));
  expect(autre.status).toBe(1);
  expect(autre.stderr).toContain('pas bâti sur le gabarit interactif');
});

test('idempotence : un fichier déjà protégé est signalé et recopié tel quel', () => {
  expect(P.proteger(P.GABARIT, dans('une.html')).status).toBe(0);
  const r = P.proteger(dans('une.html'), dans('deux.html'));
  expect(r.status).toBe(0);
  expect(r.stdout).toContain('déjà protégé, laissé tel quel');
  expect(fs.readFileSync(dans('deux.html'))).toEqual(fs.readFileSync(dans('une.html')));
  // L'annale de référence v2 versée dans tests/donnees/ est bien protégée.
  expect(P.proteger('--verifier', P.REFERENCE_V2).status).toBe(0);
});

test('--fiche : fiche intégrée ajoutée ou remplacée à partir d’une fiche du site, une seule fois', () => {
  const fiche = JSON.parse(fs.readFileSync(P.FICHE_REFERENCE, 'utf8'));
  const lireBloc = (fichier) => {
    const blocs = [...fs.readFileSync(fichier, 'utf8').matchAll(/<script type="application\/json" id="fiche-industrie-education">([\s\S]*?)<\/script>/g)];
    expect(blocs).toHaveLength(1);
    return JSON.parse(blocs[0][1]);
  };
  // Gabarit (bloc d'exemple déjà présent) : remplacé.
  expect(P.proteger(P.GABARIT, dans('a.html'), '--fiche', P.FICHE_REFERENCE).status).toBe(0);
  const bloc = lireBloc(dans('a.html'));
  expect(bloc).toMatchObject({ format: 1, type: 'annale', id: fiche.id, titre: fiche.titre, presentation: fiche.presentation,
    publics: fiche.publics, theme: fiche.theme, notions: fiche.notions, duree_min: fiche.duree_min, origine: fiche.origine,
    source: fiche.source });
  for (const cle of ['statut', 'fichier', 'mis_a_jour', 'afficher_origine']) expect(bloc).not.toHaveProperty(cle);
  // Fichier déjà protégé : seule la fiche intégrée change.
  const autre = { ...fiche, titre: 'Titre remplacé pour le test' };
  fs.writeFileSync(dans('autre.json'), JSON.stringify(autre));
  const r = P.proteger(dans('a.html'), dans('b.html'), '--fiche', dans('autre.json'));
  expect(r.status).toBe(0);
  expect(r.stdout).toContain('fiche intégrée remplacée');
  expect(lireBloc(dans('b.html')).titre).toBe('Titre remplacé pour le test');
  // Fichier v1 sans bloc : ajouté dans le <head>.
  expect(P.proteger(P.REFERENCE_V1, dans('c.html'), '--fiche', P.FICHE_REFERENCE).status).toBe(0);
  const c = fs.readFileSync(dans('c.html'), 'utf8');
  expect(c.indexOf('id="fiche-industrie-education"')).toBeLessThan(c.indexOf('</head>'));
  expect(lireBloc(P.REFERENCE_V2).id).toBe(fiche.id);
});
