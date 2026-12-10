// Mode sombre « néon rétro » (DESIGN.md § 2 bis) : suit le réglage du système, bouton de l'en-tête mémorisé sans cookie
// (localStorage), jamais à l'impression ni en mode projection, calque Projeter et fichiers autonomes en clair.
// Contrastes WCAG AA des couples de jetons sombres, lus dans statique/commun.css.
// Seulement l'accueil, qui existe sur tout site construit (suite « publication », lot 1h).
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { test, expect } = require('@playwright/test');

const CSS = fs.readFileSync(path.join(__dirname, '..', 'statique', 'commun.css'), 'utf8');

// Les deux blocs de jetons sombres (système, choix enregistré) : leurs déclarations.
function blocsSombres() {
  const motif = /body:where\(\.vitrine,\.atelier\)\{([^}]*)\}/g;
  const debut = CSS.indexOf('mode sombre « néon rétro »');
  return [...CSS.slice(debut).matchAll(motif)].slice(0, 2).map((m) => m[1].replace(/\s+/g, ' ').trim());
}

function jetons(bloc) {
  const j = {};
  for (const [, nom, valeur] of bloc.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)) j[nom] = valeur;
  return j;
}

function luminance(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

function contraste(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

test.describe('jetons du mode sombre', () => {
  test('les deux blocs (système, choix enregistré) portent les mêmes valeurs', () => {
    const blocs = blocsSombres();
    expect(blocs).toHaveLength(2);
    expect(blocs[0]).toBe(blocs[1]);
  });

  test('contrastes WCAG AA : texte 4,5:1, traits 3:1', () => {
    const j = jetons(blocsSombres()[0]);
    const texte = [
      ['encre', 'papier'], ['encre', 'beton'], ['encre-2', 'papier'], ['encre-2', 'beton'], ['encre-2', 'aplat'],
      ['encre', 'jaune-pale'], ['encre', 'fond-donnees'], ['encre', 'fond-th'], ['bleu', 'papier'], ['bleu', 'beton'],
      ['vert', 'papier'], ['rouge', 'papier'], ['orange', 'papier'], ['jaune', 'aplat'], ['jaune', 'papier'],
      ['sur-jaune', 'jaune'], ['sur-vert', 'vert'], ['sur-aplat', 'aplat'], ['sur-aplat-2', 'aplat'],
      ['vert', 'vert-pale'], ['rouge', 'rouge-pale'], ['bleu', 'bleu-pale'],
      ['chiffre', 'aplat'], ['titre-bandeau', 'aplat'], ['encre', 'jaune-pale'], ['encre-2', 'fond-th'],
    ];
    for (const [a, b] of texte) {
      expect(j[a], a).toBeTruthy();
      expect(j[b], b).toBeTruthy();
      expect(contraste(j[a], j[b]), `--${a} sur --${b}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(contraste(j.trait, j.papier), '--trait sur --papier').toBeGreaterThanOrEqual(3);
    // Bordure des champs et boutons : 3:1 sur les deux fonds (WCAG 1.4.11).
    expect(contraste(j['bordure-controle'], j.papier), '--bordure-controle sur --papier').toBeGreaterThanOrEqual(3);
    expect(contraste(j['bordure-controle'], j.beton), '--bordure-controle sur --beton').toBeGreaterThanOrEqual(3);
    expect(contraste(j.trait, j.beton), '--trait sur --beton').toBeGreaterThanOrEqual(3);
  });
});

const fond = (page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const NOIR = 'rgb(18, 21, 27)'; // --papier sombre, fond de l'accueil (vitrine)
const BLANC = 'rgb(255, 255, 255)';

test.describe('système en mode sombre', () => {
  test.use({ colorScheme: 'dark' });

  test('l’accueil passe en sombre, sans JavaScript aussi', async ({ browser }) => {
    const contexte = await browser.newContext({ colorScheme: 'dark', javaScriptEnabled: false });
    const page = await contexte.newPage();
    await page.goto('');
    expect(await fond(page)).toBe(NOIR);
    await expect(page.locator('[data-theme-bascule]')).toBeHidden();
    await contexte.close();
  });

  test('impression et mode projection restent en clair', async ({ page }) => {
    await page.goto('');
    expect(await fond(page)).toBe(NOIR);
    await page.emulateMedia({ media: 'print' });
    expect(await fond(page)).toBe(BLANC);
    await page.emulateMedia({ media: 'screen' });
    await page.evaluate(() => document.documentElement.setAttribute('data-mode', 'projection'));
    expect(await fond(page)).toBe(BLANC);
  });

  test('le calque Projeter reste clair (QR code sombre sur blanc)', async ({ page }) => {
    await page.goto('');
    await page.locator('.site-tete [data-projeter]').click();
    const calque = page.locator('.projeter');
    await expect(calque).toBeVisible();
    expect(await calque.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(BLANC);
  });

  test('le bouton indique le mode sombre et permet de revenir au clair', async ({ page }) => {
    await page.goto('');
    const bouton = page.locator('.site-tete [data-theme-bascule]');
    await expect(bouton).toHaveAttribute('aria-pressed', 'true');
    await bouton.click();
    expect(await fond(page)).toBe(BLANC);
    await expect(bouton).toHaveAttribute('aria-pressed', 'false');
    await page.reload();
    expect(await fond(page)).toBe(BLANC);
  });
});

test.describe('système en mode clair', () => {
  test.use({ colorScheme: 'light' });

  test('le choix « sombre » est gardé dans localStorage, sans cookie', async ({ page, context }) => {
    await page.goto('');
    expect(await fond(page)).toBe(BLANC);
    const bouton = page.locator('.site-tete [data-theme-bascule]');
    await expect(bouton).toBeVisible();
    await expect(bouton).toHaveAttribute('aria-pressed', 'false');
    await bouton.click();
    expect(await fond(page)).toBe(NOIR);
    expect(await page.evaluate(() => localStorage.getItem('ie-theme'))).toBe('sombre');
    await page.reload();
    expect(await fond(page)).toBe(NOIR);
    await expect(bouton).toHaveAttribute('aria-pressed', 'true');
    expect(await context.cookies()).toEqual([]);
  });
});
