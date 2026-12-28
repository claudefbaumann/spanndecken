-- Offerte als Geschäftsbrief: Nummer, Texte und änderbares Logo.

-- ---------------------------------------------------------------- Offertnummer
create table private.offer_numbers (
  year integer primary key,
  last integer not null
);

create function private.next_offer_number(at timestamptz)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  y integer := extract(year from at at time zone 'Europe/Zurich');
  n integer;
begin
  insert into private.offer_numbers as o (year, last) values (y, 1)
    on conflict (year) do update set last = o.last + 1
    returning last into n;
  return lpad((y % 100)::text, 2, '0') || '_' || lpad(n::text, greatest(3, length(n::text)), '0');
end;
$$;
revoke all on function private.next_offer_number(timestamptz) from public;

alter table public.projects add column offer_number text unique;

create or replace function private.guard_project()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  admin boolean := private.is_admin();
  content_changed boolean;
begin
  if tg_op = 'INSERT' then
    new.status := 'entwurf';
    new.price_snapshot := null;
    new.price_overrides := '{}'::jsonb;
    new.requested_at := null;
    new.released_at := null;
    new.offer_number := null;
    new.version := 1;
    new.created_at := now();
    new.updated_at := now();
    return new;
  end if;

  new.owner_id := old.owner_id;
  new.created_at := old.created_at;
  new.price_snapshot := old.price_snapshot;
  new.requested_at := old.requested_at;
  new.released_at := old.released_at;
  new.offer_number := old.offer_number;
  new.version := old.version + 1;
  new.updated_at := now();

  if new.status <> old.status
     and (old.status::text, new.status::text) not in (('entwurf', 'angefragt'), ('angefragt', 'entwurf'))
     and not (admin and (old.status::text, new.status::text) in (
       ('angefragt', 'offeriert'), ('angefragt', 'abgelehnt'),
       ('offeriert', 'angefragt'), ('offeriert', 'angenommen'), ('offeriert', 'abgelehnt'),
       ('angenommen', 'offeriert'), ('abgelehnt', 'angefragt')
     )) then
    raise exception 'Dieser Statuswechsel ist nicht erlaubt' using errcode = '42501';
  end if;

  content_changed := new.config is distinct from old.config or new.title is distinct from old.title;
  if content_changed and not (old.status = 'entwurf' or (admin and old.status = 'angefragt')) then
    raise exception 'Dieses Projekt ist schreibgeschützt' using errcode = '42501';
  end if;

  if new.price_overrides is distinct from old.price_overrides then
    if not (admin and old.status = 'angefragt') then
      raise exception 'Ansätze lassen sich nur während der Prüfung anpassen' using errcode = '42501';
    end if;
    if exists (
      select 1 from jsonb_each(new.price_overrides) o
      where case when jsonb_typeof(o.value) = 'number' then (o.value)::numeric not between 0 and 1000000 else true end
    ) then
      raise exception 'Ungültiger Ansatz' using errcode = '23514';
    end if;
  end if;

  if new.status = 'entwurf' then
    new.price_snapshot := null;
    new.price_overrides := '{}'::jsonb;
    new.requested_at := null;
    new.released_at := null;
  elsif old.status = 'entwurf' then
    -- Preise, die der Benutzer bei der Anfrage gesehen hat.
    new.price_snapshot := private.price_basis('{}'::jsonb);
    new.requested_at := now();
  elsif old.status = 'angefragt' and new.status = 'offeriert' then
    new.price_snapshot := private.price_basis(new.price_overrides);
    new.released_at := now();
    new.offer_number := coalesce(old.offer_number, private.next_offer_number(now()));
  elsif new.status = 'angefragt' then
    new.released_at := null;
  end if;
  return new;
end;
$$;

-- Bereits freigegebene Offerten erhalten ihre Nummer in der Reihenfolge der Freigabe.
alter table public.projects disable trigger guard_project;
do $$
declare
  p record;
begin
  for p in select id, released_at from public.projects where released_at is not null order by released_at loop
    update public.projects set offer_number = private.next_offer_number(p.released_at) where id = p.id;
  end loop;
end;
$$;
alter table public.projects enable trigger guard_project;

-- ---------------------------------------------------------------- Texte
alter table public.settings
  add column offer_intro text not null default 'Vielen Dank für Ihre Anfrage. Gerne offerieren wir Ihnen die folgenden Arbeiten:'
    check (char_length(offer_intro) <= 1000),
  add column offer_closing text not null default 'Wir würden uns freuen, diesen Auftrag für Sie auszuführen. Bei Fragen sind wir gerne für Sie da.'
    check (char_length(offer_closing) <= 1000),
  add column offer_signatory text not null default '' check (char_length(offer_signatory) <= 120);
grant update (offer_intro, offer_closing, offer_signatory) on public.settings to authenticated;

-- ---------------------------------------------------------------- Logo
-- Eigene Tabelle, weil das Logo schon vor der Anmeldung sichtbar ist. Ohne Pfad gilt das mitgelieferte Logo.
create table public.branding (
  id boolean primary key default true check (id),
  logo_path text check (logo_path ~ '^logo-[0-9a-f-]{36}[.]png$'),
  logo_width integer check (logo_width between 1 and 2000),
  logo_height integer check (logo_height between 1 and 2000),
  check (num_nulls(logo_path, logo_width, logo_height) in (0, 3))
);
insert into public.branding (id) values (true);
alter table public.branding enable row level security;
create policy "Logo lesen" on public.branding for select to anon, authenticated using (true);
create policy "Logo ändern" on public.branding for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
revoke all on public.branding from anon, authenticated;
grant select on public.branding to anon, authenticated;
grant update (logo_path, logo_width, logo_height) on public.branding to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('firma', 'firma', true, 4194304, array['image/png']);
-- Lesen dient hier nur dem Löschen; öffentlich ausgeliefert wird über den Bucket.
create policy "Logodateien lesen" on storage.objects for select to authenticated
  using (bucket_id = 'firma' and (select private.is_admin()));
create policy "Logodateien hochladen" on storage.objects for insert to authenticated
  with check (bucket_id = 'firma' and (select private.is_admin()));
create policy "Logodateien löschen" on storage.objects for delete to authenticated
  using (bucket_id = 'firma' and (select private.is_admin()));
