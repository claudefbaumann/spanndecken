## ADDED Requirements

### Requirement: Verbrauchter Link
Die App MUST bei einem ungültigen Link aus einer E-Mail erklären, was die Person als Nächstes tun kann, und einen neuen Link anbieten.

#### Scenario: Bestätigungslink schon verwendet
- **WHEN** eine Person einen bereits verwendeten oder abgelaufenen Bestätigungslink öffnet
- **THEN** sieht sie, dass sie sich vielleicht schon anmelden kann, und einen Verweis zum Anfordern eines neuen Links

#### Scenario: Passwortlink schon verwendet
- **WHEN** eine Person einen bereits verwendeten oder abgelaufenen Link zum Zurücksetzen des Passworts öffnet
- **THEN** wird sie zum Anfordern eines neuen Passwortlinks geführt

#### Scenario: Neuer Bestätigungslink
- **WHEN** eine Person einen neuen Bestätigungslink verlangt
- **THEN** ist die Antwort für bekannte, unbekannte und schon bestätigte Adressen dieselbe
