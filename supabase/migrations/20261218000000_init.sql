-- ReBite initial schema. Run with `supabase db push` or paste into the SQL editor.
-- Security model:
--   * Every table has RLS enabled.
--   * Roles live in public.profiles.role. Users can never set themselves to 'admin'
--     (signup trigger coerces it, and an update trigger blocks role changes by non-admins).
--   * Restaurant accounts start 'pending'; only admins can change approval_status.
--   * EcoPoints are only written by SECURITY DEFINER triggers (no client insert policy),
--     with a unique (user_id, source_key) constraint to prevent duplicate rewards.
--   * Student health data is in its own table readable only by its owner.
--   * The service-role key is NEVER used by the mobile app.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- settings
create table public.allowed_email_domains (
  domain text primary key check (domain = lower(domain))
);
comment on table public.allowed_email_domains is
  'University email domains allowed to register. Empty table = any domain. Matches subdomains too.';

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null default 'student' check (role in ('student','restaurant','admin')),
  university text,
  locale text not null default 'en' check (locale in ('en','tr')),
  avatar_url text,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create table public.student_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  daily_budget numeric(10,2) not null default 150 check (daily_budget between 1 and 10000),
  diets text[] not null default '{none}',
  allergies text[] not null default '{}',
  other_allergies text[] not null default '{}' check (cardinality(other_allergies) <= 20),
  favorite_foods text[] not null default '{}',
  disliked_foods text[] not null default '{}',
  favorite_categories text[] not null default '{}',
  disliked_categories text[] not null default '{}',
  max_walk_minutes int not null default 10 check (max_walk_minutes between 1 and 120),
  calorie_target int check (calorie_target is null or calorie_target between 100 and 3000),
  preferred_portion text not null default 'regular' check (preferred_portion in ('small','regular','large')),
  completed boolean not null default false,
  updated_at timestamptz not null default now()
);

-- PRIVATE: owner-only. Never joined into friend/group/restaurant queries.
create table public.student_health (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  height_cm numeric(5,1) check (height_cm is null or height_cm between 100 and 250),
  weight_kg numeric(5,1) check (weight_kg is null or weight_kg between 30 and 300),
  weight_goal text check (weight_goal in ('lose','maintain','gain')),
  activity_level text check (activity_level in ('low','moderate','active','very_active')),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- restaurants
create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text not null default '',
  location text not null default '',
  walk_minutes int not null default 5,
  open_time time not null default '08:00',
  close_time time not null default '22:00',
  avg_wait_minutes int not null default 10,
  cuisine text not null default '',
  rating numeric(2,1),
  approval_status text not null default 'pending' check (approval_status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create index on public.restaurants(owner_id);

create or replace function public.owns_restaurant(rid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.restaurants where id = rid and owner_id = auth.uid());
$$;

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  name text not null,
  description text not null default '',
  category text not null,
  is_vegetarian boolean not null default false,
  is_vegan boolean not null default false,
  is_halal boolean not null default false,
  -- NULL = allergen info UNKNOWN (different from '{}' = none of the listed allergens)
  allergens text[],
  ingredients text[],
  inventory int not null default 0 check (inventory >= 0),
  prepared_today int not null default 0 check (prepared_today >= 0),
  is_available boolean not null default true,
  image_url text,
  updated_at timestamptz not null default now()
);
create index on public.menu_items(restaurant_id);

create table public.portion_options (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references public.menu_items(id) on delete cascade,
  size text not null check (size in ('small','regular','large')),
  price numeric(10,2) not null check (price >= 0),
  calories int not null default 0,
  grams int not null default 0,
  unique (menu_item_id, size)
);

create table public.rescue_offers (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  menu_item_id uuid not null references public.menu_items(id) on delete cascade,
  portion_size text not null check (portion_size in ('small','regular','large')),
  original_price numeric(10,2) not null,
  rescue_price numeric(10,2) not null check (rescue_price > 0),
  quantity int not null check (quantity > 0),
  remaining int not null check (remaining >= 0),
  pickup_start timestamptz not null,
  pickup_end timestamptz not null check (pickup_end > pickup_start),
  status text not null default 'active' check (status in ('active','sold_out','expired','cancelled')),
  created_at timestamptz not null default now(),
  check (rescue_price < original_price)
);
create index on public.rescue_offers(status, pickup_end);

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  menu_item_id uuid not null references public.menu_items(id) on delete cascade,
  rescue_offer_id uuid references public.rescue_offers(id) on delete set null,
  portion_size text not null check (portion_size in ('small','regular','large')),
  quantity int not null default 1 check (quantity between 1 and 10),
  unit_price numeric(10,2) not null,
  original_unit_price numeric(10,2) not null,
  status text not null default 'reserved' check (status in ('reserved','completed','cancelled','no_show')),
  pickup_code text not null,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index on public.reservations(user_id);
create index on public.reservations(restaurant_id);

-- ---------------------------------------------------------------- social
create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  check (requester_id <> addressee_id),
  unique (requester_id, addressee_id)
);

