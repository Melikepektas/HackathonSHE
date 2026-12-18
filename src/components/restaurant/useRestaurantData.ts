import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { useApi } from '../../hooks/useApi.ts';
import { useAuth } from '../../hooks/useAuth.tsx';
import { api, fail, ok } from '../../services/index.ts';
import type { MenuItem, RescueOffer, Reservation, Restaurant, Result } from '../../types/index.ts';
import { offerState } from './logic.ts';

export interface RestaurantData {
  restaurant: Restaurant;
  menu: MenuItem[];
  reservations: Reservation[];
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
    const [menu, reservations, offers] = await Promise.all([
      api.listMenu(restaurant.id), api.listRestaurantReservations(restaurant.id), api.listRestaurantOffers(restaurant.id),
    ]);
    if (!menu.ok) return menu;
    if (!reservations.ok) return reservations;
    if (!offers.ok) return offers;
    const live = (o: RescueOffer) => offerState(o, new Date()) === 'active';
    return ok({
      restaurant, menu: menu.data, reservations: reservations.data,
      offers: offers.data.filter(live), pastOffers: offers.data.filter((o) => !live(o)),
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
