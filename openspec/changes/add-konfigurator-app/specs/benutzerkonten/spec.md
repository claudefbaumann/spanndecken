## ADDED Requirements

### Requirement: Registrierung mit E-Mail
Die App MUST eine Registrierung mit Name, E-Mail und Passwort anbieten und die E-Mail-Adresse bestätigen lassen, bevor das Konto nutzbar ist.

#### Scenario: Erfolgreiche Registrierung
- **WHEN** eine Person gültige Angaben absendet
- **THEN** erhält sie einen Bestätigungslink und nach dessen Aufruf Zugang zu ihren Projekten

#### Scenario: Zu kurzes Passwort
- **WHEN** das Passwort weniger als 10 Zeichen hat
- **THEN** wird die Registrierung mit einem verständlichen Hinweis beim Feld abgelehnt

#### Scenario: Adresse schon registriert
- **WHEN** die E-Mail-Adresse bereits ein Konto hat
- **THEN** ist die Antwort dieselbe wie bei einer neuen Adresse

### Requirement: Geschützter Zugang
Die App MUST Projekte und Verwaltung nur angemeldeten Personen zeigen.

#### Scenario: Aufruf ohne Anmeldung
- **WHEN** eine nicht angemeldete Person eine geschützte Seite öffnet
- **THEN** wird sie zur Anmeldung geleitet und danach auf die gewünschte Seite

### Requirement: Passwort zurücksetzen
Die App MUST ein vergessenes Passwort über einen Link per E-Mail zurücksetzen lassen.

#### Scenario: Unbekannte Adresse
- **WHEN** für eine unbekannte Adresse ein Link verlangt wird
- **THEN** ist die Antwort dieselbe wie bei einer bekannten Adresse

#### Scenario: Versand scheitert
- **WHEN** der Mailversand für einen Bestätigungslink oder ein neues Passwort scheitert
- **THEN** bleibt die Antwort gleich, nennt die nächsten Schritte, falls nichts ankommt, und der Fehler steht im Serverprotokoll

### Requirement: Rollen
Die App MUST die Rollen Benutzer und Admin unterscheiden. Neue Konten sind immer Benutzer.

#### Scenario: Selbsternennung
- **WHEN** ein Benutzer versucht, seine eigene Rolle auf Admin zu setzen
- **THEN** lehnt die Datenbank die Änderung ab