create table public.dining_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  decided_restaurant_id uuid references public.restaurants(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.dining_groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create or replace function public.is_group_member(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.group_members where group_id = gid and user_id = auth.uid());
$$;

create table public.group_votes (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.dining_groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (group_id, user_id) -- one vote per member; upsert to change it
);

-- ---------------------------------------------------------------- eco points
create table public.eco_points_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  points int not null,
  reason text not null check (reason in ('rescue_completed','small_portion_choice','reservation_completed','admin_adjustment')),
  source_key text not null,
  created_at timestamptz not null default now(),
  unique (user_id, source_key)
);

-- Configurable impact factors (ESTIMATES).
create table public.impact_factors (
  id int primary key default 1 check (id = 1),
  default_meal_kg numeric not null default 0.4,
  co2_per_kg_food numeric not null default 2.5
);
insert into public.impact_factors default values;

-- My Impact: ESTIMATES. security_invoker so RLS of the caller applies.
create or replace view public.user_impact_stats with (security_invoker = true) as
select
  p.id as user_id,
  coalesce(sum(r.quantity) filter (where r.status = 'completed' and r.rescue_offer_id is not null), 0)::int as rescued_meals,
  round(coalesce(sum(r.quantity * coalesce(po.grams / 1000.0, f.default_meal_kg))
        filter (where r.status = 'completed' and r.rescue_offer_id is not null), 0), 2) as estimated_food_waste_avoided_kg,
  round(coalesce(sum(r.quantity * coalesce(po.grams / 1000.0, f.default_meal_kg))
        filter (where r.status = 'completed' and r.rescue_offer_id is not null), 0) * f.co2_per_kg_food, 2) as estimated_co2_avoided_kg,
  round(coalesce(sum(greatest(r.original_unit_price - r.unit_price, 0) * r.quantity) filter (where r.status = 'completed'), 0), 2) as money_saved,
  (select coalesce(sum(points), 0) from public.eco_points_transactions e where e.user_id = p.id)::int as eco_points
from public.profiles p
cross join public.impact_factors f
left join public.reservations r on r.user_id = p.id
left join public.portion_options po on po.menu_item_id = r.menu_item_id and po.size = r.portion_size
group by p.id, f.default_meal_kg, f.co2_per_kg_food;

-- ================================================================ TRIGGERS

-- New auth user → profile. Validates university domain; never grants admin.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_role text := coalesce(new.raw_user_meta_data->>'role', 'student');
  v_domain text := lower(split_part(new.email, '@', 2));
begin
  if exists (select 1 from public.allowed_email_domains)
     and not exists (select 1 from public.allowed_email_domains d
                     where v_domain = d.domain or v_domain like '%.' || d.domain) then
    raise exception 'auth.errors.notUniversity';
  end if;

  if v_role not in ('student','restaurant') then
    v_role := 'student'; -- admin can only be granted by another admin / SQL
  end if;

  insert into public.profiles (id, email, full_name, role, university)
  values (new.id, lower(new.email), coalesce(new.raw_user_meta_data->>'full_name', ''), v_role,
          new.raw_user_meta_data->>'university');

  if v_role = 'student' then
    insert into public.student_preferences (user_id) values (new.id);
  elsif v_role = 'restaurant' and new.raw_user_meta_data ? 'restaurant_name' then
    insert into public.restaurants (owner_id, name, description, location, open_time, close_time, cuisine, approval_status)
    values (new.id,
            new.raw_user_meta_data->>'restaurant_name',
            coalesce(new.raw_user_meta_data->>'restaurant_description', ''),
            coalesce(new.raw_user_meta_data->>'restaurant_location', ''),
            coalesce((new.raw_user_meta_data->>'open_time')::time, '08:00'),
            coalesce((new.raw_user_meta_data->>'close_time')::time, '22:00'),
            coalesce(new.raw_user_meta_data->>'cuisine', ''),
            'pending');
  end if;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Block role / email changes by non-admins.
