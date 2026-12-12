// outils/construire.py sur des dépôts factices (lot 1e) : une erreur de contenu (nom de collection réservé, type,
// thème ou public inconnu, identifiant en double ou différent du dossier, fichier autonome invalide) retient seulement
// la fiche, ou la collection, avec un message clair dans l'état de la publication ; le reste du site se construit,
// sans lien vers ce qui est retenu. Une erreur de code (gabarit cassé) arrête la construction. GoatCounter et l'indexation
// suivent site.json.
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test, expect } = require('@playwright/test');
const { DEPOT, depotFactice, construire, site, lireEssai } = require('./outils');

const collection = (titre) => ({ titre, theme: 'mecanique', publics: ['si'], description: 'Collection factice.' });
const contenu = (id, autres = {}) => ({ id, titre: `Contenu ${id}`, type: 'cours', niveau: 1, description: 'Contenu factice pour les tests.', mode: 'natif', ...autres });
const REPRIS = '<!DOCTYPE html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<title>Repris</title>\n'
  + '<meta name="description" content="Contenu repris factice.">\n</head>\n<body>\n<h1>Repris</h1>\n</body>\n</html>\n';

// Pages du site public (le back-office /admin/ en est exclu : ni GoatCounter, ni règles du site public ; les pages de
// correspondance aussi : redirections noindex, sans mesure d'audience).
function pagesHtml(dossier) {
  return fs.readdirSync(dossier, { recursive: true }).filter((f) => f.endsWith('.html') && !f.startsWith(`admin${path.sep}`) && !f.startsWith(`_${path.sep}`))
    .map((f) => path.join(dossier, f))
    .filter((f) => !/<html[^>]*\sdata-correspondance[\s>]/.test(fs.readFileSync(f, 'utf8').slice(0, 400)));
}

function avecDepot(modifier, verifier, env) {
  const racine = depotFactice(modifier);
  try {
    verifier(construire(racine, env), racine);
  } finally {
    fs.rmSync(racine, { recursive: true, force: true });
  }
}

const lireEtat = (racine) => JSON.parse(fs.readFileSync(path.join(racine, '_site', 'admin', 'etat.json'), 'utf8'));

// [nom, modification, fiche retenue (état), message attendu, page qui ne doit pas exister]
const RETENUES = [
  ['nom de collection réservé (catalogue)', (ecrire) => {
    ecrire('contenus/catalogue/collection.json', collection('Catalogue'));
  }, 'contenus/catalogue/collection.json', /Nom de collection réservé : « catalogue » \(contenus\/catalogue\/\)/, null],
  ['nom de collection réservé (thème)', (ecrire) => {
    ecrire('contenus/mecanique/collection.json', collection('Mécanique'));
    ecrire('contenus/mecanique/levier/contenu.json', contenu('levier'));
    ecrire('contenus/mecanique/levier/index.html', '<p>Levier.</p>\n');
  }, 'contenus/mecanique/collection.json', /Nom de collection réservé : « mecanique »/, 'mecanique/levier/'],
  ['nom de collection réservé (dossier technique « _ »)', (ecrire) => {
    ecrire('contenus/_/collection.json', collection('Technique'));
  }, 'contenus/_/collection.json', /Nom de collection réservé : « _ »/, null],
  ['identifiant en double', (ecrire) => {
    ecrire('contenus/autre/collection.json', collection('Autre'));
    ecrire('contenus/autre/un/contenu.json', contenu('un'));
    ecrire('contenus/autre/un/index.html', '<p>Doublon.</p>\n');
  }, 'contenus/essai/un/contenu.json', /Identifiant en double : « un » est déjà celui de contenus\/autre\/un\/contenu\.json/, 'essai/un/'],
  ['identifiant différent du dossier', (ecrire) => {
    ecrire('contenus/essai/trois/contenu.json', contenu('quatre'));
  }, 'contenus/essai/trois/contenu.json', /L’identifiant « quatre » de contenus\/essai\/trois\/contenu\.json doit être le nom de son dossier/, 'essai/trois/'],
  ['contenu repris sans balise <body> explicite', (ecrire) => {
    ecrire('contenus/essai/trois/contenu.json', contenu('trois', { mode: 'repris' }));
    ecrire('contenus/essai/trois/index.html', '<!DOCTYPE html>\n<title>Sans corps</title>\n<p>Texte.</p>\n');
  }, 'contenus/essai/trois/contenu.json', /contenus\/essai\/trois\/index\.html : document incomplet : une seule balise <body> attendue/, 'essai/trois/'],
  ['fiche illisible (JSON invalide)', (ecrire) => {
    ecrire('contenus/essai/deux/contenu.json', '{ "id": "deux", ');
  }, 'contenus/essai/deux/contenu.json', /JSON invalide dans contenus\/essai\/deux\/contenu\.json, ligne 1/, 'essai/deux/'],
];

