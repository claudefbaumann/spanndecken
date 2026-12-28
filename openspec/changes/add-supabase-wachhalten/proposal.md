# Supabase wach halten

## Why
Supabase pausiert Projekte im Gratis-Plan nach rund sieben Tagen mit zu wenig Datenbankaktivität. Der Auftraggeber
möchte, dass ein Cronjob das verhindert, damit die App auch nach ruhigen Wochen sofort erreichbar ist.

## What Changes
- Ein Zeitplan auf Vercel fragt die Datenbank alle vier Stunden kurz ab.
- Der Aufruf ist mit einem Geheimnis geschützt und liest keine Projekt- oder Kundendaten.

## Capabilities
### New Capabilities
- `betrieb`: Verfügbarkeit der App im laufenden Betrieb

### Modified Capabilities
Keine.

## Grenzen
- Supabase nennt keine feste Schwelle, nur «einige Anfragen pro Tag». Eine Garantie gibt es allein mit dem Pro-Plan.
- `schedules` ist bei Vercel in der Beta-Phase, aber in allen Plänen verfügbar. Im Gratis-Plan ist höchstens ein Lauf alle
  15 Minuten erlaubt. Auch Vorschauen können den Zeitplan ausführen; das ist unkritisch.

## Impact
Neue Datenbankfunktion `heartbeat`, neue Route `/api/wachhalten`, `vercel.json` und die Umgebungsvariable `CRON_SECRET`.
