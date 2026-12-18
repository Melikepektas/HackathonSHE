import { useRef, useState } from 'react';
import { Alert, Text } from 'react-native';
import { ReservationCard } from '../../../src/components/restaurant/ReservationCard.tsx';
import { useRestaurantStrings } from '../../../src/components/restaurant/strings.ts';
import { Chips, Empty, ErrorNote, FormScreen, Header, LoadState, SuccessNote } from '../../../src/components/restaurant/ui.tsx';
import { useRestaurantData } from '../../../src/components/restaurant/useRestaurantData.ts';
import { TextField } from '../../../src/components/shared/index.ts';
import { interpolate } from '../../../src/i18n/index.tsx';
import { api } from '../../../src/services/index.ts';
import { typography } from '../../../src/theme/index.ts';
import type { Reservation, ReservationStatus } from '../../../src/types/index.ts';

const STATUSES: ReservationStatus[] = ['reserved', 'completed', 'cancelled', 'no_show'];

export default function ReservationsManage() {
  const s = useRestaurantStrings();
  const { data, error, reload } = useRestaurantData();
  const [status, setStatus] = useState<ReservationStatus>('reserved');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const working = useRef(false);

  const update = async (r: Reservation, next: ReservationStatus) => {
    if (working.current) return; // two quick taps must not send two updates
    working.current = true;
    setBusyId(r.id);
    setDone(null);
    try {
      // The service accepts any transition, so check that the student or another device did not change it first.
      const latest = await api.listRestaurantReservations(r.restaurantId);
      if (!latest.ok) setFailure(latest.error);
      else if (latest.data.find((x) => x.id === r.id)?.status !== 'reserved') setFailure(s.reservations.changed);
      else {
        const res = await api.setReservationStatus(r.id, next); // the service awards EcoPoints
        setFailure(res.ok ? null : res.error);
        if (res.ok) setDone(interpolate(next === 'completed' ? s.reservations.completedNote : s.reservations.noShowNote, { code: r.pickupCode }));
      }
      await reload();
    } finally {
      setBusyId(null);
      working.current = false;
    }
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
    <FormScreen inTabs>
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
          <SuccessNote text={done} />
          <ErrorNote error={failure ?? error} />
          {shown.length === 0 ? <Empty text={s.reservations.empty} /> : null}
          {shown.map((r) => (
            <ReservationCard
              key={r.id} reservation={r} name={names.get(r.menuItemId)} busy={busyId === r.id} locked={busyId !== null}
              onComplete={() => ask(r, 'completed')} onNoShow={() => ask(r, 'no_show')}
            />
          ))}
        </>
      )}
    </FormScreen>
  );
}
