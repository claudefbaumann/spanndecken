## ADDED Requirements

### Requirement: 3D-Modell der Konfiguration
Die App MUST den gewählten Raum mit Form, Raumhöhe, Abhängehöhe, Oberfläche, Farbe, Bedruckung, Perforation, Licht und Einbauten als 3D-Modell zeigen und Änderungen sofort übernehmen.

#### Scenario: Hochglanz
- **WHEN** die Oberfläche von matt auf hochglanz wechselt
- **THEN** spiegelt die Decke den Raum sichtbar

#### Scenario: Automatische Anordnung
- **WHEN** Leuchten oder Einbauten erfasst sind
- **THEN** werden sie innerhalb der Raumform gleichmässig verteilt und als Vorschlag bezeichnet

### Requirement: 360-Grad-Betrachtung
Das Modell MUST sich mit Maus, Finger und Tastatur rundum drehen und zoomen lassen und eine automatische Drehung sowie die Ansichten von unten, im Raum und von oben anbieten.

#### Scenario: Drehen
- **WHEN** die Person das Modell waagrecht zieht
- **THEN** dreht es sich ohne Anschlag um 360 Grad

#### Scenario: Reduzierte Bewegung
- **WHEN** das Betriebssystem reduzierte Bewegung verlangt
- **THEN** startet keine automatische Drehung und Ansichten wechseln ohne Animation

### Requirement: Ersatz ohne WebGL
Ohne WebGL MUST der Konfigurator bedienbar bleiben und statt des Modells einen Hinweis zeigen.

#### Scenario: WebGL fehlt
- **WHEN** der Browser kein WebGL bereitstellt
- **THEN** erscheint ein Hinweis, und Eingaben und Kalkulation funktionieren weiter
