-- Fotos zum Vermessen gehören zu einem Raum des Projekts.
alter table public.project_files add column room_id uuid;
alter table public.project_files drop constraint project_files_kind_check;
alter table public.project_files add constraint project_files_kind_check
  check (kind in ('grundriss', 'bestand', 'einbauten', 'druckmotiv', 'vermessung'));
alter table public.project_files add constraint project_files_room_check
  check ((kind = 'vermessung') = (room_id is not null));
grant insert (room_id) on public.project_files to authenticated;

-- Jede Auswertung kostet Geld. Die Einträge zählen das Kontingent und entstehen nur über die Funktion unten.
create table public.photo_measurements (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  created_at timestamptz not null default now()
);
create index photo_measurements_created_idx on public.photo_measurements (created_at);
create index photo_measurements_user_idx on public.photo_measurements (user_id, created_at);
create index photo_measurements_project_idx on public.photo_measurements (project_id);

alter table public.photo_measurements enable row level security;
create policy "Eigene Auswertungen oder Admin lesen" on public.photo_measurements for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
revoke all on public.photo_measurements from anon, authenticated;
grant select on public.photo_measurements to authenticated;

create function private.book_photo_measurement(pid uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  person uuid := (select auth.uid());
begin
  if person is null or not private.can_access_project(pid::text, true) then
    raise exception 'Kein Zugriff auf das Projekt' using errcode = '42501';
  end if;
  -- Sperre, damit gleichzeitige Aufrufe das Kontingent nicht überziehen.
  perform pg_advisory_xact_lock(hashtext('photo_measurements'));
  if (select count(*) from public.photo_measurements where user_id = person and created_at > now() - interval '24 hours') >= 10
     or (select count(*) from public.photo_measurements where created_at > now() - interval '24 hours') >= 50 then
    raise exception 'Kontingent erreicht' using errcode = '23514';
  end if;
  insert into public.photo_measurements (user_id, project_id) values (person, pid);
end;
$$;
revoke all on function private.book_photo_measurement(uuid) from public;
grant execute on function private.book_photo_measurement(uuid) to authenticated;

-- Verbucht eine Auswertung oder bricht ab: 42501 ohne Schreibrecht, 23514 bei erreichtem Kontingent.
create function public.book_photo_measurement(pid uuid)
returns void
language sql security invoker set search_path = ''
as $$ select private.book_photo_measurement(pid); $$;
revoke all on function public.book_photo_measurement(uuid) from public, anon;
grant execute on function public.book_photo_measurement(uuid) to authenticated;
