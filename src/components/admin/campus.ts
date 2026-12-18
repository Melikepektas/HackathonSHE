import type { ReBiteApi } from '../../services/contracts.ts';
import type { Reservation, Restaurant, Result } from '../../types/index.ts';
import { summarize, type Summary } from '../restaurant/logic.ts';

export interface CampusStats {
  totalStudents: number;
  restaurants: Restaurant[];
  reservations: Reservation[];
  summary: Summary;
  ecoPoints: number;
  perRestaurant: { restaurant: Restaurant; reservations: number; rescuedMeals: number }[];
}

/** Campus totals, built only from shared service calls an admin is allowed to make. */
export async function loadCampus(api: ReBiteApi, now = new Date()): Promise<Result<CampusStats>> {
  const [list, users] = await Promise.all([api.listRestaurants({ includeUnapproved: true }), api.listUsers()]);
  if (!list.ok) return list;
  if (!users.ok) return users;
  const parts = await Promise.all(
    list.data.map(async (restaurant) => {
      const [reservations, menu] = await Promise.all([api.listRestaurantReservations(restaurant.id), api.listMenu(restaurant.id)]);
      return { restaurant, reservations, menu };
    }),
  );
  const reservations: Reservation[] = [];
  const menuItems = [];
  const perRestaurant = [];
  for (const p of parts) {
    if (!p.reservations.ok) return p.reservations;
    if (!p.menu.ok) return p.menu;
    reservations.push(...p.reservations.data);
    menuItems.push(...p.menu.data);
    perRestaurant.push({ restaurant: p.restaurant, reservations: p.reservations.data.length, rescuedMeals: summarize(p.reservations.data, p.menu.data, now).rescuedMeals });
  }
  const summary = summarize(reservations, menuItems, now);
  let ecoPoints = 0;
  for (const r of await Promise.all(summary.studentIds.map((id) => api.listEcoTransactions(id)))) {
    if (!r.ok) return r;
    ecoPoints += r.data.reduce((s, t) => s + t.points, 0);
  }
  return { ok: true, data: { totalStudents: users.data.filter((u) => u.role === 'student').length, restaurants: list.data, reservations, summary, ecoPoints, perRestaurant } };
}
