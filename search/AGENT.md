# Anweisung für den Such-Agenten

Arbeite `search/plan.json` ab und überspringe keine Stadt.

Für jede Stadt und jede Kategorie:

1. Suche mit allen Begriffen (`terms`) in der Sprache, unter der die Stadt im Plan steht.
2. Öffne die eigene Website des Anbieters. Verzeichnisse und Suchtreffer sind nur Hinweise.
3. Prüfe die Regeln:
   - Bluttest: ohne Überweisung und als Selbstzahler möglich.
   - DEXA: Körperfett oder Muskelmasse wird ausdrücklich genannt, nicht nur Knochendichte.
4. Trage das Ergebnis in `search/log.json` ein, auch wenn nichts gefunden wurde (`"candidates": []`).

Jeder Kandidat hat einen Status:

| Status | Bedeutung | Pflichtangaben |
| --- | --- | --- |
| `open` | Hinweis, noch nicht geprüft | `name` |
| `fits` | erfüllt die Regeln | `source` und `quote` (die Textstelle, die es belegt) |
| `rejected` | erfüllt die Regeln nicht | `note` mit dem Grund |

Nicht raten: Ist etwas unklar, bleibt der Status `open`. Kein Kandidat kommt automatisch auf die Karte. Ein Mensch gibt jeden Eintrag frei.

Zum Schluss `python scripts/search_report.py` ausführen. Der Bericht zeigt, welche Städte noch fehlen.
