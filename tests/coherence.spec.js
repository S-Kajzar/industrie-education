// Lot 1c : cohérence éditoriale du site publié et règles de construction.
//   - filières : toute filière visée par un contenu ou une annale publiés est active ;
//   - notions : libellés de catalogue/notions.json ; identifiant inconnu : fiche retenue (lot 1e), avec les
//     identifiants proches ;
//   - thèmes sans contenu publié (dépôt factice, lot 1-A) : « Bientôt », sans page, absents du sitemap, jamais liés ;
//     traitement automatique ;
//   - mentions légales : indexable refusé tant qu'elles sont incomplètes ; « À compléter avant l'ouverture » ;
//   - source des annales : obligatoire au statut « relu » (sinon la fiche est retenue, lot 1e), avertissement en
//     brouillon, ligne de crédit sur chaque annale, section des crédits ;
//   - pages Labo et Maquettes « à venir », bloc « Bientôt » de l'accueil ; favicon servi par le site ;
//   - résumé de publication (--resume) pour le récapitulatif de l'Action, qui commence par « À corriger ».
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { test, expect } = require('@playwright/test');
const {
  DEPOT, site, annales, pagesConstruites, fichierDePage, fichiersHtml,
  depotFactice, construire, servirSite, lireJSON, lireEssai, etat,
} = require('./outils');

const NOTIONS = lireJSON('catalogue/notions.json');
const lire = (chemin) => fs.readFileSync(fichierDePage(chemin), 'utf8');

function avecDepot(modifier, verifier) {
  const racine = depotFactice(modifier);
  try {
    return verifier(construire(racine), racine);
  } finally {
    fs.rmSync(racine, { recursive: true, force: true });
  }
}

const lireEtat = (racine) => JSON.parse(fs.readFileSync(path.join(racine, '_site', 'admin', 'etat.json'), 'utf8'));
// Erreurs notées pour une fiche, retenue (relu) ou brouillon : un seul texte, pour les recherches.
function erreursDe(racine, fiche) {
  const a = lireEtat(racine).a_corriger;
  const signal = [...a.fiches_retenues, ...a.brouillons].find((s) => s.fiche === fiche);
  return signal ? signal.erreurs.map((e) => `${e.champ} : ${e.message} → ${e.correction}`).join('\n') : null;
}

// Avertissements « à compléter » d'une fiche publiée (lot 1g) : un seul texte.
function avertissementsDe(racine, fiche) {
  const signal = lireEtat(racine).a_corriger.a_completer.find((s) => s.fiche === fiche);
  return signal ? signal.avertissements.map((e) => `${e.champ} : ${e.message} → ${e.correction}`).join('\n') : null;
}

// Annale factice minimale : fichier autonome déposé et fiche à plat.
function deposerAnnale(ecrire, id, autres = {}) {
  ecrire(`medias/depots/${id}.html`, '<!DOCTYPE html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<title>Sujet</title>\n'
    + '</head>\n<body>\n<h1>Sujet</h1>\n</body>\n</html>\n');
  ecrire(`annales/${id}.json`, {
    id, titre: `Annale ${id}`, presentation: 'Sujet factice pour les tests du site.', fichier: `medias/depots/${id}.html`, publics: ['si'],
    theme: 'mecanique', notions: ['statique'], duree_min: 60, statut: 'relu', mis_a_jour: '2026-11-20',
    source: { editeur: 'éduscol STI', url: 'https://sti.eduscol.education.fr/sujet.docx', licence: 'cc-by-nc-sa-2.0-fr', reference_autorisation: '' },
    ...autres,
  });
}

