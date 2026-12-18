// Lot 3a : familles de collections, sur des dépôts factices (jamais le contenu réel).
//   - M1 : catalogue/themes.json → « familles » ; collection inconnue, rangée dans deux familles, identifiant réservé :
//     construction arrêtée, avec la correction à faire ; famille surchargée dans contenu.json (inconnue : signalée) ;
//   - M2 : page d'un thème de plus de 15 contenus publiés : une tuile par famille (nom, nombre, répartition, trois
//     titres), « Autres », aucune carte de contenu, moins de 300 Ko, lisible sans JavaScript ; un thème plus petit
//     garde la page en liste ;
//   - M3 : page /<thème>/<famille>/ : fil d'Ariane, cours, formulaires, exercices et activités par niveau, QCM, études ;
//     dans le sitemap, titre et description uniques ; une famille d'une seule collection n'a pas de page ;
//   - M4 : filtre Famille du catalogue (?theme=mecanique&famille=…), seulement pour un thème présenté par familles ;
//   - M5 : page de module : publiée, hors du sitemap, sans carte, non comptée ; ses exercices ont leur page (14/12/2026) ;
//   - M6 : anciennes adresses d'un contenu : pages de correspondance noindex vers lui, hors du sitemap ;
//   - S1 : même ordre sur la page d'une collection ; S2 : nombre de familles et de contenus sur l'accueil.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { test, expect } = require('@playwright/test');
const { site, depotFactice, construire, servirSite, lireEssai } = require('./outils');

// Thème « mecanique » du dépôt d'essai : 19 contenus publiés (plus la page du module delta, sans carte ni compte), en
// trois familles et « Autres ». « energie » : une famille déclarée, mais 2 contenus seulement (sous le seuil de 15).
const FAMILLES_MECANIQUE = [
  { id: 'fam-ab', nom: 'Famille AB', collections: ['alpha', 'beta'] },
  { id: 'fam-essai', nom: 'Famille Essai', collections: ['essai'], ordre: 1 },
  { id: 'fam-delta', nom: 'Famille Delta', collections: ['delta'] },
];

function ecrireContenu(ecrire, collection, id, autres = {}) {
  ecrire(`contenus/${collection}/${id}/contenu.json`, {
    id, titre: `Titre ${id}`, type: 'exercice', description: 'Contenu factice pour les tests des familles.', mode: 'natif', ...autres,
  });
  if (!autres.ex && !autres.ancre) ecrire(`contenus/${collection}/${id}/index.html`, `<p>Contenu ${id}.</p>\n`);
}

