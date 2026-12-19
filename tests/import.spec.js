// Import des fichiers déposés (outils/importer.py), sur des dépôts factices (lot 1e, revu au lot 1g : dépôt rapide sans
// aucune saisie). Réglages et catalogue du dépôt d'essai figé (tests/donnees/depot-admin/), jamais le contenu réel.
//   - avec les fichiers seuls : fiches complètes (identifiant tiré du titre, y compris pour index.html ; titre et
//     présentation complets ; thème déduit ; durée ; source par défaut ; collection créée) ;
//   - doublon suffixé, nom générique jamais utilisé, identifiant unique sur tout le site ;
//   - priorités : fiche intégrée > formulaire du dépôt > Réglages > déduction ;
//   - thème déduit des mots-clés : réseaux → numerique, statique → mecanique, aucun mot-clé → valeur par défaut ;
//   - case « Déjà relus et testés » : « relu » si les contrôles et le 20/20 passent, sinon brouillon et avertissement ;
//     décochée : brouillon ;
//   - fichier invalide : laissé dans medias/import/, signalé ; notion inconnue : proposée, jamais créée ;
//   - nouvelle version (identifiant explicite de la fiche intégrée) ; un seul commit pour tout l'import (--commit) ;
//   - lot 2 : avertissements « réponses lisibles » et « accueil construit par script », jamais bloquants ; un fichier
//     protégé déposé comme nouvelle version d'une annale publiée (fichiers de tests/donnees/, jamais medias/depots/).
//   - lot 1h : image de la carte déposée avec son fichier (liste « ressources » ; ancien format « fichiers » encore lu),
//     rangée dans medias/cartes/<id>.<ext>, crédit tel que saisi ; nouvelle version avec image ; fichier déjà déposé
//     (rien de créé, image posée sur la fiche existante) ; titre déjà utilisé (fiche suffixée, signalée).
// Suite « code ».
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { test, expect } = require('@playwright/test');
const { DEPOT, depotFactice, construire, lireEssai } = require('./outils');
const P = require('./protection-outils');

const AUJOURDHUI = '2026-11-28';
const importer = (racine, ...options) => spawnSync('python3', [path.join(DEPOT, 'outils', 'importer.py'), '--racine', racine,
  '--date', AUJOURDHUI, ...options], { encoding: 'utf8' });
const lire = (racine, fichier) => fs.readFileSync(path.join(racine, fichier), 'utf8');
const lireJSON = (racine, fichier) => JSON.parse(lire(racine, fichier));
const existe = (racine, fichier) => fs.existsSync(path.join(racine, fichier));

// Fichier autonome d'essai : titre (h1 de l'accueil), premier paragraphe de l'accueil, parties du gabarit, fiche intégrée.
function fichier({ titre, accueil, parties, bloc }) {
  return `<!DOCTYPE html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<title>${titre || 'Sans titre'}</title>\n`
    + (bloc ? `<script type="application/json" id="fiche-industrie-education">${JSON.stringify(bloc)}</script>\n` : '')
    + '</head>\n<body>\n<section id="home">\n'
    + (titre ? `<h1 id="home-title">${titre}</h1>\n` : '')
    + (accueil ? `<p class="home-sub">${accueil}</p>\n` : '')
    + '</section>\n'
    + (parties ? `<script>window.__PARTS__ = ${JSON.stringify(parties)};</script>\n` : '')
    + '</body>\n</html>\n';
}
const RESEAUX = {
  titre: 'Réseaux informatiques : débit, topologies, routage, adressage IP et encapsulation',
  accueil: 'Comment une image voyage-t-elle d’un ordinateur à l’autre ? Cinq applications pour calculer un débit, reconnaître les '
    + 'topologies d’un réseau, suivre des paquets, exploiter des adresses IP et décrire l’encapsulation : 15 questions et 4 tracés.',
  parties: [{ num: '1', title: 'Calcul de débit', minutes: 10 }, { num: '2', title: 'Routage dans un Internet', minutes: 65 }],
};
const BLOC = {
  format: 1, type: 'annale', id: 'bras-robot-palettiseur', titre: 'Bras de robot palettiseur',
  presentation: 'Étude d’un robot qui empile des cartons sur une palette : cinématique, efforts, choix du moteur.',
  publics: ['sti2d', 'bts-ms'], theme: 'mecanique', notions: ['statique', 'robotique-inconnue'],
  notions_proposees: [{ id: 'couple-moteur', nom: 'Couple moteur' }], duree_min: 180,
  origine: { diplome: 'BTS MS', epreuve: 'E4', session: 2019 },
  source: { editeur: 'éduscol STI', url: 'https://sti.eduscol.education.fr/sujet.docx', licence: 'cc-by-nc-sa-2.0-fr', reference_autorisation: '' },
  requetes: ['annale robot corrigée', 'exercice palettiseur', 'cinématique robot bts'],
  pistes_image: ['Planche de brevet d’un bras articulé', 'Gravure d’une grue ancienne'],
  statut: 'relu',
};
const INVALIDE = '<!DOCTYPE html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<title>X</title>\n'
  + '<script src="https://cdn.exemple.com/outil.js"></script>\n</head>\n<body>\n<h1>X</h1>\n</body>\n</html>\n';
const SOURCE_DEFAUT = { editeur: 'industrie.education', licence: 'oeuvre-personnelle' };
const ID_RESEAUX = 'reseaux-informatiques-debit-topologies-routage-adressage-ip';

function avecDepot(modifier, verifier) {
  const racine = depotFactice(modifier);
  try {
    return verifier(racine);
  } finally {
    fs.rmSync(racine, { recursive: true, force: true });
  }
}

