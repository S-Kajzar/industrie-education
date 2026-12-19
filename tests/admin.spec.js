// Back-office /admin/ (lot 1d, TRAME § 9 ; lot 1e) : Sveltia CMS servi par le site.
//   - admin/config.yml : rubriques, chemins existants, clés techniques cachées, listes fermées identiques à celles de
//     la construction ; la conformité des données RÉELLES (clés, format) est contrôlée sans navigateur
//     (outils/conformite-admin.js, tests/conformite.spec.js) depuis le lot 1f ;
//   - _site/admin/ : copié depuis le paquet npm, hors du site public (noindex, sitemap, robots.txt, aucun lien) ;
//   - dans le navigateur, sans GitHub (appels extérieurs bloqués) : script servi par le site, écran de connexion en
//     français, aucune erreur JavaScript, configuration acceptée par le validateur du paquet lui-même ;
//   - en mode « dépôt local » (tests/depot-local.js), sur le dépôt d'essai figé tests/donnees/depot-admin/ (lot 1f) :
//     chaque fiche s'ouvre, un enregistrement ne change que le champ modifié, une annale se dépose depuis un
//     téléphone, un fichier de plus de 5 Mo est refusé ; chaque lecture qui suit un enregistrement l'attend
//     (expect.poll) ;
//   - lot 1e : rubrique « Dépôt rapide », source obligatoire, crédit et case de risque avec chaque image, rubrique
//     « Crédits » retirée ; bandeau d'état et champ « Tester le fichier » : tests/bandeau.spec.js.
//   - lot 1h : une image choisie dans une fiche (Contenus, Annales, planche d'un thème) est rangée dans medias/, jamais à
//     côté de la fiche ; dépôt rapide en liste de ressources (fichier HTML, image et crédit).
// Un vrai enregistrement sur GitHub (API GraphQL) n'est pas joignable depuis les tests : recette de Sébastien.
// Suite « code » (tests/suites.js) : rien ici ne dépend du contenu réel du dépôt.
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const YAML = require('yaml');
const { test, expect } = require('@playwright/test');
const {
  DEPOT, SITE, site, themes, publics, pagesConstruites, fichierDePage, depotFactice, construire,
} = require('./outils');
const { configuration, fichiersGeres, formater } = require('../outils/format-donnees');
const {
  DEPOT_ADMIN, lireDepotAdmin, preparerDepotLocal, lireDepotLocal, lireJSONDepotLocal, listerDepotLocal, enregistrerFiche,
} = require('./depot-local');

// Dépôt d'essai figé (lot 1f) : fiches et catalogue lus là, jamais dans le contenu réel.
const essai = (rel) => JSON.parse(lireDepotAdmin(rel));
const ANNALES_ESSAI = fs.readdirSync(path.join(DEPOT_ADMIN, 'annales')).filter((f) => f.endsWith('.json')).sort()
  .map((f) => essai(`annales/${f}`));

const SOURCE = fs.readFileSync(path.join(DEPOT, 'admin', 'config.yml'), 'utf8');
const CONFIG = configuration();
const collection = (nom) => CONFIG.collections.find((c) => c.name === nom);
const champ = (champs, nom) => champs.find((c) => c.name === nom);
const options = (c) => c.options.map((o) => (typeof o === 'object' ? o.value : o));

// Listes fermées de la construction, lues dans le code lui-même.
const CONSTANTES = JSON.parse(spawnSync('python3', ['-c', [
  'import json, sys', `sys.path.insert(0, ${JSON.stringify(path.join(DEPOT, 'outils'))})`, 'import construire as c',
  'import annale as a',
  'print(json.dumps({"types": list(c.TYPES), "niveaux": list(c.NIVEAUX), "licences": list(c.LICENCES),'
  + ' "statuts": list(c.STATUTS), "identifiant": c.IDENTIFIANT.pattern, "licences_annale": list(a.LICENCES_ANNALE),'
  + ' "a_venir": list(c.A_VENIR), "taille_max": a.TAILLE_MAX, "reserves": list(c.NOMS_RESERVES)}))',
].join('\n')], { encoding: 'utf8' }).stdout);

// Clés techniques volontairement non modifiables dans le back-office (champs cachés, recopiés tels quels).
const TECHNIQUES = {
  annales: ['adresse', 'nouvelle_version'],
  contenus: ['nouvelle_version', 'mode', 'source', 'ex', 'ancre', 'module', 'adresse', 'aussi_dans', 'section', 'ouvrir_ancre'],
  reglages: ['nom', 'base', 'origine', 'indexnow', 'adresses', 'hebergeur'],
};

