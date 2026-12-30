# Laborsuche DACH

[English version](README.en.md)

Interaktive Karte, auf der Coaching-Kunden Anbieter für zwei Untersuchungen finden:

- **DEXA Body Composition Scan:** misst Körperfett und Muskelmasse, nicht nur Knochendichte. Je nach Anbieter ist eine Überweisung oder ein medizinischer Grund nötig.
- **Bluttest für Selbstzahler:** ohne Überweisung direkt im Labor.

[Karte öffnen](https://hakim311.github.io/laborsuche-dach/) | [Vorgehen und Überlegungen](VORGEHEN.md)

**Stand 29.12.2026:** 107 geprüfte Anbieter in Deutschland, Österreich und der Schweiz. Das sind nicht alle, die es gibt, sondern die, die sich nach den [Regeln unten](#wie-die-daten-entstanden-sind) bestätigen ließen. Bekannte Lücken stehen unter [Grenzen](#grenzen).

| | DE | AT | CH | Gesamt |
| --- | --- | --- | --- | --- |
| DEXA Body Composition | 3 | 11 | 4 | 18 |
| Bluttest für Selbstzahler | 47 | 19 | 23 | 89 |

## Was die App kann

- **Nächsten Anbieter finden:** Adresse, PLZ oder Gerätestandort angeben. Die Liste sortiert nach Luftlinie, auf Wunsch mit Umkreis.
- **Filtern:** nach Untersuchung, Land, Selbstzahler-Angebot, veröffentlichtem Preis und "Jetzt geöffnet".
- **Details je Anbieter:** Leistungen, Preis, Kontakt, heutige Öffnungszeiten, Route in Google Maps, Quelle und Prüfdatum.
- **Fehler melden:** Daten veralten. Über den Link im Detailfenster können Kunden einen falschen Eintrag melden, der Name des Anbieters ist schon eingetragen.
- **Anleitung:** erscheint beim ersten Besuch und bleibt über "So funktioniert's" erreichbar.
- **Desktop und Handy:** Auf kleinen Bildschirmen steht die Karte über der Liste.

## Lokal starten

Mit Python, ohne Installation:

```
python -m http.server 8000
```

Mit Docker:

```
docker build -t laborsuche .
docker run --rm -p 8000:80 laborsuche
```

Danach http://localhost:8000 öffnen. Die Kartenkacheln brauchen Internet. Ohne sie zeigt die App vereinfachte Ländergrenzen.

Für Skripte und Tests:

```
pip install -r requirements.txt
python -m unittest discover -s tests
```

## Wie die Daten entstanden sind

1. **Kandidaten finden:** Websuche nach Untersuchung und Stadt, dazu Branchenverzeichnisse, also Websites, die viele Praxen auflisten. Solche Listen sind oft veraltet oder ungenau. Sie liefern deshalb nur Namen zum Prüfen und gelten nie als Beleg.
2. **Beim Anbieter prüfen:** Aufgenommen wird nur, wessen eigene Website die Leistung beschreibt, bei Netzwerken deren offizielle Standortliste.
3. **Body Composition von Knochendichte trennen:** Die Seite muss Körperfett oder Körperzusammensetzung per DEXA als Leistung nennen. Reine Knochendichte, BIA-Waagen, 3D-Scanner und bloße Gerätefunktionen reichen nicht.
4. **Geokodieren:** über Nominatim (`scripts/geocode.py`). Fünf Adressen ließen sich nur auf die Straße oder den Platz genau finden und sind so markiert (`precision: "street"`).
5. **Automatisch prüfen:** `scripts/validate.py` prüft Schema, PLZ, Koordinaten, Dubletten, Öffnungszeiten und die Regel "kein DEXA ohne Body Composition".

Woher die Belege für die 107 Anbieter stammen:

| Beleg | Anbieter |
| --- | --- |
| Eigene Website des Anbieters | 53 |
| Offizielle Standortliste von [Mein Direktlabor](https://www.meindirektlabor.de/standorte/), einem Netzwerk von Selbstzahler-Laboren in Deutschland | 38 |
| Offizielle Standortliste von [Vitalcheck](https://www.vitalcheck.ch/de/locations/), einem Anbieter von Bluttests mit Entnahmestellen in der Schweiz | 16 |

Eine offizielle Standortliste veröffentlicht das Unternehmen selbst. Deshalb zählt sie als Beleg, ein fremdes Verzeichnis dagegen nicht.

13 geprüfte und verworfene Kandidaten stehen mit Begründung und Quelle in `data/excluded.json`. Fünf Beispiele:

| Kandidat | Warum nicht aufgenommen | Geprüfte Seite |
| --- | --- | --- |
| Arthroklinik Augsburg | Nennt nur Knochendichte | [Link](https://arthro-klinik.de/knochendichtemessung-dxa/) |
| Uniklinik Köln, Radiologie | Körperzusammensetzung nur als Funktion des Geräts, nicht als Leistung | [Link](https://radiologie.uk-koeln.de/institut/geraeteausstattung/knochendichtemessung-dexa/) |
| Sport Longevity, München | Misst mit schwachem Strom (BIA), nicht per DEXA | [Link](https://www.sport-longevity.de/unsere-diagnostik-angebote/bodykomposition/) |
| Charité, Zentrum für Muskel- und Knochenforschung, Berlin | Nur in Studien, nicht für Selbstzahler | [Link](https://zmk.charite.de/leistungen/diagnostik_der_koerperzusammensetzung/) |
| Labor Dr. Riegel, München | Selbstzahler-Angebot nur in einem Verzeichnis gefunden, nicht beim Anbieter | [Link](https://www.labguide.de/labore/muenchen) |

Mehr zum Vorgehen steht in [VORGEHEN.md](VORGEHEN.md).

### Was dabei herauskam

- **DEXA ohne medizinischen Grund ist in Deutschland laut Strahlenschutzkommission nicht zulässig** ([Stellungnahme 2015](https://ssk.de/publikationen/2015/dxa)). Die Schweizer Fachkommission sieht für Lifestyle-Messungen ebenfalls keine Rechtfertigung ([Stellungnahme 2025](https://www.bag.admin.ch/dam/de/sd-web/phmZxeMtZAJ6/2025-08-12_Stellungnahme%20DEXA-Lifestyle%20Anwendungen.pdf)), nennt aber Ausnahmen, etwa bei Adipositas oder im Leistungssport. Das betrifft das Angebot für Coaching-Kunden direkt. Die App zeigt deshalb einen Hinweis.
- Das dürfte die Verteilung erklären: 11 der 18 DEXA-Anbieter liegen in Österreich, nur 3 in Deutschland.
- Suchtreffer sind nicht verlässlich: Ein Münchner Blutabnahme-Angebot war auf der Live-Seite nicht mehr zu finden.

### Tägliche Prüfung

Ein GitHub-Workflow (`.github/workflows/daily-check.yml`) ruft jeden Morgen alle Quellen ab und hält die Karte aktuell, ohne eigenen Server. Er lässt sich auch von Hand starten: Reiter **Actions**, **Tägliche Prüfung**, **Run workflow**. Das Ergebnis steht in `data/checks.json` und erscheint in der App.

- **Geprüft am:** Datum der inhaltlichen Prüfung. Der Workflow ändert es nicht.
- **Quelle automatisch bestätigt am:** Die Seite ist erreichbar und nennt die Leistung noch, bei Netzwerken auch die PLZ des Standorts. Preise und Öffnungszeiten werden dabei nicht geprüft.

| Änderung | Was automatisch passiert |
| --- | --- |
| Neuer, geänderter oder entfallener Standort bei Mein Direktlabor | Wird übernommen, denn die offizielle Liste ist der Beleg. Fehlen mehr als drei auf einmal, ändert das Skript nichts. |
| Quelle eines Anbieters 14 Tage lang nicht bestätigt | Die App blendet ihn aus. Er bleibt in den Daten und erscheint wieder, sobald die Quelle bestätigt ist. |
| Neuer DEXA-Anbieter oder anderes Labor | Nichts. Hier muss ein Mensch prüfen, ob die Leistung wirklich passt. Ein Programm findet nur Wörter: Die Uniklinik Köln nennt Körperzusammensetzung zum Beispiel nur als Funktion des Geräts. |

Auffällige Quellen stehen im Protokoll des Laufs. Die 14 Tage geben Zeit zum Nachsehen, denn manche Websites sperren automatische Abrufe oder sind kurz nicht erreichbar.

### Grenzen

Die Daten sind geprüft, aber nicht perfekt. Diese Übersicht zeigt, worauf man sich verlassen kann und wo man genauer hinsehen sollte.

| Grenze | Warum das so ist | Umgang damit |
| --- | --- | --- |
| Die Liste ist nicht vollständig. Es fehlen vor allem Blutlabore in Österreich außerhalb Wiens und in der West- und Südschweiz. | Wenige geprüfte Einträge sind nützlicher als viele ungeprüfte. | Die Lücken sind bekannt und der nächste Schritt. |
| Einzelne Angaben können falsch oder veraltet sein, vor allem Preise und Öffnungszeiten. | Geprüft wurden Websites, es wurde nicht angerufen. | Jeder Eintrag nennt seine Quelle, und die App rät, vorher anzurufen. |
| 54 Blutlabore wurden nicht einzeln geprüft. | Sie gehören zu zwei Netzwerken und sind über deren offizielle Standortliste belegt. | In den Daten sind sie markiert (`method: "network_list"`). |
| Öffnungszeiten gibt es nur für 29 der 107 Anbieter. | Die übrigen veröffentlichen keine auf den geprüften Seiten oder wurden noch nicht geprüft. | Die App verweist auf die Website, statt Zeiten zu raten. |
| Bei vier DEXA-Anbietern ist unklar, ob man selbst zahlen kann. | Die Website sagt dazu nichts. | Sie stehen auf `unclear`, die App zeigt "bitte erfragen". |

## Auf weitere Regionen skalieren

Wie kommen weitere Anbieter dazu, ohne alles von Hand zu suchen? Das hängt von der Art des Anbieters ab.

**Blutlabore: weitgehend automatisch.** Labornetzwerke veröffentlichen eine Liste aller Standorte. Ein Skript liest die Liste von Mein Direktlabor und geht so vor:

1. Es vergleicht die Liste mit den vorhandenen Daten.
2. Es findet neue, geänderte und geschlossene Labore.
3. Es bestimmt für neue Adressen den Punkt auf der Karte.
4. Es speichert neue Labore als Vorschläge in `data/candidates.json`. Die tägliche Prüfung übernimmt die Änderungen direkt (`--apply`).

Für ein weiteres Netzwerk muss nur der Teil neu geschrieben werden, der dessen Website liest (`parse`). Der übrige Ablauf bleibt gleich.

**DEXA: weitgehend von Hand.** Es gibt keine zentrale Liste, und viele Websites meinen mit DEXA nur die Knochendichte. Deshalb muss ein Mensch jeden Anbieter prüfen.

```
python scripts/scrape_direktlabor.py    # neue, geänderte und geschlossene Labore finden
python scripts/recheck.py               # prüfen, ob alle Quellen noch gültig sind
```

### Suche mit festem Plan

Eine KI kann bei der Suche etwas vergessen, ohne dass es auffällt. So fehlen bisher Blutlabore in der französischen und italienischen Schweiz. Ein fester Suchplan macht solche Lücken sichtbar:

| Datei | Zweck |
| --- | --- |
| `search/plan.json` | Städte, Sprachen und Suchbegriffe |
| `search/AGENT.md` | Anweisung für die KI: keine Stadt überspringen, Website öffnen, Beleg speichern, nicht raten |
| `search/log.json` | Protokoll aller abgesuchten Städte, auch ohne Treffer |
| `scripts/search_report.py` | Bewertung: wie viele Städte abgesucht sind, welche fehlen und wie viele Funde passen |

Das Protokoll beginnt am 30.12.2026 und ist noch nicht vollständig. Die frühere Suche ist nicht enthalten, deshalb nennt der Bericht auch Städte als fehlend, für die es schon Anbieter auf der Karte gibt.

## Entscheidungen

| Entscheidung | Warum |
| --- | --- |
| HTML, CSS und JavaScript ohne Framework | Eine Seite mit Karte und Filtern. Kein Build-Schritt, leicht zu lesen. |
| Leaflet mit OpenStreetMap | Frei, ohne API-Schlüssel. |
| JSON-Datei statt Datenbank | Bei gut 100 Einträgen reicht das. Änderungen sind in Git nachvollziehbar. |
| Filter im Browser | Alle Daten passen in einen Abruf, Filter reagieren sofort. |
| `unclear` statt Ja oder Nein | Fehlende Angaben werden sichtbar statt geraten. |
| Adresssuche über Nominatim, nur beim Absenden | Frei und ohne Schlüssel. Die eingegebene Adresse geht dabei an OpenStreetMap, der Gerätestandort bleibt im Browser. |
| Farbe und Form je Kategorie | Auch ohne Farbsehen unterscheidbar. |
| Pins gruppieren | In Wien und Zürich liegen viele Anbieter eng beieinander. Der Ring zeigt den Anteil je Kategorie. |

## Datenmodell

`data/providers.json` enthält Metadaten, Kategorien, Leistungen und Anbieter. Das Format ist in `schema/dataset.schema.json` festgelegt (JSON Schema 2020-12).

```
meta        Schema-Version, Stand, Anzahl
categories  id, Name, Farbe, Form, Hinweis       (dexa, blood)
services    id, Name, zugehörige Kategorie       (body_composition, ...)
providers   Anbieter, verweisen per id auf categories und services
```

Ein Anbieter:

```json
{
  "id": "dexa-graz-kai",
  "name": "Röntgen am Kai",
  "categories": ["dexa"],
  "services": ["body_composition", "bone_density"],
  "address": { "street": "Körösistraße 9", "zip": "8010", "city": "Graz", "country": "AT" },
  "coordinates": { "lat": 47.078875, "lng": 15.433224, "precision": "address" },
  "contact": { "phone": "+43 316 8409050", "website": "https://..." },
  "selfPay": "yes",
  "withoutReferral": true,
  "indicationRequired": false,
  "prices": [{ "services": ["body_composition"], "label": "Körperanalyse", "amount": 70.0, "currency": "EUR" }],
  "note": "Privatleistung.",
  "verification": { "source": "https://...", "checkedAt": "2026-12-29", "method": "website" }
}
```

### Grundsätze

- **Unbekannt ist nicht Nein.** `selfPay` kennt `unclear`, `withoutReferral` kennt `null`. So wird nichts geraten.
- **Jeder Eintrag ist belegt.** `verification` nennt Quelle, Datum und Methode. `network_list` heißt: über die Standortliste eines Netzwerks belegt.
- **Preise hängen an Leistungen.** Kombipreise nennen mehrere Leistungen.
- **PLZ ist Text,** sonst ginge die führende Null verloren (01665 Klipphausen).

### Erweitern

- **Neue Kategorie:** je einen Eintrag in `categories` und `services` ergänzen. Filter, Farbe, Form und Hinweis übernimmt die App ohne Codeänderung.
- **Neues Feld:** zuerst unter `extensions` ablegen. So sind die Öffnungszeiten gespeichert (`extensions.openingHours`, mit eigener Quelle). Bewährt es sich, kommt es als optionales Feld ins Schema und `schemaVersion` steigt auf 1.1.
- **Brechende Änderung:** `schemaVersion` 2.0 und ein neuer API-Pfad `/v2`.

### API

`schema/openapi.yaml` ist ein Entwurf (OpenAPI 3.1) und verwendet dieselben Schemas. Einen Server gibt es noch nicht.

- `GET /v1/providers?category=dexa&country=AT&bbox=...`
- `GET /v1/providers/{id}`
- `GET /v1/categories`

## Was ich mit mehr Zeit machen würde

1. Alle DEXA-Praxen anrufen und nach Body Composition, nötiger Indikation und Selbstzahler-Preis fragen.
2. Die bekannten Lücken bei Blutlaboren schließen (siehe [Grenzen](#grenzen)):
   - **Gezielt nach Städten suchen:** Graz, Linz, Salzburg und Innsbruck sowie Genf, Lausanne und Lugano. Dort zeigt die Karte noch kein Blutlabor.
   - **In der Landessprache suchen:** in Genf und Lausanne auf Französisch ("prise de sang sans ordonnance"), in Lugano auf Italienisch. Deutsche Suchbegriffe finden diese Labore kaum.
3. Den [Suchplan](#suche-mit-festem-plan) vollständig abarbeiten: Die KI schlägt Anbieter vor und begründet, ob die Leistung passt. Ein Mensch gibt jeden Vorschlag frei, bevor er auf die Karte kommt.
4. "Fehler melden" auf eine E-Mail-Adresse des Unternehmens umstellen (`REPORT_EMAIL` in `app.js`). Bisher öffnet der Link ein GitHub-Issue, dafür brauchen Kunden ein Konto.
5. Für den Produktivbetrieb einen Kachel-Anbieter mit Vertrag oder Google Maps nutzen, da die OSM-Server nur für geringe Last gedacht sind. Was Google Maps voraussetzt, steht in [VORGEHEN.md](VORGEHEN.md#6-offene-fragen-an-euch).

## Projektstruktur

```
index.html, styles.css, app.js   Karte
VORGEHEN.md                      Überlegungen, Probleme, Rolle der KI
README.en.md, VORGEHEN.en.md     Englische Fassungen
.github/workflows/               tägliche Prüfung der Quellen
data/                            Anbieter, verworfene Kandidaten, Ländergrenzen
schema/                          JSON-Schema und API-Entwurf
search/                          Suchplan, Anweisung für die KI, Protokoll
scripts/                         Scraper, Geokodierung, Validierung, Quellenprüfung
tests/                           Tests für Daten, Validierung und Scraper
vendor/                          Leaflet und Leaflet.markercluster
```

`scripts/build.py` bündelt alles in eine einzelne `laborsuche.html` zum Weitergeben.

## Lizenzen

Kartendaten: © OpenStreetMap-Mitwirkende (ODbL). Leaflet: BSD-2-Clause. Leaflet.markercluster: MIT. Ländergrenzen: Natural Earth (gemeinfrei) über world-atlas.
