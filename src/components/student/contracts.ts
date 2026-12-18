import {
  effectiveWaitMinutes,
  effectiveOfferStatus,
  isActiveReservation,
} from '../../algorithms/index.ts';
import type {
  MenuItem,
  Restaurant,
  PortionOption,
  RescueOffer,
  ReservationStatus,
} from '../../types/index.ts';
export const waitFor = (item?: MenuItem, place?: Restaurant) =>
  item && place
    ? effectiveWaitMinutes(item, place)
    : (item?.waitMinutes ?? place?.avgWaitMinutes);
export const contacts = (place: Restaurant) => ({
  phone: place.phone?.trim(),
  email: place.contactEmail?.trim(),
});
export const selectable = (p: PortionOption) => p.isActive === true;
export function available(item: MenuItem, o?: RescueOffer, now = Date.now()) {
  return (
    item.isAvailable &&
    item.inventory > 0 &&
    (!o ||
      (o.menuItemId === item.id &&
        effectiveOfferStatus(o, new Date(now)) === 'active')) &&
    item.portions.some((p) => selectable(p) && (!o || p.size === o.portionSize))
  );
}
export const statusInfo = (status: ReservationStatus) => ({
  active: isActiveReservation(status),
  key: 'reservationStatus.' + status,
});