create or replace function public.guard_profile_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.role is distinct from old.role or new.email is distinct from old.email) and not public.is_admin() then
    raise exception 'errors.forbidden';
  end if;
  return new;
end $$;
create trigger guard_profile_update before update on public.profiles
for each row execute function public.guard_profile_update();

-- Only admins may change approval status; owners may edit other fields.
create or replace function public.guard_restaurant_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.approval_status is distinct from old.approval_status and not public.is_admin() then
    raise exception 'errors.forbidden';
  end if;
  if new.owner_id is distinct from old.owner_id and not public.is_admin() then
    raise exception 'errors.forbidden';
  end if;
  return new;
end $$;
create trigger guard_restaurant_update before update on public.restaurants
for each row execute function public.guard_restaurant_update();

-- Restaurants created by clients always start pending.
create or replace function public.force_pending_restaurant() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then new.approval_status := 'pending'; end if;
  return new;
end $$;
create trigger force_pending_restaurant before insert on public.restaurants
for each row execute function public.force_pending_restaurant();

-- Completed reservation → EcoPoints (idempotent via unique source_key).
create or replace function public.award_eco_points() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'completed' and old.status is distinct from 'completed' then
    new.completed_at := coalesce(new.completed_at, now());
    if new.rescue_offer_id is not null then
      insert into public.eco_points_transactions (user_id, points, reason, source_key)
      values (new.user_id, 20 * new.quantity, 'rescue_completed', 'reservation:' || new.id || ':rescue')
      on conflict (user_id, source_key) do nothing;
    else
      insert into public.eco_points_transactions (user_id, points, reason, source_key)
      values (new.user_id, 5, 'reservation_completed', 'reservation:' || new.id || ':completed')
      on conflict (user_id, source_key) do nothing;
    end if;
    if new.portion_size = 'small' then
      insert into public.eco_points_transactions (user_id, points, reason, source_key)
      values (new.user_id, 3, 'small_portion_choice', 'reservation:' || new.id || ':small')
      on conflict (user_id, source_key) do nothing;
    end if;
  end if;
  return new;
end $$;
create trigger award_eco_points before update on public.reservations
for each row execute function public.award_eco_points();

-- ================================================================ RPCs

-- Atomic reservation: checks stock, applies rescue price, decrements inventory.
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
  if auth.uid() is null then raise exception 'errors.forbidden'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'student') then
    raise exception 'errors.forbidden';
  end if;
  select * into v_item from public.menu_items where id = p_menu_item_id for update;
  if not found or not v_item.is_available then raise exception 'errors.notFound'; end if;
  if not exists (select 1 from public.restaurants where id = v_item.restaurant_id and approval_status = 'approved') then
    raise exception 'errors.notFound';
  end if;
  select * into v_portion from public.portion_options where menu_item_id = p_menu_item_id and size = p_portion_size;
  if not found then raise exception 'errors.portionUnavailable'; end if;
  if v_item.inventory < p_quantity then raise exception 'errors.soldOut'; end if;
  v_price := v_portion.price;

  if p_rescue_offer_id is not null then
    select * into v_offer from public.rescue_offers where id = p_rescue_offer_id for update;
    if not found or v_offer.status <> 'active' or v_offer.remaining < p_quantity
       or v_offer.menu_item_id <> p_menu_item_id or now() > v_offer.pickup_end then
      raise exception 'errors.offerUnavailable';
    end if;
    update public.rescue_offers
      set remaining = remaining - p_quantity,
          status = case when remaining - p_quantity = 0 then 'sold_out' else status end
      where id = p_rescue_offer_id;
    v_price := v_offer.rescue_price;
  end if;

  update public.menu_items set inventory = inventory - p_quantity, updated_at = now() where id = p_menu_item_id;

  insert into public.reservations (user_id, restaurant_id, menu_item_id, rescue_offer_id, portion_size, quantity,
                                   unit_price, original_unit_price, pickup_code)
  values (auth.uid(), v_item.restaurant_id, p_menu_item_id, p_rescue_offer_id, p_portion_size, p_quantity,
          v_price, v_portion.price, 'RB-' || lpad((floor(random() * 9000) + 1000)::int::text, 4, '0'))
  returning * into v_res;
  return v_res;