test('avec les fichiers seuls : fiches complètes, identifiant tiré du titre (index.html), source par défaut, collection créée', () => avecDepot((ecrire) => {
  ecrire('medias/import/index.html', fichier(RESEAUX));
  ecrire('medias/import/bras-robot.html', fichier({ titre: 'Bras de robot palettiseur', bloc: BLOC }));
  ecrire('medias/import/invalide.html', INVALIDE);
  ecrire('medias/import/depot-20261128-101500.json', { fichiers: ['/medias/import/index.html', '/medias/import/bras-robot.html', '/medias/import/invalide.html'] });
}, (racine) => {
  const notionsAvant = lire(racine, 'catalogue/notions.json');
  const r = importer(racine, '--rapport', path.join(racine, 'import.md'));
  expect(r.status, r.stderr).toBe(0);

  // Sans fiche intégrée : tout est déduit ou prérempli ; titre et description complets, jamais tronqués.
  const chemin = `contenus/exercices/${ID_RESEAUX}/contenu.json`;
  expect(ID_RESEAUX.length).toBeLessThanOrEqual(60);
  expect(lireJSON(racine, chemin)).toEqual({
    id: ID_RESEAUX, titre: RESEAUX.titre, type: 'exercice', duree_min: 75, description: RESEAUX.accueil, theme: 'numerique',
    fichier: `/medias/depots/${ID_RESEAUX}.html`, statut: 'brouillon', source: SOURCE_DEFAUT,
  });
  expect(lire(racine, `medias/depots/${ID_RESEAUX}.html`)).toBe(fichier(RESEAUX));
  // Collection par défaut des Réglages (« exercices »), créée avec un collection.json minimal mais complet.
  expect(lireJSON(racine, 'contenus/exercices/collection.json')).toMatchObject({ titre: 'Exercices', theme: 'numerique' });

  // Avec fiche intégrée : champs identiques à la fiche intégrée ; « relu » ignoré (case « déjà relus » décochée).
  expect(lireJSON(racine, 'annales/bras-robot-palettiseur.json')).toEqual({
    id: BLOC.id, titre: BLOC.titre, presentation: BLOC.presentation, fichier: '/medias/depots/bras-robot-palettiseur.html',
    publics: BLOC.publics, theme: BLOC.theme, notions: ['statique'],
    notions_proposees: [{ id: 'couple-moteur', nom: 'Couple moteur' }, { id: 'robotique-inconnue', nom: 'robotique-inconnue' }],
    requetes: BLOC.requetes, pistes_image: BLOC.pistes_image, duree_min: 180, origine: BLOC.origine, afficher_origine: false,
    source: { editeur: 'éduscol STI', url: 'https://sti.eduscol.education.fr/sujet.docx', licence: 'cc-by-nc-sa-2.0-fr' },
    statut: 'brouillon', mis_a_jour: AUJOURDHUI,
  });
  // Notion inconnue : proposée, jamais créée.
  expect(lire(racine, 'catalogue/notions.json')).toBe(notionsAvant);

  // Invalide : laissé dans medias/import/, signalé ; l'entrée de dépôt rapide est supprimée.
  expect(fs.readdirSync(path.join(racine, 'medias', 'import')).sort()).toEqual(['invalide.html']);
  const rapport = lire(racine, 'import.md');
  expect(rapport).toContain(`Fiche créée en brouillon : \`${chemin}\` (« ${RESEAUX.titre} »)`);
  expect(rapport).toContain('thème proposé automatiquement « numerique » : à vérifier');
  expect(rapport).toContain('filières (publiée sans filière)');
  expect(rapport).toContain('source : Réglages (industrie.education, oeuvre-personnelle)');
  expect(rapport).toContain('collection « exercices » créée');
  expect(rapport).toContain('Fichier refusé, laissé dans `medias/import/` : `medias/import/invalide.html`');
  expect(rapport).toContain('notions proposées (non créées) : Couple moteur, robotique-inconnue');

  // La construction accepte tout, sans rien retenir.
  const c = construire(racine);
  expect(c.status, c.stderr).toBe(0);
  const etat = lireJSON(racine, '_site/admin/etat.json');
  expect(etat.a_corriger.fiches_retenues).toEqual([]);
  expect(etat.a_corriger.fichiers_non_importes.map((n) => n.fichier)).toEqual(['medias/import/invalide.html']);
  // Collection sans contenu publié (son seul exercice est en brouillon) : pas de page.
  expect(existe(racine, '_site/exercices')).toBe(false);
}));

test('identifiant : doublon suffixé, unique sur tout le site, jamais un nom de fichier générique', () => avecDepot((ecrire) => {
  // « deux » est déjà un contenu du dépôt factice.
  ecrire('medias/import/exercice.html', fichier({ titre: 'Deux', accueil: 'Premier exercice déposé sous le titre Deux.' }));
  ecrire('medias/import/sujet.html', fichier({ titre: 'Deux', accueil: 'Second exercice déposé sous le même titre.' }));
  ecrire('medias/import/annale.html', fichier({ accueil: 'Un fichier sans titre, au nom générique.' }));
  ecrire('medias/import/Pont roulant v2.html', fichier({ accueil: 'Un fichier sans titre, au nom parlant.' }));
}, (racine) => {
  const r = importer(racine, '--rapport', path.join(racine, 'import.md'));
  expect(r.status, r.stderr).toBe(0);
  const ids = fs.readdirSync(path.join(racine, 'contenus', 'exercices')).filter((f) => f !== 'collection.json').sort();
  expect(ids).toEqual(['deux-2', 'deux-3', `depot-${AUJOURDHUI}`, 'pont-roulant-v2'].sort());
  expect(lireJSON(racine, 'contenus/essai/deux/contenu.json').titre).toBe('Contenu deux');
  expect(lire(racine, 'import.md')).toContain('identifiant « deux » déjà pris : « deux-2 »');
  // Sans titre, la description est générée : « Exercice corrigé et interactif : … ».
  expect(lireJSON(racine, 'contenus/exercices/pont-roulant-v2/contenu.json').description).toBe('Un fichier sans titre, au nom parlant.');
  const c = construire(racine);
  expect(c.status, c.stderr).toBe(0);
}));

