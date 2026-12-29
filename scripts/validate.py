"""Prüft data/providers.json gegen das JSON-Schema und fachliche Regeln. Exit-Code 1 bei Fehlern.

Benötigt: pip install -r requirements.txt
"""
import json
import re
import sys
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker

ROOT = Path(__file__).resolve().parent.parent
ZIP = {"DE": r"\d{5}", "AT": r"\d{4}", "CH": r"\d{4}"}
BOX = {"DE": (47.2, 55.1, 5.8, 15.1), "AT": (46.3, 49.1, 9.5, 17.2), "CH": (45.8, 47.9, 5.9, 10.5)}


DAYS = {"mon", "tue", "wed", "thu", "fri", "sat", "sun"}
RANGE = r"([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d"


def check_opening_hours(hours):
    """Format von extensions.openingHours: je Tag eine Liste wie ["08:00-13:00", "14:00-17:00"]."""
    if set(hours) != DAYS | {"source", "checkedAt"}:
        yield "Öffnungszeiten unvollständig"
        return
    for day in DAYS:
        ranges = hours[day]
        times = [t for r in ranges for t in r.split("-")]
        if not all(re.fullmatch(RANGE, r) for r in ranges) or times != sorted(set(times)):
            yield f"ungültige Öffnungszeiten ({day})"


def check_provider(p, categories, service_category):
    """Regeln, die ein JSON-Schema nicht ausdrücken kann."""
    a, c = p["address"], p["coordinates"]
    for service in p["services"]:
        if service not in service_category:
            yield f"unbekannte Leistung {service}"
    if not set(p["categories"]) <= categories:
        yield "unbekannte Kategorie"
    if {service_category.get(s) for s in p["services"]} != set(p["categories"]):
        yield "Kategorien passen nicht zu den Leistungen"
    if any(not set(x["services"]) <= set(p["services"]) for x in p["prices"]):
        yield "Preis für eine Leistung, die nicht angeboten wird"
    if not re.fullmatch(ZIP[a["country"]], a["zip"]):
        yield f"PLZ {a['zip']} passt nicht zu {a['country']}"
    south, north, west, east = BOX[a["country"]]
    if not (south <= c["lat"] <= north and west <= c["lng"] <= east):
        yield "Koordinaten liegen außerhalb des Landes"
    # Kernregeln der Aufgabe
    if "dexa" in p["categories"] and "body_composition" not in p["services"]:
        yield "DEXA ohne Body Composition"
    if "dexa" in p["categories"] and a["country"] in ("DE", "CH") and not p["indicationRequired"]:
        yield "Hinweis auf medizinische Indikation fehlt"
    if "blood" in p["categories"] and p["selfPay"] != "yes":
        yield "Blutlabor ohne bestätigte Selbstzahler-Option"
    if "openingHours" in p.get("extensions", {}):
        yield from check_opening_hours(p["extensions"]["openingHours"])


def validate(data):
    schema = json.loads((ROOT / "schema/dataset.schema.json").read_text(encoding="utf-8"))
    errors = [f"Schema: {'/'.join(map(str, e.absolute_path))}: {e.message}"
              for e in Draft202012Validator(schema, format_checker=FormatChecker()).iter_errors(data)]
    if errors:
        return errors

    rows = data["providers"]
    categories = {c["id"] for c in data["categories"]}
    service_category = {s["id"]: s["category"] for s in data["services"]}
    if not set(service_category.values()) <= categories:
        errors.append("Leistung verweist auf unbekannte Kategorie")
    if data["meta"]["count"] != len(rows):
        errors.append("meta.count stimmt nicht")
    errors += [f"{p['id']}: {e}" for p in rows for e in check_provider(p, categories, service_category)]

    for field, values in {
        "ID": [p["id"] for p in rows],
        "Adresse": [(tuple(p["categories"]), p["address"]["zip"], p["address"]["street"]) for p in rows],
    }.items():
        errors += [f"doppelte {field}: {v}" for v in set(values) if values.count(v) > 1]

    # Ausreißer finden: gleicher Ort, aber Koordinaten weiter als ca. 30 km auseinander
    by_city = {}
    for p in rows:
        by_city.setdefault((p["address"]["country"], p["address"]["city"]), []).append(p["coordinates"])
    for city, points in by_city.items():
        if any(max(c[k] for c in points) - min(c[k] for c in points) > 0.35 for k in ("lat", "lng")):
            errors.append(f"Koordinaten in {city[1]} liegen zu weit auseinander")
    return errors


if __name__ == "__main__":
    data = json.loads((ROOT / "data/providers.json").read_text(encoding="utf-8"))
    problems = validate(data)
    print("\n".join(problems) if problems else f"OK: {len(data['providers'])} Einträge gültig")
    sys.exit(bool(problems))
