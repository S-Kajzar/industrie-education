// Configuration des questions d'un fichier du gabarit interactif, lue dans le TEXTE du fichier (lot 2), qu'il soit
// en clair (gabarit v1, ou v2 avant protection) ou protégé (gabarit v2, production/proteger.py).
//
// Le contrôle 20/20 (outils/annale-parfaite.js) en a besoin pour construire une copie juste : dans un fichier protégé,
// les correcteurs ne sont plus dans window.__QCFG__ mais dans la charge encodée
// (<script type="application/json" id="charge-industrie-education">). Ils sont décodés ici, dans Node : la page n'expose
// aucune globale avec des données décodées, et le contrôle n'en demande aucune.
//
// Encodage (même spécification que le moteur du gabarit v2 et que production/proteger.py) : pour chaque élément
// (« q:<question> », « f:<groupe FAST> », « s:<tracé> », « d:<fond> »), le JSON en UTF-8 est combiné par XOR à un
// flux mulberry32 amorcé par FNV-1a 32 bits de « clé:élément », puis écrit en base64. Un encodage, pas une sécurité.
'use strict';

const ID_CHARGE = 'charge-industrie-education';
const ID_FICHE = 'fiche-industrie-education';

function graine(texte) {
  let h = 0x811c9dc5;
  for (const o of Buffer.from(texte, 'utf8')) { h ^= o; h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

// Décode un élément de la charge ; null s'il n'y est pas.
function dechiffrer(charge, ident) {
  const espace = ident.charAt(0);
  const b64 = charge && charge[espace] && charge[espace][ident.slice(2)];
  if (typeof b64 !== 'string') return null;
  const octets = Buffer.from(b64, 'base64');
  let a = graine(`${charge.k}:${ident}`);
  let r = 0;
  for (let i = 0; i < octets.length; i += 1) {
    if ((i & 3) === 0) {
      a = (a + 0x6D2B79F5) | 0;
      let x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      r = (x ^ (x >>> 14)) >>> 0;
    }
    octets[i] ^= (r >>> ((i & 3) * 8)) & 255;
  }
  return JSON.parse(octets.toString('utf8'));
}

// Scripts du fichier : [{ attrs, contenu }].
function scripts(texte) {
  return [...texte.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map((m) => ({ attrs: m[1] || '', contenu: m[2] }));
}

function scriptParId(texte, id) {
  return scripts(texte).find((s) => new RegExp(`\\bid\\s*=\\s*["']${id}["']`).test(s.attrs)) || null;
}

// Valeur JSON qui commence à l'indice « debut » (objet ou tableau) : on cherche sa fin, chaînes comprises.
function valeurJSON(texte, debut) {
  let profondeur = 0;
  for (let i = debut; i < texte.length; i += 1) {
    const c = texte[i];
    if (c === '"') {
      for (i += 1; i < texte.length && texte[i] !== '"'; i += 1) if (texte[i] === '\\') i += 1;
    } else if (c === '{' || c === '[') profondeur += 1;
    else if (c === '}' || c === ']') {
      profondeur -= 1;
      if (profondeur === 0) return JSON.parse(texte.slice(debut, i + 1));
    }
  }
  throw new Error('valeur JSON non fermée');
}

function variable(contenu, nom) {
  const m = new RegExp(`window\\.${nom}\\s*=\\s*(?=[{\\[])`).exec(contenu);
  if (!m) return null;
  try {
    return valeurJSON(contenu, m.index + m[0].length);
  } catch (erreur) {
    throw new Error(`window.${nom} illisible (${erreur.message}) : fichier abîmé ?`);
  }
}

// { version: 'v1' | 'v2', protege, parties, questions: { id: { label, grader, … } }, traces: { id: { label, … } } }.
// Lève une erreur (message en français) si le fichier n'est pas bâti sur le gabarit interactif.
function lireConfiguration(texte) {
  const config = scripts(texte).find((s) => /window\.__QCFG__\s*=/.test(s.contenu) && /window\.__PARTS__\s*=/.test(s.contenu));
  const questions = config && variable(config.contenu, '__QCFG__');
  if (!questions) throw new Error('configuration des questions (window.__QCFG__) introuvable : gabarit non reconnu');
  const parties = variable(config.contenu, '__PARTS__') || [];
  const traces = variable(config.contenu, '__SKCFG__') || {};
  const blocCharge = scriptParId(texte, ID_CHARGE);
  const v2 = texte.includes('setAttribute("data-gabarit", "2")');
  if (!blocCharge) return { version: v2 ? 'v2' : 'v1', protege: false, parties, questions, traces };

  let charge;
  try { charge = JSON.parse(blocCharge.contenu); } catch { throw new Error('charge encodée illisible : fichier abîmé ?'); }
  if (!charge || charge.v !== 2) throw new Error('charge encodée d’une version inconnue');
  const complet = {};
  for (const id of Object.keys(questions)) complet[id] = { ...questions[id] };
  for (const id of Object.keys(charge.q || {})) {
    const secret = dechiffrer(charge, `q:${id}`);
    if (complet[id] && secret) complet[id].grader = secret.g;
  }
  for (const groupe of Object.keys(charge.f || {})) {
    const secret = dechiffrer(charge, `f:${groupe}`);
    for (const [id, grader] of Object.entries((secret && secret.g) || {})) if (complet[id]) complet[id].grader = grader;
  }
  return { version: 'v2', protege: true, parties, questions: complet, traces, charge };
}

// Fiche intégrée (format 1, production/FICHE-INTEGREE.md) ; null si absente ou illisible.
function ficheIntegree(texte) {
  const bloc = scriptParId(texte, ID_FICHE);
  if (!bloc) return null;
  try { return JSON.parse(bloc.contenu); } catch { return null; }
}

module.exports = { ID_CHARGE, ID_FICHE, graine, dechiffrer, lireConfiguration, ficheIntegree };
