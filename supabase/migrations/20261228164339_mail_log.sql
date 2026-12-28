-- E-Mails zu Offertanfragen und Offerten. Einträge entstehen nur über den Server mit dem geheimen Schlüssel.
create table public.mail_log (
  id bigint generated always as identity primary key,
  project_id uuid references public.projects (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('anfrage', 'freigabe')),
  created_at timestamptz not null default now()
);
create index mail_log_created_idx on public.mail_log (created_at);
create index mail_log_project_idx on public.mail_log (project_id, created_at);
create index mail_log_owner_idx on public.mail_log (owner_id, created_at);

alter table public.mail_log enable row level security;
create policy "Protokoll für Admins" on public.mail_log for select to authenticated using ((select private.is_admin()));
revoke all on public.mail_log from anon, authenticated;
grant select on public.mail_log to authenticated;
grant select, insert on public.mail_log to service_role;

-- Verbucht die Mail zu einer Anfrage und gibt die Adressen der Admins zurück, oder nichts, wenn die Mengengrenze erreicht ist.
create function public.claim_request_mail(pid uuid)
returns table (email text)
language plpgsql security definer set search_path = ''
as $$
declare
  owner uuid;
begin
  -- Sperre, damit gleichzeitige Anfragen die Grenze nicht überziehen.
  perform pg_advisory_xact_lock(hashtext('mail_log'));
  select p.owner_id into owner from public.projects p where p.id = pid and p.status = 'angefragt';
  if owner is null
     or exists (select 1 from public.mail_log m where m.project_id = pid and m.kind = 'anfrage' and m.created_at > now() - interval '1 hour')
     or (select count(*) from public.mail_log m where m.owner_id = owner and m.kind = 'anfrage' and m.created_at > now() - interval '24 hours') >= 10
     or (select count(*) from public.mail_log m where m.kind = 'anfrage' and m.created_at > now() - interval '24 hours') >= 100 then
    return;
  end if;
  insert into public.mail_log (project_id, owner_id, kind) values (pid, owner, 'anfrage');
  return query
    select u.email::text from public.profiles p join auth.users u on u.id = p.id
    where p.role = 'admin' and u.email_confirmed_at is not null and u.email is not null;
end;
$$;
revoke all on function public.claim_request_mail(uuid) from public, anon, authenticated;
grant execute on function public.claim_request_mail(uuid) to service_role;
