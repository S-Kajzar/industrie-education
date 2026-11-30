// Gabarit v2 et protection des réponses (lot 2), sur les fichiers de tests/donnees/ et le gabarit de production/ :
//   - inspection : aucun texte secret (valeurs attendues, mots-clés, références, textes de .q-expected et fragments de
//     .q-why) dans le fichier brut, dans outerHTML (au chargement, puis après saisie sans validation) ni dans les
//     propriétés de window ; après validation de Q1, seuls ceux de Q1 ; en examen, aucun avant la remise, tous après ;
//   - équivalence v1 / v2 de l'annale de référence : quatre réponses par question, mêmes statuts, points et messages,
//     mêmes points de tracés, même note globale dans les deux modes ;
//   - 20/20 en v1 et en v2 ; console sans erreur ni avertissement ; un id ou un name à chaque champ ;
//   - impression avant la remise sans correction ; accueil visible sans JavaScript ;
//   - événement « industrie-education:resultat » (et postMessage dans un cadre), sans aucune requête réseau.
// « Illisible à l'inspection, pas inviolable » : ces tests vérifient l'inspection, pas la résistance à un programme.
// Suite « code ».
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test, expect, chromium } = require('@playwright/test');
const { verifierCopie, candidats } = require('../outils/annale-parfaite');
const { lireConfiguration } = require('../outils/charge-annale');
const P = require('./protection-outils');

const PAIRES = [
  ['gabarit d’exemple', () => P.GABARIT, () => P.gabaritProtegeChemin()],
  ['annale de référence', () => P.REFERENCE_V1, () => P.REFERENCE_V2],
];

// Ouvre un fichier autonome sans réseau : seules les adresses file:, data: et blob: sont admises.
async function ouvrir(browser, fichier, options = {}) {
  const contexte = await browser.newContext({ locale: 'fr-FR', viewport: { width: 1280, height: 900 }, ...options });
  const reseau = [];
  await contexte.route(/^https?:\/\//, (route) => { reseau.push(route.request().url()); return route.abort(); });
  const page = await contexte.newPage();
  page.setDefaultTimeout(20_000);
  const console = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.push(`${m.type()} : ${m.text()}`); });
  page.on('pageerror', (e) => console.push(`pageerror : ${e.message}`));
  page.on('dialog', (d) => d.accept());
  await page.goto(P.adresse(fichier));
  return { contexte, page, reseau, console };
}

// Réponse juste de chaque question, choisie comme le contrôle 20/20 (premier candidat accepté par le correcteur).
async function bonnesReponses(page, config) {
  const reponses = {};
  for (const [id, q] of Object.entries(config.questions)) {
    const liste = candidats(q.grader || {});
    reponses[id] = await page.evaluate(({ liste, grader }) => liste.find((r) => {
      const n = window.Grading.grade(r, grader);
      return n && n.ok && n.score === 1;
    }) || liste[0] || '', { liste, grader: q.grader });
  }
  return reponses;
}

async function remettre(page) {
  await page.click('#exam-submit');
  await page.click('#exam-submit');
}

