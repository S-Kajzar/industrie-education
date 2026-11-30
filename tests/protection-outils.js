// Outils des tests du gabarit v2 et de la protection des réponses (lot 2) : fichiers d'essai, protection par
// production/proteger.py dans un dossier temporaire, « textes secrets » relevés dans la version en clair.
// Uniquement des fichiers de tests/donnees/ et de production/ (jamais medias/depots/ ni annales/).
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { DEPOT } = require('./outils');
const { lireConfiguration } = require('../outils/charge-annale');

const DONNEES = path.join(__dirname, 'donnees');
const REFERENCE_V1 = path.join(DONNEES, 'annale-reference', 'levage-dechargement-sacs-linge.html');
const REFERENCE_V2 = path.join(DONNEES, 'annale-reference', 'levage-dechargement-sacs-linge-v2.html');
const FICHE_REFERENCE = path.join(DONNEES, 'annale-reference', 'levage-dechargement-sacs-linge.json');
const EXERCICE_COURS = path.join(DONNEES, 'exercice-cours', 'pied-a-coulisse-et-micrometre.html');
const GABARIT = path.join(DEPOT, 'production', 'gabarit-exercice-interactif.html');
const PROTEGER = path.join(DEPOT, 'production', 'proteger.py');

const adresse = (fichier) => pathToFileURL(fichier).href;
const proteger = (...args) => spawnSync('python3', [PROTEGER, ...args], { encoding: 'utf8' });

// Gabarit d'exemple protégé, produit une fois par processus de test (la clé change à chaque protection).
let gabaritProtege = null;
function gabaritProtegeChemin() {
  if (gabaritProtege && fs.existsSync(gabaritProtege)) return gabaritProtege;
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'gabarit-protege-'));
  gabaritProtege = path.join(dossier, 'gabarit-protege.html');
  const r = proteger(GABARIT, gabaritProtege);
  if (r.status !== 0) throw new Error(r.stderr || r.stdout);
  return gabaritProtege;
}

// Texte comparable : entités décodées, espaces insécables et blancs réduits à une espace.
const ENTITES = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'', rsquo: '’', laquo: '«', raquo: '»' };
function normaliser(texte) {
  return String(texte)
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
      if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
      return ENTITES[e.toLowerCase()] ?? m;
    })
    .replace(/[  ]/g, ' ')
    .replace(/\s+/g, ' ');
}

// Une chaîne faite seulement de caractères base64 peut se trouver par hasard dans la charge encodée : on la cherche
// dans le texte privé de la charge.
const SANS_CHARGE = (texte) => texte.replace(/(<script type="application\/json" id="charge-industrie-education">)[\s\S]*?(<\/script>)/, '$1$2');
const BASE64 = /^[A-Za-z0-9+/=]+$/;
function present(secret, botte) {
  const texte = BASE64.test(secret) ? SANS_CHARGE(botte) : botte;
  return normaliser(texte).includes(secret);
}

// Chaînes « réponse » d'un correcteur : valeurs (point et virgule), mots-clés attendus et interdits, références, etc.
function chainesCorrecteur(g) {
  if (!g || typeof g !== 'object') return [];
  const sortie = [];
  const ajouter = (v) => { if (v !== null && v !== undefined && String(v).trim()) sortie.push(String(v).trim()); };
  if (g.type === 'num') {
    ajouter(g.value);
    ajouter(String(g.value).replace('.', ','));
  }
  for (const liste of [g.any, g.all, g.none, g.forbid]) {
    for (const motif of Array.isArray(liste) ? liste : []) for (const v of Array.isArray(motif) ? motif : [motif]) ajouter(v);
  }
  for (const v of [...(g.equals || []), ...(g.contains || [])]) ajouter(v);
  if (g.type === 'intset' && Array.isArray(g.value)) ajouter(g.value.join(', '));
  for (const synonymes of Object.values(g.solids || {})) for (const v of synonymes || []) ajouter(v);
  return sortie;
}

