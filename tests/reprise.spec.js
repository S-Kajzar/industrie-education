// Reprise des anciens dépôts (lot 1-A, outils/reprendre.py), sur des dépôts factices (--source : jamais de réseau,
// jamais le contenu réel) :
//   - page simple : collection, contenu repris, index.html copié octet pour octet, métadonnées et description lue
//     dans la page ;
//   - pages multiples avec ressources partagées : ressources recopiées à côté de chaque page, pages de
//     correspondance des anciens noms (noindex, vers la nouvelle adresse), liens encore cassés dans le rapport ;
//   - gros dépôt ?ex= : page copiée une fois dans module/, une fiche par ?ex=, cartes vers module/?ex=… ;
//   - ressource d'un autre site : listée dans le rapport, contenu retenu par la construction, le reste publié ;
//   - relance sans doublon ; champ modifié depuis le back-office conservé ; fiche supprimée jamais recréée ;
//   - métadonnées de l'ancien catalogue (reprise.json → contenus) prioritaires ; notions rapprochées ; noms réservés.
//   - page seule : type lu dans le titre (« QCM — … ») ; notion rapprochée seulement dans un thème où elle sert déjà.
// Suite « code ».
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { test, expect } = require('@playwright/test');
const { CODE, depotFactice, construire } = require('./outils');

const page = ({ titre, corps = '', tete = '' }) => `<!DOCTYPE html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n`
  + `<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${titre} — Ancien site</title>\n${tete}</head>\n`
  + `<body>\n<section id="home">\n<h1 id="home-title">${titre}</h1>\n${corps}\n</section>\n</body>\n</html>\n`;
// PNG de 1 × 1 pixel.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==', 'base64');

