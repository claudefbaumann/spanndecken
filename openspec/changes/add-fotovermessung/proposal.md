# Raum aus Fotos vermessen

## Why
Der Auftraggeber möchte ein bis mehrere Fotos eines Raums samt Referenzmass hochladen, statt den Raum von Hand zu
erfassen. Die App soll daraus die Masse schätzen.

## What Changes
- Im Schritt «Raum» lassen sich Fotos und mindestens ein bekanntes Mass angeben.
- Eine KI schlägt Raumform, Seitenlängen, Höhe und vorhandene Leuchten vor.
- Die Person prüft und korrigiert den Vorschlag. Erst danach ändert er Preis und 3D-Modell.
- Geschätzte Masse bleiben im Projekt und auf der Richtofferte als Schätzung gekennzeichnet, bis sie geprüft sind.

## Capabilities
### New Capabilities
- `fotovermessung`: Raummasse aus Fotos und Referenzmass schätzen

### Modified Capabilities
Keine.

## Grenzen
- Fotos ergeben eine Schätzung für den Richtpreis und kein Mass für die Bestellung der Decke.
- Ein Raumscan wird nicht ausgewertet. Der Grundriss folgt in `add-planvermessung`.

## Entscheide
- Der Auftraggeber startet vorerst ohne KI-Dienst (28.12.2026). Die Funktion ist gebaut und bleibt ausgeblendet, bis ein
  Schlüssel für die Claude API hinterlegt ist. So entstehen keine Kosten. Abgelöst durch
  `add-planvermessung`: Die Vermassung soll nun zum Einsatz kommen.

## Offene Fragen
- Genügen 10 Auswertungen pro Benutzer und 50 insgesamt in 24 Stunden? Annahme: ja, zum Schutz vor hohen Kosten.

## Impact
Neue Tabelle `photo_measurements`, neue Dateiart `vermessung` mit Raumbezug, neue Route
`/api/projekte/[id]/vermessung`, Abhängigkeit `@anthropic-ai/sdk`, Umgebungsvariable `ANTHROPIC_API_KEY`.
