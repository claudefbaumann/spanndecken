## ADDED Requirements

### Requirement: Datenbank bleibt aktiv
Der Betrieb MUST die Datenbank mehrmals täglich automatisch abfragen, damit sie nicht wegen Inaktivität pausiert wird.

#### Scenario: Ruhige Woche
- **WHEN** sieben Tage lang niemand die App benutzt
- **THEN** hat der Zeitplan die Datenbank an jedem dieser Tage mehrmals abgefragt

#### Scenario: Datenbank antwortet nicht
- **WHEN** die Abfrage fehlschlägt
- **THEN** meldet der Aufruf einen Fehler, der in den Protokollen sichtbar ist

### Requirement: Geschützter Aufruf
Der Aufruf MUST ein Geheimnis verlangen und MUST keine Projekt- oder Kundendaten zurückgeben.

#### Scenario: Fremder Aufruf
- **WHEN** jemand die Adresse ohne gültiges Geheimnis aufruft oder das Geheimnis nicht eingerichtet ist
- **THEN** wird der Aufruf mit 401 abgewiesen und die Datenbank nicht abgefragt