// Anciens dépôts factices, dans un dossier « source » (un sous-dossier par dépôt, comme des clones).
function anciensDepots() {
  const source = fs.mkdtempSync(path.join(os.tmpdir(), 'anciens-depots-'));
  const ecrire = (rel, contenu) => {
    fs.mkdirSync(path.dirname(path.join(source, rel)), { recursive: true });
    fs.writeFileSync(path.join(source, rel), contenu);
  };
  // Page simple.
  ecrire('Levier-Simple/index.html', page({ titre: 'Équilibre d’un levier',
    corps: '<p class="home-sub">Calculer l’effort sur un levier en statique, avec le principe fondamental de la statique.</p>' }));
  ecrire('Levier-Simple/README.md', '# Dépôt factice\n');
  // Pages multiples, ressources partagées (image, feuille CSS qui charge une autre image), liens entre pages.
  ecrire('Mecanique-Pages/index.html', page({ titre: 'Mécanique : menu',
    corps: '<p>Menu des pages du dépôt factice, pour les tests de la reprise.</p><a href="cours-moment.html">Cours</a> <a href="exo-cle.html">Exercice</a>' }));
  ecrire('Mecanique-Pages/cours-moment.html', page({ titre: 'Moment d’une force',
    tete: '<link rel="stylesheet" href="css/style.css">\n',
    corps: '<p>Le moment d’une force par rapport à un point, en statique plane.</p><img src="img/logo.png" alt=""><a href="exo-cle.html">Exercice</a> <a href="index.html">Menu</a> <a href="disparue.html">Ancienne page</a>' }));
  ecrire('Mecanique-Pages/exo-cle.html', page({ titre: 'Clé de serrage',
    tete: '<link rel="stylesheet" href="css/style.css">\n',
    corps: '<p>Calculer le couple de serrage exercé par une clé plate sur un écrou.</p><img src="img/logo.png" alt=""><a href="cours-moment.html">Retour au cours</a>' }));
  ecrire('Mecanique-Pages/css/style.css', 'body { background: url("../img/fond.png"); }\n');
  ecrire('Mecanique-Pages/img/logo.png', PNG);
  ecrire('Mecanique-Pages/img/fond.png', PNG);
  ecrire('Mecanique-Pages/img/inutile.png', PNG);
  // Gros dépôt : une seule page, des cartes ?ex= rangées par rubrique.
  const carte = (ex, titre, mots) => `<article class="mode-card hub-card"><h3>${titre}</h3><ul>${mots.map((m) => `<li>${m}</li>`).join('')}</ul>`
    + `<a class="btn" href="?ex=${ex}">Ouvrir</a></article>`;
  ecrire('Gros-Module/index.html', page({ titre: 'Résistance des matériaux',
    corps: `<p>Le module de résistance des matériaux, avec ses cours et ses exercices.</p>
<nav><a href="?ex=traction-n1">S’entraîner : exercice 1</a></nav>
<h2>Les cours</h2><div>${carte('cours-traction', 'Traction', ['Contrainte', 'Statique'])}</div>
<h2>Les exercices</h2><div>${carte('traction-n1', 'Câble de grue', ['Câble', 'Section'])}${carte('cisaillement-n2', 'Goupille', ['Cisaillement'])}</div>
<h2>Les études</h2><div>${carte('etude-pont', 'Pont transbordeur', ['Câbles'])}</div>` }));
  // Ressource d'un autre site (script d'un CDN), et une page correcte dans le même dépôt.
  ecrire('Avec-Tiers/index.html', page({ titre: 'Menu', corps: '<p>Menu du dépôt factice qui charge une bibliothèque extérieure.</p>' }));
  ecrire('Avec-Tiers/graphe.html', page({ titre: 'Graphe de vitesse',
    tete: '<script src="https://cdn.exemple.test/graphe.min.js"></script>\n', corps: '<p>Tracer le graphe de la vitesse en fonction du temps.</p>' }));
  ecrire('Avec-Tiers/propre.html', page({ titre: 'Vitesse moyenne', corps: '<p>Calculer une vitesse moyenne sur un trajet en ligne droite.</p>' }));
  // Cartes avec étiquette et pastille de niveau ; pages avec meta description, et page d'attente « en cours d'édition ».
  const etiquetee = (ex, etiquette, pastille, titre) => `<article class="mode-card carte-v"><div class="mc-head"><span class="mc-tag">${etiquette}`
    + `${pastille ? ` <span class="pastille ${pastille}">${pastille === 'n2' ? 'Niveau 2' : 'Graphique'}</span>` : ''}</span><h3>${titre}</h3></div>`
    + `<ul class="cv-mots"><li>Contrainte</li></ul><a class="btn" href="?ex=${ex}">Ouvrir</a></article>`;
  ecrire('Etiquettes/index.html', page({ titre: 'Module étiqueté', corps: `<h2>Tout</h2>${etiquetee('cours-traction', 'Cours 1', 'g', 'Traction')}`
    + `${etiquetee('exo-traction', 'Exercice 2.3', 'n2', 'Traction')}${etiquetee('qcm-rdm', 'QCM 1.1', '', 'Questions de cours')}`
    + `${etiquetee('poste', 'Atelier', '', 'Atelier libre')}` }));
  ecrire('Pages-Meta/index.html', page({ titre: 'Menu', corps: '<p>Menu des pages du dépôt factice des descriptions.</p>' }));
  ecrire('Pages-Meta/cours-a.html', page({ titre: 'Cours A',
    tete: '<meta name="description" content="Description de la balise meta, écrite pour les moteurs de recherche.">\n',
    corps: '<p>Accueil · Cours A : fil d’Ariane, jamais une description.</p>' }));
  ecrire('Pages-Meta/cours-b.html', page({ titre: 'Cours B', corps: '<p>Ce cours est en cours d’édition : il sera mis en ligne prochainement.</p>' }));
  // Même mot-clé, deux thèmes : « liaisons » mécaniques, puis les liaisons d'un réseau (QCM d'une seule page).
  ecrire('Liaisons-Meca/index.html', page({ titre: 'Liaisons mécaniques', corps: '<p>Reconnaître les liaisons mécaniques d’un mécanisme.</p>' }));
  ecrire('Reseau-Qcm/index.html', page({ titre: 'QCM — Les liaisons d’un réseau', corps: '<p>Questions sur les liaisons filaires et sans fil d’un réseau local.</p>' }));
  return source;
}

const CONFIG = {
  format: 1,
  proprietaire: 'S-Kajzar',
  publics_par_defaut: ['si', 'sti2d'],
  depots: {
    'Levier-Simple': { theme: 'mecanique', publics: ['si', 'sti2d', 'bts-ms', 'bac-pro-mspc'] },
    'Mecanique-Pages': { theme: 'mecanique' },
    'Gros-Module': { theme: 'mecanique' },
    'Avec-Tiers': { theme: 'mecanique' },
    Etiquettes: { theme: 'mecanique' },
    'Pages-Meta': { theme: 'mecanique' },
    'Liaisons-Meca': { theme: 'mecanique' },
    'Reseau-Qcm': { theme: 'numerique' },
    // Ancien catalogue : ses métadonnées font foi.
    Catalogue: {},
  },
  ecartes: { 'Vieille-Vitrine': 'ancienne vitrine' },
};

