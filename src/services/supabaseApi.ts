// Live implementation of ReBiteApi backed by Supabase (anon key + user JWT; RLS enforced).
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  calculateImpact,
  isStrongPassword,
  isUniversityEmail,
  isValidEmail,
  rankRescueOffers,
  recommendFood,
  recommendRestaurantsForGroup,
  tallyVotes,
} from '../algorithms/index.ts';
import type {
  DiningGroup,
  EcoPointsTransaction,
  FriendSummary,
  GroupVote,
  MenuItem,
  PortionOption,
  Profile,
  RescueOffer,
  Reservation,
  Restaurant,
  Result,
  Session,
  StudentHealth,
  StudentPreferences,
} from '../types/index.ts';
import { fail, ok, type ReBiteApi } from './contracts.ts';
import { checkOfferPatch, defaultPreferences } from './demoApi.ts';

type Row = Record<string, any>;

const hhmm = (t: string) => (t ?? '').slice(0, 5);

const toProfile = (r: Row): Profile => ({
  id: r.id, email: r.email, fullName: r.full_name, role: r.role, university: r.university,
  locale: r.locale, avatarUrl: r.avatar_url, createdAt: r.created_at,
});
const toPrefs = (r: Row): StudentPreferences => ({
  userId: r.user_id, dailyBudget: Number(r.daily_budget), diets: r.diets ?? ['none'], allergies: r.allergies ?? [],
  otherAllergies: r.other_allergies ?? [], favoriteFoods: r.favorite_foods ?? [], dislikedFoods: r.disliked_foods ?? [],
  favoriteCategories: r.favorite_categories ?? [], dislikedCategories: r.disliked_categories ?? [],
  maxWalkMinutes: r.max_walk_minutes ?? 10, calorieTarget: r.calorie_target, preferredPortion: r.preferred_portion ?? 'regular',
  completed: !!r.completed,
});
const fromPrefs = (p: Partial<StudentPreferences>): Row => {
  const m: Row = {};
  if (p.dailyBudget !== undefined) m.daily_budget = p.dailyBudget;
  if (p.diets !== undefined) m.diets = p.diets;
  if (p.allergies !== undefined) m.allergies = p.allergies;
  if (p.otherAllergies !== undefined) m.other_allergies = p.otherAllergies;
  if (p.favoriteFoods !== undefined) m.favorite_foods = p.favoriteFoods;
  if (p.dislikedFoods !== undefined) m.disliked_foods = p.dislikedFoods;
  if (p.favoriteCategories !== undefined) m.favorite_categories = p.favoriteCategories;
  if (p.dislikedCategories !== undefined) m.disliked_categories = p.dislikedCategories;
  if (p.maxWalkMinutes !== undefined) m.max_walk_minutes = p.maxWalkMinutes;
  if (p.calorieTarget !== undefined) m.calorie_target = p.calorieTarget;
  if (p.preferredPortion !== undefined) m.preferred_portion = p.preferredPortion;
  if (p.completed !== undefined) m.completed = p.completed;
  return m;
};
const toHealth = (r: Row): StudentHealth => ({
  userId: r.user_id, heightCm: r.height_cm, weightKg: r.weight_kg, weightGoal: r.weight_goal, activityLevel: r.activity_level,
});
const toRestaurant = (r: Row): Restaurant => ({
  id: r.id, ownerId: r.owner_id, name: r.name, description: r.description, location: r.location,
  walkMinutes: r.walk_minutes, openTime: hhmm(r.open_time), closeTime: hhmm(r.close_time),
  avgWaitMinutes: r.avg_wait_minutes, cuisine: r.cuisine, contact: r.contact ?? null, approvalStatus: r.approval_status,
  rating: r.rating == null ? null : Number(r.rating),
});
const fromRestaurant = (p: Partial<Restaurant>): Row => {
  const m: Row = {};
  const map: [keyof Restaurant, string][] = [
    ['name', 'name'], ['description', 'description'], ['location', 'location'], ['walkMinutes', 'walk_minutes'],
    ['openTime', 'open_time'], ['closeTime', 'close_time'], ['avgWaitMinutes', 'avg_wait_minutes'], ['cuisine', 'cuisine'], ['contact', 'contact'],
  ];
  for (const [k, c] of map) if (p[k] !== undefined) m[c] = p[k];
  return m;
};
const toPortion = (r: Row): PortionOption => ({
  id: r.id, menuItemId: r.menu_item_id, size: r.size, price: Number(r.price), calories: r.calories, grams: r.grams,
});
const toMenuItem = (r: Row): MenuItem => ({
  id: r.id, restaurantId: r.restaurant_id, name: r.name, description: r.description, category: r.category,
  isVegetarian: r.is_vegetarian, isVegan: r.is_vegan, isHalal: r.is_halal, allergens: r.allergens,
  ingredients: r.ingredients, inventory: r.inventory, preparedToday: r.prepared_today, isAvailable: r.is_available,
  waitMinutes: r.wait_minutes ?? null, imageUrl: r.image_url, portions: (r.portion_options ?? []).map(toPortion),
});
const fromMenuItem = (p: Partial<MenuItem>): Row => {
  const m: Row = {};
  const map: [keyof MenuItem, string][] = [
    ['name', 'name'], ['description', 'description'], ['category', 'category'], ['isVegetarian', 'is_vegetarian'],
    ['isVegan', 'is_vegan'], ['isHalal', 'is_halal'], ['allergens', 'allergens'], ['ingredients', 'ingredients'],
    ['inventory', 'inventory'], ['preparedToday', 'prepared_today'], ['isAvailable', 'is_available'], ['waitMinutes', 'wait_minutes'], ['imageUrl', 'image_url'],
  ];
  for (const [k, c] of map) if (p[k] !== undefined) m[c] = p[k];
  return m;
};
const toOffer = (r: Row): RescueOffer => ({
  id: r.id, restaurantId: r.restaurant_id, menuItemId: r.menu_item_id, portionSize: r.portion_size,
  originalPrice: Number(r.original_price), rescuePrice: Number(r.rescue_price), quantity: r.quantity, remaining: r.remaining,
  pickupStart: r.pickup_start, pickupEnd: r.pickup_end, status: r.status, createdAt: r.created_at,
});
const toReservation = (r: Row): Reservation => ({
  id: r.id, userId: r.user_id, restaurantId: r.restaurant_id, menuItemId: r.menu_item_id, rescueOfferId: r.rescue_offer_id,
  portionSize: r.portion_size, quantity: r.quantity, unitPrice: Number(r.unit_price),
  originalUnitPrice: Number(r.original_unit_price), status: r.status, pickupCode: r.pickup_code,
  createdAt: r.created_at, completedAt: r.completed_at,
});
const toEco = (r: Row): EcoPointsTransaction => ({
  id: r.id, userId: r.user_id, points: r.points, reason: r.reason, sourceKey: r.source_key, createdAt: r.created_at,
});
const toVote = (r: Row): GroupVote => ({
  id: r.id, groupId: r.group_id, userId: r.user_id, restaurantId: r.restaurant_id, createdAt: r.created_at,
});

