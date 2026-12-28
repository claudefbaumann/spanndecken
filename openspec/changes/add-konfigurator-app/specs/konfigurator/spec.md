## ADDED Requirements

### Requirement: Grunddaten
Der Konfigurator MUST PLZ, Ort, Stockwerk und Parkmöglichkeit erfassen. Die PLZ ist für die Anfrage Pflicht.

#### Scenario: Ungültige PLZ
- **WHEN** die PLZ nicht aus vier Ziffern besteht
- **THEN** erscheint ein Hinweis beim Feld

### Requirement: Mehrere Räume
Ein Projekt MUST einen oder mehrere benannte Räume enthalten können.

#### Scenario: Weiterer Raum
- **WHEN** «Raum hinzufügen» gewählt wird
- **THEN** entsteht ein weiterer Raum, der separat konfiguriert und kalkuliert wird

### Requirement: Raumform und Masse
Der Konfigurator MUST die Formen Rechteck, L, U und Freiform anbieten und daraus Fläche, Umfang und Ecken berechnen. Gemessene Werte für Fläche und Umfang können die berechneten ersetzen; zusätzliche Ecken für Rohre und Ausklinkungen werden dazugezählt.

#### Scenario: Rechteck
- **WHEN** ein Rechteck von 5 m auf 4 m erfasst wird
- **THEN** ergeben sich 20 m², 18 m und 4 Ecken

#### Scenario: Freiform
- **WHEN** ein Eckpunkt im Grundriss mit Maus, Finger oder Pfeiltasten verschoben wird
- **THEN** passen sich Masse, Preis und 3D-Modell sofort an

### Requirement: Höhen
Der Konfigurator MUST die Raumhöhe roh in cm und eine Abhängehöhe erfassen. Zu Beginn stehen 2.5, 4.5, 6.5, 10 und 20 cm oder mehr zur Wahl.

#### Scenario: Wahl der Abhängehöhe
- **WHEN** eine andere Abhängehöhe gewählt wird
- **THEN** ändern sich Preis und Lage der Decke im 3D-Modell

### Requirement: Deckenfinish
Der Konfigurator MUST Oberfläche (matt, seidenmatt, hochglanz), Farbe samt Wunschfarbe, Mikroperforation und Bedruckung erfassen.

#### Scenario: Wunschfarbe
- **WHEN** eine andere Farbe als die Standardfarbe gewählt wird
- **THEN** erscheint sie im 3D-Modell und der Farbzuschlag in der Kalkulation

### Requirement: Licht und Extras
Der Konfigurator MUST Mengen erfassen für beleuchtete Schattenfuge, indirekten Lichtkanal und Lichttrennprofil (m), Einbauspot Standard und DALI, Lampenstellen bis 150 mm und ab 151 mm (Stk.), Akustikschaumstoff (m²), Brandmelder, Lüftungsauslass, Abluftventil, Notausgangsschild, Notlicht, Bewegungsmelder, andere Einbauten (Stk.) sowie indirekte Zu- und Abluft mittels Kanal (m).

#### Scenario: Keine Lichtlösung
- **WHEN** alle Mengen null sind
- **THEN** ist die Konfiguration trotzdem gültig

### Requirement: Kontakt
Der Konfigurator MUST Name, Vorname, Telefon, E-Mail, Bemerkung und gewünschte Kontaktart (Mail, Telefon, Termin vor Ort) erfassen. Name, Telefon und E-Mail sind für die Anfrage Pflicht.

#### Scenario: Unvollständige Anfrage
- **WHEN** eine Pflichtangabe fehlt
- **THEN** nennt die App jede fehlende Angabe und führt zum passenden Schritt
