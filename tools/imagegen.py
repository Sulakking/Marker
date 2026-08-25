#!/usr/bin/env python3
"""
imagegen.py : génération d'images Gemini / OpenAI pour le calque de commentaires.
Backend conforme au retour d'expérience DA Studio (SETUPIMAGEGEN.md, Onepoint 2026) :
stdlib uniquement (urllib), résolution dynamique des modèles, retries progressifs,
corps d'erreur toujours remonté.

Usage :
  python3 imagegen.py --provider gemini --prompt "..." [--size 16:9|1536x1024]
                      [--model NOM] [--count N] [--out DIR] [--key CLÉ]
  python3 imagegen.py --provider gemini --validate [--key CLÉ]

Clé : --key > variable d'environnement (GEMINI_API_KEY / OPENAI_API_KEY).
Sortie : chemins des PNG/JPG écrits, un par ligne (dernier = candidat par défaut).
"""
import argparse, base64, json, os, sys, time
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".imagegen-model-cache.json")
GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta"

def post_json(url, payload, headers, timeout=180, retries=4):
    """POST avec reprise progressive sur 429/500/503 (20, 40, 80, 160 s)."""
    body = json.dumps(payload).encode()
    for attempt in range(retries + 1):
        try:
            req = Request(url, body, {"Content-Type": "application/json", **headers})
            with urlopen(req, timeout=timeout) as r:
                return json.load(r)
        except HTTPError as e:
            detail = e.read().decode("utf-8", "replace")[:600]
            if e.code in (429, 500, 503) and attempt < retries:
                wait = 20 * (2 ** attempt)
                print("HTTP %d, nouvelle tentative dans %ds…" % (e.code, wait), file=sys.stderr)
                time.sleep(wait)
                continue
            raise SystemExit("HTTP %d %s\n%s" % (e.code, e.reason, detail))
        except URLError as e:
            raise SystemExit("Réseau inaccessible (%s) : le domaine est-il dans la "
                             "liste blanche de l'environnement ?" % getattr(e, "reason", e))

def get_json(url, timeout=60):
    try:
        with urlopen(Request(url), timeout=timeout) as r:
            return json.load(r)
    except HTTPError as e:
        detail = e.read().decode("utf-8", "replace")[:600]
        raise SystemExit("HTTP %d %s\n%s" % (e.code, e.reason, detail))
    except URLError as e:
        raise SystemExit("Réseau inaccessible (%s) : le domaine est-il dans la "
                         "liste blanche de l'environnement ?" % getattr(e, "reason", e))

def resolve_key(args):
    if args.key:
        return args.key
    env = "GEMINI_API_KEY" if args.provider == "gemini" else "OPENAI_API_KEY"
    key = os.environ.get(env, "").strip()
    if not key:
        raise SystemExit("Aucune clé : passer --key ou définir %s." % env)
    return key

def gemini_models(key):
    data = get_json(GEMINI_BASE + "/models?key=" + key)
    return [m["name"].split("/", 1)[1] for m in data.get("models", [])]

def resolve_gemini_model(key, override=None):
    """Résolution dynamique : jamais de nom en dur (les modèles périment)."""
    if override:
        return override
    try:
        cached = json.load(open(CACHE))
        if time.time() - cached.get("ts", 0) < 7 * 86400:
            return cached["model"]
    except Exception:
        pass
    names = gemini_models(key)
    imgs = [n for n in names if "image" in n or n.startswith("imagen")]
    if not imgs:
        raise SystemExit("Aucun modèle image accessible par cette clé "
                         "(facturation activée sur le projet Google ?).")
    stable = [n for n in imgs if "preview" not in n and "lite" not in n
              and n.startswith("gemini")]
    model = sorted(stable or imgs, reverse=True)[0]
    try:
        json.dump({"model": model, "ts": time.time()}, open(CACHE, "w"))
    except Exception:
        pass
    return model

RATIOS = {"1:1": (1, 1), "4:3": (4, 3), "3:4": (3, 4), "16:9": (16, 9), "9:16": (9, 16)}
def size_to_ratio(size):
    """Imagen raisonne en ratio : mapper une taille px vers le ratio le plus proche."""
    if size in RATIOS:
        return size
    try:
        w, h = [int(x) for x in size.lower().replace("×", "x").split("x")]
        target = w / h
        return min(RATIOS, key=lambda r: abs(RATIOS[r][0] / RATIOS[r][1] - target))
    except Exception:
        return "1:1"

