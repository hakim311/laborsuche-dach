# Approach and reasoning

[Deutsche Version](VORGEHEN.md)

This file describes how the project came about. The technology and data model are covered in the [README](README.en.md).

## 1. Understanding the task

I assume that most clients are healthy and come without a doctor's appointment. For them it matters not only where an examination is available, but also whether they will be accepted there. Each examination therefore has its own condition:

| Examination | Condition |
| --- | --- |
| DEXA | Must measure body fat and muscle mass, not only bone density |
| Blood test | Self-pay, without a referral |

This led to what the app should do beyond the task:

| Client's question | The app's answer |
| --- | --- |
| Which provider is nearest to me? | Search by address or location, sorted by distance |
| Can I go there today? | Today's opening hours, where the provider publishes them |
| What do I do if something is wrong? | "Fehler melden" (report an error) for every provider, because checked data goes out of date |

## 2. Start small, then expand

At least one region was required. The start was Bavaria plus Tyrol, with 18 providers. Only when the process worked was the rest of Germany, Austria and Switzerland added, with the same rules for every entry.

## 3. When in doubt, leave it out

- If a practice only mentions bone density, it does not go on the map.
- If information is missing, it says `unclear`. A guessed yes would send clients there for nothing.
- Rejected candidates stay in `data/excluded.json` with a reason, so that the selection can be followed.

## 4. What was surprising along the way

| Problem | How it was handled |
| --- | --- |
| According to the German Commission on Radiological Protection, DEXA without a medical reason is not permitted in Germany | Notice in the app and a separate field `indicationRequired` |
| No DEXA provider with body composition could be confirmed in Munich | Region expanded instead of loosening the criteria |
| A search result advertised a blood test that the live page no longer showed | Not included |
| The address search found the wrong square for a lab in Vienna | Result compared with the request and corrected |
| A later check found a price at FitExpert that was missing in the data, and a source link that was not specific enough for a practice in Cologne | Both corrected |
| The map stayed empty when `index.html` was opened directly | Added a clear message with the correct link |

### Spot check: was anything missed?

At my request, Claude searched five cities again for DEXA body composition on 29 December 2026 and only compared the results with the list afterwards.

| City | Valid providers found | Already in the list |
| --- | --- | --- |
| Munich | 0 | 0 |
| Cologne | 2 | 2 |
| Leipzig | 0 | 0 |
| Vienna | 5 | 5 |
| Zurich | 2 | 2 |
| **Total** | **9** | **9** |

- **No new provider** was added. Three other results did not meet the rules. For example, a studio in Munich was listed in a directory under "DEXA/Body Scan", but according to its description it measures with a weak electric current (BIA).
- **Limits:** the spot check covers only five cities and no blood tests. It did not find one Zurich provider from the list (FitExpert). It is a good sign, but not proof of completeness.
- **Next step:** check all cities in the three countries with more than 100,000 inhabitants using the same search terms, and log every search.

## 5. The role of AI

Claude did the research, code and documentation according to my instructions. I tested the application locally, ran the scraper against the real website (38 locations, no differences), published the project and questioned unclear points.

AI results can be wrong. That is why every entry has a source and a check date, and scripts check the data automatically.

## 6. Open questions for you

1. How do you deal with the fact that DEXA needs a medical reason in Germany?
2. Should providers with unclear self-pay rules stay visible, or only appear after a phone call?
3. Which regions matter most to your clients?
4. Should the map stay on OpenStreetMap or move to Google Maps? OpenStreetMap needs no account. For Google Maps I would need the following from you: a Google Cloud account with billing, an API key restricted to your website, the expected number of visitors, a cost limit and a decision on data protection. The provider data, filters and pins could stay the same.