function depotFamilles(modifier) {
  return depotFactice((ecrire) => {
    const themes = lireEssai('catalogue/themes.json').map((t) => {
      if (t.id === 'mecanique') return { ...t, familles: FAMILLES_MECANIQUE };
      if (t.id === 'energie') return { ...t, familles: [{ id: 'fam-epsilon', nom: 'Famille Epsilon', collections: ['epsilon'] }] };
      return t;
    });
    ecrire('catalogue/themes.json', themes);
    const collection = (id, theme = 'mecanique') => ecrire(`contenus/${id}/collection.json`, {
      titre: `Collection ${id}`, theme, publics: ['si'], description: `Collection factice ${id} pour les tests.`,
    });
    // alpha : un contenu de chaque type, exercices et activités de niveaux mêlés (ordre attendu : voir ORDRE_ALPHA).
    collection('alpha');
    ecrireContenu(ecrire, 'alpha', 'a-etude', { type: 'etude', niveau: 1 });
    ecrireContenu(ecrire, 'alpha', 'a-qcm', { type: 'qcm', niveau: 1 });
    ecrireContenu(ecrire, 'alpha', 'a-ex3', { type: 'exercice', niveau: 3 });
    ecrireContenu(ecrire, 'alpha', 'a-act1', { type: 'activite', niveau: 1 });
    ecrireContenu(ecrire, 'alpha', 'a-ex2', { type: 'exercice', niveau: 2 });
    ecrireContenu(ecrire, 'alpha', 'a-form', { type: 'formulaire' });
    ecrireContenu(ecrire, 'alpha', 'a-cours', { type: 'cours', niveau: 2 });
    // beta : cinq exercices ; b5 passe dans « Autres » (surcharge).
    collection('beta');
    for (const [i, niveau] of [[1, 3], [2, 1], [4, 1]]) ecrireContenu(ecrire, 'beta', `b${i}`, { niveau });
    ecrireContenu(ecrire, 'beta', 'b3', { niveau: 2, partie: 'Partie Z' }); // sous-partie des exercices
    ecrireContenu(ecrire, 'beta', 'b5', { niveau: 1, famille: 'autres' });
    // gamma : sans famille (« Autres ») ; g2 demande une famille inconnue (signalée, ignorée).
    collection('gamma');
    ecrireContenu(ecrire, 'gamma', 'g1', { niveau: 1 });
    ecrireContenu(ecrire, 'gamma', 'g2', { niveau: 2, famille: 'inconnue' });
    // delta : gros dépôt repris à une page (module, lot 1-A) et deux exercices ?ex=.
    collection('delta');
    ecrire('contenus/delta/module/contenu.json', { id: 'module', titre: 'Module delta', type: 'exercice', mode: 'repris', module: true,
      description: 'Page unique du module delta, pour les tests.' });
    ecrire('contenus/delta/module/index.html', '<!DOCTYPE html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n'
      + '<title>Module delta</title>\n</head>\n<body>\n<h1>Module delta</h1>\n<p>Exercices du module.</p>\n</body>\n</html>\n');
    ecrireContenu(ecrire, 'delta', 'd-ex1', { ex: '1', niveau: 1 });
    ecrireContenu(ecrire, 'delta', 'd-ex2', { ex: '2', niveau: 2 });
    // epsilon (énergie) : 2 contenus, sous le seuil : pas de familles affichées.
    collection('epsilon', 'energie');
    ecrireContenu(ecrire, 'epsilon', 'e1', { niveau: 1 });
    ecrireContenu(ecrire, 'epsilon', 'e2', { niveau: 1, anciennes_adresses: ['vieille-collection/vieux-contenu', 'alpha/a-cours'] });
    if (modifier) modifier(ecrire);
  });
}

// Ordre attendu dans alpha et dans la famille AB : cours, formulaire, exercices et activités par niveau, QCM, étude.
// 11/12/2026 : exercices, puis « Entraînement » (activités et QCM), puis études.
const ORDRE_ALPHA = ['a-cours', 'a-form', 'a-ex2', 'a-ex3', 'a-act1', 'a-qcm', 'a-etude'];

const lire = (racine, chemin) => fs.readFileSync(path.join(racine, '_site', chemin, 'index.html'), 'utf8');
const lireEtat = (racine) => JSON.parse(fs.readFileSync(path.join(racine, '_site', 'admin', 'etat.json'), 'utf8'));

