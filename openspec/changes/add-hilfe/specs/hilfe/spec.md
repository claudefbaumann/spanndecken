## ADDED Requirements

### Requirement: Hilfe im Menü
Die App MUST angemeldeten Personen im Hauptmenü eine verständliche Anleitung zu allen Funktionen anbieten, die sie nutzen können.

#### Scenario: Benutzer
- **WHEN** ein Benutzer ohne Admin-Rolle die Hilfe öffnet
- **THEN** sieht er nur die Teile zu Projekten, Offerten und Konto, ohne Hinweis auf die Verwaltung

#### Scenario: Admin
- **WHEN** ein Admin die Hilfe öffnet
- **THEN** sieht er zusätzlich die Anleitung zur Verwaltung

### Requirement: Aktuelle Hilfe
Die Hilfe MUST den veröffentlichten Stand der App beschreiben. Jede Änderung an der Spezifikation, die Bedienung oder Ablauf betrifft, MUST die Hilfe in derselben Änderung nachführen.

#### Scenario: Ausgeschaltete Funktion
- **WHEN** die Vermassung aus Plan oder Fotos ausgeschaltet ist
- **THEN** erscheint sie auch in der Hilfe nicht
