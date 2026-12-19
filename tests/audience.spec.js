// Top 10 et « Ressources populaires » de l'accueil (décision de Sébastien, 11/12/2026) : vraies visites GoatCounter
// lues par outils/audience.py dans .cache/audience.json, jamais une liste inventée. Sans données, sous le seuil de
// visites ou avec trop peu de cartes, la rangée est masquée. Et thème sombre des futurs exercices : le gabarit de
// production suit le réglage du site, l'enveloppe aussi quand le fichier porte le repère « ie-theme ».
// Suite « code » (tests/suites.js) : dépôts factices et fichiers du code, jamais le contenu réel.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { test, expect } = require('@playwright/test');
const { CODE, depotFactice, construire } = require('./outils');

// Base du site d'essai (site.json du dépôt factice) : les chemins GoatCounter la contiennent.
const BASE = JSON.parse(fs.readFileSync(path.join(CODE, 'tests', 'donnees', 'depot-admin', 'site.json'), 'utf8')).base;

const RANGEES = [
  { titre: 'À la une', source: 'a-la-une' },
  { titre: 'Top 10 du moment', source: 'audience', periode: '7', classement: true },
  { titre: 'Ressources populaires', source: 'audience', periode: '30' },
];

function accueil(audience) {
  const racine = depotFactice((ecrire) => {
    ecrire('catalogue/accueil.json', { rangees: RANGEES });
    if (audience) ecrire('.cache/audience.json', audience);
  });
  const resultat = construire(racine);
  const html = resultat.status === 0 ? fs.readFileSync(path.join(racine, '_site', 'index.html'), 'utf8') : '';
  fs.rmSync(racine, { recursive: true, force: true });
  return { resultat, html };
}

// Cartes d'une rangée (par son titre), dans l'ordre affiché.
function cartesDe(html, titre) {
  const debut = html.indexOf(`>${titre}</h2>`);
  if (debut < 0) return null;
  const fin = html.indexOf('</section>', debut);
  return [...html.slice(debut, fin).matchAll(/class="carte-titre">([^<]+)</g)].map((m) => m[1]);
}

test.describe('Top 10 d’après l’audience GoatCounter', () => {
  test('classé par visites sur 7 jours ; adresse avec la base du site ; sous le seuil, carte écartée', () => {
    const { resultat, html } = accueil({
      periodes: {
        7: { [`${BASE}essai/deux/`]: 12, [`${BASE}essai/un/`]: 5, [`${BASE}essai/trois/`]: 3,
          [`${BASE}`]: 400, [`${BASE}essai/inconnu/`]: 50 },
        30: { [`${BASE}essai/un/`]: 2 },
      },
      lu_le: '2026-12-11',
    });
    expect(resultat.status, resultat.stderr).toBe(0);
    expect(cartesDe(html, 'Top 10 du moment')).toEqual(['Contenu deux', 'Contenu un', 'Contenu trois']);
    // Rang affiché (classement) ; « Ressources populaires » : une seule carte sous le seuil, rangée masquée.
    expect(html).toContain('carte-rang');
    expect(cartesDe(html, 'Ressources populaires')).toBeNull();
  });

  test('visites des anciennes adresses comptées pour la page actuelle (changement d’adresse, 19/12/2026)', () => {
    const racine = depotFactice((ecrire) => {
      ecrire('catalogue/accueil.json', { rangees: RANGEES });
      ecrire('catalogue/redirections.json', { redirections: { 'vieux/un/': 'essai/un/', 'vieux/deux/': 'vieux/un/' } });
      ecrire('.cache/audience.json', {
        periodes: {
          // « un » : 2 visites à l'adresse actuelle + 2 à l'ancienne ; « deux » (chaîne de renvois) idem pour « un ».
          7: { [`${BASE}essai/un/`]: 2, [`${BASE}vieux/un/`]: 2, [`${BASE}vieux/deux/`]: 1,
            [`${BASE}essai/deux/`]: 4, [`${BASE}essai/trois/`]: 3 },
          30: {},
        },
      });
    });
    const resultat = construire(racine);
    const html = resultat.status === 0 ? fs.readFileSync(path.join(racine, '_site', 'index.html'), 'utf8') : '';
    fs.rmSync(racine, { recursive: true, force: true });
    expect(resultat.status, resultat.stderr).toBe(0);
    expect(cartesDe(html, 'Top 10 du moment')).toEqual(['Contenu un', 'Contenu deux', 'Contenu trois']);
  });

  test('trop peu de cartes au-dessus du seuil : rangée masquée, jamais un faux classement', () => {
    const { resultat, html } = accueil({
      periodes: { 7: { [`${BASE}essai/un/`]: 30, [`${BASE}essai/deux/`]: 2 }, 30: {} },
    });
    expect(resultat.status, resultat.stderr).toBe(0);
    expect(cartesDe(html, 'Top 10 du moment')).toBeNull();
  });

  test('sans fichier d’audience (pas de jeton) : rangées masquées, la construction passe', () => {
    const { resultat, html } = accueil(null);
    expect(resultat.status, resultat.stderr).toBe(0);
    expect(cartesDe(html, 'Top 10 du moment')).toBeNull();
    expect(cartesDe(html, 'À la une')).not.toBeNull();
  });

  test('outils/audience.py sans jeton : message, code 0, aucun fichier écrit', () => {
    const sortie = path.join(CODE, '.cache', 'audience.json');
    const avant = fs.existsSync(sortie) ? fs.statSync(sortie).mtimeMs : null;
    const r = spawnSync('python3', [path.join(CODE, 'outils', 'audience.py')], {
      encoding: 'utf8', env: { ...process.env, GOATCOUNTER_TOKEN: '' },
    });
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain('Top 10 masqué');
    expect(fs.existsSync(sortie) ? fs.statSync(sortie).mtimeMs : null).toBe(avant);
  });
});

