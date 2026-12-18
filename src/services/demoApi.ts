// Demo implementation of ReBiteApi. Data is persisted on-device via a storage
// adapter (AsyncStorage in the app, in-memory in tests). NOT SECURE: demo only.

import {
  calculateImpact,
  ecoAwardsForReservation,
  filterNewAwards,
  isStrongPassword,
  isUniversityEmail,
  isValidEmail,
  rankRescueOffers,
  recommendFood,
  recommendRestaurantsForGroup,
  tallyVotes,
} from '../algorithms/index.ts';
import { createSeed, DEMO_DB_VERSION, type DemoDB, type DemoUser } from '../data/seed.ts';
import type {
  FriendSummary,
  MenuItem,
  Profile,
  RescueOffer,
  Reservation,
  Restaurant,
  Session,
  StudentPreferences,
} from '../types/index.ts';
import { fail, ok, type ReBiteApi, type UpdateRescueOfferInput } from './contracts.ts';

export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export const memoryStorage = (): KeyValueStorage => {
  const m = new Map<string, string>();
  return {
    getItem: async (k) => m.get(k) ?? null,
    setItem: async (k, v) => void m.set(k, v),
    removeItem: async (k) => void m.delete(k),
  };
};

const KEY = 'rebite.demo.db';

let counter = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${(counter++).toString(36)}`;
const pickupCode = () => `RB-${Math.floor(1000 + Math.random() * 9000)}`;
const nowIso = () => new Date().toISOString();

const publicProfile = (u: DemoUser): Profile => {
  const { password: _pw, ...p } = u;
  return p;
};

export const defaultPreferences = (userId: string): StudentPreferences => ({
  userId,
  dailyBudget: 150,
  diets: ['none'],
  allergies: [],
  otherAllergies: [],
  favoriteFoods: [],
  dislikedFoods: [],
  favoriteCategories: [],
  dislikedCategories: [],
  maxWalkMinutes: 10,
  calorieTarget: null,
  preferredPortion: 'regular',
  completed: false,
});

/** Shared by both implementations. Returns an i18n error key, or null when the patch is valid. */
export function checkOfferPatch(o: RescueOffer, patch: UpdateRescueOfferInput): string | null {
  if (o.status !== 'active' || new Date(o.pickupEnd).getTime() <= Date.now()) return 'errors.invalidState';
  if (patch.rescuePrice !== undefined && !(patch.rescuePrice > 0 && patch.rescuePrice < o.originalPrice)) return 'errors.invalidRescuePrice';
  if (patch.remaining !== undefined && !(Number.isInteger(patch.remaining) && patch.remaining >= 1)) return 'errors.invalidQuantity';
  if (patch.pickupEnd !== undefined && !(new Date(patch.pickupEnd).getTime() > Date.now())) return 'errors.invalidState';
  return null;
}

export function createDemoApi(storage: KeyValueStorage, opts: { allowedDomains?: string[] } = {}): ReBiteApi {
  let db: DemoDB | null = null;
  const listeners = new Set<(s: Session | null) => void>();

  const load = async (): Promise<DemoDB> => {
    if (db) return db;
    try {
      const raw = await storage.getItem(KEY);
      const parsed = raw ? (JSON.parse(raw) as DemoDB) : null;
      db = parsed && parsed.version === DEMO_DB_VERSION ? parsed : createSeed();
    } catch {
      db = createSeed();
    }
    return db;
  };
  const save = async () => {
    if (db) await storage.setItem(KEY, JSON.stringify(db));
  };
  const session = (u: DemoUser): Session => ({ user: publicProfile(u), source: 'demo' });
  const emit = (s: Session | null) => listeners.forEach((l) => l(s));

  const pendingCounts = (d: DemoDB) => {
    const c: Record<string, number> = {};
    for (const r of d.reservations) if (r.status === 'reserved') c[r.menuItemId] = (c[r.menuItemId] ?? 0) + r.quantity;
    return c;
  };

  const friendSummaries = (d: DemoDB, userId: string): FriendSummary[] =>
    d.friendships
      .filter((f) => (f.requesterId === userId || f.addresseeId === userId) && f.status !== 'declined')
      .map((f) => {
        const otherId = f.requesterId === userId ? f.addresseeId : f.requesterId;
        const u = d.users.find((x) => x.id === otherId)!;
        return {
          friendshipId: f.id,
          status: f.status,
          direction: f.requesterId === userId ? 'outgoing' : 'incoming',
          user: { id: u.id, fullName: u.fullName, email: u.email },
        };
      });

  const awardForReservation = (d: DemoDB, r: Reservation) => {
    const awards = filterNewAwards(ecoAwardsForReservation(r), d.ecoTransactions, r.userId);
    for (const a of awards) {
      d.ecoTransactions.push({ id: uid('eco'), userId: r.userId, points: a.points, reason: a.reason, sourceKey: a.sourceKey, createdAt: nowIso() });
    }
  };

  const api: ReBiteApi = {
    source: 'demo',

    // ---------- Auth ----------
    async getSession() {
      const d = await load();
      const u = d.users.find((x) => x.id === d.sessionUserId);
      return ok(u ? session(u) : null);
    },
    async signIn(email, password) {
      const d = await load();
      const u = d.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
      if (!u || u.password !== password) return fail('auth.errors.invalidCredentials');
      d.sessionUserId = u.id;
      await save();
      const s = session(u);
      emit(s);
      return ok(s);
    },
    async register(input) {
      const d = await load();
      const email = input.email.trim().toLowerCase();
      if (!isValidEmail(email)) return fail('auth.errors.invalidEmail');
      if (!isUniversityEmail(email, opts.allowedDomains ?? [])) return fail('auth.errors.notUniversity');
      if (!isStrongPassword(input.password)) return fail('auth.errors.passwordShort');
      if (!input.fullName.trim()) return fail('auth.errors.nameRequired');
      // Defence in depth: never allow self-registered admins.
      if ((input.role as string) !== 'student' && (input.role as string) !== 'restaurant') return fail('auth.errors.invalidRole');
      if (d.users.some((u) => u.email === email)) return fail('auth.errors.emailTaken');
      if (input.role === 'restaurant' && !input.restaurant?.name?.trim()) return fail('auth.errors.restaurantRequired');

      const user: DemoUser = {
        id: uid('u'), email, password: input.password, fullName: input.fullName.trim(), role: input.role,
        university: input.university ?? null, locale: 'en', createdAt: nowIso(),
      };
      d.users.push(user);
      if (input.role === 'student') d.preferences.push(defaultPreferences(user.id));
      if (input.role === 'restaurant' && input.restaurant) {
        d.restaurants.push({
          id: uid('r'), ownerId: user.id, walkMinutes: 5, avgWaitMinutes: 10, rating: null,
          ...input.restaurant, approvalStatus: 'pending',
        });
      }
      d.sessionUserId = user.id;
      await save();
      const s = session(user);
      emit(s);
      return ok(s);
    },
    async signOut() {
      const d = await load();
      d.sessionUserId = null;
      await save();
      emit(null);
      return ok(undefined);
    },
    onAuthChange(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },

    // ---------- Profile ----------
    async getPreferences(userId) {
      const d = await load();
      return ok(d.preferences.find((p) => p.userId === userId) ?? defaultPreferences(userId));
    },
    async updatePreferences(userId, patch) {
      const d = await load();
      const i = d.preferences.findIndex((p) => p.userId === userId);
      const next: StudentPreferences = { ...(i >= 0 ? d.preferences[i] : defaultPreferences(userId)), ...patch, userId };
      if (next.dailyBudget < 1 || next.dailyBudget > 10000) return fail('profile.errors.budgetRange');
      if (next.diets.length === 0) next.diets = ['none'];
      if (next.diets.includes('none') && next.diets.length > 1) next.diets = next.diets.filter((x) => x !== 'none');
      if (i >= 0) d.preferences[i] = next;
      else d.preferences.push(next);
      await save();
      return ok(next);
    },
    async getHealth(userId) {
      const d = await load();
      if (d.sessionUserId !== userId) return fail('errors.forbidden'); // owner-only, mirrors RLS
      return ok(d.health.find((h) => h.userId === userId) ?? { userId });
    },
    async updateHealth(userId, patch) {
      const d = await load();
      if (d.sessionUserId !== userId) return fail('errors.forbidden');
      const i = d.health.findIndex((h) => h.userId === userId);
      const next = { ...(i >= 0 ? d.health[i] : { userId }), ...patch, userId };
      if (next.heightCm != null && (next.heightCm < 100 || next.heightCm > 250)) return fail('profile.errors.heightRange');
      if (next.weightKg != null && (next.weightKg < 30 || next.weightKg > 300)) return fail('profile.errors.weightRange');
      if (i >= 0) d.health[i] = next;
      else d.health.push(next);
      await save();
      return ok(next);
    },

    // ---------- Restaurants ----------
    async listRestaurants(o) {
      const d = await load();
      return ok(d.restaurants.filter((r) => o?.includeUnapproved || r.approvalStatus === 'approved'));
    },
    async getRestaurant(id) {
      const d = await load();
      const r = d.restaurants.find((x) => x.id === id);
      return r ? ok(r) : fail('errors.notFound');
    },
    async listMenu(restaurantId) {
      const d = await load();
      return ok(d.menuItems.filter((m) => m.restaurantId === restaurantId));
    },
    async getMenuItem(id) {
      const d = await load();
      const m = d.menuItems.find((x) => x.id === id);
      return m ? ok(m) : fail('errors.notFound');
    },

    // ---------- Smart ----------
    async getRecommendations(userId, ctx) {
      const d = await load();
      const prefs = d.preferences.find((p) => p.userId === userId) ?? defaultPreferences(userId);
      const friendIds = friendSummaries(d, userId).filter((f) => f.status === 'accepted').map((f) => f.user.id);
      const friendsPreferences = ctx.friendsPreferences ?? d.preferences.filter((p) => friendIds.includes(p.userId));
      return ok(
        recommendFood({
          prefs,
          context: { ...ctx, friendsPreferences },
          restaurants: d.restaurants,
          menuItems: d.menuItems,
          rescueOffers: d.rescueOffers,
          pendingReservations: pendingCounts(d),
        }),
      );
    },
    async listRescueOffers(userId) {
      const d = await load();
      const prefs = userId ? d.preferences.find((p) => p.userId === userId) ?? null : null;
      return ok(rankRescueOffers({ offers: d.rescueOffers, menuItems: d.menuItems, restaurants: d.restaurants, prefs }));
    },

    // ---------- Reservations ----------
    async createReservation(userId, input) {
      const d = await load();
      const item = d.menuItems.find((m) => m.id === input.menuItemId);
      if (!item) return fail('errors.notFound');
      const portion = item.portions.find((p) => p.size === input.portionSize);
      if (!portion) return fail('errors.portionUnavailable');
      const qty = Math.max(1, input.quantity ?? 1);
      if (item.inventory < qty) return fail('errors.soldOut');
      let unitPrice = portion.price;
      if (input.rescueOfferId) {
        const offer = d.rescueOffers.find((o) => o.id === input.rescueOfferId);
        if (!offer || offer.status !== 'active' || offer.remaining < qty || offer.menuItemId !== item.id) return fail('errors.offerUnavailable');
        offer.remaining -= qty;
        if (offer.remaining === 0) offer.status = 'sold_out';
        unitPrice = offer.rescuePrice;
      }
      item.inventory -= qty;
      const r: Reservation = {
        id: uid('res'), userId, restaurantId: item.restaurantId, menuItemId: item.id,
        rescueOfferId: input.rescueOfferId ?? null, portionSize: input.portionSize, quantity: qty,
        unitPrice, originalUnitPrice: portion.price, status: 'reserved', pickupCode: pickupCode(),
        createdAt: nowIso(), completedAt: null,
      };
      d.reservations.push(r);
      await save();
      return ok(r);
    },
    async listMyReservations(userId) {
      const d = await load();
      return ok(d.reservations.filter((r) => r.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    },
    async cancelReservation(id) {
      const d = await load();
      const r = d.reservations.find((x) => x.id === id);
      if (!r) return fail('errors.notFound');
      if (r.status !== 'reserved') return fail('errors.invalidState');
      r.status = 'cancelled';
      const item = d.menuItems.find((m) => m.id === r.menuItemId);
      if (item) item.inventory += r.quantity;
      const offer = r.rescueOfferId ? d.rescueOffers.find((o) => o.id === r.rescueOfferId) : undefined;
      if (offer) {
        offer.remaining += r.quantity;
        if (offer.status === 'sold_out') offer.status = 'active';
      }
      await save();
      return ok(r);
    },

    // ---------- Friends ----------
    async listFriends(userId) {
      return ok(friendSummaries(await load(), userId));
    },
    async sendFriendRequest(userId, email) {
      const d = await load();
      const other = d.users.find((u) => u.email === email.trim().toLowerCase() && u.role === 'student');
      if (!other || other.id === userId) return fail('errors.userNotFound');
      const exists = d.friendships.find(
        (f) => (f.requesterId === userId && f.addresseeId === other.id) || (f.requesterId === other.id && f.addresseeId === userId),
      );
      if (exists && exists.status !== 'declined') return fail('errors.alreadyFriends');
      const f = { id: uid('f'), requesterId: userId, addresseeId: other.id, status: 'pending' as const, createdAt: nowIso() };
      d.friendships.push(f);
      await save();
      return ok(friendSummaries(d, userId).find((s) => s.friendshipId === f.id)!);
    },
    async respondFriendRequest(friendshipId, accept) {
      const d = await load();
      const f = d.friendships.find((x) => x.id === friendshipId);
      if (!f) return fail('errors.notFound');
      f.status = accept ? 'accepted' : 'declined';
      await save();
      return ok(undefined);
    },

    // ---------- Groups ----------
    async listGroups(userId) {
      const d = await load();
      return ok(d.groups.filter((g) => g.memberIds.includes(userId)));
    },
    async createGroup(userId, name, memberIds) {
      const d = await load();
      const g = { id: uid('g'), name: name.trim() || 'Group', ownerId: userId, memberIds: Array.from(new Set([userId, ...memberIds])), createdAt: nowIso(), decidedRestaurantId: null };
      d.groups.push(g);
      await save();
      return ok(g);
    },
    async getGroup(groupId) {
      const d = await load();
      const group = d.groups.find((g) => g.id === groupId);
      if (!group) return fail('errors.notFound');
      const votes = d.votes.filter((v) => v.groupId === groupId);
      const members = d.users.filter((u) => group.memberIds.includes(u.id)).map((u) => ({ id: u.id, fullName: u.fullName }));
      return ok({ group, members, votes, tally: tallyVotes(votes) });
    },
    async getGroupRecommendations(groupId) {
      const d = await load();
      const group = d.groups.find((g) => g.id === groupId);
      if (!group) return fail('errors.notFound');
      const members = group.memberIds.map((id) => d.preferences.find((p) => p.userId === id) ?? defaultPreferences(id));
      return ok(recommendRestaurantsForGroup({ members, restaurants: d.restaurants, menuItems: d.menuItems }));
    },
    async castVote(groupId, userId, restaurantId) {
      const d = await load();
      const group = d.groups.find((g) => g.id === groupId);
      if (!group || !group.memberIds.includes(userId)) return fail('errors.forbidden');
      d.votes = d.votes.filter((v) => !(v.groupId === groupId && v.userId === userId));
      d.votes.push({ id: uid('v'), groupId, userId, restaurantId, createdAt: nowIso() });
      const tally = tallyVotes(d.votes.filter((v) => v.groupId === groupId));
      if (tally[0] && tally[0].votes > group.memberIds.length / 2) group.decidedRestaurantId = tally[0].restaurantId;
      await save();
      return ok(tally);
    },

    // ---------- EcoPoints & impact ----------
    async listEcoTransactions(userId) {
      const d = await load();
      return ok(d.ecoTransactions.filter((t) => t.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    },
    async getImpact(userId) {
      const d = await load();
      return ok(calculateImpact({ userId, reservations: d.reservations, menuItems: d.menuItems, ecoTransactions: d.ecoTransactions }));
    },

    // ---------- Restaurant owner ----------
    async getMyRestaurant(ownerId) {
      const d = await load();
      return ok(d.restaurants.find((r) => r.ownerId === ownerId) ?? null);
    },
    async updateRestaurant(restaurantId, patch) {
      const d = await load();
      const r = d.restaurants.find((x) => x.id === restaurantId);
      if (!r) return fail('errors.notFound');
      const { approvalStatus: _a, ownerId: _o, id: _i, ...safe } = patch as Partial<Restaurant>;
      Object.assign(r, safe);
      await save();
      return ok(r);
    },
    async addMenuItem(restaurantId, input) {
      const d = await load();
      const id = uid('m');
      const m: MenuItem = { ...input, id, restaurantId, portions: input.portions.map((p) => ({ ...p, id: `${id}-${p.size}`, menuItemId: id })) };
      d.menuItems.push(m);
      await save();
      return ok(m);
    },
    async updateMenuItem(menuItemId, patch) {
      const d = await load();
      const m = d.menuItems.find((x) => x.id === menuItemId);
      if (!m) return fail('errors.notFound');
      const { portions, ...rest } = patch;
      Object.assign(m, rest);
      if (portions) m.portions = portions.map((p) => ({ ...p, id: `${m.id}-${p.size}`, menuItemId: m.id }));
      await save();
      return ok(m);
    },
    async deleteMenuItem(menuItemId) {
      const d = await load();
      d.menuItems = d.menuItems.filter((m) => m.id !== menuItemId);
      d.rescueOffers = d.rescueOffers.map((o) => (o.menuItemId === menuItemId && o.status === 'active' ? { ...o, status: 'cancelled' } : o));
      await save();
      return ok(undefined);
    },
    async updateInventory(menuItemId, inventory, preparedToday) {
      const d = await load();
      const m = d.menuItems.find((x) => x.id === menuItemId);
      if (!m) return fail('errors.notFound');
      m.inventory = Math.max(0, Math.floor(inventory));
      if (preparedToday !== undefined) m.preparedToday = Math.max(m.inventory, Math.floor(preparedToday));
      await save();
      return ok(m);
    },
    async createRescueOffer(restaurantId, input) {
      const d = await load();
      const m = d.menuItems.find((x) => x.id === input.menuItemId && x.restaurantId === restaurantId);
      const portion = m?.portions.find((p) => p.size === input.portionSize);
      if (!m || !portion) return fail('errors.notFound');
      if (input.rescuePrice <= 0 || input.rescuePrice >= portion.price) return fail('errors.invalidRescuePrice');
      if (input.quantity < 1) return fail('errors.invalidQuantity');
      const o = {
        id: uid('o'), restaurantId, menuItemId: m.id, portionSize: input.portionSize, originalPrice: portion.price,
        rescuePrice: input.rescuePrice, quantity: input.quantity, remaining: input.quantity,
        pickupStart: input.pickupStart, pickupEnd: input.pickupEnd, status: 'active' as const, createdAt: nowIso(),
      };
      d.rescueOffers.push(o);
      await save();
      return ok(o);
    },
    async listRestaurantOffers(restaurantId) {
      const d = await load();
      return ok(d.rescueOffers.filter((o) => o.restaurantId === restaurantId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    },
    async updateRescueOffer(offerId, patch) {
      const d = await load();
      const o = d.rescueOffers.find((x) => x.id === offerId);
      if (!o) return fail('errors.notFound');
      const invalid = checkOfferPatch(o, patch);
      if (invalid) return fail(invalid);
      if (patch.rescuePrice !== undefined) o.rescuePrice = patch.rescuePrice;
      if (patch.remaining !== undefined) {
        o.quantity += patch.remaining - o.remaining;
        o.remaining = patch.remaining;
      }
      if (patch.pickupEnd !== undefined) o.pickupEnd = patch.pickupEnd;
      await save();
      return ok(o);
    },
    async closeRescueOffer(offerId) {
      const d = await load();
      const o = d.rescueOffers.find((x) => x.id === offerId);
      if (!o) return fail('errors.notFound');
      if (o.status !== 'active') return fail('errors.invalidState');
      o.status = 'cancelled';
      await save();
      return ok(o);
    },
    async listRestaurantReservations(restaurantId) {
      const d = await load();
      return ok(d.reservations.filter((r) => r.restaurantId === restaurantId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    },
    async setReservationStatus(reservationId, status) {
      const d = await load();
      const r = d.reservations.find((x) => x.id === reservationId);
      if (!r) return fail('errors.notFound');
      if (r.status === 'completed' && status === 'completed') return ok(r); // idempotent
      r.status = status;
      if (status === 'completed') {
        r.completedAt = nowIso();
        awardForReservation(d, r);
      }
      await save();
      return ok(r);
    },

    // ---------- Admin ----------
    async listUsers() {
      const d = await load();
      if (d.users.find((u) => u.id === d.sessionUserId)?.role !== 'admin') return fail('errors.forbidden');
      return ok(d.users.map(publicProfile));
    },
    async listPendingRestaurants() {
      const d = await load();
      return ok(d.restaurants.filter((r) => r.approvalStatus === 'pending'));
    },
    async setRestaurantApproval(restaurantId, status) {
      const d = await load();
      const me = d.users.find((u) => u.id === d.sessionUserId);
      if (me?.role !== 'admin') return fail('errors.forbidden');
      const r = d.restaurants.find((x) => x.id === restaurantId);
      if (!r) return fail('errors.notFound');
      r.approvalStatus = status;
      await save();
      return ok(r);
    },

    async resetDemoData() {
      const keepSession = db?.sessionUserId ?? null;
      db = createSeed();
      db.sessionUserId = keepSession;
      await save();
      return ok(undefined);
    },
  };

  return api;
}
