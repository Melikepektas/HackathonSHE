// The typed API that ALL UI code uses. Two implementations exist:
//   - demoApi (local, persistent sample data; used when Supabase is not configured)
//   - supabaseApi (live)
// Import the active one with:  import { api } from '@/services';
// Every method returns Result<T>: check `res.ok` before using `res.data`.

import type { ActivityAnalytics } from '../algorithms/analytics.ts';
import type { RecommendationResult, RankedRescueOffer } from '../algorithms/recommendation.ts';
import type {
  AdminUserList,
  AdminUserQuery,
  ApprovalStatus,
  DataSource,
  DiningGroup,
  EcoPointsTransaction,
  FriendSummary,
  GroupRestaurantRecommendation,
  GroupVote,
  ImpactStats,
  LeaderboardEntry,
  MenuItem,
  PortionOption,
  PortionSize,
  Profile,
  RecommendationContext,
  RescueOffer,
  RescueOfferFilter,
  Reservation,
  ReservationStatus,
  Restaurant,
  Result,
  SelfRegisterRole,
  Session,
  StudentHealth,
  StudentPreferences,
  VoteTally,
} from '../types/index.ts';

export type { RecommendationResult, RankedRescueOffer, ActivityAnalytics };

/** Admin campus overview. Environmental values are ESTIMATES. */
export interface CampusAnalytics extends ActivityAnalytics {
  users: import('../types/index.ts').AdminUserCounts;
  restaurants: import('../types/index.ts').RestaurantCounts;
}

export interface RestaurantAnalytics extends ActivityAnalytics {
  restaurantId: string;
}

export interface RegisterInput {
  email: string;
  password: string;
  fullName: string;
  role: SelfRegisterRole; // 'admin' is intentionally not allowed
  university?: string;
  /** Required when role === 'restaurant'. */
  restaurant?: Pick<Restaurant, 'name' | 'description' | 'location' | 'openTime' | 'closeTime' | 'cuisine'> &
    Partial<Pick<Restaurant, 'walkMinutes' | 'avgWaitMinutes' | 'phone' | 'contactEmail'>>;
}

/**
 * Create/update a menu item. `waitMinutes` is optional (minutes, >= 0; null = use restaurant average).
 * In updateMenuItem, passing `portions` REPLACES the selectable set: sizes left out are
 * deactivated (soft-removed), sizes included are (re)activated.
 */
export type MenuItemInput = Omit<MenuItem, 'id' | 'restaurantId' | 'portions' | 'inactivePortions'> & {
  portions: (Omit<PortionOption, 'id' | 'menuItemId' | 'isActive'> & { isActive?: boolean })[];
};

/** Editable fields of an ACTIVE rescue offer. quantity cannot go below units already reserved. */
export interface UpdateRescueOfferInput {
  rescuePrice?: number;
  quantity?: number;
  pickupStart?: string;
  pickupEnd?: string;
}

export interface CreateRescueOfferInput {
  menuItemId: string;
  portionSize: PortionSize;
  rescuePrice: number;
  quantity: number;
  pickupStart: string;
  pickupEnd: string;
}

export interface ReserveInput {
  menuItemId: string;
  portionSize: PortionSize;
  quantity?: number;
  rescueOfferId?: string | null;
}

export interface GroupDetails {
  group: DiningGroup;
  members: Pick<Profile, 'id' | 'fullName'>[];
  votes: GroupVote[];
  tally: VoteTally[];
}

export interface ReBiteApi {
  readonly source: DataSource;

  // ---- Auth ----
  getSession(): Promise<Result<Session | null>>;
  signIn(email: string, password: string): Promise<Result<Session>>;
  register(input: RegisterInput): Promise<Result<Session>>;
  signOut(): Promise<Result<void>>;
  /** Fires on login/logout. Returns an unsubscribe function. */
  onAuthChange(cb: (session: Session | null) => void): () => void;

  // ---- Student profile ----
  getPreferences(userId: string): Promise<Result<StudentPreferences>>;
  updatePreferences(userId: string, patch: Partial<Omit<StudentPreferences, 'userId'>>): Promise<Result<StudentPreferences>>;
  /** Private: only the owner may read/write. */
  getHealth(userId: string): Promise<Result<StudentHealth>>;
  updateHealth(userId: string, patch: Partial<Omit<StudentHealth, 'userId'>>): Promise<Result<StudentHealth>>;

  // ---- Restaurants & menus ----
  listRestaurants(opts?: { includeUnapproved?: boolean }): Promise<Result<Restaurant[]>>;
  getRestaurant(id: string): Promise<Result<Restaurant>>;
  /** Items with ACTIVE portions in `portions`, removed ones in `inactivePortions`. Deleted items are hidden. */
  listMenu(restaurantId: string): Promise<Result<MenuItem[]>>;
  getMenuItem(id: string): Promise<Result<MenuItem>>;

  // ---- Smart features ----
  getRecommendations(userId: string, ctx: RecommendationContext): Promise<Result<RecommendationResult>>;
  listRescueOffers(userId?: string): Promise<Result<RankedRescueOffer[]>>;

