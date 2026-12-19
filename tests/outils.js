// Outils partagés par les tests : données du dépôt, pages attendues (TRAME § 3), pages construites, dépôt factice.
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

// CODE : ce dépôt (outils, gabarits, tests). DEPOT : le dépôt dont la suite « publication » vérifie le site construit,
// ce dépôt par défaut ; lot 1h : DEPOT_PUBLICATION désigne un autre dépôt (dépôts factices du critère d'acceptation,
// outils/critere-publication.js), dont le site construit est servi par le serveur de test (playwright.config.js).
const CODE = path.resolve(__dirname, '..');
const DEPOT = process.env.DEPOT_PUBLICATION ? path.resolve(process.env.DEPOT_PUBLICATION) : CODE;
const SITE = path.join(DEPOT, '_site');
// Annale de référence (TRAME § 11), copie figée pour les tests : ils ne lisent jamais le fichier publié de medias/depots/,
// que le back-office peut supprimer ou remplacer (correctif du lot 1g : une suppression d'annale bloquait la publication).
const ANNALE_REFERENCE = path.join(__dirname, 'donnees', 'annale-reference', 'levage-dechargement-sacs-linge.html');

const lireJSON = (fichier) => JSON.parse(fs.readFileSync(path.join(DEPOT, fichier), 'utf8'));
const site = lireJSON('site.json');
const themes = lireJSON('catalogue/themes.json');
const publics = lireJSON('catalogue/publics.json');