for (const [nom, modifier, fiche, message, absente] of RETENUES) {
  test(`erreur de contenu, fiche retenue, le reste du site se construit : ${nom}`, () => {
    avecDepot(modifier, (resultat, racine) => {
      expect(resultat.status, resultat.stdout + resultat.stderr).toBe(0);
      const etat = lireEtat(racine);
      const retenue = etat.a_corriger.fiches_retenues.find((r) => r.fiche === fiche);
      expect(retenue, JSON.stringify(etat.a_corriger.fiches_retenues)).toBeTruthy();
      expect(retenue.erreurs.map((e) => e.message).join('\n')).toMatch(message);
      for (const e of retenue.erreurs) {
        expect(e.champ.trim(), 'champ de /admin/ à corriger').not.toBe('');
        expect(e.correction.trim(), 'correction en une phrase').not.toBe('');
      }
      expect(resultat.stdout).toContain('Fiches retenues, non publiées');
      // Le reste se construit ; la fiche retenue n'a pas de page, n'est pas dans le sitemap et n'est liée nulle part.
      const sortie = path.join(racine, '_site');
      expect(fs.existsSync(path.join(sortie, 'index.html'))).toBe(true);
      expect(fs.existsSync(path.join(sortie, 'catalogue', 'index.html'))).toBe(true);
      if (absente) {
        expect(fs.existsSync(path.join(sortie, absente, 'index.html')), absente).toBe(false);
        expect(fs.readFileSync(path.join(sortie, 'sitemap.xml'), 'utf8')).not.toContain(`${site.base}${absente}<`);
        for (const page of pagesHtml(sortie)) {
          expect(fs.readFileSync(page, 'utf8'), page).not.toMatch(new RegExp(`href="(?:\\.\\./|\\./)*${absente}"`));
        }
      }
    });
  });
}

// Lot 1g : ces cas ne retiennent plus la fiche. Elle est publiée, et listée « à compléter » avec le champ et la correction.
// [nom, modification, fiche signalée, message attendu, page publiée]
const A_COMPLETER = [
  ['type inconnu', (ecrire) => {
    ecrire('contenus/essai/un/contenu.json', contenu('un', { type: 'tp' }));
  }, 'contenus/essai/un/contenu.json', /Type inconnu « tp » dans contenus\/essai\/un\/contenu\.json\. .*Valeur ignorée\./, 'essai/un/'],
  ['filière inconnue (collection)', (ecrire) => {
    ecrire('contenus/essai/collection.json', { ...collection('Essai'), publics: ['si', 'seconde'] });
  }, 'contenus/essai/collection.json', /Filière inconnue ignorée dans contenus\/essai\/collection\.json : « seconde »/, 'essai/'],
  ['filière inconnue (contenu)', (ecrire) => {
    ecrire('contenus/essai/deux/contenu.json', contenu('deux', { publics: ['cap'] }));
  }, 'contenus/essai/deux/contenu.json', /Filière inconnue ignorée dans contenus\/essai\/deux\/contenu\.json : « cap »/, 'essai/deux/'],
  ['thème inconnu (collection)', (ecrire) => {
    ecrire('contenus/essai/collection.json', { ...collection('Essai'), theme: 'chimie' });
  }, 'contenus/essai/collection.json', /Thème inconnu « chimie » dans contenus\/essai\/collection\.json, ignoré : la fiche est classée provisoirement dans/, 'essai/un/'],
  ['thème absent (collection)', (ecrire) => {
    ecrire('contenus/essai/collection.json', { ...collection('Essai'), theme: undefined });
  }, 'contenus/essai/collection.json', /Aucun thème dans contenus\/essai\/collection\.json/, 'essai/un/'],
  ['description trop courte', (ecrire) => {
    ecrire('contenus/essai/deux/contenu.json', contenu('deux', { description: 'Trop court.' }));
  }, 'contenus/essai/deux/contenu.json', /Champ « description » court dans contenus\/essai\/deux\/contenu\.json : 11 caractères/, 'essai/deux/'],
  ['description absente', (ecrire) => {
    ecrire('contenus/essai/deux/contenu.json', contenu('deux', { description: undefined }));
  }, 'contenus/essai/deux/contenu.json', /Champ « description » vide/, 'essai/deux/'],
];

