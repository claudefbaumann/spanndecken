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