// Refonte de l'accueil (décision de Sébastien, 14/12/2026) : une rangée par discipline, avec les cartes de ses familles
// (jamais les ressources), rangées et cartes classées par visites GoatCounter sur 30 jours ; ordre de themes.json tant
// que les données manquent ou restent sous le seuil.
test.describe('accueil par thématiques, classé par fréquentation', () => {
  function thematiques(audience) {
    const racine = depotFactice((ecrire) => {
      ecrire('catalogue/accueil.json', { rangees: [{ titre: 'Thématiques', source: 'thematiques' }] });
      const themes = JSON.parse(fs.readFileSync(path.join(CODE, 'tests', 'donnees', 'depot-admin', 'catalogue', 'themes.json'), 'utf8'));
      const familles = {
        mecanique: [{ id: 'fam-essai', nom: 'Famille essai', collections: ['essai'] },
          { id: 'fam-gamma', nom: 'Famille gamma', collections: ['gamma'] }],
        energie: [{ id: 'fam-beta', nom: 'Famille beta', collections: ['beta'] }],
      };
      ecrire('catalogue/themes.json', themes.map((t) => (familles[t.id] ? { ...t, familles: familles[t.id] } : t)));
      for (const [col, theme] of [['gamma', 'mecanique'], ['beta', 'energie']]) {
        ecrire(`contenus/${col}/collection.json`, { titre: `Collection ${col}`, theme, publics: ['si'], description: 'Collection factice.' });
        ecrire(`contenus/${col}/${col}1/contenu.json`, {
          id: `${col}1`, titre: `Contenu ${col}`, type: 'exercice', niveau: 1, description: 'Contenu factice pour les tests.', mode: 'natif',
        });
        ecrire(`contenus/${col}/${col}1/index.html`, '<p>Contenu factice.</p>\n');
      }
      if (audience) ecrire('.cache/audience.json', audience);
    });
    const resultat = construire(racine);
    const html = resultat.status === 0 ? fs.readFileSync(path.join(racine, '_site', 'index.html'), 'utf8') : '';
    fs.rmSync(racine, { recursive: true, force: true });
    const rangees = [...html.matchAll(/<h2 id="titre-rangee-\d+">([^<]+)<\/h2>/g)].map((m) => m[1]);
    return { resultat, html, rangees };
  }

  test('sans audience : ordre des thèmes, cartes de familles (pas de ressources), sans « Notions »', () => {
    const { resultat, html, rangees } = thematiques(null);
    expect(resultat.status, resultat.stderr).toBe(0);
    expect(rangees.slice(0, 2)).toEqual(['Mécanique et conception', 'Énergie']);
    expect(cartesDe(html, 'Mécanique et conception')).toEqual(['Famille essai', 'Famille gamma']);
    expect(html).toContain('class="carte carte-famille"');
    expect(html).not.toContain('Contenu gamma');
    expect(html).not.toContain('Notions à maîtriser');
  });

  test('avec audience sur 30 jours : la discipline et la famille les plus visitées passent devant', () => {
    const { resultat, html, rangees } = thematiques({
      periodes: { 7: {}, 30: { [`${BASE}beta/beta1/`]: 20, [`${BASE}gamma/gamma1/`]: 5, [`${BASE}essai/un/`]: 2 } },
    });
    expect(resultat.status, resultat.stderr).toBe(0);
    expect(rangees.slice(0, 2)).toEqual(['Énergie', 'Mécanique et conception']);
    expect(cartesDe(html, 'Mécanique et conception')).toEqual(['Famille gamma', 'Famille essai']);
  });
});

