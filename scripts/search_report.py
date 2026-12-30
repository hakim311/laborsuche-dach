"""Bewertet die Suche: Welche Städte aus search/plan.json fehlen noch, und wie gut sind die Funde belegt?

    python scripts/search_report.py
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REQUIRED = {"open": ["name"], "fits": ["name", "source", "quote"], "rejected": ["name", "note"]}


def load(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


def find_errors(log, categories, cities):
    errors = []
    for entry in log:
        place = f"{entry['city']}/{entry['category']}"
        if entry["city"] not in cities or entry["category"] not in categories:
            errors.append(f"{place}: steht nicht im Plan")
        for c in entry["candidates"]:
            if c.get("status") not in REQUIRED:
                errors.append(f"{place}: unbekannter Status bei {c.get('name')}")
                continue
            errors += [f"{place}: {c.get('name')} ohne {field}"
                       for field in REQUIRED[c["status"]] if not c.get(field)]
    return errors


def main():
    plan, log = load("search/plan.json"), load("search/log.json")
    cities = [c for languages in plan["cities"].values() for names in languages.values() for c in names]

    errors = find_errors(log, plan["terms"], cities)
    if errors:
        print("Fehler im Protokoll:", *errors, sep="\n  ")
        return 1

    for category in plan["terms"]:
        entries = [e for e in log if e["category"] == category]
        done = {e["city"] for e in entries}
        missing = [c for c in cities if c not in done]
        candidates = [c for e in entries for c in e["candidates"]]
        count = {s: sum(c["status"] == s for c in candidates) for s in REQUIRED}
        checked = count["fits"] + count["rejected"]

        print(f"\n{category}")
        print(f"  Abgesucht:    {len(done)} von {len(cities)} Städten ({len(done) / len(cities):.0%})")
        print(f"  Ohne Treffer: {', '.join(e['city'] for e in entries if not e['candidates']) or 'keine'}")
        print(f"  Kandidaten:   {len(candidates)}, davon {count['open']} offen, "
              f"{count['fits']} passend, {count['rejected']} verworfen")
        if checked:
            print(f"  Trefferquote: {count['fits'] / checked:.0%} der geprüften Kandidaten passen")
        print(f"  Es fehlen:    {', '.join(missing) or 'keine'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
