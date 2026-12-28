## ADDED Requirements

### Requirement: Logo
Die App MUST das Logo der Firma in der Kopfzeile und auf der Richtofferte zeigen.

#### Scenario: Smartphone
- **WHEN** die App auf einem schmalen Bildschirm geöffnet wird
- **THEN** steht das Logo in der Kopfzeile über der Navigation

#### Scenario: Richtofferte drucken
- **WHEN** die Richtofferte gedruckt wird
- **THEN** ist das vollständige Logo darauf zu sehen

### Requirement: Farben
Die App MUST die Farben der Firmenwebsite verwenden und dabei für Text einen Kontrast von mindestens 4.5:1 einhalten.

#### Scenario: Text auf Gold
- **WHEN** Text auf goldenem Grund steht
- **THEN** ist er anthrazit und nicht weiss

### Requirement: Logo in den Einstellungen
Die Einstellungen MUST das Logo freigestellt auf weissem Hintergrund zeigen, wie auf der Offerte, und auf Gold, wie in der Kopfzeile.

#### Scenario: Einstellungen öffnen
- **WHEN** ein Admin die Einstellungen öffnet
- **THEN** sieht er das Logo über Name, Adresse, Telefon und E-Mail der Firma
