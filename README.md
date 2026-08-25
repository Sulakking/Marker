# Calque Commentaires — commentaires « à la Figma » pour pages HTML produites par Claude

Un calque de commentaires embarquable sur **n'importe quelle page HTML**, pensé pour la boucle de revue avec Claude : on épingle des remarques (pins) ou on sélectionne des zones directement sur la page, on copie un récapitulatif JSON dans la conversation Claude, Claude applique les modifications, répond dans chaque fil et republie la page. Commentaires, réponses et statuts sont conservés d'une version à l'autre.

## Utiliser comme skill Claude

Ce dépôt EST un skill Claude : le fichier [`SKILL.md`](SKILL.md) à la racine contient toutes les règles qu'une session Claude doit suivre (équiper une page, traiter un récap de commentaires, répondre dans les fils, republier sans rien perdre), et le reste du dépôt (`lib/`, `tools/`) lui sert de ressources.

Pour l'installer : ajouter le skill dans Claude (fichier `.skill` fourni dans les releases, ou le dossier du dépôt selon votre client), puis demander par exemple « rends cette page commentable » ou coller un récap `{"outil":"calque-commentaires", ...}` : le skill se déclenche tout seul.

## Intégration manuelle en 1 balise

Sans passer par le skill, ajouter juste avant `</body>` :

```html
<script>window.CW_USER = { name: "Prénom", initial: "P" };</script>
<script src="claude-comments.js"></script>
```

C'est tout. Le calque fonctionne sur toute page HTML :

- si la page ne contient pas de bloc de données, il est créé automatiquement et les commentaires sont conservés dans le `localStorage` du navigateur (clé `cw-store:<pathname>`) ;
- si la page embarque un bloc `<script type="application/json" id="cw-data">` (cas des pages republiées par Claude), les sources sont fusionnées fil par fil (« le plus complet gagne », suppressions mémorisées) : aucune source ne fait perdre de commentaire.

Voir `examples/exemple-minimal.html` pour une page vierge instrumentée. Pour de meilleurs ancrages, donner aux éléments significatifs de la page un attribut `data-cid` stable en kebab-case (`data-cid="hero-title"`). Sans `data-cid`, le calque retombe sur des sélecteurs CSS calculés : ça marche, mais c'est moins robuste aux refontes.

## Ce que fait le calque

La barre en bas de page permet d'activer le mode commentaire (`C`), d'ouvrir le panneau des commentaires (3 onglets : Résolus / Non résolus / En alertes, tri par numéro ou par date), de copier le récap pour Claude et d'accéder aux options (masquer l'interface, marquer les résolus en lus, clés API pour la génération d'images).

En mode commentaire : un clic pose un pin, un glisser sélectionne une zone. Chaque fil a un numéro (« Commentaire n° X », jamais réutilisé), des réponses, l'édition de ses propres messages, résoudre / rouvrir. Interface sombre par défaut, commutable (menu ⋯ → Passer en light mode). Les fonctions d'IA (pièce jointe image, commandes `/img` `/image` `/image_prompt`, clés API, génération d'images) sont présentes dans le code mais désactivées pour l'instant : les entrées correspondantes affichent « coming soon » (drapeau `AI_ON` dans le moteur). Les réponses de Claude apparaissent en orange avec son logo ; un badge `(!)` signale les fils où Claude a rencontré un problème, un badge orange sur la barre compte les réponses de Claude non lues.

Les ancres survivent aux redimensionnements (position relative à l'élément exact cliqué + au plus petit élément englobant) et aux contenus repliés (accordéons, onglets : le calque sait les rouvrir pour montrer un pin).

## Boucle de travail avec Claude

1. Commenter la page (pins / zones), puis cliquer **Copier dans Claude** : un récap JSON `{outil:"calque-commentaires", ...}` part dans le presse-papier.
2. Coller le récap dans la conversation Claude qui a produit la page.
3. Claude applique les modifications, répond dans chaque fil (préfixe `✅ `, ou `alert:true` en cas de problème) et republie la même page en reportant tout le bloc `cw-data`.
4. Recharger la page : les réponses sont là, les fils traités passent en « lus » quand on les consulte.

## Arborescence

```
SKILL.md                      le skill : règles pour les sessions Claude
lib/claude-comments.js        bundle prêt à l'emploi (CSS + moteur, aucune dépendance)
src/style.css, src/layer.js   sources
tools/build.py                assemble lib/ depuis src/  (python3 tools/build.py)
tools/imagegen.py             génération d'images Gemini / OpenAI (stdlib uniquement)
examples/exemple-minimal.html intégration minimale sur page vierge
assets/pins/*.svg             pictos officiels des pins
```

## Génération d'images (`tools/imagegen.py`)

```
python3 tools/imagegen.py --provider gemini --prompt "..." [--size 16:9] [--count N]
python3 tools/imagegen.py --provider gemini --validate
```

Clé : `--key` sinon variable d'environnement `GEMINI_API_KEY` / `OPENAI_API_KEY`. **Jamais de clé en dur, jamais committée.** Résolution dynamique du modèle (ListModels), retries progressifs sur 429/500/503, corps d'erreur toujours remonté.

## Notes

- Aucune dépendance, aucun framework : un seul fichier JS, compatible pages publiées comme artefacts Claude (auto-publication `claude.use("artifact")`) et pages statiques classiques.
- Le calque n'introduit aucun `z-index` global : les pins passent sous les en-têtes sticky de la page en mode normal, et au-dessus de tout en mode commentaire.
- `Échap` ferme tout (menus, fils, brouillons) ; `C` réaffiche l'interface masquée.
