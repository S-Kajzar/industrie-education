/* industrie.education — commun.js
   Améliorations progressives : titre de l'accueil évolutif et tapé au clavier, filtres du catalogue, mode projection, et comptage
   anonyme de quelques actions quand la mesure d'audience GoatCounter est active.
   Sans ce script, chaque page reste complète (titre par défaut, toutes les cartes affichées).
   Aucun cookie, aucun stockage, aucune requête au chargement : tout se calcule dans le navigateur. Les seuls envois
   sont ceux de mesure.js (GoatCounter, s'il est configuré dans site.json), via window.goatcounter.count(), et, lot 3s,
   le formulaire « Signaler une erreur », seulement quand la personne clique sur « Envoyer le signalement ». */
(function () {
  'use strict';

  var html = document.documentElement;

  function tous(selecteur, racine) {
    return Array.prototype.slice.call((racine || document).querySelectorAll(selecteur));
  }

  /* ---------- titre évolutif (DESIGN.md § 7) ---------- */

  var JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

  // Moment de la journée, d'après l'heure locale du navigateur.
  function momentDe(date) {
    var jour = date.getDay();
    var heure = date.getHours();
    if (jour === 0 || jour === 6) return 'week-end';
    if (heure >= 22 || heure < 6) return 'nuit';
    if (heure < 8) return 'matin';
    if (heure >= 12 && heure < 14) return 'midi';
    if (heure >= 17) return 'soir';
    return 'cours';
  }

  /* ---------- titre de l'accueil tapé au clavier (DESIGN.md § 7) ---------- */

  // Touches voisines sur un clavier AZERTY : la faute de frappe tombe à côté de la bonne lettre.
  var VOISINES = {
    a: 'zq', z: 'aes', e: 'zrd', r: 'etf', t: 'ryg', y: 'tuh', u: 'yij', i: 'uok', o: 'ipl', p: 'om',
    q: 'asw', s: 'qdz', d: 'sfe', f: 'dgr', g: 'fht', h: 'gjy', j: 'hku', k: 'jli', l: 'kmo', m: 'lp',
    w: 'xs', x: 'wcd', c: 'xvf', v: 'cbg', b: 'vnh', n: 'bj'
  };

  function auHasard(n) {
    return Math.floor(Math.random() * n);
  }

  function voisine(lettre) {
    var bas = lettre.toLowerCase().normalize('NFD').charAt(0);
    var choix = VOISINES[bas] || 'eiu';
    return choix.charAt(auHasard(choix.length));
  }

  // Les étapes de la frappe : [texte affiché, attente avant l'étape suivante en ms]. Une faute de trois lettres,
  // trois effacements, puis la reprise, dans un mot d'au moins cinq lettres (jamais le premier).
  // Corrections enchaînées (11/12/2026) : « comment ça [marche|fonctionne] » tape « marche », marque une pause,
  // l'efface lettre par lettre, puis tape « fonctionne ». Plusieurs versions dans un crochet : autant de corrections ;
  // la pause avant la dernière est plus longue. Pas de faute de frappe au hasard dans ces accroches.
  function etapesCorrections(phrase) {
    var etapes = [];
    var ecrit = '';
    var morceaux = phrase.split(/(\[[^\[\]]*\])/);
    function taperTexte(texte) {
      for (var i = 0; i < texte.length; i++) {
        ecrit += texte.charAt(i);
        etapes.push([ecrit, /[.,:;?!]/.test(texte.charAt(i)) ? 280 : 40 + auHasard(55)]);
      }
    }
    morceaux.forEach(function (morceau) {
      if (!/^\[.*\]$/.test(morceau)) { taperTexte(morceau); return; }
      var versions = morceau.slice(1, -1).split('|');
      versions.forEach(function (version, v) {
        taperTexte(version);
        if (v === versions.length - 1) return;
        etapes[etapes.length - 1][1] = v === versions.length - 2 ? 1300 : 750;
        for (var k = 0; k < version.length; k++) {
          ecrit = ecrit.slice(0, -1);
          etapes.push([ecrit, k === version.length - 1 ? 300 : 70]);
        }
      });
    });
    return etapes;
  }

  function etapesFrappe(phrase) {
    if (/\[[^\[\]]*\]/.test(phrase)) return etapesCorrections(phrase);
    var mots = [];
    var re = /[A-Za-zÀ-ÿœ]{5,}/g;
    var m;
    while ((m = re.exec(phrase))) if (m.index > 0) mots.push(m);
    var faute = mots.length ? mots[auHasard(mots.length)].index + 1 + auHasard(2) : -1;
    var etapes = [];
    for (var i = 1; i <= phrase.length; i++) {
      if (i - 1 === faute) {
        var juste = phrase.slice(0, i - 1);
        var erreur = '';
        for (var k = 0; k < 3; k++) {
          erreur += voisine(phrase.charAt(i - 1 + k) || 'e');
          etapes.push([juste + erreur, k === 2 ? 450 : 70 + auHasard(50)]);
        }
        for (var e = 2; e >= 0; e--) etapes.push([juste + erreur.slice(0, e), e === 0 ? 250 : 120]);
      }
      var c = phrase.charAt(i - 1);
      etapes.push([phrase.slice(0, i), /[.,:;?!]/.test(c) ? 280 : 40 + auHasard(55)]);
    }
    return etapes;
  }

  // Rotation sans redite (11/12/2026) : un ordre mélangé des n éléments est gardé dans le navigateur (localStorage,
  // sans cookie) ; chaque appel donne le suivant. Aucun ne revient avant que tous aient été vus, et le premier d'un
  // nouveau tour n'est jamais le dernier du précédent. Le tout premier tour commence par l'élément 0.
  function suivantSansRedite(cle, n) {
    var etat = null;
    try { etat = JSON.parse(localStorage.getItem(cle)); } catch (e) { etat = null; }
    function melange(premier, eviter) {
      var ordre = [];
      for (var i = 0; i < n; i++) if (i !== premier) ordre.push(i);
      for (var j = ordre.length - 1; j > 0; j--) {
        var t = auHasard(j + 1);
        var x = ordre[j]; ordre[j] = ordre[t]; ordre[t] = x;
      }
      if (premier >= 0) ordre.unshift(premier);
      else if (ordre.length > 1 && ordre[0] === eviter) ordre.push(ordre.shift());
      return { n: n, o: ordre, p: 0 };
    }
    if (!etat || etat.n !== n || !etat.o || etat.o.length !== n || typeof etat.p !== 'number') etat = melange(0, -1);
    if (etat.p >= n) etat = melange(-1, etat.o[n - 1]);
    var choix = etat.o[etat.p];
    etat.p += 1;
    try { localStorage.setItem(cle, JSON.stringify(etat)); } catch (e) { /* stockage refusé : tirage sans mémoire */ }
    return choix;
  }

  // Titre de l'accueil : le titre du moment (heure locale) et les accroches de la période forment une liste parcourue
  // sans redite, une par visite (le titre du moment ouvre le premier tour) ;
  // puis tapé au clavier, faute comprise. Le h1 reçoit tout de suite le texte final (lecteurs d'écran, moteurs) ;
  // la frappe est une copie masquée aux lecteurs d'écran, dans la même case : rien ne bouge.
  function titreEvolutif() {
    var titre = document.querySelector('[data-titre-evolutif]');
    if (!titre) return;
    var maintenant = new Date();
    var moment = momentDe(maintenant);
    var etiquette = document.querySelector('[data-moment-texte]');
    if (etiquette) etiquette.textContent = JOURS[maintenant.getDay()] + ' · ' + maintenant.getHours() + ' h';
    var variante = document.querySelector('.accueil-titre-variante[data-moment="' + moment + '"]');
    if (!variante) return;
    // Accroches de la période : en semaine de 6 h à 18 h, « journee » ; le soir, la nuit et le week-end, « soir ».
    var jour = maintenant.getDay();
    var heure = maintenant.getHours();
    var periode = jour !== 0 && jour !== 6 && heure >= 6 && heure < 18 ? 'journee' : 'soir';
    var accroches = tous('.accueil-titre-variante[data-accroche="' + periode + '"]');
    var liste = [variante].concat(accroches);
    var choisie = liste[suivantSansRedite('ie-titres-' + periode, liste.length)];
    titre.textContent = choisie.textContent;
    titre.setAttribute('data-moment', moment);
    if (choisie !== variante) titre.setAttribute('data-accroche', periode);
    var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calme || html.getAttribute('data-mode') === 'projection') return;
    taper(titre, choisie.getAttribute('data-frappe-texte') || choisie.textContent);
  }

  function taper(titre, phrase) {
    var frappe = document.createElement('span');
    frappe.className = 'accueil-titre-frappe';
    frappe.setAttribute('aria-hidden', 'true');
    titre.parentNode.insertBefore(frappe, titre.nextSibling);
    titre.setAttribute('data-frappe', '');
    var etapes = etapesFrappe(phrase);
    var n = 0;
    function suivante() {
      if (n >= etapes.length) {
        // Le curseur clignote encore un peu, puis le titre redevient du texte simple.
        window.setTimeout(function () {
          titre.removeAttribute('data-frappe');
          frappe.remove();
        }, 2400);
        return;
      }
      frappe.textContent = etapes[n][0];
      window.setTimeout(suivante, etapes[n++][1]);
    }
    window.setTimeout(suivante, 400);
  }

  /* ---------- accueil : rangées horizontales à flèches (11/12/2026) ---------- */
  // Sans JavaScript, les rangées défilent au doigt ou à la molette ; les flèches font avancer d'un écran de cartes et
  // se grisent aux extrémités.
  function rangees() {
    tous('[data-fleches]').forEach(function (fleches) {
      var piste = document.getElementById(fleches.getAttribute('data-fleches'));
      if (!piste) return;
      var boutons = fleches.querySelectorAll('button');
      function etat() {
        var max = piste.scrollWidth - piste.clientWidth - 2;
        boutons[0].disabled = piste.scrollLeft <= 2;
        boutons[1].disabled = piste.scrollLeft >= max;
        fleches.hidden = max <= 0;
      }
      Array.prototype.forEach.call(boutons, function (b) {
        b.addEventListener('click', function () {
          var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          piste.scrollBy({ left: Number(b.getAttribute('data-sens')) * piste.clientWidth * 0.85, behavior: calme ? 'auto' : 'smooth' });
        });
      });
      piste.addEventListener('scroll', etat, { passive: true });
      window.addEventListener('resize', etat);
      etat();
      defilementAuto(piste, rang++);
    });
  }

  // Défilement automatique lent (11/12/2026, pour inciter à parcourir) : une carte toutes les 4 s, retour au début
  // en fin de rangée. Seulement quand la rangée est à l'écran et l'onglet visible ; pause au survol et au focus ;
  // arrêt définitif dès que le visiteur fait défiler lui-même (doigt, molette, flèche). Jamais en mouvement réduit
  // ni en mode projection. Les rangées démarrent en décalé.
  var rang = 0;
  function defilementAuto(piste, n) {
    var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calme || html.getAttribute('data-mode') === 'projection' || !window.IntersectionObserver) return;
    var visible = false;
    var survol = false;
    var arrete = false;
    new IntersectionObserver(function (entrees) { visible = entrees[0].isIntersecting; }, { threshold: 0.5 }).observe(piste);
    piste.addEventListener('mouseenter', function () { survol = true; });
    piste.addEventListener('mouseleave', function () { survol = false; });
    piste.addEventListener('focusin', function () { survol = true; });
    piste.addEventListener('focusout', function () { survol = false; });
    ['touchstart', 'wheel', 'pointerdown'].forEach(function (type) {
      piste.addEventListener(type, function () { arrete = true; }, { passive: true });
    });
    var rangee = piste.parentNode;
    if (rangee) rangee.addEventListener('click', function (e) { if (e.target.closest('.rangee-fleche')) arrete = true; });
    setTimeout(function () {
      var minuterie = setInterval(function () {
        if (arrete) { clearInterval(minuterie); return; }
        if (!visible || survol || document.hidden) return;
        var max = piste.scrollWidth - piste.clientWidth - 2;
        if (max <= 0) return;
        var carte = piste.firstElementChild;
        var pas = carte ? carte.getBoundingClientRect().width + parseFloat(getComputedStyle(piste).columnGap || 0) : piste.clientWidth / 4;
        if (piste.scrollLeft >= max) piste.scrollTo({ left: 0, behavior: 'smooth' });
        else piste.scrollBy({ left: pas, behavior: 'smooth' });
      }, 4000);
    }, 1500 + n * 900);
  }

  /* ---------- catalogue : filtres et recherche, état dans l'adresse ---------- */

  // Minuscules, sans accents ni ligatures : « Énergie » et « energie » se valent.
  function normaliser(texte) {
    return String(texte || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[’‘ʼ]/g, '\'').replace(/\s+/g, ' ').trim();
  }

  function motsDe(texte) {
    var propre = normaliser(texte);
    return propre ? propre.split(' ') : [];
  }

  // Ordre des paramètres dans l'adresse (TRAME § 3). Lot 3a : « famille » ne vaut qu'avec le thème de la famille
  // (?theme=mecanique&famille=rdm) ; son bloc n'apparaît que pour un thème présenté par familles.
  var PARAMETRES = ['q', 'public', 'theme', 'famille', 'type', 'niveau'];
  var FILTRES = ['public', 'theme', 'famille', 'type', 'niveau'];

  function catalogue() {
    var racine = document.querySelector('[data-catalogue]');
    if (!racine) return;

    var cartes = tous('[data-cartes] > li', racine).map(function (li) {
      return {
        li: li,
        theme: li.getAttribute('data-theme') || '',
        famille: li.getAttribute('data-famille') || '',
        type: li.getAttribute('data-type') || '',
        publics: (li.getAttribute('data-publics') || '').split(' '),
        niveau: li.getAttribute('data-niveau') || '',
        texte: normaliser(li.getAttribute('data-texte') || li.textContent)
      };
    });
    var boutons = tous('[data-filtre]', racine);
    var panneau = racine.querySelector('[data-filtres]');
    var ouvrir = racine.querySelector('[data-filtres-ouvrir]');
    var formulaire = document.querySelector('[data-recherche-catalogue]');
    var champ = formulaire ? formulaire.querySelector('input[name="q"]') : null;
    var compteur = racine.querySelector('[data-compteur]');
    var vide = racine.querySelector('[data-vide]');
    var effacer = racine.querySelector('[data-effacer]');
    var blocFamille = racine.querySelector('[data-bloc="famille"]');

    // Valeurs admises pour chaque filtre : celles des boutons actifs. Une valeur inconnue dans l'adresse est ignorée.
    // Une famille est rangée sous « thème/famille » : deux thèmes peuvent avoir une famille du même nom (« autres »).
    var admises = {};
    var libelles = {};
    function cle(f, v, theme) { return f === 'famille' && v ? theme + '/' + v : v; }
    FILTRES.forEach(function (f) { admises[f] = ['']; libelles[f] = {}; });
    boutons.forEach(function (b) {
      var f = b.getAttribute('data-filtre');
      var v = cle(f, b.getAttribute('data-valeur'), b.getAttribute('data-theme'));
      if (!admises[f] || b.disabled) return;
      if (admises[f].indexOf(v) < 0) admises[f].push(v);
      var libelle = b.querySelector('[data-libelle]');
      libelles[f][v] = libelle ? libelle.textContent : b.textContent;
    });
    function libelleDe(f, e) { return libelles[f][cle(f, e[f], e.theme)]; }
    // Le thème choisi est-il présenté par familles ?
    function avecFamilles(theme) {
      return Boolean(theme) && admises.famille.some(function (v) { return v.indexOf(theme + '/') === 0; });
    }

    function lireAdresse() {
      var p = new URLSearchParams(window.location.search);
      var e = { q: (p.get('q') || '').trim() };
      FILTRES.forEach(function (f) {
        var v = p.get(f) || '';
        e[f] = admises[f].indexOf(cle(f, v, e.theme)) >= 0 ? v : '';
      });
      return e;
    }

    var etat = lireAdresse();

    function ecrireAdresse() {
      var p = new URLSearchParams();
      PARAMETRES.forEach(function (cle) { if (etat[cle]) p.set(cle, etat[cle]); });
      var requete = p.toString();
      var adresse = window.location.pathname + (requete ? '?' + requete : '') + window.location.hash;
      if (adresse !== window.location.pathname + window.location.search + window.location.hash) {
        window.history.replaceState(null, '', adresse);
      }
    }

    // Pendant la frappe dans la recherche, l'adresse n'est réécrite qu'après une pause : l'historique du navigateur
    // ne doit pas garder une adresse par lettre (la mesure d'audience, elle, ne compte que le chargement de la page). Elle est écrite tout de
    // suite avant de quitter la page, de suivre un lien ou de projeter (le QR code reprend l'adresse).
    var attente = null;
    function ecrirePlusTard() {
      window.clearTimeout(attente);
      attente = window.setTimeout(function () { attente = null; ecrireAdresse(); }, 800);
    }
    function ecrireSiEnAttente() {
      if (attente === null) return;
      window.clearTimeout(attente);
      attente = null;
      ecrireAdresse();
    }
    document.addEventListener('click', function (evenement) {
      var cible = evenement.target;
      if (cible && cible.closest && cible.closest('a[href], [data-projeter]')) ecrireSiEnAttente();
    }, true);
    window.addEventListener('pagehide', ecrireSiEnAttente);

    function correspond(carte, e, mots) {
      if (e.theme && carte.theme !== e.theme) return false;
      if (e.famille && carte.famille !== e.famille) return false;
      if (e.type && carte.type !== e.type) return false;
      if (e.public && carte.publics.indexOf(e.public) < 0) return false;
      if (e.niveau && carte.niveau !== e.niveau) return false;
      for (var i = 0; i < mots.length; i++) {
        if (carte.texte.indexOf(mots[i]) < 0) return false;
      }
      return true;
    }

    function compter(e, mots) {
      var n = 0;
      cartes.forEach(function (c) { if (correspond(c, e, mots)) n++; });
      return n;
    }

    function pluriel(n, mot) { return n + ' ' + mot + (n > 1 ? 's' : ''); }

    function appliquer(ecrire) {
      var mots = motsDe(etat.q);
      var affichees = 0;
      cartes.forEach(function (c) {
        var ok = correspond(c, etat, mots);
        c.li.hidden = !ok;
        if (ok) affichees++;
      });

      // Filtre Famille : seulement pour un thème présenté par familles, avec les familles de ce thème.
      if (blocFamille) blocFamille.hidden = !avecFamilles(etat.theme);

      // Boutons : état pressé et nombre de résultats si on choisissait cette option.
      boutons.forEach(function (b) {
        var f = b.getAttribute('data-filtre');
        var v = b.getAttribute('data-valeur');
        var themeBouton = b.getAttribute('data-theme');
        if (themeBouton) b.hidden = themeBouton !== etat.theme;
        b.setAttribute('aria-pressed', String(etat[f] === v && (!themeBouton || themeBouton === etat.theme)));
        var nb = b.querySelector('.filtre-nb');
        if (nb && !b.disabled) {
          var essai = {};
          PARAMETRES.forEach(function (cle) { essai[cle] = etat[cle]; });
          essai[f] = v;
          if (f === 'theme' && v !== etat.theme) essai.famille = '';
          nb.textContent = compter(essai, mots);
        }
      });

      var actifs = [];
      FILTRES.forEach(function (f) { if (etat[f]) actifs.push(libelleDe(f, etat)); });
      if (etat.q) actifs.push('« ' + etat.q + ' »');
      if (compteur) {
        compteur.innerHTML = '';
        var fort = document.createElement('b');
        fort.textContent = String(affichees);
        compteur.appendChild(fort);
        var reste = (affichees > 1 ? ' contenus affichés' : ' contenu affiché');
        compteur.appendChild(document.createTextNode(reste + (actifs.length ? ' · ' + actifs.join(' · ') : '')));
      }
      if (vide) vide.hidden = affichees > 0;
      if (ouvrir) {
        var nbFiltres = FILTRES.filter(function (f) { return etat[f]; }).length;
        var marque = ouvrir.querySelector('[data-filtres-actifs]');
        if (marque) marque.textContent = nbFiltres ? pluriel(nbFiltres, 'actif') : '';
      }
      if (ecrire) {
        window.clearTimeout(attente);
        attente = null;
        ecrireAdresse();
      }
    }

    boutons.forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.getAttribute('data-filtre');
        var v = b.getAttribute('data-valeur');
        // Un second clic sur l'option choisie la retire. Changer de thème retire la famille.
        etat[f] = (etat[f] === v) ? '' : v;
        if (f === 'theme') etat.famille = '';
        appliquer(true);
      });
    });

    if (champ) {
      champ.value = etat.q;
      champ.addEventListener('input', function () {
        etat.q = champ.value.trim();
        appliquer(false);
        ecrirePlusTard();
      });
      champ.addEventListener('blur', ecrireSiEnAttente);
    }
    if (formulaire) {
      formulaire.addEventListener('submit', function (evenement) {
        evenement.preventDefault();
        if (champ) etat.q = champ.value.trim();
        appliquer(true);
      });
    }
    if (effacer) {
      effacer.hidden = false;
      effacer.addEventListener('click', function (evenement) {
        evenement.preventDefault();
        PARAMETRES.forEach(function (cle) { etat[cle] = ''; });
        if (champ) champ.value = '';
        appliquer(true);
      });
    }
    if (ouvrir && panneau) {
      ouvrir.addEventListener('click', function () {
        var ouvert = ouvrir.getAttribute('aria-expanded') !== 'true';
        ouvrir.setAttribute('aria-expanded', String(ouvert));
        panneau.classList.toggle('ouvert', ouvert);
      });
    }

    if (panneau) panneau.hidden = false;
    appliquer(false);
  }

  /* ---------- mode projection (DESIGN.md § 6) : interrupteur et touche P ---------- */

  function projection() {
    var interrupteurs = tous('[data-projection]');
    if (!interrupteurs.length) return;

    function actif() { return html.getAttribute('data-mode') === 'projection'; }

    function regler(etat) {
      if (etat) html.setAttribute('data-mode', 'projection');
      else html.removeAttribute('data-mode');
      interrupteurs.forEach(function (b) { b.setAttribute('aria-pressed', String(etat)); });
    }

    interrupteurs.forEach(function (b) {
      b.hidden = false;
      b.addEventListener('click', function () { regler(!actif()); });
    });

    document.addEventListener('keydown', function (evenement) {
      if (evenement.key !== 'p' && evenement.key !== 'P') return;
      if (evenement.ctrlKey || evenement.metaKey || evenement.altKey || evenement.defaultPrevented) return;
      var cible = evenement.target;
      if (cible && (cible.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(cible.tagName))) return;
      if (html.classList.contains('projeter-ouvert')) return;
      evenement.preventDefault();
      regler(!actif());
    });
  }

  /* ---------- mode sombre (DESIGN.md § 2 bis) : bouton de l'en-tête, choix gardé dans localStorage ---------- */

  // Sans choix enregistré, la page suit le réglage du système (prefers-color-scheme, en CSS seul). Le bouton
  // enregistre « sombre » ou « clair » (clé ie-theme) ; le script en tête de base.html l'applique avant l'affichage.
  var CLE_THEME = 'ie-theme';

  function theme() {
    var boutons = tous('[data-theme-bascule]');
    if (!boutons.length) return;
    var systeme = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

    function sombre() {
      var choix = html.getAttribute('data-theme');
      if (choix === 'sombre' || choix === 'clair') return choix === 'sombre';
      return !!(systeme && systeme.matches);
    }

    function afficher() {
      var etat = String(sombre());
      boutons.forEach(function (b) { b.setAttribute('aria-pressed', etat); });
    }

    boutons.forEach(function (b) {
      b.hidden = false;
      b.removeAttribute('data-attente');
      b.addEventListener('click', function () {
        var choix = sombre() ? 'clair' : 'sombre';
        html.setAttribute('data-theme', choix);
        try { window.localStorage.setItem(CLE_THEME, choix); } catch (erreur) { /* navigation privée : choix non gardé */ }
        afficher();
      });
    });
    if (systeme && systeme.addEventListener) systeme.addEventListener('change', afficher);
    afficher();
  }

  /* ---------- mesure d'audience : cinq actions comptées, sans donnée personnelle ---------- */

  // Boutons des annales, reconnus à leur libellé, fixé par le gabarit du projet Claude « Exercices interactifs » :
  // rien n'est ajouté dans le fichier autonome, les clics sont écoutés depuis l'enveloppe (délégation).
  // Gabarit v2 (lot 2, <html data-gabarit="2">) : la copie corrigée est comptée sur l'événement
  // « industrie-education:resultat » envoyé à la remise de la copie (mode examen, question nulle), et non plus sur le
  // clic, qui peut n'ouvrir qu'un avertissement. Les autres actions n'ont pas d'événement : leur libellé reste lu.
  var ACTIONS_ANNALE = {
    'commencer l\'entrainement': 'annale-entrainement',
    'composer en mode examen': 'annale-examen',
    'j\'ai fini, je fais corriger ma copie': 'annale-copie-corrigee',
    'imprimer ma copie': 'annale-impression'
  };

  // Envoi d'un événement, seulement si mesure.js (GoatCounter) est chargé. Le nom de l'événement va dans « path » ;
  // seule autre donnée, en titre : l'identifiant de la page.
  function envoyerEvenement(nom) {
    var goatcounter = window.goatcounter;
    if (!goatcounter || typeof goatcounter.count !== 'function') return;
    var porteur = document.querySelector('[data-page]');
    try {
      goatcounter.count({ path: nom, title: porteur ? porteur.getAttribute('data-page') : '', event: true });
    } catch (erreur) { /* la mesure d'audience ne doit jamais gêner la page */ }
  }

  function mesureAudience() {
    var annale = document.querySelector('[data-annale]');
    document.addEventListener('click', function (evenement) {
      var cible = evenement.target;
      if (!cible || !cible.closest) return;
      if (cible.closest('[data-projeter]')) {
        envoyerEvenement('projeter');
        return;
      }
      var bouton = annale ? cible.closest('button') : null;
      var nom = bouton ? ACTIONS_ANNALE[normaliser(bouton.textContent)] : null;
      if (nom === 'annale-copie-corrigee' && gabaritV2()) return;
      if (nom) envoyerEvenement(nom);
    }, true);
    if (!annale) return;
    window.addEventListener('industrie-education:resultat', function (evenement) {
      var r = evenement.detail || {};
      if (r.mode === 'exam' && r.question === null) envoyerEvenement('annale-copie-corrigee');
    });
  }

  function gabaritV2() {
    return document.documentElement.getAttribute('data-gabarit') === '2';
  }

  /* ---------- « Signaler une erreur » (lot 3s) ---------- */

  // Sans ce script, le formulaire s'envoie normalement et le service répond par une page « Merci ». Avec lui, l'envoi
  // se fait sans quitter la page ; le service répond en JSON quand on le lui demande (en-tête Accept).
  function signaler() {
    tous('form[data-signaler]').forEach(function (formulaire) {
      var etat = formulaire.querySelector('.signaler-etat');
      var bouton = formulaire.querySelector('button[type="submit"]');
      function annoncer(texte, erreur) {
        etat.textContent = texte;
        if (erreur) etat.setAttribute('data-erreur', ''); else etat.removeAttribute('data-erreur');
      }
      formulaire.addEventListener('submit', function (evenement) {
        if (!window.fetch || !window.FormData) return;
        evenement.preventDefault();
        bouton.disabled = true;
        annoncer('Envoi en cours…');
        var donnees = new URLSearchParams(new FormData(formulaire));
        fetch(formulaire.action, {
          method: 'POST',
          body: donnees,
          headers: { Accept: 'application/json' },
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
        }).then(function (reponse) {
          return reponse.json().catch(function () { return {}; }).then(function (corps) {
            if (!reponse.ok) throw new Error(corps.erreur || 'Envoi impossible pour le moment.');
            formulaire.reset();
            annoncer('Merci ! Le signalement est bien arrivé : il sera lu avant toute correction.');
          });
        }).catch(function (erreur) {
          annoncer(erreur instanceof TypeError || !erreur || !erreur.message
            ? 'Envoi impossible pour le moment (connexion ?). Réessayez plus tard.' : erreur.message, true);
        }).then(function () {
          bouton.disabled = false;
        });
      });
    });
  }

  // Annales d'une filière (10/12/2026) : filtres par spécialité ou option, par session et par lieu. Sans ce script, toute la
  // liste est affichée et la barre de filtres reste masquée.
  function annalesFiltres() {
    var zone = document.querySelector('[data-annales-filtres]');
    var liste = document.querySelector('[data-annales-liste]');
    if (!zone || !liste) return;
    var choix = {};
    var cartes = Array.prototype.slice.call(liste.children);
    var compte = zone.querySelector('[data-annales-compte]');
    var vide = document.querySelector('[data-annales-vide]');
    function appliquer() {
      var n = 0;
      cartes.forEach(function (li) {
        var garde = Object.keys(choix).every(function (cle) {
          return !choix[cle] || li.getAttribute('data-' + cle) === choix[cle];
        });
        li.hidden = !garde;
        if (garde) n += 1;
      });
      if (compte) compte.textContent = n + (n > 1 ? ' sujets' : ' sujet');
      if (vide) vide.hidden = n > 0;
    }
    zone.addEventListener('click', function (e) {
      var bouton = e.target.closest('button[data-af]');
      if (!bouton) return;
      var cle = bouton.getAttribute('data-af');
      choix[cle] = bouton.getAttribute('data-valeur');
      zone.querySelectorAll('button[data-af="' + cle + '"]').forEach(function (b) {
        b.setAttribute('aria-pressed', b === bouton ? 'true' : 'false');
      });
      appliquer();
    });
    zone.hidden = false;
    appliquer();
  }

  // Index des annales (10/12/2026) : une rangée de cartes par filière, qui défile à l'horizontale (pavé tactile,
  // molette horizontale, Maj + molette, glissé au doigt : défilement natif). Les flèches, ajoutées par ce script,
  // avancent d'une largeur visible et s'éteignent aux extrémités. Sans script : la rangée défile quand même.
  function carrousels() {
    document.querySelectorAll('[data-carrousel]').forEach(function (zone) {
      var piste = zone.querySelector('[data-carrousel-piste]');
      var avant = zone.querySelector('[data-carrousel-precedent]');
      var apres = zone.querySelector('[data-carrousel-suivant]');
      if (!piste || !avant || !apres) return;
      function etat() {
        var reste = piste.scrollWidth - piste.clientWidth;
        var deborde = reste > 2;
        avant.hidden = !deborde;
        apres.hidden = !deborde;
        avant.disabled = piste.scrollLeft <= 2;
        apres.disabled = piste.scrollLeft >= reste - 2;
      }
      function aller(sens) {
        piste.scrollBy({ left: sens * Math.max(piste.clientWidth * 0.9, 200), behavior: 'smooth' });
      }
      avant.addEventListener('click', function () { aller(-1); });
      apres.addEventListener('click', function () { aller(1); });
      piste.addEventListener('scroll', etat, { passive: true });
      window.addEventListener('resize', etat);
      etat();
      defilementAuto(piste, rang++);
    });
  }

  // Défilement automatique lent (11/12/2026, pour inciter à parcourir) : une carte toutes les 4 s, retour au début
  // en fin de rangée. Seulement quand la rangée est à l'écran et l'onglet visible ; pause au survol et au focus ;
  // arrêt définitif dès que le visiteur fait défiler lui-même (doigt, molette, flèche). Jamais en mouvement réduit
  // ni en mode projection. Les rangées démarrent en décalé.
  var rang = 0;
  function defilementAuto(piste, n) {
    var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calme || html.getAttribute('data-mode') === 'projection' || !window.IntersectionObserver) return;
    var visible = false;
    var survol = false;
    var arrete = false;
    new IntersectionObserver(function (entrees) { visible = entrees[0].isIntersecting; }, { threshold: 0.5 }).observe(piste);
    piste.addEventListener('mouseenter', function () { survol = true; });
    piste.addEventListener('mouseleave', function () { survol = false; });
    piste.addEventListener('focusin', function () { survol = true; });
    piste.addEventListener('focusout', function () { survol = false; });
    ['touchstart', 'wheel', 'pointerdown'].forEach(function (type) {
      piste.addEventListener(type, function () { arrete = true; }, { passive: true });
    });
    var rangee = piste.parentNode;
    if (rangee) rangee.addEventListener('click', function (e) { if (e.target.closest('.rangee-fleche')) arrete = true; });
    setTimeout(function () {
      var minuterie = setInterval(function () {
        if (arrete) { clearInterval(minuterie); return; }
        if (!visible || survol || document.hidden) return;
        var max = piste.scrollWidth - piste.clientWidth - 2;
        if (max <= 0) return;
        var carte = piste.firstElementChild;
        var pas = carte ? carte.getBoundingClientRect().width + parseFloat(getComputedStyle(piste).columnGap || 0) : piste.clientWidth / 4;
        if (piste.scrollLeft >= max) piste.scrollTo({ left: 0, behavior: 'smooth' });
        else piste.scrollBy({ left: pas, behavior: 'smooth' });
      }, 4000);
    }, 1500 + n * 900);
  }

  function demarrer() {
    titreEvolutif();
    rangees();
    catalogue();
    annalesFiltres();
    carrousels();
    projection();
    theme();
    mesureAudience();
    signaler();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer);
  else demarrer();
}());
