// Annales rangées par spécialité ou option (décision de Sébastien, 10/12/2026) : bulle sur la carte ; page de la filière
// en liste unique, sessions les plus récentes d'abord, filtres par spécialité et par session. Dépôt factice.
const fs = require('node:fs');
const path = require('node:path');
const { test, expect } = require('@playwright/test');
const { ANNALE_REFERENCE, depotFactice, construire } = require('./outils');

const SOURCE = { editeur: 'éduscol', url: 'https://eduscol.education.gouv.fr/sujet.pdf', licence: 'etalab-2.0' };
function annale(id, titre, specialite, session) {
  return {
    id, titre, presentation: `Étude factice « ${titre} » pour vérifier le classement des annales par spécialité.`,
    fichier: `medias/depots/${id}.html`, publics: ['sti2d'], theme: 'mecanique',
    ...(specialite === undefined ? {} : { specialite }),
    origine: { diplome: 'Bac STI2D', epreuve: 'Métropole', session }, afficher_origine: true,
    source: SOURCE, statut: 'relu', mis_a_jour: '2026-12-10',
  };
}
const ANNALES = [
  annale('itec-ancien', 'Sujet ITEC ancien', 'ITEC', 2025),
  annale('itec-recent', 'Sujet ITEC récent', 'ITEC', 2026),
  annale('ac-seul', 'Sujet AC', 'AC', 2025),
  annale('sans-specialite', 'Sujet commun', undefined, 2026),
  annale('trop-long', 'Sujet à spécialité trop longue', 'x'.repeat(61), 2024),
];

let site;
let resultat;
test.beforeAll(() => {
  const racine = depotFactice((ecrire, dossier) => {
    fs.mkdirSync(path.join(dossier, 'medias', 'depots'), { recursive: true });
    for (const a of ANNALES) {
      fs.copyFileSync(ANNALE_REFERENCE, path.join(dossier, a.fichier));
      ecrire(`annales/${a.id}.json`, a);
    }
    const publics = JSON.parse(fs.readFileSync(path.join(dossier, 'catalogue', 'publics.json'), 'utf8'));
    ecrire('catalogue/publics.json', publics.map((p) => (p.id === 'sti2d' ? { ...p, actif: true } : p)));
  });
  resultat = construire(racine);
  site = path.join(racine, '_site');
});

const lire = (chemin) => fs.readFileSync(path.join(site, chemin), 'utf8');

test('page de la filière : liste unique, session la plus récente d’abord, sans annale perdue', () => {
  expect(resultat.status, resultat.stderr).toBe(0);
  const page = lire('annales/sti2d/index.html');
  const titres = [...page.matchAll(/<span class="carte-titre">([^<]+)<\/span>/g)].map((m) => m[1]);
  expect(titres).toHaveLength(ANNALES.length);
  expect(titres.indexOf('Sujet ITEC récent')).toBeLessThan(titres.indexOf('Sujet ITEC ancien'));
  expect(titres.at(-1)).toBe('Sujet à spécialité trop longue'); // session 2024
});

test('filtres : spécialités (AC, ITEC) et sessions (2026, 2025, 2024), masqués sans JavaScript', () => {
  const page = lire('annales/sti2d/index.html');
  expect(page).toMatch(/<div class="annales-filtres" data-annales-filtres hidden>/);
  const valeurs = (cle) => [...page.matchAll(new RegExp(`data-af="${cle}" data-valeur="([^"]*)"`, 'g'))].map((m) => m[1]);
  expect(valeurs('specialite')).toEqual(['', 'AC', 'ITEC']);
  expect(valeurs('session')).toEqual(['', '2026', '2025', '2024']);
  expect(page).toContain('title="ITEC · Innovation technologique et éco-conception"');
});

test('filtrer par spécialité puis par session : seules les cartes choisies restent, compte à jour', async ({ page }) => {
  await page.goto(`file://${path.join(site, 'annales', 'sti2d', 'index.html')}`);
  const visibles = () => page.locator('[data-annales-liste] > li:visible .carte-titre').allTextContents();
  await expect(page.locator('[data-annales-filtres]')).toBeVisible();
  await page.click('button[data-af="specialite"][data-valeur="ITEC"]');
  expect(await visibles()).toEqual(['Sujet ITEC récent', 'Sujet ITEC ancien']);
  await expect(page.locator('[data-annales-compte]')).toHaveText('2 sujets');
  await page.click('button[data-af="session"][data-valeur="2025"]');
  expect(await visibles()).toEqual(['Sujet ITEC ancien']);
  await page.click('button[data-af="session"][data-valeur="2024"]');
  await expect(page.locator('[data-annales-vide]')).toBeVisible();
  await page.click('button[data-af="specialite"][data-valeur=""]');
  expect(await visibles()).toEqual(['Sujet à spécialité trop longue']);
  await expect(page.locator('button[data-af="specialite"][data-valeur=""]')).toHaveAttribute('aria-pressed', 'true');
});

test('bulle de la spécialité sur la carte, sur l’index des annales aussi ; aucune bulle sans spécialité', () => {
  for (const chemin of ['annales/index.html', 'annales/sti2d/index.html']) {
    const page = lire(chemin);
    expect(page.match(/class="badge badge-specialite">ITEC</g)).toHaveLength(2);
    expect(page.match(/class="badge badge-specialite">AC</g)).toHaveLength(1);
    expect(page.match(/badge-specialite/g)).toHaveLength(3);
  }
});

test('spécialité trop longue : l’annale est publiée sans bulle, la fiche est signalée', () => {
  expect(lire('annales/sti2d/index.html')).toContain('Sujet à spécialité trop longue');
  const etat = JSON.parse(lire('admin/etat.json'));
  const signal = etat.a_corriger.a_completer.find((r) => r.fiche === 'annales/trop-long.json');
  expect(signal, JSON.stringify(etat.a_corriger.a_completer)).toBeTruthy();
  expect(signal.avertissements.map((a) => a.champ)).toContain('Spécialité ou option');
});
