## ADDED Requirements

### Requirement: Admins über Anfragen informieren
Die App MUST alle Admins mit bestätigter Adresse per E-Mail informieren, wenn ein Benutzer eine Offerte anfragt.

#### Scenario: Neue Anfrage
- **WHEN** ein Benutzer eine Offerte anfragt
- **THEN** erhält jeder Admin eine eigene E-Mail mit Projekt, Kunde, Ort und Link zur Prüfseite

#### Scenario: Wiederholte Anfrage
- **WHEN** ein Benutzer dasselbe Projekt innert einer Stunde zurückzieht und erneut anfragt
- **THEN** geht keine weitere E-Mail an die Admins

### Requirement: Kunden über die Freigabe informieren
Die App MUST den Kunden per E-Mail informieren, wenn ein Admin seine Offerte freigibt, und den Versand auf der Prüfseite anzeigen.

#### Scenario: Freigabe
- **WHEN** ein Admin eine Offerte freigibt
- **THEN** erhält der Kunde eine E-Mail mit Link zur Offerte und die Prüfseite zeigt den Zeitpunkt des Versands

#### Scenario: Versand scheitert
- **WHEN** die E-Mail nicht verschickt werden kann
- **THEN** bleibt die Offerte freigegeben und der Admin kann die E-Mail erneut senden

### Requirement: Adressen schützen
Benutzer MUST NOT über die App oder die Datenbank an die Adressen der Admins gelangen.

#### Scenario: Direkter Zugriff
- **WHEN** ein Benutzer die Empfänger direkt in der Datenbank abfragen will
- **THEN** wird der Zugriff verweigert
