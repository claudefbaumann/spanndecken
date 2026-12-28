## Context
Laut Supabase zählt die Datenbankaktivität der letzten Woche; einige Anfragen pro Tag genügen üblicherweise.

## Decisions
- **Zeitplan auf Vercel statt GitHub Actions:** GitHub schaltet Zeitpläne in öffentlichen Repositories nach 60 Tagen ohne
  Aktivität ab, also genau im Ruhefall.
- **`schedules` statt `crons`:** `crons` gilt bei Vercel als veraltet und ist im Gratis-Plan auf einen Lauf pro Tag begrenzt.
- **Kein `pg_cron`:** Interne Aufgaben der Datenbank sind keine Anfragen von aussen.
- **Eigene Funktion `heartbeat`:** Sie gibt nur die Uhrzeit zurück. So braucht der Aufruf weder den geheimen Schlüssel
  noch Leserechte auf Tabellen.

## Risks
- Schlägt der Aufruf fehl, antwortet die Route mit 503, und der Lauf erscheint bei Vercel als fehlgeschlagen.
