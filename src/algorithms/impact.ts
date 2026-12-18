import type { EcoPointsTransaction, ImpactStats, MenuItem, Reservation } from '../types/index.ts';
import { IMPACT_FACTORS } from './config.ts';
import { totalEcoPoints } from './ecoPoints.ts';

const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

/**
 * My Impact. Only completed RESCUE reservations count as rescued meals.
 * Food-waste and CO2 numbers are ESTIMATES using configurable factors.
 */
export function calculateImpact(params: {
  userId: string;
  reservations: Reservation[];
  menuItems: MenuItem[];
  ecoTransactions: EcoPointsTransaction[];
  factors?: typeof IMPACT_FACTORS;
}): ImpactStats {
  const f = params.factors ?? IMPACT_FACTORS;
  const items = new Map(params.menuItems.map((m) => [m.id, m]));
  let meals = 0;
  let kg = 0;
  let saved = 0;
  for (const r of params.reservations) {
    if (r.userId !== params.userId || r.status !== 'completed') continue;
    saved += Math.max(0, (r.originalUnitPrice - r.unitPrice) * r.quantity);
    if (!r.rescueOfferId) continue;
    meals += r.quantity;
    const grams = items.get(r.menuItemId)?.portions.find((p) => p.size === r.portionSize)?.grams;
    kg += (grams ? grams / 1000 : f.defaultMealKg) * r.quantity;
  }
  return {
    userId: params.userId,
    rescuedMeals: meals,
    estimatedFoodWasteAvoidedKg: round(kg),
    estimatedCo2AvoidedKg: round(kg * f.co2PerKgFood),
    moneySaved: round(saved),
    ecoPoints: totalEcoPoints(params.ecoTransactions, params.userId),
    isEstimate: true,
  };
}
