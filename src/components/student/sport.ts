// Sport-based meal plan. Pure logic, no UI. It sorts meals that already passed the shared
// allergy, diet and budget filters; it never adds meals back and gives no calorie or weight targets.
// Basis: general sports-nutrition guidance (ACSM / Academy of Nutrition and Dietetics / Dietitians of
// Canada, 2016): carbohydrate before exercise, protein with carbohydrate after it.
import type { MenuItem, Recommendation } from '../../types/index.ts';

export type Sport = 'football' | 'basketball' | 'gym' | 'running' | 'swimming' | 'cycling' | 'tennis' | 'yoga';
export type Focus = 'endurance' | 'strength' | 'mixed' | 'light';
export type MealTag = 'carb' | 'protein' | 'vegetable';
export type Slot = 'before' | 'after' | 'balanced';

export const SPORT_FOCUS: Record<Sport, Focus> = {
  football: 'mixed', basketball: 'mixed', tennis: 'mixed', gym: 'strength', running: 'endurance', swimming: 'endurance', cycling: 'endurance', yoga: 'light',
};
export const SPORTS = Object.keys(SPORT_FOCUS) as Sport[];

export interface SportSettings {
  sport: Sport;
  /** Training days, 0 = Monday ... 6 = Sunday. */
  days: number[];
}

/** Reads saved settings; anything malformed counts as "not set". */
export function parseSettings(raw: string | null): SportSettings | null {
  try {
    const v = JSON.parse(raw ?? 'null');
    if (!v || !SPORTS.includes(v.sport) || !Array.isArray(v.days)) return null;
    return { sport: v.sport, days: v.days.filter((d: unknown) => Number.isInteger(d) && (d as number) >= 0 && (d as number) <= 6) };
  } catch {
    return null;
  }
}

// Word beginnings, English and Turkish, matched against name, description and ingredients.
const WORDS: Record<MealTag, string[]> = {
  carb: ['rice', 'bulgur', 'pasta', 'penne', 'spaghetti', 'noodle', 'quinoa', 'bread', 'flatbread', 'sourdough', 'potato', 'oat', 'pide', 'simit', 'wrap', 'pirinç', 'pilav', 'makarna', 'ekme', 'patates', 'yulaf'],
  protein: ['chicken', 'turkey', 'beef', 'meat', 'köfte', 'fish', 'salmon', 'tuna', 'tofu', 'edamame', 'lentil', 'chickpea', 'bean', 'falafel', 'tavuk', 'hindi', 'balık', 'mercimek', 'nohut', 'fasulye', 'yumurta'],
  vegetable: ['vegetable', 'salad', 'tomato', 'pepper', 'greens', 'lettuce', 'zucchini', 'carrot', 'spinach', 'cucumber', 'sebze', 'salata', 'domates', 'biber', 'kabak', 'havuç', 'ıspanak'],
};

export function mealTags(item: Pick<MenuItem, 'name' | 'description' | 'ingredients'>): MealTag[] {
  const words = [item.name, item.description, ...(item.ingredients ?? [])].join(' ').toLowerCase().split(/[^\p{L}]+/u);
  return (Object.keys(WORDS) as MealTag[]).filter((tag) =>
    words.some((w) => WORDS[tag].some((start) => w.startsWith(start)) || (tag === 'protein' && (w === 'egg' || w === 'eggs'))),
  );
}

/** What each meal slot looks for, most important first. */
export function slotTags(focus: Focus, slot: Slot): MealTag[] {
  if (slot === 'balanced') return ['vegetable', 'protein'];
  if (slot === 'before') return focus === 'strength' ? ['carb', 'protein'] : ['carb'];
  return focus === 'endurance' ? ['carb', 'protein'] : ['protein', 'carb'];
}

export interface DayPlan {
  day: number;
  training: boolean;
  meals: { slot: Slot; pick: Recommendation | null }[];
}

/** Seven days. The same meal is repeated only when nothing else fits. */
export function buildWeek({ sport, days }: SportSettings, recommendations: Recommendation[]): DayPlan[] {
  const focus = SPORT_FOCUS[sport];
  const meals = recommendations.filter((r) => r.menuItem.category !== 'dessert' && r.menuItem.category !== 'drink').map((r) => ({ r, tags: mealTags(r.menuItem) }));
  const used = new Map<string, number>();

  const choose = (slot: Slot, skip: string[]): Recommendation | null => {
    const [main, extra] = slotTags(focus, slot);
    const fits = meals.filter((m) => m.tags.includes(main) && !skip.includes(m.r.menuItem.id));
    const uses = (id: string) => used.get(id) ?? 0;
    // Best match first, then the least repeated; ties keep the shared recommendation order.
    const rank = (m: (typeof meals)[number]) => uses(m.r.menuItem.id) * 2 - (extra && m.tags.includes(extra) ? 1 : 0);
    const best = fits.sort((a, b) => rank(a) - rank(b))[0]?.r ?? null;
    if (best) used.set(best.menuItem.id, uses(best.menuItem.id) + 1);
    return best;
  };

  return [0, 1, 2, 3, 4, 5, 6].map((day) => {
    const training = days.includes(day);
    const slots: Slot[] = training && focus !== 'light' ? ['before', 'after'] : ['balanced'];
    const picked: string[] = [];
    return {
      day,
      training,
      meals: slots.map((slot) => {
        const pick = choose(slot, picked);
        if (pick) picked.push(pick.menuItem.id);
        return { slot, pick };
      }),
    };
  });
}

/** Monday-based index of a date. */
export const weekday = (d: Date) => (d.getDay() + 6) % 7;
