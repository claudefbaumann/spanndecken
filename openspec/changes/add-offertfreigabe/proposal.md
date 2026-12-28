# Offertanfragen prüfen und freigeben

## Why
Vorgabe des Auftraggebers vom 28.12.2026: Admins sollen Preise einfach pflegen, Offertanfragen sehen, kontrollieren,
anpassen und freigeben. Mit der Freigabe werden die dann gültigen Preise mit der Offerte abgelegt, damit spätere
Preisänderungen sie nicht verfälschen. Neue Admins kommen aus der Liste der Registrierten und nur durch einen Admin dazu.

## What Changes
- Neue Ansicht «Offertanfragen» mit Prüfseite je Anfrage.
- Ansätze lassen sich für eine einzelne Offerte anpassen, ohne den Katalog zu ändern.
- Die Freigabe legt die gültigen Preise ab und sperrt die Offerte. Bisher wurden die Preise der Anfrage übernommen.
- Preise im Katalog lassen sich überschreiben oder mit Pfeilen ändern.
- Die Seite «Benutzer» trennt Administratoren und Registrierte und hat eine Suche.

## Capabilities
### New Capabilities
- `offertfreigabe`: Anfragen prüfen, anpassen, freigeben, ablehnen

### Modified Capabilities
- `administration`: Preise mit Pfeilen, Admins aus der Liste der Registrierten
- `projekte`: Preise bei Anfrage und Freigabe

## Annahmen
- «Anpassen» umfasst die Konfiguration und die Ansätze der einzelnen Offerte.
- Ein Pfeil ändert den Ansatz um einen Franken.
- Bis zur Freigabe sieht der Kunde die Preise vom Zeitpunkt seiner Anfrage, der Admin die aktuellen.

## Nicht enthalten
- E-Mail an Admins bei neuen Anfragen und an Kunden bei der Freigabe.
- Annahme der Offerte durch den Kunden in der App; ein Admin erfasst sie.

## Impact
Datenbank: neue Spalten und neuer Trigger auf `projects`. Bestehende Entwürfe sind nicht betroffen.
