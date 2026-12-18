-- Migratie: verwijderde producten bewaren en terugzetten (alleen eigenaar)
-- Eenmalig uitvoeren in de Supabase SQL Editor van het bestaande project.
--
-- Bij elke verwijdering van een product wordt de volledige rij eerst in
-- deleted_products bewaard. Alleen het eigenaarsaccount (profiles.is_owner, zie
-- 007_owner_account.sql) kan dat archief inzien en een product terugzetten;
-- andere admins niet, ook niet rechtstreeks via de API.

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select is_owner from public.profiles where id = auth.uid()), false);
$$;

create table public.deleted_products (
  id uuid primary key,
  -- Volledige productrij op het moment van verwijderen (ook toekomstige kolommen).
  data jsonb not null,
  deleted_at timestamptz not null default now(),
  deleted_by uuid references public.profiles(id) on delete set null,
  deleted_by_email text
);
create index deleted_products_deleted_at_idx on public.deleted_products (deleted_at desc);

alter table public.deleted_products enable row level security;
-- Alleen lezen voor de eigenaar. Schrijven gebeurt uitsluitend door de trigger
-- en de herstelfunctie hieronder (security definer).
create policy "deleted_products select owner only"
  on public.deleted_products for select
  using (public.is_owner());

create or replace function public.archive_deleted_product()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.deleted_products (id, data, deleted_by, deleted_by_email)
  values (old.id, to_jsonb(old), auth.uid(), (select email from public.profiles where id = auth.uid()))
  on conflict (id) do update
    set data = excluded.data, deleted_at = now(), deleted_by = excluded.deleted_by, deleted_by_email = excluded.deleted_by_email;
  return old;
end;
$$;

create trigger archive_deleted_product
  before delete on public.products
  for each row execute function public.archive_deleted_product();

-- Zet een verwijderd product terug (met hetzelfde id), alleen voor de eigenaar.
create or replace function public.restore_deleted_product(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  archived public.deleted_products;
  restored public.products;
begin
  if not public.is_owner() then
    raise exception 'Alleen de eigenaar kan verwijderde producten terugzetten.';
  end if;

  select * into archived from public.deleted_products where id = p_id;
  if not found then
    raise exception 'Dit verwijderde product bestaat niet (meer).';
  end if;

  restored := jsonb_populate_record(null::public.products, archived.data);
  if exists (
    select 1 from public.products
    where upper(trim(article_number)) = upper(trim(restored.article_number))
  ) then
    raise exception 'Er bestaat al een artikel met artikelnummer %.', restored.article_number;
  end if;

  -- Voorkomt dat log_product_change dit ook als "Artikel aangemaakt" logt.
  perform set_config('app.restoring_product', '1', true);
  insert into public.products select restored.*;
  perform set_config('app.restoring_product', '', true);
  delete from public.deleted_products where id = p_id;
  perform public.log_activity('product_restored', restored.article_number,
    jsonb_build_object('description', restored.description, 'ean', restored.ean));
end;
$$;

revoke execute on function public.archive_deleted_product() from public, anon, authenticated;
revoke execute on function public.restore_deleted_product(uuid) from public, anon;
grant execute on function public.restore_deleted_product(uuid) to authenticated;
revoke execute on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;

-- log_product_change (zie 006) met uitzondering voor terugzetten.
create or replace function public.log_product_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  changes jsonb := '{}'::jsonb;
begin
  if tg_op = 'INSERT' then
    -- Terugzetten van een verwijderd product: dat logt restore_deleted_product zelf.
    if current_setting('app.restoring_product', true) = '1' then
      return new;
    end if;
    perform public.log_activity('product_created', new.article_number, jsonb_build_object(
      'description', new.description, 'ean', new.ean, 'company_id', new.company_id,
      'units_per_box', new.units_per_box, 'variable_units', new.variable_units));
    return new;
  elsif tg_op = 'DELETE' then
    perform public.log_activity('product_deleted', old.article_number, jsonb_build_object(
      'description', old.description, 'ean', old.ean));
    return old;
  end if;

  if new.article_number is distinct from old.article_number then
    changes := changes || jsonb_build_object('article_number', jsonb_build_array(old.article_number, new.article_number));
  end if;
  if new.description is distinct from old.description then
    changes := changes || jsonb_build_object('description', jsonb_build_array(old.description, new.description));
  end if;
  if new.ean is distinct from old.ean then
    changes := changes || jsonb_build_object('ean', jsonb_build_array(old.ean, new.ean));
  end if;
  if new.company_id is distinct from old.company_id then
    changes := changes || jsonb_build_object('company_id', jsonb_build_array(old.company_id, new.company_id));
  end if;
  if new.units_per_box is distinct from old.units_per_box then
    changes := changes || jsonb_build_object('units_per_box', jsonb_build_array(old.units_per_box, new.units_per_box));
  end if;
  if new.variable_units is distinct from old.variable_units then
    changes := changes || jsonb_build_object('variable_units', jsonb_build_array(old.variable_units, new.variable_units));
  end if;

  if changes <> '{}'::jsonb then
    perform public.log_activity('product_updated', new.article_number, jsonb_build_object('changes', changes));
  end if;
  return new;
end;
$$;
