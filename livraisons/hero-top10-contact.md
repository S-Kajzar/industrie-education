# Lot « hero-top10-contact » (18/12/2026)

Demande de Sébastien du 18/12/2026.

## Fait
- **Titres du hero** (`site.json` → `accroches_accueil.journee`) : « Qu’est-ce qu’on révise aujourd’hui ? » devient
  « Que révise-t-on aujourd’hui ? » ; « Qu’est-ce qui vous intrigue ? » devient « Quel mécanisme vous intrigue ? ». Retouches du 18/12 : « Quel système on décortique ? », « Prêt à analyser un système ? », « On regarde comment ça fonctionne » (sans variante « marche »).
  Les autres titres sont inchangés. (La question de FAQ « Qu’est-ce que industrie.education ? » n’est pas un titre du hero.)
- **Chiffres du Top 10** (`commun.css`, `.carte-rang`) : police `--f-affiche` (Barlow Condensed servie par le site) au
  lieu de `--f-titre`, qui prend Bahnschrift sous Windows. Le 4 et le 6 de Bahnschrift sont faits de contours qui se
  chevauchent : le détourage en dessinait les traits intérieurs (traits croisés du 4, forme parasite dans le 6).
  Par sécurité, le trait est peint sous le remplissage (`paint-order: stroke fill`) et doublé (6 px, dont 3 visibles).
- **Page Contact** : sans service de signalement (cas actuel), seulement l’adresse de contact en lien `mailto:` ;
  plus de formulaire ni de rubrique « Vos données ». Le formulaire et sa rubrique reviennent d’eux-mêmes si
  `site.json` → `signalement` est renseigné. Description de la page ajustée.

## Testé
- Nouveau test (`tests/signalement.spec.js`, suite « code ») : page Contact sans service = ni formulaire, ni « Vos
  données », un lien vers l’adresse.
- `npm test` : 1 857 tests verts, 4 ignorés ; `npm run test:critere` vert (la page Contact garde un texte suffisant sans adresse renseignée).

## À faire par Sébastien
- Vérifier le Top 10 sous Windows (là où le défaut se voyait).

## Écarts
- Le bouton « Signaler / commenter » en bas de chaque ressource ouvre toujours la messagerie (courriel prérempli) :
  hors du périmètre demandé (page Contact seule).
