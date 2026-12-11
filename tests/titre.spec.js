// Titre évolutif de l'accueil (DESIGN.md § 7) : avec une date simulée, le bon titre pour chacun des six moments ;
// sans JavaScript, le titre par défaut ; la hauteur est réservée, le changement de titre ne fait rien sauter.
'use strict';

const { test, expect } = require('@playwright/test');
const { site } = require('./outils');

const TITRES = site.titres_accueil;

// Dates en UTC, lues dans un navigateur réglé sur UTC. Le 25 novembre 2026 est un mercredi.
const CAS = [
  ['2026-11-25T06:00:00Z', 'matin', 'mercredi 6 h'],
  ['2026-11-25T07:59:00Z', 'matin', 'mercredi 7 h 59'],
  ['2026-11-25T08:00:00Z', 'cours', 'mercredi 8 h'],
  ['2026-11-25T11:59:00Z', 'cours', 'mercredi 11 h 59'],
  ['2026-11-25T12:00:00Z', 'midi', 'mercredi 12 h'],
  ['2026-11-25T13:59:00Z', 'midi', 'mercredi 13 h 59'],
  ['2026-11-25T14:00:00Z', 'cours', 'mercredi 14 h'],
  ['2026-11-25T16:59:00Z', 'cours', 'mercredi 16 h 59'],
  ['2026-11-25T17:00:00Z', 'soir', 'mercredi 17 h'],
  ['2026-11-25T21:59:00Z', 'soir', 'mercredi 21 h 59'],
  ['2026-11-25T22:00:00Z', 'nuit', 'mercredi 22 h'],
  ['2026-11-26T05:59:00Z', 'nuit', 'jeudi 5 h 59'],
  ['2026-11-27T23:30:00Z', 'nuit', 'vendredi 23 h 30'],
  ['2026-11-28T01:00:00Z', 'week-end', 'samedi 1 h'],
  ['2026-11-28T10:00:00Z', 'week-end', 'samedi 10 h'],
  ['2026-11-29T23:30:00Z', 'week-end', 'dimanche 23 h 30'],
];

test.describe('avec une date simulée', () => {
  test.use({ timezoneId: 'UTC' });

  for (const [date, moment, libelle] of CAS) {
    test(`${libelle} → ${moment}`, async ({ page }) => {
      await page.clock.setFixedTime(new Date(date));
      await page.addInitScript(() => { Math.random = () => 0.99; }); // titre du moment, pas d'accroche
      await page.goto('');
      const h1 = page.locator('h1');
      await expect(h1).toHaveAttribute('data-moment', moment);
      expect(await h1.textContent()).toBe(TITRES[moment]);
    });
  }

  test('les six moments sont couverts', () => {
    expect(new Set(CAS.map((c) => c[1]))).toEqual(new Set(Object.keys(TITRES)));
  });
});

test.describe('sans JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('le titre par défaut', async ({ page }) => {
    await page.goto('');
    expect(await page.locator('h1').textContent()).toBe(TITRES.cours);
  });
});

for (const largeur of [360, 1280]) {
  test(`hauteur réservée à ${largeur} px : le texte qui suit le titre ne bouge pas`, async ({ browser, baseURL }) => {
    const position = async (options, date) => {
      const contexte = await browser.newContext({ baseURL, timezoneId: 'UTC', viewport: { width: largeur, height: 900 }, ...options });
      const page = await contexte.newPage();
      if (date) await page.clock.setFixedTime(new Date(date));
      await page.addInitScript(() => { Math.random = () => 0.99; });
      await page.goto('');
      await page.evaluate(() => document.fonts.ready);
      const haut = await page.locator('.accueil-suite').evaluate((e) => Math.round(e.getBoundingClientRect().top));
      await contexte.close();
      return haut;
    };
    const reference = await position({ javaScriptEnabled: false });
    for (const [date, moment] of CAS.filter((c, i, t) => t.findIndex((d) => d[1] === c[1]) === i)) {
      expect(await position({}, date), moment).toBe(reference);
    }
  });
}

// Accueil immersif (11/12/2026) : titre et phrase en blanc sur la photo du bandeau, sous un voile sombre côté texte.
// Pour chaque photo proposée (une est tirée au hasard à chaque visite), le pixel le plus clair sous le texte garde un
// contraste d'au moins 3:1 sous le grand titre (texte de grande taille, WCAG 1.4.3) et 4,5:1 sous la phrase.
for (const largeur of [360, 1280]) {
  test(`bandeau à ${largeur} px : texte lisible sur chaque photo`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 800 });
    await page.addInitScript(() => { Math.random = () => 0.99; });
    await page.goto('', { waitUntil: 'networkidle' });
    const photo = page.locator('#bandeau-photo');
    test.skip(await photo.count() === 0, 'accueil sans photo de bandeau');
    // Liste compacte du script : [nom, [largeurs]] ; variante = <data-prefixe><nom>-<largeur>.webp.
    const choix = await page.evaluate(() => {
      const balise = document.querySelector('head script[data-prefixe]');
      const script = balise.textContent;
      const prefixe = balise.getAttribute('data-prefixe');
      return JSON.parse(script.match(/var c=(\[.*?\]),n=/)[1])
        .map(([nom, largeurs]) => largeurs.map((l) => `${prefixe}${nom}-${l}.webp ${l}w`).join(', '));
    });
    await page.addStyleTag({ content: '.bandeau-texte *{color:transparent!important;-webkit-text-stroke:0!important}.accueil-titre-frappe::after{display:none}.recherche{visibility:hidden}' });
    const plusClair = async (selecteur) => {
      // Zone du texte lui-même (le bloc peut être plus large que ses lignes).
      const zone = await page.locator(selecteur).evaluate((e) => {
        const r = document.createRange();
        r.selectNodeContents(e);
        const b = r.getBoundingClientRect();
        return { x: b.x, y: b.y, width: b.width, height: b.height };
      });
      const capture = await page.screenshot({ clip: zone });
      return page.evaluate(async (donnees) => {
        const img = new Image();
        img.src = `data:image/png;base64,${donnees}`;
        await img.decode();
        const toile = new OffscreenCanvas(img.width, img.height);
        const ctx = toile.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const p = ctx.getImageData(0, 0, img.width, img.height).data;
        const lin = (c) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
        const lum = [];
        for (let i = 0; i < p.length; i += 4) lum.push(0.2126 * lin(p[i]) + 0.7152 * lin(p[i + 1]) + 0.0722 * lin(p[i + 2]));
        lum.sort((a, b) => a - b);
        return lum[Math.floor(lum.length * 0.995)]; // on écarte les 0,5 % de pixels isolés (reflets)
      }, capture.toString('base64'));
    };
    for (const srcset of choix) {
      await photo.evaluate((img, s) => new Promise((ok) => { img.onload = ok; img.srcset = s; img.src = s.split(' ')[0]; if (img.complete) ok(); }), srcset);
      await page.waitForFunction(() => document.getElementById('bandeau-photo').complete);
      const titre = 1.05 / ((await plusClair('#titre-accueil')) + 0.05);
      const phrase = 1.05 / ((await plusClair('.accueil-accroche')) + 0.05);
      expect(titre, `${srcset.split(' ')[0]} : titre`).toBeGreaterThanOrEqual(3);
      expect(phrase, `${srcset.split(' ')[0]} : phrase`).toBeGreaterThanOrEqual(4.5);
    }
  });
}