function sousDossiers(dossier) {
  return fs.readdirSync(dossier, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
}

// Collections et contenus tels que décrits dans contenus/ (sources, pas le site construit).
function collections() {
  // Lot 1h : un dépôt sans aucun contenu (critère d'acceptation) n'a pas de dossier contenus/.
  if (!fs.existsSync(path.join(DEPOT, 'contenus'))) return [];
  return sousDossiers(path.join(DEPOT, 'contenus')).map((id) => {
    const collection = lireJSON(`contenus/${id}/collection.json`);
    return {
      id,
      ...collection,
      contenus: sousDossiers(path.join(DEPOT, 'contenus', id)).map((c) => {
        const contenu = lireJSON(`contenus/${id}/${c}/contenu.json`);
        // Thème et publics hérités de la collection, sauf surcharge (TRAME § 5).
        // 18/12/2026 : adresse écrite par la construction (adresses par famille), sinon /<collection>/<dossier>/.
        return { ...contenu, theme: contenu.theme || collection.theme, publics: contenu.publics || collection.publics,
          collection: id, dossier: `${id}/${c}/`, chemin: adresses()[`${id}/${c}`] || `${id}/${c}/` };
      }),
    };
  });
}

// Adresses des contenus publiés, écrites par la construction (etat.json → adresses) ; vide avant toute construction.
function adresses() {
  try { return etat().adresses || {}; } catch { return {}; }
}

// État de la publication écrit par la construction (lot 1e) : pages des fiches publiées, fiches retenues, etc.
// Une fiche « relu » retenue pour une erreur de contenu n'est pas publiée : les tests ne l'attendent pas.
const etat = () => JSON.parse(fs.readFileSync(path.join(SITE, 'admin', 'etat.json'), 'utf8'));
const publiee = (chemin) => etat().publiees.includes(chemin);

const contenus = () => collections().flatMap((c) => c.contenus).filter((c) => c.statut !== 'brouillon' && publiee(c.chemin));

// Fiches d'annales (à plat annales/<id>.json ou en dossier annales/<id>/annale.json) ; publiées = statut « relu » et
// non retenues par la construction.
function annales({ toutes = false } = {}) {
  const dossier = path.join(DEPOT, 'annales');
  if (!fs.existsSync(dossier)) return [];
  const fiches = [];
  for (const e of fs.readdirSync(dossier, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    try {
      if (e.isDirectory()) fiches.push(lireJSON(`annales/${e.name}/annale.json`));
      else if (e.name.endsWith('.json')) fiches.push(lireJSON(`annales/${e.name}`));
    } catch { /* fiche illisible : la construction la signale et ne la publie pas */ }
  }
  return fiches.map((a) => ({ ...a, chemin: `annales/${a.id}/`, type: 'annale' }))
    .filter((a) => toutes || (a.statut === 'relu' && publiee(a.chemin)));
}

// Toutes les cartes du catalogue : contenus publiés puis annales publiées.
const cartesCatalogue = () => [...contenus(), ...annales()];

// Un thème est actif s'il a au moins un contenu ou une annale publiés ; sinon il n'a pas de page (« Bientôt »).
const themeActif = (id) => cartesCatalogue().some((c) => c.theme === id);
const themesActifs = () => themes.filter((t) => themeActif(t.id));

// Pages de TRAME § 3 (sauf « annale », lot 2) : [adresse relative à la base, gabarit].
function pagesAttendues() {
  const pages = [['', 'accueil'], ['catalogue/', 'catalogue']];
  for (const p of publics) pages.push([`${p.id}/`, 'liste']);
  for (const t of themesActifs()) pages.push([`${t.id}/`, 'liste']);
  for (const c of collections()) {
    // Seulement les contenus publiés (un brouillon n'a pas de page), et la collection s'il y en a au moins un.
    const publies = c.contenus.filter((y) => y.statut !== 'brouillon' && publiee(y.chemin));
    // 18/12/2026 : une collection rangée dans une seule famille n'a plus de page (adresses par famille).
    if (publies.length && !(etat().collections_sans_page || []).includes(c.id)) pages.push([`${c.id}/`, 'collection']);
    for (const x of publies) pages.push([x.chemin, x.mode === 'repris' ? 'contenu repris' : 'contenu']);
  }
  // Lot 3a : pages de famille (/<thème>/<famille>/), telles que la construction les a écrites.
  for (const chemin of etat().pages_de_famille || []) pages.push([chemin, 'famille']);
  pages.push(['annales/', 'annales']);
  for (const p of publics) pages.push([`annales/${p.id}/`, 'annales']);
  for (const a of annales()) pages.push([a.chemin, 'annale']);
  pages.push(['labo/', 'vitrine-section']);
  if (lireJSON('catalogue/a-venir.json').atelier) pages.push(['atelier/', 'vitrine-section']);
  for (const s of ['a-propos/', 'contact/', 'mentions-legales/', '404.html']) pages.push([s, 'service']);
  return pages;
}

// Toutes les pages HTML du site public écrites dans _site/ (adresses relatives à la base). Le back-office /admin/
// en est exclu : les règles du site public (requêtes, poids, h1…) ne s'y appliquent pas (tests/admin.spec.js).
// Lot 1-A : sans les pages de correspondance des anciens noms de pages des dépôts repris (redirections noindex,
// <html data-correspondance>) : pagesDeCorrespondance() les liste, tests/liens.spec.js vérifie leur cible.
const estCorrespondance = (fichier) => /<html[^>]*\sdata-correspondance[\s>]/.test(fs.readFileSync(fichier, 'utf8').slice(0, 400));
function fichiersHtml(racineSite = SITE) {
  const pages = [];
  (function parcourir(dossier, prefixe) {
    for (const e of fs.readdirSync(dossier, { withFileTypes: true })) {
      if (e.isDirectory()) {
        if (!(prefixe === '' && ['_', 'admin'].includes(e.name))) parcourir(path.join(dossier, e.name), `${prefixe}${e.name}/`);
      } else if (e.name.endsWith('.html')) {
        pages.push(e.name === 'index.html' ? prefixe : prefixe + e.name);
      }
    }
  }(racineSite, ''));
  return pages.sort();
}
const pagesConstruites = () => fichiersHtml().filter((c) => !estCorrespondance(fichierDePage(c)));
const pagesDeCorrespondance = () => fichiersHtml().filter((c) => estCorrespondance(fichierDePage(c)));

// Lot 3a : pages de module des gros dépôts repris (?ex=) : publiées, hors du sitemap.
const pagesDeModule = () => contenus().filter((c) => c.module === true).map((c) => c.chemin);

const fichierDePage = (chemin) => path.join(SITE, chemin.endsWith('.html') ? chemin : `${chemin}index.html`);
const estRepris = (chemin) => contenus().some((c) => c.chemin === chemin && (c.mode === 'repris' || c.fichier));
// Fichier autonome publié tel quel (contenu repris ou annale) : seule son enveloppe est vérifiée (TRAME § 8).
const estAutonome = (chemin) => estRepris(chemin) || annales().some((a) => a.chemin === chemin);

// Dépôt factice minimal, modifiable par une fonction avant la construction : site.json et catalogue/ du dépôt d'essai
// figé (tests/donnees/depot-admin/, lot 1f : jamais les réglages ni le catalogue réels, que /admin/ modifie), une
// collection « essai » de trois contenus natifs.
const DONNEES_ESSAI = path.join(__dirname, 'donnees', 'depot-admin');
function depotFactice(modifier) {
  const racine = fs.mkdtempSync(path.join(os.tmpdir(), 'industrie-education-'));
  const ecrire = (fichier, donnees) => {
    const cible = path.join(racine, fichier);
    fs.mkdirSync(path.dirname(cible), { recursive: true });
    fs.writeFileSync(cible, typeof donnees === 'string' ? donnees : `${JSON.stringify(donnees, null, 2)}\n`);
  };
  ecrire('site.json', fs.readFileSync(path.join(DONNEES_ESSAI, 'site.json'), 'utf8'));
  fs.cpSync(path.join(DONNEES_ESSAI, 'catalogue'), path.join(racine, 'catalogue'), { recursive: true });
  ecrire('contenus/essai/collection.json', {
    titre: 'Essai', theme: 'mecanique', publics: ['si'], description: 'Collection factice.',
  });
  for (const id of ['un', 'deux', 'trois']) {
    ecrire(`contenus/essai/${id}/contenu.json`, {
      id, titre: `Contenu ${id}`, type: 'cours', niveau: 1, description: 'Contenu factice pour les tests.', mode: 'natif',
    });
    ecrire(`contenus/essai/${id}/index.html`, '<p>Contenu factice.</p>\n');
  }
  ecrire('catalogue/a-la-une.json', ['un', 'deux', 'trois']);
  if (modifier) modifier(ecrire, racine);
  return racine;
}

// Sert un site construit (dossier quelconque) comme GitHub Pages, le temps d'un test : { adresse, arreter }.
async function servirSite(dossier, port) {
  const processus = spawn(process.execPath, [path.join(__dirname, 'serveur.js')], {
    env: { ...process.env, PORT: String(port), DOSSIER_SITE: dossier }, stdio: 'ignore',
  });
  const adresse = `http://127.0.0.1:${port}${site.base}`;
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(adresse)).status) break; } catch { await new Promise((r) => setTimeout(r, 50)); }
  }
  return { adresse, arreter: () => processus.kill() };
}