test.describe('site factice à familles', () => {
  let racine;
  let serveur;
  test.beforeAll(async ({}, infos) => {
    racine = depotFamilles();
    const r = construire(racine);
    expect(r.status, r.stderr).toBe(0);
    serveur = await servirSite(path.join(racine, '_site'), 4700 + infos.workerIndex);
  });
  test.afterAll(() => {
    if (serveur) serveur.arreter();
    if (racine) fs.rmSync(racine, { recursive: true, force: true });
  });

  test('M2 : page du thème à tuiles, « Autres », aucune carte de contenu, moins de 300 Ko', async ({ page }) => {
    await page.goto(`${serveur.adresse}mecanique/`);
    await expect(page.locator('h1')).toHaveText('Mécanique et conception');
    await expect(page.locator('.page-titre p')).toContainText('3 familles · 19 contenus');
    // Aucune carte de contenu : seulement des tuiles.
    await expect(page.locator('main a.carte')).toHaveCount(0);
    const tuiles = page.locator('.tuile');
    // Famille Essai d'abord (ordre 1), puis les autres dans l'ordre du fichier, puis « Autres ».
    await expect(tuiles.locator('h2')).toHaveText(['Famille Essai', 'Famille AB', 'Famille Delta', 'Autres']);
    const ab = tuiles.filter({ hasText: 'Famille AB' });
    await expect(ab.locator('.tuile-compte')).toHaveText('11 contenus · 1 cours · 1 formulaire · 6 exercices · 1 activité · 1 QCM · 1 étude de cas');
    await expect(ab.locator('.tuile-exemples li')).toHaveText(['Titre a-cours', 'Titre a-form', 'Titre a-act1']);
    await expect(ab.locator('.carte-bandeau')).toBeVisible(); // pas d'illustration : bandeau typographique
    // Liens : page de famille, ou page de la collection pour une famille d'une seule collection.
    const liens = await tuiles.locator('a.tuile-lien').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    expect(liens).toEqual(['../essai/', '../mecanique/fam-ab/', '../delta/', '../mecanique/autres/']);
    // Toute la tuile est cliquable (le lien du nom la couvre).
    const boite = await ab.locator('.tuile-exemples li').first().boundingBox();
    await page.mouse.click(boite.x + boite.width / 2, boite.y + boite.height / 2);
    await expect(page).toHaveURL(/\/mecanique\/fam-ab\/$/);
    const poids = fs.statSync(path.join(racine, '_site', 'mecanique', 'index.html')).size;
    expect(poids).toBeLessThan(300 * 1024);
  });

  test('M2 : sans JavaScript, les tuiles s’affichent ; un petit thème a aussi ses tuiles', async ({ browser }) => {
    const contexte = await browser.newContext({ javaScriptEnabled: false });
    const page = await contexte.newPage();
    await page.goto(`${serveur.adresse}mecanique/`);
    await expect(page.locator('.tuile')).toHaveCount(4);
    await expect(page.locator('.tuile').first()).toBeVisible();
    // Énergie : une famille déclarée et 2 contenus seulement : tuiles quand même (plus de seuil, 11/12/2026).
    await page.goto(`${serveur.adresse}energie/`);
    await expect(page.locator('.tuile')).toHaveCount(1);
    await expect(page.locator('main a.carte')).toHaveCount(0);
    await contexte.close();
  });

  test('M3 et S1 : page de famille (fil d’Ariane, sections, ordre), page de collection dans le même ordre', async ({ page }) => {
    await page.goto(`${serveur.adresse}mecanique/fam-ab/`);
    await expect(page.locator('h1')).toHaveText('Famille AB');
    await expect(page.locator('.fil-ariane a')).toHaveText(['Mécanique']);
    await expect(page.locator('.fil-ariane a')).toHaveAttribute('href', '../../mecanique/');
    await expect(page.locator('.fil-ariane [aria-current="page"]')).toHaveText('Famille AB');
    await expect(page.locator('.groupe-tete h2')).toHaveText(['Cours', 'Formulaire', 'Exercices', 'Études de cas']);
    // Exercices : d'abord les sous-parties nommées (« partie »), puis les autres, puis « Entraînement » (activités, QCM).
    await expect(page.locator('.groupe-partie')).toHaveText(['Partie Z', 'Entraînement']);
    const titres = await page.locator('.carte-titre').allTextContents();
    // Par niveau, alpha puis beta à niveau égal ; b5 est dans « Autres ». Pas de numérotation.
    expect(titres).toEqual(['Titre a-cours', 'Titre a-form', 'Titre b3', 'Titre b2', 'Titre b4', 'Titre a-ex2',
      'Titre a-ex3', 'Titre b1', 'Titre a-act1', 'Titre a-qcm', 'Titre a-etude']);
    await expect(page.locator('.carte-num')).toHaveCount(0);
    // S1 : page de la collection alpha.
    await page.goto(`${serveur.adresse}alpha/`);
    expect(await page.locator('.carte-titre').allTextContents()).toEqual(ORDRE_ALPHA.map((id) => `Titre ${id}`));
    // « Autres » : gamma (sans famille, g2 malgré sa famille inconnue) et b5 (surcharge « autres »).
    await page.goto(`${serveur.adresse}mecanique/autres/`);
    expect(await page.locator('.carte-titre').allTextContents()).toEqual(['Titre b5', 'Titre g1', 'Titre g2']);
  });

  test('M3 : pages de famille dans le sitemap, titres et descriptions uniques ; famille inconnue signalée', () => {
    const sitemap = fs.readFileSync(path.join(racine, '_site', 'sitemap.xml'), 'utf8');
    for (const chemin of ['mecanique/fam-ab/', 'mecanique/autres/']) expect(sitemap).toContain(`${site.base}${chemin}<`);
    // Famille d'une seule collection : pas de page.
    for (const absente of ['mecanique/fam-essai/', 'mecanique/fam-delta/']) {
      expect(fs.existsSync(path.join(racine, '_site', absente))).toBe(false);
    }
    expect(lireEtat(racine).pages_de_famille).toEqual(['mecanique/fam-ab/', 'mecanique/autres/']);
    // Titre et description d'une page de famille : ceux d'aucune autre page du sitemap.
    const pages = [...sitemap.matchAll(/<loc>[^<]*industrie-education\/([^<]*)<\/loc>/g)].map((m) => m[1]);
    const tete = (chemin) => {
      const html = lire(racine, chemin);
      return [html.match(/<title>([^<]*)<\/title>/)[1], html.match(/<meta name="description" content="([^"]*)">/)[1]];
    };
    for (const famille of ['mecanique/fam-ab/', 'mecanique/autres/']) {
      const [titre, description] = tete(famille);
      for (const autre of pages.filter((c) => c !== famille)) {
        const [t, d] = tete(autre);
        expect(t, `${autre} : même titre que ${famille}`).not.toBe(titre);
        expect(d, `${autre} : même description que ${famille}`).not.toBe(description);
      }
    }
    const avertissements = lireEtat(racine).a_corriger.a_completer.find((s) => s.fiche === 'contenus/gamma/g2/contenu.json');
    expect(avertissements.avertissements.map((a) => a.message).join('\n')).toContain('Famille inconnue « inconnue »');
  });

  test('M5 : page de module publiée, hors du sitemap, sans carte ni compte ; ?ex= renvoie à la page de l’exercice', async ({ page }) => {
    const sitemap = fs.readFileSync(path.join(racine, '_site', 'sitemap.xml'), 'utf8');
    expect(fs.existsSync(path.join(racine, '_site', 'delta', 'module', 'index.html'))).toBe(true);
    expect(sitemap).not.toContain('/delta/module/');
    await page.goto(`${serveur.adresse}delta/`);
    await expect(page.locator('.page-titre p').last()).toContainText('· 2 contenus');
    expect(await page.locator('main a.carte').evaluateAll((as) => as.map((a) => a.getAttribute('href'))))
      .toEqual(['../delta/d-ex1/', '../delta/d-ex2/']);
    expect(sitemap).toContain('/delta/d-ex2/</loc>');
    await page.goto(`${serveur.adresse}delta/module/?ex=2`);
    await expect(page).toHaveURL(/\/delta\/d-ex2\/\?ex=2$/);
    await expect(page.locator('h1')).toHaveText('Module delta');
  });

  test('M4 : filtre Famille du catalogue, dépendant du thème choisi', async ({ page }) => {
    await page.goto(`${serveur.adresse}catalogue/?theme=mecanique&famille=fam-ab`);
    const bloc = page.locator('[data-bloc="famille"]');
    await expect(bloc).toBeVisible();
    await expect(page.locator('[data-compteur] b')).toHaveText('11');
    await expect(bloc.locator('button:visible [data-libelle]'))
      .toHaveText(['Toutes les familles', 'Famille Essai', 'Famille AB', 'Famille Delta', 'Autres']);
    await expect(bloc.locator('button[data-valeur="fam-ab"]')).toHaveAttribute('aria-pressed', 'true');
    // Une autre famille, puis « Autres ».
    await bloc.locator('button[data-valeur="autres"]').click();
    await expect(page).toHaveURL(/\?theme=mecanique&famille=autres$/);
    await expect(page.locator('[data-compteur] b')).toHaveText('3');
    // Changer de thème retire la famille ; Énergie (2 contenus) est aussi présenté par familles (plus de seuil).
    await page.locator('button[data-filtre="theme"][data-valeur="energie"]').click();
    await expect(page).toHaveURL(/\?theme=energie$/);
    await expect(bloc.locator('button:visible [data-libelle]')).toHaveText(['Toutes les familles', 'Famille Epsilon']);
    // Une famille sans son thème, ou d'un autre thème, est ignorée.
    await page.goto(`${serveur.adresse}catalogue/?famille=fam-ab`);
    await expect(bloc).toBeHidden();
    await expect(page.locator('[data-compteur] b')).toHaveText('21');
    await page.goto(`${serveur.adresse}catalogue/?theme=energie&famille=fam-ab`);
    await expect(page.locator('[data-compteur] b')).toHaveText('2');
  });

  test('M6 : anciennes adresses redirigées vers le contenu, hors du sitemap ; adresse encore publiée signalée', async ({ page }) => {
    const sitemap = fs.readFileSync(path.join(racine, '_site', 'sitemap.xml'), 'utf8');
    const html = lire(racine, 'vieille-collection/vieux-contenu/');
    expect(html).toMatch(/<html lang="fr" data-correspondance>/);
    expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(sitemap).not.toContain('vieille-collection');
    await page.goto(`${serveur.adresse}vieille-collection/vieux-contenu/`);
    await expect(page).toHaveURL(/\/epsilon\/e2\/$/);
    // alpha/a-cours est publiée : elle n'est pas remplacée, l'adresse est signalée.
    expect(lire(racine, 'alpha/a-cours/')).not.toContain('data-correspondance');
    const autres = lireEtat(racine).a_corriger.autres.map((a) => a.message).join('\n');
    expect(autres).toContain('Ancienne adresse « alpha/a-cours/ »');
  });

  // Accueil immersif (11/12/2026) : la vignette du thème mène à sa page, qui présente les familles.
  test('S2 : la vignette d’accueil d’un thème présenté par familles mène à sa page', () => {
    const accueil = lire(racine, '');
    expect(accueil).toMatch(/<a class="vignette" href="\.\/mecanique\/">/);
  });
});

