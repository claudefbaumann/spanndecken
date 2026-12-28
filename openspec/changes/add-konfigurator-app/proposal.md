# Spanndecken-Konfigurator, erste Version

## Why
Spanndecken werden heute mit einem Excel-Formular konfiguriert und offeriert. Der Auftraggeber möchte
stattdessen eine einfache, moderne Web-App: neue Projekte online konfigurieren, sofort kalkulieren und
das Ergebnis als 3D-Modell rundum begutachten.

## What Changes
- Registrierung und Anmeldung; die App ist nur mit Konto nutzbar.
- Projekte mit einem oder mehreren Räumen, dauerhaft gespeichert.
- Konfigurator mit den Feldern des Excel-Formulars: Grunddaten, Raum, Deckenfinish, Licht, Extras, Dateien, Kontakt.
- Laufende Kalkulation und druckbare Richtofferte.
- 3D-Modell des Raums mit 360-Grad-Ansicht.
- Admin-Bereich für Preise, Auswahloptionen, Einstellungen, Projekte und Benutzerrollen.
- Vorgabe des Auftraggebers: gängige Usability- und Sicherheitsstandards, Anspruch «Weltklasse».

## Capabilities
### New Capabilities
- `benutzerkonten`: Registrierung, Anmeldung, Passwort, Rollen
- `projekte`: Projekte anlegen, speichern, duplizieren, löschen, anfragen, Dateien
- `konfigurator`: Eingaben je Projekt und Raum
- `kalkulation`: Preisberechnung und Richtofferte
- `3d-ansicht`: dreidimensionales Modell der Konfiguration
- `administration`: Katalog, Einstellungen, Projekte und Benutzer verwalten
- `qualitaet-sicherheit`: übergreifende Vorgaben zu Bedienbarkeit und Sicherheit

### Modified Capabilities
Keine.

## Nicht enthalten
- Automatischer Mailversand der Richtofferte (braucht einen Mail-Dienst).
- Montage der Decke in ein hochgeladenes Raumfoto, wie im Excel angedacht.
- Freies Platzieren einzelner Leuchten im 3D-Modell; sie werden automatisch verteilt.
- Zwei-Faktor-Anmeldung, Datenschutzerklärung und Selbstlöschung des Kontos.

## Offene Fragen an den Auftraggeber
1. Wie lauten die echten Ansätze pro m², Laufmeter und Stück? Bis dahin gelten Platzhalter.
2. Registrieren sich nur Mitarbeitende oder auch Endkunden? Annahme: beide, jeder sieht nur eigene Projekte.
3. Was bedeuten die Farben (rot, orange, grün) im Excel? Annahme: Wichtigkeit für den Richtpreis, Rot ist Pflicht.
4. Beeinflussen PLZ, Stockwerk, Parkmöglichkeit und Raumhöhe den Preis? Annahme: ja, als Zuschläge, die ein Admin auf 0 setzen kann.

## Impact
Neue Next.js-App mit Supabase (Postgres, Auth, Storage) in Zürich, Betrieb auf Vercel.
