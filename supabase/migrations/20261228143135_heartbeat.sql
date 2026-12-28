-- Kleinste mögliche Anfrage, damit Supabase das Projekt nicht wegen Inaktivität pausiert.
-- Ohne Anmeldung aufrufbar, gibt nur die Uhrzeit zurück.
create function public.heartbeat()
returns timestamptz
language sql volatile security invoker set search_path = ''
as $$ select pg_catalog.clock_timestamp(); $$;
revoke all on function public.heartbeat() from public;
grant execute on function public.heartbeat() to anon, authenticated;
