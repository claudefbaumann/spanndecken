## ADDED Requirements

### Requirement: Offertanfragen sehen
Admins MUST alle offenen Offertanfragen in einer eigenen Ansicht sehen, die älteste zuerst, mit Kunde, Ort, Datum und Total.

#### Scenario: Neue Anfrage
- **WHEN** ein Benutzer eine Offerte anfragt
- **THEN** erscheint sie in der Ansicht und die Anzahl offener Anfragen steigt

### Requirement: Anfrage kontrollieren
Die Prüfseite MUST Kontakt, Bemerkung, Räume, Dateien und alle Positionen mit aktuellen Preisen zeigen.

#### Scenario: Preise seit der Anfrage geändert
- **WHEN** das Total von dem abweicht, das der Kunde bei der Anfrage gesehen hat
- **THEN** zeigt die Prüfseite beide Beträge

### Requirement: Anfrage anpassen
Admins MUST vor der Freigabe die Konfiguration und jeden Ansatz der Offerte ändern können, ohne den Katalog zu verändern.

#### Scenario: Ansatz für eine Offerte
- **WHEN** ein Admin den Ansatz einer Position in der Offerte ändert
- **THEN** rechnet nur diese Offerte in allen Räumen damit und die Anpassung lässt sich zurücksetzen

### Requirement: Freigabe legt Preise ab
Bei der Freigabe MUST die App alle zu diesem Zeitpunkt gültigen Preise und Einstellungen samt Anpassungen mit der Offerte ablegen.

#### Scenario: Preisänderung nach der Freigabe
- **WHEN** ein Admin nach der Freigabe einen Ansatz im Katalog ändert
- **THEN** bleibt das Total der freigegebenen Offerte unverändert

#### Scenario: Preisänderung während der Prüfung
- **WHEN** sich das Total seit dem Öffnen der Prüfseite geändert hat
- **THEN** wird nicht freigegeben, sondern zur erneuten Kontrolle aufgefordert

#### Scenario: Gesperrte Offerte
- **WHEN** jemand eine freigegebene Offerte ändern will, auch ein Admin
- **THEN** ist das erst nach Rücknahme der Freigabe möglich

### Requirement: Offerte abschliessen
Admins MUST eine Anfrage ablehnen oder zur Bearbeitung zurückgeben und eine freigegebene Offerte als angenommen oder abgelehnt erfassen können. Benutzer MUST NOT eine Offerte freigeben können.

#### Scenario: Freigabe durch Benutzer
- **WHEN** ein Benutzer ohne Admin-Rolle eine Anfrage freigeben will
- **THEN** verweigert die Datenbank die Änderung