test('priorités : fiche intégrée, puis formulaire du dépôt, puis Réglages, puis déduction', () => avecDepot((ecrire) => {
  ecrire('site.json', { ...lireEssai('site.json'), depot_rapide: {
    type: 'annale', publics: ['bts-ms'], theme: 'energie', collection: 'col-reglages',
    source: { editeur: 'Réglages', licence: 'oeuvre-personnelle' },
  } });
  // a : fiche intégrée (filières), formulaire (type, filières, collection, source), thème déduit du titre.
  ecrire('medias/import/a.html', fichier({ titre: 'Calcul de débit sur un réseau', accueil: 'Mesurer et calculer un débit binaire.',
    bloc: { format: 1, publics: ['sti2d'] } }));
  ecrire('medias/import/depot-1.json', { fichiers: ['/medias/import/a.html'], type: 'exercice', publics: ['si'],
    collection: 'col-formulaire', source: { editeur: 'Formulaire', url: 'https://exemple.test/f', licence: 'oeuvre-personnelle' } });
  // b : ni fiche intégrée ni formulaire : Réglages (type, filières, source, thème faute de mot-clé).
  ecrire('medias/import/b.html', fichier({ titre: 'Étude de cas', accueil: 'Une étude de cas sans aucun mot-clé reconnu ici.' }));
  // c : le thème de la fiche intégrée l'emporte sur la déduction.
  ecrire('medias/import/c.html', fichier({ titre: 'Statique du cadre', accueil: 'Isoler le cadre et appliquer le PFS.',
    bloc: { format: 1, type: 'annale', theme: 'habitat' } }));
}, (racine) => {
  const r = importer(racine);
  expect(r.status, r.stderr).toBe(0);
  expect(lireJSON(racine, 'contenus/col-formulaire/calcul-de-debit-sur-un-reseau/contenu.json')).toMatchObject({
    type: 'exercice', publics: ['sti2d'], theme: 'numerique',
    source: { editeur: 'Formulaire', url: 'https://exemple.test/f', licence: 'oeuvre-personnelle' },
  });
  expect(existe(racine, 'contenus/col-reglages')).toBe(false);
  expect(lireJSON(racine, 'annales/etude-de-cas.json')).toMatchObject({
    publics: ['bts-ms'], theme: 'energie', source: { editeur: 'Réglages', licence: 'oeuvre-personnelle' }, statut: 'brouillon',
  });
  expect(lireJSON(racine, 'annales/statique-du-cadre.json')).toMatchObject({ theme: 'habitat', publics: ['bts-ms'] });
}));

test('thème déduit des mots-clés : réseaux → numerique, statique → mecanique, aucun mot-clé → valeur par défaut ; notions rapprochées', () => avecDepot((ecrire) => {
  ecrire('medias/import/reseaux.html', fichier(RESEAUX));
  ecrire('medias/import/levier.html', fichier({ titre: 'Équilibre statique d’un levier', accueil: 'Calculer les moments et appliquer le PFS au levier.',
    parties: [{ num: '1', title: 'Isolement du levier', minutes: 20 }] }));
  ecrire('medias/import/vide.html', fichier({ titre: 'Exercice du lundi', accueil: 'Un exercice dont le titre ne dit rien du sujet.' }));
}, (racine) => {
  const defaut = lireEssai('site.json').depot_rapide.theme;
  expect(importer(racine).status).toBe(0);
  const fiche = (id) => lireJSON(racine, `contenus/exercices/${id}/contenu.json`);
  expect(fiche(ID_RESEAUX).theme).toBe('numerique');
  expect(fiche('equilibre-statique-d-un-levier').theme).toBe('mecanique');
  expect(fiche('equilibre-statique-d-un-levier').notions).toEqual(expect.arrayContaining(['statique', 'pfs']));
  expect(fiche('exercice-du-lundi').theme).toBe(defaut);
}));

test('case « Déjà relus et testés » : « relu » si les contrôles et le 20/20 passent, sinon brouillon ; décochée : brouillon', () => {
  test.setTimeout(180_000);
  const gabarit = fs.readFileSync(path.join(DEPOT, 'production', 'gabarit-exercice-interactif.html'), 'utf8');
  avecDepot((ecrire) => {
    // Dépôt coché, annales : le gabarit obtient 20/20 ; un fichier hors gabarit ne peut pas l'obtenir.
    ecrire('medias/import/gabarit-essai.html', gabarit);
    ecrire('medias/import/plat.html', fichier({ titre: 'Annale sans gabarit', accueil: 'Fichier sans configuration du gabarit.' }));
    ecrire('medias/import/depot-1.json', { fichiers: ['/medias/import/gabarit-essai.html', '/medias/import/plat.html'], type: 'annale', deja_relus: true });
    // Dépôt coché, exercice hors gabarit : pas de 20/20, les contrôles techniques suffisent.
    ecrire('medias/import/exercice-plat.html', fichier({ titre: 'Exercice sans gabarit', accueil: 'Exercice sans configuration du gabarit.' }));
    ecrire('medias/import/depot-2.json', { fichiers: ['/medias/import/exercice-plat.html'], type: 'exercice', deja_relus: true });
    // Dépôt décoché : brouillon.
    ecrire('medias/import/autre.html', fichier({ titre: 'Autre exercice', accueil: 'Déposé sans cocher la case.' }));
    ecrire('medias/import/depot-3.json', { fichiers: ['/medias/import/autre.html'], deja_relus: false });
  }, (racine) => {
    const r = importer(racine, '--rapport', path.join(racine, 'import.md'));
    expect(r.status, r.stderr).toBe(0);
    expect(lireJSON(racine, 'annales/titre-de-l-exercice.json').statut).toBe('relu');
    expect(lireJSON(racine, 'annales/annale-sans-gabarit.json').statut).toBe('brouillon');
    expect(lireJSON(racine, 'contenus/exercices/exercice-sans-gabarit/contenu.json').statut).toBe('relu');
    expect(lireJSON(racine, 'contenus/exercices/autre-exercice/contenu.json').statut).toBe('brouillon');
    const rapport = lire(racine, 'import.md');
    expect(rapport).toContain('Fiche créée en ligne (« Relu ») : `annales/titre-de-l-exercice.json`');
    expect(rapport).toMatch(/« déjà relus » coché, mais une copie entièrement juste n’obtient pas 20\/20 .*: la fiche reste en brouillon/);
    expect(rapport).toContain('contrôle 20/20 sans objet (fichier hors du gabarit interactif)');
    // Construction : l'annale relue est publiée (son 20/20 refait par la chaîne ne la retiendrait pas).
    const c = construire(racine);
    expect(c.status, c.stderr).toBe(0);
    expect(existe(racine, '_site/annales/titre-de-l-exercice/index.html')).toBe(true);
    expect(existe(racine, '_site/annales/annale-sans-gabarit')).toBe(false);
    // L'exercice relu est publié dans la collection créée, qui a alors sa page.
    expect(existe(racine, '_site/exercices/exercice-sans-gabarit/index.html')).toBe(true);
    expect(existe(racine, '_site/exercices/index.html')).toBe(true);
  });
});