end $$;

create or replace function public.cancel_reservation(p_reservation_id uuid) returns public.reservations
language plpgsql security definer set search_path = public as $$
declare v_res public.reservations;
begin
  select * into v_res from public.reservations where id = p_reservation_id for update;
  if not found or v_res.user_id <> auth.uid() then raise exception 'errors.notFound'; end if;
  if v_res.status <> 'reserved' then raise exception 'errors.invalidState'; end if;
  update public.menu_items set inventory = inventory + v_res.quantity where id = v_res.menu_item_id;
  if v_res.rescue_offer_id is not null then
    update public.rescue_offers set remaining = remaining + v_res.quantity,
      status = case when status = 'sold_out' then 'active' else status end
      where id = v_res.rescue_offer_id;
  end if;
  update public.reservations set status = 'cancelled' where id = p_reservation_id returning * into v_res;
  return v_res;
end $$;

-- Find a student by email for friend requests without exposing the profiles table.
create or replace function public.find_student_by_email(p_email text)
returns table (id uuid, full_name text, email text)
language sql stable security definer set search_path = public as $$
  select id, full_name, email from public.profiles
  where email = lower(trim(p_email)) and role = 'student' and auth.uid() is not null;
$$;

-- Group recommendation input: ONLY non-sensitive preference fields of members.
create or replace function public.group_member_preferences(p_group_id uuid)
returns table (user_id uuid, daily_budget numeric, diets text[], allergies text[], other_allergies text[],
               favorite_categories text[], max_walk_minutes int)
language sql stable security definer set search_path = public as $$
  select sp.user_id, sp.daily_budget, sp.diets, sp.allergies, sp.other_allergies, sp.favorite_categories, sp.max_walk_minutes
  from public.student_preferences sp
  join public.group_members gm on gm.user_id = sp.user_id
  where gm.group_id = p_group_id and public.is_group_member(p_group_id);
$$;

-- ================================================================ RLS
alter table public.allowed_email_domains enable row level security;
alter table public.profiles enable row level security;
alter table public.student_preferences enable row level security;
alter table public.student_health enable row level security;
alter table public.restaurants enable row level security;
alter table public.menu_items enable row level security;
alter table public.portion_options enable row level security;
alter table public.rescue_offers enable row level security;
alter table public.reservations enable row level security;
alter table public.friendships enable row level security;
alter table public.dining_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_votes enable row level security;
alter table public.eco_points_transactions enable row level security;
alter table public.impact_factors enable row level security;

create policy "domains readable" on public.allowed_email_domains for select using (true);
create policy "domains admin" on public.allowed_email_domains for all using (public.is_admin()) with check (public.is_admin());

create policy "impact factors readable" on public.impact_factors for select using (true);
create policy "impact factors admin" on public.impact_factors for update using (public.is_admin());

-- profiles: own row, friends/group co-members (name only via app), admins all.
create policy "profiles self read" on public.profiles for select using (
  id = auth.uid() or public.is_admin()
  or exists (select 1 from public.friendships f where f.status in ('accepted','pending')
             and ((f.requester_id = auth.uid() and f.addressee_id = profiles.id)
               or (f.addressee_id = auth.uid() and f.requester_id = profiles.id)))
  or exists (select 1 from public.group_members a join public.group_members b on a.group_id = b.group_id
             where a.user_id = auth.uid() and b.user_id = profiles.id)
  or exists (select 1 from public.reservations r join public.restaurants rs on rs.id = r.restaurant_id
             where r.user_id = profiles.id and rs.owner_id = auth.uid())
);
create policy "profiles self update" on public.profiles for update using (id = auth.uid() or public.is_admin());

-- preferences: owner + accepted friends may read (for friend-aware recommendations).
create policy "prefs owner all" on public.student_preferences for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "prefs friends read" on public.student_preferences for select using (
  exists (select 1 from public.friendships f where f.status = 'accepted'
          and ((f.requester_id = auth.uid() and f.addressee_id = user_id)
            or (f.addressee_id = auth.uid() and f.requester_id = user_id)))
);

