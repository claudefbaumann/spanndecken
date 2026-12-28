# Spanndecken-Konfigurator

Web-App, um Spanndecken zu konfigurieren, zu kalkulieren und als 3D-Modell rundum anzusehen.

## Arbeitsweise

Wir arbeiten spezifikationsgetrieben mit [OpenSpec](https://github.com/Fission-AI/OpenSpec). Neue Vorgaben kommen zuerst nach
`openspec/changes/<name>/` und werden danach umgesetzt. `npm run spec:check` prüft das Format.

## Aufbau

- `src/lib/domain/`: Raumgeometrie, Kalkulation und Datenschema, ohne Abhängigkeit von Oberfläche oder Datenbank
- `src/actions/`: Schreibzugriffe auf dem Server
- `src/components/scene/`: 3D-Modell
- `supabase/migrations/`: Tabellen, Zugriffsregeln und Startkatalog

## Lokal starten

Braucht Node 22 und Docker.

```bash
npm install
npm run db:start                 # lokale Datenbank, zeigt die Schlüssel an
cp .env.example .env.local       # SUPABASE_PUBLISHABLE_KEY eintragen
npm run dev
```

E-Mails der lokalen Umgebung landen auf http://127.0.0.1:54324.

## Tests

```bash
npm run lint && npm run typecheck && npm test
npm run build && SUPABASE_SECRET_KEY=<lokaler sb_secret_-Schlüssel> npm run test:e2e
```

Die Tests der Zugriffsregeln in `tests/rls.test.ts` laufen nur mit gesetzten `SUPABASE_*`-Variablen und nur gegen eine lokale Datenbank.

## Betrieb

1. Migration anwenden: `npx supabase link`, dann `npx supabase db push`.
2. In Supabase unter Authentication: Site URL auf die Adresse der App setzen, `https://<adresse>/**` als Redirect URL
   erlauben, E-Mail-Bestätigung einschalten, Passwortlänge mindestens 10 und einen eigenen SMTP-Dienst hinterlegen.
   Der SMTP-Host muss zum Zertifikat des Mailservers passen. Bei Metanet ist das der Servername (`….metanet.ch`), nicht `mail.<Domain>`.
3. Auf Vercel `SUPABASE_URL` und `SUPABASE_PUBLISHABLE_KEY` setzen, bei eigener Domain auch `SITE_URL`.
   `ANTHROPIC_API_KEY` schaltet «Masse aus Plan oder Fotos» ein; ohne Schlüssel bleibt die Funktion ausgeblendet.
   `CRON_SECRET` ist ein zufälliger Wert ab 16 Zeichen: Damit hält der Zeitplan in `vercel.json` die Datenbank wach.
   `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` und `SMTP_PASSWORD` schalten die E-Mails bei Anfrage und Freigabe ein. Dafür braucht es auch
   `SUPABASE_SECRET_KEY`, den die Supabase-Integration setzt. Er bleibt auf dem Server.
4. Erste Person registrieren und einmalig im SQL-Editor zum Admin machen:
   `update public.profiles set role = 'admin' where email = '<adresse>';`

Das Repository ist öffentlich: keine echten Preise, Kundendaten oder Schlüssel einchecken. Preise pflegt ein Admin in der App.