// --------------------------------------------------------------------------------------------------------------
test('filières : une filière inactive visée par une page publiée est signalée « à corriger », sans rien bloquer', () => avecDepot((ecrire) => {
  ecrire('contenus/essai/un/contenu.json', {
    id: 'un', titre: 'Contenu un', type: 'cours', niveau: 1, description: 'Contenu factice pour les tests.', mode: 'natif',
    publics: ['bac-pro-mspc'],
  });
  const liste = JSON.parse(fs.readFileSync(path.join(DEPOT, 'catalogue', 'publics.json'), 'utf8'));
  ecrire('catalogue/publics.json', liste.map((p) => (p.id === 'bac-pro-mspc' ? { ...p, actif: false } : p)));
}, (resultat, racine) => {
  expect(resultat.status, resultat.stderr).toBe(0);
  const autres = lireEtat(racine).a_corriger.autres;
  expect(autres.map((a) => a.message).join('\n')).toMatch(/La filière « Bac Pro MSPC » est inactive .* « Contenu un »/);
  expect(autres.map((a) => a.correction).join('\n')).toContain('Passez « actif » à true pour « bac-pro-mspc »');
  expect(fs.existsSync(path.join(racine, '_site', 'essai', 'un', 'index.html'))).toBe(true);
}));

// --------------------------------------------------------------------------------------------------------------
test.describe('notions', () => {
  test('les pages affichent les libellés accentués de catalogue/notions.json', () => {
    const nom = Object.fromEntries(NOTIONS.map((n) => [n.id, n.nom]));
    for (const a of annales()) {
      const page = lire(a.chemin);
      for (const n of a.notions || []) expect(page, `${a.chemin} : ${n}`).toContain(nom[n]);
      expect(page).not.toContain('cinematique graphique');
    }
  });

  test('un identifiant inconnu est ignoré et signalé (avec les identifiants proches) ; la fiche est publiée (lot 1g)', () => avecDepot((ecrire) => {
    ecrire('contenus/essai/un/contenu.json', {
      id: 'un', titre: 'Contenu un', type: 'cours', niveau: 1, description: 'Contenu factice pour les tests.', mode: 'natif',
      notions: ['cinematique', 'pfs-inconnu'],
    });
  }, (resultat, racine) => {
    expect(resultat.status, resultat.stderr).toBe(0);
    const erreurs = avertissementsDe(racine, 'contenus/essai/un/contenu.json');
    expect(erreurs).toMatch(/Notion inconnue « cinematique » dans contenus\/essai\/un\/contenu\.json, ignorée\. Identifiants proches : cinematique-graphique\./);
    expect(erreurs).toMatch(/Notion inconnue « pfs-inconnu »/);
    expect(erreurs).toContain('rubrique « Notions »');
    expect(lireEtat(racine).a_corriger.fiches_retenues).toEqual([]);
    expect(fs.existsSync(path.join(racine, '_site', 'essai', 'un', 'index.html'))).toBe(true);
    expect(fs.existsSync(path.join(racine, '_site', 'essai', 'deux', 'index.html'))).toBe(true);
  }));

  test('catalogue/notions.json : identifiants valides et uniques, libellés renseignés', () => {
    const ids = NOTIONS.map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const n of NOTIONS) {
      expect(n.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(n.nom.trim()).not.toBe('');
    }
  });
});

