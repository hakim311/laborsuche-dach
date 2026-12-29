"""Ruft alle Quellen erneut ab und meldet Anbieter, deren Angebot nicht mehr belegt ist.

Fehlt ein Stichwort, ist das nur ein Hinweis: Die Seite muss dann von Hand geprüft werden.
Mit --update speichert das Skript in data/checks.json, wann jeder Anbieter zuletzt automatisch
bestätigt wurde. data/providers.json mit dem Datum der inhaltlichen Prüfung bleibt unverändert.
"""
import json
import re
import sys
import time
from datetime import date
from pathlib import Path

import requests
from bs4 import BeautifulSoup

DATA = Path(__file__).resolve().parent.parent / "data" / "providers.json"
CHECKS = DATA.with_name("checks.json")
KEYWORDS = {
    "body_composition": r"k(ö|oe)rperzusammensetzung|k(ö|oe)rperfett|body.?composition|body.?scan|fettmasse|fettmessung|fat measurement",
    "bone_density": r"knochendichte|knochenmineral|bone density|osteodensitometrie",
    "blood_test_self_pay": r"selbstzahler|ohne (ärztliche |arzt)?(überweisung|verordnung|anordnung)|privattarif|privatpatient|wunsch|bestelle deine",
}


def missing_services(html, services):
    """Leistungen, für die auf der Seite kein Stichwort vorkommt."""
    text = BeautifulSoup(html, "html.parser").get_text(" ").replace("\u00ad", "")
    return [s for s in services if s in KEYWORDS and not re.search(KEYWORDS[s], text, re.IGNORECASE)]


def is_listed(html, provider):
    """Bei Netzwerken muss auch der einzelne Standort noch auf der Liste stehen (erkannt an der PLZ)."""
    if provider["verification"]["method"] != "network_list":
        return True
    text = BeautifulSoup(html, "html.parser").get_text(" ")
    return re.search(rf"\b{provider['address']['zip']}\b", text) is not None


def updated_checks(previous, provider_ids, confirmed_ids, today):
    """Bestätigte Anbieter erhalten das heutige Datum, die übrigen behalten ihr letztes."""
    old = previous.get("confirmed", {})
    confirmed = {i: today if i in confirmed_ids else old.get(i) for i in sorted(provider_ids)}
    return {"checkedAt": today, "confirmed": {i: day for i, day in confirmed.items() if day}}


def main(update=False):
    providers = json.loads(DATA.read_text(encoding="utf-8"))["providers"]
    by_source = {}
    for p in providers:
        by_source.setdefault(p["verification"]["source"], []).append(p)

    problems = 0
    confirmed = set()
    for source, group in by_source.items():
        services = sorted({s for p in group for s in p["services"]})
        affected = [p["id"] for p in group]
        try:
            response = requests.get(source, headers={"User-Agent": "laborsuche-dach/1.0"}, timeout=30)
            response.raise_for_status()
            missing = missing_services(response.text, services)
            unlisted = [p["id"] for p in group if not is_listed(response.text, p)]
            if missing:
                message = f"kein Hinweis auf {', '.join(missing)}"
            else:
                message = "Standort nicht mehr gelistet" if unlisted else None
                affected = unlisted
                confirmed.update(p["id"] for p in group if p["id"] not in unlisted)
        except requests.RequestException as error:
            message = f"nicht erreichbar ({type(error).__name__})"
        if message:
            problems += 1
            print(f"{source}\n  {message}\n  betrifft: {', '.join(affected)}")
        time.sleep(1)
    print(f"{len(by_source)} Quellen geprüft, {problems} auffällig, "
          f"{len(confirmed)} von {len(providers)} Anbietern bestätigt")
    if update and not confirmed:
        print("Nichts bestätigt, vermutlich ein Netzwerkfehler. checks.json bleibt unverändert.")
        return True
    if update:
        previous = json.loads(CHECKS.read_text(encoding="utf-8")) if CHECKS.exists() else {}
        checks = updated_checks(previous, {p["id"] for p in providers}, confirmed, date.today().isoformat())
        CHECKS.write_text(json.dumps(checks, indent=2) + "\n", encoding="utf-8")
        return False
    return bool(problems)


if __name__ == "__main__":
    sys.exit(main(update="--update" in sys.argv))
