## ADDED Requirements

### Requirement: Aufbau als Geschäftsbrief
Die Offerte MUST Briefkopf, Empfänger, Ort und Datum, Objekt, Auftrag, Anrede, Einleitung, nummerierte Positionen mit Einheit, Menge, Ansatz und Betrag, Total ohne MWST, MWST, Total inkl. MWST, Schlusstext und Unterschrift in dieser Reihenfolge zeigen.

#### Scenario: Mehrere Räume
- **WHEN** ein Projekt zwei Räume hat
- **THEN** sind die Positionen des ersten Raums mit 1.01, 1.02 und die des zweiten mit 2.01, 2.02 nummeriert, je mit eigenem Total

#### Scenario: Mehrere Seiten
- **WHEN** die Offerte beim Drucken mehr als eine Seite füllt
- **THEN** steht der Briefkopf auf jeder Seite

### Requirement: Offertnummer
Eine Offerte MUST bei der Freigabe eine fortlaufende, pro Jahr neu beginnende Nummer erhalten. Benutzer MUST NOT sie ändern können.

#### Scenario: Erste Freigabe im Jahr 2026
- **WHEN** ein Admin die erste Offerte des Jahres freigibt
- **THEN** trägt sie die Nummer 26_001

#### Scenario: Erneute Freigabe
- **WHEN** ein Admin die Freigabe zurücknimmt und die Offerte neu freigibt
- **THEN** behält sie ihre Nummer

#### Scenario: Noch nicht freigegeben
- **WHEN** ein Projekt noch nicht freigegeben ist
- **THEN** heisst das Dokument «Richtofferte», trägt keine Nummer und ist als unverbindlich bezeichnet

### Requirement: Texte der Offerte
Admins MUST Einleitung, Schlusstext und Name für die Unterschrift ändern können. Freigegebene Offerten MUST ihre Texte behalten.

#### Scenario: Text geändert
- **WHEN** ein Admin den Schlusstext ändert
- **THEN** gilt er für künftige Freigaben, nicht für bereits freigegebene Offerten
