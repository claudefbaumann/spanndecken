## ADDED Requirements

### Requirement: Preise rasch anpassen
Admins MUST den Preis jedes Elements der Kalkulation überschreiben oder mit Pfeilen erhöhen und senken können.

#### Scenario: Pfeil hoch
- **WHEN** ein Admin bei einem Ansatz von 12.50 den Pfeil nach oben wählt und speichert
- **THEN** beträgt der Ansatz 13.50

### Requirement: Admins aus Registrierten
Nur Admins MUST weitere Admins bestimmen können, und zwar aus der durchsuchbaren Liste der Registrierten.

#### Scenario: Admin hinzufügen
- **WHEN** ein Admin eine registrierte Person zum Admin macht und bestätigt
- **THEN** erscheint sie bei den Administratoren und hat Zugriff auf die Verwaltung

### Requirement: Einträge sortieren
Admins MUST die Einträge einer Auswahl durch Ziehen oder mit Pfeilen ordnen können, auch mit der Tastatur und auf dem Smartphone. Eine Zahl für die Reihenfolge MUST NOT nötig sein.

#### Scenario: Ziehen
- **WHEN** ein Admin einen Eintrag am Griff an eine andere Stelle zieht
- **THEN** ist die neue Reihenfolge sofort gespeichert und gilt im Konfigurator

#### Scenario: Neuer Eintrag
- **WHEN** ein Admin einen Eintrag hinzufügt
- **THEN** steht er am Ende der Auswahl