let SOURCE;
test.beforeAll(() => {
  SOURCE = anciensDepots();
  // Dépôt au nom réservé (« catalogue » est une page du site).
  fs.mkdirSync(path.join(SOURCE, 'Catalogue'), { recursive: true });
  fs.writeFileSync(path.join(SOURCE, 'Catalogue', 'index.html'), page({ titre: 'Catalogue de pièces',
    corps: '<p>Lire un catalogue de roulements pour choisir une référence.</p>' }));
});
test.afterAll(() => { if (SOURCE) fs.rmSync(SOURCE, { recursive: true, force: true }); });

function avecSite(config, verifier) {
  const racine = depotFactice((ecrire) => ecrire('outils/reprise.json', config));
  try {
    return verifier(racine);
  } finally {
    fs.rmSync(racine, { recursive: true, force: true });
  }
}
const reprendre = (racine, ...depots) => spawnSync('python3', [path.join(CODE, 'outils', 'reprendre.py'), '--racine', racine,
  '--source', SOURCE, ...depots], { encoding: 'utf8' });
const lire = (racine, rel) => fs.readFileSync(path.join(racine, rel), 'utf8');
const lireJSON = (racine, rel) => JSON.parse(lire(racine, rel));
const existe = (racine, rel) => fs.existsSync(path.join(racine, rel));
const etatSite = (racine) => lireJSON(racine, '_site/admin/etat.json');

test('page simple : collection, contenu repris copié octet pour octet, métadonnées lues dans la page', () => avecSite(CONFIG, (racine) => {
  const r = reprendre(racine, 'Levier-Simple');
  expect(r.status, r.stderr).toBe(0);
  expect(fs.readFileSync(path.join(racine, 'contenus/levier-simple/levier-simple/index.html')))
    .toEqual(fs.readFileSync(path.join(SOURCE, 'Levier-Simple/index.html')));
  expect(existe(racine, 'contenus/levier-simple/levier-simple/README.md')).toBe(false);
  expect(lireJSON(racine, 'contenus/levier-simple/collection.json')).toMatchObject({
    titre: 'Équilibre d’un levier', theme: 'mecanique', publics: ['si', 'sti2d', 'bts-ms', 'bac-pro-mspc'],
    ordre: ['levier-simple'], pages_d_origine: { 'index.html': 'levier-simple' },
  });
  const fiche = lireJSON(racine, 'contenus/levier-simple/levier-simple/contenu.json');
  expect(fiche).toMatchObject({
    id: 'levier-simple', titre: 'Équilibre d’un levier', type: 'exercice', mode: 'repris', statut: 'relu',
    source: 'S-Kajzar/Levier-Simple : index.html',
    description: 'Calculer l’effort sur un levier en statique, avec le principe fondamental de la statique.',
  });
  // Une seule page : la collection reprend sa description.
  expect(lireJSON(racine, 'contenus/levier-simple/collection.json').description).toBe(fiche.description);
  // Notions rapprochées par le titre et la description (catalogue/notions.json) ; pas d'image (bandeau).
  expect(fiche.image).toBeUndefined();
  const c = construire(racine);
  expect(c.status, c.stderr).toBe(0);
  expect(etatSite(racine).publiees).toContain('levier-simple/levier-simple/');
  // Le fichier publié est l'original, plus l'enveloppe.
  expect(lire(racine, '_site/levier-simple/levier-simple/index.html')).toContain('<!-- début de l’enveloppe industrie.education -->');
}));

