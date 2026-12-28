## ADDED Requirements

### Requirement: Katalog pflegen
Admins MUST Bezeichnung, Einheit, Ansatz, Reihenfolge und Verfügbarkeit aller Katalogeinträge ändern und Einträge hinzufügen können.

#### Scenario: Preis ändern
- **WHEN** ein Admin einen Ansatz speichert
- **THEN** gilt er sofort für alle Entwürfe, aber nicht für bereits angefragte Projekte

#### Scenario: Option deaktivieren
- **WHEN** ein Admin eine Option deaktiviert
- **THEN** ist sie nicht mehr neu wählbar und bleibt in bestehenden Projekten erhalten

### Requirement: Einstellungen
Admins MUST Firmenangaben, MWST-Satz, Mindestbetrag und Grenzwert der Raumhöhe anpassen können.

#### Scenario: MWST-Satz
- **WHEN** ein Admin den Satz ändert
- **THEN** rechnen Entwürfe mit dem neuen Satz

### Requirement: Projekte aller Benutzer
Admins MUST alle Projekte suchen, öffnen, bearbeiten und ihren Status ändern können.

#### Scenario: Offerieren
- **WHEN** ein Admin ein angefragtes Projekt auf «Offeriert» setzt
- **THEN** sieht der Benutzer den neuen Status

### Requirement: Benutzerrollen
Admins MUST Benutzern die Admin-Rolle geben und entziehen können.

#### Scenario: Letzter Admin
- **WHEN** der letzten Person mit Admin-Rolle die Rolle entzogen würde
- **THEN** wird die Änderung abgelehnt

#### Scenario: Zugriff ohne Rolle
- **WHEN** ein Benutzer eine Admin-Seite aufruft oder Katalogdaten ändern will
- **THEN** verweigern App und Datenbank den Zugriff
