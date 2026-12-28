## ADDED Requirements

### Requirement: Aufbau als Geschäftsbrief
Die Offerte MUST Absender, Empfänger, Datum, Objekt, Anrede, Einleitung, nummerierte Positionen, Total, MWST, Betrag inkl. MWST, Schlusstext und Unterschrift zeigen. Einzelheiten regelt `offertpositionen`.

#### Scenario: Mehrere Räume
- **WHEN** ein Projekt zwei Räume hat
- **THEN** steht über den Positionen jedes Raums sein Name, und die Nummerierung läuft weiter

#### Scenario: Mehrere Seiten
- **WHEN** die Offerte beim Drucken mehr als eine Seite füllt
- **THEN** wiederholen sich die Spaltentitel auf jeder Seite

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
