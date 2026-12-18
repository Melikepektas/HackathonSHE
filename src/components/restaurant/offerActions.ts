import { api } from '../../services/index.ts';
import type { RescueOffer, Result } from '../../types/index.ts';

/** Close every active offer that matches, e.g. because its item or portion can no longer be reserved. */
export async function closeOffers(restaurantId: string, matches: (o: RescueOffer) => boolean): Promise<Result<void>> {
  const offers = await api.listRestaurantOffers(restaurantId, 'active');
  if (!offers.ok) return offers;
  for (const o of offers.data.filter(matches)) {
    const r = await api.closeRescueOffer(o.id);
    if (!r.ok) return r;
  }
  return { ok: true, data: undefined };
}
