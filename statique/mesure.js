/* industrie.education — mesure.js (lot 1i, Umami ajouté le 11/12/2026)
   Mesure d'audience GoatCounter et/ou Umami Cloud, sans cookie ni stockage. Umami : si la balise porte
   data-umami="<ID du site>", chaque page vue et chaque événement part aussi en POST vers
   https://gateway.umami.is/api/send (adresse et en-têtes repris du script officiel cloud.umami.is/script.js, vérifiés le 11/12/2026), avec les mêmes
   données réduites (chemin sans paramètres, titre, provenance sans paramètres, écran, langue). Pas de script.js d'Umami.
   GoatCounter : Chargé seulement quand site.json donne un code
   « goatcounter » : la balise porte l'adresse du compteur (data-goatcounter="https://<code>.goatcounter.com/count").
   Écrit pour le site au lieu de charger count.js depuis gc.zgo.at : aucun programme tiers, et le seul hôte extérieur
   contacté est celui du compteur. Il suit l'interface /count documentée par GoatCounter
   (https://www.goatcounter.com/help/pixel) et la même interface JavaScript que count.js :
   window.goatcounter.count({ path, title, event }).

   Envoyé : le chemin de la page sans paramètres ni ancre (le texte d'une recherche reste dans le navigateur), le titre,
   le site d'où l'on arrive (sans paramètres), la taille de l'écran. Rien d'autre.
   Pas d'envoi depuis l'ordinateur du développeur (localhost, 127.0.0.1, fichier local), sauf réglage
   window.goatcounter.allow_local = true posé avant le chargement (tests). */
