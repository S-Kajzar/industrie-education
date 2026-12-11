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
    if (document.visibilityState === 'prerender') return;
    var evenement = Boolean(vars.event);
    var chemin = sansParametres(vars.path || window.location.pathname || '/');
    var provenance = evenement ? '' : (vars.referrer != null ? vars.referrer : sansParametres(document.referrer));
    var b = robot();
    if (!b) envoyerUmami(vars, evenement, chemin, provenance);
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
  if (!reglages.no_onload) count();
}());
