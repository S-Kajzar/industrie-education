// Lot 1b sur un dépôt factice illustré : images de cartes et planches (TRAME § 10, DESIGN § 9), crédits saisis dans les
// fiches (lot 1e), annales (statut, afficher_origine) et contenus autonomes déposés par le back-office (TRAME § 11).
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { test, expect } = require('@playwright/test');
const { DEPOT, depotFactice, construire, servirSite } = require('./outils');

// Images d'essai dessinées par programme (tests/images_essai.py), produites une fois pour tout le fichier.
let IMAGES;
function imagesEssai() {
  if (!IMAGES) {
    IMAGES = fs.mkdtempSync(path.join(os.tmpdir(), 'images-essai-'));
    const r = spawnSync('python3', [path.join(DEPOT, 'tests', 'images_essai.py'), IMAGES], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(r.stderr);
  }
  return IMAGES;
}

const AUTONOME = (titre) => `<!DOCTYPE html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<title>${titre}</title>\n`
  + `<meta name="description" content="Sujet d'essai neutre.">\n</head>\n<body>\n<h1>${titre}</h1>\n<p>Énoncé neutre.</p>\n</body>\n</html>\n`;

// Mots de l'origine de l'annale factice : ils ne doivent apparaître nulle part tant que afficher_origine vaut false.
const ORIGINE = { diplome: 'Brevet Zéphyr', epreuve: 'Épreuve Quokka', session: 1987 };

// Image d'une fiche avec son crédit (lot 1e) : complet par défaut.
const image = (fichier, alt, credit = {}) => ({
  fichier, alt, licence: 'domaine-public', source: 'https://commons.wikimedia.org/', auteur: 'Atelier d’essai', ...credit,
});

const annale = (id, autres = {}) => ({
  id, titre: `Annale ${id}`, presentation: 'Sujet factice pour les tests du site.', fichier: `medias/depots/${id}.html`,
  publics: ['si'], theme: 'mecanique', notions: ['statique'], duree_min: 120, origine: { diplome: '', epreuve: '', session: null },
  afficher_origine: false,
  source: { editeur: 'Éditeur d’essai', url: 'https://exemple.test/sujets/essai.docx', licence: 'etalab-2.0', reference_autorisation: '' },
  statut: 'relu', mis_a_jour: '2026-11-20',
  ...autres,
});

const contenuUn = (img) => ({
  id: 'un', titre: 'Contenu un', type: 'cours', niveau: 1, description: 'Contenu factice illustré.', mode: 'natif',
  notions: ['statique'], image: img,
});

// Dépôt factice illustré ; « modifier » permet d'y introduire une erreur ou une variante.
function depotIllustre(modifier) {
  return depotFactice((ecrire, racine) => {
    const images = imagesEssai();
    fs.mkdirSync(path.join(racine, 'medias', 'cartes'), { recursive: true });
    fs.mkdirSync(path.join(racine, 'medias', 'illustrations'), { recursive: true });
    fs.copyFileSync(path.join(images, 'photo.jpg'), path.join(racine, 'medias', 'cartes', 'photo.jpg'));
    fs.copyFileSync(path.join(images, 'transparente.png'), path.join(racine, 'medias', 'cartes', 'transparente.png'));
    fs.copyFileSync(path.join(images, 'planche.png'), path.join(racine, 'medias', 'illustrations', 'planche.png'));
    // Contenu « un » avec image, « deux » sans image (bandeau).
    ecrire('contenus/essai/un/contenu.json', contenuUn(image('medias/cartes/photo.jpg', 'Photo d’essai : disques colorés')));
    // Nouveau contenu autonome créé à plat (Pages CMS) : fiche à plat, fichier dans medias/depots/.
    ecrire('contenus/essai/quatre.json', {
      id: 'quatre', titre: 'Contenu quatre', type: 'exercice', niveau: '2', description: 'Contenu autonome déposé.',
      fichier: 'medias/depots/quatre.html', statut: 'relu',
      image: image('medias/cartes/transparente.png', 'Disque orange', { licence: 'oeuvre-personnelle', source: '', auteur: 'Auteur du site' }),
    });
    ecrire('medias/depots/quatre.html', AUTONOME('Contenu quatre'));
    ecrire('contenus/essai/cinq.json', {
      id: 'cinq', titre: 'Contenu Xylophage', type: 'exercice', description: 'Brouillon jamais publié.',
      fichier: 'medias/depots/cinq.html', statut: 'brouillon',
    });
    ecrire('medias/depots/cinq.html', AUTONOME('Contenu Xylophage'));
    // Planches : un thème et l'accueil, sans texte alternatif (décoratives).
    const planche = image('medias/illustrations/planche.png', '', { licence: 'cc0', auteur: 'Musée d’essai' });
    const themes = JSON.parse(fs.readFileSync(path.join(racine, 'catalogue', 'themes.json'), 'utf8'));
    themes[0].illustration = planche;
    ecrire('catalogue/themes.json', themes);
    const site = JSON.parse(fs.readFileSync(path.join(racine, 'site.json'), 'utf8'));
    ecrire('site.json', { ...site, illustration_accueil: planche });
    // Annales : une relue (origine renseignée, non affichée), une en brouillon.
    ecrire('annales/essai-relu.json', annale('essai-relu', { origine: ORIGINE }));
    ecrire('medias/depots/essai-relu.html', AUTONOME('Annale essai-relu'));
    ecrire('annales/essai-brouillon.json', annale('essai-brouillon', { titre: 'Annale Brouillonne Xylophage', statut: 'brouillon' }));
    ecrire('medias/depots/essai-brouillon.html', AUTONOME('Annale Brouillonne Xylophage'));
    if (modifier) modifier(ecrire, racine);
  });
}

function textesDuSite(dossier) {
  return fs.readdirSync(dossier, { recursive: true })
    .filter((f) => /\.(html|xml|txt)$/.test(f))
    .map((f) => [f, fs.readFileSync(path.join(dossier, f), 'utf8')]);
}

function avecConstruction(modifier, verifier) {
  const racine = depotIllustre(modifier);
  try {
    const resultat = construire(racine);
    return verifier(resultat, path.join(racine, '_site'), racine);
  } finally {
    fs.rmSync(racine, { recursive: true, force: true });
  }
}

const lireEtat = (site) => JSON.parse(fs.readFileSync(path.join(site, 'admin', 'etat.json'), 'utf8'));

test.afterAll(() => { if (IMAGES) fs.rmSync(IMAGES, { recursive: true, force: true }); });

// --------------------------------------------------------------------------------------------------------------
// Lot 1e : le crédit se saisit avec l'image, dans la fiche ; une image ne retient jamais sa fiche.
test.describe('images : crédit complet, case de risque, ni l’un ni l’autre', () => {
  const carte = (site) => fs.readFileSync(path.join(site, 'catalogue', 'index.html'), 'utf8')
    .match(/<a class="carte[^"]*" href="\.\.\/essai\/un\/"[\s\S]*?<\/a>/)[0];

  test('crédit complet : image publiée, aucun signalement ; fiche publiée', () => avecConstruction(null, (resultat, site) => {
    expect(resultat.status, resultat.stderr).toBe(0);
    expect(carte(site)).toMatch(/<img src="\.\.\/medias\/cartes\/photo-480\.webp"/);
    const etat = lireEtat(site);
    expect(etat.images_a_regulariser).toEqual([]);
    expect(etat.a_corriger.images_non_publiees).toEqual([]);
  }));

  test('crédit absent, case cochée : image publiée, « à régulariser » ; fiche publiée', () => avecConstruction((ecrire) => {
    ecrire('contenus/essai/un/contenu.json', contenuUn({ fichier: '/medias/cartes/photo.jpg', alt: 'Photo', risque_accepte: true }));
  }, (resultat, site) => {
    expect(resultat.status, resultat.stderr).toBe(0);
    expect(carte(site)).toMatch(/<img src="\.\.\/medias\/cartes\/photo-480\.webp"[^>]* alt="Photo"/);
    const etat = lireEtat(site);
    expect(etat.images_a_regulariser.map((i) => [i.fichier, i.fiche])).toEqual([['medias/cartes/photo.jpg', 'contenus/essai/un/contenu.json']]);
    expect(etat.images_a_regulariser[0].correction).toContain('Complétez le crédit');
    expect(etat.comptes.images_a_regulariser).toBe(1);
    expect(etat.a_corriger.images_non_publiees).toEqual([]);
  }));

  test('ni crédit complet ni case cochée : image non publiée (bandeau), « à corriger » ; fiche publiée', () => avecConstruction((ecrire) => {
    ecrire('contenus/essai/un/contenu.json', contenuUn({ fichier: '/medias/cartes/photo.jpg', alt: 'Photo', auteur: 'Quelqu’un' }));
  }, (resultat, site) => {
    expect(resultat.status, resultat.stderr).toBe(0);
    expect(fs.existsSync(path.join(site, 'essai', 'un', 'index.html'))).toBe(true);
    expect(carte(site)).toContain('carte-bandeau');
    expect(carte(site)).not.toContain('<img');
    expect(fs.existsSync(path.join(site, 'medias', 'cartes', 'photo-480.webp'))).toBe(false);
    const [signal] = lireEtat(site).a_corriger.images_non_publiees;
    expect(signal.fichier).toBe('medias/cartes/photo.jpg');
    expect(signal.champ).toBe('Image de la carte');
    expect(signal.correction).toContain('Cochez la case « J’accepte le risque : image publiée sans crédit » ou complétez le crédit');
  }));

  const NON_PUBLIEES = [
    ['licence hors liste, même case cochée', image('medias/cartes/photo.jpg', 'Photo', { licence: 'cc-by', risque_accepte: true }),
      /Licence non acceptée « cc-by » pour medias\/cartes\/photo\.jpg/],
    ['autorisation écrite sans référence', image('medias/cartes/photo.jpg', 'Photo', { licence: 'autorisation-ecrite' }),
      /référence de l’autorisation écrite manquante/],
    ['fichier introuvable', image('medias/cartes/absente.jpg', 'Photo'), /Image introuvable : medias\/cartes\/absente\.jpg/],
  ];
  for (const [nom, img, message] of NON_PUBLIEES) {
    test(`image non publiée, fiche publiée : ${nom}`, () => avecConstruction((ecrire) => {
      ecrire('contenus/essai/un/contenu.json', contenuUn(img));
    }, (resultat, site) => {
      expect(resultat.status, resultat.stderr).toBe(0);
      expect(fs.existsSync(path.join(site, 'essai', 'un', 'index.html'))).toBe(true);
      expect(carte(site)).toContain('carte-bandeau');
      expect(lireEtat(site).a_corriger.images_non_publiees.map((i) => i.message).join('\n')).toMatch(message);
    }));
  }

  test('texte alternatif vide : image décorative, alt=""', () => avecConstruction((ecrire) => {
    ecrire('contenus/essai/un/contenu.json', contenuUn(image('medias/cartes/photo.jpg', '')));
  }, (resultat, site) => {
    expect(resultat.status, resultat.stderr).toBe(0);
    expect(carte(site)).toMatch(/<img src="\.\.\/medias\/cartes\/photo-480\.webp"[^>]* alt=""/);
  }));

  test('image orpheline (téléversée, citée par aucune fiche) : signalée, rien n’est bloqué', () => avecConstruction((ecrire, racine) => {
    fs.copyFileSync(path.join(imagesEssai(), 'photo.jpg'), path.join(racine, 'medias', 'cartes', 'oubliee.jpg'));
  }, (resultat, site) => {
    expect(resultat.status, resultat.stderr).toBe(0);
    expect(lireEtat(site).a_corriger.images_orphelines.map((i) => i.fichier)).toEqual(['medias/cartes/oubliee.jpg']);
    // Les images des brouillons ne sont pas orphelines ; aucune variante n'est publiée pour l'orpheline.
    expect(fs.existsSync(path.join(site, 'medias', 'cartes', 'oubliee-480.webp'))).toBe(false);
  }));
});

// Lot 1h : licences Pexels et Unsplash. Crédit complet seulement avec l'adresse de la page de la photo sur l'hôte de la
// banque (sous-domaines compris). Plus de page de crédits depuis le 11/12/2026 : le crédit reste dans la fiche.
test.describe('licences Pexels et Unsplash (lot 1h)', () => {
  const carte = (site) => fs.readFileSync(path.join(site, 'catalogue', 'index.html'), 'utf8')
    .match(/<a class="carte[^"]*" href="\.\.\/essai\/un\/"[\s\S]*?<\/a>/)[0];
  const COMPLETS = [
    ['pexels', 'https://www.pexels.com/photo/calculatrice-18826194/', 'Pexels'],
    ['pexels', 'https://pexels.com/photo/18826194/', 'Pexels'],
    ['unsplash', 'https://unsplash.com/photos/abc123', 'Unsplash'],
    // 11/12/2026 : photos du bandeau de l'accueil, licence Pixabay.
    ['pixabay', 'https://pixabay.com/photos/engineer-4941354/', 'Pixabay'],
  ];
  for (const [licence, source, banque] of COMPLETS) {
    test(`${licence}, adresse ${new URL(source).host} : crédit complet, publiée sans signalement (${banque})`, () => avecConstruction((ecrire) => {
      ecrire('contenus/essai/un/contenu.json', contenuUn(image('medias/cartes/photo.jpg', 'Calculatrice', { licence, source, auteur: 'Ana Photo' })));
    }, (resultat, site) => {
      expect(resultat.status, resultat.stderr).toBe(0);
      expect(carte(site)).toMatch(/<img src="\.\.\/medias\/cartes\/photo-480\.webp"/);
      expect(lireEtat(site).images_a_regulariser).toEqual([]);
      expect(lireEtat(site).a_corriger.images_non_publiees).toEqual([]);
    }));
  }

  test('sans auteur : crédit complet, image publiée', () => avecConstruction((ecrire) => {
    ecrire('contenus/essai/un/contenu.json', contenuUn(image('medias/cartes/photo.jpg', 'Calculatrice',
      { licence: 'pexels', source: 'https://www.pexels.com/photo/1/', auteur: '' })));
  }, (resultat, site) => {
    expect(resultat.status, resultat.stderr).toBe(0);
    expect(carte(site)).toMatch(/<img src="\.\.\/medias\/cartes\/photo-480\.webp"/);
    expect(lireEtat(site).images_a_regulariser).toEqual([]);
  }));

  const INCOMPLETS = [
    ['sans adresse', { licence: 'pexels', source: '' }, /adresse de la page de la photo sur Pexels manquante/],
    ['hôte étranger', { licence: 'pexels', source: 'https://www.freepik.com/photo/1' }, /hors de pexels\.com : « https:\/\/www\.freepik\.com\/photo\/1 »/],
    ['hôte qui imite', { licence: 'unsplash', source: 'https://unsplash.com.exemple.test/photos/1' }, /hors de unsplash\.com/],
    ['nom qui contient', { licence: 'unsplash', source: 'https://notunsplash.com/photos/1' }, /hors de unsplash\.com/],
    ['adresse d’une autre banque pour Unsplash', { licence: 'unsplash', source: 'https://www.pexels.com/photo/1/' }, /hors de unsplash\.com/],
  ];
  for (const [cas, credit, message] of INCOMPLETS) {
    test(`crédit incomplet (${cas}) : non publiée ; case cochée : « à régulariser »`, () => {
      avecConstruction((ecrire) => {
        ecrire('contenus/essai/un/contenu.json', contenuUn(image('medias/cartes/photo.jpg', 'Calculatrice', { auteur: 'Ana Photo', ...credit })));
      }, (resultat, site) => {
        expect(resultat.status, resultat.stderr).toBe(0);
        expect(carte(site)).toContain('carte-bandeau');
        const [signal] = lireEtat(site).a_corriger.images_non_publiees;
        expect(signal.message).toMatch(message);
        expect(signal.correction).toContain('collez dans « Source de l\'image » l\'adresse de sa page');
      });
      avecConstruction((ecrire) => {
        ecrire('contenus/essai/un/contenu.json', contenuUn(image('medias/cartes/photo.jpg', 'Calculatrice', { ...credit, risque_accepte: true })));
      }, (resultat, site) => {
        expect(resultat.status, resultat.stderr).toBe(0);
        expect(carte(site)).toMatch(/<img src="\.\.\/medias\/cartes\/photo-480\.webp"/);
        expect(lireEtat(site).images_a_regulariser.map((i) => i.message).join('\n')).toMatch(message);
      });
    });
  }
});

// Lot 1h : image enregistrée par Sveltia dans le dossier de la fiche (rubrique Contenus, avant le correctif de
// admin/config.yml) : nom seul, ou chemin relatif au dossier de la fiche.
test.describe('image rangée dans le dossier de sa fiche (lot 1h)', () => {
  const carte = (site) => fs.readFileSync(path.join(site, 'catalogue', 'index.html'), 'utf8')
    .match(/<a class="carte[^"]*" href="\.\.\/essai\/un\/"[\s\S]*?<\/a>/)[0];
  const ranger = (racine, nom = 'calculatrice-18826194.jpg') => fs.copyFileSync(path.join(imagesEssai(), 'photo.jpg'),
    path.join(racine, 'contenus', 'essai', 'un', nom));

  for (const [cas, fichier] of [['nom seul', 'calculatrice-18826194.jpg'], ['chemin relatif', './calculatrice-18826194.jpg'],
    ['chemin depuis la racine', '/contenus/essai/un/calculatrice-18826194.jpg']]) {
    test(`crédit complet (${cas}) : image publiée comme une image de carte, pas orpheline`, () => avecConstruction((ecrire, racine) => {
      ranger(racine);
      ecrire('contenus/essai/un/contenu.json', contenuUn(image(fichier, 'Calculatrice', { licence: 'oeuvre-personnelle', source: '' })));
    }, (resultat, site) => {
      expect(resultat.status, resultat.stderr).toBe(0);
      expect(carte(site)).toMatch(/<img src="\.\.\/medias\/fiches\/contenus\/essai\/un\/calculatrice-18826194-480\.webp"[^>]* alt="Calculatrice"/);
      expect(fs.existsSync(path.join(site, 'medias', 'fiches', 'contenus', 'essai', 'un', 'calculatrice-18826194-480.webp'))).toBe(true);
      const etat = lireEtat(site);
      expect(etat.a_corriger.images_non_publiees).toEqual([]);
      // medias/cartes/photo.jpg n'est plus citée : seule orpheline.
      expect(etat.a_corriger.images_orphelines.map((i) => i.fichier)).toEqual(['medias/cartes/photo.jpg']);
    }));
  }

  test('sans crédit ni case : non publiée, signalée comme les autres (fiches « Ajustements » et « Pied à coulisse »)', () => avecConstruction((ecrire, racine) => {
    ranger(racine);
    ecrire('contenus/essai/un/contenu.json', contenuUn({ fichier: 'calculatrice-18826194.jpg', risque_accepte: false }));
  }, (resultat, site) => {
    expect(resultat.status, resultat.stderr).toBe(0);
    expect(carte(site)).toContain('carte-bandeau');
    const [signal] = lireEtat(site).a_corriger.images_non_publiees;
    expect(signal.fichier).toBe('contenus/essai/un/calculatrice-18826194.jpg');
    expect(signal.message).toContain('sans crédit complet (licence manquante)');
    expect(lireEtat(site).a_corriger.images_orphelines.map((i) => i.fichier)).not.toContain('contenus/essai/un/calculatrice-18826194.jpg');
  }));

  test('case cochée : publiée, « à régulariser »', () => avecConstruction((ecrire, racine) => {
    ranger(racine);
    ecrire('contenus/essai/un/contenu.json', contenuUn({ fichier: 'calculatrice-18826194.jpg', risque_accepte: true }));
  }, (resultat, site) => {
    expect(resultat.status, resultat.stderr).toBe(0);
    expect(carte(site)).toContain('<img src="../medias/fiches/contenus/essai/un/calculatrice-18826194-480.webp"');
    expect(lireEtat(site).images_a_regulariser.map((i) => i.fichier)).toEqual(['contenus/essai/un/calculatrice-18826194.jpg']);
  }));

  test('hors du dossier de la fiche, ou d’un autre format : refusée, fiche publiée', () => avecConstruction((ecrire, racine) => {
    ranger(racine);
    ecrire('contenus/essai/un/contenu.json', contenuUn(image('../deux/calculatrice-18826194.jpg', 'Calculatrice')));
    ecrire('contenus/essai/deux/contenu.json', { id: 'deux', titre: 'Contenu deux', type: 'cours', niveau: 1,
      description: 'Contenu factice pour les tests.', mode: 'natif', image: image('dessin.svg', 'Dessin') });
  }, (resultat, site) => {
    expect(resultat.status, resultat.stderr).toBe(0);
    expect(fs.existsSync(path.join(site, 'essai', 'un', 'index.html'))).toBe(true);
    const messages = lireEtat(site).a_corriger.images_non_publiees.map((i) => i.message).join('\n');
    expect(messages).toContain('../deux/calculatrice-18826194.jpg');
    expect(messages).toContain('dessin.svg');
    expect(messages).toMatch(/medias\/cartes\/, de medias\/illustrations\/ ou du dossier de la fiche est attendue/);
  }));

  test('image du dossier d’une fiche que plus rien ne cite : orpheline ; celle qu’affiche une page du dossier ne l’est pas', () => avecConstruction((ecrire, racine) => {
    ranger(racine, 'oubliee.jpg');
    ranger(racine, 'figure.jpg');
    ecrire('contenus/essai/un/index.html', '<p>Contenu factice.</p>\n<img src="figure.jpg" alt="Figure">\n');
  }, (resultat, site) => {
    expect(resultat.status, resultat.stderr).toBe(0);
    const orphelines = lireEtat(site).a_corriger.images_orphelines;
    expect(orphelines.map((i) => i.fichier)).toEqual(['contenus/essai/un/oubliee.jpg']);
    expect(orphelines[0].correction).toContain('dossier d\'une fiche');
  }));
});

test('fichier autonome qui charge une ressource extérieure : annale retenue, le reste se construit', () => avecConstruction((ecrire) => {
  ecrire('medias/depots/essai-relu.html', AUTONOME('Annale essai-relu')
    .replace('</head>', '<script src="https://cdn.exemple.com/outil.js"></script>\n</head>'));
}, (resultat, site) => {
  expect(resultat.status, resultat.stderr).toBe(0);
  const [retenue] = lireEtat(site).a_corriger.fiches_retenues;
  expect(retenue.fiche).toBe('annales/essai-relu.json');
  expect(retenue.erreurs[0].champ).toBe('Fichier HTML du sujet');
  expect(retenue.erreurs[0].message).toMatch(/medias\/depots\/essai-relu\.html, ligne 7 : ressource extérieure interdite \(<script src>\) : https:\/\/cdn\.exemple\.com\/outil\.js/);
  expect(fs.existsSync(path.join(site, 'annales', 'essai-relu'))).toBe(false);
  expect(fs.existsSync(path.join(site, 'essai', 'un', 'index.html'))).toBe(true);
}));

// --------------------------------------------------------------------------------------------------------------
test('annale « brouillon » : aucune page, aucune carte, absente du sitemap ; « relu » : publiée partout', () => avecConstruction(null, (resultat, site) => {
  expect(resultat.status, resultat.stderr).toBe(0);
  expect(fs.existsSync(path.join(site, 'annales', 'essai-brouillon'))).toBe(false);
  expect(fs.existsSync(path.join(site, 'essai', 'cinq'))).toBe(false);
  for (const [fichier, texte] of textesDuSite(site)) {
    expect(texte, fichier).not.toContain('Xylophage');
    expect(texte, fichier).not.toContain('essai-brouillon');
  }
  // L'annale relue : sa page, l'index, la filière, le catalogue, l'accueil, le sitemap.
  expect(fs.existsSync(path.join(site, 'annales', 'essai-relu', 'index.html'))).toBe(true);
  const lien = 'annales/essai-relu/';
  for (const page of ['annales/index.html', 'annales/si/index.html', 'catalogue/index.html', 'index.html']) {
    expect(fs.readFileSync(path.join(site, page), 'utf8'), page).toContain(lien);
  }
  expect(fs.readFileSync(path.join(site, 'sitemap.xml'), 'utf8')).toContain(`industrie.education/${lien}</loc>`);
  // Le contenu autonome créé à plat par le back-office est publié à son adresse, enveloppé.
  const quatre = fs.readFileSync(path.join(site, 'essai', 'quatre', 'index.html'), 'utf8');
  expect(quatre).toContain('<!-- début de l’enveloppe industrie.education -->');
  expect(quatre).toContain('<h1>Contenu quatre</h1>');
}));

test('afficher_origine à false : diplôme, épreuve et session n’apparaissent dans aucune page générée', () => avecConstruction(null, (resultat, site) => {
  expect(resultat.status, resultat.stderr).toBe(0);
  for (const [fichier, texte] of textesDuSite(site)) {
    for (const mot of ['Zéphyr', 'Quokka', '1987']) expect(texte, `${fichier} : ${mot}`).not.toContain(mot);
  }
}));

test('afficher_origine à true : l’origine apparaît dans la fiche, le titre et l’index', () => avecConstruction((ecrire) => {
  ecrire('annales/essai-relu.json', annale('essai-relu', { origine: ORIGINE, afficher_origine: true }));
}, (resultat, site) => {
  expect(resultat.status, resultat.stderr).toBe(0);
  const page = fs.readFileSync(path.join(site, 'annales', 'essai-relu', 'index.html'), 'utf8');
  const titre = page.match(/<title>([^<]*)<\/title>/)[1];
  expect(titre).toContain('Brevet Zéphyr 1987 Épreuve Quokka');
  const fiche = page.match(/<section class="enveloppe-fiche"[\s\S]*?<\/section>/)[0];
  expect(fiche).toContain('<dt>Origine</dt>');
  expect(fiche).toContain('Brevet Zéphyr 1987 Épreuve Quokka');
  expect(fs.readFileSync(path.join(site, 'annales', 'index.html'), 'utf8')).toContain('Brevet Zéphyr 1987 Épreuve Quokka');
}));

test('19/12/2026 : annale au titre « <filière> <année> - <système> » sans adresse : publiée sous sujet-corrige-…, renvoi depuis l’id', () => avecConstruction((ecrire) => {
  ecrire('annales/essai-relu.json', annale('essai-relu', { titre: 'BTS MS 2026 - Système d’essai' }));
}, (resultat, site) => {
  expect(resultat.status, resultat.stderr).toBe(0);
  const page = fs.readFileSync(path.join(site, 'annales', 'sujet-corrige-bts-ms-2026-essai-relu', 'index.html'), 'utf8');
  expect(page).toContain('<h1');
  const renvoi = fs.readFileSync(path.join(site, 'annales', 'essai-relu', 'index.html'), 'utf8');
  expect(renvoi).toMatch(/http-equiv="refresh" content="0; ?url=[^"]*annales\/sujet-corrige-bts-ms-2026-essai-relu\/"/);
}));

test('19/12/2026 : tiret long d’une fiche signalé ; maillage cours ↔ exercices de la collection ; session dans le fil d’Ariane', () => avecConstruction((ecrire) => {
  ecrire('contenus/essai/cours-essai/contenu.json', {
    id: 'cours-essai', titre: 'Cours d’essai — avec tiret long', type: 'cours', niveau: 1, description: 'Cours factice pour le maillage.',
    mode: 'natif', statut: 'relu',
  });
  ecrire('contenus/essai/cours-essai/index.html', '<p>Cours factice.</p>\n');
  ecrire('annales/essai-relu.json', annale('essai-relu', { titre: 'BTS MS 2026 - Système d’essai', origine: { diplome: 'BTS MS', epreuve: 'E4', session: 2026 }, afficher_origine: true }));
}, (resultat, site) => {
  expect(resultat.status, resultat.stderr).toBe(0);
  const signal = lireEtat(site).a_corriger.a_completer.find((f) => f.id === 'cours-essai');
  expect(signal.avertissements.map((a) => a.message).join('\n')).toContain('Tiret long « — » dans le champ « titre »');
  const cours = fs.readFileSync(path.join(site, 'essai', 'cours-essai', 'index.html'), 'utf8');
  expect(cours).toMatch(/S’entraîner : <a href="[^"]*essai\/quatre\/">Contenu quatre<\/a> \(exercice\)/);
  const exercice = fs.readFileSync(path.join(site, 'essai', 'quatre', 'index.html'), 'utf8');
  // Trois cours au plus (le dépôt factice en a quatre dans la collection).
  expect(exercice.match(/<p class="contenu-annales">Revoir le cours : (.*?)<\/p>/)[1].match(/<a /g)).toHaveLength(3);
  const annalePage = fs.readFileSync(path.join(site, 'annales', 'sujet-corrige-bts-ms-2026-essai-relu', 'index.html'), 'utf8');
  expect(annalePage).toMatch(/"name":"2026"/);
}));

// --------------------------------------------------------------------------------------------------------------
test.describe('site factice illustré, dans le navigateur', () => {
  let racine;
  let serveur;

  test.beforeAll(async () => {
    racine = depotIllustre();
    const resultat = construire(racine);
    if (resultat.status !== 0) throw new Error(resultat.stderr);
    serveur = await servirSite(path.join(racine, '_site'), 4191 + test.info().workerIndex);
  });

  test.afterAll(() => {
    if (serveur) serveur.arreter();
    if (racine) fs.rmSync(racine, { recursive: true, force: true });
  });

  for (const largeur of [1280, 360]) {
    test(`cartes à ${largeur} px : image (alt, srcset, dimensions, chargement différé) ou bandeau, même hauteur`, async ({ page }) => {
      await page.setViewportSize({ width: largeur, height: 900 });
      await page.goto(`${serveur.adresse}catalogue/`);
      const avec = page.locator('a.carte[href$="essai/un/"]');
      const sans = page.locator('a.carte[href$="essai/deux/"]');
      const image = avec.locator('.carte-image img');
      await expect(image).toHaveAttribute('alt', 'Photo d’essai : disques colorés');
      await expect(image).toHaveAttribute('srcset', /photo-480\.webp 480w, .*photo-960\.webp 960w/);
      await expect(image).toHaveAttribute('width', '480');
      await expect(image).toHaveAttribute('height', '270');
      await expect(image).toHaveAttribute('loading', 'lazy');
      await expect(sans.locator('.carte-bandeau')).toBeVisible();
      await expect(sans.locator('img')).toHaveCount(0);
      await image.scrollIntoViewIfNeeded();
      await expect(image).toHaveJSProperty('complete', true);
      const hauteur = async (l) => (await l.boundingBox()).height;
      const h1 = await hauteur(avec.locator('.carte-image'));
      const h2 = await hauteur(sans.locator('.carte-bandeau'));
      expect(Math.abs(h1 - h2)).toBeLessThanOrEqual(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    });
  }

  test('image de carte ≤ 40 Ko (480 px), variantes WebP', () => {
    const cartes = path.join(racine, '_site', 'medias', 'cartes');
    const variantes = fs.readdirSync(cartes);
    expect(variantes.sort()).toEqual(['photo-480.webp', 'photo-960.webp', 'transparente-480.webp', 'transparente-960.webp']);
    for (const v of variantes.filter((f) => f.endsWith('-480.webp'))) {
      expect(fs.statSync(path.join(cartes, v)).size, v).toBeLessThanOrEqual(40 * 1000);
    }
    // Les originaux ne sont pas publiés.
    expect(fs.existsSync(path.join(racine, '_site', 'medias', 'cartes', 'photo.jpg'))).toBe(false);
  });

  // Accueil immersif (11/12/2026) : la planche de l'accueil n'est plus affichée (photos du bandeau, catalogue/accueil.json) ;
  // poids et contraste du bandeau sont vérifiés sur le site réel (tests/poids.spec.js, tests/titre.spec.js).

  test('planche de thème et vignette ; sans planche, rendu inchangé', async ({ page }) => {
    await page.goto(`${serveur.adresse}mecanique/`);
    await expect(page.locator('.bande .illustration-theme')).toBeVisible();
    await page.goto(`${serveur.adresse}energie/`);
    await expect(page.locator('.illustration-theme')).toHaveCount(0);
  });

  test('mentions légales liées depuis le pied de page, sans liste de crédits (11/12/2026)', async ({ page }) => {
    await page.goto(serveur.adresse);
    await page.locator('.site-pied').getByRole('link', { name: 'Mentions légales' }).click();
    await expect(page.locator('h1')).toHaveText('Mentions légales');
    await expect(page.locator('#credits, .credits')).toHaveCount(0);
    await expect(page.locator('#sources-et-licences')).toBeVisible();
    await expect(page.locator('#propriete')).toHaveCount(0); // blocs retirés le 13/12/2026, une ligne reste
    // La source de chaque annale reste citée sur sa propre page (attribution exigée par les licences des sujets).
    await page.goto(`${serveur.adresse}annales/essai-relu/`);
    await expect(page.locator('.enveloppe-fiche-credit')).toHaveText(
      'D’après un document publié par Éditeur d’essai, Licence Ouverte 2.0. Adaptation : industrie.education.');
  });
});
