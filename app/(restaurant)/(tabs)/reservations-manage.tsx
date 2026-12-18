import { useState } from 'react';
import { Alert, Text } from 'react-native';
import { canTransition } from '../../../src/algorithms/index.ts';
import { ReservationCard } from '../../../src/components/restaurant/ReservationCard.tsx';
import { useRestaurantStrings } from '../../../src/components/restaurant/strings.ts';
import { Chips, Empty, ErrorNote, FormScreen, Header, LoadState, SuccessNote } from '../../../src/components/restaurant/ui.tsx';
import { useRestaurantData } from '../../../src/components/restaurant/useRestaurantData.ts';
import { useSingleAction } from '../../../src/components/restaurant/useSingleAction.ts';
import { TextField } from '../../../src/components/shared/index.ts';
import { interpolate, useI18n } from '../../../src/i18n/index.tsx';
import { api } from '../../../src/services/index.ts';
import { typography } from '../../../src/theme/index.ts';
import type { Reservation, ReservationStatus } from '../../../src/types/index.ts';

const STATUSES: ReservationStatus[] = ['pending', 'confirmed', 'completed', 'cancelled', 'no_show'];

export default function ReservationsManage() {
  const s = useRestaurantStrings();
  const { t } = useI18n();
  const { data, error, reload } = useRestaurantData();
  const [status, setStatus] = useState<ReservationStatus>('pending');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const { busy, run } = useSingleAction();

  const update = (r: Reservation, next: ReservationStatus) =>
    run(async () => {
      setBusyId(r.id);
      setDone(null);
      // The student may have cancelled since the list was loaded. Reading first gives a clear message;
      // the service still enforces the allowed transitions.
      const latest = await api.listRestaurantReservations(r.restaurantId);
      const current = latest.ok ? latest.data.find((x) => x.id === r.id)?.status : undefined;
      if (!latest.ok) setFailure(latest.error);
      else if (!current || !canTransition(current, next)) setFailure(s.reservations.changed);
      else {
        const res = await api.setReservationStatus(r.id, next); // the service awards EcoPoints and returns stock
        setFailure(res.ok ? null : res.error);
        if (res.ok) setDone(interpolate(NOTES[next] ?? '', { code: r.pickupCode, tab: t('reservationStatus.confirmed') }));
      }
      await reload();
    });
  const NOTES: Partial<Record<ReservationStatus, string>> = {
    confirmed: s.reservations.confirmedNote, completed: s.reservations.completedNote, no_show: s.reservations.noShowNote, cancelled: s.reservations.cancelledNote,
  };
  const DIALOGS: Partial<Record<ReservationStatus, [title: string, body: string]>> = {
    completed: [s.reservations.completeTitle, s.reservations.completeBody],
    no_show: [s.reservations.noShowTitle, s.reservations.noShowBody],
    cancelled: [s.reservations.cancelTitle, s.reservations.cancelBody],
  };
  const move = (r: Reservation, next: ReservationStatus) => {
    const dialog = DIALOGS[next];
    if (!dialog) return void update(r, next);
    Alert.alert(dialog[0], interpolate(dialog[1], { code: r.pickupCode }), [
      { text: s.common.back, style: 'cancel' },
      { text: s.reservations.confirm, style: next === 'completed' ? 'default' : 'destructive', onPress: () => void update(r, next) },
    ]);
  };

  const all = data?.reservations ?? [];
  const names = new Map(data?.menu.map((m) => [m.id, m.name]));
  const shown = all.filter((r) => r.status === status && r.pickupCode.toUpperCase().includes(query.trim().toUpperCase()));
  return (
    <FormScreen inTabs>
      <Header title={s.reservations.title} />
      <Text style={typography.caption}>{s.reservations.payNote}</Text>
      {!data ? <LoadState error={error} reload={reload} /> : (
        <>
          <Chips
            options={STATUSES.map((key) => ({ key, label: `${t(`reservationStatus.${key}`)} (${all.filter((r) => r.status === key).length})` }))}
            selected={[status]}
            onPress={setStatus}
          />
          <TextField label={s.reservations.search} value={query} onChangeText={setQuery} autoCapitalize="characters" autoCorrect={false} />
          <SuccessNote text={done} />
          <ErrorNote error={failure ?? error} />
          {shown.length === 0 ? <Empty text={s.reservations.empty} /> : null}
          {shown.map((r) => (
            <ReservationCard
              key={r.id} reservation={r} name={names.get(r.menuItemId)} busy={busy && busyId === r.id} locked={busy}
              onMove={(next) => move(r, next)}
            />
          ))}
        </>
      )}
    </FormScreen>
  );
}