// Relevé dans la version EN CLAIR, ouverte dans la page : pour chaque question, groupe FAST et tracé, ses textes de
// correction (fragments de .q-expl d'au moins 12 caractères, libellés de la grille d'un tracé) ; et une « référence »,
// tout ce qui n'est pas secret (page sans corrections ni grilles ni configuration des correcteurs). Un secret n'est
// retenu que s'il figure dans le fichier en clair et nulle part dans la référence.
async function releverSecrets(page, fichierClair) {
  const texte = fs.readFileSync(fichierClair, 'utf8');
  await page.goto(adresse(fichierClair));
  const releve = await page.evaluate(() => {
    const fragments = (el) => {
      const sortie = [];
      if (!el) return sortie;
      const parcours = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = parcours.nextNode(); n; n = parcours.nextNode()) {
        const s = n.data.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
        if (s.length >= 12) sortie.push(s);
      }
      return sortie;
    };
    const groupes = [];
    for (const q of document.querySelectorAll('.q[data-q]:not(.fast-q)')) {
      groupes.push({ cle: `q:${q.dataset.q}`, ids: [q.dataset.q], textes: fragments(q.querySelector('.q-expl')) });
    }
    for (const f of document.querySelectorAll('.fast-q')) {
      groupes.push({ cle: `f:${f.id}`, ids: [...f.querySelectorAll('input[data-q]')].map((i) => i.dataset.q), textes: fragments(f.querySelector('.q-expl')) });
    }
    for (const s of document.querySelectorAll('.sketch[data-sketch]')) {
      const expl = [...s.querySelectorAll('.q-expl')].find((e) => !e.closest('.selfeval'));
      groupes.push({ cle: `s:${s.dataset.sketch}`, ids: [], textes: [...fragments(expl), ...[...s.querySelectorAll('.selfeval label.se-item')].flatMap(fragments)] });
    }
    const clone = document.documentElement.cloneNode(true);
    clone.querySelectorAll('.q-expl, .selfeval label.se-item').forEach((e) => e.remove());
    clone.querySelectorAll('script').forEach((s) => { if (/window\.__QCFG__\s*=/.test(s.textContent)) s.remove(); });
    return { groupes, reference: clone.outerHTML };
  });
  const config = lireConfiguration(texte);
  // La configuration sans ses correcteurs n'est pas secrète (libellés, barème, parties).
  const sansCorrecteurs = JSON.stringify(Object.fromEntries(Object.entries(config.questions)
    .map(([id, q]) => [id, Object.fromEntries(Object.entries(q).filter(([k]) => k !== 'grader'))])));
  const reference = normaliser(`${releve.reference} ${sansCorrecteurs} ${JSON.stringify(config.parties)}`);
  const clair = normaliser(texte);
  const groupes = releve.groupes.map((g) => {
    const correcteurs = g.ids.flatMap((id) => chainesCorrecteur((config.questions[id] || {}).grader));
    const garder = (s) => {
      const n = normaliser(s).trim();
      return n.length >= 3 && clair.includes(n) && !reference.includes(n);
    };
    return {
      cle: g.cle,
      textes: [...new Set(g.textes.map((s) => normaliser(s).trim()))].filter(garder),
      correcteurs: [...new Set(correcteurs.map((s) => normaliser(s).trim()))].filter(garder),
    };
  });
  return { groupes, reference };
}

// Propriétés énumérables de window, sérialisées (sans les nœuds du document ni les cycles).
async function serialiserWindow(page) {
  return page.evaluate(() => {
    const vus = new WeakSet();
    const morceaux = [];
    for (const cle of Object.keys(window)) {
      let valeur;
      try { valeur = window[cle]; } catch { continue; }
      try {
        morceaux.push(`${cle}=${JSON.stringify(valeur, (k, v) => {
          if (v && typeof v === 'object') {
            if (v instanceof Node || v === window || v instanceof Window) return undefined;
            if (vus.has(v)) return undefined;
            vus.add(v);
          }
          return typeof v === 'function' ? undefined : v;
        })}`);
      } catch { /* valeur non sérialisable */ }
    }
    return morceaux.join('\n');
  });
}

module.exports = {
  DONNEES, REFERENCE_V1, REFERENCE_V2, FICHE_REFERENCE, EXERCICE_COURS, GABARIT, PROTEGER, adresse, proteger,
  gabaritProtegeChemin, normaliser, present, chainesCorrecteur, releverSecrets, serialiserWindow,
};
