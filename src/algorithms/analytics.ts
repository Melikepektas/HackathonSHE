import type { EcoPointsTransaction, MenuItem, RescueOffer, RescueOfferStatus, Reservation, ReservationStatus } from '../types/index.ts';
import { IMPACT_FACTORS } from './config.ts';
import { effectiveOfferStatus } from './offers.ts';

const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

export interface ActivityAnalytics {
  reservationsByStatus: Record<ReservationStatus, number>;
  totalReservations: number;
  /** Units from completed rescue reservations. */
  rescuedMeals: number;
  /** ESTIMATE, kg. */
  estimatedFoodWasteAvoidedKg: number;
  /** ESTIMATE, kg CO2e. */
  estimatedCo2AvoidedKg: number;
  /** Discount students received on completed reservations. */
  moneySaved: number;
  /** Revenue from completed rescue reservations. */
  rescueRevenue: number;
  ecoPointsAwarded: number;
  offersByStatus: Record<RescueOfferStatus, number>;
  topItems: { menuItemId: string; name: string; quantity: number }[];
  /** Completed / (completed + no_show); null if none finished. */
  completionRate: number | null;
  isEstimate: true;
}

/** Shared maths for restaurant and campus analytics (same numbers in demo and live). */
export function buildAnalytics(p: {
  reservations: Reservation[];
  menuItems: MenuItem[]; // raw items, including removed portions, for correct weights
  offers: RescueOffer[];
  ecoTransactions: EcoPointsTransaction[];
  now?: Date;
}): ActivityAnalytics {
  const byStatus: Record<ReservationStatus, number> = { pending: 0, confirmed: 0, completed: 0, cancelled: 0, no_show: 0 };
  const offersByStatus: Record<RescueOfferStatus, number> = { active: 0, sold_out: 0, expired: 0, closed: 0, cancelled: 0 };
  const items = new Map(p.menuItems.map((m) => [m.id, m]));
  const qty = new Map<string, number>();
  let meals = 0, kg = 0, saved = 0, revenue = 0;
  for (const r of p.reservations) {
    byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
    if (r.status === 'cancelled') continue;
    qty.set(r.menuItemId, (qty.get(r.menuItemId) ?? 0) + r.quantity);
    if (r.status !== 'completed') continue;
    saved += Math.max(0, (r.originalUnitPrice - r.unitPrice) * r.quantity);
    if (!r.rescueOfferId) continue;
    meals += r.quantity;
    revenue += r.unitPrice * r.quantity;
    const g = items.get(r.menuItemId)?.portions.find((x) => x.size === r.portionSize)?.grams;
    kg += (g ? g / 1000 : IMPACT_FACTORS.defaultMealKg) * r.quantity;
  }
  for (const o of p.offers) offersByStatus[effectiveOfferStatus(o, p.now)]++;
  const finished = byStatus.completed + byStatus.no_show;
  return {
    reservationsByStatus: byStatus,
    totalReservations: p.reservations.length,
    rescuedMeals: meals,
    estimatedFoodWasteAvoidedKg: round(kg),
    estimatedCo2AvoidedKg: round(kg * IMPACT_FACTORS.co2PerKgFood),
    moneySaved: round(saved),
    rescueRevenue: round(revenue),
    ecoPointsAwarded: p.ecoTransactions.reduce((s, t) => s + t.points, 0),
    offersByStatus,
    topItems: [...qty]
      .map(([menuItemId, quantity]) => ({ menuItemId, name: items.get(menuItemId)?.name ?? '', quantity }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5),
    completionRate: finished ? round(byStatus.completed / finished, 3) : null,
    isEstimate: true,
  };
}
