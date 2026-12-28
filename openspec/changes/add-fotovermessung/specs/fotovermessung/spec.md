## ADDED Requirements

### Requirement: Fotos mit Referenzmass
Benutzer MUST pro Raum ein bis acht Fotos hochladen und dazu ein bis drei bekannte Masse mit Beschreibung und Länge angeben können.

#### Scenario: Ohne Referenzmass
- **WHEN** Fotos vorhanden sind, aber kein vollständiges Referenzmass
- **THEN** lässt sich die Auswertung nicht starten, und die App sagt, was fehlt

#### Scenario: Aufnahmeort
- **WHEN** ein Foto hochgeladen wird
- **THEN** speichert die App eine verkleinerte Fassung ohne Aufnahmeort

### Requirement: Einwilligung
Die App MUST Fotos nur nach ausdrücklicher Zustimmung an den KI-Dienst senden und dabei Anbieter, Zweck und Aufbewahrung nennen.

#### Scenario: Keine Zustimmung
- **WHEN** die Zustimmung fehlt
- **THEN** werden keine Fotos an den Dienst gesendet

### Requirement: Vorschlag prüfen
Die App MUST Raumform, Seitenlängen, Höhe und vorhandene Leuchten mit Unsicherheit und Begründung vorschlagen und MUST NOT einen Wert ohne Bestätigung der Person übernehmen.

#### Scenario: Korrigieren und übernehmen
- **WHEN** die Person einen vorgeschlagenen Wert ändert und den Vorschlag übernimmt
- **THEN** gelten die geänderten Werte für Preis und 3D-Modell

#### Scenario: Verwerfen
- **WHEN** die Person den Vorschlag verwirft
- **THEN** bleibt der Raum unverändert

#### Scenario: Fotos genügen nicht
- **WHEN** sich der Raum aus den Fotos nicht schätzen lässt
- **THEN** erklärt die App den Grund und nennt, welche Aufnahmen helfen

### Requirement: Schätzung kennzeichnen
Die App MUST übernommene Masse im Projekt und auf der Richtofferte als Schätzung kennzeichnen, bis die Person sie als geprüft markiert.

#### Scenario: Richtofferte
- **WHEN** ein Raum geschätzte Masse enthält
- **THEN** steht auf der Richtofferte, dass sie vor der Bestellung vor Ort zu messen sind

### Requirement: Zugriff und Kosten begrenzen
Die Auswertung MUST angemeldeten Personen mit Schreibrecht am Projekt vorbehalten sein und auf 10 pro Benutzer und 50 insgesamt innert 24 Stunden begrenzt sein.

#### Scenario: Fremdes Projekt
- **WHEN** jemand eine Auswertung für ein fremdes Projekt verlangt
- **THEN** wird sie abgewiesen, ohne den KI-Dienst aufzurufen

#### Scenario: Kontingent erreicht
- **WHEN** das Kontingent ausgeschöpft ist
- **THEN** startet keine weitere Auswertung, und die App verweist auf die Eingabe von Hand

### Requirement: Betrieb ohne KI-Dienst
Die App MUST ohne eingerichteten KI-Dienst uneingeschränkt nutzbar bleiben und die Funktion für Benutzer ausblenden.

#### Scenario: Schlüssel fehlt
- **WHEN** kein Schlüssel hinterlegt ist
- **THEN** sehen Benutzer die Funktion nicht und Admins einen Hinweis zur Einrichtung
