// Shared domain types for ReBite. Owned by core backend (Melike).
// UI code must import types from here instead of redefining them.

export type UserRole = 'student' | 'restaurant' | 'admin';
/** Roles a user may pick on the registration screen. Admin is never selectable. */
export type SelfRegisterRole = Exclude<UserRole, 'admin'>;

export type Locale = 'en' | 'tr';
export type DataSource = 'demo' | 'live';

/** Diet options. 'none' = "No Restrictions" and is exclusive. */
export type DietType = 'vegetarian' | 'vegan' | 'halal' | 'gluten_free' | 'lactose_free' | 'none';
export const DIETS: DietType[] = ['vegetarian', 'vegan', 'halal', 'gluten_free', 'lactose_free', 'none'];
export type HungerLevel = 'low' | 'medium' | 'high';
export type PortionSize = 'small' | 'regular' | 'large';
export type RiskCategory = 'low' | 'medium' | 'high';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

/** The 14 major allergens. */
export type Allergen =
  | 'gluten'
  | 'milk'
  | 'eggs'
  | 'peanuts'
  | 'tree_nuts'
  | 'soy'
  | 'sesame'
  | 'fish'
  | 'crustaceans'
  | 'molluscs'
  | 'celery'
  | 'mustard'
  | 'sulphites'
  | 'lupin';

export const ALLERGENS: Allergen[] = [
  'gluten', 'milk', 'eggs', 'peanuts', 'tree_nuts', 'soy', 'sesame',
  'fish', 'crustaceans', 'molluscs', 'celery', 'mustard', 'sulphites', 'lupin',
];

export type WeightGoal = 'lose' | 'maintain' | 'gain';
export type ActivityLevel = 'low' | 'moderate' | 'active' | 'very_active';

export type FoodCategory =
  | 'soup'
  | 'main'
  | 'salad'
  | 'sandwich'
  | 'pasta'
  | 'dessert'
  | 'breakfast'
  | 'drink'
  | 'bowl';

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  university?: string | null;
  locale: Locale;
  avatarUrl?: string | null;
  createdAt: string;
}

/**
 * Student food preferences. Visible to the owner; group matching may use
 * allergies/diets/budget/favourites (never health fields).
 */
export interface StudentPreferences {
  userId: string;
  dailyBudget: number; // TRY, 1..10000
  /** At least one. 'none' is exclusive. */
  diets: DietType[];
  allergies: Allergen[];
  /** Free-text extra allergies (max 20, 40 chars each). Matched against item names/ingredients. */
  otherAllergies: string[];
  favoriteFoods: string[];
  dislikedFoods: string[];
  favoriteCategories: FoodCategory[];
  dislikedCategories: FoodCategory[];
  maxWalkMinutes: number;
  calorieTarget?: number | null; // per meal, optional
  preferredPortion: PortionSize; // default 'regular'
  /** false until first save; new students are sent to profile setup. */
  completed: boolean;
}

/** PRIVATE health data. Owner-only (RLS). Never expose to friends, groups or restaurants. */
export interface StudentHealth {
  userId: string;
  heightCm?: number | null; // 100..250
  weightKg?: number | null; // 30..300
  weightGoal?: WeightGoal | null;
  activityLevel?: ActivityLevel | null;
}

export interface Restaurant {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  location: string; // building / area on campus
  walkMinutes: number; // typical walking time from campus center
  openTime: string; // "HH:MM"
  closeTime: string; // "HH:MM"
  avgWaitMinutes: number;
  cuisine: string;
  /** Public contact text (phone or email). Optional. */
  contact?: string | null;
  approvalStatus: ApprovalStatus;
  rating?: number | null;
}

export interface PortionOption {
  id: string;
  menuItemId: string;
  size: PortionSize;
  price: number;
  calories: number;
  /** Estimated weight in grams, used for impact estimates. */
  grams: number;
}

export interface MenuItem {
  id: string;
  restaurantId: string;
  name: string;
  description: string;
  category: FoodCategory;
  isVegetarian: boolean;
  isVegan: boolean;
  isHalal: boolean;
  /** Optional ingredient list, used to match free-text "other allergies". */
  ingredients?: string[] | null;
  /**
   * Known allergens. `null` means allergen information is UNKNOWN —
   * which is different from `[]` (known to contain none of the listed allergens).
   */
  allergens: Allergen[] | null;
  portions: PortionOption[];
  /** Units still available today. */
  inventory: number;
  /** Units prepared at start of day, used for waste risk. */
  preparedToday: number;
  isAvailable: boolean;
  /** Estimated waiting time for this item. null = use the restaurant average. */
  waitMinutes?: number | null;
  imageUrl?: string | null;
}

