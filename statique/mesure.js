/* industrie.education — mesure.js (lot 1i)
   Mesure d'audience GoatCounter, sans cookie ni stockage. Chargé seulement quand site.json donne un code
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

  // vars : { path, title, event } comme count.js. Un événement porte son nom dans « path ».
  function count(vars) {
    vars = vars || {};
    if (!compteur || (local() && !reglages.allow_local)) return;
    if (document.visibilityState === 'prerender') return;
    var evenement = Boolean(vars.event);
    envoyer({
      p: evenement ? String(vars.path || '') : (vars.path || window.location.pathname || '/'),
      t: vars.title != null ? vars.title : document.title,
      r: evenement ? '' : (vars.referrer != null ? vars.referrer : sansParametres(document.referrer)),
      e: evenement ? 'true' : '',
      s: [window.screen.width, window.screen.height, window.devicePixelRatio || 1].join(','),
      b: robot(),
      rnd: Math.random().toString(36).slice(2)
    });
  }

  reglages.count = count;
  if (!reglages.no_onload) count();
}());
