# Laborsuche DACH (lab finder)

[Deutsche Version](README.md)

An interactive map where coaching clients can find providers for two examinations:

- **DEXA body composition scan:** measures body fat and muscle mass, not only bone density. Depending on the provider, a referral or a medical reason is required.
- **Self-pay blood test:** directly at the lab, without a referral.

[Open the map](https://hakim311.github.io/laborsuche-dach/) | [Approach and reasoning](VORGEHEN.en.md)

The app itself is in German.

**As of 29 December 2026:** 107 checked providers in Germany, Austria and Switzerland. These are not all the providers that exist, but the ones that could be confirmed using the [rules below](#how-the-data-was-collected). Known gaps are listed under [Limits](#limits).

| | DE | AT | CH | Total |
| --- | --- | --- | --- | --- |
| DEXA body composition | 3 | 11 | 4 | 18 |
| Self-pay blood test | 47 | 19 | 23 | 89 |

## What the app can do

- **Find the nearest provider:** enter an address or postal code, or use the device location. The list is sorted by straight-line distance, with an optional radius.
- **Filter:** by examination, country, self-pay offer, published price and "Jetzt geöffnet" (open now).
- **Details for each provider:** services, price, contact, today's opening hours, directions in Google Maps, source and check date.
- **Report an error ("Fehler melden"):** data goes out of date. With the link in the details window, clients can report a wrong entry. The provider's name is already filled in.
- **Guide:** opens on the first visit and stays available under "So funktioniert's" (how it works).
- **Desktop and phone:** on small screens, the map is above the list.

## Run it locally

With Python, no installation needed:

```
python -m http.server 8000
```

With Docker:

```
docker build -t laborsuche .
docker run --rm -p 8000:80 laborsuche
```

Then open http://localhost:8000. The map tiles need an internet connection. Without them, the app shows simplified country borders.

For scripts and tests:

```
pip install -r requirements.txt
python -m unittest discover -s tests
```

## How the data was collected

1. **Find candidates:** web search by examination and city, plus business directories, meaning websites that list many practices. Such lists are often outdated or inaccurate. They only provide names to check and never count as proof.
2. **Check with the provider:** a provider is only included if its own website describes the service. For networks, their official list of locations is used.
3. **Separate body composition from bone density:** the page must offer body fat or body composition by DEXA as a service. Bone density alone, BIA scales, 3D scanners and mere device features are not enough.
4. **Geocode:** with Nominatim (`scripts/geocode.py`). Five addresses could only be located to the street or square and are marked as such (`precision: "street"`).
5. **Check automatically:** `scripts/validate.py` checks the schema, postal codes, coordinates, duplicates, opening hours and the rule "no DEXA without body composition".

Where the proof for the 107 providers comes from:

| Proof | Providers |
| --- | --- |
| The provider's own website | 53 |
| Official location list of [Mein Direktlabor](https://www.meindirektlabor.de/standorte/), a network of self-pay labs in Germany | 38 |
| Official location list of [Vitalcheck](https://www.vitalcheck.ch/de/locations/), a provider of blood tests with collection points in Switzerland | 16 |

An official location list is published by the company itself. That is why it counts as proof, while a directory made by someone else does not.

13 candidates that were checked and rejected are listed with reasons and sources in `data/excluded.json`. Five examples:

| Candidate | Why it was not included | Page checked |
| --- | --- | --- |
| Arthroklinik Augsburg | Mentions only bone density | [Link](https://arthro-klinik.de/knochendichtemessung-dxa/) |
| Uniklinik Köln, Radiologie | Body composition only as a feature of the device, not as a service | [Link](https://radiologie.uk-koeln.de/institut/geraeteausstattung/knochendichtemessung-dexa/) |
| Sport Longevity, München | Measures with a weak electric current (BIA), not DEXA | [Link](https://www.sport-longevity.de/unsere-diagnostik-angebote/bodykomposition/) |
| Charité, Zentrum für Muskel- und Knochenforschung, Berlin | Only in studies, not for self-payers | [Link](https://zmk.charite.de/leistungen/diagnostik_der_koerperzusammensetzung/) |
| Labor Dr. Riegel, München | Self-pay offer found only in a directory, not confirmed by the provider | [Link](https://www.labguide.de/labore/muenchen) |

For more information about the approach, see [VORGEHEN.en.md](VORGEHEN.en.md).

### What came out of it

- **According to the German Commission on Radiological Protection (SSK), DEXA without a medical reason is not permitted in Germany** ([statement 2015, in German](https://ssk.de/publikationen/2015/dxa)). The Swiss expert commission also sees no justification for lifestyle measurements ([statement 2025, in German](https://www.bag.admin.ch/dam/de/sd-web/phmZxeMtZAJ6/2025-08-12_Stellungnahme%20DEXA-Lifestyle%20Anwendungen.pdf)), but lists exceptions, for example for obesity or elite sport. This directly affects the offer for coaching clients, so the app shows a notice.
- This probably explains the distribution: 11 of the 18 DEXA providers are in Austria, only 3 in Germany.
- Search results are not reliable: a blood test offer in Munich could no longer be found on the live page.

### Daily check

A GitHub workflow (`.github/workflows/daily-check.yml`) fetches all sources every morning and keeps the map up to date, without a server of its own. It can also be started by hand: tab **Actions**, **Tägliche Prüfung**, **Run workflow**. The result is stored in `data/checks.json` and shown in the app.

- **"Geprüft am" (checked on):** date of the content check. The workflow does not change it.
- **"Quelle automatisch bestätigt am" (source confirmed automatically on):** the page is reachable and still mentions the service, and for networks also the postal code of the location. Prices and opening hours are not checked.

| Change | What happens automatically |
| --- | --- |
| New, changed or removed location at Mein Direktlabor | It is applied, because the official list is the proof. If more than three are missing at once, the script changes nothing. |
| A provider's source has not been confirmed for 14 days | The app hides it. It stays in the data and appears again as soon as the source is confirmed. |
| New DEXA provider or another lab | Nothing. A person has to check whether the service really fits. A program only finds words: Uniklinik Köln, for example, mentions body composition only as a feature of the device. |

Sources with problems are listed in the log of the run. The 14 days leave time to take a look, because some websites block automatic requests or are briefly unavailable.

### Limits

The data has been checked, but it is not perfect. This overview shows what can be relied on and where to look more closely.

| Limit | Why it is like this | How it is handled |
| --- | --- | --- |
| The list is not complete. The main gaps are blood labs in Austria outside Vienna, and western and southern Switzerland. | A few checked entries are more useful than many unchecked ones. | The gaps are known and are the next step. |
| Some details may be wrong or out of date, especially prices and opening hours. | Websites were checked, but nobody was called. | Every entry names its source, and the app advises calling first. |
| 54 blood labs were not checked one by one. | They belong to two networks and were confirmed through their official location lists. | They are marked in the data (`method: "network_list"`). |
| Opening hours are available for only 29 of the 107 providers. | The others do not publish any on the pages checked, or have not been checked yet. | The app refers to the website instead of guessing. |
| For four DEXA providers it is unclear whether clients can pay themselves. | The website does not say. | They are set to `unclear`, and the app shows "bitte erfragen" (please ask). |

## Scaling to more regions

How can more providers be added without searching for everything by hand? That depends on the type of provider.

**Blood labs: mostly automatic.** Lab networks publish a list of all their locations. A script reads the list from Mein Direktlabor and works like this:

1. It compares the list with the existing data.
2. It finds new, changed and closed labs.
3. It finds the point on the map for each new address.
4. It saves new labs as suggestions in `data/candidates.json`. The daily check applies the changes directly (`--apply`).

To add another network, only the part that reads its website has to be written (`parse`). The rest of the process stays the same.

**DEXA: mostly by hand.** There is no central list, and many websites only mean bone density when they say DEXA. That is why a person has to check each provider.

```
python scripts/scrape_direktlabor.py    # find new, changed and closed labs
python scripts/recheck.py               # check whether all sources are still valid
```

### Searching with a fixed plan

An AI can miss something in a search without anyone noticing. For example, blood labs in the French and Italian parts of Switzerland are still missing. A fixed search plan makes such gaps visible:

| File | Purpose |
| --- | --- |
| `search/plan.json` | Cities, languages and search terms |
| `search/AGENT.md` | Instructions for the AI (in German): do not skip a city, open the website, save the proof, do not guess |
| `search/log.json` | Log of all cities searched, even without a result |
| `scripts/search_report.py` | Evaluation: how many cities have been searched, which are missing and how many results fit |

The log starts on 30 December 2026 and is not complete yet. The earlier search is not included, so the report also lists cities as missing that already have providers on the map.

## Decisions

| Decision | Why |
| --- | --- |
| HTML, CSS and JavaScript without a framework | One page with a map and filters. No build step, easy to read. |
| Leaflet with OpenStreetMap | Free, no API key. |
| JSON file instead of a database | Enough for about 100 entries. Changes can be followed in Git. |
| Filtering in the browser | All data fits into one request, so filters react instantly. |
| `unclear` instead of yes or no | Missing information is visible instead of guessed. |
| Address search with Nominatim, only on submit | Free and without a key. The entered address is sent to OpenStreetMap, the device location stays in the browser. |
| Colour and shape per category | Can be told apart without colour vision. |
| Grouped pins | Many providers in Vienna and Zurich are close together. The ring shows the share of each category. |

## Data model

`data/providers.json` contains metadata, categories, services and providers. The format is defined in `schema/dataset.schema.json` (JSON Schema 2020-12).

```
meta        schema version, date, count
categories  id, name, colour, shape, notice      (dexa, blood)
services    id, name, related category           (body_composition, ...)
providers   providers, refer to categories and services by id
```

A provider (the texts in the data are in German):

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

### Design choices

- **Unknown does not mean no.** `selfPay` allows `unclear`, `withoutReferral` allows `null`. Nothing is guessed.
- **Every entry is documented.** `verification` names the source, date and method. `network_list` means: documented through the location list of a network.
- **Prices belong to services.** Combined prices name several services.
- **Postal codes are text,** otherwise the leading zero would be lost (01665 Klipphausen).

### Extending it

- **New category:** add one entry each in `categories` and `services`. The app picks up the filter, colour, shape and notice without code changes.
- **New field:** first store it under `extensions`. Opening hours are stored this way (`extensions.openingHours`, with their own source). If it proves useful, it becomes an optional field in the schema and `schemaVersion` goes up to 1.1.
- **Breaking change:** `schemaVersion` 2.0 and a new API path `/v2`.

### API

`schema/openapi.yaml` is a draft (OpenAPI 3.1) and uses the same schemas. There is no server yet.

- `GET /v1/providers?category=dexa&country=AT&bbox=...`
- `GET /v1/providers/{id}`
- `GET /v1/categories`

## What I would do with more time

1. Call all DEXA practices and ask about body composition, the required medical reason and the self-pay price.
2. Close the known gaps in blood labs (see [Limits](#limits)):
   - **Search city by city:** Graz, Linz, Salzburg and Innsbruck, and Geneva, Lausanne and Lugano. The map does not show a blood lab there yet.
   - **Search in the local language:** French in Geneva and Lausanne ("prise de sang sans ordonnance"), Italian in Lugano. German search terms hardly find these labs.
3. Work through the whole [search plan](#searching-with-a-fixed-plan): the AI suggests providers and explains whether the service fits. A person approves every suggestion before it goes on the map.
4. Point "Fehler melden" (report an error) to a company email address (`REPORT_EMAIL` in `app.js`). For now the link opens a GitHub issue, for which clients need an account.
5. For live use, choose a tile provider with a contract or Google Maps, because the OSM servers are only meant for light use. What Google Maps requires is described in [VORGEHEN.en.md](VORGEHEN.en.md#6-open-questions-for-you).

## Project structure

```
index.html, styles.css, app.js   map
VORGEHEN.md                      reasoning, problems, role of AI
README.en.md, VORGEHEN.en.md     English versions
.github/workflows/               daily check of the sources
data/                            providers, rejected candidates, country borders
schema/                          JSON schema and API draft
search/                          search plan, instructions for the AI, log
scripts/                         scraper, geocoding, validation, source check
tests/                           tests for data, validation and scraper
vendor/                          Leaflet and Leaflet.markercluster
```

`scripts/build.py` bundles everything into a single `laborsuche.html` that can be passed on.

## Licences

Map data: © OpenStreetMap contributors (ODbL). Leaflet: BSD-2-Clause. Leaflet.markercluster: MIT. Country borders: Natural Earth (public domain) via world-atlas.