test('migration de la fiche « index » (29/11) : réimportée selon les règles du lot 1g, en brouillon', () => avecDepot((ecrire) => {
  // Fiche telle qu'elle était le 29/11 (figée ici) : identifiant « index », annale, titre et présentation raccourcis à la
  // main, thème au hasard, source inventée, « relu ».
  ecrire('medias/depots/index.html', fichier(RESEAUX));
  ecrire('annales/index.json', {
    id: 'index', titre: 'Réseaux informatiques : débit, topologies, routage, adressage IP',
    presentation: 'Comment une image voyage-t-elle d’un ordinateur à l’autre ? Cinq applications pour calculer un débit, reconnaître les topologies d’un réseau, suivre des paquets à travers',
    fichier: '/medias/depots/index.html', publics: ['si'], theme: 'mecanique', duree_min: 75, afficher_origine: false,
    source: { editeur: 'https://sssssssssssssssssssssssssssssssssss', url: 'https://sti.eduscol.education.fr/autre-sujet.docx', licence: 'cc-by-nc-sa-2.0-fr' },
    statut: 'relu', mis_a_jour: '2026-11-29',
  });
}, (racine) => {
  const r = importer(racine, '--reimporter', 'annales/index.json', '--rapport', path.join(racine, 'import.md'));
  expect(r.status, r.stderr).toBe(0);
  expect(existe(racine, 'annales/index.json')).toBe(false);
  expect(existe(racine, 'medias/depots/index.html')).toBe(false);
  expect(lireJSON(racine, `contenus/exercices/${ID_RESEAUX}/contenu.json`)).toEqual({
    id: ID_RESEAUX, titre: RESEAUX.titre, type: 'exercice', duree_min: 75, description: RESEAUX.accueil, theme: 'numerique',
    publics: ['si'], fichier: `/medias/depots/${ID_RESEAUX}.html`, statut: 'brouillon', source: SOURCE_DEFAUT,
  });
  expect(lire(racine, `medias/depots/${ID_RESEAUX}.html`)).toBe(fichier(RESEAUX));
  expect(lire(racine, 'import.md')).toContain('Fiche réimportée selon les règles du dépôt rapide : `annales/index.json` supprimée');
  const c = construire(racine);
  expect(c.status, c.stderr).toBe(0);
  expect(existe(racine, '_site/annales/index')).toBe(false);
}));

test('nouvelle version : l’ancienne reste publiée jusqu’à la validation, puis elle est remplacée', () => avecDepot((ecrire) => {
  ecrire('medias/depots/en-ligne.html', fichier({ titre: 'Version en ligne' }));
  ecrire('annales/en-ligne.json', {
    id: 'en-ligne', titre: 'Annale en ligne', presentation: 'Sujet factice déjà publié sur le site.', fichier: '/medias/depots/en-ligne.html',
    publics: ['si'], theme: 'mecanique', notions: ['statique'], duree_min: 60, afficher_origine: false,
    source: { editeur: 'éduscol STI', url: 'https://sti.eduscol.education.fr/sujet.docx', licence: 'cc-by-nc-sa-2.0-fr' },
    statut: 'relu', mis_a_jour: '2026-11-20',
  });
  // Identifiant explicite de la fiche intégrée : c'est une nouvelle version, pas une nouvelle fiche.
  ecrire('medias/import/en-ligne-v2.html', fichier({ titre: 'Version corrigée', bloc: { format: 1, type: 'annale', id: 'en-ligne', titre: 'Annale en ligne' } }));
}, (racine) => {
  const page = () => lire(racine, '_site/annales/en-ligne/index.html');
  let r = importer(racine);
  expect(r.status, r.stderr).toBe(0);
  let fiche = lireJSON(racine, 'annales/en-ligne.json');
  expect(fiche.nouvelle_version).toEqual({ fichier: '/medias/a-relire/en-ligne.html', deposee_le: AUJOURDHUI });
  expect(fiche.statut).toBe('relu');
  expect(lire(racine, 'medias/depots/en-ligne.html')).toBe(fichier({ titre: 'Version en ligne' }));
  // Avant validation : la version en ligne reste en ligne, la nouvelle n'est publiée nulle part.
  expect(construire(racine).status).toBe(0);
  expect(page()).toContain('<h1 id="home-title">Version en ligne</h1>');
  expect(fs.readdirSync(path.join(racine, '_site'), { recursive: true }).join('\n')).not.toMatch(/a-relire/);
  expect(lireJSON(racine, '_site/admin/etat.json').nouvelles_versions.map((n) => n.fiche)).toEqual(['annales/en-ligne.json']);
  // Validation (case cochée dans /admin/) : l'import suivant remplace l'ancien fichier, même chemin.
  fs.writeFileSync(path.join(racine, 'annales/en-ligne.json'), `${JSON.stringify({ ...fiche, valider_nouvelle_version: true }, null, 2)}\n`);
  r = importer(racine);
  expect(r.status, r.stderr).toBe(0);
  fiche = lireJSON(racine, 'annales/en-ligne.json');
  expect(fiche).not.toHaveProperty('nouvelle_version');
  expect(fiche).not.toHaveProperty('valider_nouvelle_version');
  expect(fiche.mis_a_jour).toBe(AUJOURDHUI);
  expect(existe(racine, 'medias/a-relire/en-ligne.html')).toBe(false);
  expect(lire(racine, 'medias/depots/en-ligne.html')).toContain('<h1 id="home-title">Version corrigée</h1>');
  expect(construire(racine).status).toBe(0);
  expect(page()).toContain('<h1 id="home-title">Version corrigée</h1>');
}));