-- health: OWNER ONLY. No admin, friend, group or restaurant access.
create policy "health owner only" on public.student_health for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- restaurants: approved visible to all signed-in users; owner + admin see their own/all.
create policy "restaurants read" on public.restaurants for select using (
  approval_status = 'approved' or owner_id = auth.uid() or public.is_admin()
);
create policy "restaurants owner insert" on public.restaurants for insert with check (
  owner_id = auth.uid() and exists (select 1 from public.profiles where id = auth.uid() and role = 'restaurant')
);
create policy "restaurants owner update" on public.restaurants for update using (owner_id = auth.uid() or public.is_admin());

-- menu + portions: readable when restaurant readable; writable by owner.
create policy "menu read" on public.menu_items for select using (
  exists (select 1 from public.restaurants r where r.id = restaurant_id
          and (r.approval_status = 'approved' or r.owner_id = auth.uid() or public.is_admin()))
);
create policy "menu owner write" on public.menu_items for all using (public.owns_restaurant(restaurant_id))
  with check (public.owns_restaurant(restaurant_id));

create policy "portions read" on public.portion_options for select using (
  exists (select 1 from public.menu_items m where m.id = menu_item_id)
);
create policy "portions owner write" on public.portion_options for all using (
  exists (select 1 from public.menu_items m where m.id = menu_item_id and public.owns_restaurant(m.restaurant_id))
) with check (
  exists (select 1 from public.menu_items m where m.id = menu_item_id and public.owns_restaurant(m.restaurant_id))
);

create policy "offers read" on public.rescue_offers for select using (
  exists (select 1 from public.restaurants r where r.id = restaurant_id
          and (r.approval_status = 'approved' or r.owner_id = auth.uid() or public.is_admin()))
);
create policy "offers owner write" on public.rescue_offers for all using (public.owns_restaurant(restaurant_id))
  with check (public.owns_restaurant(restaurant_id));

-- reservations: created via reserve_item(); student reads own; restaurant reads/updates its own.
create policy "reservations student read" on public.reservations for select using (user_id = auth.uid());
create policy "reservations restaurant read" on public.reservations for select using (public.owns_restaurant(restaurant_id) or public.is_admin());
create policy "reservations restaurant update" on public.reservations for update using (public.owns_restaurant(restaurant_id));

-- friendships
create policy "friendships read" on public.friendships for select using (requester_id = auth.uid() or addressee_id = auth.uid());
create policy "friendships create" on public.friendships for insert with check (requester_id = auth.uid());
create policy "friendships respond" on public.friendships for update using (addressee_id = auth.uid() or requester_id = auth.uid());
create policy "friendships delete" on public.friendships for delete using (requester_id = auth.uid() or addressee_id = auth.uid());

-- groups
create policy "groups read" on public.dining_groups for select using (owner_id = auth.uid() or public.is_group_member(id));
create policy "groups create" on public.dining_groups for insert with check (owner_id = auth.uid());
create policy "groups update" on public.dining_groups for update using (owner_id = auth.uid() or public.is_group_member(id));
create policy "groups delete" on public.dining_groups for delete using (owner_id = auth.uid());

create policy "members read" on public.group_members for select using (public.is_group_member(group_id)
  or exists (select 1 from public.dining_groups g where g.id = group_id and g.owner_id = auth.uid()));
create policy "members add by owner" on public.group_members for insert with check (
  exists (select 1 from public.dining_groups g where g.id = group_id and g.owner_id = auth.uid())
);
create policy "members leave" on public.group_members for delete using (user_id = auth.uid()
  or exists (select 1 from public.dining_groups g where g.id = group_id and g.owner_id = auth.uid()));

create policy "votes read" on public.group_votes for select using (public.is_group_member(group_id));
create policy "votes cast" on public.group_votes for insert with check (user_id = auth.uid() and public.is_group_member(group_id));
create policy "votes change" on public.group_votes for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "votes delete" on public.group_votes for delete using (user_id = auth.uid());

-- eco points: read own; NO client insert/update/delete (written by triggers only).
create policy "eco read own" on public.eco_points_transactions for select using (user_id = auth.uid() or public.is_admin());

grant execute on function public.reserve_item(uuid, text, int, uuid) to authenticated;
grant execute on function public.cancel_reservation(uuid) to authenticated;
grant execute on function public.find_student_by_email(text) to authenticated;
grant execute on function public.group_member_preferences(uuid) to authenticated;