// --------------------------------------------------------------------------------------------------------------
test.describe('thèmes sans contenu publié', () => {
  // Lot 1-A : sur un dépôt factice (une seule collection, en mécanique) : le site réel peut avoir un contenu publié dans
  // chaque thème, et ce bloc ne dépend pas du contenu.
  let racine; let sortie; let vides; let serveur;
  test.beforeAll(async ({}, infos) => {
    racine = depotFactice();
    const resultat = construire(racine);
    expect(resultat.status, resultat.stderr).toBe(0);
    sortie = path.join(racine, '_site');
    const themesEssai = JSON.parse(fs.readFileSync(path.join(racine, 'catalogue', 'themes.json'), 'utf8'));
    vides = themesEssai.filter((t) => t.id !== 'mecanique');
    serveur = await servirSite(sortie, 4600 + infos.workerIndex);
  });
  test.afterAll(() => {
    if (serveur) serveur.arreter();
    if (racine) fs.rmSync(racine, { recursive: true, force: true });
  });

  test('au moins un thème est concerné (sinon ce bloc ne vérifie rien)', () => {
    expect(vides.length).toBeGreaterThan(0);
  });

  test('pas de page, absents du sitemap, aucun lien vers eux', () => {
    const sitemap = fs.readFileSync(path.join(sortie, 'sitemap.xml'), 'utf8');
    for (const t of vides) {
      expect(fs.existsSync(path.join(sortie, t.id)), `${t.id}/ ne doit pas être généré`).toBe(false);
      expect(sitemap).not.toContain(`${site.base}${t.id}/<`);
    }
    for (const chemin of fichiersHtml(sortie)) {
      const page = fs.readFileSync(path.join(sortie, chemin.endsWith('.html') ? chemin : `${chemin}index.html`), 'utf8');
      for (const t of vides) {
        expect(page, `${chemin} : lien vers ${t.id}/`).not.toMatch(new RegExp(`href="(?:\\.\\./|\\./)*${t.id}/"`));
        expect(page, `${chemin} : lien vers ${t.id}/`).not.toContain(`href="${site.base}${t.id}/"`);
      }
    }
  });

  // Accueil immersif (11/12/2026) : un thème sans contenu n'a pas de vignette sous le bandeau.
  test('accueil : pas de vignette pour un thème vide ; catalogue : filtre « bientôt » désactivé', async ({ page }) => {
    await page.goto(serveur.adresse);
    for (const t of vides) {
      await expect(page.locator('.rangee-disciplines .vignette').filter({ hasText: t.nom })).toHaveCount(0);
    }
    await page.goto(`${serveur.adresse}catalogue/`);
    for (const t of vides) {
      const option = page.locator(`[data-filtre="theme"][data-valeur="${t.id}"]`);
      await expect(option).toBeDisabled();
      await expect(option).toContainText('bientôt');
    }
  });

  test('automatique : un contenu publié dans le thème lui rend sa page et son lien', () => avecDepot((ecrire) => {
    ecrire('contenus/maisons/collection.json', {
      titre: 'Maisons', theme: 'habitat', publics: ['sti2d'], description: 'Collection factice.',
    });
    ecrire('contenus/maisons/isolation/contenu.json', {
      id: 'isolation', titre: 'Isolation', type: 'cours', niveau: 1, description: 'Isolation thermique d’une maison.', mode: 'natif',
    });
    ecrire('contenus/maisons/isolation/index.html', '<p>Cours factice.</p>\n');
  }, (resultat, racine) => {
    expect(resultat.status, resultat.stderr).toBe(0);
    const sortie = path.join(racine, '_site');
    expect(fs.existsSync(path.join(sortie, 'habitat', 'index.html'))).toBe(true);
    expect(fs.existsSync(path.join(sortie, 'systemes'))).toBe(false);
    expect(fs.readFileSync(path.join(sortie, 'index.html'), 'utf8')).toContain('href="./habitat/"');
    expect(fs.readFileSync(path.join(sortie, 'sitemap.xml'), 'utf8')).toContain('/habitat/<');
  }));
});

