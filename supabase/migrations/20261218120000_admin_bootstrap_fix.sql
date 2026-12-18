-- Fix: the first admin could not be created from the SQL editor, because the role guard
-- ran there too and nobody was admin yet.
-- Requests from the app always carry a user JWT (auth.uid() is set). The SQL editor, migrations
-- and server-side jobs run without one. Those trusted contexts may change roles and approval status.
-- RLS still blocks anonymous API clients from updating these tables at all.

create or replace function public.is_trusted_backend() returns boolean
language sql stable as $$
  -- auth.jwt() reads the request's JWT claims (empty in the SQL editor / migrations).
  select auth.uid() is null
     and coalesce(auth.jwt() ->> 'role', '') not in ('anon', 'authenticated');
$$;

create or replace function public.guard_profile_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.role is distinct from old.role or new.email is distinct from old.email)
     and not public.is_admin() and not public.is_trusted_backend() then
    raise exception 'errors.forbidden';
  end if;
  return new;
end $$;

create or replace function public.guard_restaurant_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.approval_status is distinct from old.approval_status or new.owner_id is distinct from old.owner_id)
     and not public.is_admin() and not public.is_trusted_backend() then
    raise exception 'errors.forbidden';
  end if;
  return new;
end $$;

-- Backend safety net for rescue offers: never promise more units than unpromised stock.
create or replace function public.check_offer_stock() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_inventory int; v_held int; v_new_units int;
begin
  if new.status <> 'active' then return new; end if;
  v_new_units := case when tg_op = 'INSERT' then new.remaining else new.remaining - old.remaining end;
  if v_new_units <= 0 then return new; end if; -- reservations/decreases are always fine
  select inventory into v_inventory from public.menu_items where id = new.menu_item_id;
  select coalesce(sum(remaining), 0) into v_held from public.rescue_offers
    where menu_item_id = new.menu_item_id and status = 'active' and pickup_end > now() and id <> new.id;
  if new.remaining > coalesce(v_inventory, 0) - v_held then
    raise exception 'errors.notEnoughStock';
  end if;
  return new;
end $$;
drop trigger if exists check_offer_stock on public.rescue_offers;
create trigger check_offer_stock before insert or update on public.rescue_offers
for each row execute function public.check_offer_stock();