// Styles calculés de chaque élément du corps d'une page, pièces de l'enveloppe exclues (garde-fou « aucun style du
// fichier autonome n'est écrasé ») ; « apres » permet d'agir sur la page avant le relevé (ex. choisir un mode).
const PROPRIETES_RELEVEES = ['display', 'position', 'visibility', 'boxSizing', 'color', 'backgroundColor', 'fontFamily',
  'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'letterSpacing', 'textDecorationLine', 'textTransform', 'textAlign',
  'whiteSpace', 'listStyleType', 'marginTop', 'marginBottom', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  'borderTopWidth', 'borderTopStyle', 'borderTopColor', 'borderLeftWidth', 'borderLeftColor', 'minHeight', 'cursor',
  'opacity', 'zIndex'];

// Lot 1-A : Math.random est amorcé de la même façon dans les deux pages comparées (original et enveloppé), pour qu'un
// fichier qui tire son contenu au hasard (exercice à valeurs aléatoires, jeu) produise les mêmes éléments.
async function stylesDuCorps(browser, adresse, apres) {
  const contexte = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await contexte.addInitScript(() => {
    let graine = 20261209;
    Math.random = () => {
      graine = (graine + 0x6D2B79F5) | 0;
      let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  });
  const page = await contexte.newPage();
  page.on('dialog', (d) => d.accept());
  await page.goto(adresse);
  if (apres) await apres(page);
  // Animations et transitions menées à leur fin (14/12/2026) : une page relevée en cours d'animation (apparition
  // progressive) donnait une opacité différente d'un relevé à l'autre. Même règle des deux côtés de la comparaison.
  await page.addStyleTag({ content: '*,*::before,*::after{transition-duration:0s!important;transition-delay:0s!important;animation-duration:0s!important;animation-delay:0s!important}' });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const styles = await page.evaluate((proprietes) => [...document.body.querySelectorAll('*')]
    // Bouton « Signaler / commenter » du gabarit ([data-ie-signaler]) : caché dans le fichier seul, montré par
    // l'enveloppe (statique/contact.js) ; seul écart voulu. Bandeau de consentement GA4 ([data-ie-consentement], 19/12/2026) :
    // ajouté par mesure.js en fin de <body>, isolé dans un shadow DOM, il ne change aucun style du fichier.
    .filter((e) => !e.closest('.enveloppe-tete, .enveloppe-pied, .enveloppe-fiche, .enveloppe-ancre, [data-ie-signaler], [data-ie-consentement]'))
    .map((e) => {
      const s = getComputedStyle(e);
      return `${e.tagName}.${typeof e.className === 'string' ? e.className : ''} ${proprietes.map((p) => s[p]).join('|')}`;
    }), PROPRIETES_RELEVEES);
  await contexte.close();
  return styles;
}

// Fichier JSON du dépôt d'essai figé (réglages et catalogue des dépôts factices).
const lireEssai = (fichier) => JSON.parse(fs.readFileSync(path.join(DONNEES_ESSAI, fichier), 'utf8'));

function construire(racine, env = {}) {
  return spawnSync('python3', [path.join(CODE, 'outils', 'construire.py'), '--racine', racine,
    '--sortie', path.join(racine, '_site')], { encoding: 'utf8', env: { ...process.env, ...env } });
}

// Fichiers autonomes publiés : [chemin, fichier brut, genre, suffixe d'adresse]. 14/12/2026 : la page d'un module (?ex=
// ou #ancre) et la page propre de chacune de ses ressources viennent du même fichier, celui du module ; genre
// « module » ou « exercice », suffixe ?ex=… ou #ancre qui ouvre la ressource dans le fichier brut.
function autonomes() {
  const fichierDe = (c) => (c.fichier ? path.join(DEPOT, c.fichier) : path.join(DEPOT, 'contenus', c.dossier, 'index.html'));
  const tous = contenus();
  const modules = Object.fromEntries(tous.filter((c) => c.module === true).map((c) => [c.collection, c]));
  const avecRessources = new Set(tous.filter((c) => c.ex || c.ancre).map((c) => c.collection));
  return [
    ...tous.filter((c) => !(c.ex || c.ancre) && (c.mode === 'repris' || c.fichier))
      // 18/12/2026 : fichier à plusieurs vues ouvert sur l'une d'elles (« ouvrir_ancre ») : genre « vue ».
      .map((c) => [c.chemin, fichierDe(c), c.module === true && avecRessources.has(c.collection) ? 'module'
        : (c.ouvrir_ancre ? 'vue' : ''), c.ouvrir_ancre ? `#${c.ouvrir_ancre}` : '']),
    ...tous.filter((c) => (c.ex || c.ancre) && modules[c.collection])
      .map((c) => [c.chemin, fichierDe(modules[c.collection]), 'exercice', c.ex ? `?ex=${encodeURIComponent(c.ex)}` : `#${c.ancre}`,
        `${'../'.repeat(c.chemin.split('/').filter(Boolean).length)}${modules[c.collection].chemin}i/`]),
    ...annales().map((a) => [a.chemin, a.fichier ? path.join(DEPOT, a.fichier) : path.join(DEPOT, 'annales', a.id, 'index.html'), '', '']),
  ];
}

// Annales (audit SEO du 11/12/2026) : outils/construire.py (externaliser_images) sort de la page chaque <img> intégrée
// en base64 de 4 Ko au moins (hors <script>) vers i/<empreinte>.<ext>, avec loading="lazy" dès la troisième image, sauf les fonds de tracé (« sk-bg »).
// Même transformation sur le fichier d'origine, pour comparer « original + enveloppe » au fichier publié.
function commeExternalise(source, prefixe = 'i/') {
  const crypto = require('node:crypto');
  const ecrites = new Map();
  return source.split(/(<script\b[\s\S]*?<\/script>)/i).map((morceau, i) => (i % 2 ? morceau : morceau.replace(
    /(<img\b[^>]*?\ssrc=")data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=\s]+)(")/gi,
    (tout, avant, type, b64, apres) => {
      const donnees = Buffer.from(b64.replace(/\s/g, ''), 'base64');
      if (donnees.length < 4096) return tout;
      const ext = type.toLowerCase() === 'jpeg' || type.toLowerCase() === 'jpg' ? 'jpg' : type.toLowerCase();
      const nom = `${crypto.createHash('sha256').update(donnees).digest('hex').slice(0, 12)}.${ext}`;
      if (!ecrites.has(nom)) ecrites.set(nom, ecrites.size);
      let balise = `${avant}${prefixe}${nom}${apres}`;
      const cachee = /\shidden\b|class="[^"]*\bsk-/i.test(tout);  // fond de tracé : jamais différé
      if (ecrites.get(nom) >= 2 && !cachee && !/\sloading=/i.test(avant)) balise = balise.replace('<img', '<img loading="lazy" decoding="async"');
      return balise;
    }))).join('');
}