// --------------------------------------------------------------------------------------------------------------
test.describe('mentions légales', () => {
  const COMPLETES = {
    editeur: { nom: 'Éditeur d’essai', adresse: '', directeur_publication: 'Directeur d’essai' }, contact: 'contact@exemple.test',
  };

  test('indexable: true refusé tant que les mentions sont incomplètes, avec le champ à remplir', () => {
    for (const [manque, modifier] of [
      ['Nom de l\'éditeur', (s) => { s.editeur.nom = ''; }],
      ['Directeur de la publication', (s) => { s.editeur.directeur_publication = ''; }],
      ['Adresse de contact', (s) => { s.contact = ''; }],
    ]) {
      avecDepot((ecrire) => {
        const reglages = { ...lireEssai('site.json'), ...structuredClone(COMPLETES), indexable: true };
        modifier(reglages);
        ecrire('site.json', reglages);
      }, (resultat) => {
        expect(resultat.status, manque).toBe(1);
        expect(resultat.stderr).toContain('« indexable » ne peut pas valoir true tant que les mentions légales sont incomplètes');
        expect(resultat.stderr).toContain(`rubrique « Réglages du site »`);
        expect(resultat.stderr).toContain(`« ${manque} »`);
      });
    }
    avecDepot((ecrire) => ecrire('site.json', { ...lireEssai('site.json'), ...COMPLETES, indexable: true }), (resultat) => {
      expect(resultat.status, resultat.stderr).toBe(0);
    });
  });

  test('préproduction : « À compléter avant l’ouverture » pour chaque champ vide ; section « Sources et licences »', async ({ page }) => {
    test.skip(site.indexable, 'site ouvert aux moteurs');
    await page.goto('mentions-legales/');
    const editeur = site.editeur || {};
    const vides = [editeur.nom, editeur.adresse, editeur.directeur_publication, site.contact].filter((v) => !v).length;
    await expect(page.locator('.a-renseigner', { hasText: 'À compléter avant l’ouverture' })).toHaveCount(vides);
    await expect(page.getByRole('heading', { name: 'Sources et licences' })).toBeVisible();
    await expect(page.locator('#sources-et-licences + p')).toContainText('chacune cite son sujet d’origine');
  });
});

