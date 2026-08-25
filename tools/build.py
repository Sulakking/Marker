#!/usr/bin/env python3
"""
build.py : assemble lib/claude-comments.js à partir des sources.

  src/style.css + src/layer.js  →  lib/claude-comments.js

Le bundle = bannière + prélude d'injection CSS (créé seulement si aucun
<style id="cw-style"> n'existe déjà dans la page) + moteur complet.

Usage : python3 tools/build.py   (depuis la racine du dépôt)
"""
import json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
css = (ROOT / "src" / "style.css").read_text()
js = (ROOT / "src" / "layer.js").read_text()

BANNER = """/*!
 * claude-comments.js : calque de commentaires « à la Figma » pour pages HTML produites par Claude.
 * Intégration : une balise script src="claude-comments.js" juste avant la fin du body.
 * Le fichier ne contient volontairement aucune fermeture de balise script en
 * toutes lettres : il reste sûr à incorporer tel quel dans une balise script inline.
 * Options (avant le script) : window.CW_USER = { name:"Prénom", initial:"P" };
 * Données : bloc <script type="application/json" id="cw-data"> (créé automatiquement si absent),
 * avec repli localStorage (clé cw-store:<pathname>) pour les pages non re-publiées.
 */
"""

prelude = (
    "(function(){\n"
    'if(!document.getElementById("cw-style")){\n'
    'var s=document.createElement("style");s.id="cw-style";\n'
    "s.textContent=" + json.dumps(css) + ";\n"
    "(document.head||document.documentElement).appendChild(s);\n"
    "}\n"
    "})();\n"
)

out = ROOT / "lib" / "claude-comments.js"
out.parent.mkdir(exist_ok=True)
content = BANNER + prelude + js
assert "</scr" + "ipt" not in content, "séquence </script interdite : elle casse l'incorporation inline"
out.write_text(content)
print("écrit :", out, "(%d octets)" % out.stat().st_size)
