import type {
  HungerLevel,
  MenuItem,
  Reason,
  Recommendation,
  RecommendationContext,
  RescueOffer,
  Restaurant,
  StudentPreferences,
} from '../types/index.ts';
import { RECOMMENDATION_WEIGHTS as W } from './config.ts';
import { recommendPortion } from './portion.ts';
import { effectiveWaitMinutes } from './offers.ts';
import { minutesUntil, wasteRiskForItem } from './wasteRisk.ts';

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));

export type ExclusionCode =
  | 'allergen'
  | 'allergen_unknown'
  | 'diet'
  | 'unavailable'
  | 'over_budget'
  | 'restaurant_closed'
  | 'restaurant_not_approved';

export interface Exclusion {
  menuItemId: string;
  code: ExclusionCode;
  reason: Reason;
}

export interface RecommendationResult {
  recommendations: Recommendation[];
  /** Items removed by hard rules, with why. Useful for transparency/debugging. */
  excluded: Exclusion[];
}

export interface SafetyCheck {
  safe: boolean;
  code?: 'allergen' | 'allergen_unknown' | 'diet';
  reason?: Reason;
}

export type SafetyPrefs = Pick<StudentPreferences, 'allergies' | 'diets'> & {
  otherAllergies?: string[];
};

/**
 * HARD safety filter. An item that fails this must never be recommended.
 * - Any listed allergen matching the user's allergies → excluded.
 * - Unknown allergen info (`allergens === null`) while the user has allergies
 *   or a gluten-free / lactose-free diet → excluded (we cannot prove it is safe).
 * - Free-text "other allergies" found in the item name/description/ingredients → excluded.
 * - Diet mismatch (vegan, vegetarian, halal, gluten-free, lactose-free) → excluded.
 */
export function checkItemSafety(item: MenuItem, prefs: SafetyPrefs): SafetyCheck {
  const diets = prefs.diets ?? [];
  const needsAllergenInfo =
    prefs.allergies.length > 0 || diets.includes('gluten_free') || diets.includes('lactose_free');

  if (needsAllergenInfo && item.allergens === null) {
    return { safe: false, code: 'allergen_unknown', reason: { key: 'exclude.allergenUnknown' } };
  }
  const listed = item.allergens ?? [];
  const hit = listed.filter((a) => prefs.allergies.includes(a));
  if (hit.length > 0) {
    return { safe: false, code: 'allergen', reason: { key: 'exclude.allergen', params: { allergens: hit.join(', ') } } };
  }
  const other = (prefs.otherAllergies ?? []).map((o) => o.trim().toLowerCase()).filter(Boolean);
  if (other.length > 0) {
    const haystack = [item.name, item.description, ...(item.ingredients ?? [])].join(' ').toLowerCase();
    const found = other.filter((o) => haystack.includes(o));
    if (found.length > 0) {
      return { safe: false, code: 'allergen', reason: { key: 'exclude.allergen', params: { allergens: found.join(', ') } } };
    }
  }
  if (diets.includes('vegan') && !item.isVegan) {
    return { safe: false, code: 'diet', reason: { key: 'exclude.notVegan' } };
  }
  if (diets.includes('vegetarian') && !item.isVegetarian && !item.isVegan) {
    return { safe: false, code: 'diet', reason: { key: 'exclude.notVegetarian' } };
  }
  if (diets.includes('halal') && !item.isHalal && !item.isVegan) {
    return { safe: false, code: 'diet', reason: { key: 'exclude.notHalal' } };
  }
  if (diets.includes('gluten_free') && listed.includes('gluten')) {
    return { safe: false, code: 'diet', reason: { key: 'exclude.notGlutenFree' } };
  }
  if (diets.includes('lactose_free') && listed.includes('milk')) {
    return { safe: false, code: 'diet', reason: { key: 'exclude.notLactoseFree' } };
  }
  return { safe: true };
}

const IDEAL_CALORIES: Record<HungerLevel, number> = { low: 450, medium: 700, high: 950 };

export interface RecommendInput {
  prefs: StudentPreferences;
  context: RecommendationContext;
  restaurants: Restaurant[];
  menuItems: MenuItem[];
  rescueOffers?: RescueOffer[];
  /** pending reservation count per menu item id */
  pendingReservations?: Record<string, number>;
  limit?: number;
}