test.describe('inspection : rien de lisible avant la validation ou la remise', () => {
  test.describe.configure({ timeout: 180_000 });

  for (const [nom, clair, protege] of PAIRES) {
    test(`${nom} : fichier brut, outerHTML au chargement et après saisie, propriétés de window`, async ({ browser }) => {
      const releve = await browser.newPage();
      const { groupes } = await P.releverSecrets(releve, clair());
      await releve.close();
      const secrets = groupes.flatMap((g) => [...g.textes, ...g.correcteurs]);
      expect(secrets.length, 'textes secrets relevés dans la version en clair').toBeGreaterThan(nom.startsWith('annale') ? 150 : 10);
      expect(groupes.some((g) => g.correcteurs.length), 'valeurs de correcteurs relevées').toBe(true);
      const fuites = (botte) => secrets.filter((s) => P.present(s, botte));
      expect(fuites(fs.readFileSync(protege(), 'utf8')), 'fichier brut').toEqual([]);

      const { contexte, page } = await ouvrir(browser, protege());
      expect(fuites(await page.evaluate(() => document.documentElement.outerHTML)), 'outerHTML au chargement').toEqual([]);
      expect(fuites(await P.serialiserWindow(page)), 'propriétés de window au chargement').toEqual([]);
      // Entraînement, toutes les bonnes réponses saisies, aucune validée.
      const config = lireConfiguration(fs.readFileSync(clair(), 'utf8'));
      const reponses = await bonnesReponses(page, config);
      await page.click('[data-mode="training"]');
      for (const champ of await page.locator('.q-input[data-q], .q[data-q] .q-input, .sol input[data-q]').all()) {
        const id = await champ.getAttribute('data-q') || await champ.evaluate((e) => e.closest('.q[data-q]').dataset.q);
        await champ.fill(reponses[id] || '12');
      }
      expect(fuites(await page.evaluate(() => document.documentElement.outerHTML)), 'outerHTML après saisie sans validation').toEqual([]);
      expect(fuites(await P.serialiserWindow(page)), 'propriétés de window après saisie').toEqual([]);
      await contexte.close();
    });

    test(`${nom} : après validation de Q1 en entraînement, seuls les textes de Q1 apparaissent`, async ({ browser }) => {
      const releve = await browser.newPage();
      const { groupes } = await P.releverSecrets(releve, clair());
      await releve.close();
      const { contexte, page } = await ouvrir(browser, protege());
      await page.click('[data-mode="training"]');
      const q1 = page.locator('.q[data-q]:not(.fast-q)').first();
      const id = await q1.getAttribute('data-q');
      await q1.locator('.q-input').fill('0');
      await q1.locator('.btn-validate').click();
      await expect(q1.locator('.q-expl')).toBeVisible();
      const html = await page.evaluate(() => document.documentElement.outerHTML);
      const premier = groupes.find((g) => g.cle === `q:${id}`);
      expect(premier.textes.length).toBeGreaterThan(0);
      expect(premier.textes.filter((s) => !P.present(s, html)), 'textes de Q1 affichés').toEqual([]);
      const autres = groupes.filter((g) => g !== premier).flatMap((g) => g.textes).filter((s) => !premier.textes.includes(s));
      expect(autres.length).toBeGreaterThan(0);
      expect(autres.filter((s) => P.present(s, html)), 'textes des autres questions').toEqual([]);
      await contexte.close();
    });

    test(`${nom} : en examen, aucun texte avant la remise, tous après`, async ({ browser }) => {
      const releve = await browser.newPage();
      const { groupes } = await P.releverSecrets(releve, clair());
      await releve.close();
      const textes = groupes.flatMap((g) => g.textes);
      const { contexte, page } = await ouvrir(browser, protege());
      await page.click('[data-mode="exam"]');
      for (const champ of await page.locator('.q-input').all()) await champ.fill('1');
      const avant = await page.evaluate(() => document.documentElement.outerHTML);
      expect(textes.filter((s) => P.present(s, avant)), 'avant la remise').toEqual([]);
      const fenetre = await P.serialiserWindow(page);
      expect(textes.filter((s) => P.present(s, fenetre)), 'propriétés de window avant la remise').toEqual([]);
      await remettre(page);
      await expect(page.locator('#recap .final-note')).not.toBeEmpty();
      const apres = await page.evaluate(() => document.documentElement.outerHTML);
      expect(textes.filter((s) => !P.present(s, apres)), 'après la remise').toEqual([]);
      await contexte.close();
    });
  }
});

// --------------------------------------------------------------------------------------------------------------
// Équivalence v1 / v2 : quatre réponses par question (la bonne, une fausse, la bonne valeur sans unité, la bonne valeur
// avec une mauvaise unité), dans les deux modes ; tracés auto-évalués de la même façon.
const virgule = (v) => String(v).replace('.', ',');
function variante(g, bonne, k) {
  if (g && g.type === 'num') {
    const unite = g.unit ? g.unit.label : '';
    return [bonne, `${virgule(Number(g.value) * 3 + 7)}${unite ? ` ${unite}` : ''}`, virgule(g.value),
      unite ? `${virgule(g.value)} furlong` : `${virgule(g.value)} kg`][k];
  }
  return [bonne, 'réponse sans aucun rapport', bonne.toUpperCase(), `${bonne} ?`][k];
}