export type RescueOfferStatus = 'active' | 'sold_out' | 'expired' | 'cancelled';

export interface RescueOffer {
  id: string;
  restaurantId: string;
  menuItemId: string;
  portionSize: PortionSize;
  originalPrice: number;
  rescuePrice: number;
  quantity: number;
  remaining: number;
  pickupStart: string; // ISO
  pickupEnd: string; // ISO
  status: RescueOfferStatus;
  createdAt: string;
}

export type ReservationStatus = 'reserved' | 'completed' | 'cancelled' | 'no_show';

export interface Reservation {
  id: string;
  userId: string;
  restaurantId: string;
  menuItemId: string;
  rescueOfferId?: string | null;
  portionSize: PortionSize;
  quantity: number;
  unitPrice: number;
  /** Price the student would have paid at full price; used for "money saved". */
  originalUnitPrice: number;
  status: ReservationStatus;
  pickupCode: string;
  createdAt: string;
  completedAt?: string | null;
}

export type FriendStatus = 'pending' | 'accepted' | 'declined';

export interface Friendship {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: FriendStatus;
  createdAt: string;
}

export interface FriendSummary {
  friendshipId: string;
  status: FriendStatus;
  direction: 'incoming' | 'outgoing';
  user: Pick<Profile, 'id' | 'fullName' | 'email'>;
}

export interface DiningGroup {
  id: string;
  name: string;
  ownerId: string;
  memberIds: string[];
  createdAt: string;
  /** Restaurant chosen after voting, if any. */
  decidedRestaurantId?: string | null;
}

export interface GroupVote {
  id: string;
  groupId: string;
  userId: string;
  restaurantId: string;
  createdAt: string;
}

export type EcoPointsReason =
  | 'rescue_completed'
  | 'small_portion_choice'
  | 'reservation_completed'
  | 'admin_adjustment';

export interface EcoPointsTransaction {
  id: string;
  userId: string;
  points: number;
  reason: EcoPointsReason;
  /** Unique key per (user, reason, source) — prevents duplicate rewards. */
  sourceKey: string;
  createdAt: string;
}

export interface ImpactStats {
  userId: string;
  rescuedMeals: number;
  /** ESTIMATE, kilograms. */
  estimatedFoodWasteAvoidedKg: number;
  /** ESTIMATE, kg CO2e. */
  estimatedCo2AvoidedKg: number;
  moneySaved: number;
  ecoPoints: number;
  isEstimate: true;
}

// ---------- Algorithm outputs ----------

/**
 * A human-readable explanation. `key` maps to i18n strings under `reasons.*`;
 * use `useI18n().reason(r)` (or `formatReason`) in the UI to render it.
 */
export interface Reason {
  key: string;
  params?: Record<string, string | number>;
}

export interface WasteRisk {
  score: number; // 0-100
  category: RiskCategory;
  reasons: Reason[];
}

export interface Recommendation {
  menuItem: MenuItem;
  restaurant: Restaurant;
  portion: PortionOption;
  score: number; // 0-100, higher is better
  reasons: Reason[];
  warnings: Reason[]; // e.g. unknown allergen info
  allergenInfoUnknown: boolean;
  wasteRisk: WasteRisk;
  rescueOffer?: RescueOffer | null;
}

export interface PortionRecommendation {
  size: PortionSize;
  portion: PortionOption;
  reasons: Reason[];
}

export interface GroupRestaurantRecommendation {
  restaurant: Restaurant;
  score: number;
  /** Members with at least one safe, affordable option at this restaurant. */
  satisfiedMemberIds: string[];
  reasons: Reason[];
}

export interface VoteTally {
  restaurantId: string;
  votes: number;
  voterIds: string[];
}

export interface RecommendationContext {
  hunger: HungerLevel;
  /** Overrides preferences.dailyBudget for this meal. */
  budget?: number;
  now?: Date;
  friendsPreferences?: StudentPreferences[];
}

// ---------- Service results ----------

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export interface Session {
  user: Profile;
  source: DataSource;
}