const MENU_SELECT = '*, portion_options(*)';

/** Map Supabase/Postgres errors to i18n keys when we raised them ourselves. */
const errKey = (e: { message?: string } | null | undefined) => {
  const m = e?.message ?? 'errors.unknown';
  const known = m.match(/(auth\.errors\.\w+|errors\.\w+)/);
  if (known) return known[1];
  if (/Invalid login credentials/i.test(m)) return 'auth.errors.invalidCredentials';
  if (/already registered/i.test(m)) return 'auth.errors.emailTaken';
  return m;
};

async function wrap<T>(p: PromiseLike<{ data: any; error: any }>, map: (d: any) => T): Promise<Result<T>> {
  const { data, error } = await p;
  if (error) return fail(errKey(error));
  return ok(map(data));
}

export function createSupabaseApi(sb: SupabaseClient, opts: { allowedDomains?: string[] } = {}): ReBiteApi {
  const sessionFor = async (userId: string): Promise<Result<Session>> => {
    const { data, error } = await sb.from('profiles').select('*').eq('id', userId).single();
    if (error || !data) return fail(errKey(error));
    return ok({ user: toProfile(data), source: 'live' });
  };

  const loadCatalog = async () => {
    const [r, m, o] = await Promise.all([
      sb.from('restaurants').select('*').eq('approval_status', 'approved'),
      sb.from('menu_items').select(MENU_SELECT),
      sb.from('rescue_offers').select('*').eq('status', 'active'),
    ]);
    const error = r.error ?? m.error ?? o.error;
    return {
      error,
      restaurants: (r.data ?? []).map(toRestaurant),
      menuItems: (m.data ?? []).map(toMenuItem),
      offers: (o.data ?? []).map(toOffer),
    };
  };

  return {
    source: 'live',

    async getSession() {
      const { data } = await sb.auth.getSession();
      if (!data.session) return ok(null);
      const s = await sessionFor(data.session.user.id);
      return s.ok ? s : ok(null);
    },
    async signIn(email, password) {
      const { data, error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (error || !data.user) return fail(errKey(error));
      return sessionFor(data.user.id);
    },
    async register(input) {
      const email = input.email.trim().toLowerCase();
      if (!isValidEmail(email)) return fail('auth.errors.invalidEmail');
      if (!isUniversityEmail(email, opts.allowedDomains ?? [])) return fail('auth.errors.notUniversity');
      if (!isStrongPassword(input.password)) return fail('auth.errors.passwordShort');
      if (!input.fullName.trim()) return fail('auth.errors.nameRequired');
      if ((input.role as string) !== 'student' && (input.role as string) !== 'restaurant') return fail('auth.errors.invalidRole');
      const meta: Row = { full_name: input.fullName.trim(), role: input.role, university: input.university ?? null };
      if (input.role === 'restaurant') {
        if (!input.restaurant?.name?.trim()) return fail('auth.errors.restaurantRequired');
        Object.assign(meta, {
          restaurant_name: input.restaurant.name, restaurant_description: input.restaurant.description,
          restaurant_location: input.restaurant.location, open_time: input.restaurant.openTime,
          close_time: input.restaurant.closeTime, cuisine: input.restaurant.cuisine,
        });
      }
      const { data, error } = await sb.auth.signUp({ email, password: input.password, options: { data: meta } });
      if (error || !data.user) return fail(errKey(error));
      if (!data.session) return fail('auth.errors.confirmEmail');
      return sessionFor(data.user.id);
    },
    async signOut() {
      const { error } = await sb.auth.signOut();
      return error ? fail(errKey(error)) : ok(undefined);
    },
    onAuthChange(cb) {
      const { data } = sb.auth.onAuthStateChange(async (_e, s) => {
        if (!s) return cb(null);
        const r = await sessionFor(s.user.id);
        cb(r.ok ? r.data : null);
      });
      return () => data.subscription.unsubscribe();
    },

    async getPreferences(userId) {
      const { data, error } = await sb.from('student_preferences').select('*').eq('user_id', userId).maybeSingle();
      if (error) return fail(errKey(error));
      return ok(data ? toPrefs(data) : defaultPreferences(userId));
    },
    updatePreferences: (userId, patch) =>
      wrap(sb.from('student_preferences').upsert({ user_id: userId, ...fromPrefs(patch), updated_at: new Date().toISOString() }).select().single(), toPrefs),
    async getHealth(userId) {
      const { data, error } = await sb.from('student_health').select('*').eq('user_id', userId).maybeSingle();
      if (error) return fail(errKey(error));
      return ok(data ? toHealth(data) : { userId });
    },
    updateHealth: (userId, patch) =>
      wrap(
        sb.from('student_health').upsert({
          user_id: userId, height_cm: patch.heightCm, weight_kg: patch.weightKg,
          weight_goal: patch.weightGoal, activity_level: patch.activityLevel, updated_at: new Date().toISOString(),
        }).select().single(),
        toHealth,
      ),

    async listRestaurants(o) {
      let q = sb.from('restaurants').select('*').order('name');
      if (!o?.includeUnapproved) q = q.eq('approval_status', 'approved');
      return wrap(q, (d) => d.map(toRestaurant));
    },
    getRestaurant: (id) => wrap(sb.from('restaurants').select('*').eq('id', id).single(), toRestaurant),
    listMenu: (rid) => wrap(sb.from('menu_items').select(MENU_SELECT).eq('restaurant_id', rid).order('name'), (d) => d.map(toMenuItem)),
    getMenuItem: (id) => wrap(sb.from('menu_items').select(MENU_SELECT).eq('id', id).single(), toMenuItem),

    async getRecommendations(userId, ctx) {
      const prefs = await this.getPreferences(userId);
      if (!prefs.ok) return prefs;
      const cat = await loadCatalog();
      if (cat.error) return fail(errKey(cat.error));
      let friendsPreferences = ctx.friendsPreferences;
      if (!friendsPreferences) {
        const fp = await sb.from('student_preferences').select('*').neq('user_id', userId);
        friendsPreferences = (fp.data ?? []).map(toPrefs); // RLS limits this to accepted friends
      }
      return ok(recommendFood({ prefs: prefs.data, context: { ...ctx, friendsPreferences }, restaurants: cat.restaurants, menuItems: cat.menuItems, rescueOffers: cat.offers }));
    },
    async listRescueOffers(userId) {
      const cat = await loadCatalog();
      if (cat.error) return fail(errKey(cat.error));
      const prefs = userId ? await this.getPreferences(userId) : null;
      return ok(rankRescueOffers({ offers: cat.offers, menuItems: cat.menuItems, restaurants: cat.restaurants, prefs: prefs?.ok ? prefs.data : null }));
    },

    createReservation: (_userId, input) =>
      wrap(
        sb.rpc('reserve_item', {
          p_menu_item_id: input.menuItemId, p_portion_size: input.portionSize,
          p_quantity: input.quantity ?? 1, p_rescue_offer_id: input.rescueOfferId ?? null,
        }),
        toReservation,
      ),
    listMyReservations: (userId) =>
      wrap(sb.from('reservations').select('*').eq('user_id', userId).order('created_at', { ascending: false }), (d) => d.map(toReservation)),
    cancelReservation: (id) => wrap(sb.rpc('cancel_reservation', { p_reservation_id: id }), toReservation),

    async listFriends(userId) {
      const { data, error } = await sb
        .from('friendships')
        .select('*, requester:profiles!friendships_requester_id_fkey(id,full_name,email), addressee:profiles!friendships_addressee_id_fkey(id,full_name,email)')
        .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
        .neq('status', 'declined');
      if (error) return fail(errKey(error));
      return ok(
        (data ?? []).map((f: Row): FriendSummary => {
          const outgoing = f.requester_id === userId;
          const other = outgoing ? f.addressee : f.requester;
          return { friendshipId: f.id, status: f.status, direction: outgoing ? 'outgoing' : 'incoming', user: { id: other?.id, fullName: other?.full_name, email: other?.email } };
        }),
      );
    },
    async sendFriendRequest(userId, email) {
      const found = await sb.rpc('find_student_by_email', { p_email: email });
      const other = (found.data as Row[] | null)?.[0];
      if (found.error || !other || other.id === userId) return fail('errors.userNotFound');
      const { data, error } = await sb.from('friendships').insert({ requester_id: userId, addressee_id: other.id }).select().single();
      if (error) return fail(/duplicate/i.test(error.message) ? 'errors.alreadyFriends' : errKey(error));
      return ok({ friendshipId: data.id, status: 'pending', direction: 'outgoing', user: { id: other.id, fullName: other.full_name, email: other.email } });
    },
    async respondFriendRequest(id, accept) {
      const { error } = await sb.from('friendships').update({ status: accept ? 'accepted' : 'declined' }).eq('id', id);
      return error ? fail(errKey(error)) : ok(undefined);
    },

    async listGroups(userId) {
      const { data, error } = await sb.from('dining_groups').select('*, group_members(user_id)');
      if (error) return fail(errKey(error));
      return ok(
        (data ?? [])
          .map((g: Row): DiningGroup => ({ id: g.id, name: g.name, ownerId: g.owner_id, createdAt: g.created_at, decidedRestaurantId: g.decided_restaurant_id, memberIds: (g.group_members ?? []).map((m: Row) => m.user_id) }))
          .filter((g) => g.memberIds.includes(userId)),
      );
    },
    async createGroup(userId, name, memberIds) {
      const { data, error } = await sb.from('dining_groups').insert({ name: name.trim() || 'Group', owner_id: userId }).select().single();
      if (error) return fail(errKey(error));
      const ids = Array.from(new Set([userId, ...memberIds]));
      const m = await sb.from('group_members').insert(ids.map((id) => ({ group_id: data.id, user_id: id })));
      if (m.error) return fail(errKey(m.error));
      return ok({ id: data.id, name: data.name, ownerId: userId, memberIds: ids, createdAt: data.created_at, decidedRestaurantId: null });
    },
    async getGroup(groupId) {
      const [g, m, v] = await Promise.all([
        sb.from('dining_groups').select('*').eq('id', groupId).single(),
        sb.from('group_members').select('user_id, profiles(id, full_name)').eq('group_id', groupId),
        sb.from('group_votes').select('*').eq('group_id', groupId),
      ]);
      const error = g.error ?? m.error ?? v.error;
      if (error) return fail(errKey(error));
      const votes = (v.data ?? []).map(toVote);
      const members = (m.data ?? []).map((x: Row) => ({ id: x.user_id, fullName: x.profiles?.full_name ?? '' }));
      return ok({
        group: { id: g.data.id, name: g.data.name, ownerId: g.data.owner_id, createdAt: g.data.created_at, decidedRestaurantId: g.data.decided_restaurant_id, memberIds: members.map((x) => x.id) },
        members, votes, tally: tallyVotes(votes),
      });
    },
    async getGroupRecommendations(groupId) {
      const prefs = await sb.rpc('group_member_preferences', { p_group_id: groupId });
      if (prefs.error) return fail(errKey(prefs.error));
      const members = (prefs.data as Row[]).map((r) => ({ ...defaultPreferences(r.user_id), ...toPrefs(r) }));
      const cat = await loadCatalog();
      if (cat.error) return fail(errKey(cat.error));
      return ok(recommendRestaurantsForGroup({ members, restaurants: cat.restaurants, menuItems: cat.menuItems }));
    },
    async castVote(groupId, userId, restaurantId) {
      const up = await sb.from('group_votes').upsert({ group_id: groupId, user_id: userId, restaurant_id: restaurantId, created_at: new Date().toISOString() }, { onConflict: 'group_id,user_id' });
      if (up.error) return fail(errKey(up.error));
      const v = await sb.from('group_votes').select('*').eq('group_id', groupId);
      if (v.error) return fail(errKey(v.error));
      return ok(tallyVotes((v.data ?? []).map(toVote)));
    },

    listEcoTransactions: (userId) =>
      wrap(sb.from('eco_points_transactions').select('*').eq('user_id', userId).order('created_at', { ascending: false }), (d) => d.map(toEco)),
    async getImpact(userId) {
      const [r, e] = await Promise.all([
        sb.from('reservations').select('*').eq('user_id', userId),
        sb.from('eco_points_transactions').select('*').eq('user_id', userId),
      ]);
      if (r.error || e.error) return fail(errKey(r.error ?? e.error));
      const reservations = (r.data ?? []).map(toReservation);
      const ids = Array.from(new Set(reservations.map((x) => x.menuItemId)));
      const m = ids.length ? await sb.from('menu_items').select(MENU_SELECT).in('id', ids) : { data: [] as Row[] };
      return ok(calculateImpact({ userId, reservations, menuItems: (m.data ?? []).map(toMenuItem), ecoTransactions: (e.data ?? []).map(toEco) }));
    },

    getMyRestaurant: (ownerId) =>
      wrap(sb.from('restaurants').select('*').eq('owner_id', ownerId).maybeSingle(), (d) => (d ? toRestaurant(d) : null)),
    updateRestaurant: (id, patch) => wrap(sb.from('restaurants').update(fromRestaurant(patch)).eq('id', id).select().single(), toRestaurant),
    async addMenuItem(restaurantId, input) {
      const { portions, ...rest } = input;
      const { data, error } = await sb.from('menu_items').insert({ ...fromMenuItem(rest as Partial<MenuItem>), restaurant_id: restaurantId }).select().single();
      if (error) return fail(errKey(error));
      if (portions.length) {
        const p = await sb.from('portion_options').insert(portions.map((x) => ({ menu_item_id: data.id, size: x.size, price: x.price, calories: x.calories, grams: x.grams })));
        if (p.error) return fail(errKey(p.error));
      }
      return this.getMenuItem(data.id);
    },
    async updateMenuItem(id, patch) {
      const { portions, ...rest } = patch;
      const row = fromMenuItem(rest as Partial<MenuItem>);
      if (Object.keys(row).length) {
        const u = await sb.from('menu_items').update({ ...row, updated_at: new Date().toISOString() }).eq('id', id);
        if (u.error) return fail(errKey(u.error));
      }
      if (portions) {
        const p = await sb.from('portion_options').upsert(portions.map((x) => ({ menu_item_id: id, size: x.size, price: x.price, calories: x.calories, grams: x.grams })), { onConflict: 'menu_item_id,size' });
        if (p.error) return fail(errKey(p.error));
        if (portions.length) {
          // Portions that were switched off must disappear, as in demo mode.
          const gone = await sb.from('portion_options').delete().eq('menu_item_id', id).not('size', 'in', `(${portions.map((x) => x.size).join(',')})`);
          if (gone.error) return fail(errKey(gone.error));
        }
      }
      return this.getMenuItem(id);
    },
    async deleteMenuItem(id) {
      const { error } = await sb.from('menu_items').delete().eq('id', id);
      return error ? fail(errKey(error)) : ok(undefined);
    },
    updateInventory: (id, inventory, preparedToday) =>
      wrap(
        sb.from('menu_items').update({ inventory: Math.max(0, Math.floor(inventory)), ...(preparedToday !== undefined ? { prepared_today: Math.floor(preparedToday) } : {}), updated_at: new Date().toISOString() }).eq('id', id).select(MENU_SELECT).single(),
        toMenuItem,
      ),
    async createRescueOffer(restaurantId, input) {
      const item = await this.getMenuItem(input.menuItemId);
      if (!item.ok) return item;
      const portion = item.data.portions.find((p) => p.size === input.portionSize);
      if (!portion) return fail('errors.portionUnavailable');
      if (input.rescuePrice <= 0 || input.rescuePrice >= portion.price) return fail('errors.invalidRescuePrice');
      return wrap(
        sb.from('rescue_offers').insert({
          restaurant_id: restaurantId, menu_item_id: input.menuItemId, portion_size: input.portionSize,
          original_price: portion.price, rescue_price: input.rescuePrice, quantity: input.quantity, remaining: input.quantity,
          pickup_start: input.pickupStart, pickup_end: input.pickupEnd,
        }).select().single(),
        toOffer,
      );
    },
    listRestaurantOffers: (rid) =>
      wrap(sb.from('rescue_offers').select('*').eq('restaurant_id', rid).order('created_at', { ascending: false }), (d) => d.map(toOffer)),
    async updateRescueOffer(id, patch) {
      const cur = await sb.from('rescue_offers').select('*').eq('id', id).maybeSingle();
      if (cur.error) return fail(errKey(cur.error));
      if (!cur.data) return fail('errors.notFound');
      const o = toOffer(cur.data);
      const invalid = checkOfferPatch(o, patch);
      if (invalid) return fail(invalid);
      const row: Row = {};
      if (patch.rescuePrice !== undefined) row.rescue_price = patch.rescuePrice;
      if (patch.remaining !== undefined) Object.assign(row, { remaining: patch.remaining, quantity: o.quantity + patch.remaining - o.remaining });
      if (patch.pickupEnd !== undefined) row.pickup_end = patch.pickupEnd;
      if (!Object.keys(row).length) return ok(o);
      // Matching on the old `remaining` keeps a reservation made meanwhile from being overwritten.
      const { data, error } = await sb.from('rescue_offers').update(row).eq('id', id).eq('status', 'active').eq('remaining', o.remaining).select().maybeSingle();
      if (error) return fail(errKey(error));
      return data ? ok(toOffer(data)) : fail('errors.invalidState');
    },
    async closeRescueOffer(id) {
      const { data, error } = await sb.from('rescue_offers').update({ status: 'cancelled' }).eq('id', id).eq('status', 'active').select().maybeSingle();
      if (error) return fail(errKey(error));
      return data ? ok(toOffer(data)) : fail('errors.invalidState');
    },
    listRestaurantReservations: (rid) =>
      wrap(sb.from('reservations').select('*').eq('restaurant_id', rid).order('created_at', { ascending: false }), (d) => d.map(toReservation)),
    setReservationStatus: (id, status) =>
      wrap(sb.from('reservations').update({ status }).eq('id', id).select().single(), toReservation),

    async listUsers() {
      const { data: auth } = await sb.auth.getSession();
      const uid = auth.session?.user.id;
      const me = uid ? await sb.from('profiles').select('role').eq('id', uid).maybeSingle() : null;
      if (me?.data?.role !== 'admin') return fail('errors.forbidden'); // RLS also limits what non-admins can read
      return wrap(sb.from('profiles').select('*').order('full_name'), (d) => d.map(toProfile));
    },
    listPendingRestaurants: () =>
      wrap(sb.from('restaurants').select('*').eq('approval_status', 'pending').order('created_at'), (d) => d.map(toRestaurant)),
    setRestaurantApproval: (id, status) =>
      wrap(sb.from('restaurants').update({ approval_status: status }).eq('id', id).select().single(), toRestaurant),

    async resetDemoData() {
      return ok(undefined);
    },
  };
}