test('pages multiples : ressources à côté de chaque page, pages de correspondance des anciens noms, liens cassés listés', () => avecSite(CONFIG, (racine) => {
  const r = reprendre(racine, 'Mecanique-Pages');
  expect(r.status, r.stderr).toBe(0);
  const base = 'contenus/mecanique-pages';
  // Le menu (index.html) n'est pas un contenu : la page de la collection le remplace.
  expect(fs.readdirSync(path.join(racine, base)).sort()).toEqual(['collection.json', 'cours-moment', 'exo-cle']);
  for (const id of ['cours-moment', 'exo-cle']) {
    // Ressources recopiées avec leur chemin relatif d'origine, y compris l'image chargée par la feuille CSS.
    for (const rel of ['css/style.css', 'img/logo.png', 'img/fond.png']) expect(existe(racine, `${base}/${id}/${rel}`), `${id}/${rel}`).toBe(true);
    expect(existe(racine, `${base}/${id}/img/inutile.png`)).toBe(false);
  }
  expect(lireJSON(racine, `${base}/cours-moment/contenu.json`).type).toBe('cours');
  expect(lireJSON(racine, `${base}/collection.json`).pages_d_origine).toEqual({
    'cours-moment.html': 'cours-moment', 'exo-cle.html': 'exo-cle', 'index.html': '',
  });
  expect(lire(racine, 'outils/rapport-reprise.md')).toContain('Liens internes encore cassés (page absente du dépôt) : cours-moment.html → disparue.html');
  const c = construire(racine);
  expect(c.status, c.stderr).toBe(0);
  // exo-cle.html, cité par le cours, mène à la nouvelle adresse ; index.html est le cours lui-même, laissé tel quel.
  const correspondance = lire(racine, '_site/mecanique-pages/cours-moment/exo-cle.html');
  expect(correspondance).toContain('<html lang="fr" data-correspondance>');
  expect(correspondance).toContain('<meta name="robots" content="noindex, nofollow">');
  expect(correspondance).toContain('<meta http-equiv="refresh" content="0; url=../../mecanique-pages/exo-cle/">');
  expect(lire(racine, '_site/mecanique-pages/cours-moment/index.html')).toContain('Moment d’une force');
  expect(existe(racine, '_site/mecanique-pages/cours-moment/img/fond.png')).toBe(true);
  expect(lire(racine, '_site/mecanique-pages/exo-cle/cours-moment.html')).toContain('url=../../mecanique-pages/cours-moment/');
  // Les pages de correspondance sont hors du sitemap.
  expect(lire(racine, '_site/sitemap.xml')).not.toContain('exo-cle.html');
}));

