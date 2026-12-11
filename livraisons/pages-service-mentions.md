# Pages de service et mentions légales (chantiers 5, 5.1 et 6 du 11/12/2026)

## Fait
- Pages **Enseignants**, **Partenaires** et **Crédits** retirées (gabarits, liens de l'en-tête et du pied, bloc
  « Enseignants » de l'accueil). Leurs adresses restent valables : page de correspondance noindex (CLAUDE.md, aucune
  URL publiée ne change) vers `/a-propos/#partager`, `/a-propos/#financement` et `/mentions-legales/#credits`.
- **À propos** réécrite : raison d'être (la connaissance pour tous les élèves, sans distinction ni barrière
  financière), ce que cela implique, financement (principes de l'ancienne page Partenaires : encarts signalés, sans
  ciblage ni donnée), « Partager une page en classe » (cible du bouton Projeter sans JavaScript), signaler une erreur.
- **Mentions légales** : publication par GitHub Pages, nom de domaine chez OVH SAS (OVHcloud), section « Propriété
  intellectuelle » (décision du 10/12 : droits réservés, usage libre en classe), sources et licences, et les
  **crédits** (images, annales, polices et programmes) repris de l'ancienne page : l'attribution exigée par les
  licences CC BY-NC-SA et Licence Ouverte reste publiée. Mesure d'audience GoatCounter + Umami : texte déjà présent.
- `commun.css` : sans JavaScript, la place du bouton « Mode sombre » est réservée (invisible) dans l'en-tête, pour que
  la tête garde la même hauteur quand le script le révèle (sans le lien Enseignants, elle sautait de 61 px à 360 px).

## Testé
- `npm test` : tests mis à jour (adresses des crédits, Projeter sans JavaScript, liste des pages de service ; les
  pages de correspondance sont exclues des pages « mesurées » de tests/construction.spec.js).

## À faire par Sébastien
- Renseigner dans `site.json` (ou le back-office) : éditeur (nom, adresse), directeur de la publication, contact.
  Ils restent « À compléter avant l'ouverture » et la construction les exige dès que `indexable` passe à `true`.
- Relire le texte d'À propos, en particulier l'engagement « L'accès des élèves aux ressources est et restera gratuit ».

## Écarts signalés
- Images Pixabay (hero de l'accueil) : non citées ici, aucune n'étant encore publiée. La PR de refonte de l'accueil
  ajoute la licence « pixabay » à la liste fermée ; elle ajoutera Pixabay à la phrase « Sources et licences » des
  mentions légales (les entrées détaillées des crédits sont, elles, générées à partir des fiches).
- Cette PR et la refonte de l'accueil touchent toutes deux `gabarits/base.html` et `gabarits/accueil.html` : la
  seconde fusionnée devra être rebasée (même résultat attendu : plus de lien ni de bloc Enseignants).
