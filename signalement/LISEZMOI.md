# Signaler une erreur : mise en place (lot 3s)

Chaîne complète, gratuite :

1. Un visiteur ouvre « Signaler / commenter » en bas d'une ressource, ou la page Contact. Il choisit un motif
   (erreur, commentaire sur un sujet, besoin, partenariat, autre), dit s'il veut qui il est (élève, enseignant,
   entreprise), choisit le sujet pour une erreur ou un commentaire, écrit son message. Ni nom, ni e-mail, ni cookie ;
   pour une réponse, il écrit à contact@industrie.education.
2. Le **service de signalement** (`worker.mjs`, Cloudflare Worker, offre gratuite : 100 000 requêtes par jour) crée
   une issue étiquetée **à trier** et par motif dans le dépôt privé `S-Kajzar/industrie-education-tickets`. Il ne lit ni ne
   transmet l'adresse IP ; aucun journal n'est gardé chez Cloudflare.
3. Sébastien lit le ticket (GitHub l'en avertit par e-mail). Besoin, partenariat, autre : il le traite, puis le ferme.
   Erreur ou commentaire : Faux ou inutile : il le ferme. Juste : il ajoute si besoin une précision en commentaire,
   puis pose l'étiquette **validé**.
4. L'Action « Corriger un ticket validé » du dépôt des tickets lance Claude Code (abonnement Claude), qui corrige le
   contenu visé et ouvre **une pull request** sur le site. « Vérifier le code » y lance les tests. Sébastien relit et
   fusionne : le site est publié comme d'habitude. Si Claude ne confirme pas le problème, il l'explique en
   commentaire du ticket (étiquette **sans modification**).
5. Chaque mois, le texte des tickets fermés depuis plus de 180 jours est effacé (Action « Effacer les tickets
   anciens »).

Tant que `site.json` → `signalement` est vide, le même formulaire prépare un courriel prérempli vers l'adresse de
contact (`site.json` → `contact`).

## À faire une fois (environ 45 minutes)

### 0. Dépôt des tickets (3 min)

github.com → New repository : nom `industrie-education-tickets`, **Private**, sans README. Puis y verser le contenu
de `signalement/depot-tickets/` (les deux workflows de `.github/workflows/` et le README), et créer les étiquettes
`à trier`, `validé`, `en cours`, `pr ouverte`, `sans modification`, `erreur`, `commentaire`, `besoin`, `partenariat`, `autre`
(Issues → Labels). Claude peut faire ce versement et les étiquettes dès que le dépôt existe.

### 1. Jeton de Claude Code (5 min)

Sur ton ordinateur, dans un terminal : `claude setup-token`. Valide dans le navigateur, copie le jeton affiché.
Il est valable **un an** : note la date de renouvellement.

Dépôt `industrie-education-tickets` → Settings → Secrets and variables → Actions → New repository secret :
nom `CLAUDE_CODE_OAUTH_TOKEN`, valeur le jeton.

### 2. Jeton GitHub pour ouvrir les pull requests (5 min)

GitHub → Settings → Developer settings → Fine-grained tokens → Generate new token :
- nom : `tickets-vers-site` ; expiration : 1 an ;
- Repository access : **Only select repositories** → `industrie-education` ;
- Permissions : **Contents** en lecture et écriture, **Pull requests** en lecture et écriture.

Secret du dépôt `industrie-education-tickets` : nom `SITE_TOKEN`.

### 3. Jeton GitHub pour créer les tickets (5 min)

Même écran, nouveau jeton :
- nom : `signalement-worker` ; expiration : 1 an ;
- Repository access : **Only select repositories** → `industrie-education-tickets` ;
- Permissions : **Issues** en lecture et écriture (rien d'autre).

Ne l'enregistre pas sur GitHub : il sert à l'étape 4.

### 4. Service de signalement sur Cloudflare (20 min)

1. Crée un compte gratuit sur dash.cloudflare.com (le même servira pour Cloudflare Pages plus tard).
2. Dans ce dossier, sur ton ordinateur :
   ```sh
   cd signalement
   npx wrangler login
   npx wrangler kv namespace create COMPTEUR      # plafond de 50 tickets par jour
   ```
   Recopie l'identifiant affiché dans `wrangler.toml` (bloc `[[kv_namespaces]]`, à décommenter).
3. ```sh
   npx wrangler secret put GITHUB_TOKEN           # colle le jeton de l'étape 3
   npx wrangler deploy
   ```
   L'adresse du service s'affiche, du type `https://industrie-education-signalement.<compte>.workers.dev`.

### 5. Brancher le site (2 min)

`/admin/` → Réglages du site → **Adresse du service de signalement** : colle l'adresse de l'étape 4 (avec un `/`
final), enregistre. À la publication, le formulaire apparaît sous chaque contenu et dans À propos.

### 6. Essai (5 min)

Envoie un signalement depuis une page du site : il doit apparaître dans les issues du dépôt des tickets, étiqueté
**à trier**. Pose **validé** : l'onglet Actions montre la correction, puis un commentaire donne le lien de la PR.

## Coûts et limites

- Cloudflare Workers et KV : gratuits dans ces volumes (100 000 requêtes et 1 000 écritures KV par jour).
- GitHub Actions : le dépôt des tickets est privé, donc chaque correction consomme des minutes du quota gratuit
  (2 000 par mois sur un compte gratuit ; une correction prend environ 5 à 10 minutes).
- Claude Code : chaque correction consomme ton quota d'abonnement Claude.
- Trois jetons à renouveler chaque année (Claude, `SITE_TOKEN`, `GITHUB_TOKEN` du service).

## Sécurité

- Le texte d'un ticket est écrit par n'importe qui. Il arrive dans l'issue dans un bloc de code (ni lien, ni
  mention actifs) et Claude reçoit la consigne de le traiter comme une donnée, jamais comme un ordre.
- Seule l'étiquette **validé** posée par le propriétaire du dépôt lance une correction.
- Claude n'a ni jeton GitHub ni accès web ; ses outils se limitent à lire, modifier et construire. La PR n'est
  ouverte que si seuls `contenus/` et `annales/` ont changé. Rien n'est publié sans ta fusion.
- Spam : champ piège, longueurs bornées, origine de la page vérifiée, 50 tickets par jour au plus. Si le spam
  dépasse ce que le tri permet, on ajoutera Cloudflare Turnstile (gratuit, mais c'est un script tiers sur des pages
  vues par des mineurs : à décider à ce moment-là).

## Plus tard (bascule sur Cloudflare Pages)

Le service pourra être servi sous le domaine du site (route `industrie.education/signaler`), ce qui supprime la
seule requête vers un autre hôte. Changer alors l'adresse dans `/admin/` et `ORIGINES` dans `wrangler.toml`.
