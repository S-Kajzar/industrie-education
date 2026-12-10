# Tickets d'industrie.education (dépôt privé)

Chaque issue est un signalement envoyé depuis le site par le formulaire « Signaler une erreur » (service
`signalement/` du dépôt `industrie-education`). Le message du visiteur n'est pas vérifié.

- **à trier** : nouveau ticket. Faux ou inutile : fermer. Juste : ajouter si besoin une précision en commentaire, puis
  poser **validé**.
- **validé** (posé par le propriétaire seulement) : l'Action « Corriger un ticket validé » lance Claude Code, qui
  corrige le contenu et ouvre une pull request sur le site (**pr ouverte**), ou explique pourquoi il n'a rien
  modifié (**sans modification**).
- Après la fusion de la PR : fermer le ticket. Le texte des tickets fermés depuis plus de 180 jours est effacé chaque
  mois (Action « Effacer les tickets anciens »).

Secrets : `CLAUDE_CODE_OAUTH_TOKEN` (sortie de `claude setup-token`, un an), `SITE_TOKEN` (jeton fine-grained sur
`industrie-education` : Contents et Pull requests en écriture). Guide complet : `signalement/LISEZMOI.md` du site.
