# E-Mails bei Anfrage und Freigabe

## Why
Vorgabe des Auftraggebers vom 28.12.2026: Bei einer neuen Offertanfrage erhalten die Admins eine E-Mail, bei der
Freigabe der Kunde. Annehmen und Ablehnen einer Offerte erfolgt weiterhin nur durch einen Admin.

## What Changes
- E-Mail an alle Admins mit bestätigter Adresse, sobald ein Benutzer eine Offerte anfragt.
- E-Mail an das Konto des Kunden, sobald ein Admin die Offerte freigibt. Die Prüfseite zeigt, ob sie verschickt wurde.
- Der Versand läuft über dasselbe Postfach wie die Bestätigungsmails und ist ohne Zugangsdaten ausgeschaltet.

## Capabilities
### New Capabilities
- `benachrichtigungen`: E-Mails zu Offertanfragen und Offerten

## Annahmen
- Die Mail an den Kunden geht an die Adresse seines Kontos, weil er sich für die Offerte anmelden muss.
- Die Offerte wird verlinkt und nicht angehängt. Preise stehen nur in der App.

## Impact
Neue Tabelle `mail_log`, neue Abhängigkeit `nodemailer`, neue Umgebungsvariablen `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`.
