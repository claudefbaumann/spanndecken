-- Spanndecken-Konfigurator: Schema, Zugriffsregeln und Startkatalog.
-- Hilfsfunktionen liegen in "private", damit die API sie nicht veröffentlicht.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------- Profile
create type public.user_role as enum ('user', 'admin');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '' check (char_length(full_name) <= 120),
  role public.user_role not null default 'user',
  created_at timestamptz not null default now()
);

create function private.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'
  );
$$;
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated;

create function private.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120));
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

create function private.sync_user_email()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end;
$$;
create trigger on_auth_user_email_changed after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function private.sync_user_email();

-- Rollen ändern nur Admins; mindestens ein Admin bleibt immer bestehen.
-- Direkter Datenbankzugriff (kein auth.uid()) darf den ersten Admin setzen.
create function private.guard_profile_role()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.role is distinct from old.role then
    if (select auth.uid()) is not null and not private.is_admin() then
      raise exception 'Nur Admins dürfen Rollen ändern' using errcode = '42501';
    end if;
    if old.role = 'admin' then
      -- Sperre verhindert, dass zwei Admins sich gleichzeitig entfernen.
      perform pg_advisory_xact_lock(hashtext('profiles.last_admin'));
      if not exists (select 1 from public.profiles where role = 'admin' and id <> old.id) then
        raise exception 'Mindestens ein Admin muss bestehen bleiben' using errcode = '23514';
      end if;
    end if;
  end if;
  return new;
end;
$$;
create trigger guard_profile_role before update on public.profiles
  for each row execute function private.guard_profile_role();

alter table public.profiles enable row level security;
create policy "Eigenes Profil oder Admin lesen" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));
create policy "Eigenes Profil oder Admin ändern" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()))
  with check (id = (select auth.uid()) or (select private.is_admin()));
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, role) on public.profiles to authenticated;

-- ---------------------------------------------------------------- Katalog
create type public.catalog_group as enum ('surface', 'color', 'height', 'finish', 'light', 'extra', 'base', 'site');
create type public.price_unit as enum ('m2', 'm', 'stk', 'pauschal');

create table public.catalog_items (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9][a-z0-9_-]{1,59}$'),
  "group" public.catalog_group not null,
  label text not null check (char_length(label) between 1 and 120),
  unit public.price_unit not null,
  price numeric(10, 2) not null default 0 check (price >= 0),
  placeholder boolean not null default false,
  active boolean not null default true,
  -- Von der App fest verwendete Einträge (z. B. Perforation) dürfen nicht verschwinden.
  system boolean not null default false,
  sort_order integer not null default 0,
  meta jsonb not null default '{}'::jsonb check (jsonb_typeof(meta) = 'object' and pg_column_size(meta) < 2000),
  updated_at timestamptz not null default now()
);

create function private.guard_catalog_item()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.code <> old.code or new."group" <> old."group" or new.system <> old.system then
    raise exception 'Code und Gruppe sind fest' using errcode = '23514';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
create trigger guard_catalog_item before update on public.catalog_items
  for each row execute function private.guard_catalog_item();

alter table public.catalog_items enable row level security;
create policy "Katalog lesen" on public.catalog_items for select to authenticated using (true);
create policy "Katalog ergänzen" on public.catalog_items for insert to authenticated
  with check ((select private.is_admin()) and not system);
create policy "Katalog ändern" on public.catalog_items for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
revoke all on public.catalog_items from anon, authenticated;
grant select, insert, update on public.catalog_items to authenticated;

-- ---------------------------------------------------------------- Einstellungen
create table public.settings (
  id boolean primary key default true check (id),
  company_name text not null default '' check (char_length(company_name) <= 120),
  company_address text not null default '' check (char_length(company_address) <= 300),
  company_email text not null default '' check (char_length(company_email) <= 200),
  company_phone text not null default '' check (char_length(company_phone) <= 40),
  vat_rate numeric(4, 2) not null default 8.1 check (vat_rate between 0 and 30),
  minimum_amount numeric(10, 2) not null default 0 check (minimum_amount >= 0),
  room_height_limit_cm integer not null default 300 check (room_height_limit_cm between 200 and 1000),
  updated_at timestamptz not null default now()
);
insert into public.settings (id) values (true);

