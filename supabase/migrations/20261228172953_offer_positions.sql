-- Positionen, Rabatt und Skonto, wie sie in Offerten und Rechnungen vorkommen.

-- Rabatt in Prozent je Position (Code) und Skonto in Prozent auf das Zwischentotal, je Offerte.
alter table public.projects
  add column discounts jsonb not null default '{}'::jsonb check (jsonb_typeof(discounts) = 'object' and pg_column_size(discounts) < 20000),
  add column cash_discount numeric(5, 2) not null default 0 check (cash_discount between 0 and 100);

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
    new.discounts := '{}'::jsonb;
    new.cash_discount := 0;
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

  if new.discounts is distinct from old.discounts or new.cash_discount <> old.cash_discount then
    if not (admin and old.status = 'angefragt') then
      raise exception 'Rabatt und Skonto lassen sich nur während der Prüfung anpassen' using errcode = '42501';
    end if;
    if exists (
      select 1 from jsonb_each(new.discounts) d
      where case when jsonb_typeof(d.value) = 'number' then (d.value)::numeric not between 0 and 100 else true end
    ) then
      raise exception 'Ungültiger Rabatt' using errcode = '23514';
    end if;
  end if;

  if new.status = 'entwurf' then
    new.price_snapshot := null;
    new.price_overrides := '{}'::jsonb;
    new.discounts := '{}'::jsonb;
    new.cash_discount := 0;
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


grant update (discounts, cash_discount) on public.projects to authenticated;

alter table public.settings
  add column company_tagline text not null default '' check (char_length(company_tagline) <= 120),
  add column vat_number text not null default '' check (char_length(vat_number) <= 40),
  add column offer_footer text not null default '' check (char_length(offer_footer) <= 800),
  -- 0 = ohne Gültigkeitsdatum
  add column offer_valid_days integer not null default 0 check (offer_valid_days between 0 and 730);
grant update (company_tagline, vat_number, offer_footer, offer_valid_days) on public.settings to authenticated;

-- Neue Einträge mit Beispielpreisen. "follows" schlägt die Menge vor.
insert into public.catalog_items (code, "group", label, unit, price, placeholder, system, sort_order, meta) values
  ('spot-cover',        'light', 'Abdeckung für Einbauspot',           'stk',      10,  true,  false, 52,  '{"follows":"spots"}'),
  ('dali-interface',    'light', 'DALI-Interface',                     'stk',      150, true,  false, 54,  '{}'),
  ('dali-trafo',        'light', 'DALI-Trafo',                         'stk',      100, true,  false, 56,  '{}'),
  ('unterkonstruktion', 'extra', 'Unterkonstruktion für Einbauten',    'stk',      50,  true,  false, 12,  '{"follows":"spots"}'),
  ('dreischichtbrett',  'extra', 'Dreischichtbrett am Rand',           'm',        20,  true,  false, 14,  '{"follows":"perimeter"}'),
  ('blende',            'extra', 'Sichtbare Blende in Aluminium',      'm',        20,  true,  false, 16,  '{}'),
  ('elektro-bauseits',  'extra', 'Elektroarbeiten bauseits',           'pauschal', 0,   false, false, 95,  '{}'),
  ('montagematerial',   'site',  'Montagematerial',                    'pauschal', 100, true,  true,  15,  '{}');
update public.catalog_items set meta = meta || '{"follows":"area"}' where code = 'akustikschaum';
-- Die Anfahrt zählt pro Mal.
update public.catalog_items set unit = 'stk', label = 'Anfahrt und Installation' where code = 'anfahrt';
