## ADDED Requirements

### Requirement: Masse aus einem Plan
Benutzer MUST die Masse eines Raums aus einem Grundriss als PDF, JPG, PNG oder WebP ablesen lassen können. Ein Referenzmass ist dabei freiwillig.

#### Scenario: Bemasster Plan
- **WHEN** die Person einen lesbaren, bemassten Plan auswerten lässt
- **THEN** schlägt die App Raumform und Innenmasse vor und nennt die abgelesenen Zahlen

#### Scenario: Schon hochgeladener Grundriss
- **WHEN** beim Projekt bereits ein Grundriss liegt
- **THEN** kann die Person ihn ohne neuen Upload auswerten

#### Scenario: Plan ohne Masse
- **WHEN** im Plan keine Masse stehen und kein Referenzmass angegeben ist
- **THEN** übernimmt die App nichts und erklärt, was fehlt

### Requirement: Raum bestimmen
Die App MUST den gesuchten Raum abfragen und MUST NOT bei mehreren Räumen selbst einen auswählen.

#### Scenario: Mehrere Räume ohne Angabe
- **WHEN** der Plan mehrere Räume zeigt und keiner genannt ist
- **THEN** nennt die App die lesbaren Räume und bittet um eine Auswahl

### Requirement: Vorschlag aus dem Plan prüfen
Die App MUST Planmasse gleich wie Fotomasse zur Prüfung vorlegen und nach dem Übernehmen als nicht nachgemessen kennzeichnen.

#### Scenario: Übernehmen
- **WHEN** die Person den Vorschlag aus dem Plan übernimmt
- **THEN** gelten die Werte für Preis und 3D-Modell, und der Raum bleibt bis zur Kontrolle vor Ort gekennzeichnet

### Requirement: Einwilligung und Umfang
Die App MUST einen Plan nur nach ausdrücklicher Zustimmung an den KI-Dienst senden und zu umfangreiche PDF ablehnen.

#### Scenario: Quelle gewechselt
- **WHEN** die Person zwischen Plan und Fotos wechselt
- **THEN** muss sie der Weitergabe neu zustimmen

#### Scenario: Zu umfangreiches PDF
- **WHEN** ein PDF den zulässigen Umfang überschreitet
- **THEN** wertet die App es nicht aus und bittet um die Seite mit dem Raum
