// Intégration continue (lot 1f), sans navigateur :
//   - classement : chaque fichier *.spec.js appartient à une suite et une seule (tests/suites.js), et la suite
//     « publication » ne contient aucun test du dossier ou de la configuration de /admin/ ;
//   - choix de la suite de « Publier le site » (outils/suite-tests.js) : « publication » pour un commit de contenu seul,
//     complète pour un commit de code, et quand la dernière mise en ligne est inconnue ;
//   - workflows lus en YAML : « Publier le site » lance la suite choisie, avec le garde-fou ; « Vérifier le code » se
//     déclenche sur une pull request et sur une poussée de code, sans rien publier ;
//   - nouvelles tentatives en CI seulement ; rapport des tests (outils/rapport-tests.js) : échec expliqué, tests
//     instables listés et comptés dans l'état de /admin/ ;
//   - lectures de l'OPFS (tests/depot-local.js) : nouvelles tentatives sur NotReadableError, 5 secondes au plus.
// Suite « code ».
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const YAML = require('yaml');
const { test, expect } = require('@playwright/test');
const { DEPOT } = require('./outils');
const { SUITES, motif } = require('./suites');
const { CHEMINS_CODE, choisir } = require('../outils/suite-tests');
const { analyser, resume, completerEtat } = require('../outils/rapport-tests');
const { avecTentatives, ATTENTE_MAX_MS } = require('./depot-local');

const workflow = (nom) => YAML.parse(fs.readFileSync(path.join(DEPOT, '.github', 'workflows', nom), 'utf8'));
const etapes = (w, job) => w.jobs[job].steps;
const etape = (w, job, nom) => etapes(w, job).find((s) => s.name === nom);

