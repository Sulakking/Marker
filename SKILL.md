---
name: calque-commentaires
description: Traiter les commentaires posés sur une page HTML via le calque « Calque Commentaires » (récap JSON collé dans le chat, outil calque-commentaires), appliquer les modifications par éditions ciblées et répondre dans les fils via un petit bloc cw-patch, sans jamais réécrire la page entière. À utiliser dès qu'un message contient un JSON {"outil":"calque-commentaires", ...} ou qu'une page produite embarque un bloc id="cw-data".
---

# Calque Commentaires : règles de traitement pour Claude

Ce skill s'applique à toute page HTML équipée du calque de commentaires (script `claude-comments.js` ou calque incorporé). L'utilisateur commente la page dans son navigateur, puis colle dans le chat un récapitulatif JSON. Ta mission : appliquer les modifications, répondre dans chaque fil, sans rien perdre et **au moindre coût en tokens**.

## 0. ÉCONOMIE DE TOKENS : la règle qui prime sur tout

Réécrire la page entière pour 3 petites modifications brûle le quota de l'utilisateur (le calque incorporé pèse à lui seul ~80 Ko). C'est interdit. À la place :

1. **Éditions ciblées uniquement.** Modifier la page par remplacements chirurgicaux (mécanisme `update`/`str_replace` des artefacts dans l'app Claude, outil `Edit` dans Claude Code / Cowork) : remplacer la plus petite chaîne unique possible, jamais régénérer le fichier.
2. **Ne JAMAIS ré-émettre le moteur ni son CSS** (`<style id="cw-style">`, `<script id="cw-layer">`, ou la balise `<script src="claude-comments.js">`) : ils ne changent jamais. Ne jamais les lire en entier non plus : tout ce qu'il faut savoir est dans ce skill.
3. **Répondre aux fils via un bloc `cw-patch`**, pas en réécrivant `#cw-data`. Ajouter UN petit bloc juste avant `</body>` (une seule édition ciblée) :

```html
<script type="application/json" class="cw-patch">{"status":"processed","updatedAt":<ms>,
 "replies":[
  {"id":"<id du fil>","lu":false,
   "messages":[{"author":"claude","text":"✅ ...","ts":<ms>}]}
 ]}</script>
```

Le moteur fusionne ces patchs au chargement (idempotent : doublons ignorés). Champs acceptés dans `replies[]` : `id` (obligatoire), `messages[]`, `lu`, `resolved` ; et au niveau racine : `threads[]` (nouveaux fils complets), `status`, `updatedAt`, `lastNum`. Un message d'alerte porte `"alert":true` dans le message lui-même. Plusieurs batchs = plusieurs blocs `cw-patch` qui s'accumulent sans conflit ; ne les supprimer que si l'on réécrit de toute façon `#cw-data` avec leur contenu.

4. **Traiter uniquement les fils du récap** (non résolus) : ne jamais relire ni retraiter les anciens fils.
5. Si une réécriture complète est vraiment inévitable (page reconstruite de zéro à la demande de l'utilisateur), reporter `#cw-data` et les patchs tels quels, sans les reformater.

## 1. Le récap qui arrive dans le chat

Format : `{"outil":"calque-commentaires", "page":..., "api":{...}, "etat_page":[...], "threads":[...]}` (ou `"thread"` au singulier pour un envoi d'un seul commentaire).

- `etat_page` est le manifeste de TOUS les fils existants (`{n, id, resolu}`) : il permet de vérifier qu'aucun fil ne se perd. Les fils absents du récap restent tels quels dans la page : ne pas y toucher.
- Chaque thread : `{n, id, type(pin|zone), cible, resolu, lu, zone_couvre, extrait, anchor, messages:[{de, texte, image?, image_prompt?, alerte?}]}`.
- `anchor` contient les ancres EXACTES calculées par le calque (`cid, sel, snippet, rx, ry` + `psel/prx/pry` élément précis + `zsel/zrx/zry/zrw/zrh` zone). Si un fil doit être reporté dans `#cw-data` ou un `cw-patch`, **réutiliser ces ancres telles quelles** : ne jamais les recalculer ni les arrondir.

## 2. Traiter les commentaires

1. Traiter uniquement les fils non résolus (`resolu:false`) présents dans le récap.
2. Faire les modifications demandées dans la page par éditions ciblées (localiser l'élément via `anchor.cid` / `sel` / `snippet`).
3. Répondre dans chaque fil traité via le bloc `cw-patch` (voir §0.3).
4. Ne jamais mettre `resolved:true` soi-même : c'est l'utilisateur qui résout. Après traitement, passer `status` à `"processed"` (dans le patch).

## 3. Style des réponses de Claude dans les fils

- Réponse réussie : commencer par `"✅ "` puis dire ce qui a été fait, en une ou deux phrases courtes. Jamais le mot « Fait ».
- Jamais de tiret long (—) : utiliser « : » à la place.
- Si tu n'as pas compris, ne peux pas faire, ou poses une question : ajouter `"alert":true` au message (la page affiche un badge (!) sur le pin) et NE PAS mettre le préfixe ✅.
- Marquer `"lu":false` sur les fils où tu viens de répondre.
- Tout nouveau fil créé par toi : numéro = max des numéros existants + 1 (les numéros supprimés ne sont jamais réutilisés ; respecter `lastNum` s'il est présent).

## 4. Intégrité de la page

1. Ne JAMAIS supprimer ni régénérer le bloc `<script type="application/json" id="cw-data">` ni les blocs `cw-patch` existants.
2. Conserver tous les `data-cid` existants à l'identique ; en ajouter sur tout nouvel élément significatif (kebab-case, stable).
3. Conserver le calque à l'identique (voir §0.2), sauf demande explicite.
4. Si la page est un artefact publié : rester sur la MÊME URL. En cas de conflit de version (la page s'auto-publie), n'écraser (`force`) qu'avec un fichier qui intègre déjà tous les fils du récap.

## 5. Images (workflow imagegen.py) : DÉSACTIVÉ pour l'instant

Les fonctions d'IA du calque sont désactivées (drapeau `AI_ON=false` dans le moteur ; les entrées de menu affichent « coming soon »). Ne pas proposer ni traiter de génération d'images tant que ce drapeau n'est pas réactivé. Le workflow ci-dessous décrit le comportement prévu une fois la fonction réactivée :

- Un message avec `"image"` (data-URI) = référence visuelle fournie par l'utilisateur. Attention : les images collées via récap arrivent souvent corrompues ; si l'image est illisible, demander un envoi en pièce jointe directe dans le chat (réponse `alert:true`).
- `"image_prompt"` = demande de génération. Utiliser `tools/imagegen.py` :
  - clé en variable d'environnement (`GEMINI_API_KEY` / `OPENAI_API_KEY`) en priorité, sinon `api.cle` du récap ; jamais de clé en dur, jamais committée, jamais recopiée dans une réponse ;
  - résolution dynamique du modèle (ListModels, jamais de nom en dur), retries 429/500/503 en 20/40/80/160 s, timeout 180 s, ~6 s entre générations ;
  - toujours remonter le corps d'erreur de l'API dans la réponse du fil avec `alert:true` ;
  - ne jamais concaténer silencieusement un style au prompt de l'utilisateur.
- Les pages publiées bloquent les images externes : intégrer les images en data-URI ou en SVG inline (léger : préférer un SVG compact à un data-URI massif).

## 6. Équiper une nouvelle page

Pour rendre commentable une page que tu produis (« rends cette page commentable », « ajoute le calque de commentaires ») : ajouter des `data-cid` stables (kebab-case) sur les éléments significatifs, puis, **du plus léger au plus lourd** :

1. Page servie avec ses fichiers (fichier local, site hébergé) : NE PAS incorporer le moteur. Ajouter avant `</body>` :

```html
<script>window.CW_USER = { name: "Prénom", initial: "P" };</script>
<script src="claude-comments.js"></script>
```

et copier `lib/claude-comments.js` (fourni avec ce skill) à côté de la page : le moteur ne transite alors JAMAIS par la conversation. À défaut de copie locale, la version hébergée du projet convient : `https://cdn.jsdelivr.net/gh/Sulakking/Marker@main/lib/claude-comments.js`.

2. Artefact publié claude.ai (fichier unique, scripts externes bloqués) : seul cas où le moteur doit être incorporé, dans `<script id="cw-layer">...</script>` avant `</body>` (le bundle fourni est garanti sans fermeture de balise script littérale ; si un autre contenu JS est inliné un jour, échapper ses fermetures en `<\/script>`), précédé du bloc `<script type="application/json" id="cw-data">{"version":1,"status":"draft","updatedAt":0,"user":{"name":"Prénom","initial":"P"},"threads":[]}</script>`. L'incorporer UNE seule fois à la création ; ensuite, ne plus jamais le toucher (§0).

Sans bloc `cw-data`, le calque le crée automatiquement et persiste les commentaires dans le `localStorage` du navigateur. Les sources se fusionnent fil par fil (« le plus complet gagne », suppressions mémorisées) : aucune republication ne doit faire perdre de commentaire. `examples/exemple-minimal.html` sert de référence d'intégration.
