import { useState } from 'react';
import { Text, View } from 'react-native';
import { useI18n } from '../../i18n/index.tsx';
import { colors, spacing, typography } from '../../theme/index.ts';
import type { MenuItem, Reservation, ReservationStatus } from '../../types/index.ts';
import { Card } from '../shared/index.ts';
import { dateTime, money } from './logic.ts';
import { useRestaurantStrings } from './strings.ts';
import { ActionButton, ActionRow, Link, Meta, Pill, Row, Thumb } from './ui.tsx';

export const STATUS_COLOR: Record<ReservationStatus, string> = {
  pending: colors.warning, confirmed: colors.success, completed: colors.primary, cancelled: colors.error, no_show: colors.textMuted,
};

export function ReservationCard({ reservation: r, item, busy, locked, onMove }: {
  reservation: Reservation;
  item?: MenuItem;
  busy: boolean;
  locked: boolean;
  onMove: (next: ReservationStatus) => void;
}) {
  const s = useRestaurantStrings();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const saving = (r.originalUnitPrice - r.unitPrice) * r.quantity;
  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm }}>
        <Text style={[typography.heading, { flexGrow: 1, color: colors.primary }]} accessibilityLabel={`${s.reservations.code} ${r.pickupCode}`}>{r.pickupCode}</Text>
        <Pill centered label={t(`reservationStatus.${r.status}`)} color={STATUS_COLOR[r.status]} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Thumb category={item?.category} imageUrl={item?.imageUrl} size={48} />
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text style={typography.subheading}>{`${r.quantity} × ${item?.name ?? s.common.removedItem} · ${t(`portion.${r.portionSize}`)}`}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
            <Meta icon="clock" text={dateTime(r.createdAt)} />
            {r.rescueOfferId ? <Meta icon="rescue" text={s.reservations.rescue} /> : null}
          </View>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={typography.heading}>{money(r.unitPrice * r.quantity)}</Text>
          <Text style={typography.caption}>{s.reservations.total}</Text>
        </View>
      </View>
      {open ? (
        <View style={{ gap: spacing.sm }}>
          <Row label={s.reservations.unitPrice} value={money(r.unitPrice)} />
          <Row label={s.reservations.fullPrice} value={money(r.originalUnitPrice)} />
          {saving > 0 ? <Row label={s.reservations.saved} value={money(saving)} /> : null}
          <Row label={s.reservations.reservedAt} value={dateTime(r.createdAt)} />
          {r.confirmedAt ? <Row label={s.reservations.confirmedAt} value={dateTime(r.confirmedAt)} /> : null}
          {r.cancelledAt ? <Row label={s.reservations.cancelledAt} value={dateTime(r.cancelledAt)} /> : null}
          {r.completedAt ? <Row label={s.reservations.completedAt} value={dateTime(r.completedAt)} /> : null}
          <Row label={s.reservations.id} value={r.id.slice(-8)} />
        </View>
      ) : null}
      {r.status === 'pending' ? (
        <ActionRow>
          <ActionButton variant="primary" icon="check" title={s.reservations.accept} onPress={() => onMove('confirmed')} loading={busy} disabled={locked} />
          <ActionButton variant="danger" icon="close" title={s.reservations.reject} onPress={() => onMove('cancelled')} disabled={locked} />
        </ActionRow>
      ) : null}
      {r.status === 'confirmed' ? (
        <ActionRow>
          <ActionButton variant="primary" icon="check" title={s.reservations.complete} onPress={() => onMove('completed')} loading={busy} disabled={locked} />
          <ActionButton title={s.reservations.noShow} onPress={() => onMove('no_show')} disabled={locked} />
        </ActionRow>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: spacing.sm }}>
        <Link label={open ? s.reservations.hideDetails : s.reservations.details} onPress={() => setOpen(!open)} />
        {r.status === 'confirmed' ? <Link danger label={s.reservations.cancelOrder} onPress={() => { if (!locked) onMove('cancelled'); }} /> : null}
      </View>
    </Card>
  );
}
