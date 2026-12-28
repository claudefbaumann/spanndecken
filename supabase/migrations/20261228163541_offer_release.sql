-- Offertanfragen prüfen und freigeben. Die Freigabe legt die dann gültigen Preise ab und sperrt die Offerte.

alter table public.projects
  add column requested_at timestamptz,
  add column released_at timestamptz,
  -- Ansätze nur für diese Offerte: {"<Code>": <Preis>}. Ändern dürfen sie nur Admins während der Prüfung.
  add column price_overrides jsonb not null default '{}'::jsonb
    check (jsonb_typeof(price_overrides) = 'object' and pg_column_size(price_overrides) < 20000);
grant update (price_overrides) on public.projects to authenticated;

create function private.price_basis(overrides jsonb)
returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'catalog', (
      select jsonb_agg(
        to_jsonb(c) - 'updated_at'
          || case when overrides ? c.code
               then jsonb_build_object('price', overrides -> c.code, 'placeholder', false)
               else '{}'::jsonb end
        order by c."group", c.sort_order)
      from public.catalog_items c
    ),
    'settings', (select to_jsonb(s) - 'updated_at' - 'id' from public.settings s)
  );
$$;
revoke all on function private.price_basis(jsonb) from public;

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
  elsif new.status = 'angefragt' then
    new.released_at := null;
  end if;
  return new;
end;
$$;