test('gros dépôt : page copiée une fois dans module/, une fiche par ?ex=, une page propre par exercice', () => avecSite(CONFIG, (racine) => {
  const r = reprendre(racine, 'Gros-Module');
  expect(r.status, r.stderr).toBe(0);
  const base = 'contenus/gros-module';
  expect(fs.readdirSync(path.join(racine, base)).sort())
    .toEqual(['cisaillement-n2', 'collection.json', 'cours-traction', 'etude-pont', 'module', 'traction-n1']);
  expect(fs.readFileSync(path.join(racine, base, 'module/index.html'))).toEqual(fs.readFileSync(path.join(SOURCE, 'Gros-Module/index.html')));
  expect(lireJSON(racine, `${base}/module/contenu.json`)).toMatchObject({ id: 'module', module: true, mode: 'repris',
    titre: 'Résistance des matériaux', source: 'S-Kajzar/Gros-Module : index.html',
    description: 'Résistance des matériaux : tout le module en une seule page (1 cours, 2 exercices et 1 étude de cas).' });
  // La collection prend la description lue dans la page du module.
  expect(lireJSON(racine, `${base}/collection.json`).description).toBe('Le module de résistance des matériaux, avec ses cours et ses exercices.');
  // Une fiche par carte : titre, rubrique (type), mots-clés, niveau (-n1), sans fichier à elle.
  const exo = lireJSON(racine, `${base}/traction-n1/contenu.json`);
  expect(exo).toMatchObject({ id: 'traction-n1', ex: 'traction-n1', titre: 'Câble de grue', type: 'exercice', niveau: 1,
    mots_cles: ['Câble', 'Section'], source: 'S-Kajzar/Gros-Module : index.html?ex=traction-n1', statut: 'relu' });
  expect(existe(racine, `${base}/traction-n1/index.html`)).toBe(false);
  expect(lireJSON(racine, `${base}/cours-traction/contenu.json`).type).toBe('cours');
  expect(lireJSON(racine, `${base}/etude-pont/contenu.json`).type).toBe('etude');
  expect(lireJSON(racine, `${base}/collection.json`).ordre).toEqual(['cours-traction', 'traction-n1', 'cisaillement-n2', 'etude-pont']);
  const c = construire(racine);
  expect(c.status, c.stderr).toBe(0);
  const etat = etatSite(racine);
  // La page du module est publiée (sans carte) ; 14/12/2026 : chaque exercice a sa page (copie du module qui l'ouvre),
  // avec canonical et entrée au sitemap ; l'ancienne adresse ?ex= y renvoie.
  expect(etat.publiees.filter((p) => p.startsWith('gros-module/')).sort()).toEqual(['gros-module/cisaillement-n2/',
    'gros-module/cours-traction/', 'gros-module/etude-pont/', 'gros-module/module/', 'gros-module/traction-n1/']);
  expect(existe(racine, '_site/gros-module/module/index.html')).toBe(true);
  const exercice = lire(racine, '_site/gros-module/traction-n1/index.html');
  expect(exercice).toMatch(/<link rel="canonical" href="[^"]*\/gros-module\/traction-n1\/">/);
  expect(exercice).toContain('?ex="+encodeURIComponent(s)');
  expect(lire(racine, '_site/gros-module/module/index.html')).toContain('"traction-n1":"gros-module/traction-n1/"');
  expect(lire(racine, '_site/sitemap.xml')).toContain('/gros-module/traction-n1/</loc>');
  expect(lire(racine, '_site/sitemap.xml')).not.toContain('/gros-module/module/</loc>');
  const collection = lire(racine, '_site/gros-module/index.html');
  expect(collection).toContain('href="../gros-module/traction-n1/"');
  expect(collection).not.toMatch(/href="[^"]*gros-module\/module\//);
  expect(lire(racine, '_site/catalogue/index.html')).toContain('gros-module/etude-pont/');
  // Un second gros dépôt : sa page « module » est publiée aussi (l'identifiant « module » se répète d'une collection à
  // l'autre) ; un identifiant ?ex= déjà pris ailleurs (« cours-traction ») reçoit le nom de sa collection.
  expect(reprendre(racine, 'Etiquettes').status).toBe(0);
  expect(existe(racine, 'contenus/etiquettes/etiquettes-cours-traction/contenu.json')).toBe(true);
  expect(construire(racine).status).toBe(0);
  expect(etatSite(racine).publiees).toEqual(expect.arrayContaining(['gros-module/module/', 'etiquettes/module/']));
  expect(etatSite(racine).a_corriger.fiches_retenues).toEqual([]);
}));

test('gros dépôt sans page de module publiée : ses exercices sont retenus, pas de carte vers une page absente', () => avecSite(CONFIG, (racine) => {
  expect(reprendre(racine, 'Gros-Module').status).toBe(0);
  const fiche = path.join(racine, 'contenus/gros-module/module/contenu.json');
  fs.writeFileSync(fiche, JSON.stringify({ ...JSON.parse(fs.readFileSync(fiche, 'utf8')), statut: 'brouillon' }, null, 2));
  const c = construire(racine);
  expect(c.status, c.stderr).toBe(0);
  const etat = etatSite(racine);
  expect(etat.publiees.filter((p) => p.startsWith('gros-module/'))).toEqual([]);
  const retenues = etat.a_corriger.fiches_retenues.filter((f) => f.fiche.startsWith('contenus/gros-module/'));
  expect(retenues).toHaveLength(4);
  expect(retenues[0].erreurs[0].message).toContain('La page du module (contenus/gros-module/module/) n\'est pas publiée');
}));

test('ressource d’un autre site : listée dans le rapport, contenu retenu, le reste publié', () => avecSite(CONFIG, (racine) => {
  const r = reprendre(racine, 'Avec-Tiers');
  expect(r.status, r.stderr).toBe(0);
  const rapport = lire(racine, 'outils/rapport-reprise.md');
  expect(rapport).toContain('**Ressources d\'un autre site** (contenu retenu) : contenus/avec-tiers/graphe/index.html : https://cdn.exemple.test/graphe.min.js');
  expect(rapport).toContain('**Retenus par les contrôles**');
  const c = construire(racine);
  expect(c.status, c.stderr).toBe(0);
  const etat = etatSite(racine);
  expect(etat.a_corriger.fiches_retenues.map((f) => f.fiche)).toEqual(['contenus/avec-tiers/graphe/contenu.json']);
  expect(etat.publiees).toEqual(expect.arrayContaining(['avec-tiers/propre/']));
  expect(etat.publiees).not.toContain('avec-tiers/graphe/');
  // La page de correspondance vers le contenu retenu mène à la page de la collection.
  expect(lire(racine, '_site/avec-tiers/propre/graphe.html')).toContain('url=../../avec-tiers/"');
}));

