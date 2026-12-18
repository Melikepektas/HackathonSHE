-- ReBite integration fixes (non-destructive; safe to run after 20261218000000_init.sql).
--  1. Rescue offers: 'closed' status, edit guard, history kept
--  2. Admin user list RPC with accurate counts
--  3. Restaurant phone + public contact email
--  4. Per-item waiting time (minutes)
--  5. Portion soft-removal (is_active) and menu item soft delete (deleted_at)
--  7. Reservation states pending → confirmed → completed / cancelled (+ no_show)

-- ---------------------------------------------------------------- 3. contact info
alter table public.restaurants
  add column if not exists phone text,
  add column if not exists contact_email text;
alter table public.restaurants
  add constraint restaurants_phone_check check (phone is null or phone ~ '^\+?[0-9][0-9 ()-]{5,19}$'),
  add constraint restaurants_contact_email_check check (contact_email is null or contact_email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$');

-- ---------------------------------------------------------------- 4 + 5. menu items / portions
alter table public.menu_items
  add column if not exists wait_minutes int,
  add column if not exists deleted_at timestamptz;
alter table public.menu_items
  add constraint menu_items_wait_minutes_check check (wait_minutes is null or wait_minutes between 0 and 240);
comment on column public.menu_items.wait_minutes is 'Estimated waiting time in MINUTES. NULL = use restaurants.avg_wait_minutes.';

alter table public.portion_options add column if not exists is_active boolean not null default true;

-- Protect history: hard-deleting an item/offer must never cascade into reservations.
alter table public.reservations drop constraint if exists reservations_menu_item_id_fkey;
alter table public.reservations
  add constraint reservations_menu_item_id_fkey foreign key (menu_item_id) references public.menu_items(id) on delete restrict;
alter table public.rescue_offers drop constraint if exists rescue_offers_menu_item_id_fkey;
alter table public.rescue_offers
  add constraint rescue_offers_menu_item_id_fkey foreign key (menu_item_id) references public.menu_items(id) on delete restrict;

-- ---------------------------------------------------------------- 1. offers
alter table public.rescue_offers drop constraint if exists rescue_offers_status_check;
alter table public.rescue_offers
  add constraint rescue_offers_status_check check (status in ('active','sold_out','expired','closed','cancelled'));

create or replace function public.guard_offer_update() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_claimed int := old.quantity - old.remaining;
begin
  -- Finished offers stay finished (sold_out may reopen when a reservation is cancelled).
  if old.status in ('closed','expired','cancelled') and new.status = 'active' then
    raise exception 'errors.offerNotEditable';
  end if;
  if old.status <> 'active' and (new.rescue_price, new.quantity, new.pickup_start, new.pickup_end)
       is distinct from (old.rescue_price, old.quantity, old.pickup_start, old.pickup_end) then
    raise exception 'errors.offerNotEditable';
  end if;
  if new.quantity is distinct from old.quantity then
    if new.quantity < greatest(1, v_claimed) then raise exception 'errors.quantityBelowReserved'; end if;
    new.remaining := new.quantity - v_claimed;
  end if;
  if new.status = 'active' and new.remaining = 0 then new.status := 'sold_out'; end if;
  new.menu_item_id := old.menu_item_id;
  new.restaurant_id := old.restaurant_id;
  new.original_price := old.original_price;
  return new;
end $$;
drop trigger if exists guard_offer_update on public.rescue_offers;
create trigger guard_offer_update before update on public.rescue_offers
for each row execute function public.guard_offer_update();

-- ---------------------------------------------------------------- 7. reservation states
alter table public.reservations drop constraint if exists reservations_status_check;
update public.reservations set status = 'pending' where status = 'reserved';
alter table public.reservations
  add constraint reservations_status_check check (status in ('pending','confirmed','completed','cancelled','no_show'));
alter table public.reservations alter column status set default 'pending';
alter table public.reservations
  add column if not exists confirmed_at timestamptz,
  add column if not exists cancelled_at timestamptz;

-- Validates transitions, stamps times, returns stock on cancel, blocks edits to money/ownership fields.
create or replace function public.reservation_transition() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.user_id, new.restaurant_id, new.menu_item_id, new.rescue_offer_id, new.portion_size, new.quantity,
      new.unit_price, new.original_unit_price, new.pickup_code)
     is distinct from
     (old.user_id, old.restaurant_id, old.menu_item_id, old.rescue_offer_id, old.portion_size, old.quantity,
      old.unit_price, old.original_unit_price, old.pickup_code) then
    raise exception 'errors.forbidden';
  end if;

  if new.status is distinct from old.status then
    if not (
      (old.status = 'pending'   and new.status in ('confirmed','cancelled')) or
      (old.status = 'confirmed' and new.status in ('completed','cancelled','no_show'))
    ) then
      raise exception 'errors.invalidTransition';
    end if;
    if new.status = 'confirmed' then new.confirmed_at := coalesce(new.confirmed_at, now()); end if;
    if new.status = 'cancelled' then
      new.cancelled_at := coalesce(new.cancelled_at, now());
      update public.menu_items set inventory = inventory + old.quantity where id = old.menu_item_id;
      if old.rescue_offer_id is not null then
        update public.rescue_offers
          set remaining = least(quantity, remaining + old.quantity),
              status = case when status = 'sold_out' then 'active' else status end
          where id = old.rescue_offer_id;
      end if;
    end if;
  end if;
  return new;
