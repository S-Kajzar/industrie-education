# Lot 1f — Publication à l'abri des tests instables

À coller dans une session Claude Code ouverte sur le dépôt `S-Kajzar/industrie-education`. Lot court, à faire avant le
lot 2.

Tu travailles sur le dépôt `industrie-education`, après le lot 1e (pull request n° 9). Lis d'abord en entier, car ils
font foi :

- `CLAUDE.md`, `TRAME.md` (§ 7, 9) ;
- `NOTE-DE-LIVRAISON.md` du lot 1e ;
- `.github/workflows/publier.yml`, `playwright.config.js` ;
- `tests/depot-local.js`, `tests/bandeau.spec.js`, `tests/admin.spec.js`.

Copie ensuite ce prompt dans `prompts/LOT-1F.md`.

## Ce qui s'est passé

Le 29/11 à 14:17 (heure GitHub), l'exécution n° 20 de « Publier le site » a échoué : un simple enregistrement de fiche
depuis `/admin/` n'a pas été mis en ligne. Le contenu n'y était pour rien :

- le commit ne changeait que `"statut": "brouillon"` en `"relu"` dans `annales/test-taille-3mo.json` ;
- l'exécution n° 19, sur le même contenu 16 secondes plus tôt, était verte.

L'échec venait d'un test du back-office : `tests/bandeau.spec.js:191` (« Valider la nouvelle version »), avec l'erreur
`NotReadableError` dans `lireDepotLocal`. La fiche était lue dans le système de fichiers privé du navigateur (OPFS)
juste après « Entrée enregistrée. », alors que Sveltia n'avait sans doute pas fini d'écrire. C'est une concurrence
d'accès dans le test, pas un défaut du site.

Trois problèmes en découlent :

1. Un test instable bloque une publication de contenu.
2. Chaque enregistrement fait dans `/admin/` relance tous les tests, y compris ceux du code du back-office, qui ne
   peuvent pas changer avec un contenu. C'est plus lent et plus fragile.
3. Les tests du back-office copient le contenu réel du dépôt (médias compris, jusqu'à 3 Mo par fichier) dans le
   navigateur (`fichiersDuDepot`). Ils dépendent ainsi du contenu, contrairement à la règle du lot 1e.

**Objectif.** Un enregistrement de contenu n'est plus jamais bloqué par un test qui ne porte pas sur ce contenu, et la
publication est plus rapide. Les tests du code restent complets, mais tournent là où le code change.

Propose-moi d'abord un plan court. Réalise-le ensuite étape par étape, tests à l'appui.

## À livrer

### 1. Corriger le test fautif et ses semblables

- `lireDepotLocal` (et toute lecture de l'OPFS après un enregistrement) attend que le fichier soit lisible et à jour :
  nouvelles tentatives sur `NotReadableError`, jusqu'à 5 secondes, avec un message clair en cas d'échec.
- Dans `admin.spec.js` et `bandeau.spec.js`, chaque lecture qui suit un enregistrement passe par une attente explicite
  (`expect.poll` ou équivalent). Plus aucune lecture immédiate.
- Lance chaque test du back-office 20 fois de suite (`--repeat-each=20`) et donne le résultat dans la note.

### 2. Tests du back-office sur un dépôt d'essai

- `fichiersDuDepot` ne copie plus le contenu réel. Les tests de l'interface de `/admin/` travaillent sur un dépôt
  d'essai figé (`tests/donnees/depot-admin/` ou équivalent) : quelques fiches de chaque rubrique et des médias de
  quelques kilo-octets.
- La vérification « chaque fiche réelle est conforme au back-office » devient un test sans navigateur : comparaison
  des fichiers de données réels avec `admin/config.yml`. Elle tombe dans la suite « code » (§ 3) : un écart de contenu
  y est signalé dans le résumé de publication, sans arrêter la publication.

### 3. Deux suites de tests

Suite « publication », lancée à chaque poussée sur `main` par `Publier le site` :

- seulement les tests qui vérifient le site construit : pages, liens, requêtes vers des tiers, poids, indexation,
  enveloppe des annales, annale publiée à 20/20, catalogue, contenus, mobile, contenus repris, titre, projection,
  mesure d'audience ;
- tout ce qui ne dépend que du code (interface de `/admin/`, bandeau, import, construction sur données d'essai…) en
  est exclu ;
- marque les tests par projet Playwright ou par étiquette (`@code`), et justifie le classement test par test dans la
  note.

Suite « code » (`npm test`, complète), dans un nouveau workflow « Vérifier le code » :

- sur chaque pull request vers `main` ;
- sur une poussée vers `main` qui touche au code : `admin/`, `outils/`, `gabarits/`, `statique/`, `tests/`,
  `production/`, `package.json`, `package-lock.json`, `playwright.config.js`, `requirements.txt`, `.github/`.

Ce workflow ne publie rien et n'empêche pas la publication. Un échec y apparaît comme une coche rouge sur la pull
request ou le commit, et dans l'alerte e-mail.

**Garde-fou.** Une poussée sur `main` qui touche au code lance aussi la suite complète avant la mise en ligne, comme
aujourd'hui. Un code cassé ne part jamais en ligne.

### 4. Nouvelle tentative en intégration continue

- `retries: 1` quand `CI` est défini ; aucune nouvelle tentative en local.
- Un test réussi à la seconde tentative est instable. Il ne bloque pas, mais il est listé dans le résumé de
  publication (« Tests instables : … ») et compté dans le bandeau de `/admin/` parmi les « autres points ».

### 5. Message d'échec utile

Si la publication s'arrête sur un test, le résumé et le bandeau de `/admin/` l'expliquent en français :

- le nom du test ;
- la catégorie : code, et non contenu ;
- la première action : relancer l'exécution (bouton « Re-run failed jobs » de l'onglet Actions) ;
- la seconde, si l'échec se répète : transmettre le résumé à une session Claude Code.

Ajoute ce cas au guide (`GUIDE-BACK-OFFICE.md`, « En cas de problème »).

### 6. Durée

Mesure la durée de « Construire et tester » avant et après, pour un enregistrement de contenu seul : temps de la
chaîne et des tests. Donne-la dans la note. Cible : au moins 30 % de moins.

### 7. Documentation

- `CLAUDE.md` :
  - commandes : suite complète, suite « publication » ;
  - checklist : chaque nouveau test est classé « publication » ou « code ».
- TRAME § 7 : ligne « 1f ».
- `NOTE-DE-LIVRAISON.md` du lot 1f (fait, testé, écarts), avec en annexe les écarts encore ouverts du lot 1e.

## Tests à ajouter ou adapter

- Les tests corrigés du § 1, répétés 20 fois sans échec.
- Un test qui vérifie le classement : chaque fichier `*.spec.js` appartient à une suite et une seule, et la suite
  « publication » ne contient aucun test du dossier ou de la configuration de `/admin/`.
- Conformité des données réelles au back-office, sans navigateur (§ 2).
- Workflows :
  - `Publier le site` lance la suite « publication » sur un commit de contenu seul, et la suite complète sur un commit
    de code ;
  - `Vérifier le code` se déclenche sur une pull request ;
  - vérifie-le par une lecture des fichiers YAML dans un test, ou explique comment tu l'as contrôlé.

## Hors périmètre

- Le gabarit d'exercice et la protection des réponses (lot 2).
- Toute modification du site public, des données ou du back-office, hors tests et workflows.
- Toute nouvelle dépendance non justifiée dans la note.

## Fin de session

`npm test` est vert, la note de livraison est à jour et la pull request est ouverte. Ensuite, arrête-toi.