for (const [nom, modifier, fiche, message, publiee] of A_COMPLETER) {
  test(`à compléter, fiche publiée quand même : ${nom}`, () => {
    avecDepot(modifier, (resultat, racine) => {
      expect(resultat.status, resultat.stdout + resultat.stderr).toBe(0);
      const etat = lireEtat(racine);
      expect(etat.a_corriger.fiches_retenues).toEqual([]);
      const signal = etat.a_corriger.a_completer.find((r) => r.fiche === fiche);
      expect(signal, JSON.stringify(etat.a_corriger.a_completer)).toBeTruthy();
      expect(signal.avertissements.map((e) => e.message).join('\n')).toMatch(message);
      for (const e of signal.avertissements) expect(e.correction.trim(), 'correction en une phrase').not.toBe('');
      expect(fs.existsSync(path.join(racine, '_site', publiee, 'index.html')), publiee).toBe(true);
    });
  });
}

test('« à la une » : un contenu introuvable n’est pas affiché, il est signalé, la construction continue', () => {
  avecDepot((ecrire) => ecrire('catalogue/a-la-une.json', ['un', 'deux', 'absent']), (resultat, racine) => {
    expect(resultat.status, resultat.stderr).toBe(0);
    const autres = lireEtat(racine).a_corriger.autres;
    expect(autres.map((a) => a.message).join('\n')).toMatch(/« absent » n’est pas un contenu publié/);
    expect(autres.map((a) => a.message).join('\n')).toMatch(/La une affiche 2 contenus ; il en faut de 3 à 6/);
  });
});

