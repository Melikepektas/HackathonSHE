// The typed API that ALL UI code uses. Two implementations exist:
//   - demoApi (local, persistent sample data; used when Supabase is not configured)
//   - supabaseApi (live)
// Import the active one with:  import { api } from '@/services';
// Every method returns Result<T>: check `res.ok` before using `res.data`.

import type { RecommendationResult, RankedRescueOffer } from '../algorithms/recommendation.ts';
import type {
  ApprovalStatus,
  DataSource,
  DiningGroup,
  EcoPointsTransaction,
  FriendSummary,
  GroupRestaurantRecommendation,
  GroupVote,
  ImpactStats,
  MenuItem,
  PortionOption,
  PortionSize,
  Profile,
  RecommendationContext,
  RescueOffer,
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

export type { RecommendationResult, RankedRescueOffer };

export interface RegisterInput {
  email: string;
  password: string;
  fullName: string;
  role: SelfRegisterRole; // 'admin' is intentionally not allowed
  university?: string;
  /** Required when role === 'restaurant'. */
  restaurant?: Pick<Restaurant, 'name' | 'description' | 'location' | 'openTime' | 'closeTime' | 'cuisine'> &
    Partial<Pick<Restaurant, 'walkMinutes' | 'avgWaitMinutes'>>;
}

export type MenuItemInput = Omit<MenuItem, 'id' | 'restaurantId' | 'portions'> & {
  portions: Omit<PortionOption, 'id' | 'menuItemId'>[];
};

export interface CreateRescueOfferInput {
  menuItemId: string;
  portionSize: PortionSize;
  rescuePrice: number;
  quantity: number;
  pickupStart: string;
  pickupEnd: string;
}

export interface UpdateRescueOfferInput {
  rescuePrice?: number;
  /** New number of units still available. */
  remaining?: number;
  pickupEnd?: string;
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
  listMenu(restaurantId: string): Promise<Result<MenuItem[]>>;
  getMenuItem(id: string): Promise<Result<MenuItem>>;

  // ---- Smart features ----
  getRecommendations(userId: string, ctx: RecommendationContext): Promise<Result<RecommendationResult>>;
  listRescueOffers(userId?: string): Promise<Result<RankedRescueOffer[]>>;

  // ---- Reservations ----
  createReservation(userId: string, input: ReserveInput): Promise<Result<Reservation>>;
  listMyReservations(userId: string): Promise<Result<Reservation[]>>;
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

  // ---- Restaurant owner ----
  getMyRestaurant(ownerId: string): Promise<Result<Restaurant | null>>;
  updateRestaurant(restaurantId: string, patch: Partial<Omit<Restaurant, 'id' | 'ownerId' | 'approvalStatus'>>): Promise<Result<Restaurant>>;
  addMenuItem(restaurantId: string, input: MenuItemInput): Promise<Result<MenuItem>>;
  updateMenuItem(menuItemId: string, patch: Partial<MenuItemInput>): Promise<Result<MenuItem>>;
  deleteMenuItem(menuItemId: string): Promise<Result<void>>;
  /** Set remaining units (and optionally today's prepared count). */
  updateInventory(menuItemId: string, inventory: number, preparedToday?: number): Promise<Result<MenuItem>>;
  createRescueOffer(restaurantId: string, input: CreateRescueOfferInput): Promise<Result<RescueOffer>>;
  /** All offers of one restaurant, newest first, including sold out, cancelled and past ones. */
  listRestaurantOffers(restaurantId: string): Promise<Result<RescueOffer[]>>;
  /** Only active offers can be edited. Existing reservations keep their price. */
  updateRescueOffer(offerId: string, patch: UpdateRescueOfferInput): Promise<Result<RescueOffer>>;
  /** Ends an active offer early. Existing reservations stay valid. */
  closeRescueOffer(offerId: string): Promise<Result<RescueOffer>>;
  listRestaurantReservations(restaurantId: string): Promise<Result<Reservation[]>>;
  /** Marks completed/no_show. Completing awards EcoPoints exactly once. */
  setReservationStatus(reservationId: string, status: ReservationStatus): Promise<Result<Reservation>>;

  // ---- Admin ----
  /** Admin only. Profiles never include credentials or health data. */
  listUsers(): Promise<Result<Profile[]>>;
  listPendingRestaurants(): Promise<Result<Restaurant[]>>;
  setRestaurantApproval(restaurantId: string, status: ApprovalStatus): Promise<Result<Restaurant>>;

  // ---- Demo only (no-ops in live mode) ----
  resetDemoData(): Promise<Result<void>>;
}

export const ok = <T>(data: T): Result<T> => ({ ok: true, data });
export const fail = <T = never>(error: string): Result<T> => ({ ok: false, error });