(function () {
  'use strict';

  var balise = document.currentScript || document.querySelector('script[data-goatcounter]');
  var reglages = window.goatcounter = window.goatcounter || {};
  if (typeof reglages.count === 'function') return; // déjà chargé
  var compteur = reglages.endpoint || (balise && balise.getAttribute('data-goatcounter')) || '';
  var umami = (balise && balise.getAttribute('data-umami')) || '';
  var UMAMI = 'https://gateway.umami.is/api/send';
  var ga4 = (balise && balise.getAttribute('data-ga4')) || '';
  // Racine du site, déduite de l'adresse de ce programme (…/_/mesure.js) : lien vers les mentions légales.
  var racine = balise && balise.src ? balise.src.replace(/_\/mesure\.js[^/]*$/, '') : '/';

  function local() {
    var h = window.location.hostname;
    return window.location.protocol === 'file:' || h === 'localhost' || h === '' || /^127\./.test(h) ||
      h === '[::1]' || /\.localhost$/.test(h);
  }

  // Robots repérés comme le fait count.js : GoatCounter écarte une requête dont « b » vaut 150 ou plus.
  function robot() {
    if (window.callPhantom || window._phantom || window.phantom) return 150;
    if (window.__nightmare) return 151;
    if (document.__selenium_unwrapped || document.__webdriver_evaluate || document.__driver_evaluate) return 152;
    if (navigator.webdriver) return 153;
    return 0;
  }

  function sansParametres(adresse) {
    return String(adresse || '').split(/[?#]/)[0];
  }

  function envoyer(donnees) {
    var p = [];
    for (var cle in donnees) {
      if (Object.prototype.hasOwnProperty.call(donnees, cle) && donnees[cle] !== '' && donnees[cle] != null) {
        p.push(encodeURIComponent(cle) + '=' + encodeURIComponent(donnees[cle]));
      }
    }
    // Requête GET d'une image 1×1 : c'est le mode d'envoi de base de /count.
    var image = new Image();
    image.src = compteur + '?' + p.join('&');
  }

  function envoyerUmami(vars, evenement, chemin, provenance) {
    if (!umami || typeof window.fetch !== 'function') return;
    var donnees = {
      website: umami,
      hostname: window.location.hostname,
      language: navigator.language || '',
      screen: window.screen.width + 'x' + window.screen.height,
      title: vars.title != null ? vars.title : document.title,
      url: evenement ? (window.location.pathname || '/') : chemin,
      referrer: provenance
    };
    if (evenement) donnees.name = String(vars.path || '');
    try {
      window.fetch(UMAMI, {
        method: 'POST', keepalive: true, credentials: 'omit',
        // Mêmes en-têtes que le script officiel : la passerelle d'Umami Cloud s'en sert pour router l'envoi.
        headers: { 'Content-Type': 'application/json', 'x-umami-website-id': umami, 'x-umami-hostname': donnees.hostname },
        body: JSON.stringify({ type: 'event', payload: donnees })
      }).catch(function () {});
    } catch (erreur) { /* la mesure d'audience ne doit jamais gêner la page */ }
  }

  // vars : { path, title, event } comme count.js. Un événement porte son nom dans « path ».
  function count(vars) {
    vars = vars || {};
    if ((!compteur && !umami) || (local() && !reglages.allow_local)) return;
    if (vars.sans_umami && !compteur) return;
    if (document.visibilityState === 'prerender') return;
    var evenement = Boolean(vars.event);
    var chemin = sansParametres(vars.path || window.location.pathname || '/');
    var provenance = evenement ? '' : (vars.referrer != null ? vars.referrer : sansParametres(document.referrer));
    var b = robot();
    if (!b && !vars.sans_umami) envoyerUmami(vars, evenement, chemin, provenance);
    if (!compteur) return;
    envoyer({
      p: evenement ? String(vars.path || '') : chemin,
      t: vars.title != null ? vars.title : document.title,
      r: provenance,
      e: evenement ? 'true' : '',
      s: [window.screen.width, window.screen.height, window.devicePixelRatio || 1].join(','),
      b: b,
      rnd: Math.random().toString(36).slice(2)
    });
  }

  reglages.count = count;

  /* ---------- Temps actif par page (19/12/2026) ----------
     Une annale tient sur une seule page : l'écart entre deux pages vues ne dit rien du temps passé. Un chrono compte
     ici le temps ACTIF : onglet visible et une action (défilement, clic, touche, saisie, toucher) depuis moins de
     5 min (10 min sur une annale, où l'on rédige souvent sur papier) ; en mode projection, ou quand le focus est dans
     un cadre (maquette 3D), le temps compte tant que la page est affichée. Chaque palier franchi (1, 3, 10, 30, 60,
     120 min) part une seule fois comme événement « temps<chemin><n>min » (ex. temps/annales/x/10min) : GoatCounter
     compte ainsi, par ressource, les visites qui atteignent chaque palier. Rien n'attend la fermeture de la page
     (perdue sur tablette et téléphone). Aucune donnée en plus : le chemin et le palier. */
  var PALIERS = [1, 3, 10, 30, 60, 120];
  var TIC = 5000;

  function tempsActif() {
    if (!compteur && !ga4) return;
    var chemin = sansParametres(window.location.pathname || '/');
    var seuil = (document.querySelector('[data-annale]') ? 10 : 5) * 60000;
    var actif = 0;
    var suivant = 0;
    var maintenant = Date.now();
    var derniereAction = maintenant;
    var dernierTic = maintenant;
    var minuterie = null;

    function action() { derniereAction = Date.now(); }
    ['pointerdown', 'pointermove', 'keydown', 'scroll', 'wheel', 'touchstart', 'input'].forEach(function (type) {
      window.addEventListener(type, action, { passive: true, capture: true });
    });

    function compte() {
      if (document.visibilityState !== 'visible') return false;
      if (document.documentElement.getAttribute('data-mode') === 'projection') return true;
      var focus = document.activeElement;
      if (focus && focus.tagName === 'IFRAME') return true;
      return Date.now() - derniereAction < seuil;
    }

    function tic() {
      var t = Date.now();
      // Veille de l'ordinateur ou minuterie ralentie : on ne compte jamais plus d'un tic d'un coup.
      var ecart = Math.min(t - dernierTic, TIC * 2);
      dernierTic = t;
      if (ecart > 0 && compte()) actif += ecart;
      while (suivant < PALIERS.length && actif >= PALIERS[suivant] * 60000) {
        envoyerPalier(PALIERS[suivant]);
        suivant += 1;
      }
      if (suivant >= PALIERS.length && minuterie) window.clearInterval(minuterie);
    }

    function envoyerPalier(minutes) {
      try {
        count({ path: 'temps' + chemin + minutes + 'min', title: document.title, event: true, sans_umami: true });
        if (gaCharge && typeof window.gtag === 'function') window.gtag('event', 'temps_actif', { palier_min: minutes });
      } catch (erreur) { /* la mesure d'audience ne doit jamais gêner la page */ }
    }

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') { dernierTic = Date.now(); action(); } else tic();
    });
    minuterie = window.setInterval(tic, TIC);
    reglages.temps_actif = function () { return actif; }; // lecture pour les tests
  }

  /* ---------- Google Analytics 4, seulement avec l'accord du visiteur (décision du porteur, 19/12/2026) ----------
     Actif seulement si site.json → « ga4 » donne un ID de mesure (data-ga4). Un bandeau, en bas de l'écran et non
     bloquant, propose « Refuser » et « Accepter », de même poids. Tant qu'il n'y a pas de réponse, ou après un refus,
     AUCUNE requête ne part vers Google (pas de « mode consentement » avancé). Le choix est gardé 6 mois dans le
     navigateur (localStorage « ie-consentement », sans cookie) ; un bouton « Cookies » (pied de page, mentions
     légales) le rouvre. Après accord : gtag.js, adresse de page sans paramètres ni ancre, signaux Google et
     personnalisation des annonces coupés. Retrait de l'accord : GA4 désactivé et ses cookies effacés.
     Le bandeau vit dans un « shadow DOM » : les styles d'un fichier autonome (annale) ne le touchent pas, et il ne
     touche pas la page ; il n'emploie que les jetons de commun.css (hérités par les propriétés personnalisées). */
  var CLE_CONSENTEMENT = 'ie-consentement';
  var DUREE_CHOIX = 182 * 24 * 3600 * 1000; // 6 mois (recommandation de la CNIL)
  var gaCharge = false;
  var bandeau = null;

  function lireChoix() {
    try {
      var choix = JSON.parse(window.localStorage.getItem(CLE_CONSENTEMENT));
      if (choix && (choix.choix === 'oui' || choix.choix === 'non') && Date.now() - choix.date < DUREE_CHOIX) return choix.choix;
    } catch (erreur) { /* stockage refusé ou illisible : pas de choix */ }
    return '';
  }

  function garderChoix(choix) {
    try { window.localStorage.setItem(CLE_CONSENTEMENT, JSON.stringify({ choix: choix, date: Date.now() })); } catch (erreur) { /* navigation privée */ }
  }

  function chargerGA() {
    if (gaCharge || !ga4 || (local() && !reglages.allow_local)) return;
    gaCharge = true;
    window['ga-disable-' + ga4] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', ga4, {
      page_location: window.location.origin + sansParametres(window.location.pathname || '/'),
      page_referrer: sansParametres(document.referrer),
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ga4);
    document.head.appendChild(script);
  }

  function couperGA() {
    window['ga-disable-' + ga4] = true;
    // Cookies de GA4 (_ga, _ga_<ID>) : posés sur le domaine du site ou son domaine parent.
    var hote = window.location.hostname;
    var domaines = ['', hote, '.' + hote, '.' + hote.split('.').slice(-2).join('.')];
    document.cookie.split(';').forEach(function (morceau) {
      var nom = morceau.split('=')[0].trim();
      if (!/^_ga/.test(nom)) return;
      domaines.forEach(function (d) {
        document.cookie = nom + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (d ? '; domain=' + d : '');
      });
    });
  }

  function fermerBandeau() {
    if (bandeau) { bandeau.remove(); bandeau = null; }
  }

  function choisir(choix) {
    var avant = lireChoix();
    garderChoix(choix);
    fermerBandeau();
    if (choix === 'oui') chargerGA();
    else if (avant === 'oui' || gaCharge) couperGA();
  }

  var STYLE_BANDEAU = [
    ':host{all:initial}',
    '.b{position:fixed; z-index:2147483000; left:12px; right:12px; bottom:12px; max-width:44rem; margin:0 auto;',
    ' box-sizing:border-box; display:flex; flex-wrap:wrap; align-items:center; gap:10px 16px; padding:12px 16px;',
    ' background:var(--papier); color:var(--encre); border:var(--trait-fort) solid var(--bordure);',
    ' box-shadow:4px 4px 0 var(--ombre); font:.875rem/1.45 var(--f-texte)}',
    'p{margin:0; flex:1 1 18rem; min-width:0}',
    'a{color:var(--bleu)}',
    '.boutons{display:flex; gap:8px; flex:0 0 auto}',
    'button{font:600 .875rem/1 var(--f-texte); min-height:44px; min-width:6.5rem; padding:0 14px; cursor:pointer;',
    ' background:var(--papier); color:var(--encre); border:var(--trait-fort) solid var(--bordure-controle)}',
    'button:hover{background:var(--fond-th)}',
    'button:focus-visible,a:focus-visible{outline:3px solid var(--bleu); outline-offset:2px}',
    '@media print{.b{display:none}}'
  ].join('\n');

  function ouvrirBandeau() {
    if (bandeau || !document.body) return;
    bandeau = document.createElement('div');
    bandeau.setAttribute('data-ie-consentement', '');
    var ombre = bandeau.attachShadow({ mode: 'open' });
    var style = document.createElement('style');
    style.textContent = STYLE_BANDEAU;
    var boite = document.createElement('section');
    boite.className = 'b';
    boite.setAttribute('aria-label', 'Mesure d’audience');
    var texte = document.createElement('p');
    texte.appendChild(document.createTextNode('Pour améliorer le site, nous aimerions mesurer avec Google Analytics les pages consultées et le temps passé. Rien n’est revendu. '));
    var lien = document.createElement('a');
    lien.href = racine + 'mentions-legales/#donnees';
    lien.textContent = 'En savoir plus';
    texte.appendChild(lien);
    var boutons = document.createElement('div');
    boutons.className = 'boutons';
    [['non', 'Refuser'], ['oui', 'Accepter']].forEach(function (b) {
      var bouton = document.createElement('button');
      bouton.type = 'button';
      bouton.textContent = b[1];
      bouton.addEventListener('click', function () { choisir(b[0]); });
      boutons.appendChild(bouton);
    });
    boite.appendChild(texte);
    boite.appendChild(boutons);
    ombre.appendChild(style);
    ombre.appendChild(boite);
    document.body.appendChild(bandeau);
  }

  function consentement() {
    if (!ga4 || window.top !== window.self) return;
    // Boutons « Cookies » (pied de page, mentions légales) : cachés sans JavaScript ou sans GA4.
    Array.prototype.forEach.call(document.querySelectorAll('[data-consentement]'), function (bouton) {
      bouton.hidden = false;
      bouton.addEventListener('click', ouvrirBandeau);
    });
    var choix = lireChoix();
    if (choix === 'oui') chargerGA();
    else if (!choix) ouvrirBandeau();
  }

  function demarrer() {
    consentement();
    tempsActif();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer);
  else demarrer();

  if (!reglages.no_onload) count();
}());