async function parcourir(browser, fichier, config, reponses, k, mode) {
  const { contexte, page, reseau } = await ouvrir(browser, fichier);
  await page.click(`[data-mode="${mode}"]`);
  const valeur = (id) => variante((config.questions[id] || {}).grader, reponses[id] || '', k);
  for (const q of await page.locator('.q[data-q]:not(.fast-q)').all()) {
    const id = await q.getAttribute('data-q');
    await q.locator('.q-input').fill(valeur(id));
    if (mode === 'training') await q.locator('.btn-validate').click();
  }
  for (const groupe of await page.locator('.fast-q').all()) {
    for (const champ of await groupe.locator('.sol input[data-q]').all()) await champ.fill(valeur(await champ.getAttribute('data-q')));
    if (mode === 'training') await groupe.locator('.btn-fast').click();
  }
  if (mode === 'exam') await remettre(page);
  for (const trace of await page.locator('.sketch[data-sketch]').all()) {
    if (mode === 'training') await trace.locator('.btn-sketch').click();
    // Une question dont dépend le tracé n'a pas pu être validée (saisie refusée) : le tracé reste fermé, en v1 comme
    // en v2 ; on le compare tel quel.
    await trace.locator('.selfeval').waitFor({ state: 'visible', timeout: 1500 }).catch(() => {});
    if (!(await trace.locator('.selfeval').isVisible())) continue;
    const criteres = await trace.locator('.selfeval input[data-crit]').all();
    for (const c of criteres.slice(0, k)) await c.check();
    await trace.locator('.btn-self').click();
  }
  const resultat = await page.evaluate(() => {
    const etat = window.__app__.state;
    const sortie = { questions: {}, traces: {}, note: (document.querySelector('#recap .final-note') || {}).textContent || '' };
    for (const q of document.querySelectorAll('.q[data-q]:not(.fast-q)')) {
      const unite = q.querySelector('.q-unit-msg');
      const e = etat[q.dataset.q] || {};
      sortie.questions[q.dataset.q] = {
        classe: ['is-ok', 'is-half', 'is-ko'].filter((c) => q.classList.contains(c)).join(' '),
        statut: (q.querySelector('.q-status') || {}).textContent || '', message: (q.querySelector('.q-msg') || {}).textContent || '',
        unite: unite && !unite.hidden ? unite.textContent.trim() : '', ok: e.ok, score: e.score, validee: !!e.validated,
      };
    }
    for (const champ of document.querySelectorAll('.sol input[data-q]')) {
      const e = etat[champ.dataset.q] || {};
      const sol = champ.closest('.sol');
      sortie.questions[champ.dataset.q] = { classe: sol.className, marque: (sol.querySelector('.mark') || {}).textContent || '', score: e.score };
    }
    for (const s of document.querySelectorAll('.sketch[data-sketch]')) {
      const e = etat[s.dataset.sketch] || {};
      sortie.traces[s.dataset.sketch] = { score: e.score, coches: e.self, texte: (s.querySelector('.se-score') || {}).textContent || '' };
    }
    return sortie;
  });
  expect(reseau, 'aucune requête réseau').toEqual([]);
  await contexte.close();
  return resultat;
}

test.describe('équivalence v1 / v2 de l’annale de référence', () => {
  test.describe.configure({ timeout: 240_000 });
  const NOMS = ['la bonne réponse', 'une réponse fausse', 'la bonne valeur sans unité', 'la bonne valeur, mauvaise unité'];
  for (const mode of ['training', 'exam']) {
    for (let k = 0; k < 4; k += 1) {
      test(`${mode === 'training' ? 'entraînement' : 'examen'} : ${NOMS[k]}`, async ({ browser }) => {
        const config = lireConfiguration(fs.readFileSync(P.REFERENCE_V1, 'utf8'));
        const { contexte, page } = await ouvrir(browser, P.REFERENCE_V1);
        const reponses = await bonnesReponses(page, config);
        await contexte.close();
        const v1 = await parcourir(browser, P.REFERENCE_V1, config, reponses, k, mode);
        const v2 = await parcourir(browser, P.REFERENCE_V2, config, reponses, k, mode);
        expect(Object.keys(v1.questions).length).toBeGreaterThan(30);
        expect(v1.note).toMatch(/\/20$/);
        expect(v2).toEqual(v1);
      });
    }
  }
});