test('relance : rien n’est dupliqué ; un champ modifié depuis le back-office, un fichier remplacé, une fiche supprimée sont respectés', () => avecSite(CONFIG, (racine) => {
  expect(reprendre(racine, 'Mecanique-Pages', 'Gros-Module').status).toBe(0);
  const instantane = () => fs.readdirSync(path.join(racine, 'contenus'), { recursive: true }).sort()
    .map((f) => [f, fs.statSync(path.join(racine, 'contenus', f)).isFile() ? fs.readFileSync(path.join(racine, 'contenus', f), 'utf8') : '']);
  const avant = instantane();
  const r2 = reprendre(racine, 'Mecanique-Pages', 'Gros-Module');
  expect(r2.status, r2.stderr).toBe(0);
  expect(instantane()).toEqual(avant);
  // Quatre exercices et la page du module : tous mis à jour, aucun créé.
  expect(r2.stdout).toContain('Gros-Module → contenus/gros-module/ : 0 créée(s), 5 mise(s) à jour');

  // Back-office : description, statut et notions modifiés ; image ajoutée ; nouvelle version validée (index.html
  // remplacé) ; une fiche supprimée.
  const chemin = path.join(racine, 'contenus/mecanique-pages/cours-moment/contenu.json');
  const fiche = JSON.parse(fs.readFileSync(chemin, 'utf8'));
  fs.writeFileSync(chemin, JSON.stringify({ ...fiche, description: 'Ma description, réécrite dans le back-office.',
    statut: 'brouillon', notions: ['dynamique'], image: { fichier: '/medias/cartes/moment.jpg', risque_accepte: true } }, null, 2));
  fs.writeFileSync(path.join(racine, 'contenus/mecanique-pages/exo-cle/index.html'), page({ titre: 'Clé de serrage, version 2' }));
  fs.rmSync(path.join(racine, 'contenus/gros-module/etude-pont'), { recursive: true });
  // L'ancien dépôt évolue : le cours change de titre.
  const original = fs.readFileSync(path.join(SOURCE, 'Mecanique-Pages/cours-moment.html'), 'utf8');
  fs.writeFileSync(path.join(SOURCE, 'Mecanique-Pages/cours-moment.html'), original.replaceAll('Moment d’une force', 'Moment d’une force (révisé)'));
  try {
    const r3 = reprendre(racine, 'Mecanique-Pages', 'Gros-Module');
    expect(r3.status, r3.stderr).toBe(0);
  } finally {
    fs.writeFileSync(path.join(SOURCE, 'Mecanique-Pages/cours-moment.html'), original);
  }
  const apres = JSON.parse(fs.readFileSync(chemin, 'utf8'));
  expect(apres).toMatchObject({ description: 'Ma description, réécrite dans le back-office.', statut: 'brouillon',
    notions: ['dynamique'], image: { fichier: '/medias/cartes/moment.jpg', risque_accepte: true } });
  // Champ non modifié : mis à jour ; fichier non remplacé : recopié.
  expect(apres.titre).toBe('Moment d’une force (révisé)');
  expect(lire(racine, 'contenus/mecanique-pages/cours-moment/index.html')).toContain('Moment d’une force (révisé)');
  expect(lire(racine, 'contenus/mecanique-pages/exo-cle/index.html')).toContain('Clé de serrage, version 2');
  expect(existe(racine, 'contenus/gros-module/etude-pont')).toBe(false);
  const rapport = lire(racine, 'outils/rapport-reprise.md');
  expect(rapport).toContain('`cours-moment` : champs modifiés depuis la reprise, gardés : description, notions, statut.');
  expect(rapport).toContain('`contenus/mecanique-pages/exo-cle/index.html` : fichier différent de l\'ancien dépôt, gardé');
  expect(rapport).toContain('Supprimées depuis le back-office, non recréées : `etude-pont`.');
}));

