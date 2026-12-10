// Accroche de l'accueil tapée comme dans une discussion (DESIGN.md § 7) : une phrase de site.json tirée au hasard,
// lisible tout de suite par les lecteurs d'écran ; frappe avec une faute de trois lettres effacée puis reprise ; rien
// ne bouge pendant la frappe ; phrase fixe sans JavaScript et sans animation en mouvement réduit.
// Valable pour n'importe quel contenu : sans accroche dans site.json, l'accueil n'a pas de bulle.
'use strict';

const { test, expect } = require('@playwright/test');
const { site } = require('./outils');

const ACCROCHES = (site.accroches_accueil || []).map((a) => a.split(/\s+/).filter(Boolean).join(' ')).filter(Boolean);

// Fige le tirage au hasard : 0 donne la première phrase, 0.99 la dernière.
const figerHasard = (page, valeur) => page.addInitScript((v) => { Math.random = () => v; }, valeur);

test('sans accroche dans site.json, pas de bulle', async ({ page }) => {
  test.skip(ACCROCHES.length > 0, 'site.json donne des accroches');
  await page.goto('');
  await expect(page.locator('[data-accroche]')).toHaveCount(0);
});

test.describe('avec des accroches', () => {
  test.skip(ACCROCHES.length === 0, 'site.json ne donne aucune accroche');

  test.describe('sans JavaScript', () => {
    test.use({ javaScriptEnabled: false });
    test('la première phrase, en texte simple', async ({ page }) => {
      await page.goto('');
      await expect(page.locator('[data-accroche-texte]')).toHaveText(ACCROCHES[0]);
      await expect(page.locator('[data-accroche-texte]')).toBeVisible();
    });
  });

  test('le texte final est en place dès le chargement, puis la frappe se termine', async ({ page }) => {
    await page.clock.install();
    await figerHasard(page, 0.99);
    await page.goto('');
    const phrase = ACCROCHES[ACCROCHES.length - 1];
    // Lecteurs d'écran : la phrase entière, tout de suite ; la frappe est masquée pour eux.
    await expect(page.locator('[data-accroche-texte]')).toHaveText(phrase);
    await expect(page.locator('.accueil-bulle-frappe')).toHaveAttribute('aria-hidden', 'true');
    await page.clock.runFor(30000);
    await expect(page.locator('.accueil-bulle-frappe')).toHaveCount(0);
    await expect(page.locator('[data-accroche]')).not.toHaveAttribute('data-frappe', '');
    await expect(page.locator('[data-accroche-texte]')).toBeVisible();
  });

  test('une faute de trois lettres, effacée puis reprise', async ({ page }) => {
    // La phrase la plus riche en mots longs, pour être sûr qu'une faute est prévue.
    const i = ACCROCHES.findIndex((a) => /\s[A-Za-zÀ-ÿœ]{5,}/.test(a));
    test.skip(i < 0, 'aucune phrase n\'a de mot de cinq lettres après le premier');
    await page.clock.install();
    await figerHasard(page, (i + 0.5) / ACCROCHES.length);
    await page.goto('');
    const phrase = ACCROCHES[i];
    const vus = [];
    for (let n = 0; n < 250; n++) {
      const t = await page.evaluate(() => { const e = document.querySelector('.accueil-bulle-frappe'); return e ? e.textContent : null; });
      if (t === null) break;
      if (vus[vus.length - 1] !== t) vus.push(t);
      await page.clock.runFor(40);
    }
    // Trois lettres fausses tapées, puis effacées une à une : a, ab, abc, ab, a, à la suite.
    const fautes = vus.filter((t) => !phrase.startsWith(t));
    expect(fautes.length).toBe(5);
    expect([fautes[3], fautes[4]]).toEqual([fautes[1], fautes[0]]);
    const debut = vus.indexOf(fautes[0]);
    expect(vus.slice(debut, debut + 5)).toEqual(fautes);
    expect(phrase.startsWith(vus[debut + 5])).toBe(true);
    expect(vus[vus.length - 1]).toBe(phrase);
  });

  test.describe('mouvement réduit', () => {
    test.use({ reducedMotion: 'reduce' });
    test('la phrase tirée s\'affiche d\'un coup, sans frappe', async ({ page }) => {
      await figerHasard(page, 0.99);
      await page.goto('');
      await expect(page.locator('[data-accroche-texte]')).toHaveText(ACCROCHES[ACCROCHES.length - 1]);
      await expect(page.locator('.accueil-bulle-frappe')).toHaveCount(0);
      await expect(page.locator('[data-accroche-texte]')).toBeVisible();
    });
  });

  for (const largeur of [360, 1280]) {
    test(`à ${largeur} px, rien ne bouge pendant la frappe`, async ({ browser, baseURL }) => {
      const haut = async (options, temps) => {
        const contexte = await browser.newContext({ baseURL, viewport: { width: largeur, height: 900 }, ...options });
        const page = await contexte.newPage();
        if (options.javaScriptEnabled !== false) await page.clock.install();
        await page.goto('');
        await page.evaluate(() => document.fonts.ready);
        const mesures = [];
        for (const t of temps) {
          if (t) await page.clock.runFor(t);
          mesures.push(await page.locator('h1').evaluate((e) => Math.round(e.getBoundingClientRect().top)));
        }
        await contexte.close();
        return mesures;
      };
      const [reference] = await haut({ javaScriptEnabled: false }, [0]);
      for (const h of await haut({}, [0, 900, 1500, 30000])) expect(h).toBe(reference);
    });
  }
});
