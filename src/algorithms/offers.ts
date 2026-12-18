import type { MenuItem, RescueOffer, RescueOfferFilter, RescueOfferStatus, Restaurant } from '../types/index.ts';

/** Status as seen right now: an 'active' offer past pickupEnd is 'expired'; at 0 remaining it is 'sold_out'. */
export function effectiveOfferStatus(o: RescueOffer, now = new Date()): RescueOfferStatus {
  if (o.status !== 'active') return o.status;
  if (o.remaining <= 0) return 'sold_out';
  if (new Date(o.pickupEnd).getTime() <= now.getTime()) return 'expired';
  return 'active';
}

export function matchesOfferFilter(status: RescueOfferStatus, filter: RescueOfferFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'history') return status !== 'active';
  return status === filter;
}

/** Returns copies with `status` replaced by the effective status. */
export function withEffectiveStatus(offers: RescueOffer[], now = new Date()): RescueOffer[] {
  return offers.map((o) => ({ ...o, status: effectiveOfferStatus(o, now) }));
}

/**
 * Units of an item that a NEW offer (or an increase) may still promise:
 * inventory minus what other active offers still hold.
 */
export function offerableStock(inventory: number, offers: Pick<RescueOffer, 'id' | 'menuItemId' | 'status' | 'remaining' | 'pickupEnd'>[], menuItemId: string, excludeOfferId?: string, now = new Date()): number {
  const held = offers
    .filter((o) => o.menuItemId === menuItemId && o.id !== excludeOfferId && o.status === 'active' && new Date(o.pickupEnd).getTime() > now.getTime())
    .reduce((s, o) => s + o.remaining, 0);
  return Math.max(0, inventory - held);
}

/** Number of offer units already claimed by reservations. */
export const claimedUnits = (o: Pick<RescueOffer, 'quantity' | 'remaining'>) => Math.max(0, o.quantity - o.remaining);

/** Item waiting time in minutes: item value when set, else the restaurant average. */
export function effectiveWaitMinutes(item: Pick<MenuItem, 'waitMinutes'>, restaurant: Pick<Restaurant, 'avgWaitMinutes'>): number {
  const w = item.waitMinutes;
  return typeof w === 'number' && Number.isFinite(w) && w >= 0 ? w : restaurant.avgWaitMinutes;
}

const PHONE_RE = /^\+?[0-9][0-9 ()-]{5,19}$/;
export const isValidPhone = (p: string) => PHONE_RE.test(p.trim());
