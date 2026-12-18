import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { useApi } from '../../hooks/useApi.ts';
import { useAuth } from '../../hooks/useAuth.tsx';
import { api, fail, ok, type RestaurantAnalytics } from '../../services/index.ts';
import type { MenuItem, RescueOffer, Reservation, Restaurant, Result } from '../../types/index.ts';

export interface RestaurantData {
  restaurant: Restaurant;
  menu: MenuItem[];
  reservations: Reservation[];
  analytics: RestaurantAnalytics;
  /** Offers students can reserve right now. */
  offers: RescueOffer[];
  /** Sold out, closed and past offers, newest first. */
  pastOffers: RescueOffer[];
}

const REFRESH_MS = 15000;

/** Everything the signed-in restaurant needs. Refreshes on focus and every 15 s while focused. */
export function useRestaurantData() {
  const { restaurant } = useAuth();
  const state = useApi<RestaurantData>(async (): Promise<Result<RestaurantData>> => {
    if (!restaurant) return fail('errors.notFound');
    const [menu, reservations, offers, analytics] = await Promise.all([
      api.listMenu(restaurant.id), api.listRestaurantReservations(restaurant.id), api.listRestaurantOffers(restaurant.id),
      api.getRestaurantAnalytics(restaurant.id),
    ]);
    if (!menu.ok) return menu;
    if (!reservations.ok) return reservations;
    if (!offers.ok) return offers;
    if (!analytics.ok) return analytics;
    return ok({
      restaurant, menu: menu.data, reservations: reservations.data, analytics: analytics.data,
      offers: offers.data.filter((o) => o.status === 'active'), pastOffers: offers.data.filter((o) => o.status !== 'active'),
    });
  }, [restaurant]);

  const { reload } = state;
  useFocusEffect(
    useCallback(() => {
      void reload();
      const timer = setInterval(() => void reload(), REFRESH_MS);
      return () => clearInterval(timer);
    }, [reload]),
  );
  return state;
}