// --------------------------------------------------------------------------------------------------------------
test.describe('source et licence des annales', () => {
  test('source absente ou incomplète : annale relue publiée sans ligne de crédit, « source à régulariser » (lot 1g)', () => {
    const CAS = [
      ['sans-source', undefined, 'annales/sans-source.json : champ « source » manquant'],
      ['licence-inconnue', { editeur: 'X', url: 'https://exemple.test/a', licence: 'cc-by-sa', reference_autorisation: '' },
        'licence de la source non acceptée « cc-by-sa »'],
      ['autorisation', { editeur: 'Constructeur', url: '', licence: 'autorisation-ecrite', reference_autorisation: '' },
        'autorisation écrite sans référence'],
    ];
    for (const [id, source, message] of CAS) {
      avecDepot((ecrire) => {
        deposerAnnale(ecrire, id, { source });
        deposerAnnale(ecrire, 'voisine');
      }, (resultat, racine) => {
        expect(resultat.status, resultat.stderr).toBe(0);
        const etat = lireEtat(racine);
        expect(etat.a_corriger.fiches_retenues).toEqual([]);
        // Listée « source à régulariser », comme une image à régulariser : dans l'état, le bandeau et le résumé.
        expect(etat.comptes.sources_a_regulariser).toBe(1);
        const [aRegulariser] = etat.sources_a_regulariser;
        expect(aRegulariser.fiche).toBe(`annales/${id}.json`);
        expect(aRegulariser.message).toContain(message);
        expect(aRegulariser.correction).toContain('Source et licence du sujet');
        // Publiée sans ligne de crédit ; la voisine garde la sienne.
        const page = fs.readFileSync(path.join(racine, '_site', 'annales', id, 'index.html'), 'utf8');
        expect(page).not.toContain('enveloppe-fiche-credit');
        expect(fs.readFileSync(path.join(racine, '_site', 'annales', 'voisine', 'index.html'), 'utf8')).toContain('enveloppe-fiche-credit');
      });
    }
    avecDepot((ecrire) => deposerAnnale(ecrire, 'brouillon-sans-source', { source: undefined, statut: 'brouillon' }), (resultat, racine) => {
      expect(resultat.status, resultat.stderr).toBe(0);
      expect(resultat.stdout).toContain('annales/brouillon-sans-source.json');
      const etat = lireEtat(racine);
      expect(etat.a_corriger.fiches_retenues).toEqual([]);
      expect(erreursDe(racine, 'annales/brouillon-sans-source.json')).toContain('champ « source » manquant');
    });
  });

  test('ligne de crédit selon la licence, quel que soit afficher_origine', () => {
    const CAS = [
      ['cc-by-nc-sa-2.0-fr', 'éduscol STI', 'D’après un sujet publié par <a href="https://exemple.test/s">éduscol STI</a>, licence CC BY-NC-SA 2.0 FR. Adaptation interactive : industrie.education, sous la même licence.'],
      ['etalab-2.0', 'éduscol', 'D’après un document publié par <a href="https://exemple.test/s">éduscol</a>, Licence Ouverte 2.0. Adaptation : industrie.education.'],
      ['autorisation-ecrite', 'Constructeur', 'Reproduit avec l’autorisation de <a href="https://exemple.test/s">Constructeur</a>.'],
      ['oeuvre-personnelle', '', 'Sujet original : industrie.education.'],
    ];
    for (const [licence, editeur, ligne] of CAS) {
      for (const afficher of [false, true]) {
        avecDepot((ecrire) => deposerAnnale(ecrire, 'essai', {
          afficher_origine: afficher, origine: { diplome: 'BTS', epreuve: 'E4', session: 2013 },
          source: { editeur, url: 'https://exemple.test/s', licence, reference_autorisation: licence === 'autorisation-ecrite' ? 'Courriel du 1er mars 2027' : '' },
        }), (resultat, racine) => {
          expect(resultat.status, resultat.stderr).toBe(0);
          const page = fs.readFileSync(path.join(racine, '_site', 'annales', 'essai', 'index.html'), 'utf8');
          expect(page, `${licence}, afficher_origine ${afficher}`).toContain(`<p class="enveloppe-fiche-credit">${ligne}</p>`);
        });
      }
    }
  });

  test('chaque annale publiée avec sa source porte sa ligne de crédit et figure dans la section « Annales » des crédits', async ({ page }) => {
    // Lot 1g : une annale sans source complète est publiée sans ligne de crédit (« source à régulariser »).
    const aRegulariser = new Set(etat().sources_a_regulariser.map((s) => s.fiche));
    for (const a of annales().filter((x) => aRegulariser.has(`annales/${x.id}.json`))) {
      await page.goto(a.chemin);
      await expect(page.locator('.enveloppe-fiche-credit')).toHaveCount(0);
    }
    // Correctif du lot 1g : aucune annale publiée est un état normal (toutes supprimées depuis le back-office) ; la
    // ligne de crédit elle-même est vérifiée plus haut, sur des annales d'essai.
    const publiees = annales().filter((x) => !aRegulariser.has(`annales/${x.id}.json`));
    for (const a of publiees) {
      await page.goto(a.chemin);
      const ligne = page.locator('.enveloppe-fiche-credit');
      await expect(ligne).toHaveCount(1);
      await expect(ligne).not.toBeEmpty();
      if (a.source.url) await expect(ligne.getByRole('link', { name: a.source.editeur })).toHaveAttribute('href', a.source.url);
    }
  });

  test('outils/annale.py contrôle aussi la source d’une fiche : un rappel, jamais un refus (lot 1g)', () => {
    const { spawnSync } = require('node:child_process');
    const annalePy = (fichiers) => spawnSync('python3', [path.join(DEPOT, 'outils', 'annale.py'), ...fichiers], { encoding: 'utf8' });
    // Fiches d'essai (jamais les fiches réelles : leur contenu ne doit pas pouvoir faire échouer un test) : complète,
    // prête ; sans source, brouillon accepté avec un rappel, « relu » refusé.
    const racine = depotFactice((ecrire) => {
      deposerAnnale(ecrire, 'essai-complete');
      deposerAnnale(ecrire, 'essai-brouillon', { source: undefined, statut: 'brouillon' });
      deposerAnnale(ecrire, 'essai-relu', { source: undefined });
    });
    try {
      const complete = annalePy([path.join(racine, 'annales', 'essai-complete.json')]);
      expect(complete.status, complete.stdout).toBe(0);
      expect(complete.stdout).toContain('prêt à publier');
      for (const fiche of ['essai-brouillon', 'essai-relu']) {
        const r = annalePy([path.join(racine, 'annales', `${fiche}.json`)]);
        expect(r.status, r.stdout).toBe(0);
        expect(r.stdout).toContain('champ « source » manquant');
        expect(r.stdout).toContain('source à régulariser');
        expect(r.stdout).toContain('points à régulariser (non bloquants)');
      }
    } finally {
      fs.rmSync(racine, { recursive: true, force: true });
    }
  });
});

