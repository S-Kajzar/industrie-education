# Lot « Référencement par les IA » (12/12/2026)

Validé par Sébastien le 12/12/2026.

## Fait

- **robots.txt** (site indexable) : GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, PerplexityBot et
  Google-Extended nommés dans le même groupe que `*` : tout autorisé sauf `/admin/`.
- **Questions fréquentes** en bas de l'accueil, de /annales/, des pages de filière (avec annales) et des pages par
  session : 2 à 4 questions courtes, tirées des données du site (nombres, titres, filières), visibles et reprises en
  `FAQPage` dans le JSON-LD. Méthodes `faq_*` (outils/construire.py), macro `bloc_faq` (_composants.html).
- **llms.txt** à la racine : présentation, annales (filières et chaque sujet), thèmes, mentions légales, sitemap.
- Description des pages par session : « Sujets d'examen » au lieu de « Sujets du bac » (le BTS n'est pas un bac).

## Testé

- `npm test` : 1 131 tests verts. Test « indexable » complété (robots IA, llms.txt, FAQPage). `npm run test:critere` vert.

## Écarts

- Google n'affiche plus les résultats enrichis FAQ que pour des sites officiels (gouvernement, santé) : le balisage
  sert ici surtout aux assistants IA et à Bing.
- Bloc placé en bas de page plutôt qu'en tête, pour ne pas déplacer le bandeau ni dégrader le LCP de l'accueil.