alter table public.settings enable row level security;
create policy "Einstellungen lesen" on public.settings for select to authenticated using (true);
create policy "Einstellungen ändern" on public.settings for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
revoke all on public.settings from anon, authenticated;
grant select on public.settings to authenticated;
grant update (company_name, company_address, company_email, company_phone, vat_rate, minimum_amount, room_height_limit_cm, updated_at)
  on public.settings to authenticated;

-- ---------------------------------------------------------------- Projekte
create type public.project_status as enum ('entwurf', 'angefragt', 'offeriert', 'angenommen', 'abgelehnt');

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  status public.project_status not null default 'entwurf',
  config jsonb not null check (jsonb_typeof(config) = 'object' and pg_column_size(config) < 200000),
  -- Eingefrorener Katalog samt Einstellungen ab der Anfrage; setzt nur der Trigger.
  price_snapshot jsonb,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_owner_updated_idx on public.projects (owner_id, updated_at desc);
create index projects_updated_idx on public.projects (updated_at desc);

create function private.guard_project()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  admin boolean := private.is_admin();
begin
  if tg_op = 'INSERT' then
    new.status := 'entwurf';
    new.price_snapshot := null;
    new.version := 1;
    new.created_at := now();
    new.updated_at := now();
    return new;
  end if;

  new.owner_id := old.owner_id;
  new.created_at := old.created_at;
  new.price_snapshot := old.price_snapshot;
  new.version := old.version + 1;
  new.updated_at := now();

  if not admin then
    if new.status is distinct from old.status
       and not (old.status = 'entwurf' and new.status = 'angefragt')
       and not (old.status = 'angefragt' and new.status = 'entwurf') then
      raise exception 'Dieser Statuswechsel ist nicht erlaubt' using errcode = '42501';
    end if;
    if old.status <> 'entwurf' and (new.config is distinct from old.config or new.title is distinct from old.title) then
      raise exception 'Angefragte Projekte sind schreibgeschützt' using errcode = '42501';
    end if;
  end if;

  if new.status = 'entwurf' then
    new.price_snapshot := null;
  elsif old.status = 'entwurf' then
    new.price_snapshot := jsonb_build_object(
      'catalog', (select jsonb_agg(to_jsonb(c) - 'updated_at' order by c.sort_order) from public.catalog_items c),
      'settings', (select to_jsonb(s) - 'updated_at' - 'id' from public.settings s)
    );
  end if;
  return new;
end;
$$;
create trigger guard_project before insert or update on public.projects
  for each row execute function private.guard_project();

alter table public.projects enable row level security;
create policy "Projekte lesen" on public.projects for select to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_admin()));
create policy "Projekte anlegen" on public.projects for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "Projekte ändern" on public.projects for update to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_admin()))
  with check (owner_id = (select auth.uid()) or (select private.is_admin()));
create policy "Projekte löschen" on public.projects for delete to authenticated
  using ((owner_id = (select auth.uid()) and status = 'entwurf') or (select private.is_admin()));
revoke all on public.projects from anon, authenticated;
grant select, delete on public.projects to authenticated;
grant insert (title, config) on public.projects to authenticated;
grant update (title, config, status) on public.projects to authenticated;

