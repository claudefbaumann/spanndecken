## ADDED Requirements

### Requirement: Rabatt und Skonto
Admins MUST während der Prüfung je Position einen Rabatt und für die Offerte ein Skonto in Prozent festlegen können. Benutzer MUST NOT sie ändern können und sehen sie erst mit der Freigabe.

#### Scenario: Position geschenkt
- **WHEN** ein Admin auf eine Position 100 % Rabatt gewährt
- **THEN** erscheint sie auf der Offerte mit Einzelpreis, Rabatt und dem Betrag 0.00

#### Scenario: Skonto
- **WHEN** ein Admin 2 % Skonto festlegt
- **THEN** zeigt die Offerte Zwischentotal, Skonto und Total

### Requirement: Rundung
Für das Total ohne MWST MUST jede Position nach Abzug des Skontos einzeln auf 5 Rappen, die MWST auf 1 Rappen und der Betrag inkl. MWST auf 5 Rappen gerundet sein. Eine Differenz MUST als Rundungsdifferenz ausgewiesen werden.

#### Scenario: Differenz
- **WHEN** Total und MWST zusammen nicht auf 5 Rappen aufgehen
- **THEN** ergeben Total, MWST und Rundungsdifferenz zusammen genau den Betrag inkl. MWST

### Requirement: Vorgeschlagene Mengen
Für Einträge mit hinterlegter Quelle MUST die App Fläche, Umfang oder Anzahl Einbauspots als Menge anbieten. Sie MUST NOT sie ohne Klick übernehmen.

#### Scenario: Umfang übernehmen
- **WHEN** ein Raum 18 m Umfang hat und der Benutzer beim Dreischichtbrett den Umfang übernimmt
- **THEN** beträgt die Menge 18 m

### Requirement: Anfahrten
Die Anfahrt MUST mit der Anzahl Anfahrten rechnen, die nur Admins angezeigt wird und zu Beginn 1 beträgt.

#### Scenario: Zwei Anfahrten
- **WHEN** ein Admin 2 Anfahrten festlegt
- **THEN** verdoppelt sich der Betrag der Position

### Requirement: Darstellung der Offerte
Die Offerte MUST Logo und Absender rechts oben, den Empfänger links, Nummer, Titel, Datum, Gültigkeit, Ansprechpartner und MWST-Nummer, fortlaufend nummerierte Positionen mit Menge, Einzelpreis und Preis sowie die Fusszeile aus den Einstellungen zeigen.

#### Scenario: Angaben im Katalog
- **WHEN** ein Eintrag Bezeichnung, Produktcode und Beschreibung für die Offerte trägt
- **THEN** erscheinen sie auf der Offerte statt des kurzen Namens

#### Scenario: Kein Rabatt
- **WHEN** keine Position einen Rabatt hat
- **THEN** fehlt die Spalte Rabatt
