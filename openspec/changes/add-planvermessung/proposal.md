# Raum aus einem Plan vermessen

## Why
Der Auftraggeber möchte die Vermassung «ab Karte oder von Fotos» umsetzen. Ein bemasster Grundriss ist deutlich genauer
als Fotos, weil die Masse angeschrieben sind.

## What Changes
- Im Schritt «Raum» wählt die Person Plan oder Fotos als Quelle.
- Bei einem Plan liest die KI die Innenmasse eines Raums ab und schlägt sie vor. Prüfen, Korrigieren und Übernehmen
  laufen gleich wie bei Fotos.
- Bei Plänen mit mehreren Räumen nennt die Person den gesuchten Raum.

## Capabilities
### New Capabilities
- `planvermessung`: Raummasse aus einem Grundriss ablesen

### Modified Capabilities
Keine. Einwilligung, Kennzeichnung, Kontingent und Betrieb ohne Schlüssel gelten wie in `fotovermessung`.

## Entscheide
- Der Auftraggeber will die Vermassung nun einsetzen (28.12.2026). Das löst «vorerst ohne KI-Dienst» ab.

## Offene Fragen
- «Karte» ist als Grundriss verstanden, nicht als Landkarte mit Gebäudeumriss. Das ist noch nicht bestätigt.

## Impact
Route `/api/projekte/[id]/vermessung`, Dialog im Schritt «Raum», Abhängigkeit `sharp`. Keine Änderung an der Datenbank.