test('--commit : un seul commit pour tout l’import, poussé sur main, au message en français', () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'import-git-'));
  const git = (cwd, ...a) => spawnSync('git', ['-c', 'user.name=Essai', '-c', 'user.email=essai@exemple.test', '-c', 'init.defaultBranch=main', ...a], { cwd, encoding: 'utf8' });
  try {
    const distant = path.join(dossier, 'distant.git');
    expect(git(dossier, 'init', '-q', '--bare', distant).status).toBe(0);
    const racine = depotFactice((ecrire) => {
      ecrire('medias/import/un.html', fichier({ titre: 'Un', bloc: { format: 1, type: 'annale', id: 'un-essai', titre: 'Un' } }));
      // Sans fiche intégrée : identifiant tiré du titre « Deux », déjà pris par un contenu : « deux-2 ».
      ecrire('medias/import/Deux Essai.html', fichier({ titre: 'Deux', accueil: 'Exercice d’essai pour le commit unique.' }));
      ecrire('medias/import/depot-1.json', { fichiers: ['/medias/import/un.html'] });
    });
    try {
      expect(git(racine, 'init', '-q', '-b', 'main').status).toBe(0);
      git(racine, 'add', '-A');
      expect(git(racine, 'commit', '-q', '-m', 'Départ').status).toBe(0);
      git(racine, 'remote', 'add', 'origin', distant);
      expect(git(racine, 'push', '-q', 'origin', 'main').status).toBe(0);
      const r = importer(racine, '--commit');
      expect(r.status, r.stderr).toBe(0);
      expect(git(distant, 'log', '--format=%s', 'main').stdout.trim().split('\n'))
        .toEqual(['Import : 2 fiches créées en brouillon', 'Départ']);
      const fichiers = git(distant, 'show', '--no-renames', '--name-status', '--format=', 'main').stdout;
      for (const f of ['A\tannales/un-essai.json', 'A\tcontenus/exercices/deux-2/contenu.json', 'A\tcontenus/exercices/collection.json',
        'A\tmedias/depots/un-essai.html', 'D\tmedias/import/depot-1.json']) {
        expect(fichiers).toContain(f);
      }
      expect(git(distant, 'log', '-1', '--format=%an', 'main').stdout.trim()).toBe('github-actions[bot]');
      // Rien à importer : aucun commit.
      expect(importer(racine, '--commit').status).toBe(0);
      expect(git(distant, 'rev-list', '--count', 'main').stdout.trim()).toBe('2');
    } finally {
      fs.rmSync(racine, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(dossier, { recursive: true, force: true });
  }
});

test('lot 2 : « réponses lisibles » et « accueil construit par script » signalés, sans rien retenir', () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'import-lot2-'));
  try {
    // Gabarit v2 protégé, avec une fiche intégrée (identifiant différent de celui du gabarit d'exemple).
    expect(P.proteger(P.GABARIT, path.join(dossier, 'protege.html'), '--fiche', P.FICHE_REFERENCE).status).toBe(0);
    avecDepot((ecrire) => {
      ecrire('medias/import/clair.html', fs.readFileSync(P.GABARIT, 'utf8'));
      ecrire('medias/import/protege.html', fs.readFileSync(path.join(dossier, 'protege.html'), 'utf8'));
      ecrire('medias/import/pied-a-coulisse.html', fs.readFileSync(P.EXERCICE_COURS, 'utf8'));
    }, (racine) => {
      const r = importer(racine, '--rapport', path.join(racine, 'import.md'));
      expect(r.status, r.stderr).toBe(0);
      const rapport = lire(racine, 'import.md');
      const bloc = (fichier) => rapport.split('\n- ').find((b) => b.includes(fichier)) || '';
      expect(bloc('titre-de-l-exercice')).toContain('Réponses lisibles à l\'inspection : passez le fichier dans production/proteger.py');
      expect(bloc('titre-de-l-exercice')).not.toContain('Accueil construit par script');
      expect(bloc('levage-dechargement-sacs-linge')).not.toMatch(/Réponses lisibles|Accueil construit par script/);
      expect(bloc('pied-a-coulisse')).toContain('Réponses lisibles à l\'inspection');
      expect(bloc('pied-a-coulisse')).toContain('Accueil construit par script : régénérez le fichier sur le gabarit v2');
      // La construction les range dans « À corriger » (avertissements des brouillons), sans rien retenir.
      const c = construire(racine);
      expect(c.status, c.stderr).toBe(0);
      const etat = lireJSON(racine, '_site/admin/etat.json');
      expect(etat.a_corriger.fiches_retenues).toEqual([]);
      const messages = (motif) => (etat.a_corriger.brouillons.find((b) => motif.test(b.fiche)) || { erreurs: [] }).erreurs.map((e) => e.message).join('\n');
      // Gabarit en clair : bloc d'exemple vide, identifiant tiré du titre, exercice (type par défaut).
      expect(messages(/titre-de-l-exercice/)).toContain('Réponses lisibles à l\'inspection');
      // Bloc d'exemple vide : la source vient des Réglages, pas des champs vides du bloc.
      expect(lireJSON(racine, 'contenus/exercices/titre-de-l-exercice/contenu.json').source).toEqual({ editeur: 'industrie.education', licence: 'oeuvre-personnelle' });
      expect(messages(/levage-dechargement-sacs-linge/)).not.toMatch(/Réponses lisibles|Accueil construit/);
      const pied = etat.a_corriger.brouillons.find((b) => /pied-a-coulisse/.test(b.fiche));
      expect(pied.erreurs.map((e) => e.message).join('\n')).toMatch(/Réponses lisibles[\s\S]*Accueil construit par script/);
    });
  } finally {
    fs.rmSync(dossier, { recursive: true, force: true });
  }
});