test.describe('classement des tests', () => {
  const fichiers = fs.readdirSync(path.join(DEPOT, 'tests')).filter((f) => f.endsWith('.spec.js')).sort();

  test('chaque fichier *.spec.js appartient à une suite et une seule', () => {
    expect(fichiers.length).toBeGreaterThan(20);
    for (const f of fichiers) {
      const suites = Object.keys(SUITES).filter((s) => motif(s).test(`/tests/${f}`));
      expect(suites, f).toHaveLength(1);
    }
    // Aucun nom de la liste sans fichier (faute de frappe, fichier renommé).
    for (const [suite, noms] of Object.entries(SUITES)) {
      for (const nom of noms) expect(fichiers, `${suite} : ${nom}`).toContain(`${nom}.spec.js`);
    }
  });

  test('la suite « publication » ne contient aucun test du dossier ni de la configuration de /admin/', () => {
    const interdit = /admin\/config\.yml|['"`/]admin\/|depot-local|DEPOT_ADMIN|Sveltia|etat\.json|importer\.py|format-donnees/i;
    for (const nom of SUITES.publication) {
      const source = fs.readFileSync(path.join(DEPOT, 'tests', `${nom}.spec.js`), 'utf8');
      // Les commentaires peuvent citer /admin/ ; le code, non.
      const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
      expect(code.match(interdit), nom).toBeNull();
    }
    for (const nom of ['admin', 'bandeau', 'import', 'construction', 'chaine', 'conformite']) expect(SUITES.code).toContain(nom);
  });

  test('playwright.config.js : un projet par suite ; une nouvelle tentative en CI, aucune en local', () => {
    const lire = (env) => {
      const r = spawnSync(process.execPath, ['-e', 'const c = require("./playwright.config.js"); console.log(JSON.stringify({ retries: c.retries, '
        + 'projets: c.projects.map((p) => [p.name, String(p.testMatch)]), rapport: JSON.stringify(c.reporter) }))'],
      { cwd: DEPOT, encoding: 'utf8', env: { PATH: process.env.PATH, HOME: process.env.HOME, ...env } });
      return JSON.parse(r.stdout);
    };
    const local = lire({});
    const ci = lire({ CI: 'true' });
    expect(local.retries).toBe(0);
    expect(ci.retries).toBe(1);
    expect(local.projets.map(([nom]) => nom)).toEqual(['publication', 'code']);
    expect(local.projets[0][1]).toBe(String(motif('publication')));
    expect(ci.rapport).toContain('.cache/resultats-tests.json');
  });
});

test.describe('choix de la suite (outils/suite-tests.js)', () => {
  test('commit de contenu seul : suite « publication » ; un seul fichier de code : suite complète', () => {
    const contenu = ['annales/test-taille-3mo.json', 'contenus/statique/cadre-velo/contenu.json', 'site.json',
      'catalogue/notions.json', 'medias/depots/levage.html', 'medias/import/depot.json', 'NOTE-DE-LIVRAISON.md'];
    expect(choisir(contenu).suite).toBe('publication');
    for (const code of ['admin/admin.js', 'outils/construire.py', 'gabarits/base.html', 'statique/commun.css',
      'tests/pages.spec.js', 'production/gabarit-exercice-interactif.html', 'package.json', 'package-lock.json',
      'playwright.config.js', 'requirements.txt', '.github/workflows/publier.yml']) {
      expect(choisir([...contenu, code]).suite, code).toBe('complete');
    }
    // Les dossiers de code ne se confondent pas avec un nom proche (medias/admin-… n'est pas admin/).
    expect(choisir(['medias/cartes/admin-essai.jpg', 'annales/outils.json']).suite).toBe('publication');
    expect(choisir(null).suite).toBe('complete');
  });

  test('sur l’historique git : base inconnue, commit de contenu, commit de code', () => {
    const racine = fs.mkdtempSync(path.join(os.tmpdir(), 'suite-tests-'));
    const git = (...args) => spawnSync('git', ['-c', 'user.name=essai', '-c', 'user.email=essai@exemple.test', ...args],
      { cwd: racine, encoding: 'utf8' });
    const ecrire = (f, texte) => { fs.mkdirSync(path.dirname(path.join(racine, f)), { recursive: true }); fs.writeFileSync(path.join(racine, f), texte); };
    const commit = (message) => { git('add', '-A'); git('commit', '-q', '-m', message); return git('rev-parse', 'HEAD').stdout.trim(); };
    const lancer = (base, evenement = 'push') => {
      fs.mkdirSync(path.join(racine, 'outils'), { recursive: true });
      const sortie = path.join(racine, '..', `${path.basename(racine)}-sortie`);
      fs.writeFileSync(sortie, '');
      // L'outil travaille sur le dépôt qui le contient : on le copie dans le dépôt d'essai.
      fs.copyFileSync(path.join(DEPOT, 'outils', 'suite-tests.js'), path.join(racine, 'outils', 'suite-tests.js'));
      const r = spawnSync(process.execPath, ['outils/suite-tests.js', '--base', base, '--evenement', evenement, '--sortie', sortie],
        { cwd: racine, encoding: 'utf8' });
      const texte = fs.readFileSync(sortie, 'utf8');
      fs.rmSync(sortie);
      return { code: r.status, sortie: texte, journal: r.stdout };
    };
    try {
      git('init', '-q');
      ecrire('outils/suite-tests.js', fs.readFileSync(path.join(DEPOT, 'outils', 'suite-tests.js'), 'utf8'));
      ecrire('annales/a.json', '{}\n');
      const premier = commit('départ');
      ecrire('annales/a.json', '{"statut": "relu"}\n');
      const contenu = commit('Annale : mise à jour de a');
      expect(lancer(premier)).toMatchObject({ code: 0, sortie: 'suite=publication\n' });
      ecrire('gabarits/base.html', '<p>modifié</p>\n');
      commit('Gabarit modifié');
      // Le commit de code est publié par une exécution ultérieure (la sienne annulée) : la comparaison part toujours
      // de la dernière mise en ligne réussie.
      expect(lancer(contenu).sortie).toBe('suite=complete\n');
      expect(lancer('').sortie).toBe('suite=complete\n');
      expect(lancer('0123456789abcdef0123456789abcdef01234567').sortie).toBe('suite=complete\n');
      expect(lancer(premier, 'workflow_dispatch').sortie).toBe('suite=complete\n');
    } finally {
      fs.rmSync(racine, { recursive: true, force: true });
    }
  });
});

test.describe('workflows', () => {
  test('« Publier le site » : suite « publication » pour un commit de contenu seul, complète sinon, rapport des tests', () => {
    const w = workflow('publier.yml');
    expect(w.name).toBe('Publier le site');
    // Chaque nuit : Top 10 recalculé d'après GoatCounter (11/12/2026).
    expect(Object.keys(w.on).sort()).toEqual(['push', 'schedule', 'workflow_dispatch']);
    expect(w.on.schedule).toEqual([{ cron: '17 4 * * *' }]);
    expect(w.on.push).toEqual({ branches: ['main'] });
    expect(w.on.push.paths).toBeUndefined();
    expect(w.permissions).toEqual({ contents: 'write', actions: 'read' });
    const noms = etapes(w, 'construire').map((s) => s.name);
    const ordre = ['Importer les fichiers déposés', 'Contrôle 20/20, construction et résumé de publication',
      'Conformité des données au back-office', 'Choisir la suite de tests', 'Tester le site construit', 'Rapport des tests',
      'Préparer _site/ pour GitHub Pages'];
    expect(ordre.map((n) => noms.indexOf(n))).toEqual([...ordre.map((n) => noms.indexOf(n))].sort((a, b) => a - b));
    expect(ordre.every((n) => noms.includes(n))).toBe(true);
    // Historique complet pour comparer avec la dernière mise en ligne réussie.
    expect(etape(w, 'construire', 'Récupérer le dépôt (dernière version de main)').with['fetch-depth']).toBe(0);
    const choix = etape(w, 'construire', 'Choisir la suite de tests');
    expect(choix.id).toBe('suite');
    expect(choix.run).toContain('actions/workflows/publier.yml/runs?branch=main&status=success&per_page=1');
    expect(choix.run).toContain('node outils/suite-tests.js --base "$base" --evenement "$GITHUB_EVENT_NAME" --sortie "$GITHUB_OUTPUT"');
    const tests = etape(w, 'construire', 'Tester le site construit');
    expect(tests.run).toMatch(/if \[ "\$\{\{ steps\.suite\.outputs\.suite \}\}" = "publication" \]; then\s+npx playwright test --project=publication\s+else\s+npx playwright test\s+fi/);
    const rapport = etape(w, 'construire', 'Rapport des tests');
    expect(rapport.if).toContain('always()');
    expect(rapport.run).toContain('--etat _site/admin/etat.json');
    // Mise en ligne seulement si la construction et les tests ont réussi (needs, sans condition contraire).
    expect(w.jobs.publier.needs).toBe('construire');
    expect(w.jobs.publier.if).toBeUndefined();
    expect(etape(w, 'construire', 'Préparer _site/ pour GitHub Pages').if).toBeUndefined();
    // Les étapes d'information ne peuvent pas arrêter la publication.
    for (const s of ['Conformité des données au back-office']) expect(etape(w, 'construire', s).run).toMatch(/^node outils\/conformite-admin\.js/);
  });

  test('« Vérifier le code » : pull request vers main et poussée de code ; suite complète ; rien n’est publié', () => {
    const w = workflow('verifier.yml');
    expect(w.name).toBe('Vérifier le code');
    expect(w.on.pull_request).toEqual({ branches: ['main'] });
    expect(w.on.push.branches).toEqual(['main']);
    // Mêmes chemins « code » que le choix de suite de la publication.
    const attendus = CHEMINS_CODE.map((c) => (c.endsWith('/') ? `${c}**` : c)).sort();
    expect([...w.on.push.paths].sort()).toEqual(attendus);
    expect(w.permissions).toEqual({ contents: 'read' });
    const job = Object.values(w.jobs);
    expect(job).toHaveLength(1);
    const texte = JSON.stringify(w);
    expect(texte).not.toMatch(/deploy-pages|upload-pages-artifact|pages: write|git push|--commit/);
    expect(job[0].steps.some((s) => s.run === 'npm test')).toBe(true);
    // Lot 1h : critère d'acceptation de la suite « publication », après la suite complète.
    const noms = job[0].steps.map((s) => s.run);
    expect(noms.indexOf('npm run test:critere')).toBeGreaterThan(noms.indexOf('npm test'));
    const paquet = JSON.parse(fs.readFileSync(path.join(DEPOT, 'package.json'), 'utf8'));
    expect(paquet.scripts['test:critere']).toBe('node outils/critere-publication.js');
    expect(paquet.scripts.test).toBe('node outils/chaine.js && playwright test');
    expect(paquet.scripts['test:publication']).toBe('node outils/chaine.js && playwright test --project=publication');
  });
});

test.describe('rapport des tests (outils/rapport-tests.js)', () => {
  // Rapport JSON minimal de Playwright : un fichier, un bloc describe, trois tests.
  const rapport = (statuts) => ({
    stats: { duration: 42000 },
    errors: [],
    suites: [{ title: 'bandeau.spec.js', file: 'bandeau.spec.js', specs: [], suites: [{ title: 'champ « Tester le fichier »', file: 'bandeau.spec.js',
      specs: statuts.map((statut, i) => ({ title: `essai ${i + 1}`, file: 'bandeau.spec.js', line: 191 + i,
        tests: [{ projectName: 'code', status: statut, results: statut === 'unexpected'
          ? [{ status: 'failed', error: { message: '\u001b[31mError: page.evaluate: NotReadableError\u001b[39m\n    at …' } },
            { status: 'failed', error: { message: 'Error: page.evaluate: NotReadableError' } }]
          : [{ status: 'passed' }] }] })) }] }],
  });

  test('échec : nom du test, catégorie code, relancer puis transmettre', () => {
    const texte = resume(analyser(rapport(['expected', 'unexpected'])), 'publication');
    expect(texte).toContain('## Publication arrêtée : un test a échoué');
    expect(texte).toContain('**Catégorie : code, et non contenu.**');
    expect(texte).toContain('- `bandeau.spec.js:192` › champ « Tester le fichier » › essai 2 : Error: page.evaluate: NotReadableError');
    expect(texte).toMatch(/1\. Relancez l’exécution : .*Re-run failed jobs/);
    expect(texte).toMatch(/2\. Si l’échec se répète : copiez ce résumé .* session Claude Code/);
    expect(texte).toContain('Tests (suite « publication ») : 1 réussi, 1 en échec, en 42 s.');
    // Les tests n'ont pas tourné du tout : expliqué aussi.
    expect(resume(analyser(null), 'complete')).toContain('Les tests n’ont pas pu se lancer');
  });

  test('test instable : listé dans le résumé, ajouté aux « autres » points de l’état, sans arrêter', () => {
    const a = analyser(rapport(['expected', 'flaky']));
    const texte = resume(a, 'complete');
    expect(texte).not.toContain('Publication arrêtée');
    expect(texte).toContain('Tests instables : `bandeau.spec.js:192` › champ « Tester le fichier » › essai 2.');
    const etat = completerEtat({ comptes: { a_corriger: 2, fiches_retenues: 1 }, a_corriger: { autres: [{ objet: 'x' }] } }, a.instables);
    expect(etat.comptes.a_corriger).toBe(3);
    expect(etat.a_corriger.autres.map((x) => x.objet)).toEqual(['x', 'Test instable']);
    expect(etat.a_corriger.autres[1].message).toBe('« champ « Tester le fichier » › essai 2 » (bandeau.spec.js:192) a réussi à la seconde tentative.');
    // En ligne de commande : l'état écrit par la construction est complété sur place ; code de sortie 0.
    const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'rapport-tests-'));
    try {
      fs.writeFileSync(path.join(dossier, 'resultats.json'), JSON.stringify(rapport(['flaky'])));
      fs.writeFileSync(path.join(dossier, 'etat.json'), JSON.stringify({ comptes: { a_corriger: 0 }, a_corriger: { autres: [] } }));
      const r = spawnSync(process.execPath, [path.join(DEPOT, 'outils', 'rapport-tests.js'), '--resultats', path.join(dossier, 'resultats.json'),
        '--resume', path.join(dossier, 'resume.md'), '--etat', path.join(dossier, 'etat.json')], { encoding: 'utf8' });
      expect(r.status).toBe(0);
      expect(fs.readFileSync(path.join(dossier, 'resume.md'), 'utf8')).toContain('Tests instables :');
      expect(JSON.parse(fs.readFileSync(path.join(dossier, 'etat.json'), 'utf8')).comptes.a_corriger).toBe(1);
      const absent = spawnSync(process.execPath, [path.join(DEPOT, 'outils', 'rapport-tests.js'), '--resultats', path.join(dossier, 'absent.json')], { encoding: 'utf8' });
      expect(absent.status).toBe(0);
    } finally {
      fs.rmSync(dossier, { recursive: true, force: true });
    }
  });
});