// --------------------------------------------------------------------------------------------------------------
test.describe('Labo et Maquettes : rubrique ou « à venir »', () => {
  const A_VENIR = lireJSON('catalogue/a-venir.json');
  // Chantier Labo (11/12/2026) : une section dont « contenus » cite des outils devient une rubrique (cartes, lien dans la
  // navigation principale) ; sinon elle reste « à venir » (promesse, bloc « Bientôt » de l'accueil). Les tests suivent
  // l'état de catalogue/a-venir.json au lieu de le figer.
  // En ligne = au moins un contenu cité ET publié : on lit la page construite (un brouillon cité la laisse « à venir »).
  const enLigne = (id) => (A_VENIR[id].contenus || []).length > 0
    && !fs.readFileSync(path.join(DEPOT, '_site', id, 'index.html'), 'utf8').includes('bientot-page');

  for (const id of ['labo', 'atelier'].filter((x) => A_VENIR[x])) {
    test(`/${id}/ : rubrique avec ses cartes, ou promesse « Bientôt » sans date ni formulaire`, async ({ page }) => {
      await page.goto(`${id}/`);
      await expect(page.locator('h1')).toHaveText(A_VENIR[id].titre);
      await expect(page.locator('main form, main input, main select, main textarea')).toHaveCount(0);
      if (enLigne(id)) {
        await expect(page.locator('main .cartes > li').first()).toBeVisible();
        await expect(page.locator('.bientot-page')).toHaveCount(0);
        return;
      }
      await expect(page.locator('.bientot-page .bientot-promesse')).toHaveText(A_VENIR[id].promesse);
      expect(await page.locator('main').innerText()).not.toMatch(/\b(19|20)\d\d\b|janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre/i);
    });
  }

  test('le Labo est dans la navigation principale, après Annales', async ({ page }) => {
    await page.goto('');
    const liens = await page.locator('.site-nav a').allTextContents();
    expect(liens.indexOf(A_VENIR.labo.titre)).toBe(liens.indexOf('Annales') + 1);
  });

  // Atelier (12/12/2026) : maquettes 3D animées, lien juste après le Labo.
  test('l’Atelier est dans la navigation principale, après le Labo', async ({ page }) => {
    test.skip(!A_VENIR.atelier, 'pas de section « atelier » dans catalogue/a-venir.json');
    await page.goto('');
    const liens = await page.locator('.site-nav a').allTextContents();
    expect(liens.indexOf('Atelier')).toBe(liens.indexOf(A_VENIR.labo.titre) + 1);
  });

  // Accueil immersif (11/12/2026) : rangée « Ça arrive bientôt », après « Annales ».
  test('accueil : rangée « Ça arrive bientôt » après « Annales », seulement pour les sections encore à venir', async ({ page }) => {
    await page.goto('');
    const bloc = page.locator('.rangee-a-venir');
    const sections = ['labo', 'atelier'].filter((x) => A_VENIR[x]);
    for (const id of sections) {
      const lien = bloc.getByRole('link', { name: new RegExp(A_VENIR[id].titre) });
      if (enLigne(id)) await expect(lien).toHaveCount(0);
      else await expect(lien).toHaveAttribute('href', `./${id}/`);
    }
    if (sections.some((id) => !enLigne(id))) {
      const titres = await page.locator('main h2').allTextContents();
      expect(titres.indexOf('Ça arrive bientôt')).toBe(titres.indexOf('Annales') + 1);
    }
  });
});

