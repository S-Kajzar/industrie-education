#!/usr/bin/env node
// Rapport des tests de « Publier le site » (lot 1f), d'après le rapport JSON de Playwright (.cache/resultats-tests.json,
// écrit en intégration continue, playwright.config.js). Lancé après les tests, qu'ils aient réussi ou non.
//
//   - Test en échec (après sa nouvelle tentative) : la publication s'arrête. Le résumé de publication l'explique :
//     nom du test, catégorie (code, et non contenu), première action (relancer l'exécution : « Re-run failed jobs »),
//     seconde action si l'échec se répète (transmettre le résumé à une session Claude Code). Le bandeau de /admin/
//     donne la même explication, d'après les annotations de l'exécution (admin/admin.js).
//   - Test instable (réussi à la seconde tentative) : il ne bloque pas. Il est listé dans le résumé (« Tests instables :
//     … ») et ajouté à _site/admin/etat.json parmi les « autres » points à corriger : le bandeau le compte.
//
// Usage : node outils/rapport-tests.js --resultats .cache/resultats-tests.json [--suite publication|complete]
//                                      [--resume $GITHUB_STEP_SUMMARY] [--etat _site/admin/etat.json]
// Code de sortie toujours 0 : c'est l'étape des tests qui arrête la publication, jamais ce rapport.
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const RELANCER = 'Relancez l’exécution : onglet **Actions** de GitHub → cette exécution → bouton **Re-run failed jobs**.';
const TRANSMETTRE = 'Si l’échec se répète : copiez ce résumé (toute cette page) dans une session Claude Code, qui corrigera le code.';
const CORRECTION_INSTABLE = 'Rien à faire pour publier : le test a réussi à la seconde tentative. S’il revient souvent, '
  + 'transmettez le résumé de publication à une session Claude Code.';

// Tests du rapport : [{ nom, fichier, ligne, projet, statut, erreur }].
function lireTests(rapport) {
  const tests = [];
  // Premier niveau : un fichier (son titre est son nom, déjà donné par spec.file) ; puis les blocs describe.
  (function parcourir(suite, titres, niveau) {
    for (const s of suite.suites || []) parcourir(s, niveau === 0 ? [] : [...titres, s.title].filter(Boolean), niveau + 1);
    for (const spec of suite.specs || []) {
      for (const t of spec.tests || []) {
        const derniere = (t.results || []).slice(-1)[0] || {};
        const erreur = derniere.error || (derniere.errors || [])[0] || {};
        tests.push({
          nom: [...titres, spec.title].join(' › '),
          fichier: spec.file,
          ligne: spec.line,
          projet: t.projectName,
          statut: t.status,
          erreur: String(erreur.message || '').replace(/\u001b\[[0-9;]*m/g, '').split('\n').find((l) => l.trim()) || '',
        });
      }
    }
  }(rapport, [], 0));
  return tests;
}

const designation = (t) => `\`${t.fichier}:${t.ligne}\` › ${t.nom}`;

function analyser(rapport) {
  const tests = rapport ? lireTests(rapport) : [];
  const erreursGlobales = rapport ? (rapport.errors || []).map((e) => String(e.message || e).split('\n')[0]) : [];
  return {
    tests,
    echecs: tests.filter((t) => t.statut === 'unexpected'),
    instables: tests.filter((t) => t.statut === 'flaky'),
    reussis: tests.filter((t) => t.statut === 'expected').length,
    erreursGlobales,
    duree: rapport && rapport.stats ? Math.round(rapport.stats.duration / 1000) : null,
    absent: !rapport,
  };
}

function resume(a, suite) {
  const lignes = [];
  const libelle = suite === 'publication' ? 'suite « publication »' : suite === 'complete' ? 'suite complète' : 'tests';
  const arret = a.echecs.length || a.erreursGlobales.length || a.absent;
  if (arret) {
    lignes.push('## Publication arrêtée : un test a échoué', '',
      '**Catégorie : code, et non contenu.** Le site en ligne n’a pas changé. Vos fiches ne sont pas en cause : ce '
      + 'test vérifie le code ou le site construit, et son échec vient du code ou d’un test instable.', '');
    if (a.echecs.length) {
      lignes.push(a.echecs.length > 1 ? 'Tests en échec :' : 'Test en échec :', '');
      for (const t of a.echecs.slice(0, 10)) lignes.push(`- ${designation(t)}${t.erreur ? ` : ${t.erreur.slice(0, 200)}` : ''}`);
      if (a.echecs.length > 10) lignes.push(`- … et ${a.echecs.length - 10} autres.`);
    } else if (a.erreursGlobales.length) {
      lignes.push('Les tests n’ont pas pu se lancer :', '', ...a.erreursGlobales.slice(0, 5).map((e) => `- ${e}`));
    } else {
      lignes.push('Les tests n’ont pas pu se lancer (rapport des tests absent).');
    }
    lignes.push('', 'Que faire :', '', `1. ${RELANCER}`, `2. ${TRANSMETTRE}`, '');
  }
  if (a.instables.length) {
    lignes.push('## Tests instables (ils n’ont pas bloqué la publication)', '',
      `Tests instables : ${a.instables.map(designation).join(' ; ')}.`, '', CORRECTION_INSTABLE, '');
  }
  if (!a.absent) {
    const s = (n) => (n > 1 ? 's' : '');
    lignes.push(`Tests (${libelle}) : ${a.reussis} réussi${s(a.reussis)}${a.instables.length ? `, ${a.instables.length} instable${s(a.instables.length)}` : ''}`
      + `${a.echecs.length ? `, ${a.echecs.length} en échec` : ''}${a.duree !== null ? `, en ${a.duree} s` : ''}.`, '');
  }
  return lignes.join('\n');
}

// Tests instables ajoutés aux « autres » points à corriger de l'état de la publication (bandeau de /admin/).
function completerEtat(etat, instables) {
  if (!instables.length) return etat;
  const a = etat.a_corriger || (etat.a_corriger = {});
  a.autres = [...(a.autres || []), ...instables.map((t) => ({
    objet: 'Test instable',
    message: `« ${t.nom} » (${t.fichier}:${t.ligne}) a réussi à la seconde tentative.`,
    correction: CORRECTION_INSTABLE,
  }))];
  if (etat.comptes) etat.comptes.a_corriger = (etat.comptes.a_corriger || 0) + instables.length;
  return etat;
}

if (require.main === module) {
  const option = (nom) => { const i = process.argv.indexOf(nom); return i > 0 ? process.argv[i + 1] : ''; };
  try {
    let rapport = null;
    try { rapport = JSON.parse(fs.readFileSync(option('--resultats') || path.join('.cache', 'resultats-tests.json'), 'utf8')); } catch { /* absent */ }
    const a = analyser(rapport);
    const texte = resume(a, option('--suite'));
    console.log(texte);
    if (option('--resume')) fs.appendFileSync(option('--resume'), `${texte}\n`);
    if (option('--etat') && a.instables.length && fs.existsSync(option('--etat'))) {
      const etat = completerEtat(JSON.parse(fs.readFileSync(option('--etat'), 'utf8')), a.instables);
      fs.writeFileSync(option('--etat'), `${JSON.stringify(etat, null, 2)}\n`);
    }
  } catch (erreur) {
    console.log(`Rapport des tests impossible : ${erreur.message}`);
  }
}

module.exports = { lireTests, analyser, resume, completerEtat, RELANCER, TRANSMETTRE };
