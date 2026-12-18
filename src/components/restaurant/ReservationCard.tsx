import { useState } from 'react';
import { Text, View } from 'react-native';
import { useI18n } from '../../i18n/index.tsx';
import { colors, spacing, typography } from '../../theme/index.ts';
import type { Reservation, ReservationStatus } from '../../types/index.ts';
import { Badge, Button, Card } from '../shared/index.ts';
import { dateTime, money } from './logic.ts';
import { useRestaurantStrings } from './strings.ts';
import { Link, Row } from './ui.tsx';

const STATUS_COLOR: Record<ReservationStatus, string> = {
  pending: colors.warning, confirmed: colors.secondary, completed: colors.border, cancelled: colors.border, no_show: colors.border,
};

export function ReservationCard({ reservation: r, name, busy, locked, onMove }: {
  reservation: Reservation;
  name?: string;
  busy: boolean;
  locked: boolean;
  onMove: (next: ReservationStatus) => void;
}) {
  const s = useRestaurantStrings();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const saving = (r.originalUnitPrice - r.unitPrice) * r.quantity;
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Text style={[typography.heading, { flex: 1, color: colors.primary }]} accessibilityLabel={`${s.reservations.code} ${r.pickupCode}`}>{r.pickupCode}</Text>
        <Badge label={t(`reservationStatus.${r.status}`)} color={STATUS_COLOR[r.status]} />
      </View>
      <Text style={typography.subheading}>{`${r.quantity} × ${name ?? s.common.removedItem} · ${t(`portion.${r.portionSize}`)}`}</Text>
      {r.rescueOfferId ? <Text style={[typography.caption, { color: colors.primary }]}>{s.reservations.rescue}</Text> : null}
      <Row label={s.reservations.total} value={money(r.unitPrice * r.quantity)} />
      <Row label={s.reservations.reservedAt} value={dateTime(r.createdAt)} />
      {open ? (
        <>
          <Row label={s.reservations.unitPrice} value={money(r.unitPrice)} />
          <Row label={s.reservations.fullPrice} value={money(r.originalUnitPrice)} />
          {saving > 0 ? <Row label={s.reservations.saved} value={money(saving)} /> : null}
          {r.confirmedAt ? <Row label={s.reservations.confirmedAt} value={dateTime(r.confirmedAt)} /> : null}
          {r.cancelledAt ? <Row label={s.reservations.cancelledAt} value={dateTime(r.cancelledAt)} /> : null}
          {r.completedAt ? <Row label={s.reservations.completedAt} value={dateTime(r.completedAt)} /> : null}
          <Row label={s.reservations.id} value={r.id.slice(-8)} />
        </>
      ) : null}
      <Link label={open ? s.reservations.hideDetails : s.reservations.details} onPress={() => setOpen(!open)} />
      {r.status === 'pending' ? (
        <>
          <Button title={s.reservations.accept} onPress={() => onMove('confirmed')} loading={busy} disabled={locked} />
          <Button title={s.reservations.reject} variant="ghost" onPress={() => onMove('cancelled')} disabled={locked} />
        </>
      ) : null}
      {r.status === 'confirmed' ? (
        <>
          <Button title={s.reservations.complete} onPress={() => onMove('completed')} loading={busy} disabled={locked} />
          <Button title={s.reservations.noShow} variant="ghost" onPress={() => onMove('no_show')} disabled={locked} />
          <Link danger label={s.reservations.cancelOrder} onPress={() => { if (!locked) onMove('cancelled'); }} />
        </>
      ) : null}
    </Card>
  );
}
