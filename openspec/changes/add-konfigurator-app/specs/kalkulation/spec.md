## ADDED Requirements

### Requirement: Laufende Kalkulation
Die App MUST den Richtpreis nach jeder Eingabe sofort neu berechnen und nach Räumen und Positionen aufschlüsseln.

#### Scenario: Menge geändert
- **WHEN** die Anzahl Einbauspots von 2 auf 4 steigt
- **THEN** verdoppelt sich diese Position und das Total steigt entsprechend

### Requirement: Rechenregeln
Eine Position MUST Menge mal Ansatz sein. Die Menge folgt der Einheit des Ansatzes: m² nach Fläche, m nach Umfang, Stk. nach Anzahl, pauschal einmal. Erfasste Mengen haben Vorrang. Zuschläge für Anfahrt, Stockwerk, fehlende Parkmöglichkeit und Raumhöhe über dem Grenzwert kommen dazu (Annahme).

#### Scenario: Rundung
- **WHEN** ein Total berechnet wird
- **THEN** wird in Rappen gerechnet und der Endbetrag auf 5 Rappen gerundet

#### Scenario: Mindestbetrag
- **WHEN** das Zwischentotal unter dem eingestellten Mindestbetrag liegt
- **THEN** wird die Differenz als eigene Position ausgewiesen

#### Scenario: Mehrwertsteuer
- **WHEN** ein Richtpreis angezeigt wird
- **THEN** sind Betrag ohne MWST, MWST-Satz und Betrag inkl. MWST ersichtlich

### Requirement: Platzhalterpreise kenntlich machen
Solange ein verwendeter Ansatz ein Platzhalter ist, MUST die App den Richtpreis und die Offerte deutlich als Beispielrechnung kennzeichnen.

#### Scenario: Platzhalter in Verwendung
- **WHEN** mindestens eine Position einen Platzhalterpreis nutzt
- **THEN** erscheint der Hinweis «Beispielpreise»

### Requirement: Druckbare Richtofferte
Die App MUST je Projekt eine Richtofferte zeigen, die sich sauber auf A4 drucken oder als PDF sichern lässt.

#### Scenario: Drucken
- **WHEN** «Drucken» gewählt wird
- **THEN** enthält der Ausdruck Projekt, Kontakt, Räume, Positionen, MWST und Total ohne Bedienelemente
