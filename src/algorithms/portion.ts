import type {
  HungerLevel,
  MenuItem,
  PortionOption,
  PortionRecommendation,
  PortionSize,
  Reason,
} from '../types/index.ts';

const ORDER: PortionSize[] = ['small', 'regular', 'large'];
const TARGET: Record<HungerLevel, PortionSize> = { low: 'small', medium: 'regular', high: 'large' };

export interface PortionInput {
  item: MenuItem;
  hunger: HungerLevel;
  budget?: number;
  preferredPortion?: PortionSize | null;
  calorieTarget?: number | null;
}

/**
 * Smart Portion: start from the size matching hunger (or the user's stated
 * preference), then step down until it fits budget and calorie target.
 * Falls back to the nearest available size. Returns null if no portion exists.
 */
export function recommendPortion(input: PortionInput): PortionRecommendation | null {
  const { item, hunger, budget, preferredPortion, calorieTarget } = input;
  const available = item.portions.filter((p) => p.isActive !== false).sort((a, b) => ORDER.indexOf(a.size) - ORDER.indexOf(b.size));
  if (available.length === 0) return null;

  const reasons: Reason[] = [];
  let target = TARGET[hunger];
  reasons.push({ key: 'portion.hunger', params: { hunger, size: target } });

  if (preferredPortion && hunger !== 'high' && ORDER.indexOf(preferredPortion) < ORDER.indexOf(target)) {
    target = preferredPortion;
    reasons.push({ key: 'portion.preference', params: { size: preferredPortion } });
  }

  const nearest = (size: PortionSize): PortionOption =>
    available.reduce((best, p) =>
      Math.abs(ORDER.indexOf(p.size) - ORDER.indexOf(size)) <
      Math.abs(ORDER.indexOf(best.size) - ORDER.indexOf(size))
        ? p
        : best,
    );

  let chosen = nearest(target);
  if (chosen.size !== target) reasons.push({ key: 'portion.unavailable', params: { size: target, chosen: chosen.size } });

  const fits = (p: PortionOption) =>
    (budget === undefined || p.price <= budget) &&
    (!calorieTarget || p.calories <= calorieTarget * 1.15);

  if (!fits(chosen)) {
    const smaller = available.filter((p) => ORDER.indexOf(p.size) < ORDER.indexOf(chosen.size)).reverse();
    const alt = smaller.find(fits);
    if (alt) {
      if (budget !== undefined && chosen.price > budget) reasons.push({ key: 'portion.budget', params: { size: alt.size } });
      else reasons.push({ key: 'portion.calories', params: { size: alt.size } });
      chosen = alt;
    }
  }

  if (chosen.size === 'small') reasons.push({ key: 'portion.lessWaste' });

  return { size: chosen.size, portion: chosen, reasons };
}
