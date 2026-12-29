"""Bündelt App, Daten und Leaflet in eine einzige Datei: laborsuche.html (ohne Server nutzbar)."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


def embed(path):
    # "</" maskieren, damit Daten das <script>-Element nicht beenden können
    return json.dumps(json.loads(read(path)), ensure_ascii=False).replace("</", "<\\/")


html = read("index.html")
replacements = {
    '<link rel="stylesheet" href="vendor/leaflet.css">': f"<style>{read('vendor/leaflet.css')}</style>",
    '<link rel="stylesheet" href="vendor/MarkerCluster.css">': f"<style>{read('vendor/MarkerCluster.css')}</style>",
    '<link rel="stylesheet" href="styles.css">': f"<style>{read('styles.css')}</style>",
    '<script src="vendor/leaflet.js"></script>': f"<script>{read('vendor/leaflet.js')}</script>",
    '<script src="vendor/leaflet.markercluster.js"></script>': f"<script>{read('vendor/leaflet.markercluster.js')}</script>",
    '<script src="app.js"></script>':
        f"<script>window.PROVIDERS={embed('data/providers.json')};window.BORDERS={embed('data/borders.json')};</script>"
        f"<script>{read('app.js')}</script>",
}
for tag, content in replacements.items():
    assert tag in html, f"Tag fehlt in index.html: {tag}"
    html = html.replace(tag, content)

(ROOT / "laborsuche.html").write_text(html, encoding="utf-8")
print(f"laborsuche.html: {len(html) // 1024} KB")
