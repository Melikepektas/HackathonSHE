// Demo implementation of ReBiteApi. Data is persisted on-device via a storage
// adapter (AsyncStorage in the app, in-memory in tests). NOT SECURE: demo only.

import {
  canTransition,
  claimedUnits,
  effectiveOfferStatus,
  isActiveReservation,
  isValidPhone,
  matchesOfferFilter,
  offerableStock,
  withEffectiveStatus,
  calculateImpact,
  buildAnalytics,
  ecoAwardsForReservation,
  filterNewAwards,
  rankLeaderboard,
  isStrongPassword,
  isUniversityEmail,
  isValidEmail,
  rankRescueOffers,
  recommendFood,
  recommendRestaurantsForGroup,
  tallyVotes,
} from '../algorithms/index.ts';
import { createSeed, DEMO_DB_VERSION, type DemoDB, type DemoUser, type StoredMenuItem } from '../data/seed.ts';
import type {
  AccountStatus,
  AdminUserSummary,
  FriendSummary,
  MenuItem,
  Profile,
  Reservation,
  Restaurant,
  Session,
  StudentPreferences,
} from '../types/index.ts';
import { fail, ok, type ReBiteApi } from './contracts.ts';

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
    if (!db) return;
    try {
      await storage.setItem(KEY, JSON.stringify(db));
    } catch {
      // Storage unavailable (private mode, sandboxed web): keep working in memory.
    }
  };
  const session = (u: DemoUser): Session => ({ user: publicProfile(u), source: 'demo' });
  const emit = (s: Session | null) => listeners.forEach((l) => l(s));

  const pendingCounts = (d: DemoDB) => {
    const c: Record<string, number> = {};
    for (const r of d.reservations) if (isActiveReservation(r.status)) c[r.menuItemId] = (c[r.menuItemId] ?? 0) + r.quantity;
    return c;
  };

  /** Public view: active portions in `portions`, removed ones in `inactivePortions`. */
  const present = (m: StoredMenuItem): MenuItem => {
    const { deletedAt: _d, portions, ...rest } = m;
    return {
      ...rest,
      portions: portions.filter((p) => p.isActive !== false),
      inactivePortions: portions.filter((p) => p.isActive === false),
    };
  };
  const liveItems = (d: DemoDB) => d.menuItems.filter((m) => !m.deletedAt).map(present);
  const me = (d: DemoDB) => d.users.find((u) => u.id === d.sessionUserId);
  const ownsRestaurant = (d: DemoDB, restaurantId: string) => {
    const u = me(d);
    return !!u && (u.role === 'admin' || d.restaurants.some((r) => r.id === restaurantId && r.ownerId === u.id));
  };
  const validateContact = (x: { phone?: string | null; contactEmail?: string | null }) => {
    if (x.phone && !isValidPhone(x.phone)) return 'errors.invalidPhone';
    if (x.contactEmail && !isValidEmail(x.contactEmail)) return 'auth.errors.invalidEmail';
    return null;
  };
  const validateWait = (w: number | null | undefined) =>
    w !== undefined && w !== null && (!Number.isFinite(w) || w < 0 || w > 240) ? 'errors.invalidWaitTime' : null;
  const restock = (d: DemoDB, r: Reservation) => {
    const item = d.menuItems.find((m) => m.id === r.menuItemId);
    if (item) item.inventory += r.quantity;
    const offer = r.rescueOfferId ? d.rescueOffers.find((o) => o.id === r.rescueOfferId) : undefined;
    if (offer) {
      offer.remaining = Math.min(offer.quantity, offer.remaining + r.quantity);
      if (offer.status === 'sold_out') offer.status = 'active';
    }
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
      if (input.restaurant) {
        const bad = validateContact(input.restaurant);
        if (bad) return fail(bad);
      }

      const user: DemoUser = {
        id: uid('u'), email, password: input.password, fullName: input.fullName.trim(), role: input.role,
        university: input.university ?? null, locale: 'en', createdAt: nowIso(),
      };
      d.users.push(user);
      if (input.role === 'student') d.preferences.push(defaultPreferences(user.id));
      if (input.role === 'restaurant' && input.restaurant) {
        d.restaurants.push({
          id: uid('r'), ownerId: user.id, walkMinutes: 5, avgWaitMinutes: 10, rating: null, phone: null, contactEmail: null,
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
      return ok(liveItems(d).filter((m) => m.restaurantId === restaurantId));
    },
    async getMenuItem(id) {
      const d = await load();
      const m = d.menuItems.find((x) => x.id === id && !x.deletedAt);
      return m ? ok(present(m)) : fail('errors.notFound');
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
          menuItems: liveItems(d),
          rescueOffers: withEffectiveStatus(d.rescueOffers),
          pendingReservations: pendingCounts(d),
        }),
      );
    },
    async listRescueOffers(userId) {
      const d = await load();
      const prefs = userId ? d.preferences.find((p) => p.userId === userId) ?? null : null;
      return ok(rankRescueOffers({ offers: withEffectiveStatus(d.rescueOffers), menuItems: liveItems(d), restaurants: d.restaurants, prefs }));
    },

    // ---------- Reservations ----------
    async createReservation(userId, input) {
      const d = await load();
      const item = d.menuItems.find((m) => m.id === input.menuItemId && !m.deletedAt);
      if (!item || !item.isAvailable) return fail('errors.notFound');
      const rest = d.restaurants.find((r) => r.id === item.restaurantId);
      if (rest?.approvalStatus !== 'approved') return fail('errors.notFound');
      const portion = item.portions.find((p) => p.size === input.portionSize && p.isActive !== false);
      if (!portion) return fail('errors.portionUnavailable');
      const qty = Math.max(1, input.quantity ?? 1);
      if (item.inventory < qty) return fail('errors.soldOut');
      let unitPrice = portion.price;
      if (input.rescueOfferId) {
        const offer = d.rescueOffers.find((o) => o.id === input.rescueOfferId);
        if (!offer || effectiveOfferStatus(offer) !== 'active' || offer.remaining < qty || offer.menuItemId !== item.id || offer.portionSize !== input.portionSize) return fail('errors.offerUnavailable');
        offer.remaining -= qty;
        if (offer.remaining === 0) offer.status = 'sold_out';
        unitPrice = offer.rescuePrice;
      }
      item.inventory -= qty;
      const r: Reservation = {
        id: uid('res'), userId, restaurantId: item.restaurantId, menuItemId: item.id,
        rescueOfferId: input.rescueOfferId ?? null, portionSize: input.portionSize, quantity: qty,
        unitPrice, originalUnitPrice: portion.price, status: 'pending', pickupCode: pickupCode(),
        createdAt: nowIso(), confirmedAt: null, completedAt: null, cancelledAt: null,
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
      if (r.userId !== d.sessionUserId) return fail('errors.forbidden');
      if (!canTransition(r.status, 'cancelled')) return fail('errors.invalidTransition');
      r.status = 'cancelled';
      r.cancelledAt = nowIso();
      restock(d, r);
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
      // Raw items (incl. removed portions/items) so history keeps its real weights.
      return ok(calculateImpact({ userId, reservations: d.reservations, menuItems: d.menuItems, ecoTransactions: d.ecoTransactions }));
    },

    async getLeaderboard(userId, scope = 'campus', limit = 20) {
      const d = await load();
      const friendIds = new Set(friendSummaries(d, userId).filter((f) => f.status === 'accepted').map((f) => f.user.id));
      const students = d.users.filter((u) => u.role === 'student' && (scope === 'campus' || u.id === userId || friendIds.has(u.id)));
      const rows = students.map((u) => {
        const s = calculateImpact({ userId: u.id, reservations: d.reservations, menuItems: d.menuItems, ecoTransactions: d.ecoTransactions });
        return { userId: u.id, displayName: u.fullName, ecoPoints: s.ecoPoints, rescuedMeals: s.rescuedMeals, isMe: u.id === userId };
      });
      return ok(rankLeaderboard(rows).slice(0, limit));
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
      if (!ownsRestaurant(d, restaurantId)) return fail('errors.forbidden');
      const { approvalStatus: _a, ownerId: _o, id: _i, ...safe } = patch as Partial<Restaurant>;
      const bad = validateContact(safe);
      if (bad) return fail(bad);
      if (safe.phone !== undefined) safe.phone = safe.phone?.trim() || null;
      if (safe.contactEmail !== undefined) safe.contactEmail = safe.contactEmail?.trim().toLowerCase() || null;
      Object.assign(r, safe);
      await save();
      return ok(r);
    },
    async addMenuItem(restaurantId, input) {
      const d = await load();
      if (!ownsRestaurant(d, restaurantId)) return fail('errors.forbidden');
      const badWait = validateWait(input.waitMinutes);
      if (badWait) return fail(badWait);
      const id = uid('m');
      const m: StoredMenuItem = {
        ...input, id, restaurantId, waitMinutes: input.waitMinutes ?? null,
        portions: input.portions.map((p) => ({ ...p, isActive: p.isActive ?? true, id: `${id}-${p.size}`, menuItemId: id })),
      };
      d.menuItems.push(m);
      await save();
      return ok(present(m));
    },
    async updateMenuItem(menuItemId, patch) {
      const d = await load();
      const m = d.menuItems.find((x) => x.id === menuItemId && !x.deletedAt);
      if (!m) return fail('errors.notFound');
      if (!ownsRestaurant(d, m.restaurantId)) return fail('errors.forbidden');
      const badWait = validateWait(patch.waitMinutes);
      if (badWait) return fail(badWait);
      const { portions, ...rest } = patch;
      Object.assign(m, rest);
      if (portions) {
        // Replace the selectable set; keep removed sizes as inactive (soft delete).
        const given = new Map(portions.map((p) => [p.size, p]));
        const next = m.portions.map((old) => {
          const p = given.get(old.size);
          return p ? { ...old, ...p, isActive: p.isActive ?? true } : { ...old, isActive: false };
        });
        for (const p of portions) {
          if (!m.portions.some((o) => o.size === p.size)) next.push({ ...p, isActive: p.isActive ?? true, id: `${m.id}-${p.size}`, menuItemId: m.id });
        }
        m.portions = next;
      }
      await save();
      return ok(present(m));
    },
    async deleteMenuItem(menuItemId) {
      const d = await load();
      const m = d.menuItems.find((x) => x.id === menuItemId && !x.deletedAt);
      if (!m) return fail('errors.notFound');
      if (!ownsRestaurant(d, m.restaurantId)) return fail('errors.forbidden');
      m.deletedAt = nowIso(); // soft delete keeps reservation history valid
      m.isAvailable = false;
      for (const o of d.rescueOffers) if (o.menuItemId === menuItemId && o.status === 'active') o.status = 'cancelled';
      await save();
      return ok(undefined);
    },
    async removePortion(menuItemId, size) {
      return api.setPortionActive(menuItemId, size, false);
    },
    async setPortionActive(menuItemId, size, active) {
      const d = await load();
      const m = d.menuItems.find((x) => x.id === menuItemId && !x.deletedAt);
      if (!m) return fail('errors.notFound');
      if (!ownsRestaurant(d, m.restaurantId)) return fail('errors.forbidden');
      const p = m.portions.find((x) => x.size === size);
      if (!p) return fail('errors.portionUnavailable');
      p.isActive = active;
      if (!active) {
        for (const o of d.rescueOffers) if (o.menuItemId === menuItemId && o.portionSize === size && o.status === 'active') o.status = 'closed';
      }
      await save();
      return ok(present(m));
    },
    async updateInventory(menuItemId, inventory, preparedToday) {
      const d = await load();
      const m = d.menuItems.find((x) => x.id === menuItemId && !x.deletedAt);
      if (!m) return fail('errors.notFound');
      if (!ownsRestaurant(d, m.restaurantId)) return fail('errors.forbidden');
      m.inventory = Math.max(0, Math.floor(inventory));
      if (preparedToday !== undefined) m.preparedToday = Math.max(m.inventory, Math.floor(preparedToday));
      await save();
      return ok(present(m));
    },
    async createRescueOffer(restaurantId, input) {
      const d = await load();
      if (!ownsRestaurant(d, restaurantId)) return fail('errors.forbidden');
      const m = d.menuItems.find((x) => x.id === input.menuItemId && x.restaurantId === restaurantId && !x.deletedAt);
      const portion = m?.portions.find((p) => p.size === input.portionSize && p.isActive !== false);
      if (!m || !portion) return fail('errors.notFound');
      if (new Date(input.pickupEnd).getTime() <= new Date(input.pickupStart).getTime()) return fail('errors.invalidPickupWindow');
      if (input.rescuePrice <= 0 || input.rescuePrice >= portion.price) return fail('errors.invalidRescuePrice');
      if (!Number.isInteger(input.quantity) || input.quantity < 1) return fail('errors.invalidQuantity');
      if (input.quantity > offerableStock(m.inventory, d.rescueOffers, m.id)) return fail('errors.notEnoughStock');
      const o = {
        id: uid('o'), restaurantId, menuItemId: m.id, portionSize: input.portionSize, originalPrice: portion.price,
        rescuePrice: input.rescuePrice, quantity: input.quantity, remaining: input.quantity,
        pickupStart: input.pickupStart, pickupEnd: input.pickupEnd, status: 'active' as const, createdAt: nowIso(),
      };
      d.rescueOffers.push(o);
      await save();
      return ok(o);
    },
    async getRestaurantAnalytics(restaurantId) {
      const d = await load();
      if (!ownsRestaurant(d, restaurantId)) return fail('errors.forbidden');
      const reservations = d.reservations.filter((r) => r.restaurantId === restaurantId);
      const ids = new Set(reservations.map((r) => r.id));
      return ok({
        restaurantId,
        ...buildAnalytics({
          reservations,
          menuItems: d.menuItems.filter((m) => m.restaurantId === restaurantId),
          offers: d.rescueOffers.filter((o) => o.restaurantId === restaurantId),
          // EcoPoints earned through this restaurant's reservations
          ecoTransactions: d.ecoTransactions.filter((t) => ids.has(t.sourceKey.split(':')[1])),
        }),
      });
    },
    async listRestaurantOffers(restaurantId, filter = 'all') {
      const d = await load();
      return ok(
        withEffectiveStatus(d.rescueOffers.filter((o) => o.restaurantId === restaurantId))
          .filter((o) => matchesOfferFilter(o.status, filter))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      );
    },
    async updateRescueOffer(offerId, patch) {
      const d = await load();
      const o = d.rescueOffers.find((x) => x.id === offerId);
      if (!o) return fail('errors.notFound');
      if (!ownsRestaurant(d, o.restaurantId)) return fail('errors.forbidden');
      if (effectiveOfferStatus(o) !== 'active') return fail('errors.offerNotEditable');
      const next = { ...o, ...patch };
      if (next.rescuePrice <= 0 || next.rescuePrice >= o.originalPrice) return fail('errors.invalidRescuePrice');
      const claimed = claimedUnits(o);
      if (!Number.isInteger(next.quantity) || next.quantity < Math.max(1, claimed)) return fail('errors.quantityBelowReserved');
      const item = d.menuItems.find((x) => x.id === o.menuItemId);
      if (next.quantity - claimed > offerableStock(item?.inventory ?? 0, d.rescueOffers, o.menuItemId, o.id)) return fail('errors.notEnoughStock');
      if (new Date(next.pickupEnd).getTime() <= new Date(next.pickupStart).getTime()) return fail('errors.invalidPickupWindow');
      Object.assign(o, { rescuePrice: next.rescuePrice, quantity: next.quantity, remaining: next.quantity - claimed, pickupStart: next.pickupStart, pickupEnd: next.pickupEnd });
      if (o.remaining === 0) o.status = 'sold_out';
      await save();
      return ok({ ...o, status: effectiveOfferStatus(o) });
    },
    async closeRescueOffer(offerId) {
      const d = await load();
      const o = d.rescueOffers.find((x) => x.id === offerId);
      if (!o) return fail('errors.notFound');
      if (!ownsRestaurant(d, o.restaurantId)) return fail('errors.forbidden');
      if (effectiveOfferStatus(o) !== 'active') return fail('errors.offerNotEditable');
      o.status = 'closed'; // reservations untouched
      await save();
      return ok({ ...o });
    },
    async listRestaurantReservations(restaurantId) {
      const d = await load();
      return ok(d.reservations.filter((r) => r.restaurantId === restaurantId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    },
    async setReservationStatus(reservationId, status) {
      const d = await load();
      const r = d.reservations.find((x) => x.id === reservationId);
      if (!r) return fail('errors.notFound');
      if (!ownsRestaurant(d, r.restaurantId)) return fail('errors.forbidden');
      if (r.status === status) return ok(r); // idempotent: no double EcoPoints, no double restock
      if (!canTransition(r.status, status)) return fail('errors.invalidTransition');
      r.status = status;
      if (status === 'confirmed') r.confirmedAt = nowIso();
      if (status === 'cancelled') {
        r.cancelledAt = nowIso();
        restock(d, r);
      }
      if (status === 'completed') {
        r.completedAt = nowIso();
        awardForReservation(d, r);
      }
      await save();
      return ok(r);
    },

    // ---------- Admin ----------
    async listPendingRestaurants() {
      const d = await load();
      return ok(d.restaurants.filter((r) => r.approvalStatus === 'pending'));
    },
    async listUsers(query = {}) {
      const d = await load();
      if (me(d)?.role !== 'admin') return fail('errors.forbidden');
      const all: AdminUserSummary[] = d.users.map((u) => {
        const rest = u.role === 'restaurant' ? d.restaurants.find((r) => r.ownerId === u.id) : undefined;
        const status: AccountStatus = u.role === 'restaurant' ? (rest?.approvalStatus === 'approved' ? 'active' : rest?.approvalStatus ?? 'pending') : 'active';
        return {
          id: u.id, displayName: u.fullName, email: u.email, role: u.role, status, registeredAt: u.createdAt ?? null,
          restaurantId: rest?.id ?? null, restaurantName: rest?.name ?? null,
          reservationCount: u.role === 'student' ? d.reservations.filter((r) => r.userId === u.id && r.status !== 'cancelled').length : undefined,
        };
      });
      const q = query.search?.trim().toLowerCase() ?? '';
      const users = all
        .filter((u) => !query.role || query.role === 'all' || u.role === query.role)
        .filter((u) => !q || u.displayName.toLowerCase().includes(q) || u.email.includes(q))
        .sort((a, b) => a.displayName.localeCompare(b.displayName));
      const students = all.filter((u) => u.role === 'student');
      return ok({
        users,
        counts: {
          totalUsers: all.length,
          students: students.length,
          activeStudents: students.filter((u) => (u.reservationCount ?? 0) > 0).length,
          restaurants: all.filter((u) => u.role === 'restaurant').length,
          pendingRestaurants: d.restaurants.filter((r) => r.approvalStatus === 'pending').length,
          admins: all.filter((u) => u.role === 'admin').length,
        },
      });
    },
    async getCampusAnalytics() {
      const d = await load();
      if (me(d)?.role !== 'admin') return fail('errors.forbidden');
      const users = await api.listUsers();
      if (!users.ok) return users;
      const rs = d.restaurants;
      return ok({
        ...buildAnalytics({ reservations: d.reservations, menuItems: d.menuItems, offers: d.rescueOffers, ecoTransactions: d.ecoTransactions }),
        users: users.data.counts,
        restaurants: {
          total: rs.length,
          approved: rs.filter((r) => r.approvalStatus === 'approved').length,
          pending: rs.filter((r) => r.approvalStatus === 'pending').length,
          rejected: rs.filter((r) => r.approvalStatus === 'rejected').length,
        },
      });
    },
    async setRestaurantApproval(restaurantId, status) {
      const d = await load();
      if (me(d)?.role !== 'admin') return fail('errors.forbidden');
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
