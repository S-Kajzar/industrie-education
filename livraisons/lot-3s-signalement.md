# Note de livraison — lot 3s : « Signaler une erreur » relié à un formulaire et à des tickets

_Note propre au lot, hors de `NOTE-DE-LIVRAISON.md` (fichier commun à toutes les branches, source de conflits)._

Branche `claude/signalement-tickets`, repartie de `main` (`81c79ed`). Décision de Sébastien du 10/12/2026 : formulaire
sans donnée personnelle → Cloudflare Worker gratuit → ticket dans un dépôt GitHub privé ; étiquette « validé » →
correction par Claude Code et **une pull request par ticket**. **Aucune nouvelle dépendance** du site (le service
utilise `wrangler` via `npx`, seulement sur l'ordinateur de Sébastien, au déploiement).

## Fait

- **Formulaire** (`gabarits/_enveloppe.html`, macro `formulaire_signaler`) : sous chaque contenu natif, contenu repris
  et annale, « Signaler une erreur » ouvre un formulaire replié (`<details>`) si `site.json` → `signalement` est
  renseigné. Champs : type (énoncé, correction, affichage, remarque), endroit facultatif (120 caractères), message
  (10 à 1 000), plus la page, l'identifiant et le titre du contenu en champs cachés, et un champ piège masqué. Aucun
  nom, aucune adresse électronique. Sans JavaScript : envoi classique, le service répond par une page « Merci » avec
  un lien de retour. Avec JavaScript (`statique/commun.js`) : envoi sans quitter la page, état annoncé
  (`role="status"`). Aucune requête au chargement.
- **À propos** : formulaire ouvert pour les remarques générales (contenu `general`).
- **Sans `signalement`** : comportement inchangé (courriel prérempli, ou renvoi vers À propos).
- **Réglage** : `site.json` → `signalement` (adresse https sans paramètres, contrôlée par `outils/construire.py`),
  champ « Adresse du service de signalement » dans `/admin/` → Réglages du site.
- **Mentions légales** : paragraphe sur le formulaire (données envoyées, aucun journal, dépôt privé, effacement à
  six mois) si le service est branché.
- **Service** `signalement/worker.mjs` + `wrangler.toml` : contrôle des champs, origine de la page, piège à robots,
  plafond de 50 tickets par jour (KV facultatif), message placé dans un bloc de code inerte (ni lien, ni mention),
  issue étiquetée « à trier » et par type ; IP jamais lue ; journaux Cloudflare désactivés.
- **Dépôt des tickets** (`signalement/depot-tickets/`, à verser dans `S-Kajzar/industrie-education-tickets`) :
  - `corriger.yml` : étiquette « validé » posée par le propriétaire → Claude Code (`claude -p`, jeton d'abonnement),
    outils limités à lire, modifier, construire le site ; ni jeton GitHub ni web pour Claude ; PR ouverte seulement
    si seuls `contenus/` et `annales/` ont changé ; compte rendu en commentaire du ticket.
  - `effacer.yml` : chaque mois, texte des tickets fermés depuis plus de 180 jours remplacé par « [effacé] ».
- **Documentation** : `signalement/LISEZMOI.md` (mise en place pas à pas, coûts, sécurité), `TRAME.md` (lot 3s),
  `DESIGN.md` (composant), `CLAUDE.md` (règle « public mineur » : envoi du formulaire au seul clic).

## Testé

- `tests/signalement.spec.js` (suite « code », 11 tests) : formulaire sur un site factice avec service simulé
  (champs, aucun champ personnel, aucune requête au chargement, envoi sans quitter la page, erreur affichée, À propos,
  360 px) ; service (issue créée, piège, refus, texte inerte, réponse HTML sans JavaScript, méthode refusée).
- `npm test` (suite complète, après intégration de main et du mode sombre) : **996 tests verts, 1 ignoré** (6 min 24 s). `npm run test:critere` : **vert** sur les trois
  dépôts factices.

## À faire par Sébastien

Suivre `signalement/LISEZMOI.md` (environ 45 minutes) : créer le dépôt privé des tickets, trois jetons (Claude, accès
au site, création des tickets), compte Cloudflare, `npx wrangler deploy`, puis coller l'adresse du service dans
`/admin/`.

## Écarts et points à trancher

1. **Requête vers un autre hôte** : le formulaire envoie à `*.workers.dev`, seule requête hors GoatCounter, et au seul
   clic. À la bascule sur Cloudflare Pages, le service pourra passer sous le domaine du site (`/signaler`).
2. **Contenus repris** : CLAUDE.md dit que le corps d'un contenu repris n'est pas modifié (règle de l'enveloppe). La
   consigne donnée à Claude dans `corriger.yml` autorise la correction d'une erreur dans ce corps, puisque c'est
   l'auteur qui la valide. À confirmer.
3. **Signalement par question** : un bouton dans chaque question demanderait de modifier les fichiers autonomes
   (interdit) ; le champ « Question ou exercice concerné » le remplace.
4. **Historique** : l'effacement remplace le texte, mais GitHub garde l'historique des modifications, visible du seul
   propriétaire. Pour tout effacer : « Delete issue ».
