// Titre de l'accueil tapé au clavier (DESIGN.md § 7) : titre du moment et accroches de site.json parcourus sans
// redite, une par visite (rotation gardée dans localStorage, le titre du moment ouvre le premier tour) ; texte final dans le h1 dès le chargement (lecteurs d'écran) ; frappe avec une faute de trois lettres
// effacée puis reprise ; rien ne bouge pendant la frappe ; sans frappe en mouvement réduit et sans JavaScript.
// Valable pour n'importe quel contenu : sans accroche dans site.json, toujours le titre du moment.
'use strict';

const { test, expect } = require('@playwright/test');
const { site } = require('./outils');

// Accroches par période (journée : en semaine de 6 h à 18 h ; soir : le reste). Ancien format : une seule liste.
// Corrections enchaînées (11/12/2026) : « [marche|fonctionne] » s'affiche « fonctionne ».
const finale = (a) => a.replace(/\[([^\[\]]*)\]/g, (m, v) => v.split('|').pop());
const normaliser = (liste) => (liste || [])
  .map((a) => finale(a).trim().split(/\r?\n/).map((l) => l.split(/\s+/).filter(Boolean).join(' ')).filter(Boolean).join('\n'))
  .filter(Boolean);
const brutes = site.accroches_accueil || {};
const PAR_PERIODE = Array.isArray(brutes)
  ? { journee: normaliser(brutes), soir: normaliser(brutes) }
  : { journee: normaliser(brutes.journee), soir: normaliser(brutes.soir) };
// Dates de chaque période, lues dans un navigateur réglé sur UTC : mercredi 10 h (journée), samedi 10 h (soir).
const DATES = { journee: new Date('2026-11-25T10:00:00Z'), soir: new Date('2026-11-28T10:00:00Z') };
// La période dont on teste le comportement : celle qui a le plus d'accroches.
const PERIODE = PAR_PERIODE.journee.length >= PAR_PERIODE.soir.length ? 'journee' : 'soir';
const ACCROCHES = PAR_PERIODE[PERIODE];
const BRUTES = (Array.isArray(brutes) ? brutes : brutes[PERIODE] || []).filter((a) => String(a).trim());
const TITRES = site.titres_accueil;

// Fige le hasard (fautes de frappe, mélange des tours suivants) ; sans mémoire, la première visite montre le titre du moment.
const figerHasard = (page, valeur) => page.addInitScript((v) => { Math.random = () => v; }, valeur);
// Force la rotation (localStorage « ie-titres-<période> ») : la visite montre l'élément k de la liste
// [titre du moment, accroche 0, accroche 1…].
const forcerTitre = (page, periode, k) => page.addInitScript(([cle, k, n]) => {
  const o = [k];
  for (let i = 0; i < n; i++) if (i !== k) o.push(i);
  localStorage.setItem(cle, JSON.stringify({ n, o, p: 0 }));
}, ['ie-titres-' + periode, k, PAR_PERIODE[periode].length + 1]);
const titreDuMoment = (page) => page.locator('h1').getAttribute('data-moment').then((m) => TITRES[m]);

async function etapesVues(page) {
  const vus = [];
  for (let n = 0; n < 250; n++) {
    const t = await page.evaluate(() => { const e = document.querySelector('.accueil-titre-frappe'); return e ? e.textContent : null; });
    if (t === null) break;
    if (vus[vus.length - 1] !== t) vus.push(t);
    await page.clock.runFor(40);
  }
  return vus;
}

test.use({ timezoneId: 'UTC' });

test('le titre du moment est tapé, le h1 porte le texte final dès le chargement', async ({ page }) => {
  await page.clock.install();
  await figerHasard(page, 0.99);
  await page.goto('');
  const h1 = page.locator('h1');
  const titre = await titreDuMoment(page);
  expect(await h1.textContent()).toBe(titre);
  await expect(h1).not.toHaveAttribute('data-accroche', '');
  await expect(page.locator('.accueil-titre-frappe')).toHaveAttribute('aria-hidden', 'true');
  const vus = await etapesVues(page);
  expect(vus[vus.length - 1]).toBe(titre);
  await expect(page.locator('.accueil-titre-frappe')).toHaveCount(0);
  await expect(h1).toBeVisible();
  await expect(h1).toHaveCSS('opacity', '1');
});

test('sans accroche dans site.json, jamais d\'accroche', async ({ page }) => {
  test.skip(ACCROCHES.length > 0, 'site.json donne des accroches');
  await figerHasard(page, 0);
  await page.goto('');
  expect(await page.locator('h1').textContent()).toBe(await titreDuMoment(page));
});