test.describe('thème sombre des futurs exercices (gabarit de production)', () => {
  const GABARIT = fs.readFileSync(path.join(CODE, 'production', 'gabarit-exercice-interactif.html'), 'utf8');
  const CSS = fs.readFileSync(path.join(CODE, 'statique', 'commun.css'), 'utf8');
  const jetons = (bloc) => Object.fromEntries([...bloc.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]]));

  test('repère, script du réglage du site, deux blocs sombres identiques aux valeurs du site', () => {
    expect(GABARIT).toContain('<meta name="ie-theme" content="clair sombre">');
    expect(GABARIT).toContain('localStorage.getItem("ie-theme")');
    const blocs = [...GABARIT.matchAll(/html(?::not\(\[data-theme="clair"\]\)|\[data-theme="sombre"\]):not\(\[data-mode="projection"\]\)\{([^}]*)\}/g)]
      .map((m) => m[1].replace(/\s+/g, ' ').trim());
    expect(blocs).toHaveLength(2);
    expect(blocs[0]).toBe(blocs[1]);
    const site = jetons(CSS.slice(CSS.indexOf('mode sombre « néon rétro »')).match(/body:where\(\.vitrine,\.atelier\)\{([^}]*)\}/)[1]);
    const gabarit = jetons(blocs[0]);
    for (const nom of ['beton', 'papier', 'encre', 'encre-2', 'jaune', 'bleu', 'vert', 'rouge', 'orange']) {
      expect(gabarit[nom], nom).toBe(site[nom]);
    }
    // Figures, documents et fonds de tracé restent blancs, comme sur papier.
    expect(gabarit['fond-image']).toBe('#FFFFFF');
  });

  test('en sombre, le fichier et l’enveloppe passent en sombre ; sans repère, l’enveloppe reste claire', async ({ page }) => {
    const essai = (repere) => `<!DOCTYPE html><html lang="fr"><head>${repere}
<script>try{var t=localStorage.getItem("ie-theme");if(t==="sombre"||t==="clair")document.documentElement.setAttribute("data-theme",t)}catch(e){}</script>
<style>@layer site{${CSS}}</style></head><body><header class="enveloppe-tete">En-tête</header></body></html>`;
    await page.goto('about:blank');
    await page.addInitScript(() => localStorage.setItem('ie-theme', 'sombre'));
    const fond = () => page.locator('.enveloppe-tete').evaluate((e) => getComputedStyle(e).backgroundColor);
    // about:blank n'a pas de stockage local : on pose data-theme comme le ferait le script.
    await page.setContent(essai('<meta name="ie-theme" content="clair sombre">'));
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'sombre'));
    expect(await fond()).toBe('rgb(18, 21, 27)');
    await page.setContent(essai(''));
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'sombre'));
    expect(await fond()).toBe('rgb(255, 255, 255)');
  });

  test('le gabarit ouvert en sombre : fond de page sombre, figures blanches ; en clair, inchangé', async ({ browser }) => {
    const fichier = `file://${path.join(CODE, 'production', 'gabarit-exercice-interactif.html')}`;
    for (const [schema, attendu] of [['dark', 'rgb(7, 8, 11)'], ['light', 'rgb(227, 229, 224)']]) {
      const contexte = await browser.newContext({ colorScheme: schema });
      const page = await contexte.newPage();
      await page.goto(fichier);
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), schema).toBe(attendu);
      const figure = page.locator('.fig img, .fig svg').first();
      if (await figure.count()) expect(await figure.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(255, 255, 255)');
      await contexte.close();
    }
  });
});
