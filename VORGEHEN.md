# Vorgehen und Überlegungen

[English version](VORGEHEN.en.md)

Diese Datei beschreibt, wie das Projekt entstanden ist. Technik und Datenmodell stehen in der [README](README.md).

## 1. Die Aufgabe verstehen

Ich gehe davon aus, dass die Kunden meist gesund sind und ohne Arzttermin kommen. Für sie zählt nicht nur, wo es eine Untersuchung gibt, sondern ob sie dort auch angenommen werden. Jede Untersuchung hat deshalb ihre eigene Bedingung:

| Untersuchung | Bedingung |
| --- | --- |
| DEXA | Muss Körperfett und Muskelmasse messen, nicht nur Knochendichte |
| Bluttest | Selbst zahlen, ohne Überweisung |

Daraus folgte, was die App über die Aufgabe hinaus können sollte:

| Frage der Kunden | Antwort der App |
| --- | --- |
| Welcher Anbieter ist für mich am nächsten? | Suche nach Adresse oder Standort, sortiert nach Entfernung |
| Kann ich heute hingehen? | Heutige Öffnungszeiten, soweit der Anbieter sie veröffentlicht |
| Was mache ich, wenn eine Angabe nicht stimmt? | "Fehler melden" bei jedem Anbieter, denn geprüfte Daten veralten |

## 2. Klein anfangen, dann erweitern

Verlangt war mindestens eine Region. Der Start war Bayern, ergänzt um Tirol, mit 18 Anbietern. Erst als der Ablauf stand, kam der restliche DACH-Raum dazu, mit denselben Regeln für jeden Eintrag.

## 3. Im Zweifel nicht aufnehmen

- Nennt eine Praxis nur Knochendichte, kommt sie nicht auf die Karte.
- Fehlt eine Angabe, steht dort `unclear`. Ein geratenes Ja würde Kunden umsonst losschicken.
- Verworfene Kandidaten bleiben mit Begründung in `data/excluded.json`, damit die Auswahl nachvollziehbar ist.

## 4. Was unterwegs überrascht hat

| Problem | Umgang damit |
| --- | --- |
| DEXA ohne medizinischen Grund ist in Deutschland laut Strahlenschutzkommission nicht zulässig | Hinweis in der App und eigenes Feld `indicationRequired` |
| In München ließ sich kein DEXA-Anbieter mit Body Composition belegen | Region erweitert statt Kriterien gelockert |
| Ein Suchtreffer warb mit einem Bluttest, den die Live-Seite nicht mehr zeigte | Nicht aufgenommen |
| Die Adresssuche fand für ein Wiener Labor den falschen Platz | Treffer mit der Anfrage verglichen und korrigiert |
| Eine Nachkontrolle fand bei FitExpert einen Preis, der in den Daten fehlte, und bei einer Kölner Praxis einen zu ungenauen Quellenlink | Beides korrigiert |
| Beim direkten Öffnen von `index.html` blieb die Karte leer | Verständliche Meldung mit dem richtigen Link ergänzt |

### Stichprobe: Wurde etwas übersehen?

Auf meine Nachfrage hat Claude am 29.12.2026 fünf Städte noch einmal nach DEXA Body Composition durchsucht und die Treffer erst danach mit der Liste verglichen.

| Stadt | Gültige Anbieter gefunden | Davon schon in der Liste |
| --- | --- | --- |
| München | 0 | 0 |
| Köln | 2 | 2 |
| Leipzig | 0 | 0 |
| Wien | 5 | 5 |
| Zürich | 2 | 2 |
| **Gesamt** | **9** | **9** |

- **Kein neuer Anbieter** kam dazu. Drei weitere Treffer erfüllten die Regeln nicht. Ein Münchner Studio stand zum Beispiel in einem Verzeichnis unter "DEXA/Body Scan", misst laut Beschreibung aber mit schwachem Strom (BIA).
- **Grenzen:** Die Stichprobe umfasst nur fünf Städte und keine Bluttests. Einen Zürcher Anbieter aus der Liste (FitExpert) fand sie nicht. Sie ist also ein gutes Zeichen, aber kein Beweis für Vollständigkeit.
- **Nächster Schritt:** alle DACH-Städte ab 100.000 Einwohnern mit denselben Suchbegriffen prüfen und jede Suche protokollieren.

## 5. Rolle der KI

Recherche, Code und Dokumentation hat Claude nach meinen Vorgaben erstellt. Ich habe die Anwendung lokal getestet, den Scraper gegen die echte Website ausgeführt (38 Standorte, keine Abweichung), das Projekt veröffentlicht und unklare Stellen hinterfragt.

KI-Ergebnisse können falsch sein. Deshalb hat jeder Eintrag eine Quelle und ein Prüfdatum, und Skripte prüfen die Daten automatisch.

## 6. Offene Fragen an euch

1. Wie geht ihr damit um, dass DEXA in Deutschland eine medizinische Indikation braucht?
2. Sollen Anbieter mit ungeklärter Selbstzahler-Regelung sichtbar bleiben oder erst nach einem Anruf erscheinen?
3. Welche Regionen sind für eure Kunden am wichtigsten?
4. Soll die Karte bei OpenStreetMap bleiben oder auf Google Maps umgestellt werden? OpenStreetMap braucht kein Konto. Für Google Maps bräuchte ich von euch ein Google-Cloud-Konto mit Abrechnung, einen auf eure Website beschränkten API-Schlüssel, die erwarteten Besucherzahlen, ein Kostenlimit und eine Entscheidung zum Datenschutz. Anbieterdaten, Filter und Pins könnten gleich bleiben.