test('lot 2 : un fichier protégé déposé comme nouvelle version d’une annale publiée est rangé à relire ; l’ancienne reste en ligne', () => avecDepot((ecrire) => {
  const fiche = JSON.parse(fs.readFileSync(P.FICHE_REFERENCE, 'utf8'));
  ecrire('medias/depots/levage-dechargement-sacs-linge.html', fs.readFileSync(P.REFERENCE_V1, 'utf8'));
  ecrire('annales/levage-dechargement-sacs-linge.json', { ...fiche, fichier: '/medias/depots/levage-dechargement-sacs-linge.html', statut: 'relu' });
  ecrire('medias/import/levage-v2.html', fs.readFileSync(P.REFERENCE_V2, 'utf8'));
}, (racine) => {
  const r = importer(racine, '--rapport', path.join(racine, 'import.md'));
  expect(r.status, r.stderr).toBe(0);
  const donnees = lireJSON(racine, 'annales/levage-dechargement-sacs-linge.json');
  expect(donnees.nouvelle_version).toEqual({ fichier: '/medias/a-relire/levage-dechargement-sacs-linge.html', deposee_le: AUJOURDHUI });
  expect(donnees.statut).toBe('relu');
  expect(fs.readFileSync(path.join(racine, 'medias/a-relire/levage-dechargement-sacs-linge.html'))).toEqual(fs.readFileSync(P.REFERENCE_V2));
  expect(lire(racine, 'import.md')).not.toContain('Réponses lisibles');
  const c = construire(racine);
  expect(c.status, c.stderr).toBe(0);
  // En ligne : l'ancienne version (en clair, signalée « réponses lisibles ») ; la nouvelle n'est publiée nulle part.
  const page = lire(racine, '_site/annales/levage-dechargement-sacs-linge/index.html');
  expect(page).not.toContain('charge-industrie-education');
  expect(fs.readdirSync(path.join(racine, '_site'), { recursive: true }).join('\n')).not.toMatch(/a-relire/);
  const etat = lireJSON(racine, '_site/admin/etat.json');
  expect(etat.nouvelles_versions.map((n) => n.fiche)).toEqual(['annales/levage-dechargement-sacs-linge.json']);
  expect(etat.nouvelles_versions[0].avertissements.map((a) => a.message).join('\n')).not.toContain('Réponses lisibles');
  const signal = etat.a_corriger.a_completer.find((s) => s.fiche === 'annales/levage-dechargement-sacs-linge.json');
  expect(signal.avertissements.map((a) => a.message).join('\n')).toContain('Réponses lisibles à l\'inspection');
}));

// --------------------------------------------------------------------------------------------------------------
// Lot 1h : image au dépôt rapide, dépôt en double.
// Image d'essai de 640 × 400 px, dessinée par Pillow (jamais une image réelle).
function imageEssai(chemin) {
  fs.mkdirSync(path.dirname(chemin), { recursive: true });
  const r = spawnSync('python3', ['-c', 'import sys\nfrom PIL import Image, ImageDraw\nim = Image.new("RGB", (640, 400), (40, 90, 160))\n'
    + 'ImageDraw.Draw(im).ellipse((200, 80, 440, 320), fill=(242, 183, 5))\nim.save(sys.argv[1])', chemin], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr);
}
const lignesImport = (racine) => lireJSON(racine, 'import.json').lignes.map((l) => l.message).join('\n');
const EXERCICE_IMAGE = { titre: 'Pied à coulisse et micromètre', accueil: 'Lire une mesure au pied à coulisse et au micromètre : six exercices corrigés.' };

test('lot 1h : fichier et image avec crédit complet ; image renommée <id>.<ext> dans medias/cartes/, crédit tel que saisi, publiée', () => avecDepot((ecrire, racine) => {
  ecrire('medias/import/pied.html', fichier(EXERCICE_IMAGE));
  imageEssai(path.join(racine, 'medias', 'import', 'calculatrice-scientifique-sur-le-papier-de-cahier-18826194.png'));
  // Nom déjà pris dans medias/cartes/ : suffixe.
  imageEssai(path.join(racine, 'medias', 'cartes', 'pied-a-coulisse-et-micrometre.png'));
  ecrire('medias/import/depot-20261201-090000.json', {
    ressources: [{ fichier: '/medias/import/pied.html', image: '/medias/import/calculatrice-scientifique-sur-le-papier-de-cahier-18826194.png',
      alt: 'Calculatrice sur un cahier', licence: 'oeuvre-personnelle', source: 'https://exemple.test/photo', auteur: 'Sébastien',
      risque_accepte: false }],
    deja_relus: true,
  });
}, (racine) => {
  const r = importer(racine, '--rapport', path.join(racine, 'import.md'));
  expect(r.status, r.stderr).toBe(0);
  const fiche = lireJSON(racine, 'contenus/exercices/pied-a-coulisse-et-micrometre/contenu.json');
  expect(fiche.image).toEqual({ fichier: '/medias/cartes/pied-a-coulisse-et-micrometre-2.png', alt: 'Calculatrice sur un cahier',
    licence: 'oeuvre-personnelle', source: 'https://exemple.test/photo', auteur: 'Sébastien', risque_accepte: false });
  expect(fiche.statut).toBe('relu');
  expect(existe(racine, 'medias/cartes/pied-a-coulisse-et-micrometre-2.png')).toBe(true);
  expect(fs.readdirSync(path.join(racine, 'medias', 'import')).filter((f) => !f.startsWith('.'))).toEqual([]);
  expect(lire(racine, 'import.md')).toContain('Image `medias/cartes/pied-a-coulisse-et-micrometre-2.png` posée sur la fiche : crédit complet, publiée avec la fiche');
  expect(lignesImport(racine)).toContain('crédit complet, publiée avec la fiche');
  // Construction : image sur la carte (plus de liste de crédits depuis le 11/12/2026) ; le message de l'import arrive dans le bandeau.
  const c = construire(racine);
  expect(c.status, c.stderr).toBe(0);
  const etat = lireJSON(racine, '_site/admin/etat.json');
  expect(etat.a_corriger.images_non_publiees).toEqual([]);
  expect(lire(racine, '_site/exercices/index.html')).toContain('medias/cartes/pied-a-coulisse-et-micrometre-2-480.webp');
  const c2 = spawnSync('python3', [path.join(DEPOT, 'outils', 'construire.py'), '--racine', racine, '--sortie', path.join(racine, '_site'),
    '--import', path.join(racine, 'import.md')], { encoding: 'utf8' });
  expect(c2.status, c2.stderr).toBe(0);
  expect(lireJSON(racine, '_site/admin/etat.json').dernier_import.map((l) => l.message).join('\n')).toContain('crédit complet, publiée avec la fiche');
}));

