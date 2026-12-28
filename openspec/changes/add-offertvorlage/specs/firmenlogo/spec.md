## ADDED Requirements

### Requirement: Logo ersetzen
Admins MUST das Logo in den Einstellungen durch Hochladen, Ziehen oder Einfügen aus der Zwischenablage ersetzen können. Das neue Logo MUST überall erscheinen, wo die App das Logo zeigt.

#### Scenario: Aus der Zwischenablage
- **WHEN** ein Admin ein kopiertes Bild auf der Seite Einstellungen einfügt
- **THEN** erscheint es als Logo in der Kopfzeile, bei der Anmeldung und auf der Offerte

#### Scenario: Weisser Hintergrund
- **WHEN** das Bild einen weissen Hintergrund hat
- **THEN** wird er durchsichtig, und leerer Rand fällt weg

#### Scenario: Ungeeignete Datei
- **WHEN** die Datei kein lesbares Bild im Format PNG, JPG, WebP oder SVG oder grösser als 4 MB ist
- **THEN** bleibt das bisherige Logo und die App nennt den Grund

### Requirement: Zurück zum Standardlogo
Admins MUST zum mitgelieferten Logo zurückkehren können.

#### Scenario: Zurücksetzen
- **WHEN** ein Admin «Standardlogo verwenden» wählt
- **THEN** zeigt die App wieder das mitgelieferte Logo