test.describe('M1 : familles invalides, construction arrêtée avec la correction', () => {
  for (const [cas, familles, attendu] of [
    ['collection inconnue', [{ id: 'f', nom: 'F', collections: ['essai', 'nulle-part'] }],
      'Collection inconnue « nulle-part » dans la famille « F » du thème « Mécanique et conception »'],
    ['collection dans deux familles', [{ id: 'f', nom: 'F', collections: ['essai'] }, { id: 'g', nom: 'G', collections: ['essai'] }],
      'La collection « essai » est rattachée à deux familles'],
    ['identifiant réservé', [{ id: 'autres', nom: 'Autres', collections: ['essai'] }], 'Identifiant de famille réservé « autres »'],
    ['identifiant en double', [{ id: 'f', nom: 'F', collections: [] }, { id: 'f', nom: 'G', collections: [] }],
      'Famille déclarée deux fois'],
  ]) {
    test(cas, () => {
      const racine = depotFactice((ecrire) => {
        ecrire('catalogue/themes.json', lireEssai('catalogue/themes.json').map((t) => (t.id === 'mecanique' ? { ...t, familles } : t)));
      });
      try {
        const r = construire(racine);
        expect(r.status).toBe(1);
        expect(r.stderr).toContain(attendu);
        expect(r.stderr).toMatch(/À faire : .*\/admin\//);
      } finally {
        fs.rmSync(racine, { recursive: true, force: true });
      }
    });
  }

  test('collection d’un autre thème : signalée, sans arrêter la construction', () => {
    const racine = depotFactice((ecrire) => {
      ecrire('catalogue/themes.json', lireEssai('catalogue/themes.json').map((t) => (t.id === 'energie'
        ? { ...t, familles: [{ id: 'f', nom: 'F', collections: ['essai'] }] } : t)));
    });
    try {
      const r = construire(racine);
      expect(r.status, r.stderr).toBe(0);
      const autres = lireEtat(racine).a_corriger.autres.map((a) => a.message).join('\n');
      expect(autres).toContain('La collection « essai » (thème « Mécanique et conception ») est rangée dans la famille « F »');
    } finally {
      fs.rmSync(racine, { recursive: true, force: true });
    }
  });
});

// 11/12/2026 : mini-site découpé dont le module ouvre un exercice par l'ancre (#…) ; ancienne adresse du module.
// 14/12/2026 : l'exercice a sa page, qui pose l'ancre ; /delta/module/#partie-3 y renvoie.
test('module à ancres : carte vers la page de l’exercice, #ancre du module redirigée, ancienne adresse du module redirigée', () => {
  const racine = depotFamilles((ecrire) => {
    ecrire('contenus/delta/module/contenu.json', { id: 'module', titre: 'Module delta', type: 'exercice', mode: 'repris',
      module: true, anciennes_adresses: ['delta/ancien-module'], description: 'Page unique du module delta, pour les tests.' });
    ecrireContenu(ecrire, 'delta', 'd-ex3', { ancre: 'partie-3', niveau: 2 });
    ecrireContenu(ecrire, 'delta', 'd-ex4', { ancre: 'pas une ancre', niveau: 2 });
  });
  try {
    const r = construire(racine);
    expect(r.status, r.stderr).toBe(0);
    const html = lire(racine, 'delta/');
    expect(html).toContain('href="../delta/d-ex3/"');
    expect(lire(racine, 'delta/module/')).toContain('a={"partie-3":"delta/d-ex3/"}');
    expect(lire(racine, 'delta/d-ex3/')).toContain('"#"+"partie-3"');
    expect(html).not.toContain('Titre d-ex4');
    expect(lire(racine, 'delta/ancien-module/')).toContain('data-correspondance');
  } finally {
    fs.rmSync(racine, { recursive: true, force: true });
  }
});

// 18/12/2026 (réorganisation des disciplines) : adresses par famille (site.json → adresses « familles »), cartes
// partagées (« aussi_dans »), section imposée (« section »), redirections de catalogue/redirections.json.
test('adresses par famille : /<thème>/<famille>/<adresse>/, anciennes adresses et collections redirigées, cartes partagées', () => {
  const racine = depotFamilles((ecrire) => {
    ecrire('site.json', { ...lireEssai('site.json'), adresses: 'familles' });
    ecrireContenu(ecrire, 'beta', 'b1', { niveau: 3, adresse: 'premier-exercice' });
    ecrireContenu(ecrire, 'beta', 'b2', { niveau: 1, section: 'labo' });
    ecrireContenu(ecrire, 'alpha', 'a-cours', { type: 'cours', niveau: 2, aussi_dans: ['mecanique/fam-essai', 'mecanique/inconnue'] });
    ecrireContenu(ecrire, 'delta', 'd-ex3', { ancre: 'partie-3', niveau: 2 });
    ecrire('catalogue/redirections.json', { redirections: { 'vieux/': 'mecanique/', 'perdu/': 'inexistant/' } });
  });
  try {
    const r = construire(racine);
    expect(r.status, r.stderr).toBe(0);
    // Adresse par famille, ancienne adresse redirigée vers elle.
    expect(lire(racine, 'mecanique/fam-ab/premier-exercice/')).toContain('Titre b1');
    expect(lire(racine, 'beta/b1/')).toContain('url=../../mecanique/fam-ab/premier-exercice/');
    // Collection rangée dans une seule famille : plus de page, son adresse renvoie vers la famille.
    expect(lire(racine, 'alpha/')).toContain('data-correspondance');
    expect(lire(racine, 'alpha/')).toContain('url=../mecanique/fam-ab/');
    // Section Labo, et carte partagée : montrée dans la famille Essai, une seule page.
    const ab = lire(racine, 'mecanique/fam-ab/');
    expect(ab).toContain('id="section-labo"');
    expect(lire(racine, 'mecanique/fam-essai/')).toContain('href="../../mecanique/fam-ab/a-cours/"');
    expect(fs.existsSync(path.join(racine, '_site', 'mecanique', 'fam-essai', 'a-cours'))).toBe(false);
    // Module : reste à son adresse, ses exercices ont l'adresse de leur famille.
    expect(lire(racine, 'delta/module/')).toContain('"partie-3":"mecanique/fam-delta/d-ex3/"');
    expect(lire(racine, 'mecanique/fam-delta/d-ex3/')).toContain('"#"+"partie-3"');
    // catalogue/redirections.json : cible publiée écrite, cible absente signalée.
    expect(lire(racine, 'vieux/')).toContain('url=../mecanique/');
    expect(fs.existsSync(path.join(racine, '_site', 'perdu'))).toBe(false);
    const autres = JSON.stringify(lireEtat(racine).a_corriger);
    expect(autres).toContain('inexistant/');
    expect(autres).toContain('mecanique/inconnue');
  } finally {
    fs.rmSync(racine, { recursive: true, force: true });
  }
});
