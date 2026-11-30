// Aucun texte venu des données ne casse une page (lot 1g). Site factice extrême : une chaîne de 200 caractères sans
// espace dans chaque champ éditable (réglages, thèmes, notions, accueil, collection, contenu, annale, source,
// origine), un titre de 150 caractères et une présentation de 500. Sur chaque type de page, à 360 px de large : aucun
// défilement horizontal. Titre de page raccourci entre deux mots (60 caractères au plus, plus le suffixe du site),
// description de 160 caractères au plus. Rien n'est retenu : la construction publie tout.
// Suite « code » : site factice, jamais le contenu réel.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { test: base, expect } = require('@playwright/test');
const { depotFactice, construire, servirSite, lireEssai, site } = require('./outils');

const MOT = (lettre) => lettre.repeat(200);
const TITRE = `Étude ${'du système de levage '.repeat(6)}`.slice(0, 150);
const PRESENTATION = `${'Une présentation très détaillée du système, de ses parties et de la durée. '.repeat(7)}`.slice(0, 500);
const AUTONOME = '<!DOCTYPE html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<title>Sujet</title>\n</head>\n<body>\n'
  + '<h1>Sujet</h1>\n<p>Énoncé court.</p>\n</body>\n</html>\n';

const test = base.extend({
  essai: [async ({}, utiliser, infos) => { // eslint-disable-line no-empty-pattern
    const racine = depotFactice((ecrire) => {
      const reglages = lireEssai('site.json');
      ecrire('site.json', { ...reglages, editeur: { nom: MOT('n'), adresse: MOT('a'), directeur_publication: MOT('d') },
        contact: `${MOT('c')}@exemple.fr` });
      const themes = lireEssai('catalogue/themes.json').map((t, i) => (i === 0 ? { ...t, nom: `Mécanique ${MOT('m')}`, court: MOT('k'), exemples: [MOT('e')] } : t));
      ecrire('catalogue/themes.json', themes);
      ecrire('catalogue/notions.json', [...lireEssai('catalogue/notions.json'), { id: 'notion-longue', nom: MOT('o') }]);
      ecrire('catalogue/a-venir.json', { labo: { titre: MOT('l'), promesse: MOT('p') }, maquettes: { titre: 'Maquettes', promesse: 'Des maquettes numériques à manipuler.' } });
      ecrire('contenus/essai/collection.json', { titre: MOT('t'), theme: 'mecanique', publics: ['si'], description: MOT('x') });
      ecrire('contenus/essai/un/contenu.json', {
        id: 'un', titre: TITRE, type: 'cours', niveau: 1, description: `${PRESENTATION.slice(0, 250)} ${MOT('w')}`, mode: 'natif',
        mots_cles: [MOT('y')], requetes: [MOT('r')], notions: ['notion-longue'],
      });
      ecrire('medias/depots/extreme.html', AUTONOME);
      ecrire('annales/extreme.json', {
        id: 'extreme', titre: TITRE, presentation: `${PRESENTATION.slice(0, 250)} ${MOT('q')}`, fichier: '/medias/depots/extreme.html',
        publics: ['si', 'sti2d', 'bac-pro-mspc', 'bts-ms'], theme: 'mecanique', notions: ['notion-longue', 'statique'], duree_min: 300,
        origine: { diplome: MOT('g'), epreuve: MOT('h'), session: 2013 }, afficher_origine: true,
        source: { editeur: MOT('s'), url: `https://exemple.fr/${MOT('u')}`, licence: 'cc-by-nc-sa-2.0-fr' },
        requetes: [MOT('z')], statut: 'relu', mis_a_jour: '2026-11-30',
      });
      // Annale sans source ni filière ni thème : publiée, signalée.
      ecrire('medias/depots/sans-rien.html', AUTONOME);
      ecrire('annales/sans-rien.json', { id: 'sans-rien', titre: MOT('v'), fichier: '/medias/depots/sans-rien.html', statut: 'relu' });
    });
    const resultat = construire(racine);
    if (resultat.status !== 0) throw new Error(resultat.stderr);
    const serveur = await servirSite(path.join(racine, '_site'), 4320 + infos.workerIndex);
    await utiliser({ racine, adresse: serveur.adresse, etat: JSON.parse(fs.readFileSync(path.join(racine, '_site', 'admin', 'etat.json'), 'utf8')) });
    serveur.arreter();
    fs.rmSync(racine, { recursive: true, force: true });
  }, { scope: 'worker' }],
});

const PAGES = ['', 'catalogue/', 'mecanique/', 'si/', 'essai/', 'essai/un/', 'annales/', 'annales/si/', 'annales/extreme/',
  'annales/sans-rien/', 'labo/', 'credits/', 'mentions-legales/', 'a-propos/', 'enseignants/', '404.html'];

test('rien n’est retenu : la fiche extrême et l’annale sans source ni filière sont publiées, et signalées', ({ essai }) => {
  expect(essai.etat.a_corriger.fiches_retenues).toEqual([]);
  expect(essai.etat.publiees).toEqual(expect.arrayContaining(['annales/extreme/', 'annales/sans-rien/', 'essai/un/']));
  expect(essai.etat.sources_a_regulariser.map((s) => s.fiche)).toEqual(['annales/sans-rien.json']);
  const signal = essai.etat.a_corriger.a_completer.find((s) => s.fiche === 'annales/sans-rien.json');
  expect(signal.avertissements.map((a) => a.champ)).toEqual(expect.arrayContaining(['Présentation', 'Filières', 'Thème']));
});

test('titre de page raccourci entre deux mots (60 caractères + suffixe), description de 160 caractères au plus', async ({ page, essai }) => {
  for (const chemin of ['essai/un/', 'annales/extreme/']) {
    await page.goto(essai.adresse + chemin);
    const titre = await page.title();
    const [debut] = titre.split(/ : sujet corrigé interactif| — /);
    expect(debut.length, titre).toBeLessThanOrEqual(60);
    expect(debut, titre).toMatch(/…$/);
    expect(TITRE.startsWith(debut.replace(/…$/, '')), titre).toBe(true);
    expect(titre.endsWith(`— ${site.nom}`), titre).toBe(true);
    const description = await page.locator('meta[name="description"]').first().getAttribute('content');
    expect(description.length, description).toBeLessThanOrEqual(160);
    expect(description).toMatch(/[.…]$/);
  }
  // La fiche garde le titre entier : c'est l'affichage qui raccourcit.
  await page.goto(`${essai.adresse}essai/un/`);
  await expect(page.locator('h1')).toHaveText(TITRE.trim());
});

for (const chemin of PAGES) {
  test(`360 px, aucun défilement horizontal : /${chemin}`, async ({ browser, essai }) => {
    const contexte = await browser.newContext({ viewport: { width: 360, height: 740 } });
    const page = await contexte.newPage();
    page.on('dialog', (d) => d.accept());
    const reponse = await page.goto(essai.adresse + chemin);
    if (chemin !== '404.html') expect(reponse.status(), chemin).toBe(200);
    const mesure = await page.evaluate(() => ({ largeur: document.documentElement.scrollWidth, fenetre: window.innerWidth }));
    expect(mesure.largeur, `${chemin} : ${mesure.largeur} px pour ${mesure.fenetre}`).toBeLessThanOrEqual(mesure.fenetre);
    await contexte.close();
  });
}
