import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { dateTime, money } from '../../../src/components/restaurant/logic.ts';
import { useRestaurantStrings } from '../../../src/components/restaurant/strings.ts';
import { Chips, Empty, ErrorNote, Header, LoadState, Row } from '../../../src/components/restaurant/ui.tsx';
import { useRestaurantData } from '../../../src/components/restaurant/useRestaurantData.ts';
import { Badge, Button, Card, Screen, TextField } from '../../../src/components/shared/index.ts';
import { interpolate, useI18n } from '../../../src/i18n/index.tsx';
import { api } from '../../../src/services/index.ts';
import { colors, spacing, typography } from '../../../src/theme/index.ts';
import type { Reservation, ReservationStatus } from '../../../src/types/index.ts';

const STATUSES: ReservationStatus[] = ['reserved', 'completed', 'cancelled', 'no_show'];

export default function ReservationsManage() {
  const s = useRestaurantStrings();
  const { t } = useI18n();
  const { data, error, reload } = useRestaurantData();
  const [status, setStatus] = useState<ReservationStatus>('reserved');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const update = async (r: Reservation, next: ReservationStatus) => {
    setBusyId(r.id);
    const res = await api.setReservationStatus(r.id, next); // the service awards EcoPoints
    setBusyId(null);
    setFailure(res.ok ? null : res.error);
    await reload();
  };
  const ask = (r: Reservation, next: 'completed' | 'no_show') => {
    const done = next === 'completed';
    Alert.alert(
      done ? s.reservations.completeTitle : s.reservations.noShowTitle,
      interpolate(done ? s.reservations.completeBody : s.reservations.noShowBody, { code: r.pickupCode }),
      [
        { text: s.common.cancel, style: 'cancel' },
        { text: s.reservations.confirm, style: done ? 'default' : 'destructive', onPress: () => void update(r, next) },
      ],
    );
  };

  const all = data?.reservations ?? [];
  const names = new Map(data?.menu.map((m) => [m.id, m.name]));
  const shown = all.filter((r) => r.status === status && r.pickupCode.toUpperCase().includes(query.trim().toUpperCase()));
  return (
    <Screen>
      <Header title={s.reservations.title} />
      <Text style={typography.caption}>{s.reservations.payNote}</Text>
      {!data ? <LoadState error={error} reload={reload} /> : (
        <>
          <Chips
            options={STATUSES.map((key) => ({ key, label: `${s.reservationStatus[key]} (${all.filter((r) => r.status === key).length})` }))}
            selected={[status]}
            onPress={setStatus}
          />
          <TextField label={s.reservations.search} value={query} onChangeText={setQuery} autoCapitalize="characters" autoCorrect={false} />
          <ErrorNote error={failure ?? error} />
          {shown.length === 0 ? <Empty text={s.reservations.empty} /> : null}
          {shown.map((r) => (
            <Card key={r.id}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <Text style={[typography.heading, { flex: 1, color: colors.primary }]} accessibilityLabel={`${s.reservations.code} ${r.pickupCode}`}>{r.pickupCode}</Text>
                {r.rescueOfferId ? <Badge label={s.reservations.rescue} /> : null}
              </View>
              <Text style={typography.subheading}>{`${r.quantity} × ${names.get(r.menuItemId) ?? s.common.removedItem} · ${t(`portion.${r.portionSize}`)}`}</Text>
              <Row label={s.reservations.total} value={money(r.unitPrice * r.quantity)} />
              <Row label={s.reservationStatus[r.status]} value={dateTime(r.completedAt ?? r.createdAt)} />
              <Text style={typography.caption}>{`${s.reservations.id}: ${r.id.slice(-8)}`}</Text>
              {r.status === 'reserved' ? (
                <>
                  <Button title={s.reservations.complete} onPress={() => ask(r, 'completed')} loading={busyId === r.id} disabled={busyId !== null} />
                  <Button title={s.reservations.noShow} variant="ghost" onPress={() => ask(r, 'no_show')} disabled={busyId !== null} />
                </>
              ) : null}
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
