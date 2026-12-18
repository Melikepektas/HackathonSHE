import * as shared from '../../algorithms/index.ts';
import type { ReservationStatus } from '../../types/index.ts';
import type {
  MenuItem,
  Restaurant,
  PortionOption,
  RescueOffer,
} from '../../types/index.ts';

// Optional fields let the student screens run against the current and incoming catalogs.
type Item = MenuItem & { waitMinutes?: number | null };
type Venue = Restaurant & {
  contact?: string | null;
  phone?: string | null;
  contactEmail?: string | null;
};
type Portion = PortionOption & {
  isActive?: boolean;
  isAvailable?: boolean;
  isSelectable?: boolean;
};
// Keep the legacy branch usable until core is merged.
const core: typeof shared & {
  effectiveWaitMinutes?: (item: Item, restaurant: Restaurant) => number;
  effectiveOfferStatus?: (offer: RescueOffer, now: Date) => string;
  isActiveReservation?: (status: ReservationStatus) => boolean;
} = shared;
export const waitFor = (item?: Item, place?: Restaurant) =>
  item && place && core.effectiveWaitMinutes
    ? core.effectiveWaitMinutes(item, place)
    : (item?.waitMinutes ?? place?.avgWaitMinutes);
export function contacts(place: Venue) {
  const phone = place.phone?.trim(),
    email = place.contactEmail?.trim(),
    other = place.contact?.trim();
  return {
    phone,
    email,
    other: other !== phone && other !== email ? other : undefined,
  };
}
export function selectable(p: Portion) {
  return (
    p.isActive !== false && p.isAvailable !== false && p.isSelectable !== false
  );
}
export function available(item: MenuItem, o?: RescueOffer, now = Date.now()) {
  return (
    item.isAvailable &&
    item.inventory > 0 &&
    (!o ||
      (o.menuItemId === item.id &&
        (core.effectiveOfferStatus
          ? core.effectiveOfferStatus(o, new Date(now)) === 'active'
          : o.status === 'active' &&
            o.remaining > 0 &&
            Date.parse(o.pickupEnd) > now))) &&
    item.portions.some((p) => selectable(p) && (!o || p.size === o.portionSize))
  );
}
export function statusInfo(status: string) {
  const active =
    status === 'reserved' ||
    (core.isActiveReservation?.(status as ReservationStatus) ??
      (status === 'pending' || status === 'confirmed'));
  switch (status) {
    case 'pending':
      return { tr: 'Onay Bekliyor', en: 'Awaiting Confirmation', active };
    case 'confirmed':
      return {
        tr: 'Teslim Alınmayı Bekliyor',
        en: 'Ready for Pickup',
        active,
      };
    case 'reserved':
      return { tr: 'Rezerve Edildi', en: 'Reserved', active };
    case 'completed':
      return { tr: 'Tamamlandı', en: 'Completed', active };
    case 'cancelled':
      return { tr: 'İptal Edildi', en: 'Cancelled', active };
    case 'no_show':
      return { tr: 'Alınmadı', en: 'Not collected', active };
    default:
      return { tr: 'Durum bilinmiyor', en: 'Unknown status', active };
  }
}