// --------------------------------------------------------------------------------------------------------------
test.describe('20/20, console, champs, impression, accueil, événements', () => {
  test.describe.configure({ timeout: 180_000 });
  const FICHIERS = [
    ['gabarit v2 en clair', () => P.GABARIT],
    ['gabarit v2 protégé', () => P.gabaritProtegeChemin()],
    ['annale de référence v1', () => P.REFERENCE_V1],
    ['annale de référence v2', () => P.REFERENCE_V2],
  ];

  for (const [nom, fichier] of FICHIERS) {
    test(`20/20 dans les deux modes : ${nom}`, async ({ browser }) => {
      for (const mode of ['training', 'exam']) {
        const { contexte, page, console } = await ouvrir(browser, fichier());
        expect(await verifierCopie(page, mode, fs.readFileSync(fichier(), 'utf8')), `${mode}`).toEqual([]);
        expect(console).toEqual([]);
        await contexte.close();
      }
    });
  }

  test('console : aucune erreur, aucun avertissement, aucun problème de formulaire ; un id ou un name à chaque champ', async ({ browser }) => {
    // Chromium complet (et non la version allégée des tests) : il relève les problèmes de formulaire de l'onglet
    // « Issues » des outils de développement, comptés dans la console (21 sur l'annale de référence v1).
    let complet = null;
    try { complet = await chromium.launch({ channel: 'chromium' }); } catch { test.info().annotations.push({ type: 'note', description: 'Chromium complet indisponible : problèmes de formulaire non relevés.' }); }
    try {
      for (const [nom, fichier] of FICHIERS.filter(([n]) => !n.includes('v1'))) {
        for (const mode of ['training', 'exam']) {
          const navigateur = complet || browser;
          const { contexte, page, console } = await ouvrir(navigateur, fichier());
          const problemes = [];
          if (complet) {
            const cdp = await contexte.newCDPSession(page);
            cdp.on('Audits.issueAdded', (e) => problemes.push(`${e.issue.code} ${JSON.stringify(e.issue.details).slice(0, 120)}`));
            await cdp.send('Audits.enable');
          }
          expect(await verifierCopie(page, mode, fs.readFileSync(fichier(), 'utf8')), `${nom}, ${mode}`).toEqual([]);
          await page.locator('.sk-corr-toggle input').first().check({ force: true }).catch(() => {});
          const sansNom = await page.evaluate(() => [...document.querySelectorAll('input, select, textarea')]
            .filter((c) => !c.id && !c.name).map((c) => c.outerHTML.slice(0, 80)));
          expect(sansNom, `${nom}, ${mode} : champs sans id ni name`).toEqual([]);
          await page.waitForTimeout(300);
          expect(console, `${nom}, ${mode} : console`).toEqual([]);
          expect(problemes, `${nom}, ${mode} : problèmes relevés`).toEqual([]);
          await contexte.close();
        }
      }
    } finally {
      if (complet) await complet.close();
    }
  });

  for (const [nom, fichier] of [FICHIERS[1], FICHIERS[3]]) {
    test(`impression avant la remise ou la validation : aucune correction visible (${nom})`, async ({ browser }) => {
      for (const mode of ['training', 'exam']) {
        const { contexte, page } = await ouvrir(browser, fichier());
        await page.click(`[data-mode="${mode}"]`);
        for (const champ of await page.locator('.q-input').all()) await champ.fill('1');
        await page.emulateMedia({ media: 'print' });
        const visibles = await page.evaluate(() => [...document.querySelectorAll('.q-expl, .selfeval, .sk-print-corr, .q-expected, .q-why')]
          .filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && e.textContent.trim())
          .map((e) => e.className));
        expect(visibles, mode).toEqual([]);
        await contexte.close();
      }
    });
  }

  test('impression après la remise : identique à la v1 (annale de référence)', async ({ browser }) => {
    const textes = [];
    for (const fichier of [P.REFERENCE_V1, P.REFERENCE_V2]) {
      const { contexte, page } = await ouvrir(browser, fichier);
      await page.click('[data-mode="exam"]');
      await remettre(page);
      await expect(page.locator('#recap .final-note')).not.toBeEmpty();
      await page.emulateMedia({ media: 'print' });
      textes.push(await page.evaluate(() => [...document.querySelectorAll('.part, .recap')].map((e) => e.innerText).join('\n')
        .replace(/\d+:\d{2}:\d{2}/g, 'h:mm:ss')));
      await contexte.close();
    }
    expect(textes[0].length).toBeGreaterThan(1000);
    expect(textes[1]).toBe(textes[0]);
  });

  for (const [nom, fichier] of [FICHIERS[0], FICHIERS[1], FICHIERS[3]]) {
    test(`accueil statique, sans JavaScript : titre, présentation et cartes des deux modes (${nom})`, async ({ browser }) => {
      const { contexte, page } = await ouvrir(browser, fichier(), { javaScriptEnabled: false });
      const titre = page.locator('#home h1');
      await expect(titre).toBeVisible();
      expect((await titre.textContent()).trim().length).toBeGreaterThan(3);
      await expect(page.locator('#home .home-sub')).toBeVisible();
      expect((await page.locator('#home .home-sub').textContent()).trim().length).toBeGreaterThan(20);
      await expect(page.locator('#home .mode-card')).toHaveCount(2);
      for (const carte of await page.locator('#home .mode-card').all()) await expect(carte).toBeVisible();
      expect(await page.locator('h1').evaluateAll((h) => h.filter((e) => e.getClientRects().length).length)).toBe(1);
      await contexte.close();
    });
  }

  test('événement « industrie-education:resultat » : entraînement, examen, cadre parent, aucune requête réseau', async ({ browser }) => {
    const evenements = async (page) => page.evaluate(() => window.__resultats);
    const espion = () => {
      window.__resultats = [];
      window.addEventListener('industrie-education:resultat', (e) => window.__resultats.push(e.detail));
    };
    // Entraînement : un événement par validation.
    let { contexte, page, reseau } = await ouvrir(browser, P.REFERENCE_V2);
    await page.addInitScript(espion);
    await page.reload();
    await page.click('[data-mode="training"]');
    const q1 = page.locator('.q[data-q]:not(.fast-q)').first();
    await q1.locator('.q-input').fill('0');
    await q1.locator('.btn-validate').click();
    let liste = await evenements(page);
    expect(liste).toHaveLength(1);
    const enEntrainement = liste[0];
    expect(enEntrainement).toMatchObject({ id: 'levage-dechargement-sacs-linge', mode: 'training', question: expect.stringMatching(/^Q\d/), termine: false });
    expect(Object.keys(liste[0]).sort()).toEqual(['duree_s', 'id', 'mode', 'note_sur_20', 'parties', 'question', 'termine']);
    expect(typeof liste[0].note_sur_20).toBe('number');
    expect(typeof liste[0].duree_s).toBe('number');
    expect(liste[0].parties.length).toBe(5);
    for (const p of liste[0].parties) expect(Object.keys(p).sort()).toEqual(['num', 'obtenus', 'points']);
    expect(JSON.stringify(liste[0])).not.toMatch(/nom|eleve|reponse/i);
    expect(reseau).toEqual([]);
    await contexte.close();
    // Examen : un événement à la remise, la copie terminée.
    ({ contexte, page, reseau } = await ouvrir(browser, P.REFERENCE_V2));
    await page.addInitScript(espion);
    await page.reload();
    await page.click('[data-mode="exam"]');
    await page.locator('.q-input').first().fill('12');
    expect(await evenements(page)).toEqual([]);
    await remettre(page);
    liste = await evenements(page);
    expect(liste).toHaveLength(1);
    expect(liste[0]).toMatchObject({ mode: 'exam', question: null, termine: true });
    expect(reseau).toEqual([]);
    await contexte.close();
    // Dans un cadre : le même contenu, transmis par postMessage à la fenêtre parente.
    const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'cadre-'));
    try {
      fs.copyFileSync(P.REFERENCE_V2, path.join(dossier, 'annale.html'));
      fs.writeFileSync(path.join(dossier, 'parent.html'), '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Cadre</title></head><body>'
        + '<script>window.__messages = []; window.addEventListener("message", (e) => window.__messages.push(e.data));</script>'
        + '<iframe src="annale.html" width="1200" height="800" title="Annale"></iframe></body></html>');
      ({ contexte, page, reseau } = await ouvrir(browser, path.join(dossier, 'parent.html')));
      const cadre = page.frameLocator('iframe');
      await cadre.locator('[data-mode="training"]').click();
      const q = cadre.locator('.q[data-q]:not(.fast-q)').first();
      await q.locator('.q-input').fill('0');
      await q.locator('.btn-validate').click();
      await expect.poll(() => page.evaluate(() => window.__messages.length)).toBe(1);
      const [message] = await page.evaluate(() => window.__messages);
      expect(message.type).toBe('industrie-education:resultat');
      expect(message.resultat).toMatchObject({ id: 'levage-dechargement-sacs-linge', mode: 'training', question: enEntrainement.question });
      expect(reseau).toEqual([]);
      await contexte.close();
    } finally {
      fs.rmSync(dossier, { recursive: true, force: true });
    }
  });
});
