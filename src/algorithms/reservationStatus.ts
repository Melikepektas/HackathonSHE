import { ACTIVE_RESERVATION_STATUSES, RESERVATION_TRANSITIONS, type ReservationStatus } from '../types/index.ts';

export function canTransition(from: ReservationStatus, to: ReservationStatus): boolean {
  return RESERVATION_TRANSITIONS[from]?.includes(to) ?? false;
}

export function isActiveReservation(status: ReservationStatus): boolean {
  return ACTIVE_RESERVATION_STATUSES.includes(status);
}

export function isTerminalReservation(status: ReservationStatus): boolean {
  return RESERVATION_TRANSITIONS[status].length === 0;
}

/** Statuses whose stock goes back to inventory when entered. */
export const RESTOCK_ON: ReservationStatus[] = ['cancelled'];
