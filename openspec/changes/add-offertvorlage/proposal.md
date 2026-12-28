# Offerte nach Vorlage und änderbares Logo

## Why
Vorgaben des Auftraggebers vom 28.12.2026: Die Offerte soll wie eine gelieferte Briefofferte aus einer anderen Branche
aufgebaut sein. Das Logo muss änderbar sein, durch Hochladen oder Kopieren und Einfügen.

## What Changes
- Alle Seiten sind auf dem Smartphone bedienbar, hoch und quer (Vorgabe vom 28.12.2026).
- Die Offerte ist ein Geschäftsbrief: Briefkopf, Empfänger, Ort und Datum, Offertnummer, Objekt und Auftrag, Anrede,
  nummerierte Positionen, Total ohne MWST, MWST, Total inkl. MWST, Schlusstext und Unterschrift.
- Freigegebene Offerten erhalten eine fortlaufende Nummer pro Jahr.
- Einleitung, Schlusstext und Name für die Unterschrift sind in den Einstellungen änderbar.
- Benutzer können Strasse und Hausnummer angeben.
- Admins ersetzen das Logo in den Einstellungen.

Name, Logo, Texte und Preise der Vorlage gehören einem anderen Betrieb und werden nicht übernommen.

## Capabilities
### New Capabilities
- `offertdokument`: Aufbau, Nummer und Texte der Offerte
- `firmenlogo`: Logo ersetzen und zurücksetzen
- `smartphone`: Bedienung auf kleinen Bildschirmen

## Impact
Migration `offer_document`, Seite `/projekte/[id]/offerte`, Einstellungen, Kopfzeile, Hilfe.