end $$;
-- Named to sort BEFORE award_eco_points so invalid moves fail first.
drop trigger if exists a_reservation_transition on public.reservations;
create trigger a_reservation_transition before update on public.reservations
for each row execute function public.reservation_transition();

-- Student cancel: the trigger validates the transition and restocks.
create or replace function public.cancel_reservation(p_reservation_id uuid) returns public.reservations
language plpgsql security definer set search_path = public as $$
declare v_res public.reservations;
begin
  select * into v_res from public.reservations where id = p_reservation_id for update;
  if not found or v_res.user_id <> auth.uid() then raise exception 'errors.notFound'; end if;
  update public.reservations set status = 'cancelled' where id = p_reservation_id returning * into v_res;
  return v_res;
end $$;

-- Reservation creation: active portion, live item, active unexpired offer of the same size.
create or replace function public.reserve_item(
  p_menu_item_id uuid, p_portion_size text, p_quantity int default 1, p_rescue_offer_id uuid default null
) returns public.reservations
language plpgsql security definer set search_path = public as $$
declare
  v_item public.menu_items;
  v_portion public.portion_options;
  v_offer public.rescue_offers;
  v_price numeric;
  v_res public.reservations;
begin
  if auth.uid() is null or not exists (select 1 from public.profiles where id = auth.uid() and role = 'student') then
    raise exception 'errors.forbidden';
  end if;
  select * into v_item from public.menu_items where id = p_menu_item_id for update;
  if not found or not v_item.is_available or v_item.deleted_at is not null then raise exception 'errors.notFound'; end if;
  if not exists (select 1 from public.restaurants where id = v_item.restaurant_id and approval_status = 'approved') then
    raise exception 'errors.notFound';
  end if;
  select * into v_portion from public.portion_options
    where menu_item_id = p_menu_item_id and size = p_portion_size and is_active;
  if not found then raise exception 'errors.portionUnavailable'; end if;
  if v_item.inventory < p_quantity then raise exception 'errors.soldOut'; end if;
  v_price := v_portion.price;

  if p_rescue_offer_id is not null then
    select * into v_offer from public.rescue_offers where id = p_rescue_offer_id for update;
    if not found or v_offer.status <> 'active' or v_offer.remaining < p_quantity
       or v_offer.menu_item_id <> p_menu_item_id or v_offer.portion_size <> p_portion_size
       or now() > v_offer.pickup_end then
      raise exception 'errors.offerUnavailable';
    end if;
    update public.rescue_offers set remaining = remaining - p_quantity where id = p_rescue_offer_id;
    v_price := v_offer.rescue_price;
  end if;

  update public.menu_items set inventory = inventory - p_quantity, updated_at = now() where id = p_menu_item_id;

  insert into public.reservations (user_id, restaurant_id, menu_item_id, rescue_offer_id, portion_size, quantity,
                                   unit_price, original_unit_price, pickup_code, status)
  values (auth.uid(), v_item.restaurant_id, p_menu_item_id, p_rescue_offer_id, p_portion_size, p_quantity,
          v_price, v_portion.price, 'RB-' || lpad((floor(random() * 9000) + 1000)::int::text, 4, '0'), 'pending')
  returning * into v_res;
  return v_res;
end $$;

-- ---------------------------------------------------------------- 2. admin user list
create or replace function public.admin_list_users()
returns table (
  id uuid, display_name text, email text, role text, status text, registered_at timestamptz,
  restaurant_id uuid, restaurant_name text, reservation_count int
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'errors.forbidden'; end if;
  return query
    select p.id, p.full_name, p.email, p.role,
           case when p.role = 'restaurant'
                then case coalesce(r.approval_status, 'pending') when 'approved' then 'active' else coalesce(r.approval_status, 'pending') end
                else 'active' end,
           p.created_at, r.id, r.name,
           (select count(*)::int from public.reservations x where x.user_id = p.id and x.status <> 'cancelled')
    from public.profiles p
    left join lateral (select * from public.restaurants rr where rr.owner_id = p.id order by rr.created_at limit 1) r on true;
end $$;
grant execute on function public.admin_list_users() to authenticated;

-- ---------------------------------------------------------------- leaderboard
-- Public ranking: display name + points + rescued meals only.
create or replace function public.eco_leaderboard(p_scope text default 'campus', p_limit int default 20)
returns table (user_id uuid, display_name text, eco_points int, rescued_meals int)
language sql stable security definer set search_path = public as $$
  select p.id, p.full_name,
         coalesce((select sum(e.points) from public.eco_points_transactions e where e.user_id = p.id), 0)::int,
         coalesce((select sum(r.quantity) from public.reservations r
                   where r.user_id = p.id and r.status = 'completed' and r.rescue_offer_id is not null), 0)::int
  from public.profiles p
  where auth.uid() is not null and p.role = 'student'
    and (p_scope = 'campus' or p.id = auth.uid() or exists (
      select 1 from public.friendships f where f.status = 'accepted'
        and ((f.requester_id = auth.uid() and f.addressee_id = p.id) or (f.addressee_id = auth.uid() and f.requester_id = p.id))))
  order by 3 desc, 4 desc, 2
  limit greatest(1, least(p_limit, 100));
$$;
grant execute on function public.eco_leaderboard(text, int) to authenticated;