-- ---------------------------------------------------------------- Dateien
-- Pfad: <Projekt-ID>/<Art>/<Zufalls-ID>.<Endung>. Die Zugriffsregel folgt dem Projekt.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('projektdateien', 'projektdateien', false, 10485760,
        array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf']);

create table public.project_files (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  kind text not null check (kind in ('grundriss', 'bestand', 'einbauten', 'druckmotiv')),
  path text not null unique,
  name text not null check (char_length(name) between 1 and 200),
  size integer not null check (size between 1 and 10485760),
  mime_type text not null check (char_length(mime_type) <= 100),
  created_at timestamptz not null default now(),
  check (path ~ ('^' || project_id::text || '/' || kind || '/[0-9a-f-]{36}\.[a-z0-9]{1,5}$'))
);
create index project_files_project_idx on public.project_files (project_id);

create function private.can_access_project(pid text, writing boolean)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.projects p
    where p.id::text = pid
      and ((p.owner_id = (select auth.uid()) and (not writing or p.status = 'entwurf')) or private.is_admin())
  );
$$;
revoke all on function private.can_access_project(text, boolean) from public;
grant execute on function private.can_access_project(text, boolean) to authenticated;

-- Obergrenze gegen Missbrauch des Speichers.
create function private.limit_project_files()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.project_id::text));
  if (select count(*) from public.project_files where project_id = new.project_id) >= 40 then
    raise exception 'Höchstens 40 Dateien pro Projekt' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger limit_project_files before insert on public.project_files
  for each row execute function private.limit_project_files();

alter table public.project_files enable row level security;
create policy "Dateien lesen" on public.project_files for select to authenticated
  using (private.can_access_project(project_id::text, false));
create policy "Dateien erfassen" on public.project_files for insert to authenticated
  with check (private.can_access_project(project_id::text, true));
create policy "Dateien entfernen" on public.project_files for delete to authenticated
  using (private.can_access_project(project_id::text, true));
revoke all on public.project_files from anon, authenticated;
grant select, delete on public.project_files to authenticated;
grant insert (project_id, kind, path, name, size, mime_type) on public.project_files to authenticated;

create policy "Projektdateien lesen" on storage.objects for select to authenticated
  using (bucket_id = 'projektdateien' and private.can_access_project((storage.foldername(name))[1], false));
create policy "Projektdateien hochladen" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'projektdateien'
    and private.can_access_project((storage.foldername(name))[1], true)
    -- Nur zuvor erfasste Dateien: So gilt die Obergrenze auch für den Speicher.
    and exists (select 1 from public.project_files f where f.path = objects.name)
  );
create policy "Projektdateien löschen" on storage.objects for delete to authenticated
  using (bucket_id = 'projektdateien' and private.can_access_project((storage.foldername(name))[1], true));

