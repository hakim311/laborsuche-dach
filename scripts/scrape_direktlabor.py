"""Liest alle Standorte von Mein Direktlabor und vergleicht sie mit data/providers.json.

Neue Standorte werden geokodiert und als Vorschläge in data/candidates.json gespeichert.
Das Skript ändert den Datenbestand nicht selbst, ein Mensch prüft und übernimmt die Vorschläge.

Aufruf: python scripts/scrape_direktlabor.py [--html gespeicherte_seite.html] [--no-geocode]
"""
import argparse
import json
import re
import time
from datetime import date
from pathlib import Path

import requests
from bs4 import BeautifulSoup

from geocode import geocode

URL = "https://www.meindirektlabor.de/standorte/"
DATA = Path(__file__).resolve().parent.parent / "data"


def clean_phone(text):
    """'+49 (030) 485 26 - 128' -> '+493048526128'"""
    digits = re.sub(r"\D", "", text.replace("(0", "("))
    return "+" + digits if digits.startswith("49") else "+49" + digits.lstrip("0")


def normalize_street(street):
    """Schreibweisen angleichen: 'Lise-Meitner-Str. 25-29' und 'Lise-Meitner-Straße 25 - 29'"""
    street = re.sub(r"\(.*?\)", "", street.lower())
    street = re.sub(r"str\.|strasse", "straße", street)
    return re.sub(r"[\s-]", "", street)


def address_key(zip_code, street):
    return zip_code, normalize_street(street)


def parse(html):
    soup = BeautifulSoup(html, "html.parser")
    phones = {a["data-location"]: a.get_text(strip=True)
              for a in soup.select("a.link-location-box-tel") if a.get_text(strip=True)}
    locations = []
    for link in soup.select("a.link-location-box-route"):
        street, place = link.address.stripped_strings
        zip_code, city = place.replace("\xa0", " ").split(" ", 1)
        name = link["data-location"]
        locations.append({
            "name": name,
            "street": re.sub(r"\s*\(.*?\)", "", street),
            "zip": zip_code,
            "city": city,
            "phone": clean_phone(phones[name]) if name in phones else None,
        })
    return locations


def compare(locations, providers):
    """Trennt in neue, geänderte und nicht mehr gelistete Standorte."""
    known = {address_key(p["address"]["zip"], p["address"]["street"]): p
             for p in providers if p["verification"]["source"] == URL}
    found = {address_key(x["zip"], x["street"]): x for x in locations}
    new = [x for key, x in found.items() if key not in known]
    changed = [(known[key]["id"], x["phone"]) for key, x in found.items()
               if key in known and x["phone"] and clean_phone(known[key]["contact"]["phone"]) != x["phone"]]
    gone = [p["id"] for key, p in known.items() if key not in found]
    return new, changed, gone


def to_provider(x, position):
    city = x["city"].lower().translate(str.maketrans({"ä": "ae", "ö": "oe", "ü": "ue", "ß": "ss"}))
    slug = re.sub(r"[^a-z0-9]+", "-", city).strip("-")
    return {
        "id": f"blut-direktlabor-{x['zip']}-{slug}",
        "name": x["name"],
        "categories": ["blood"],
        "services": ["blood_test_self_pay"],
        "address": {"street": x["street"], "zip": x["zip"], "city": x["city"], "country": "DE"},
        "coordinates": {k: position[k] for k in ("lat", "lng", "precision")} if position else None,
        "contact": {"phone": x["phone"], "website": URL},
        "selfPay": "yes",
        "withoutReferral": True,
        "indicationRequired": False,
        "prices": [],
        "note": "Abrechnung nach GOÄ. Preise können je Standort abweichen.",
        "verification": {"source": URL, "checkedAt": date.today().isoformat(), "method": "network_list"},
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--html", type=Path, help="gespeicherte Seite statt Download")
    parser.add_argument("--no-geocode", action="store_true")
    args = parser.parse_args()

    if args.html:
        html = args.html.read_text(encoding="utf-8")
    else:
        response = requests.get(URL, headers={"User-Agent": "laborsuche-dach/1.0"}, timeout=30)
        response.raise_for_status()
        html = response.text

    locations = parse(html)
    if not locations:
        raise SystemExit("Keine Standorte gefunden. Hat sich der Seitenaufbau geändert?")
    providers = json.loads((DATA / "providers.json").read_text(encoding="utf-8"))["providers"]
    new, changed, gone = compare(locations, providers)

    candidates = []
    for x in new:
        position = None
        if not args.no_geocode:
            position = geocode(f"{x['street']}, {x['zip']} {x['city']}")
            time.sleep(1.1)  # Nominatim erlaubt höchstens 1 Anfrage pro Sekunde
        candidates.append(to_provider(x, position))
    (DATA / "candidates.json").write_text(
        json.dumps(candidates, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f"{len(locations)} Standorte gelesen, {len(new)} neu (siehe data/candidates.json)")
    for id_, phone in changed:
        print(f"Telefon geändert: {id_} -> {phone}")
    for id_ in gone:
        print(f"Nicht mehr gelistet: {id_}")


if __name__ == "__main__":
    main()
