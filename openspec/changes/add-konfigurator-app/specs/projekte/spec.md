## ADDED Requirements

### Requirement: Projekte verwalten
Benutzer MUST eigene Projekte anlegen, öffnen, umbenennen, duplizieren und löschen können. Der Bereich mit den eigenen Projekten heisst «Meine Projekte», jener der Verwaltung mit den Projekten aller Benutzer «Projekte».

#### Scenario: Löschen
- **WHEN** ein Benutzer ein Projekt löschen will
- **THEN** wird es erst nach einer Bestätigung samt Dateien entfernt

### Requirement: Dauerhafte Speicherung
Die App MUST Änderungen automatisch speichern und den Speicherstand anzeigen.

#### Scenario: Neu laden
- **WHEN** nach der Anzeige «Gespeichert» die Seite neu geladen wird
- **THEN** ist die Konfiguration unverändert vorhanden

#### Scenario: Gleichzeitige Bearbeitung
- **WHEN** das Projekt inzwischen an anderer Stelle geändert wurde
- **THEN** wird nichts überschrieben und die Person zum Neuladen aufgefordert

### Requirement: Nur eigene Projekte
Benutzer MUST ausschliesslich ihre eigenen Projekte und Dateien sehen und ändern können; Admins alle.

#### Scenario: Fremde Projektadresse
- **WHEN** ein Benutzer die Adresse eines fremden Projekts öffnet
- **THEN** erscheint «Nicht gefunden»

### Requirement: Richtofferte anfragen
Benutzer MUST ein vollständiges Projekt anfragen können. Der Status ist einer von Entwurf, Angefragt, Offeriert, Angenommen oder Abgelehnt.

#### Scenario: Anfrage
- **WHEN** ein Benutzer ein vollständiges Projekt anfragt
- **THEN** wird es angefragt, ist für ihn schreibgeschützt und zeigt ihm bis zur Freigabe die Preise der Anfrage

#### Scenario: Anfrage zurückziehen
- **WHEN** ein Benutzer eine noch nicht offerierte Anfrage zurückzieht
- **THEN** ist das Projekt wieder ein Entwurf mit aktuellen Preisen

### Requirement: Dateien
Benutzer MUST Grundrisse, Fotos des Bestands, Fotos von Einbauten und ein Druckmotiv als Bild oder PDF bis 10 MB hochladen und löschen können.

#### Scenario: Unzulässige Datei
- **WHEN** eine zu grosse Datei oder ein anderer Dateityp gewählt wird
- **THEN** wird sie mit einem verständlichen Hinweis abgelehnt
