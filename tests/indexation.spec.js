// Préproduction non indexée : quand site.json → indexable vaut false, noindex sur chaque page (contenus repris
// compris) et robots.txt fermé. sitemap.xml liste toutes les pages, sauf la 404 et les pages de module (lot 3a).
'use strict';

const fs = require('node:fs');
const { test, expect } = require('@playwright/test');
const { pagesConstruites, pagesDeModule, fichierDePage, site } = require('./outils');

test('noindex partout et robots.txt fermé quand indexable vaut false', async ({ request }) => {
  test.skip(site.indexable, 'site.json : indexable vaut true');
  const robots = await request.get('robots.txt');
  expect(robots.status()).toBe(200);
  const texte = await robots.text();
  expect(texte).toMatch(/^User-agent: \*$/m);
  expect(texte).toMatch(/^Disallow: \/$/m);
  expect(texte).not.toMatch(/^Allow:/m);
  for (const chemin of pagesConstruites()) {
    expect(fs.readFileSync(fichierDePage(chemin), 'utf8'), chemin)
      .toContain('<meta name="robots" content="noindex, nofollow">');
  }
});

test('sitemap.xml : toutes les pages publiées, sauf la 404, les pages de module et le catalogue', async ({ request }) => {
  const reponse = await request.get('sitemap.xml');
  expect(reponse.status()).toBe(200);
  const xml = await reponse.text();
  expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
  const adresses = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
  const modules = pagesDeModule();
  // Catalogue (11/12/2026) : page des résultats de la recherche, hors du menu et du sitemap.
  const attendues = pagesConstruites().filter((c) => c !== '404.html' && c !== 'catalogue/' && !modules.includes(c))
    .map((c) => site.origine + site.base + c).sort();
  expect(adresses).toEqual(attendues);
});

// Audit SEO du 11/12/2026 : chaque page du sitemap porte une seule adresse canonique, la sienne ; ses données
// structurées (JSON-LD) sont du JSON valide, avec des adresses du site seulement.
test('canonical et données structurées : une adresse canonique par page du sitemap, JSON-LD valide', async ({ request }) => {
  const xml = await (await request.get('sitemap.xml')).text();
  const racine = site.origine + site.base;
  for (const adresse of [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])) {
    const html = fs.readFileSync(fichierDePage(adresse.slice(racine.length)), 'utf8');
    const canoniques = [...html.matchAll(/<link rel="canonical" href="([^"]+)">/g)].map((m) => m[1]);
    expect(canoniques, adresse).toEqual([adresse]);
    for (const [, bloc] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      const donnees = JSON.parse(bloc);
      expect(donnees['@context'], adresse).toBe('https://schema.org');
      for (const url of JSON.stringify(donnees).match(/"(?:item|url)":"[^"]+"/g) || []) {
        expect(url, adresse).toContain(`"${racine}`);
      }
    }
  }
});

// Audit SEO du 11/12/2026 : les images d'une annale sont servies à côté de la page (outils/construire.py,
// externaliser_images), jamais intégrées en base64 au-delà de 4 Ko hors des <script>.
test('annales : aucune image intégrée lourde, images servies à côté de la page', async ({ request }) => {
  for (const chemin of pagesConstruites()) {
    const html = fs.readFileSync(fichierDePage(chemin), 'utf8');
    if (!/<header class="enveloppe-tete"[^>]*data-annale/.test(html)) continue;
    const horsScripts = html.replace(/<script\b[\s\S]*?<\/script>/gi, '');
    for (const [, donnees] of horsScripts.matchAll(/<img\b[^>]*?\ssrc="data:image\/[a-z]+;base64,([A-Za-z0-9+/=\s]+)"/gi)) {
      expect(donnees.replace(/\s/g, '').length * 3 / 4, chemin).toBeLessThan(4096);
    }
    for (const [, src] of horsScripts.matchAll(/<img\b[^>]*?\ssrc="(i\/[0-9a-f]{12}\.[a-z]+)"/g)) {
      expect((await request.get(chemin + src)).status(), chemin + src).toBe(200);
    }
  }
});
