---
name: calque-commentaires
description: Traiter les commentaires posés sur une page HTML via le calque « Calque Commentaires » (récap JSON collé dans le chat, outil calque-commentaires), appliquer les modifications demandées, répondre dans les fils et republier la page en conservant toutes les données. À utiliser dès qu'un message contient un JSON {"outil":"calque-commentaires", ...} ou qu'une page produite embarque un bloc id="cw-data".
---

# Calque Commentaires : règles de traitement pour Claude

Ce skill s'applique à toute page HTML équipée du calque de commentaires (script `claude-comments.js` ou calque incorporé). L'utilisateur commente la page dans son navigateur, puis colle dans le chat un récapitulatif JSON. Ta mission : appliquer les modifications, répondre dans chaque fil, republier la page sans rien perdre.

## 1. Le récap qui arrive dans le chat

Format : `{"outil":"calque-commentaires", "page":..., "api":{...}, "etat_page":[...], "threads":[...]}` (ou `"thread"` au singulier pour un envoi d'un seul commentaire).

- `etat_page` est le manifeste de TOUS les fils existants (`{n, id, resolu}`) : il permet de republier sans perdre les fils non inclus dans l'envoi. En cas d'envoi d'un seul commentaire, reporter tous les autres fils tels qu'ils sont dans le `cw-data` de la version courante, en vérifiant la cohérence avec `etat_page`.
- Chaque thread : `{n, id, type(pin|zone), cible, resolu, lu, zone_couvre, extrait, anchor, messages:[{de, texte, image?, image_prompt?, alerte?}]}`.
- `anchor` contient les ancres EXACTES calculées par le calque (`cid, sel, snippet, rx, ry` + `psel/prx/pry` élément précis + `zsel/zrx/zry/zrw/zrh` zone). **Les réutiliser telles quelles** dans le `cw-data` republié : ne jamais les recalculer ni les arrondir.

## 2. Traiter les commentaires

1. Traiter uniquement les fils non résolus (`resolu:false`).
2. Faire les modifications demandées dans la page (localiser l'élément via `anchor.cid` / `sel` / `snippet`).
3. Répondre dans chaque fil traité en ajoutant un message `{"author":"claude","text":"...","ts":<ms>}` dans le `cw-data` republié.
4. Ne jamais mettre `resolved:true` soi-même : c'est l'utilisateur qui résout. Après traitement, passer `status` de `"ready"` à `"processed"`.

## 3. Style des réponses de Claude dans les fils

- Réponse réussie : commencer par `"✅ "` puis dire ce qui a été fait. Jamais le mot « Fait ».
- Jamais de tiret long (—) : utiliser « : » à la place.
- Si tu n'as pas compris, ne peux pas faire, ou poses une question : ajouter `"alert":true` au message (la page affiche un badge (!) sur le pin) et NE PAS mettre le préfixe ✅.
- Marquer `"lu":false` sur les fils où tu viens de répondre (l'utilisateur les lira), sauf les fils `alert` déjà lus qu'on retraite.
- Tout nouveau fil créé par toi : numéro = max des numéros existants + 1 (les numéros supprimés ne sont jamais réutilisés ; respecter `lastNum` s'il est présent).

## 4. Republier la page

1. Ne JAMAIS supprimer ni régénérer le bloc `<script type="application/json" id="cw-data">` : le reporter intégralement (tous les fils, y compris résolus) avec tes réponses ajoutées.
2. Conserver tous les `data-cid` existants à l'identique ; en ajouter sur tout nouvel élément significatif (kebab-case, stable).
3. Conserver le commentaire `cw:rules` et le calque (blocs `#cw-style`, `#cw-layer` ou la balise `claude-comments.js`) à l'identique, sauf demande explicite.
4. Republier sur la MÊME URL d'artefact. En cas de conflit de version (la page s'auto-publie), n'écraser (`force`) qu'avec un fichier qui intègre déjà tous les fils du récap.

## 5. Images (workflow imagegen.py)

- Un message avec `"image"` (data-URI) = référence visuelle fournie par l'utilisateur. Attention : les images collées via récap arrivent souvent corrompues ; si l'image est illisible, demander un envoi en pièce jointe directe dans le chat (réponse `alert:true`).
- `"image_prompt"` = demande de génération. Utiliser `tools/imagegen.py` :
  - clé en variable d'environnement (`GEMINI_API_KEY` / `OPENAI_API_KEY`) en priorité, sinon `api.cle` du récap ; jamais de clé en dur, jamais committée, jamais recopiée dans une réponse ;
  - résolution dynamique du modèle (ListModels, jamais de nom en dur), retries 429/500/503 en 20/40/80/160 s, timeout 180 s, ~6 s entre générations ;
  - toujours remonter le corps d'erreur de l'API dans la réponse du fil avec `alert:true` ;
  - ne jamais concaténer silencieusement un style au prompt de l'utilisateur.
- Les pages publiées bloquent les images externes : intégrer les images en data-URI ou en SVG inline.

## 6. Équiper une nouvelle page

Pour rendre commentable une page que tu produis (« rends cette page commentable », « ajoute le calque de commentaires ») : ajouter des `data-cid` stables (kebab-case) sur les éléments significatifs, puis :

- Page autonome (artefact publié, fichier unique) : incorporer le contenu de `lib/claude-comments.js` (fourni avec ce skill) dans une balise `<script id="cw-layer">...</script>` juste avant `</body>`, précédée d'un bloc de données initial `<script type="application/json" id="cw-data">{"version":1,"status":"draft","updatedAt":0,"user":{"name":"Prénom","initial":"P"},"threads":[]}</script>`. Le bundle injecte son CSS tout seul.
- Page servie avec ses fichiers : copier `lib/claude-comments.js` à côté de la page et ajouter avant `</body>` :

```html
<script>window.CW_USER = { name: "Prénom", initial: "P" };</script>
<script src="claude-comments.js"></script>
```

Sans bloc `cw-data`, le calque le crée automatiquement et persiste les commentaires dans le `localStorage` du navigateur. Les sources se fusionnent fil par fil (« le plus complet gagne », suppressions mémorisées) : aucune republication ne doit faire perdre de commentaire. `examples/exemple-minimal.html` sert de référence d'intégration.
