import type { CampusAnalytics, ReBiteApi } from '../../services/contracts.ts';
import type { Reservation, Restaurant, Result } from '../../types/index.ts';

export interface CampusStats {
  restaurants: Restaurant[];
  reservations: Reservation[];
  analytics: CampusAnalytics;
  perRestaurant: { restaurant: Restaurant; reservations: number; rescuedMeals: number }[];
}

/** Campus totals come from the shared analytics; the lists are only used for the trend and the per-restaurant view. */
export async function loadCampus(api: ReBiteApi): Promise<Result<CampusStats>> {
  const [list, analytics] = await Promise.all([api.listRestaurants({ includeUnapproved: true }), api.getCampusAnalytics()]);
  if (!list.ok) return list;
  if (!analytics.ok) return analytics;
  const parts = await Promise.all(
    list.data.map(async (restaurant) => {
      const [reservations, own] = await Promise.all([api.listRestaurantReservations(restaurant.id), api.getRestaurantAnalytics(restaurant.id)]);
      return { restaurant, reservations, own };
    }),
  );
  const reservations: Reservation[] = [];
  const perRestaurant: CampusStats['perRestaurant'] = [];
  for (const p of parts) {
    if (!p.reservations.ok) return p.reservations;
    if (!p.own.ok) return p.own;
    reservations.push(...p.reservations.data);
    perRestaurant.push({ restaurant: p.restaurant, reservations: p.reservations.data.length, rescuedMeals: p.own.data.rescuedMeals });
  }
  return { ok: true, data: { restaurants: list.data, reservations, analytics: analytics.data, perRestaurant } };
}
