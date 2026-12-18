// Pure helpers for the restaurant and admin screens. Risk, impact and EcoPoints
// always come from src/algorithms or the service layer; nothing is re-implemented here.
import { calculateImpact, calculateWasteRisk, isActiveReservation, minutesUntil } from '../../algorithms/index.ts';
import type { Allergen, MenuItem, RescueOffer, Reservation, Restaurant, WasteRisk } from '../../types/index.ts';

/** "12", "12.5" or "12,50" → number. Anything else (negative, text, empty) → null. */
export function parseMoney(text: string): number | null {
  const v = text.trim();
  return /^\d{1,6}([.,]\d{1,2})?$/.test(v) ? Number(v.replace(',', '.')) : null;
}

export function parseWhole(text: string, min: number, max: number): number | null {
  const v = text.trim();
  if (!/^\d{1,6}$/.test(v)) return null;
  const n = Number(v);
  return n >= min && n <= max ? n : null;
}

export const money = (n: number) => `₺${Number.isInteger(n) ? n : n.toFixed(2)}`;
export const isTime = (v: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

const pad = (n: number) => String(n).padStart(2, '0');
export const clock = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const dateTime = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)} ${clock(d)}`;
};

export const dateOnly = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
};

/** Minutes until closing; supports kitchens that close after midnight. */
export function minutesToClosing(r: Pick<Restaurant, 'openTime' | 'closeTime'>, now: Date): number {
  const m = minutesUntil(r.closeTime, now);
  return m <= 0 && r.closeTime < r.openTime && minutesUntil(r.openTime, now) <= 0 ? m + 1440 : m;
}

export type OpenState = 'open' | 'before' | 'closed';

/** Is the kitchen open now, opening later today, or done for the day? */
export function openState(r: Pick<Restaurant, 'openTime' | 'closeTime'>, now: Date): OpenState {
  const left = minutesToClosing(r, now);
  const overnight = r.closeTime < r.openTime;
  if (overnight) return left > 0 ? 'open' : 'before';
  if (minutesUntil(r.openTime, now) > 0) return 'before';
  return left > 0 ? 'open' : 'closed';
}

export interface PickupOption { key: string; hours: number | null; end: Date }

export function pickupOptions(r: Pick<Restaurant, 'openTime' | 'closeTime'>, now: Date): PickupOption[] {
  const left = minutesToClosing(r, now);
  if (left <= 0) return [];
  const at = (min: number) => new Date(now.getTime() + min * 60000);
  const hours = [1, 2, 3].filter((h) => h * 60 < left).map((h) => ({ key: `h${h}`, hours: h, end: at(h * 60) }));
  return [...hours, { key: 'close', hours: null, end: at(left) }];
}

/** Units of an item that active rescue offers have promised to students. */
export function promisedUnits(itemId: string, offers: RescueOffer[]): number {
  return offers.filter((o) => o.menuItemId === itemId && o.status === 'active').reduce((s, o) => s + o.remaining, 0);
}

/** Stock not already promised by an active rescue offer. */
export const offerableStock = (item: MenuItem, offers: RescueOffer[]) => Math.max(0, item.inventory - promisedUnits(item.id, offers));

export function pendingFor(itemId: string, reservations: Reservation[]): number {
  return reservations.filter((r) => r.menuItemId === itemId && isActiveReservation(r.status)).reduce((s, r) => s + r.quantity, 0);
}

export interface RiskRow { item: MenuItem; risk: WasteRisk; pending: number; offerable: number }

/** Items still in stock, highest waste risk first. */
export function riskRows(menu: MenuItem[], restaurant: Restaurant, reservations: Reservation[], offers: RescueOffer[], now: Date): RiskRow[] {
  return menu
    .filter((item) => item.inventory > 0)
    .map((item) => {
      const pending = pendingFor(item.id, reservations);
      // Shared score, fed with a closing time that also works for kitchens open past midnight.
      const risk = calculateWasteRisk({
        remaining: item.inventory, preparedToday: item.preparedToday, minutesToClose: minutesToClosing(restaurant, now), pendingReservations: pending,
      });
      return { item, pending, risk, offerable: offerableStock(item, offers) };
    })
    .sort((a, b) => b.risk.score - a.risk.score);
}

const ANIMAL: Allergen[] = ['fish', 'crustaceans', 'molluscs'];
/** Declared allergens that contradict a vegan/vegetarian label. */
export function dietConflicts(diet: 'vegan' | 'vegetarian', allergens: Allergen[] | null): Allergen[] {
  const banned: Allergen[] = diet === 'vegan' ? [...ANIMAL, 'milk', 'eggs'] : ANIMAL;
  return (allergens ?? []).filter((a) => banned.includes(a));
}

export interface Summary {
  total: number;
  active: number;
  completed: number;
  rescuedMeals: number;
  /** ESTIMATE, kg. */
  wasteKg: number;
  /** ESTIMATE, kg CO2e. */
  co2Kg: number;
  rescueRevenue: number;
  /** Completed / (completed + no-show), 0..1, or null when nothing is finished. */
  completionRate: number | null;
  studentIds: string[];
  popular: { menuItemId: string; quantity: number }[];
  trend: { date: Date; count: number }[];
}

export function summarize(reservations: Reservation[], menuItems: MenuItem[], now: Date): Summary {
  const studentIds = Array.from(new Set(reservations.map((r) => r.userId)));
  // Removed portions still count with their real weight.
  const items = menuItems.map((m) => ({ ...m, portions: [...m.portions, ...(m.inactivePortions ?? [])] }));
  const impacts = studentIds.map((userId) => calculateImpact({ userId, reservations, menuItems: items, ecoTransactions: [] }));
  const count = (s: Reservation['status']) => reservations.filter((r) => r.status === s).length;
  const completed = count('completed');
  const finished = completed + count('no_show');

  const quantities = new Map<string, number>();
  for (const r of reservations) {
    if (isActiveReservation(r.status) || r.status === 'completed') quantities.set(r.menuItemId, (quantities.get(r.menuItemId) ?? 0) + r.quantity);
  }
  const trend = [6, 5, 4, 3, 2, 1, 0].map((back) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back);
    return { date, count: reservations.filter((r) => new Date(r.createdAt).toDateString() === date.toDateString()).length };
  });

  return {
    total: reservations.length,
    active: count('pending') + count('confirmed'),
    completed,
    rescuedMeals: impacts.reduce((s, i) => s + i.rescuedMeals, 0),
    wasteKg: impacts.reduce((s, i) => s + i.estimatedFoodWasteAvoidedKg, 0),
    co2Kg: impacts.reduce((s, i) => s + i.estimatedCo2AvoidedKg, 0),
    rescueRevenue: reservations.filter((r) => r.status === 'completed' && r.rescueOfferId).reduce((s, r) => s + r.unitPrice * r.quantity, 0),
    completionRate: finished ? completed / finished : null,
    studentIds,
    popular: Array.from(quantities, ([menuItemId, quantity]) => ({ menuItemId, quantity })).sort((a, b) => b.quantity - a.quantity).slice(0, 5),
    trend,
  };
}

/** 0.5 → "50%" in English, "%50" in Turkish. */
export const percent = (ratio: number, locale: 'en' | 'tr') => (locale === 'tr' ? `%${Math.round(ratio * 100)}` : `${Math.round(ratio * 100)}%`);
