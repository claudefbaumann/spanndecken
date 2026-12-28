# Positionen, Rabatt und Skonto wie in echten Offerten

## Why
Vorgaben des Auftraggebers vom 28.12.2026: Die App soll eine gelieferte Offerte und die dazugehörige Rechnung für eine
Spanndecke auf den Rappen genau nachrechnen. Die Offerte der App soll aussehen wie die gelieferte.

## What Changes
- Neue Einträge im Katalog: Unterkonstruktion, Dreischichtbrett, Blende, Spotabdeckung, DALI-Interface, DALI-Trafo,
  Elektroarbeiten bauseits und Montagematerial.
- Mengen lassen sich aus Fläche, Umfang oder Anzahl Einbauspots übernehmen. Admins legen die Anzahl Anfahrten fest.
- Admins gewähren Rabatt je Position und Skonto auf das Zwischentotal.
- Der Betrag wird in zwei Schritten auf 5 Rappen gerundet und die Rundungsdifferenz ausgewiesen.
- Die Offerte übernimmt den Aufbau der gelieferten Spanndecken-Offerte. Das ersetzt die Vorlage aus `add-offertvorlage`.
- Der Hinweis auf Beispielpreise entfällt überall (Vorgabe vom 28.12.2026).
- Katalogeinträge tragen Bezeichnung, Produktcode und Beschreibung für die Offerte.

Preise, Firmen- und Bankangaben aus den Belegen stehen nur in der Datenbank, nicht in diesem öffentlichen Repository.

## Capabilities
### New Capabilities
- `offertpositionen`: Positionen, Rabatt, Skonto, Rundung und Darstellung

## Impact
Datenbank (`projects`, `settings`, `catalog_items`), Kalkulation, Prüfseite, Katalog, Einstellungen, Offerte, Hilfe