// --------------------------------------------------------------------------------------------------------------
test.describe('admin/config.yml', () => {
  test('commence par le lien vers son schéma ; YAML sans erreur', () => {
    expect(SOURCE.split('\n')[0]).toBe('# yaml-language-server: $schema=https://unpkg.com/@sveltia/cms/schema/sveltia-cms.json');
    expect(YAML.parseDocument(SOURCE, { merge: true }).errors.map((e) => e.message)).toEqual([]);
  });

  test('GitHub, ce dépôt, branche main, connexion par jeton seulement, commits directs et en français', () => {
    expect(CONFIG.backend).toMatchObject({ name: 'github', repo: 'S-Kajzar/industrie-education', branch: 'main', auth_methods: ['token'] });
    expect(CONFIG.backend.skip_ci).toBeUndefined();
    expect(CONFIG.publish_mode).toBeUndefined();
    const messages = CONFIG.backend.commit_messages;
    expect(Object.keys(messages).sort()).toEqual(['create', 'delete', 'deleteMedia', 'update', 'uploadMedia']);
    expect(messages.update).toBe('{{collection}} : mise à jour de {{slug}}');
    for (const m of Object.values(messages)) expect(m).toMatch(/ : (création|mise à jour|suppression|ajout) de /);
  });

  test('rubriques dans l’ordre, chacune avec sa ligne d’aide ; Accueil avec « à la une » et « à venir »', () => {
    expect(CONFIG.collections.map((c) => c.label))
      .toEqual(['Dépôt rapide', 'Annales', 'Contenus', 'Accueil', 'Notions', 'Thèmes', 'Réglages du site']);
    // Lot 1e : plus de rubrique « Crédits » ; le crédit se saisit avec chaque image.
    expect(CONFIG.collections.filter((c) => /crédit/i.test(c.label) || c.file === 'medias/CREDITS.json')).toEqual([]);
    for (const c of CONFIG.collections) expect(c.description, c.label).toBeTruthy();
    expect(collection('accueil').files.map((f) => f.name)).toEqual(['a-la-une', 'a-venir']);
  });

  test('chaque rubrique et chaque dossier de médias pointe vers un fichier ou un dossier existant', () => {
    const existe = (rel, dossier) => {
      const cible = path.join(DEPOT, rel.replace(/^\//, ''));
      return fs.existsSync(cible) && fs.statSync(cible)[dossier ? 'isDirectory' : 'isFile']();
    };
    for (const c of CONFIG.collections) {
      if (c.folder) expect(existe(c.folder, true), c.folder).toBe(true);
      if (c.file) expect(existe(c.file, false), c.file).toBe(true);
      for (const f of c.files || []) expect(existe(f.file, false), f.file).toBe(true);
    }
    expect(existe(CONFIG.media_folder, true)).toBe(true);
    for (const a of CONFIG.asset_collections) expect(existe(a.media_folder, true), a.media_folder).toBe(true);
    expect(CONFIG.asset_collections.map((a) => a.media_folder)).toEqual(['medias/cartes', 'medias/illustrations', 'medias/depots', 'medias/import']);
    (function parcourir(champs) {
      for (const c of champs) {
        if (c.media_folder) expect(existe(c.media_folder, true), c.media_folder).toBe(true);
        if (c.fields) parcourir(c.fields);
      }
    }(CONFIG.collections.flatMap((c) => [...(c.fields || []), ...(c.files || []).flatMap((f) => f.fields)])));
  });

  test('clés techniques en champs cachés ; chaque fichier de données relève d’une seule rubrique', () => {
    // Les clés des données réelles sont comparées à la configuration sans navigateur : tests/conformite.spec.js.
    const caches = (champs) => champs.filter((c) => c.widget === 'hidden').map((c) => c.name);
    expect(caches(collection('annales').fields)).toEqual(TECHNIQUES.annales);
    expect(caches(collection('contenus').fields)).toEqual(TECHNIQUES.contenus);
    expect(caches(collection('reglages').files[0].fields)).toEqual(TECHNIQUES.reglages);
    // Les fichiers modifiés par le back-office le sont chacun par une seule rubrique.
    const fichiers = fichiersGeres(CONFIG, DEPOT_ADMIN).map(([f]) => f);
    expect(new Set(fichiers).size).toBe(fichiers.length);
  });

  test('listes fermées identiques à celles de outils/construire.py, outils/annale.py et catalogue/', () => {
    const a = collection('annales').fields;
    const c = collection('contenus').fields;
    expect(options(champ(c, 'type'))).toEqual(CONSTANTES.types);
    expect(options(champ(c, 'niveau'))).toEqual(CONSTANTES.niveaux);
    expect(options(champ(c, 'statut'))).toEqual(CONSTANTES.statuts);
    expect(options(champ(a, 'statut'))).toEqual(CONSTANTES.statuts);
    expect(options(champ(a, 'publics'))).toEqual(publics.map((p) => p.id));
    expect(options(champ(a, 'theme'))).toEqual(themes.map((t) => t.id));
    expect(options(champ(champ(a, 'source').fields, 'licence'))).toEqual(CONSTANTES.licences_annale);
    // Licence de chaque image (cartes, planches des thèmes, de Labo et Maquettes, de l'accueil) : liste fermée.
    const planches = [champ(collection('themes').fields, 'illustration'),
      champ(collection('accueil').files.find((f) => f.name === 'a-venir').fields[0].fields, 'illustration'),
      champ(collection('reglages').files[0].fields, 'illustration_accueil')];
    const ressources = champ(collection('depot-rapide').fields, 'ressources');
    for (const image of [champ(a, 'image'), champ(c, 'image'), ressources, ...planches]) {
      expect(options(champ(image.fields, 'licence'))).toEqual(CONSTANTES.licences);
    }
    expect(collection('accueil').files.find((f) => f.name === 'a-venir').fields.map((f) => f.name)).toEqual(CONSTANTES.a_venir);
    for (const champs of [a, c, collection('notions').fields]) {
      expect(new RegExp(champ(champs, 'id').pattern[0]).source).toBe(new RegExp(CONSTANTES.identifiant).source);
      expect(champ(champs, 'id').pattern[1]).toMatch(/^Minuscules sans accent/);
    }
    // Notions choisies dans la liste de catalogue/notions.json (rubrique « Notions »).
    for (const champs of [a, c]) {
      expect(champ(champs, 'notions')).toMatchObject({ widget: 'relation', collection: 'notions', value_field: 'id', multiple: true });
    }
    expect(collection('notions').file).toBe('catalogue/notions.json');
    // Statut sans valeur par défaut pour les contenus : Sveltia l'appliquerait aussi aux fiches existantes.
    expect(champ(c, 'statut').default).toBeUndefined();
    expect(champ(a, 'statut').default).toBe('brouillon');
  });

  test('aucun champ éditorial requis ; des motifs seulement de format, sur des champs facultatifs (lot 1g)', () => {
    // Sveltia rend un champ obligatoire tant que « required: false » n'est pas écrit.
    const EDITORIAUX = {
      annales: ['titre', 'presentation', 'image', 'publics', 'theme', 'notions', 'notions_proposees', 'requetes',
        'pistes_image', 'duree_min', 'origine', 'afficher_origine', 'source', 'mis_a_jour'],
      contenus: ['titre', 'niveau', 'duree_min', 'description', 'theme', 'publics', 'mots_cles', 'requetes', 'notions',
        'notions_proposees', 'pistes_image', 'image', 'fichier', 'statut'],
    };
    for (const [nom, champs] of Object.entries(EDITORIAUX)) {
      for (const c of champs) expect(champ(collection(nom).fields, c).required, `${nom} › ${c}`).toBe(false);
    }
    for (const sous of champ(collection('annales').fields, 'source').fields) expect(sous.required, `source › ${sous.name}`).toBe(false);
    for (const sous of champ(collection('annales').fields, 'origine').fields) expect(sous.required, `origine › ${sous.name}`).toBe(false);
    // Plus aucune longueur imposée.
    for (const [nom, c] of [['annales', 'titre'], ['annales', 'presentation'], ['contenus', 'titre'], ['contenus', 'description']]) {
      expect(champ(collection(nom).fields, c).pattern, `${nom} › ${c}`).toBeUndefined();
    }
    // Les motifs qui restent : le format d'un identifiant, d'une adresse, d'un courriel. Hors identifiants (adresse de
    // la page), ils portent tous sur des champs facultatifs : Sveltia ne les contrôle que sur un champ rempli.
    const motifs = [];
    (function parcourir(champs, ou) {
      for (const c of champs || []) {
        if (c.pattern) motifs.push({ ou: `${ou}${c.name}`, requis: c.required !== false, motif: c.pattern[0] });
        parcourir(c.fields, `${ou}${c.name} › `);
        if (c.field) parcourir([c.field], `${ou}${c.name} › `);
      }
    }(CONFIG.collections.flatMap((c) => [...(c.fields || []), ...(c.files || []).flatMap((f) => f.fields)]), ''));
    expect(motifs.length).toBeGreaterThan(5);
    for (const m of motifs) {
      expect(m.motif, m.ou).toMatch(/\[a-z0-9\]|https|@|0-9a-fA-F/);
      // Exceptions : l'identifiant (adresse de la page, d'une fiche ou d'une famille, lot 3a) et un élément de liste,
      // qui n'existe que s'il est rempli.
      // Chantier Labo : les outils d'une rubrique (« labo › contenus › contenu ») sont aussi des éléments de liste.
      if (!['id', 'contenus › contenu', 'familles › id'].includes(m.ou) && !m.ou.endsWith(' › contenus › contenu')) expect(m.requis, `${m.ou} : un motif sur un champ facultatif`).toBe(false);
    }
    const [motifUrl] = champ(champ(collection('annales').fields, 'source').fields, 'url').pattern;
    expect(new RegExp(motifUrl).test('https://sti.eduscol.education.fr/sujet.docx')).toBe(true);
    expect(new RegExp(motifUrl).test('https://sssssssssssssssssssssssssssssssssss')).toBe(false);
  });

  test('images : texte alternatif et crédit facultatifs, case de risque décochée par défaut (lot 1e)', () => {
    const planches = [champ(collection('themes').fields, 'illustration'),
      champ(collection('accueil').files.find((f) => f.name === 'a-venir').fields[0].fields, 'illustration'),
      champ(collection('reglages').files[0].fields, 'illustration_accueil')];
    for (const image of [champ(collection('annales').fields, 'image'), champ(collection('contenus').fields, 'image'), ...planches]) {
      expect(image.required, image.name).toBe(false);
      expect(image.fields.map((f) => f.name)).toEqual(['fichier', 'alt', 'licence', 'source', 'auteur', 'reference_autorisation', 'risque_accepte']);
      for (const f of image.fields) expect(f.required, `${image.name}.${f.name}`).toBe(false);
      const risque = champ(image.fields, 'risque_accepte');
      expect(risque).toMatchObject({ widget: 'boolean', label: 'J\'accepte le risque : image publiée sans crédit',
        hint: 'À régulariser dès que possible ; la case ne couvre que l\'absence de crédit.' });
      expect(risque.default === undefined || risque.default === false).toBe(true);
    }
  });

  test('« Dépôt rapide » : 1 à 10 ressources (fichier HTML seul requis, image et crédit facultatifs) ; type, filières, thème, collection, source et « déjà relus » facultatifs (lots 1e, 1g, 1h)', () => {
    const depot = collection('depot-rapide');
    expect(depot).toMatchObject({ label: 'Dépôt rapide', folder: 'medias/import', create: true });
    expect(depot.fields.map((f) => f.name)).toEqual(['ressources', 'type', 'publics', 'theme', 'collection', 'source', 'deja_relus']);
    const ressources = depot.fields[0];
    expect(ressources).toMatchObject({ widget: 'list', min: 1, max: 10 });
    expect(ressources.required).toBeUndefined();
    // Résumé : nom du fichier HTML, puis « + image » (transformation nom_fichier, admin/admin.js).
    expect(ressources.summary).toBe("{{fields.fichier | nom_fichier}}{{fields.image | ternary(' + image', '')}}");
    expect(fs.readFileSync(path.join(DEPOT, 'admin', 'admin.js'), 'utf8')).toContain("registerStringTransformation('nom_fichier'");
    expect(ressources.fields.map((f) => f.name)).toEqual(['fichier', 'image', 'alt', 'licence', 'source', 'auteur',
      'reference_autorisation', 'risque_accepte']);
    const [fichier, image, ...credit] = ressources.fields;
    expect(fichier).toMatchObject({ widget: 'file', choose_url: false, media_folder: '/medias/import' });
    expect(fichier.required).toBeUndefined();
    expect(fichier.accept.split(',')).toContain('.html');
    expect(image).toMatchObject({ widget: 'image', required: false, choose_url: false, media_folder: '/medias/import' });
    expect(image.accept.split(',').sort()).toEqual(['.jpeg', '.jpg', '.png', '.webp']);
    for (const f of credit) expect(f.required, f.name).toBe(false);
    // Mêmes champs de crédit, mêmes aides, que l'image de carte d'une fiche.
    expect(credit).toEqual(champ(collection('annales').fields, 'image').fields.slice(1));
    expect(champ(credit, 'risque_accepte').default).toBeUndefined();
    for (const f of depot.fields.slice(1)) expect(f.required, f.name).toBe(false);
    expect(options(champ(depot.fields, 'type'))).toEqual(['exercice', 'annale']);
    expect(options(champ(depot.fields, 'publics'))).toEqual(publics.map((p) => p.id));
    expect(options(champ(depot.fields, 'theme'))).toEqual(themes.map((x) => x.id));
    expect(champ(depot.fields, 'source').fields.map((f) => f.name)).toEqual(['editeur', 'url', 'licence']);
    expect(champ(depot.fields, 'deja_relus')).toMatchObject({ widget: 'boolean', default: false,
      label: 'Déjà relus et testés : publier dès l\'import' });
    // Valeurs par défaut des Réglages du site : mêmes champs, même listes.
    const defauts = champ(collection('reglages').files[0].fields, 'depot_rapide');
    expect(defauts).toMatchObject({ widget: 'object', required: false, label: 'Valeurs par défaut du dépôt rapide' });
    expect(defauts.fields.map((f) => f.name)).toEqual(['type', 'publics', 'theme', 'collection', 'source']);
    for (const f of defauts.fields) expect(f.required, f.name).toBe(false);
    // Mots-clés des thèmes (thème proposé à l'import) et synonymes des notions : facultatifs.
    expect(champ(collection('themes').fields, 'mots_cles')).toMatchObject({ widget: 'list', required: false });
    expect(champ(collection('notions').fields, 'synonymes')).toMatchObject({ widget: 'list', required: false });
    // Nouvelle version d'une fiche : champ caché, lien de téléchargement, case de validation.
    for (const nom of ['annales', 'contenus']) {
      const champs = collection(nom).fields;
      expect(champ(champs, 'nouvelle_version').widget).toBe('hidden');
      // Lien « Télécharger pour tester » et case « Valider la nouvelle version » (admin/admin.js) : la case n'écrit
      // rien tant qu'elle est décochée (tests/bandeau.spec.js).
      expect(champ(champs, 'valider_nouvelle_version')).toMatchObject({ widget: 'telecharger', label: 'Tester le fichier', required: false });
    }
  });

  test('médias : mêmes dossiers, 5 Mo comme outils/annale.py, ni banques d’images ni transformations', () => {
    expect(CONFIG.media_libraries.default.config.max_file_size).toBe(CONSTANTES.taille_max);
    expect(CONFIG.media_libraries.stock_assets).toBe(false);
    // Aucune bibliothèque de banque d'images (recherche intégrée : lot ultérieur, elle ajouterait des hôtes), aucune
    // transformation d'image ni traduction automatique. Lot 1h : « pexels » et « unsplash » ne sont que deux valeurs de
    // la liste des licences ; les aides citent les banques interdites. 11/12/2026 : « pixabay » aussi (photos de l'accueil),
    // seulement comme valeur de licence : aucune bibliothèque ni recherche intégrée.
    expect(JSON.stringify(CONFIG.media_libraries)).not.toMatch(/pexels|pixabay|unsplash/i);
    expect(JSON.stringify(CONFIG, (cle, valeur) => (cle === 'hint' || (cle === 'value' && valeur === 'pixabay') || (cle === 'label' && valeur === 'Licence Pixabay') ? undefined : valeur))).not.toMatch(/transformations|pixabay|translator/i);
    const fichier = champ(collection('annales').fields, 'fichier');
    expect(fichier).toMatchObject({ widget: 'file', choose_url: false, media_folder: '/medias/depots' });
    expect(fichier.accept.split(',')).toContain('.html');
  });

  test('adresse du site et liens « Afficher sur le site en ligne » accordés à site.json (à revoir à la bascule)', () => {
    expect(CONFIG.site_url).toBe(`${site.origine}${site.base}`);
    const base = site.base.replace(/^\//, '');
    for (const c of [collection('annales'), collection('contenus')]) expect(c.preview_path.startsWith(base), c.name).toBe(true);
  });
});

// --------------------------------------------------------------------------------------------------------------
test.describe('_site/admin/ : construit, hors du site public', () => {
  const ADMIN = path.join(SITE, 'admin');

  test('script et morceaux du paquet (sans .map), traduction, configuration, page', () => {
    for (const f of ['index.html', 'sveltia-cms.js', 'config.yml', 'locales/fr.json', 'LICENSE.txt', 'modules/transliterate/index.js', 'modules/transliterate/license', 'modules/exifr/dist/lite.esm.mjs', 'modules/exifr/LICENSE']) {
      expect(fs.existsSync(path.join(ADMIN, f)), f).toBe(true);
    }
    const morceaux = fs.readdirSync(path.join(ADMIN, 'chunks'), { recursive: true });
    expect(morceaux.filter((f) => f.endsWith('.js')).length).toBeGreaterThan(3);
    expect(fs.readdirSync(ADMIN, { recursive: true }).filter((f) => f.endsWith('.map'))).toEqual([]);
    expect(fs.readFileSync(path.join(ADMIN, 'config.yml'), 'utf8')).toBe(SOURCE);
    const page = fs.readFileSync(path.join(ADMIN, 'index.html'), 'utf8');
    expect(page).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(page).toContain('<title>Administration - industrie.education</title>');
    expect(page).toContain('<script src="./sveltia-cms.js"></script>');
    expect(page).toContain(`<link rel="cms-config-url" type="application/yaml" href="${site.base}admin/config.yml">`);
    expect(page).not.toMatch(/<script[^>]+src="https?:/);
  });

  test('absent du sitemap, interdit dans robots.txt, jamais lié depuis une page publique', () => {
    expect(fs.readFileSync(path.join(SITE, 'sitemap.xml'), 'utf8')).not.toContain('/admin/');
    expect(fs.readFileSync(path.join(SITE, 'robots.txt'), 'utf8')).toMatch(new RegExp(`^Disallow: ${site.base}admin/$`, 'm'));
    for (const chemin of pagesConstruites()) {
      expect(fs.readFileSync(fichierDePage(chemin), 'utf8'), chemin).not.toMatch(/href="[^"]*admin\/?"/);
    }
  });

  test('la construction s’arrête si le paquet @sveltia/cms manque, avec la marche à suivre', () => {
    const racine = depotFactice();
    try {
      const r = construire(racine, { INDUSTRIE_SVELTIA: path.join(os.tmpdir(), 'paquet-absent') });
      expect(r.status).toBe(1);
      expect(r.stderr).toContain('le paquet npm @sveltia/cms est introuvable');
      expect(r.stderr).toContain('npm ci');
    } finally {
      fs.rmSync(racine, { recursive: true, force: true });
    }
  });

  test('admin, classe et compte sont des noms réservés', () => {
    for (const nom of ['admin', 'classe', 'compte']) {
      expect(CONSTANTES.reserves).toContain(nom);
      const racine = depotFactice((ecrire) => ecrire(`contenus/${nom}/collection.json`, {
        titre: 'Essai', theme: 'mecanique', publics: ['si'], description: 'Collection factice.',
      }));
      try {
        const r = construire(racine);
        expect(r.status, nom).toBe(0);
        const etat = JSON.parse(fs.readFileSync(path.join(racine, '_site', 'admin', 'etat.json'), 'utf8'));
        expect(JSON.stringify(etat.a_corriger.fiches_retenues)).toContain(`Nom de collection réservé : « ${nom} »`);
      } finally {
        fs.rmSync(racine, { recursive: true, force: true });
      }
    }
  });
});

// --------------------------------------------------------------------------------------------------------------
// Dans le navigateur. Les appels vers un autre hôte que le site sont bloqués (GitHub n'est pas joignable ici).
async function ouvrirAdmin(browser, baseURL, options = {}) {
  const contexte = await browser.newContext({ locale: 'en-US', viewport: { width: 1280, height: 900 }, ...options });
  const origine = new URL(baseURL).origin;
  await contexte.route((url) => url.origin !== origine, (route) => route.abort());
  const page = await contexte.newPage();
  page.setDefaultTimeout(20_000);
  const exterieures = new Set();
  const erreurs = [];
  // Le bandeau d'état (lot 1e) interroge l'API publique de GitHub, sans jeton : seul cet appel est admis.
  const BANDEAU = /^https:\/\/api\.github\.com\/repos\/S-Kajzar\/industrie-education\/actions\/workflows\/publier\.yml\/runs\?/;
  page.on('request', (r) => {
    if (r.url().startsWith(`${origine}/`) || /^(data|blob):/.test(r.url())) return;
    if (BANDEAU.test(r.url()) && !r.headers().authorization) return;
    exterieures.add(new URL(r.url()).host);
  });
  page.on('pageerror', (e) => erreurs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) erreurs.push(m.text()); });
  page.on('dialog', (d) => d.accept());
  await page.goto(new URL('admin/', baseURL).href);
  return { contexte, page, exterieures, erreurs, adresse: new URL('admin/', baseURL).href };
}

// Sveltia n'affiche les champs d'un long formulaire qu'au fil du défilement : on descend jusqu'au champ voulu.
async function reveler(page, cible) {
  for (let i = 0; i < 40 && !(await cible.count()); i++) {
    await page.evaluate(() => {
      let zone = document.querySelector('section[data-key-path]');
      while (zone && !(zone.scrollHeight > zone.clientHeight && /(auto|scroll)/.test(getComputedStyle(zone).overflowY))) zone = zone.parentElement;
      if (zone) zone.scrollTop += 400;
    });
    await page.waitForTimeout(100);
  }
  return cible;
}

async function entrerEnLocal(page, fichiers) {
  const bouton = page.getByRole('button', { name: 'Travailler avec un dépôt local' });
  await bouton.waitFor();
  await preparerDepotLocal(page, fichiers);
  await bouton.click();
  await page.waitForURL(/#\/collections/, { timeout: 15_000 });
}

test.describe('/admin/ dans le navigateur', () => {
  test.describe.configure({ timeout: 120_000 });

  test('script servi par le site, connexion en français (navigateur en anglais), aucune erreur JavaScript', async ({ browser, baseURL }) => {
    const scripts = [];
    const { contexte, page, exterieures, erreurs } = await ouvrirAdmin(browser, baseURL);
    page.on('request', (r) => { if (r.resourceType() === 'script') scripts.push(r.url()); });
    await expect(page.getByRole('button', { name: 'Se connecter avec un jeton d’accès' })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('Propulsé par')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.lang)).toBe('fr');
    await page.reload();
    await expect(page.getByRole('button', { name: 'Se connecter avec un jeton d’accès' })).toBeVisible({ timeout: 15_000 });
    expect(scripts.some((s) => s === new URL('admin/sveltia-cms.js', baseURL).href)).toBe(true);
    // Seules les polices de l'interface viennent d'ailleurs (jsDelivr) : ni unpkg, ni githubstatus.com.
    expect([...exterieures].filter((h) => h !== 'cdn.jsdelivr.net')).toEqual([]);
    expect(erreurs).toEqual([]);
    await contexte.close();
  });

  test('mode dépôt local : chaque rubrique se remplit, chaque fiche s’ouvre, sans avertissement de configuration', async ({ browser, baseURL }) => {
    const { contexte, page, erreurs, adresse, exterieures } = await ouvrirAdmin(browser, baseURL);
    const avertissements = [];
    page.on('console', (m) => { if (m.type() === 'warning') avertissements.push(m.text()); });
    await entrerEnLocal(page);
    // Chaque fiche du dépôt d'essai, de chaque rubrique (le contenu réel est contrôlé sans navigateur).
    const fiches = [
      ...ANNALES_ESSAI.map((a) => `annales/entries/${a.id}`),
      ...fs.readdirSync(path.join(DEPOT_ADMIN, 'contenus'), { recursive: true }).filter((f) => f.endsWith('contenu.json'))
        .map((f) => `contenus/entries/${f.split(path.sep).slice(0, 2).join('/')}/contenu`),
      ...essai('catalogue/notions.json').map((_, i) => `notions/entries/${i}`),
      ...essai('catalogue/themes.json').map((_, i) => `themes/entries/${i}`),
      'accueil/entries/a-la-une', 'accueil/entries/a-venir', 'reglages/entries/reglages',
    ];
    expect(fiches.length).toBeGreaterThan(12);
    for (const fiche of [...fiches, 'depot-rapide/new']) {
      await page.goto(`${adresse}#/collections/${fiche}`);
      await expect(page.getByRole('button', { name: 'Enregistrer', exact: true }), fiche).toBeVisible();
      await expect(page.locator('section[data-key-path]').first(), fiche).toBeVisible();
    }
    expect(avertissements.filter((a) => /configuration|option|schema/i.test(a))).toEqual([]);
    expect([...exterieures].filter((h) => h !== 'cdn.jsdelivr.net')).toEqual([]);
    expect(erreurs).toEqual([]);
    await contexte.close();
  });

  test('enregistrement : seul le champ modifié change, au format de outils/format-donnees.js', async ({ browser, baseURL }) => {
    const { contexte, page, erreurs, adresse } = await ouvrirAdmin(browser, baseURL, { locale: 'fr-FR' });
    await entrerEnLocal(page);
    const geres = Object.fromEntries(fichiersGeres(CONFIG, DEPOT_ADMIN).map(([f, champs, liste]) => [f, { champs, liste }]));
    const CAS = [
      ['annales/annale-essai.json', 'annales/entries/annale-essai', 'Durée conseillée (en minutes)', '301', (d) => { d.duree_min = 301; }],
      ['contenus/essai/repris-essai/contenu.json', 'contenus/entries/essai/repris-essai/contenu', 'Titre', 'Repris (modifié)', (d) => { d.titre = 'Repris (modifié)'; }],
      ['site.json', 'reglages/entries/reglages', 'Adresse de contact', 'contact@exemple.fr', (d) => { d.contact = 'contact@exemple.fr'; }],
      ['catalogue/notions.json', 'notions/entries/1', 'Libellé affiché', 'Dynamique (essai)', (d) => { d[1].nom = 'Dynamique (essai)'; }],
      ['catalogue/themes.json', 'themes/entries/0', 'Nom court (bandeau des cartes)', 'Méca', (d) => { d[0].court = 'Méca'; }],
      ['catalogue/a-venir.json', 'accueil/entries/a-venir', 'Titre', 'Labo (essai)', (d) => { d.labo.titre = 'Labo (essai)'; }],
    ];
    for (const [fichier, fiche, libelle, valeur, modifier] of CAS) {
      // Valeur avant : celle du dépôt d'essai (aucune lecture de l'OPFS pendant un enregistrement).
      const avant = lireDepotAdmin(fichier);
      await page.goto(`${adresse}#/collections/${fiche}`);
      await expect(page.locator('section[data-key-path]').first()).toBeVisible();
      const saisie = await reveler(page, page.getByRole('textbox', { name: libelle, exact: true }).or(page.getByRole('spinbutton', { name: libelle, exact: true })).first());
      await saisie.fill(valeur);
      await enregistrerFiche(page);
      const donnees = JSON.parse(avant);
      modifier(donnees);
      const attendu = formater(JSON.stringify(donnees), geres[fichier].champs, geres[fichier].liste);
      await expect.poll(() => lireDepotLocal(page, fichier), fichier).toBe(attendu);
    }
    expect(erreurs).toEqual([]);
    await contexte.close();
  });

  test('téléphone : déposer une annale tient dans un formulaire, fichier par téléversement, brouillon par défaut', async ({ browser, baseURL }) => {
    const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'depot-annale-'));
    const sujet = path.join(dossier, 'Sujet Pont Roulant.html');
    fs.writeFileSync(sujet, '<!DOCTYPE html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<title>Sujet</title>\n</head>\n<body>\n<h1>Sujet</h1>\n</body>\n</html>\n');
    const lourd = path.join(dossier, 'trop-lourd.html');
    fs.writeFileSync(lourd, `<!DOCTYPE html>\n<html lang="fr"><head><meta charset="utf-8"><title>x</title></head><body><!-- ${'x'.repeat(CONSTANTES.taille_max)} --></body></html>\n`);
    const { contexte, page, erreurs, adresse, exterieures } = await ouvrirAdmin(browser, baseURL,
      { locale: 'fr-FR', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    try {
      await entrerEnLocal(page);
      await page.goto(`${adresse}#/collections/annales/new`);
      const fichier = page.locator('section[data-key-path="fichier"]');
      await expect(fichier).toBeVisible();
      // Aucun champ technique : pas d'adresse ni de chemin à saisir pour le fichier, seulement le téléversement.
      await expect(fichier.getByRole('textbox')).toHaveCount(0);
      await expect(fichier.getByRole('button', { name: 'Parcourir' })).toBeVisible();
      // Plus de 5 Mo : refusé avec un message.
      await fichier.locator('input[type=file]').first().setInputFiles(lourd);
      await expect(page.getByText(/dépasse la taille maximale/)).toBeVisible();
      await page.getByRole('button', { name: 'OK' }).click();
      await page.getByRole('textbox', { name: 'Identifiant (adresse de la page)', exact: true }).fill('pont-roulant-essai');
      await page.getByRole('textbox', { name: 'Titre', exact: true }).fill('Pont roulant d’essai');
      await page.getByRole('textbox', { name: 'Présentation', exact: true }).fill('Sujet factice déposé depuis un téléphone.');
      await fichier.locator('input[type=file]').first().setInputFiles(sujet);
      // Plus de cinq filières (11/12/2026) : Sveltia présente la liste en menu déroulant.
      const filieres = page.locator('section[data-key-path="publics"]');
      await filieres.scrollIntoViewIfNeeded();
      await filieres.getByText('Sélectionnez une option…').click();
      await page.getByRole('option', { name: 'BTS MS', exact: true }).click();
      await (await reveler(page, page.getByText('Mécanique et conception', { exact: true }).first())).click();
      // Lot 1g : rien d'autre à remplir. La source est facultative, et le motif de son adresse ne bloque pas un champ
      // laissé vide : l'enregistrement passe.
      await enregistrerFiche(page);
      // Écriture de Sveltia peut-être en cours : on attend le fichier et la fiche complète.
      await expect.poll(() => listerDepotLocal(page, 'medias/depots')).toContain('sujet-pont-roulant.html');
      await expect.poll(async () => (await listerDepotLocal(page, 'annales')).includes('pont-roulant-essai.json')).toBe(true);
      await expect.poll(() => lireJSONDepotLocal(page, 'annales/pont-roulant-essai.json')).toEqual({
        id: 'pont-roulant-essai', titre: 'Pont roulant d’essai', presentation: 'Sujet factice déposé depuis un téléphone.',
        fichier: '/medias/depots/sujet-pont-roulant.html', publics: ['bts-ms'], theme: 'mecanique',
        afficher_origine: false,
        statut: 'brouillon',
      });
      // Noms de fichiers nettoyés (translittération servie par le site) : aucun autre hôte que les polices.
      expect([...exterieures].filter((h) => h !== 'cdn.jsdelivr.net')).toEqual([]);
      expect(erreurs).toEqual([]);
    } finally {
      await contexte.close();
      fs.rmSync(dossier, { recursive: true, force: true });
    }
  });

  // Lot 1h : une image choisie dans une fiche de la rubrique Contenus était enregistrée À CÔTÉ de la fiche
  // (contenus/<collection>/<id>/), la fiche ne gardant que le nom du fichier. Cause : pour une collection à « path »
  // (« {{slug}}/contenu »), Sveltia range par défaut les médias dans le dossier de chaque fiche, et il ignore le
  // dossier d'un champ quand c'est le dossier global (medias/cartes). Correctif : media_folder sur la collection.
  test('image choisie dans une fiche (Contenus, Annales, planche d’un thème) : rangée dans medias/, chemin complet dans la fiche', async ({ browser, baseURL }) => {
    const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'image-admin-'));
    const photo = path.join(dossier, 'Calculatrice scientifique 18826194.png');
    // PNG de 1 × 1 pixel.
    fs.writeFileSync(photo, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==', 'base64'));
    const { contexte, page, erreurs, adresse } = await ouvrirAdmin(browser, baseURL, { locale: 'fr-FR' });
    try {
      await entrerEnLocal(page);
      const CAS = [
        ['contenus/entries/essai/exercice-essai/contenu', 'image', 'contenus/essai/exercice-essai/contenu.json', (d) => d.image.fichier, 'medias/cartes'],
        ['annales/entries/annale-essai', 'image', 'annales/annale-essai.json', (d) => d.image.fichier, 'medias/cartes'],
        ['themes/entries/0', 'illustration', 'catalogue/themes.json', (d) => d[0].illustration.fichier, 'medias/illustrations'],
      ];
      for (const [fiche, cle, fichier, lire, rangement] of CAS) {
        await page.goto(`${adresse}#/collections/${fiche}`);
        await expect(page.getByRole('button', { name: 'Enregistrer', exact: true }), fiche).toBeVisible();
        const objet = await reveler(page, page.locator(`section[data-key-path="${cle}"]`));
        await objet.scrollIntoViewIfNeeded();
        // Objet facultatif vide : la case « Ajouter … » fait apparaître ses champs (rendus après coup : on réessaie).
        const champFichier = page.locator(`section[data-key-path="${cle}.fichier"]`);
        const ajouter = objet.getByRole('checkbox', { name: /^Ajouter/ }).first();
        // Objet ajouté mais replié (collapsed: auto) : le bouton « expand_more » (aria-expanded) le déplie.
        const deplier = objet.locator('button', { hasText: 'expand_more' }).first();
        await expect(ajouter).toBeVisible();
        if ((await ajouter.getAttribute('aria-checked')) !== 'true') await ajouter.click();
        await expect(ajouter).toHaveAttribute('aria-checked', 'true');
        await expect(deplier).toBeVisible();
        if ((await deplier.getAttribute('aria-expanded')) === 'false') await deplier.click();
        // Sveltia ne rend les champs d'un long formulaire qu'au fil du défilement.
        await expect(async () => {
          await reveler(page, champFichier);
          await expect(champFichier).toBeVisible({ timeout: 1000 });
        }, fiche).toPass({ timeout: 15_000 });
        await champFichier.locator('input[type=file]').first().setInputFiles(photo);
        await enregistrerFiche(page);
        await expect.poll(() => listerDepotLocal(page, rangement), fiche).toContain('calculatrice-scientifique-18826194.png');
        await expect.poll(async () => lire(await lireJSONDepotLocal(page, fichier) || {}) || null, fiche)
          .toBe(`/${rangement}/calculatrice-scientifique-18826194.png`);
      }
      // Rien à côté de la fiche de contenu.
      expect(await listerDepotLocal(page, 'contenus/essai/exercice-essai')).toEqual(['contenu.json', 'index.html']);
      // Le fichier HTML d'un contenu reste rangé dans medias/depots/ (dossier propre au champ).
      const html = path.join(dossier, 'Exercice Essai.html');
      fs.writeFileSync(html, '<!DOCTYPE html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<title>Essai</title>\n</head>\n<body>\n<h1>Essai</h1>\n</body>\n</html>\n');
      await page.goto(`${adresse}#/collections/contenus/entries/essai/exercice-essai/contenu`);
      await expect(page.getByRole('button', { name: 'Enregistrer', exact: true })).toBeVisible();
      const champHtml = page.locator('section[data-key-path="fichier"]');
      await expect(async () => {
        await reveler(page, champHtml);
        await expect(champHtml).toBeVisible({ timeout: 1000 });
      }).toPass({ timeout: 15_000 });
      await champHtml.locator('input[type=file]').first().setInputFiles(html);
      await enregistrerFiche(page);
      await expect.poll(() => listerDepotLocal(page, 'medias/depots')).toContain('exercice-essai.html');
      await expect.poll(async () => (await lireJSONDepotLocal(page, 'contenus/essai/exercice-essai/contenu.json') || {}).fichier)
        .toBe('/medias/depots/exercice-essai.html');
      expect(erreurs).toEqual([]);
    } finally {
      await contexte.close();
      fs.rmSync(dossier, { recursive: true, force: true });
    }
  });

  test('dépôt rapide : chaque fichier HTML avec, au choix, son image et son crédit ; tout est rangé dans medias/import/ (lot 1h)', async ({ browser, baseURL }) => {
    const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'depot-rapide-'));
    const html = (nom) => {
      const f = path.join(dossier, nom);
      fs.writeFileSync(f, `<!DOCTYPE html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<title>${nom}</title>\n</head>\n<body>\n<h1>${nom}</h1>\n</body>\n</html>\n`);
      return f;
    };
    const photo = path.join(dossier, 'Photo Pexels 18826194.png');
    fs.writeFileSync(photo, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==', 'base64'));
    const { contexte, page, erreurs, adresse } = await ouvrirAdmin(browser, baseURL, { locale: 'fr-FR' });
    try {
      await entrerEnLocal(page);
      await page.goto(`${adresse}#/collections/depot-rapide/new`);
      const liste = page.locator('section[data-key-path="ressources"]');
      await expect(liste).toBeVisible();
      const ajouter = liste.getByRole('button', { name: /^Ajouter/ }).first();
      await ajouter.click();
      await ajouter.click();
      const element = (i, cle) => page.locator(`section[data-key-path="ressources.${i}.${cle}"]`);
      await expect(element(1, 'fichier')).toBeVisible();
      // Premier fichier : HTML, image, texte alternatif, licence et auteur.
      await element(0, 'fichier').locator('input[type=file]').first().setInputFiles(html('Exercice Un.html'));
      await element(0, 'image').locator('input[type=file]').first().setInputFiles(photo);
      await element(0, 'alt').getByRole('textbox').fill('Calculatrice sur un cahier');
      await element(0, 'source').getByRole('textbox').fill('https://www.pexels.com/photo/18826194/');
      await element(0, 'auteur').getByRole('textbox').fill('Ana Photo');
      await element(0, 'licence').getByRole('combobox').click();
      await page.getByRole('option', { name: 'Licence Pexels', exact: true }).click();
      // Second fichier : HTML seul.
      await element(1, 'fichier').locator('input[type=file]').first().setInputFiles(html('Exercice Deux.html'));
      await enregistrerFiche(page);
      await expect.poll(async () => (await listerDepotLocal(page, 'medias/import')).filter((f) => f.endsWith('.json')).length).toBe(1);
      const [entree] = (await listerDepotLocal(page, 'medias/import')).filter((f) => f.endsWith('.json'));
      expect(entree).toMatch(/^depot-\d{8}-\d{6}\.json$/);
      await expect.poll(() => lireJSONDepotLocal(page, `medias/import/${entree}`)).toEqual({
        ressources: [
          { fichier: '/medias/import/exercice-un.html', image: '/medias/import/photo-pexels-18826194.png', alt: 'Calculatrice sur un cahier',
            licence: 'pexels', source: 'https://www.pexels.com/photo/18826194/', auteur: 'Ana Photo', risque_accepte: false },
          { fichier: '/medias/import/exercice-deux.html', risque_accepte: false },
        ],
        deja_relus: false,
      });
      expect(await listerDepotLocal(page, 'medias/import')).toEqual(expect.arrayContaining(['exercice-un.html', 'exercice-deux.html',
        'photo-pexels-18826194.png']));
      expect(await listerDepotLocal(page, 'medias/cartes')).toEqual(['.gitkeep']);
      // Résumé de chaque élément : nom du fichier HTML, puis « + image ».
      await page.goto(`${adresse}#/collections/depot-rapide/entries/${entree.replace(/\.json$/, '')}`);
      await page.locator('section[data-key-path="ressources"]').getByRole('button', { name: 'Tout réduire' }).click();
      await expect(page.locator('section[data-key-path="ressources"]')).toContainText('exercice-un.html + image');
      await expect(page.locator('section[data-key-path="ressources"]')).toContainText('exercice-deux.html');
      expect(erreurs).toEqual([]);
    } finally {
      await contexte.close();
      fs.rmSync(dossier, { recursive: true, force: true });
    }
  });

  test('notions : le champ propose les libellés de catalogue/notions.json', async ({ browser, baseURL }) => {
    const { contexte, page, adresse } = await ouvrirAdmin(browser, baseURL, { locale: 'fr-FR' });
    await entrerEnLocal(page);
    const annale = essai('annales/annale-essai.json');
    await page.goto(`${adresse}#/collections/annales/entries/${annale.id}`);
    const notions = page.locator('section[data-key-path="notions"]');
    const noms = Object.fromEntries(essai('catalogue/notions.json').map((n) => [n.id, n.nom]));
    for (const id of annale.notions) await expect(notions.getByText(noms[id], { exact: true })).toBeVisible();
    await notions.getByRole('combobox').first().click();
    const proposees = await page.getByRole('option').allInnerTexts();
    const restantes = Object.entries(noms).filter(([id]) => !annale.notions.includes(id)).map(([, nom]) => nom);
    for (const nom of restantes) expect(proposees.join('\n')).toContain(nom);
    await contexte.close();
  });
});
