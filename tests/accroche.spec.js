// Titre de l'accueil tapé au clavier (DESIGN.md § 7) : titre du moment ou, une visite sur deux, accroche de
// site.json ; texte final dans le h1 dès le chargement (lecteurs d'écran) ; frappe avec une faute de trois lettres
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
const TITRES = site.titres_accueil;

// Fige le hasard : 0.99 donne le titre du moment ; une valeur sous 0,5 donne l'accroche n° floor(v × nombre).
const figerHasard = (page, valeur) => page.addInitScript((v) => { Math.random = () => v; }, valeur);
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
      await figerHasard(page, 0.49);
      await page.goto('');
      expect(await page.locator('h1').textContent()).toBe(PAR_PERIODE[periode][Math.floor(0.49 * PAR_PERIODE[periode].length)]);
      await expect(page.locator('h1')).toHaveAttribute('data-accroche', periode);
    });
  }

  test('une visite sur deux, une accroche à la place du titre', async ({ page }) => {
    await page.clock.setFixedTime(DATES[PERIODE]);
    await figerHasard(page, 0.49);
    await page.goto('');
    const h1 = page.locator('h1');
    expect(await h1.textContent()).toBe(ACCROCHES[Math.floor(0.49 * ACCROCHES.length)]);
    await expect(h1).toHaveAttribute('data-accroche', PERIODE);
  });

  test('une faute de trois lettres, effacée puis reprise', async ({ page }) => {
    // Une accroche avec un mot de cinq lettres après le premier, que le tirage v = (i + 0,25) / n atteint (v < 0,5).
    const i = ACCROCHES.findIndex((a, j) => /[^A-Za-zÀ-ÿœ][A-Za-zÀ-ÿœ]{5,}/.test(a) && (j + 0.25) / ACCROCHES.length < 0.5);
    test.skip(i < 0, 'aucune accroche utilisable pour ce test');
    await page.clock.install({ time: DATES[PERIODE] });
    await figerHasard(page, (i + 0.25) / ACCROCHES.length);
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
        if (options.javaScriptEnabled !== false) { await page.clock.install({ time: DATES[PERIODE] }); await figerHasard(page, 0); }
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