def size_to_openai(size):
    if "x" in size.lower():
        return size.lower().replace("×", "x")
    return {"1:1": "1024x1024", "4:3": "1536x1024", "3:4": "1024x1536",
            "16:9": "1536x1024", "9:16": "1024x1536"}.get(size, "1024x1024")

def gen_gemini(key, model, prompt, size):
    ratio = size_to_ratio(size)
    if model.startswith("imagen"):
        url = "%s/models/%s:predict?key=%s" % (GEMINI_BASE, model, key)
        data = post_json(url, {"instances": [{"prompt": prompt}],
                               "parameters": {"sampleCount": 1, "aspectRatio": ratio}}, {})
        preds = data.get("predictions", [])
        if not preds or "bytesBase64Encoded" not in preds[0]:
            raise SystemExit("Réponse Imagen sans image : " + json.dumps(data)[:400])
        return base64.b64decode(preds[0]["bytesBase64Encoded"])
    # famille gemini-*-image : consigne de ratio en fin de prompt
    url = "%s/models/%s:generateContent?key=%s" % (GEMINI_BASE, model, key)
    data = post_json(url, {
        "contents": [{"parts": [{"text": prompt + " Aspect ratio: %s." % ratio}]}],
        "generationConfig": {"responseModalities": ["TEXT", "IMAGE"]}}, {})
    for part in data.get("candidates", [{}])[0].get("content", {}).get("parts", []):
        if "inlineData" in part and part["inlineData"].get("data"):
            return base64.b64decode(part["inlineData"]["data"])
    raise SystemExit("Réponse Gemini sans image : " + json.dumps(data)[:400])

def gen_openai(key, model, prompt, size):
    data = post_json("https://api.openai.com/v1/images/generations",
                     {"model": model or "gpt-image-1", "prompt": prompt,
                      "size": size_to_openai(size), "n": 1},
                     {"Authorization": "Bearer " + key})
    items = data.get("data", [])
    if not items or "b64_json" not in items[0]:
        raise SystemExit("Réponse OpenAI sans image : " + json.dumps(data)[:400])
    return base64.b64decode(items[0]["b64_json"])

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--provider", choices=["gemini", "openai"], required=True)
    ap.add_argument("--prompt")
    ap.add_argument("--size", default="1:1", help="ratio (16:9…) ou pixels (1536x1024)")
    ap.add_argument("--model", help="surcharge manuelle du modèle")
    ap.add_argument("--count", type=int, default=1, help="mode casting : N variantes (1-10)")
    ap.add_argument("--out", default=".", help="dossier de sortie")
    ap.add_argument("--key", help="clé API (sinon variable d'environnement)")
    ap.add_argument("--validate", action="store_true",
                    help="valide la clé via ListModels (200 = ok) et liste les modèles image")
    args = ap.parse_args()
    key = resolve_key(args)

    if args.validate:
        if args.provider == "gemini":
            names = gemini_models(key)
            imgs = [n for n in names if "image" in n or n.startswith("imagen")]
            print("Clé Gemini valide. Modèles image accessibles :")
            for n in imgs: print(" -", n)
        else:
            get_json_auth = post_json  # les modèles OpenAI se listent en GET avec header
            try:
                req = Request("https://api.openai.com/v1/models",
                              headers={"Authorization": "Bearer " + key})
                with urlopen(req, timeout=60) as r: json.load(r)
                print("Clé OpenAI valide.")
            except HTTPError as e:
                raise SystemExit("Clé refusée : HTTP %d %s" % (e.code, e.reason))
        return

    if not args.prompt:
        raise SystemExit("--prompt requis (ou --validate).")
    model = (resolve_gemini_model(key, args.model) if args.provider == "gemini"
             else (args.model or "gpt-image-1"))
    print("Modèle :", model, file=sys.stderr)
    count = max(1, min(10, args.count))
    os.makedirs(args.out, exist_ok=True)
    for i in range(count):
        prompt = args.prompt if count == 1 else \
            args.prompt + " (variation %d: subtly different composition)" % (i + 1)
        png = (gen_gemini if args.provider == "gemini" else gen_openai)(key, model, prompt, args.size)
        path = os.path.join(args.out, "gen_%02d.png" % (i + 1))
        open(path, "wb").write(png)
        print(path)
        if i < count - 1:
            time.sleep(6)  # rester sous les RPM

if __name__ == "__main__":
    main()
