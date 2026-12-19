// Aucun lien interne cassé : chaque href, src et action de chaque page construite mène à une ressource qui existe
// (statut 200, sans redirection), et chaque ancre (#…) à un élément qui porte cet identifiant.
// Lot 1h : d'un fichier autonome (contenu repris, exercice ou annale déposés), seuls les liens de l'enveloppe sont
// vérifiés ; le corps est publié tel quel (TRAME § 5), et ses liens sont contrôlés au dépôt (outils/annale.py). Plus
// de liste d'exceptions (tests/liens-connus.json, qui citait un lien du corps de cadre-velo).
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { test, expect } = require('@playwright/test');
const { pagesConstruites, pagesDeCorrespondance, pagesDeModule, fichierDePage, SITE, estAutonome, site } = require('./outils');

const IGNORES = /^(mailto:|tel:|javascript:|data:|blob:)/i;

test('aucun lien interne cassé', async ({ browser, baseURL }) => {
  test.setTimeout(180_000);
  const contexte = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await contexte.newPage();
  const origine = new URL(baseURL).origin;
  const cache = new Map();

  // Statut et identifiants d'une adresse du site (sans l'ancre).
  async function cible(adresse) {
    if (!cache.has(adresse)) {
      cache.set(adresse, (async () => {
        const reponse = await contexte.request.get(adresse, { maxRedirects: 0 });
        const type = reponse.headers()['content-type'] || '';
        const ids = new Set();
        if (reponse.status() === 200 && type.startsWith('text/html')) {
          for (const m of (await reponse.text()).matchAll(/\s(?:id|name)=["']([^"']+)["']/g)) ids.add(m[1]);
        }
        return { statut: reponse.status(), ids };
      })());
    }
    return cache.get(adresse);
  }

  const casses = [];
  for (const chemin of pagesConstruites()) {
    await page.goto(chemin);
    const liens = await page.evaluate((autonome) => {
      const zone = autonome ? ':is(.enveloppe-tete, .enveloppe-pied, .enveloppe-fiche, .enveloppe-ancre) ' : '';
      return [...document.querySelectorAll(`${zone}[href], ${zone}[src], ${zone}form[action]`)].map((e) => {
        const attribut = e.hasAttribute('href') ? 'href' : e.hasAttribute('src') ? 'src' : 'action';
        return e.getAttribute(attribut);
      });
    }, estAutonome(chemin));
    // Feuilles importées par l'enveloppe des contenus repris : @import url("…").
    const source = fs.readFileSync(fichierDePage(chemin), 'utf8');
    for (const m of source.matchAll(/@import url\("([^"]+)"\)/g)) liens.push(m[1]);

    const adressePage = page.url();
    const modules = pagesDeModule();
    for (const brut of liens) {
      if (!brut || !brut.trim() || IGNORES.test(brut.trim())) continue;
      const adresse = new URL(brut.trim(), adressePage);
      if (adresse.origin !== origine) continue; // lien externe : hors du périmètre de ce test
      // 11/12/2026 : l'ancre d'une page de module (mini-site découpé, champ « ancre ») est lue par son script, qui
      // ouvre l'exercice : elle ne désigne pas un élément de la page.
      const versModule = modules.some((m) => adresse.pathname === `${site.base}${m}`);
      const ancre = versModule ? '' : decodeURIComponent(adresse.hash.slice(1));
      adresse.hash = '';
      const resultat = await cible(adresse.href);
      if (resultat.statut !== 200) casses.push({ page: chemin, lien: brut, probleme: `statut ${resultat.statut}` });
      else if (ancre && !resultat.ids.has(ancre)) casses.push({ page: chemin, lien: brut, probleme: `ancre #${ancre} absente` });
    }
  }

  // Les polices référencées par commun.css existent.
  const css = fs.readFileSync(path.join(SITE, '_', 'commun.css'), 'utf8');
  for (const m of css.matchAll(/url\("?([^")]+)"?\)/g)) {
    if (!fs.existsSync(path.join(SITE, '_', m[1]))) casses.push({ page: '_/commun.css', lien: m[1], probleme: 'fichier absent' });
  }

  expect(casses, 'liens cassés').toEqual([]);
  await contexte.close();
});

// Lot 1-A : pages de correspondance des anciens noms de pages des dépôts repris (cours-statique-analytique.html…) :
// noindex (préproduction) ou adresse canonique vers la cible (site indexable, 19/12/2026), et leur redirection comme
// leur lien mènent à une page publiée du site (jamais à une autre correspondance).
test('pages de correspondance : noindex ou canonique, elles mènent à une page publiée', () => {
  const problemes = [];
  for (const chemin of pagesDeCorrespondance()) {
    const texte = fs.readFileSync(fichierDePage(chemin), 'utf8');
    const canonique = (texte.match(/<link rel="canonical" href="([^"]+)">/) || [])[1];
    if (site.indexable ? !canonique : !/<meta name="robots" content="noindex/.test(texte)) {
      problemes.push(`${chemin} : ${site.indexable ? 'sans adresse canonique' : 'sans noindex'}`);
    }
    const refresh = (texte.match(/http-equiv="refresh" content="0; url=([^"]+)"/) || [])[1];
    const lien = (texte.match(/<a href="([^"]+)"/) || [])[1];
    if (!refresh || refresh !== lien) problemes.push(`${chemin} : redirection et lien différents (${refresh} / ${lien})`);
    if (!refresh) continue;
    const adresse = new URL(refresh, `https://exemple.test${site.base}${chemin}`);
    const relatif = decodeURIComponent(adresse.pathname).slice(site.base.length);
    const cible = path.join(SITE, relatif.endsWith('/') || !relatif ? `${relatif}index.html` : relatif);
    if (!fs.existsSync(cible)) problemes.push(`${chemin} : cible absente ${relatif}`);
    else if (pagesDeCorrespondance().includes(relatif)) problemes.push(`${chemin} : mène à une autre correspondance`);
  }
  expect(problemes).toEqual([]);
});