test('ancien catalogue : ses métadonnées font foi ; nom réservé évité ; dépôt écarté refusé', () => avecSite({
  ...CONFIG,
  depots: { ...CONFIG.depots, Catalogue: { theme: 'mecanique', titre: 'Roulements', contenus: [{ fichier: 'index.html', id: 'choix-roulement',
    titre: 'Choisir un roulement', type: 'activite', niveau: 2, mots_cles: ['Roulements', 'Statique'], description: '' }] } },
}, (racine) => {
  const r = reprendre(racine, 'Catalogue');
  expect(r.status, r.stderr).toBe(0);
  // « catalogue » est une page du site : la collection prend un autre nom.
  const fiche = lireJSON(racine, 'contenus/catalogue-cours/choix-roulement/contenu.json');
  expect(fiche).toMatchObject({ titre: 'Choisir un roulement', type: 'activite', niveau: 2, mots_cles: ['Roulements', 'Statique'],
    description: 'Lire un catalogue de roulements pour choisir une référence.' });
  // Notions rapprochées par les mots-clés ; aucune notion créée.
  expect(fiche.notions).toEqual(expect.arrayContaining(['roulements', 'statique']));
  expect(lire(racine, 'catalogue/notions.json')).toBe(fs.readFileSync(path.join(CODE, 'tests/donnees/depot-admin/catalogue/notions.json'), 'utf8'));
  expect(lireJSON(racine, 'contenus/catalogue-cours/collection.json').titre).toBe('Roulements');
  const ecarte = reprendre(racine, 'Vieille-Vitrine');
  expect(ecarte.status).not.toBe(0);
  expect(ecarte.stderr).toContain('Dépôt « Vieille-Vitrine » écarté : ancienne vitrine.');
}));

test('cartes étiquetées : type et niveau lus sur la carte, titres en double distingués ; description de page ; page en cours d’édition en brouillon', () => avecSite(CONFIG, (racine) => {
  const r = reprendre(racine, 'Etiquettes', 'Pages-Meta');
  expect(r.status, r.stderr).toBe(0);
  const fiche = (rel) => lireJSON(racine, `contenus/${rel}/contenu.json`);
  expect(fiche('etiquettes/cours-traction')).toMatchObject({ titre: 'Traction (cours 1)', type: 'cours' });
  // « Graphique » n'est pas un niveau ; « Niveau 2 » en est un.
  expect(fiche('etiquettes/cours-traction').niveau).toBeUndefined();
  expect(fiche('etiquettes/exo-traction')).toMatchObject({ titre: 'Traction (exercice 2.3)', type: 'exercice', niveau: 2 });
  expect(fiche('etiquettes/qcm-rdm')).toMatchObject({ titre: 'Questions de cours', type: 'qcm' });
  expect(fiche('etiquettes/poste').type).toBe('activite');
  expect(lireJSON(racine, 'contenus/etiquettes/collection.json').titre).toBe('Module étiqueté');
  // Meta description d'abord, jamais un fil d'Ariane ; page d'attente : brouillon, signalée dans le rapport.
  expect(fiche('pages-meta/cours-a').description).toBe('Description de la balise meta, écrite pour les moteurs de recherche.');
  expect(fiche('pages-meta/cours-b')).toMatchObject({ statut: 'brouillon', description: 'Cours interactif : Cours B.' });
  expect(fiche('pages-meta/cours-a').statut).toBe('relu');
  expect(lire(racine, 'outils/rapport-reprise.md')).toContain('En brouillon : cours-b : page « en cours d\'édition » dans l\'ancien dépôt.');
}));

test('page seule : type et titre lus sans le préfixe « QCM — » ; une notion d’un autre thème n’est pas rapprochée', () => avecSite(CONFIG, (racine) => {
  const r = reprendre(racine, 'Liaisons-Meca', 'Reseau-Qcm');
  expect(r.status, r.stderr).toBe(0);
  expect(lireJSON(racine, 'contenus/liaisons-meca/liaisons-meca/contenu.json').notions).toEqual(['liaisons']);
  const qcm = lireJSON(racine, 'contenus/reseau-qcm/reseau-qcm/contenu.json');
  expect(qcm).toMatchObject({ titre: 'Les liaisons d’un réseau', type: 'qcm' });
  expect(qcm.notions || []).toEqual([]);
  expect(lire(racine, 'outils/rapport-reprise.md')).toContain('Notions non rapprochées (elles servent dans un autre thème) : reseau-qcm : liaisons.');
}));