for (const [cas, coche, attendu] of [['case cochée', true, /publiée avec la fiche, mais « à régulariser »/], ['sans case', false, /posée sur la fiche mais non publiée : .*licence manquante/]]) {
  test(`lot 1h : image sans crédit, ${cas} : risque_accepte ${coche} ; ${coche ? 'publiée, à régulariser' : 'non publiée, fiche publiable'}`, () => avecDepot((ecrire, racine) => {
    ecrire('medias/import/pied.html', fichier(EXERCICE_IMAGE));
    imageEssai(path.join(racine, 'medias', 'import', 'photo.jpg'));
    ecrire('medias/import/depot-20261201-090000.json', {
      ressources: [{ fichier: '/medias/import/pied.html', image: '/medias/import/photo.jpg', risque_accepte: coche }], deja_relus: true,
    });
  }, (racine) => {
    const r = importer(racine, '--rapport', path.join(racine, 'import.md'));
    expect(r.status, r.stderr).toBe(0);
    const fiche = lireJSON(racine, 'contenus/exercices/pied-a-coulisse-et-micrometre/contenu.json');
    expect(fiche.image).toEqual({ fichier: '/medias/cartes/pied-a-coulisse-et-micrometre.jpg', risque_accepte: coche });
    expect(lire(racine, 'import.md')).toMatch(attendu);
    expect(lignesImport(racine)).toMatch(attendu);
    const c = construire(racine);
    expect(c.status, c.stderr).toBe(0);
    const etat = lireJSON(racine, '_site/admin/etat.json');
    // La fiche est publiée dans les deux cas : une image ne retient jamais sa fiche.
    expect(etat.publiees).toContain('exercices/pied-a-coulisse-et-micrometre/');
    const carte = lire(racine, '_site/exercices/index.html');
    if (coche) {
      expect(carte).toContain('medias/cartes/pied-a-coulisse-et-micrometre-480.webp');
      expect(etat.images_a_regulariser.map((i) => i.fichier)).toEqual(['medias/cartes/pied-a-coulisse-et-micrometre.jpg']);
    } else {
      expect(carte).not.toContain('pied-a-coulisse-et-micrometre-480.webp');
      expect(etat.a_corriger.images_non_publiees.map((i) => i.fichier)).toEqual(['medias/cartes/pied-a-coulisse-et-micrometre.jpg']);
    }
  }));
}

test('lot 1h : ancien format « fichiers » encore lu, à côté du nouveau ; image déposée seule refusée, laissée en attente', () => avecDepot((ecrire, racine) => {
  ecrire('medias/import/ancien.html', fichier({ titre: 'Ancien format', accueil: 'Déposé avant le lot 1h, avec le champ fichiers.' }));
  ecrire('medias/import/nouveau.html', fichier({ titre: 'Nouveau format', accueil: 'Déposé avec la liste des ressources.' }));
  imageEssai(path.join(racine, 'medias', 'import', 'seule.png'));
  ecrire('medias/import/depot-20261130-100000.json', { fichiers: ['/medias/import/ancien.html'], type: 'annale' });
  ecrire('medias/import/depot-20261201-100000.json', { ressources: [{ fichier: '/medias/import/nouveau.html', risque_accepte: false }] });
}, (racine) => {
  const r = importer(racine, '--rapport', path.join(racine, 'import.md'));
  expect(r.status, r.stderr).toBe(0);
  expect(existe(racine, 'annales/ancien-format.json')).toBe(true);
  expect(existe(racine, 'contenus/exercices/nouveau-format/contenu.json')).toBe(true);
  expect(lireJSON(racine, 'contenus/exercices/nouveau-format/contenu.json').image).toBeUndefined();
  expect(lire(racine, 'import.md')).toContain('Fichier refusé, laissé dans `medias/import/` : `medias/import/seule.png`');
  expect(existe(racine, 'medias/import/seule.png')).toBe(true);
  const c = construire(racine);
  expect(c.status, c.stderr).toBe(0);
  const [attente] = lireJSON(racine, '_site/admin/etat.json').a_corriger.fichiers_non_importes;
  expect(attente.problemes.join('\n')).toContain('image en attente ; elle s\'importe avec son fichier HTML');
}));

test('lot 1h : nouvelle version avec image : l’image remplace celle de la fiche, l’ancienne est signalée orpheline', () => avecDepot((ecrire, racine) => {
  imageEssai(path.join(racine, 'medias', 'cartes', 'ancienne.png'));
  ecrire('medias/depots/bras-robot-palettiseur.html', fichier({ titre: 'Bras de robot palettiseur', accueil: 'Version en ligne.' }));
  ecrire('annales/bras-robot-palettiseur.json', {
    id: 'bras-robot-palettiseur', titre: 'Bras de robot palettiseur', presentation: 'Étude d’un robot palettiseur, version en ligne.',
    fichier: '/medias/depots/bras-robot-palettiseur.html', publics: ['si'], theme: 'mecanique', statut: 'relu',
    image: { fichier: '/medias/cartes/ancienne.png', licence: 'oeuvre-personnelle', risque_accepte: false },
    source: BLOC.source,
  });
  ecrire('medias/import/v2.html', fichier({ titre: 'Bras de robot palettiseur', accueil: 'Nouvelle version.', bloc: { format: 1, id: 'bras-robot-palettiseur' } }));
  imageEssai(path.join(racine, 'medias', 'import', 'nouvelle-photo.webp'));
  ecrire('medias/import/depot-20261201-110000.json', {
    ressources: [{ fichier: '/medias/import/v2.html', image: '/medias/import/nouvelle-photo.webp', licence: 'pexels',
      source: 'https://www.pexels.com/photo/1/', auteur: 'Ana Photo', risque_accepte: false }],
  });
}, (racine) => {
  const r = importer(racine, '--rapport', path.join(racine, 'import.md'));
  expect(r.status, r.stderr).toBe(0);
  const fiche = lireJSON(racine, 'annales/bras-robot-palettiseur.json');
  expect(fiche.nouvelle_version.fichier).toBe('/medias/a-relire/bras-robot-palettiseur.html');
  expect(fiche.image).toEqual({ fichier: '/medias/cartes/bras-robot-palettiseur.webp', licence: 'pexels',
    source: 'https://www.pexels.com/photo/1/', auteur: 'Ana Photo', risque_accepte: false });
  expect(lire(racine, 'import.md')).toContain('Image `medias/cartes/bras-robot-palettiseur.webp` posée sur la fiche : crédit complet');
  const c = construire(racine);
  expect(c.status, c.stderr).toBe(0);
  expect(lireJSON(racine, '_site/admin/etat.json').a_corriger.images_orphelines.map((i) => i.fichier)).toEqual(['medias/cartes/ancienne.png']);
}));

