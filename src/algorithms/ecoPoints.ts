import type { EcoPointsReason, EcoPointsTransaction, Reservation } from '../types/index.ts';
import { ECO_POINTS } from './config.ts';

export interface EcoAward {
  points: number;
  reason: EcoPointsReason;
  sourceKey: string;
}

/**
 * Which EcoPoints a reservation earns. Only COMPLETED reservations earn points.
 * Rescue reservations earn the rescue bonus; small portions earn an extra bonus.
 */
export function ecoAwardsForReservation(r: Reservation): EcoAward[] {
  if (r.status !== 'completed') return [];
  const awards: EcoAward[] = [];
  if (r.rescueOfferId) {
    awards.push({ points: ECO_POINTS.rescueCompleted * r.quantity, reason: 'rescue_completed', sourceKey: `reservation:${r.id}:rescue` });
  } else {
    awards.push({ points: ECO_POINTS.reservationCompleted, reason: 'reservation_completed', sourceKey: `reservation:${r.id}:completed` });
  }
  if (r.portionSize === 'small') {
    awards.push({ points: ECO_POINTS.smallPortionChoice, reason: 'small_portion_choice', sourceKey: `reservation:${r.id}:small` });
  }
  return awards;
}

/** Drops awards whose sourceKey already exists — duplicate-reward protection. */
export function filterNewAwards(awards: EcoAward[], existing: Pick<EcoPointsTransaction, 'sourceKey' | 'userId'>[], userId: string): EcoAward[] {
  const seen = new Set(existing.filter((t) => t.userId === userId).map((t) => t.sourceKey));
  const out: EcoAward[] = [];
  for (const a of awards) {
    if (seen.has(a.sourceKey)) continue;
    seen.add(a.sourceKey);
    out.push(a);
  }
  return out;
}

export function totalEcoPoints(txs: Pick<EcoPointsTransaction, 'points' | 'userId'>[], userId: string): number {
  return txs.filter((t) => t.userId === userId).reduce((s, t) => s + t.points, 0);
}

/** Ranks rows by points desc, then rescued meals desc, then name. Equal points+meals share a rank. */
export function rankLeaderboard<T extends { ecoPoints: number; rescuedMeals: number; displayName: string }>(rows: T[]): (T & { rank: number })[] {
  const sorted = rows.slice().sort((a, b) => b.ecoPoints - a.ecoPoints || b.rescuedMeals - a.rescuedMeals || a.displayName.localeCompare(b.displayName));
  let rank = 0;
  return sorted.map((r, i) => {
    const prev = sorted[i - 1];
    if (!prev || prev.ecoPoints !== r.ecoPoints || prev.rescuedMeals !== r.rescuedMeals) rank = i + 1;
    return { ...r, rank };
  });
}