  // ---- Reservations ----
  createReservation(userId: string, input: ReserveInput): Promise<Result<Reservation>>;
  listMyReservations(userId: string): Promise<Result<Reservation[]>>;
  /** Student cancel. Allowed while 'pending' or 'confirmed'; returns stock. */
  cancelReservation(reservationId: string): Promise<Result<Reservation>>;

  // ---- Friends ----
  listFriends(userId: string): Promise<Result<FriendSummary[]>>;
  sendFriendRequest(userId: string, email: string): Promise<Result<FriendSummary>>;
  respondFriendRequest(friendshipId: string, accept: boolean): Promise<Result<void>>;

  // ---- Groups & voting ----
  listGroups(userId: string): Promise<Result<DiningGroup[]>>;
  createGroup(userId: string, name: string, memberIds: string[]): Promise<Result<DiningGroup>>;
  getGroup(groupId: string): Promise<Result<GroupDetails>>;
  getGroupRecommendations(groupId: string): Promise<Result<GroupRestaurantRecommendation[]>>;
  castVote(groupId: string, userId: string, restaurantId: string): Promise<Result<VoteTally[]>>;

  // ---- EcoPoints & impact ----
  listEcoTransactions(userId: string): Promise<Result<EcoPointsTransaction[]>>;
  getImpact(userId: string): Promise<Result<ImpactStats>>;
  /** EcoPoints ranking of students. scope 'friends' = me + accepted friends. Ties share a rank. */
  getLeaderboard(userId: string, scope?: 'campus' | 'friends', limit?: number): Promise<Result<LeaderboardEntry[]>>;

  // ---- Restaurant owner ----
  getMyRestaurant(ownerId: string): Promise<Result<Restaurant | null>>;
  updateRestaurant(restaurantId: string, patch: Partial<Omit<Restaurant, 'id' | 'ownerId' | 'approvalStatus'>>): Promise<Result<Restaurant>>;
  addMenuItem(restaurantId: string, input: MenuItemInput): Promise<Result<MenuItem>>;
  updateMenuItem(menuItemId: string, patch: Partial<MenuItemInput>): Promise<Result<MenuItem>>;
  /** Soft delete: hidden from menus, reservations/history kept; its active offers become 'cancelled'. */
  deleteMenuItem(menuItemId: string): Promise<Result<void>>;
  /** Soft-remove one portion size (it disappears from selectable options; old reservations stay valid). */
  removePortion(menuItemId: string, size: PortionSize): Promise<Result<MenuItem>>;
  /** Re-enable (true) or remove (false) a portion size. */
  setPortionActive(menuItemId: string, size: PortionSize, active: boolean): Promise<Result<MenuItem>>;
  /** Set remaining units (and optionally today's prepared count). */
  updateInventory(menuItemId: string, inventory: number, preparedToday?: number): Promise<Result<MenuItem>>;
  createRescueOffer(restaurantId: string, input: CreateRescueOfferInput): Promise<Result<RescueOffer>>;
  /** All offers of a restaurant (active + history), newest first, with effective status (expired computed). */
  listRestaurantOffers(restaurantId: string, filter?: RescueOfferFilter): Promise<Result<RescueOffer[]>>;
  /** Edit an ACTIVE offer. */
  updateRescueOffer(offerId: string, patch: UpdateRescueOfferInput): Promise<Result<RescueOffer>>;
  /** Close an ACTIVE offer: no new reservations; existing reservations are untouched. */
  closeRescueOffer(offerId: string): Promise<Result<RescueOffer>>;
  listRestaurantReservations(restaurantId: string): Promise<Result<Reservation[]>>;
  /**
   * Restaurant moves a reservation along RESERVATION_TRANSITIONS
   * (pending→confirmed|cancelled, confirmed→completed|cancelled|no_show).
   * Invalid moves fail with 'errors.invalidTransition'. Completing awards EcoPoints exactly once.
   */
  setReservationStatus(reservationId: string, status: ReservationStatus): Promise<Result<Reservation>>;
  /** Owner or admin. Reservations, rescue results (estimates), offers by status, top items. */
  getRestaurantAnalytics(restaurantId: string): Promise<Result<RestaurantAnalytics>>;

  // ---- Admin ----
  listPendingRestaurants(): Promise<Result<Restaurant[]>>;
  /** Admin only. Users matching the query + counts over ALL users (students = all registered). */
  listUsers(query?: AdminUserQuery): Promise<Result<AdminUserList>>;
  /** Admin only. Campus-wide totals; users.students = ALL registered students. */
  getCampusAnalytics(): Promise<Result<CampusAnalytics>>;
  setRestaurantApproval(restaurantId: string, status: ApprovalStatus): Promise<Result<Restaurant>>;

  // ---- Demo only (no-ops in live mode) ----
  resetDemoData(): Promise<Result<void>>;
}

export const ok = <T>(data: T): Result<T> => ({ ok: true, data });
export const fail = <T = never>(error: string): Result<T> => ({ ok: false, error });