test('erreur de code simulée (gabarit cassé) : la construction s’arrête, rien n’est publié, le résumé le dit', () => {
  const gabarits = fs.mkdtempSync(path.join(os.tmpdir(), 'gabarits-casses-'));
  fs.cpSync(path.join(DEPOT, 'gabarits'), gabarits, { recursive: true });
  fs.writeFileSync(path.join(gabarits, 'collection.html'), '{% extends "base.html" %}{% block corps %}{{ variable_inconnue }}{% endblock %}\n');
  const resume = path.join(gabarits, 'resume.md');
  try {
    const racine = depotFactice();
    try {
      const { spawnSync } = require('node:child_process');
      const r = spawnSync('python3', [path.join(DEPOT, 'outils', 'construire.py'), '--racine', racine, '--sortie',
        path.join(racine, '_site'), '--resume', resume], { encoding: 'utf8', env: { ...process.env, INDUSTRIE_GABARITS: gabarits } });
      expect(r.status).toBe(1);
      expect(r.stderr).toContain('variable_inconnue');
      expect(fs.existsSync(path.join(racine, '_site', 'index.html'))).toBe(false);
      expect(fs.readFileSync(resume, 'utf8')).toMatch(/^## À corriger\n\n\*\*Publication arrêtée\.\*\*/);
    } finally {
      fs.rmSync(racine, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(gabarits, { recursive: true, force: true });
  }
});

test('le dépôt factice, sans erreur, se construit', () => {
  avecDepot(null, (resultat, racine) => {
    expect(resultat.status, resultat.stderr).toBe(0);
    expect(fs.existsSync(path.join(racine, '_site', 'essai', 'un', 'index.html'))).toBe(true);
    expect(fs.existsSync(path.join(racine, '_site', '_', 'commun.css'))).toBe(true);
  });
});

test('GoatCounter : mesure.js et adresse du compteur sur chaque page, contenus repris compris, quand site.json donne un code', () => {
  avecDepot((ecrire) => {
    const site = lireEssai('site.json');
    ecrire('site.json', { ...site, goatcounter: 'essai-ie', umami: '' });
    ecrire('contenus/essai/trois/contenu.json', contenu('trois', { mode: 'repris' }));
    ecrire('contenus/essai/trois/index.html', REPRIS);
  }, (resultat, racine) => {
    expect(resultat.status, resultat.stderr).toBe(0);
    const pages = pagesHtml(path.join(racine, '_site'));
    expect(pages.length).toBeGreaterThan(20);
    for (const page of pages) {
      expect(fs.readFileSync(page, 'utf8'), page)
        .toMatch(/<script src="[^"]*\/_\/mesure\.js(\?v=[0-9a-f]+)?" data-goatcounter="https:\/\/essai-ie\.goatcounter\.com\/count" defer><\/script>/);
    }
    expect(fs.existsSync(path.join(racine, '_site', '_', 'mesure.js'))).toBe(true);
  });
});

// Mentions légales complètes : condition pour ouvrir le site aux moteurs (lot 1c).
const MENTIONS = {
  editeur: { nom: 'Éditeur d’essai', adresse: '', directeur_publication: 'Directeur d’essai' }, contact: 'contact@exemple.test',
};

test('indexable : robots.txt ouvert avec le sitemap, plus de noindex (sauf le catalogue)', () => {
  avecDepot((ecrire) => {
    const site = lireEssai('site.json');
    ecrire('site.json', { ...site, ...MENTIONS, indexable: true });
  }, (resultat, racine) => {
    expect(resultat.status, resultat.stderr).toBe(0);
    const robots = fs.readFileSync(path.join(racine, '_site', 'robots.txt'), 'utf8');
    expect(robots).toMatch(/^Allow: \/$/m);
    // Assistants IA nommés (12/12/2026), llms.txt, questions fréquentes de l'accueil en FAQPage.
    for (const robot of ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended']) expect(robots).toMatch(new RegExp(`^User-agent: ${robot}$`, 'm'));
    expect(fs.readFileSync(path.join(racine, '_site', 'llms.txt'), 'utf8')).toMatch(/^# .+\n\n> /);
    const accueil = fs.readFileSync(path.join(racine, '_site', 'index.html'), 'utf8');
    expect(accueil).toContain('"@type":"FAQPage"');
    expect(accueil).toContain('<h2 id="faq-titre">Questions fréquentes</h2>');
    // Seul le back-office reste interdit aux moteurs.
    // Réglages du dépôt factice (base et origine propres), pas ceux du site réel.
    const essai = lireEssai('site.json');
    expect(robots.match(/^Disallow:.*$/gm)).toEqual([`Disallow: ${essai.base}admin/`]);
    expect(robots).toContain(`Sitemap: ${essai.origine}${essai.base}sitemap.xml`);
    // Seul le catalogue (page des résultats de la recherche, 11/12/2026) reste hors index, liens suivis.
    const catalogue = path.join(racine, '_site', 'catalogue', 'index.html');
    expect(fs.readFileSync(catalogue, 'utf8')).toContain('<meta name="robots" content="noindex, follow">');
    for (const page of pagesHtml(path.join(racine, '_site')).filter((p) => p !== catalogue)) {
      expect(fs.readFileSync(page, 'utf8'), page).not.toContain('noindex');
    }
  });
});

test('IndexNow : fichier de clé et empreintes des pages seulement si indexable et clé renseignée', () => {
  const CLE = '0123456789abcdef0123456789abcdef';
  avecDepot((ecrire) => {
    ecrire('site.json', { ...lireEssai('site.json'), ...MENTIONS, indexable: true, indexnow: CLE });
  }, (resultat, racine) => {
    expect(resultat.status, resultat.stderr).toBe(0);
    expect(fs.readFileSync(path.join(racine, '_site', `${CLE}.txt`), 'utf8')).toBe(CLE);
    const empreintes = JSON.parse(fs.readFileSync(path.join(racine, '_site', 'indexnow.json'), 'utf8'));
    const sitemap = fs.readFileSync(path.join(racine, '_site', 'sitemap.xml'), 'utf8');
    expect(Object.keys(empreintes).sort()).toEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort());
  });
  avecDepot((ecrire) => {
    ecrire('site.json', { ...lireEssai('site.json'), indexnow: CLE });
  }, (resultat, racine) => {
    expect(resultat.status, resultat.stderr).toBe(0);
    expect(fs.existsSync(path.join(racine, '_site', `${CLE}.txt`))).toBe(false);
  });
  avecDepot((ecrire) => {
    ecrire('site.json', { ...lireEssai('site.json'), indexnow: 'pas-une-cle' });
  }, (resultat) => {
    expect(resultat.status).toBe(1);
    expect(resultat.stderr).toContain('« indexnow »');
  });
});

test('éditeur anonyme (LCEN art. 1-1, II) : indexable accepté sans éditeur ni contact, hébergeur exigé', () => {
  avecDepot((ecrire) => {
    ecrire('site.json', { ...lireEssai('site.json'), editeur: {}, contact: '', editeur_anonyme: true, indexable: true });
  }, (resultat, racine) => {
    expect(resultat.status, resultat.stderr).toBe(0);
    const mentions = fs.readFileSync(path.join(racine, '_site', 'mentions-legales', 'index.html'), 'utf8');
    expect(mentions).toContain('article 1-1, II, de la loi n° 2004-575');
    expect(mentions).not.toContain('À compléter avant l’ouverture');
  });
  avecDepot((ecrire) => {
    ecrire('site.json', { ...lireEssai('site.json'), editeur: {}, contact: '', editeur_anonyme: true, indexable: true,
      hebergeur: { nom: '', adresse: '' } });
  }, (resultat) => {
    expect(resultat.status).toBe(1);
    expect(resultat.stderr).toContain('« Nom de l\'hébergeur »');
  });
});

test('goatcounter : code de compte seul exigé ; umami : ID du site seul exigé', () => {
  const reglages = () => lireEssai('site.json');
  for (const mauvais of ['https://essai.goatcounter.com/count', 'Essai', 'essai.goatcounter.com', '-essai', 'essai_ie', 12]) {
    avecDepot((ecrire) => ecrire('site.json', { ...reglages(), goatcounter: mauvais }), (resultat) => {
      expect(resultat.status, String(mauvais)).toBe(1);
      expect(resultat.stderr).toContain('« goatcounter » doit être vide ou contenir le code du compte GoatCounter');
    });
  }
  for (const mauvais of ['https://cloud.umami.is/script.js', '0f3c4b5a', 12]) {
    avecDepot((ecrire) => ecrire('site.json', { ...reglages(), umami: mauvais }), (resultat) => {
      expect(resultat.status, String(mauvais)).toBe(1);
      expect(resultat.stderr).toContain('« umami » doit être vide ou contenir l\'ID du site Umami');
    });
  }
  // Umami seul : mesure.js porte l'ID, sans adresse GoatCounter ; aucun script d'Umami chargé.
  avecDepot((ecrire) => ecrire('site.json', {
    ...reglages(), goatcounter: '', umami: '0F3C4B5A-1234-4cde-9abc-0123456789ab', umami_script: 'https://cloud.umami.is/script.js',
  }), (resultat, racine) => {
    expect(resultat.status, resultat.stderr).toBe(0);
    const accueil = fs.readFileSync(path.join(racine, '_site', 'index.html'), 'utf8');
    expect(accueil).toMatch(/<script src="[^"]*\/_\/mesure\.js(\?v=[0-9a-f]+)?" data-umami="0f3c4b5a-1234-4cde-9abc-0123456789ab" defer><\/script>/);
    expect(accueil).not.toMatch(/goatcounter|script\.js/i);
  });
});

test('fiche en ligne devenue invalide (--precedent) : retirée du site et signalée comme telle', () => {
  avecDepot((ecrire) => {
    // Identifiant différent du dossier : erreur qui retient toujours la fiche (deux pages ne partagent pas une adresse).
    ecrire('contenus/essai/deux/contenu.json', contenu('deux', { id: 'deux-bis' }));
    ecrire('etat-en-ligne.json', { format: 1, publiees: ['essai/deux/', 'essai/un/'] });
  }, (resultat, racine) => {
    const { spawnSync } = require('node:child_process');
    const resume = path.join(racine, 'resume.md');
    const r = spawnSync('python3', [path.join(DEPOT, 'outils', 'construire.py'), '--racine', racine, '--sortie',
      path.join(racine, '_site'), '--precedent', path.join(racine, 'etat-en-ligne.json'), '--resume', resume], { encoding: 'utf8' });
    expect(r.status, r.stderr).toBe(0);
    const [retenue] = lireEtat(racine).a_corriger.fiches_retenues;
    expect(retenue).toMatchObject({ fiche: 'contenus/essai/deux/contenu.json', etait_en_ligne: true });
    expect(fs.existsSync(path.join(racine, '_site', 'essai', 'deux'))).toBe(false);
    expect(fs.readFileSync(resume, 'utf8')).toMatch(/« Contenu deux »\*\* \(`contenus\/essai\/deux\/contenu\.json`\)\. \*\*Retirée du site\*\* : elle était en ligne\./);
    // Sans état précédent, la même fiche est seulement retenue.
    expect(construire(racine).status).toBe(0);
    expect(lireEtat(racine).a_corriger.fiches_retenues[0].etait_en_ligne).toBe(false);
  });
});
