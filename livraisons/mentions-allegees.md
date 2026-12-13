# Lot « mentions-allegees » (13/12/2026)

## Fait
- Mentions légales : les blocs « Propriété intellectuelle » et « Sources et licences » sont retirés (demande de
  Sébastien). Ils sont remplacés par une seule ligne discrète en bas de page (classe `service-note`, petit corps,
  couleur `--encre-2`) : « © industrie.education, tous droits réservés, usage libre en classe. Chaque annale cite au
  bas de sa page son sujet d’origine et sa licence. »
- L'ancre `#sources-et-licences` est gardée sur cette ligne : la redirection `/credits/` y pointe toujours.

## Conservé, et pourquoi
- La ligne de crédit au bas de chaque annale (`.enveloppe-fiche-credit`) : attribution exigée par CC BY-NC-SA et
  Licence Ouverte. Inchangée.
- Les crédits d'images dans les fiches, les fichiers de licence servis (_/polices/OFL.txt, _/lib/LICENCE-qrcode.txt,
  _/atelier/LICENSE-inkworks, MIT). Inchangés.
- « Tous droits réservés, usage libre en classe » : décision du 10/12/2026 (crainte de copie du site), réduite à
  quelques mots.

## Testé
- `tests/images-annales.spec.js` et `tests/coherence.spec.js` (tests des mentions) adaptés et verts.

## Écarts
- Aucun.
