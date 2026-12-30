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

## 2. Gleiche Regeln für alle Regionen

Verlangt war mindestens eine Region. Die Liste umfasst Deutschland, Österreich und die Schweiz, und für jeden Eintrag gelten dieselben Regeln. So lassen sich weitere Regionen ergänzen, ohne dass die Qualität sinkt.

## 3. Im Zweifel nicht aufnehmen

- Nennt eine Praxis nur Knochendichte, kommt sie nicht auf die Karte.
- Fehlt eine Angabe, steht dort `unclear`. Ein geratenes Ja würde Kunden umsonst losschicken.
- Verworfene Kandidaten bleiben mit Begründung in `data/excluded.json`, damit die Auswahl nachvollziehbar ist.

## 4. Was unterwegs überrascht hat

| Problem | Umgang damit |
| --- | --- |
| DEXA ohne medizinischen Grund ist in Deutschland laut Strahlenschutzkommission nicht zulässig | Hinweis in der App und eigenes Feld `indicationRequired` |
| In München ließ sich kein DEXA-Anbieter mit Body Composition belegen | Die Regeln blieben streng, deshalb zeigt die Karte dort keinen |
| Ein Suchtreffer warb mit einem Bluttest, den die Live-Seite nicht mehr zeigte | Nicht aufgenommen |
| Die Adresssuche fand für ein Wiener Labor den falschen Platz | Treffer mit der Adresse verglichen und korrigiert |

## 5. Rolle der KI

Recherche, Code und Dokumentation hat Claude nach meinen Vorgaben erstellt. Ich habe entschieden, was die Anwendung können soll, zum Beispiel die Suche nach dem nächsten Anbieter, die heutigen Öffnungszeiten, das Melden von Fehlern und die tägliche Prüfung. Außerdem habe ich mich für OpenStreetMap statt Google Maps entschieden, die Anwendung lokal getestet, das Projekt veröffentlicht und unklare Stellen hinterfragt.

KI-Ergebnisse können falsch sein. Deshalb hat jeder Eintrag eine Quelle und ein Prüfdatum. Skripte prüfen täglich das Format und die Quellen, ersetzen aber nicht das Urteil eines Menschen.

## 6. Offene Fragen an euch

1. Wie geht ihr damit um, dass DEXA in Deutschland eine medizinische Indikation braucht? Hilfreich wäre zum Beispiel ein Filter für Kunden ohne medizinischen Grund.
2. Sollen Anbieter mit ungeklärter Selbstzahler-Regelung sichtbar bleiben oder erst nach einem Anruf erscheinen?
3. Welche Regionen sind für eure Kunden am wichtigsten?
4. Soll die Karte bei OpenStreetMap bleiben oder auf Google Maps umgestellt werden? OpenStreetMap braucht kein Konto. Für Google Maps bräuchte ich von euch ein Google-Cloud-Konto mit Abrechnung, einen auf eure Website beschränkten API-Schlüssel, die erwarteten Besucherzahlen, ein Kostenlimit und eine Entscheidung zum Datenschutz. Anbieterdaten, Filter und Pins könnten gleich bleiben.
