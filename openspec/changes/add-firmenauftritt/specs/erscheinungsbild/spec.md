## ADDED Requirements

### Requirement: Logo
Die App MUST das unveränderte Logo der Spanndecke Schweiz GmbH in der Kopfzeile und auf der Richtofferte zeigen.

#### Scenario: Smartphone
- **WHEN** die App auf einem schmalen Bildschirm geöffnet wird
- **THEN** steht in der Kopfzeile das «S» aus dem Logo, damit die Navigation Platz hat

#### Scenario: Richtofferte drucken
- **WHEN** die Richtofferte gedruckt wird
- **THEN** ist das vollständige Logo darauf zu sehen

### Requirement: Farben
Die App MUST die Farben der Firmenwebsite verwenden und dabei für Text einen Kontrast von mindestens 4.5:1 einhalten.

#### Scenario: Text auf Gold
- **WHEN** Text auf goldenem Grund steht
- **THEN** ist er anthrazit und nicht weiss

### Requirement: Logo in den Einstellungen
Die Einstellungen MUST das Logo freigestellt auf weissem Hintergrund bei den Firmenangaben zeigen, so wie es auf der Offerte erscheint.

#### Scenario: Einstellungen öffnen
- **WHEN** ein Admin die Einstellungen öffnet
- **THEN** sieht er das Logo über Name, Adresse, Telefon und E-Mail der Firma
