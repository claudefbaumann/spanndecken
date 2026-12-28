## ADDED Requirements

### Requirement: Barrierearme Bedienung
Die App MUST sich an WCAG 2.2 Stufe AA ausrichten: vollständige Tastaturbedienung, sichtbarer Fokus, beschriftete Felder, ausreichender Kontrast.

#### Scenario: Tastatur
- **WHEN** eine Person nur die Tastatur benutzt
- **THEN** kann sie ein Projekt anlegen, konfigurieren und anfragen

### Requirement: Mobil nutzbar
Die App MUST ab 360 px Breite ohne waagrechtes Scrollen der Seite bedienbar sein.

#### Scenario: Smartphone
- **WHEN** der Konfigurator auf einem Smartphone geöffnet wird
- **THEN** sind Modell, Eingaben und Richtpreis erreichbar

### Requirement: Zugriffsschutz in der Datenbank
Jede Tabelle und jeder Dateispeicher MUST durch Row Level Security geschützt sein, unabhängig von der Oberfläche.

#### Scenario: Direkter Datenbankzugriff
- **WHEN** ein angemeldeter Benutzer die Programmierschnittstelle direkt aufruft
- **THEN** erhält und ändert er nur, was ihm auch die App erlaubt

### Requirement: Sichere Verarbeitung
Alle Eingaben MUST auf dem Server geprüft werden. Antworten tragen eine strikte Content Security Policy und gängige Sicherheits-Header. Geheime Schlüssel gelangen weder in den Browser noch ins Repository.

#### Scenario: Manipulierte Eingabe
- **WHEN** eine Anfrage ungültige Werte oder unbekannte Felder enthält
- **THEN** speichert der Server sie nicht

### Requirement: Automatische Prüfungen
Jede Änderung MUST vor dem Zusammenführen Typprüfung, Lint, Rechentests, Zugriffstests und einen Browsertest des Hauptablaufs bestehen.

#### Scenario: Fehlerhafte Änderung
- **WHEN** eine Änderung einen Test verletzt
- **THEN** wird der Pull Request als fehlgeschlagen angezeigt
