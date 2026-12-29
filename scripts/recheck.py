"""Ruft alle Quellen erneut ab und meldet Anbieter, deren Angebot nicht mehr belegt ist.

Fehlt ein Stichwort, ist das nur ein Hinweis: Die Seite muss dann von Hand geprüft werden.
"""
import json
import re
import sys
import time
from pathlib import Path

import requests
from bs4 import BeautifulSoup

DATA = Path(__file__).resolve().parent.parent / "data" / "providers.json"
KEYWORDS = {
    "body_composition": r"k(ö|oe)rperzusammensetzung|k(ö|oe)rperfett|body.?composition|body.?scan|fettmasse|fettmessung|fat measurement",
    "bone_density": r"knochendichte|knochenmineral|bone density|osteodensitometrie",
    "blood_test_self_pay": r"selbstzahler|ohne (ärztliche |arzt)?(überweisung|verordnung|anordnung)|privattarif|privatpatient|wunsch|bestelle deine",
}


def missing_services(html, services):
    """Leistungen, für die auf der Seite kein Stichwort vorkommt."""
    text = BeautifulSoup(html, "html.parser").get_text(" ").replace("\u00ad", "")
    return [s for s in services if s in KEYWORDS and not re.search(KEYWORDS[s], text, re.IGNORECASE)]


def main():
    providers = json.loads(DATA.read_text(encoding="utf-8"))["providers"]
    by_source = {}
    for p in providers:
        by_source.setdefault(p["verification"]["source"], []).append(p)

    problems = 0
    for source, group in by_source.items():
        services = sorted({s for p in group for s in p["services"]})
        try:
            response = requests.get(source, headers={"User-Agent": "laborsuche-dach/1.0"}, timeout=30)
            response.raise_for_status()
            missing = missing_services(response.text, services)
            message = f"kein Hinweis auf {', '.join(missing)}" if missing else None
        except requests.RequestException as error:
            message = f"nicht erreichbar ({type(error).__name__})"
        if message:
            problems += 1
            print(f"{source}\n  {message}\n  betrifft: {', '.join(p['id'] for p in group)}")
        time.sleep(1)
    print(f"{len(by_source)} Quellen geprüft, {problems} auffällig")
    return bool(problems)


if __name__ == "__main__":
    sys.exit(main())
