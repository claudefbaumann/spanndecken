-- Sortiert alle Einträge einer Gruppe in einem Schritt. Die Zugriffsregeln des Katalogs gelten weiterhin.
create function public.reorder_catalog(item_group public.catalog_group, item_ids uuid[])
returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'Nur Admins dürfen den Katalog sortieren' using errcode = '42501';
  end if;
  if (select array_agg(c.id order by c.id) from public.catalog_items c where c."group" = item_group)
     is distinct from (select array_agg(i order by i) from unnest(item_ids) i) then
    raise exception 'Die Einträge stimmen nicht mit dem Katalog überein' using errcode = '23514';
  end if;
  update public.catalog_items c set sort_order = o.position * 10
  from unnest(item_ids) with ordinality o(id, position)
  where c.id = o.id and c.sort_order <> o.position * 10;
end;
$$;
revoke all on function public.reorder_catalog(public.catalog_group, uuid[]) from public, anon;
grant execute on function public.reorder_catalog(public.catalog_group, uuid[]) to authenticated;