/**
 * Smart Food Recommendation. Deterministic weighted scoring after hard filters.
 * Score is 0–100; each component adds human-readable reasons.
 */
export function recommendFood(input: RecommendInput): RecommendationResult {
  const { prefs, context, restaurants, menuItems } = input;
  const now = context.now ?? new Date();
  const budget = context.budget ?? prefs.dailyBudget;
  const offers = (input.rescueOffers ?? []).filter((o) => o.status === 'active' && o.remaining > 0);
  const friends = context.friendsPreferences ?? [];
  const restaurantById = new Map(restaurants.map((r) => [r.id, r]));

  const recommendations: Recommendation[] = [];
  const excluded: Exclusion[] = [];

  for (const item of menuItems) {
    const restaurant = restaurantById.get(item.restaurantId);
    if (!restaurant) continue;

    if (restaurant.approvalStatus !== 'approved') {
      excluded.push({ menuItemId: item.id, code: 'restaurant_not_approved', reason: { key: 'exclude.notApproved' } });
      continue;
    }
    if (minutesUntil(restaurant.closeTime, now) <= 0) {
      excluded.push({ menuItemId: item.id, code: 'restaurant_closed', reason: { key: 'exclude.closed' } });
      continue;
    }
    if (!item.isAvailable || item.inventory <= 0 || item.portions.filter((p) => p.isActive !== false).length === 0) {
      excluded.push({ menuItemId: item.id, code: 'unavailable', reason: { key: 'exclude.unavailable' } });
      continue;
    }
    const safety = checkItemSafety(item, prefs);
    if (!safety.safe) {
      excluded.push({ menuItemId: item.id, code: safety.code!, reason: safety.reason! });
      continue;
    }

    const offer = offers.find((o) => o.menuItemId === item.id) ?? null;
    const portionRec = recommendPortion({
      item,
      hunger: context.hunger,
      budget,
      preferredPortion: prefs.preferredPortion,
      calorieTarget: prefs.calorieTarget,
    });
    if (!portionRec) continue;
    const portion = portionRec.portion;
    const effectivePrice = offer && offer.portionSize === portion.size ? offer.rescuePrice : portion.price;
    if (effectivePrice > budget) {
      excluded.push({ menuItemId: item.id, code: 'over_budget', reason: { key: 'exclude.overBudget', params: { price: effectivePrice, budget } } });
      continue;
    }

    const reasons: Reason[] = [];
    const warnings: Reason[] = [];
    let score = 0;

    // Budget: cheaper relative to budget is better.
    const budgetFit = budget > 0 ? 0.5 + 0.5 * clamp(1 - effectivePrice / budget) : 0.5;
    score += W.budget * budgetFit;
    reasons.push({ key: 'reason.withinBudget', params: { price: effectivePrice, budget } });

    // Preferences
    if (prefs.favoriteCategories.includes(item.category)) {
      score += W.preference;
      reasons.push({ key: 'reason.favorite', params: { category: item.category } });
    } else if (prefs.dislikedCategories.includes(item.category)) {
      warnings.push({ key: 'warn.disliked', params: { category: item.category } });
    } else {
      score += W.preference * 0.5;
    }
    const activeDiets = prefs.diets.filter((d) => d !== 'none');
    if (activeDiets.length > 0) reasons.push({ key: 'reason.diet', params: { diet: activeDiets.join(', ') } });

    // Free-text favourite / disliked foods
    const text = `${item.name} ${item.description}`.toLowerCase();
    if (prefs.favoriteFoods.some((f) => f && text.includes(f.toLowerCase()))) {
      score += W.preference * 0.25;
      reasons.push({ key: 'reason.favoriteFood' });
    }
    if (prefs.dislikedFoods.some((f) => f && text.includes(f.toLowerCase()))) {
      score -= W.preference * 0.5;
      warnings.push({ key: 'warn.dislikedFood' });
    }

    // Distance
    const distFit = clamp(1 - restaurant.walkMinutes / Math.max(prefs.maxWalkMinutes, 1));
    score += W.distance * distFit;
    if (restaurant.walkMinutes > prefs.maxWalkMinutes) {
      warnings.push({ key: 'warn.far', params: { minutes: restaurant.walkMinutes } });
    } else if (distFit >= 0.5) {
      reasons.push({ key: 'reason.close', params: { minutes: restaurant.walkMinutes } });
    }

    // Waiting time: item-specific minutes when set, else restaurant average (30+ min counts as worst)
    const wait = effectiveWaitMinutes(item, restaurant);
    const waitFit = clamp(1 - wait / 30);
    score += W.waitTime * waitFit;
    if (wait <= 10) reasons.push({ key: 'reason.shortWait', params: { minutes: wait } });

    // Calories
    const ideal = prefs.calorieTarget ?? IDEAL_CALORIES[context.hunger];
    const calFit = clamp(1 - Math.abs(portion.calories - ideal) / ideal);
    score += W.calories * calFit;
    if (calFit >= 0.75) reasons.push({ key: 'reason.calories', params: { calories: portion.calories } });

    // Waste risk — prioritise food that would otherwise be thrown away.
    const wasteRisk = wasteRiskForItem(item, restaurant, now, input.pendingReservations?.[item.id] ?? 0);
    score += W.wasteRisk * (wasteRisk.score / 100);
    if (wasteRisk.category === 'high') reasons.push({ key: 'reason.highWasteRisk' });

    // Friends' preferences: share of friends for whom the item is safe and liked.
    if (friends.length > 0) {
      const liked = friends.filter(
        (f) => checkItemSafety(item, f).safe && f.favoriteCategories.includes(item.category),
      ).length;
      score += W.friends * (liked / friends.length);
      if (liked > 0) reasons.push({ key: 'reason.friendsLike', params: { count: liked } });
    } else {
      score += W.friends * 0.5;
    }

    // Rescue deal
    if (offer) {
      score += W.rescueDeal;
      reasons.push({ key: 'reason.rescueDeal', params: { price: offer.rescuePrice, original: offer.originalPrice } });
    }

    if (item.allergens === null) warnings.push({ key: 'warn.allergenUnknown' });

    reasons.push(...portionRec.reasons);

    recommendations.push({
      menuItem: item,
      restaurant,
      portion,
      score: Math.round(clamp(score, 0, 100)),
      reasons,
      warnings,
      allergenInfoUnknown: item.allergens === null,
      wasteRisk,
      rescueOffer: offer,
    });
  }

  recommendations.sort((a, b) => b.score - a.score || a.menuItem.id.localeCompare(b.menuItem.id));
  return { recommendations: recommendations.slice(0, input.limit ?? 20), excluded };
}