test.describe('lectures de l’OPFS après un enregistrement (tests/depot-local.js)', () => {
  const page = { waitForTimeout: (ms) => new Promise((r) => setTimeout(r, ms)) };

  test('NotReadableError : nouvelles tentatives jusqu’à ce que le fichier soit lisible', async () => {
    let essais = 0;
    const lu = await avecTentatives(page, async () => {
      essais += 1;
      if (essais < 4) throw new Error('page.evaluate: NotReadableError: The requested file could not be read');
      return '{"statut": "relu"}';
    }, 'Lecture de annales/essai.json');
    expect(lu).toBe('{"statut": "relu"}');
    expect(essais).toBe(4);
  });

  test('toujours illisible : échec après 5 secondes, avec un message clair ; autre erreur : aucune nouvelle tentative', async () => {
    const debut = Date.now();
    await expect(avecTentatives(page, async () => { throw new Error('NotReadableError: illisible'); }, 'Lecture de annales/essai.json'))
      .rejects.toThrow(/^Lecture de annales\/essai\.json : toujours illisible dans le dépôt local du navigateur \(OPFS\) après 5 s/);
    expect(Date.now() - debut).toBeGreaterThanOrEqual(ATTENTE_MAX_MS);
    let essais = 0;
    await expect(avecTentatives(page, async () => { essais += 1; throw new Error('NotFoundError: absent'); }, 'x')).rejects.toThrow('NotFoundError');
    expect(essais).toBe(1);
  });
});
