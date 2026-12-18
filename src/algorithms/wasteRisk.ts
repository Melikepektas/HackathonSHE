import type { MenuItem, Restaurant, RiskCategory, WasteRisk, Reason } from '../types/index.ts';
import { WASTE_RISK } from './config.ts';

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));

/** Minutes from `now` until "HH:MM" closing time today (negative if closed). */
export function minutesUntil(closeTime: string, now: Date): number {
  const [h, m] = closeTime.split(':').map(Number);
  const close = new Date(now);
  close.setHours(h, m, 0, 0);
  return Math.round((close.getTime() - now.getTime()) / 60000);
}

export function riskCategory(score: number): RiskCategory {
  if (score >= WASTE_RISK.highFrom) return 'high';
  if (score >= WASTE_RISK.mediumFrom) return 'medium';
  return 'low';
}

export interface WasteRiskInput {
  remaining: number;
  preparedToday: number;
  minutesToClose: number;
  /** Active reservations not yet picked up for this item. */
  pendingReservations: number;
}

/**
 * Waste Risk Score (0–100).
 * - Inventory: share of today's prepared units still unsold.
 * - Time: pressure grows linearly in the last `closingWindowHours` before closing.
 * - Demand: pending reservations reduce risk (they will likely be eaten).
 */
export function calculateWasteRisk(input: WasteRiskInput): WasteRisk {
  const { remaining, preparedToday, minutesToClose, pendingReservations } = input;
  const reasons: Reason[] = [];

  if (remaining <= 0) {
    return { score: 0, category: 'low', reasons: [{ key: 'risk.soldOut' }] };
  }

  const prepared = Math.max(preparedToday, remaining, 1);
  const inventoryRatio = clamp(remaining / prepared);

  const windowMin = WASTE_RISK.closingWindowHours * 60;
  const timePressure = minutesToClose <= 0 ? 1 : clamp(1 - minutesToClose / windowMin);

  // Unclaimed units after pending reservations, relative to remaining.
  const unclaimed = Math.max(0, remaining - pendingReservations);
  const demandGap = clamp(unclaimed / remaining);

  const w = WASTE_RISK.weights;
  const score = Math.round(
    100 * (w.inventory * inventoryRatio + w.time * timePressure + w.demand * demandGap),
  );

  if (inventoryRatio >= 0.5) reasons.push({ key: 'risk.highInventory', params: { percent: Math.round(inventoryRatio * 100) } });
  if (timePressure >= 0.5) reasons.push({ key: 'risk.closingSoon', params: { minutes: Math.max(0, minutesToClose) } });
  if (demandGap >= 0.8) reasons.push({ key: 'risk.lowDemand' });
  if (reasons.length === 0) reasons.push({ key: 'risk.onTrack' });

  return { score, category: riskCategory(score), reasons };
}

export function wasteRiskForItem(
  item: MenuItem,
  restaurant: Restaurant,
  now: Date,
  pendingReservations = 0,
): WasteRisk {
  return calculateWasteRisk({
    remaining: item.inventory,
    preparedToday: item.preparedToday,
    minutesToClose: minutesUntil(restaurant.closeTime, now),
    pendingReservations,
  });
}