export interface RankedRescueOffer {
  offer: RescueOffer;
  menuItem: MenuItem;
  restaurant: Restaurant;
  wasteRisk: ReturnType<typeof wasteRiskForItem>;
  discountPercent: number;
  allergenInfoUnknown: boolean;
}

/**
 * Rescue Food list: only active, safe offers; high waste risk first,
 * then bigger discount, then earliest pickup end.
 */
export function rankRescueOffers(params: {
  offers: RescueOffer[];
  menuItems: MenuItem[];
  restaurants: Restaurant[];
  prefs?: SafetyPrefs | null;
  now?: Date;
}): RankedRescueOffer[] {
  const now = params.now ?? new Date();
  const items = new Map(params.menuItems.map((m) => [m.id, m]));
  const rests = new Map(params.restaurants.map((r) => [r.id, r]));
  const out: RankedRescueOffer[] = [];
  for (const offer of params.offers) {
    if (offer.status !== 'active' || offer.remaining <= 0) continue;
    if (new Date(offer.pickupEnd).getTime() < now.getTime()) continue;
    const item = items.get(offer.menuItemId);
    const rest = rests.get(offer.restaurantId);
    if (!item || !rest || rest.approvalStatus !== 'approved') continue;
    if (params.prefs && !checkItemSafety(item, params.prefs).safe) continue;
    out.push({
      offer,
      menuItem: item,
      restaurant: rest,
      wasteRisk: wasteRiskForItem({ ...item, inventory: Math.max(item.inventory, offer.remaining) }, rest, now),
      discountPercent: Math.round(100 * (1 - offer.rescuePrice / offer.originalPrice)),
      allergenInfoUnknown: item.allergens === null,
    });
  }
  const rank = { high: 2, medium: 1, low: 0 } as const;
  out.sort(
    (a, b) =>
      rank[b.wasteRisk.category] - rank[a.wasteRisk.category] ||
      b.wasteRisk.score - a.wasteRisk.score ||
      b.discountPercent - a.discountPercent ||
      a.offer.pickupEnd.localeCompare(b.offer.pickupEnd),
  );
  return out;
}