-- ---------------------------------------------------------------- Startkatalog
-- Alle Preise sind frei erfundene Platzhalter und keine echten Ansätze.
insert into public.catalog_items (code, "group", label, unit, price, placeholder, system, sort_order, meta) values
  ('matt',          'surface', 'Matt',         'm2', 80, true, false, 10, '{"finish":"matt"}'),
  ('seidenmatt',    'surface', 'Seidenmatt',   'm2', 85, true, false, 20, '{"finish":"satin"}'),
  ('hochglanz',     'surface', 'Hochglanz',    'm2', 95, true, false, 30, '{"finish":"gloss"}'),
  ('weiss',         'color',   'Weiss',        'm2', 0, false, false, 10, '{"hex":"#f7f6f2"}'),
  ('sand',          'color',   'Sand',         'm2', 10, true, false, 20, '{"hex":"#d9c9ae"}'),
  ('hellgrau',      'color',   'Hellgrau',     'm2', 10, true, false, 30, '{"hex":"#c3c6c7"}'),
  ('salbei',        'color',   'Salbei',       'm2', 10, true, false, 40, '{"hex":"#a3b19b"}'),
  ('nachtblau',     'color',   'Nachtblau',    'm2', 10, true, false, 50, '{"hex":"#1f2f46"}'),
  ('schwarz',       'color',   'Schwarz',      'm2', 10, true, false, 60, '{"hex":"#17181a"}'),
  ('wunschfarbe',   'color',   'Wunschfarbe',  'm2', 20, true, true, 900, '{}'),
  ('h25',           'height',  '2.5 cm',          'm2', 0, true, false, 10, '{"mm":25}'),
  ('h45',           'height',  '4.5 cm',          'm2', 5, true, false, 20, '{"mm":45}'),
  ('h65',           'height',  '6.5 cm',          'm2', 10, true, false, 30, '{"mm":65}'),
  ('h100',          'height',  '10 cm',           'm2', 15, true, false, 40, '{"mm":100}'),
  ('h200',          'height',  '20 cm oder mehr', 'm2', 25, true, false, 50, '{"mm":200}'),
  ('perforation',   'finish',  'Akustische Mikroperforation', 'm2', 20, true, true, 10, '{}'),
  ('druck',         'finish',  'Bedruckte Decke',             'm2', 50, true, true, 20, '{}'),
  ('schattenfuge',  'light',   'Schattenfuge beleuchtet',            'm',   60, true, false, 10, '{"symbol":"cove"}'),
  ('lichtkanal',    'light',   'Indirekter Lichtkanal entlang Wand', 'm',   90, true, false, 20, '{"symbol":"channel"}'),
  ('lichtprofil',   'light',   'Lichttrennprofil',                   'm',   80, true, false, 30, '{"symbol":"profile"}'),
  ('spot-standard', 'light',   'Einbauspot Standard',                'stk', 70, true, false, 40, '{"symbol":"spot"}'),
  ('spot-dali',     'light',   'Einbauspot DALI',                    'stk', 110, true, false, 50, '{"symbol":"spot"}'),
  ('lampe-klein',   'light',   'Lampenstelle bis 150 mm Durchmesser', 'stk', 50, true, false, 60, '{"symbol":"lamp-small"}'),
  ('lampe-gross',   'light',   'Lampenstelle ab 151 mm Durchmesser',  'stk', 75, true, false, 70, '{"symbol":"lamp-large"}'),
  ('akustikschaum', 'extra',   'Akustikschaumstoff feuerfest', 'm2',  30, true, false, 10, '{}'),
  ('brandmelder',   'extra',   'Brandmelder',                  'stk', 40, true, false, 20, '{"symbol":"detector"}'),
  ('lueftung',      'extra',   'Lüftungsauslass',              'stk', 60, true, false, 30, '{"symbol":"vent"}'),
  ('abluftventil',  'extra',   'Abluftventil',                 'stk', 50, true, false, 40, '{"symbol":"valve"}'),
  ('notausgang',    'extra',   'Notausgangsschild',            'stk', 50, true, false, 50, '{"symbol":"exit"}'),
  ('notlicht',      'extra',   'Notlicht',                     'stk', 50, true, false, 60, '{"symbol":"emergency"}'),
  ('bewegung',      'extra',   'Bewegungsmelder',              'stk', 40, true, false, 70, '{"symbol":"detector"}'),
  ('andere',        'extra',   'Andere Einbauten',             'stk', 50, true, false, 80, '{"symbol":"other"}'),
  ('luftkanal',     'extra',   'Zu- und Abluft indirekt mittels Kanal', 'm', 70, true, false, 90, '{"symbol":"slot"}'),
  ('randprofil',    'base',    'Wandanschlussprofil',               'm',   15, true, true, 10, '{}'),
  ('ecken',         'base',    'Ecken und Ausklinkungen',           'stk', 10, true, true, 20, '{}'),
  ('raumhoehe',     'base',    'Zuschlag für hohe Räume',           'm2',  10, true, true, 30, '{}'),
  ('anfahrt',       'site',    'Anfahrt',                           'pauschal', 100, true, true, 10, '{}'),
  ('stockwerk',     'site',    'Zuschlag pro Stockwerk',            'stk', 20, true, true, 20, '{}'),
  ('parken',        'site',    'Zuschlag ohne Parkmöglichkeit',     'pauschal', 50, true, true, 30, '{}');