test.describe('avec des accroches', () => {
  test.skip(ACCROCHES.length === 0, 'site.json ne donne aucune accroche');

  for (const periode of ['journee', 'soir']) {
    test(`période « ${periode} » : ses accroches seulement`, async ({ page }) => {
      test.skip(PAR_PERIODE[periode].length === 0, 'aucune accroche pour cette période');
      await page.clock.setFixedTime(DATES[periode]);
      await forcerTitre(page, periode, PAR_PERIODE[periode].length);
      await page.goto('');
      expect(await page.locator('h1').textContent()).toBe(PAR_PERIODE[periode][PAR_PERIODE[periode].length - 1]);
      await expect(page.locator('h1')).toHaveAttribute('data-accroche', periode);
    });
  }

  test('rotation sans redite : titre du moment d\'abord, puis chaque accroche une fois', async ({ page }) => {
    await page.clock.setFixedTime(DATES[PERIODE]);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const vus = [];
    for (let v = 0; v <= ACCROCHES.length + 1; v++) {
      await page.goto('');
      vus.push(await page.locator('h1').textContent());
    }
    const tour = vus.slice(0, ACCROCHES.length + 1);
    expect(tour[0]).toBe(await titreDuMoment(page));
    expect([...tour].sort()).toEqual([await titreDuMoment(page), ...ACCROCHES].sort());
    // Nouveau tour : le premier n'est pas le dernier du tour précédent.
    expect(vus[ACCROCHES.length + 1]).not.toBe(vus[ACCROCHES.length]);
  });

  test('une faute de trois lettres, effacée puis reprise', async ({ page }) => {
    // Une accroche sans correction enchaînée, avec un mot de cinq lettres après le premier.
    const i = ACCROCHES.findIndex((a, j) => /[^A-Za-zÀ-ÿœ][A-Za-zÀ-ÿœ]{5,}/.test(a) && !String(BRUTES[j]).includes('['));
    test.skip(i < 0, 'aucune accroche utilisable pour ce test');
    await page.clock.install({ time: DATES[PERIODE] });
    await forcerTitre(page, PERIODE, i + 1);
    await page.goto('');
    const phrase = await page.locator('h1').textContent();
    const vus = await etapesVues(page);
    // Trois lettres fausses tapées, puis effacées une à une : a, ab, abc, ab, a, à la suite.
    const fautes = vus.filter((t) => !phrase.startsWith(t));
    expect(fautes.length).toBe(5);
    expect([fautes[3], fautes[4]]).toEqual([fautes[1], fautes[0]]);
    const debut = vus.indexOf(fautes[0]);
    expect(vus.slice(debut, debut + 5)).toEqual(fautes);
    expect(phrase.startsWith(vus[debut + 5])).toBe(true);
    expect(vus[vus.length - 1]).toBe(phrase);
  });

  for (const largeur of [360, 1280]) {
    test(`à ${largeur} px, rien ne bouge pendant la frappe d'une accroche`, async ({ browser, baseURL }) => {
      const haut = async (options, temps) => {
        const contexte = await browser.newContext({ baseURL, timezoneId: 'UTC', viewport: { width: largeur, height: 900 }, ...options });
        const page = await contexte.newPage();
        if (options.javaScriptEnabled !== false) { await page.clock.install({ time: DATES[PERIODE] }); await forcerTitre(page, PERIODE, 1); }
        await page.goto('');
        await page.evaluate(() => document.fonts.ready);
        const mesures = [];
        for (const t of temps) {
          if (t) await page.clock.runFor(t);
          mesures.push(await page.locator('.accueil-suite').evaluate((e) => Math.round(e.getBoundingClientRect().top)));
        }
        await contexte.close();
        return mesures;
      };
      const [reference] = await haut({ javaScriptEnabled: false }, [0]);
      for (const h of await haut({}, [0, 700, 1500, 30000])) expect(h).toBe(reference);
    });
  }
});

test.describe('mouvement réduit', () => {
  test.use({ reducedMotion: 'reduce' });
  test('le titre s\'affiche d\'un coup, sans frappe', async ({ page }) => {
    await figerHasard(page, 0.99);
    await page.goto('');
    expect(await page.locator('h1').textContent()).toBe(await titreDuMoment(page));
    await expect(page.locator('.accueil-titre-frappe')).toHaveCount(0);
    await expect(page.locator('h1')).toHaveCSS('opacity', '1');
  });
});