// 19/12/2026 (référencement) : quand l'enveloppe donne le titre (et la description) de la page, ceux de l'en-tête du
// fichier sont retirés, le corps restant intact (outils/construire.py, envelopper). Même retrait, pour comparer.
function sansTitreDuFichier(html, debutTete) {
  // Fin de l'en-tête : le dernier </head> avant <body> (un commentaire ou un script peut citer « </head> » plus tôt).
  const body = html.search(/<body[\s>]/i);
  const fin = html.slice(0, body < 0 ? html.length : body).search(/<\/head\s*>(?![\s\S]*<\/head\s*>)/i);
  let tete = html.slice(0, fin);
  if (/<title\b/i.test(debutTete)) tete = tete.replace(/[ \t]*<title\b[^>]*>[\s\S]*?<\/title\s*>[ \t]*\n?/gi, '');
  if (/<meta\b(?=[^>]*\bname\s*=\s*["']?description\b)/i.test(debutTete)) {
    tete = tete.replace(/[ \t]*<meta\b(?=[^>]*\bname\s*=\s*["']?description\b)[^>]*>[ \t]*\n?/gi, '');
  }
  return tete + html.slice(fin);
}

module.exports = {
  CODE, DEPOT, SITE, ANNALE_REFERENCE, site, themes, publics, collections, contenus, annales, etat, cartesCatalogue, themeActif, themesActifs, pagesAttendues,
  pagesConstruites, pagesDeCorrespondance, pagesDeModule, fichiersHtml, fichierDePage, estRepris, estAutonome, depotFactice, construire, servirSite, stylesDuCorps, lireJSON,
  DONNEES_ESSAI, lireEssai, commeExternalise, autonomes, sansTitreDuFichier,
};