// --------------------------------------------------------------------------------------------------------------
test('chaque page déclare le favicon, servi par le site (SVG, ICO, apple-touch-icon, manifeste) ; favicon.ico à la racine', () => {
  for (const chemin of pagesConstruites()) {
    const html = lire(chemin);
    for (const fichier of ['favicon.ico', 'favicon.svg', 'apple-touch-icon.png', 'manifeste.webmanifest']) {
      const m = html.match(new RegExp(`href="([^"]*_/icones/${fichier.replace('.', '\\.')})"`));
      expect(m, `${chemin} : ${fichier}`).not.toBeNull();
      expect(fs.existsSync(path.join(path.dirname(fichierDePage(chemin)), m[1])), `${chemin} : ${m[1]}`).toBe(true);
    }
  }
  expect(fs.existsSync(path.join(DEPOT, '_site', 'favicon.ico'))).toBe(true);
});

// --------------------------------------------------------------------------------------------------------------
test('résumé de publication (--resume) : comptes seulement, aucun secret', () => {
  const racine = depotFactice((ecrire) => {
    deposerAnnale(ecrire, 'publiee');
    deposerAnnale(ecrire, 'en-attente', { statut: 'brouillon', source: undefined });
  });
  try {
    const resume = path.join(racine, 'resume.md');
    const { spawnSync } = require('node:child_process');
    const r = spawnSync('python3', [path.join(DEPOT, 'outils', 'construire.py'), '--racine', racine, '--sortie',
      path.join(racine, '_site'), '--resume', resume], { encoding: 'utf8' });
    expect(r.status, r.stderr).toBe(0);
    const texte = fs.readFileSync(resume, 'utf8');
    // « À corriger » en tête : ici, l'avertissement du brouillon sans source.
    expect(texte.startsWith('## À corriger\n')).toBe(true);
    expect(texte).toContain('### Brouillons : avertissements');
    expect(texte).toMatch(/annales\/en-attente\.json.*\n.*Source et licence du sujet/);
    expect(texte.indexOf('## Images à régulariser')).toBeGreaterThan(texte.indexOf('## À corriger'));
    expect(texte).toContain('## Tableau de bord éditorial');
    expect(texte).toMatch(/\| Cours \| 3 \| 0 \|/);
    expect(texte).toMatch(/\| Annale \| 1 \| 1 \|/);
    expect(texte).toContain('Annales sans source : **1**');
    expect(texte).toContain('Cartes sans image : **4** sur 4');
    expect(texte).toContain('Planche de l’accueil : **absente**');
    expect(texte).toMatch(/Poids de l’accueil : \*\*\d+ ko\*\*/);
    expect(texte).toContain('Mentions légales : **incomplètes**');
    expect(texte).toContain('(indexable) : **non**');
    // Une fiche devenue illisible n'arrête plus la construction (lot 1e) : elle est retenue et signalée en tête.
    fs.writeFileSync(path.join(racine, 'annales', 'publiee.json'), '{');
    fs.writeFileSync(resume, '');
    const suite = spawnSync('python3', [path.join(DEPOT, 'outils', 'construire.py'), '--racine', racine, '--sortie',
      path.join(racine, '_site'), '--resume', resume], { encoding: 'utf8' });
    expect(suite.status, suite.stderr).toBe(0);
    const apres = fs.readFileSync(resume, 'utf8');
    expect(apres).toContain('### Fiches retenues (non publiées)');
    expect(apres).toMatch(/annales\/publiee\.json.*\n.*JSON invalide dans annales\/publiee\.json/);
    expect(apres).not.toContain('Publication arrêtée');
  } finally {
    fs.rmSync(racine, { recursive: true, force: true });
  }
});
