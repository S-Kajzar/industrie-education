// Premier affichage (TRAME § 8) : accueil selon les Core Web Vitals, le critère que retient Google.
// Décision de Sébastien du 13/12/2026 : plus aucun plafond de poids des pages (l'ancien test « aucune page > 1 Mo » est
// retiré) ; restent LCP et CLS, les images en WebP et le chargement différé des images hors du premier écran.
'use strict';

const { test, expect } = require('@playwright/test');

// Accueil (décision de Sébastien, 11/12/2026) : plus de plafond de poids, la photo du bandeau est en haute qualité.
// Critères Core Web Vitals, mesurés en 4G mobile simulée (9 Mbit/s descendant, 1,5 Mbit/s montant, 150 ms de
// latence), cache vide, sur téléphone (412 px, densité 2,625) : LCP < 2,5 s, CLS < 0,1.
test('accueil : LCP < 2,5 s et CLS < 0,1 en 4G mobile simulée', async ({ browser, baseURL }) => {
  const contexte = await browser.newContext({ baseURL, viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
  const page = await contexte.newPage();
  const cdp = await contexte.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: 150, downloadThroughput: (9 * 1000 * 1000) / 8, uploadThroughput: (1.5 * 1000 * 1000) / 8,
  });
  await page.addInitScript(() => {
    window.__cwv = { lcp: 0, cls: 0 };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__cwv.lcp = e.startTime; })
      .observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cwv.cls += e.value; })
      .observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto('', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(500);
  const { lcp, cls } = await page.evaluate(() => window.__cwv);
  console.log(`Accueil, 4G mobile simulée : LCP ${(lcp / 1000).toFixed(2)} s, CLS ${cls.toFixed(3)}.`);
  await contexte.close();
  expect(lcp).toBeLessThan(2500);
  expect(cls).toBeLessThan(0.1);
});