test('lot 1h : fichier identique déjà déposé : rien de créé, retiré de medias/import/, image posée sur la fiche existante', () => avecDepot((ecrire, racine) => {
  const page = fichier({ titre: 'Ajustements', accueil: 'Exercice sur les ajustements, déjà en ligne.' });
  ecrire('medias/depots/ajustements.html', page);
  ecrire('contenus/exercices/collection.json', { titre: 'Exercices', theme: 'mecanique', publics: ['si'], description: 'Exercices déposés.' });
  ecrire('contenus/exercices/ajustements/contenu.json', { id: 'ajustements', titre: 'Ajustements', type: 'exercice',
    description: 'Exercice sur les ajustements, déjà en ligne.', fichier: '/medias/depots/ajustements.html', statut: 'relu' });
  // Nouvelle version en attente d'une autre fiche : un fichier identique à elle n'est pas importé non plus.
  ecrire('medias/a-relire/cotation.html', fichier({ titre: 'Cotation', accueil: 'Nouvelle version en attente.' }));
  ecrire('contenus/exercices/cotation/contenu.json', { id: 'cotation', titre: 'Cotation', type: 'exercice',
    description: 'Exercice de cotation fonctionnelle.', statut: 'relu', mode: 'natif',
    nouvelle_version: { fichier: '/medias/a-relire/cotation.html', deposee_le: '2026-11-29' } });
  ecrire('contenus/exercices/cotation/index.html', '<p>Cotation.</p>\n');
  ecrire('medias/import/exercice-ajustements-1.html', page);
  ecrire('medias/import/cotation-bis.html', fichier({ titre: 'Cotation', accueil: 'Nouvelle version en attente.' }));
  imageEssai(path.join(racine, 'medias', 'import', 'calculatrice.png'));
  ecrire('medias/import/depot-20261130-185503.json', {
    ressources: [
      { fichier: '/medias/import/exercice-ajustements-1.html', image: '/medias/import/calculatrice.png', risque_accepte: true },
      { fichier: '/medias/import/cotation-bis.html', risque_accepte: false },
    ],
  });
}, (racine) => {
  const avant = fs.readdirSync(path.join(racine, 'contenus', 'exercices')).sort();
  const r = importer(racine, '--rapport', path.join(racine, 'import.md'));
  expect(r.status, r.stderr).toBe(0);
  expect(fs.readdirSync(path.join(racine, 'contenus', 'exercices')).sort()).toEqual(avant);
  expect(fs.readdirSync(path.join(racine, 'medias', 'import')).filter((f) => !f.startsWith('.'))).toEqual([]);
  const rapport = lire(racine, 'import.md');
  expect(rapport).toContain('Fichier déjà déposé : Ajustements (contenus/exercices/ajustements/contenu.json) : rien de créé');
  expect(rapport).toContain('Fichier déjà déposé : Cotation (contenus/exercices/cotation/contenu.json) : rien de créé');
  expect(lignesImport(racine)).toContain('Fichier déjà déposé : Ajustements (contenus/exercices/ajustements/contenu.json) : rien de créé');
  const fiche = lireJSON(racine, 'contenus/exercices/ajustements/contenu.json');
  expect(fiche.image).toEqual({ fichier: '/medias/cartes/ajustements.png', risque_accepte: true });
  expect(fiche.fichier).toBe('/medias/depots/ajustements.html');
  expect(lireJSON(racine, 'contenus/exercices/cotation/contenu.json').image).toBeUndefined();
}));

test('19/12/2026 : annale au titre « <filière> <année> - <système> » : adresse sujet-corrige-… écrite et gardée par l’alignement', () => avecDepot((ecrire) => {
  const bloc = { ...BLOC, id: 'gare-essai-quai', titre: 'Bac STI2D 2026 - Gare d’essai, quai' };
  ecrire('medias/import/gare.html', fichier({ titre: bloc.titre, bloc }));
}, (racine) => {
  const r = importer(racine);
  expect(r.status, r.stderr).toBe(0);
  const fiche = lireJSON(racine, 'annales/gare-essai-quai.json');
  // Champ caché de admin/config.yml : outils/format-donnees.js ne doit pas le perdre (10 annales sans adresse le 19/12).
  expect(fiche.adresse).toBe('sujet-corrige-bac-sti2d-2026-gare-essai-quai');
  expect(Object.keys(fiche).slice(0, 3)).toEqual(['id', 'titre', 'adresse']);
}));

test('lot 1h : titre déjà utilisé : fiche suffixée (-2), signalée dans le résumé et le bandeau', () => avecDepot((ecrire) => {
  ecrire('medias/depots/ajustements.html', fichier({ titre: 'Ajustements', accueil: 'Version déjà en ligne.' }));
  ecrire('contenus/exercices/collection.json', { titre: 'Exercices', theme: 'mecanique', publics: ['si'], description: 'Exercices déposés.' });
  ecrire('contenus/exercices/ajustements/contenu.json', { id: 'ajustements', titre: 'Ajustements', type: 'exercice',
    description: 'Version déjà en ligne.', fichier: '/medias/depots/ajustements.html', statut: 'relu' });
  // Fichier différent (un mot change), même titre, sans fiche intégrée.
  ecrire('medias/import/ajustements-corrige.html', fichier({ titre: 'Ajustements', accueil: 'Version corrigée, redéposée.' }));
}, (racine) => {
  const r = importer(racine, '--rapport', path.join(racine, 'import.md'));
  expect(r.status, r.stderr).toBe(0);
  expect(lireJSON(racine, 'contenus/exercices/ajustements-2/contenu.json').statut).toBe('brouillon');
  const message = 'Titre déjà utilisé par contenus/exercices/ajustements/contenu.json : supprimez la fiche en trop, ou déposez '
    + 'le fichier comme nouvelle version (fiche intégrée avec le même identifiant)';
  expect(lire(racine, 'import.md')).toContain(message);
  expect(lignesImport(racine)).toContain(message);
}));

