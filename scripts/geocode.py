"""Koordinaten für eine Adresse über Nominatim (OpenStreetMap) abfragen.

Aufruf: python scripts/geocode.py "Tal 12, 80331 München"
Nutzungsregeln von Nominatim: höchstens 1 Anfrage pro Sekunde, eigener User-Agent.
"""
import json
import sys
import time
import urllib.parse
import urllib.request


def geocode(address):
    query = urllib.parse.urlencode({"q": address, "format": "json", "limit": 1, "countrycodes": "de,at,ch"})
    request = urllib.request.Request(f"https://nominatim.openstreetmap.org/search?{query}",
                                     headers={"User-Agent": "laborsuche-dach/1.0"})
    with urllib.request.urlopen(request, timeout=20) as response:
        hits = json.load(response)
    if not hits:
        return None
    hit = hits[0]
    # place_rank 30 = Hausnummer/Gebäude, kleinere Werte = nur Straße oder Ort
    return {"lat": float(hit["lat"]), "lng": float(hit["lon"]),
            "precision": "address" if hit["place_rank"] >= 30 else "street",
            "match": hit["display_name"]}


if __name__ == "__main__":
    for i, address in enumerate(sys.argv[1:]):
        if i:
            time.sleep(1.1)
        print(address, "->", json.dumps(geocode(address), ensure_ascii=False))
