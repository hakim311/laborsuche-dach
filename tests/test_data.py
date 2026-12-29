import copy
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from recheck import is_listed, missing_services, updated_checks
from scrape_direktlabor import apply_changes, compare, parse, to_provider
from validate import validate

DATASET = json.loads((ROOT / "data/providers.json").read_text(encoding="utf-8"))
HTML = (ROOT / "tests/fixtures/direktlabor.html").read_text(encoding="utf-8")


class ValidateTest(unittest.TestCase):
    def errors_after(self, change):
        data = copy.deepcopy(DATASET)
        change(data)
        return " ".join(validate(data))

    def test_dataset_is_valid(self):
        self.assertEqual(validate(DATASET), [])

    def test_rejects_dexa_with_bone_density_only(self):
        def change(data):
            provider = next(p for p in data["providers"] if "bone_density" in p["services"])
            provider.update(services=["bone_density"], prices=[])
        self.assertIn("DEXA ohne Body Composition", self.errors_after(change))

    def test_rejects_duplicate_address(self):
        def change(data):
            data["providers"].append({**data["providers"][-1], "id": "kopie"})
            data["meta"]["count"] += 1
        self.assertIn("doppelte Adresse", self.errors_after(change))

    def test_rejects_invalid_opening_hours(self):
        def change(data):
            provider = next(p for p in data["providers"] if "extensions" in p)
            provider["extensions"]["openingHours"]["mon"] = ["17:00-08:00"]
        self.assertIn("ungültige Öffnungszeiten", self.errors_after(change))

    def test_new_category_needs_only_data(self):
        def change(data):
            data["categories"].append({"id": "vo2max", "label": "VO2max", "color": "#7a5a00", "shape": "diamond"})
            data["services"].append({"id": "vo2max_test", "category": "vo2max", "label": "VO2max-Test"})
        self.assertEqual(self.errors_after(change), "")


class ScraperTest(unittest.TestCase):
    def test_parses_difficult_entries(self):
        locations = {x["name"]: x for x in parse(HTML)}
        self.assertEqual(len(locations), 7)
        self.assertEqual(locations["Mein Direktlabor Klipphausen"]["zip"], "01665")
        self.assertEqual(locations["Bioscientia Berlin-Tiergarten"]["street"], "Lützowstr. 24-26")
        self.assertEqual(locations["Bioscientia Berlin-Tiergarten"]["phone"], "+493048526136")
        self.assertEqual(locations["Bioscientia Labor Jena"]["phone"], "+493641401320")
        self.assertEqual(locations["Mein Direktlabor Sylt"]["phone"], "+4946518899777")

    def test_recognizes_known_locations_despite_spelling(self):
        new, changed, _ = compare(parse(HTML), DATASET["providers"])
        self.assertEqual((new, changed), ([], []))

    def test_reports_new_location(self):
        others = [p for p in DATASET["providers"] if p["address"]["city"] != "Jena"]
        new, _, _ = compare(parse(HTML), others)
        self.assertEqual([x["city"] for x in new], ["Jena"])

    def test_applies_new_changed_and_closed_locations(self):
        data = copy.deepcopy(DATASET)
        jena = next(p for p in data["providers"] if p["address"]["city"] == "Jena")
        freiburg = next(p for p in data["providers"] if p["address"]["city"] == "Freiburg")
        location = next(x for x in parse(HTML) if x["city"] == "Jena")
        added = to_provider(location, {"lat": 50.9, "lng": 11.6, "precision": "address"})
        result = apply_changes(data, [added], [(freiburg["id"], "+49761123")], [jena["id"]], "2026-12-30")
        ids = {p["id"]: p for p in result["providers"]}
        self.assertNotIn(jena["id"], ids)
        self.assertIn(added["id"], ids)
        self.assertEqual(ids[freiburg["id"]]["contact"]["phone"], "+49761123")
        self.assertEqual(validate(result), [])


class RecheckTest(unittest.TestCase):
    def test_flags_page_that_only_mentions_bone_density(self):
        html = "<p>Knochendichtemessung mit DXA</p>"
        self.assertEqual(missing_services(html, ["body_composition", "bone_density"]), ["body_composition"])

    def test_network_location_must_still_be_listed(self):
        jena = next(p for p in DATASET["providers"] if p["address"]["city"] == "Jena")
        self.assertTrue(is_listed(HTML, jena))
        self.assertFalse(is_listed("<p>Selbstzahler willkommen</p>", jena))

    def test_unconfirmed_provider_keeps_its_last_date(self):
        previous = {"confirmed": {"a": "2026-12-29", "b": "2026-12-29", "geloescht": "2026-12-29"}}
        result = updated_checks(previous, {"a", "b", "c"}, {"a"}, "2026-12-30")
        self.assertEqual(result, {"checkedAt": "2026-12-30", "confirmed": {"a": "2026-12-30", "b": "2026-12-29"}})


if __name__ == "__main__":
    unittest.main()
