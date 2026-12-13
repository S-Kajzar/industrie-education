/* industrie.education — contact.js (lot 3s ; page Contact et bouton « Signaler / commenter », 13/12/2026)
   Chargé seulement par les pages qui portent le formulaire de contact (_enveloppe.formulaire_contact).
   Motif : la partie « Sujet » ne s'affiche que pour une erreur ou un commentaire, le renvoi vers l'adresse de contact
   que pour une demande qui attend une réponse. Envoi : au service de signalement sans quitter la page (réponse JSON),
   ou, sans service (data-courriel), courriel prérempli vers l'adresse de contact. Aucune requête au chargement : le
   seul envoi part au clic sur « Envoyer ». Sans ce script : tout reste affiché, envoi classique.
   Les boutons [data-ie-signaler] des fichiers du gabarit de conversion ouvrent le formulaire de l'enveloppe ; hors du
   site, ils restent masqués. */
(function () {
  'use strict';

  function tous(selecteur, racine) {
    return Array.prototype.slice.call((racine || document).querySelectorAll(selecteur));
  }

  function signaler() {
    tous('form[data-signaler]').forEach(function (formulaire) {
      var etat = formulaire.querySelector('.signaler-etat');
      var bouton = formulaire.querySelector('button[type="submit"]');
      var motif = formulaire.querySelector('[data-motif]');
      var sujet = formulaire.querySelector('[data-si-sujet]');
      var reponse = formulaire.querySelector('[data-si-reponse]');
      var courriel = formulaire.getAttribute('data-courriel');
      function annoncer(texte, erreur) {
        etat.textContent = texte;
        if (erreur) etat.setAttribute('data-erreur', ''); else etat.removeAttribute('data-erreur');
      }
      function libelle(champ) {
        var option = champ && champ.options[champ.selectedIndex];
        return option ? option.textContent.trim() : '';
      }
      function selonMotif() {
        var option = motif.options[motif.selectedIndex];
        if (sujet) sujet.hidden = !option.hasAttribute('data-sujet');
        if (reponse) {
          reponse.hidden = !option.hasAttribute('data-reponse');
          var lien = reponse.querySelector('[data-courriel-lien]');
          if (lien) lien.href = 'mailto:' + lien.textContent.trim() + '?subject=' + encodeURIComponent(libelle(motif));
        }
      }
      if (motif) {
        motif.addEventListener('change', selonMotif);
        selonMotif();
      }
      formulaire.addEventListener('submit', function (evenement) {
        if (courriel) {
          evenement.preventDefault();
          var donnees = new FormData(formulaire);
          var avecSujet = sujet && !sujet.hidden;
          var titre = donnees.get('titre') || libelle(formulaire.querySelector('select[name="contenu"]'));
          var objet = libelle(motif) + (avecSujet && titre ? ' : ' + titre : '');
          var corps = [
            'Motif : ' + libelle(motif),
            donnees.get('profil') ? 'Je suis : ' + libelle(formulaire.querySelector('[name="profil"]')) : '',
            avecSujet ? 'Sujet : ' + titre : '',
            avecSujet && donnees.get('endroit') ? 'Question ou exercice : ' + donnees.get('endroit') : '',
            'Page : ' + donnees.get('page'),
            '',
            donnees.get('message') || '',
          ].filter(function (ligne, i) { return ligne || i === 5; }).join('\n');
          window.location.href = 'mailto:' + courriel + '?subject=' + encodeURIComponent(objet) + '&body=' + encodeURIComponent(corps);
          annoncer('Votre messagerie s’ouvre avec le courriel prérempli. Rien ne part tant que vous ne l’envoyez pas.');
          return;
        }
        if (!window.fetch || !window.FormData) return;
        evenement.preventDefault();
        bouton.disabled = true;
        annoncer('Envoi en cours…');
        var champs = new FormData(formulaire);
        if (sujet && sujet.hidden) {
          champs.set('contenu', 'general');
          champs.delete('endroit');
          champs.delete('titre');
        }
        fetch(formulaire.action, {
          method: 'POST',
          body: new URLSearchParams(champs),
          headers: { Accept: 'application/json' },
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
        }).then(function (reponseService) {
          return reponseService.json().catch(function () { return {}; }).then(function (corps) {
            if (!reponseService.ok) throw new Error(corps.erreur || 'Envoi impossible pour le moment.');
            formulaire.reset();
            selonMotif();
            annoncer('Merci ! Votre message est bien arrivé : il sera lu avant toute suite.');
          });
        }).catch(function (erreur) {
          annoncer(erreur instanceof TypeError || !erreur || !erreur.message
            ? 'Envoi impossible pour le moment (connexion ?). Réessayez plus tard.' : erreur.message, true);
        }).then(function () {
          bouton.disabled = false;
        });
      });
    });
    var boite = document.querySelector('.contenu-signaler .signaler-boite');
    tous('[data-ie-signaler]').forEach(function (declencheur) {
      if (!boite) return;
      declencheur.hidden = false;
      declencheur.addEventListener('click', function () {
        boite.open = true;
        boite.scrollIntoView({ behavior: 'smooth', block: 'start' });
        var premier = boite.querySelector('select, textarea');
        if (premier) premier.focus({ preventScroll: true });
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', signaler);
  else signaler();
}());
