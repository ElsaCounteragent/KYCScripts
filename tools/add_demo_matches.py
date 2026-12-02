#!/usr/bin/env python3
"""Add localhost @match lines to every userscript so Tampermonkey also runs them on the demo.
Idempotent: safe to run repeatedly. Logic is never touched - only the metadata header.
Usage: python tools/add_demo_matches.py
"""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
DEMO_MATCHES = [
    "// @match        *://localhost:8080/*",
    "// @match        *://127.0.0.1:8080/*",
]

changed = []
for p in sorted(ROOT.glob("*.js")):
    text = p.read_text(encoding="utf-8")
    if "==UserScript==" not in text or "*://localhost:8080/*" in text:
        continue
    lines = text.split("\n")
    idxs = [i for i, l in enumerate(lines) if l.strip().startswith("// @match")]
    if not idxs:
        continue
    lines[max(idxs) + 1:max(idxs) + 1] = DEMO_MATCHES
    p.write_text("\n".join(lines), encoding="utf-8")
    changed.append(p.name)

print("Patched " + str(len(changed)) + " file(s):")
for name in changed:
    print("  " + name)