import { router } from 'expo-router';
import { useState } from 'react';
import { OfferCard } from '../../../src/components/restaurant/OfferCard.tsx';
import { useRestaurantStrings } from '../../../src/components/restaurant/strings.ts';
import { Chips, Empty, ErrorNote, Header, LoadState } from '../../../src/components/restaurant/ui.tsx';
import { useRestaurantData } from '../../../src/components/restaurant/useRestaurantData.ts';
import { Button, Screen } from '../../../src/components/shared/index.ts';
import { useI18n } from '../../../src/i18n/index.tsx';
import type { RescueOfferStatus } from '../../../src/types/index.ts';

const STATUSES: RescueOfferStatus[] = ['active', 'expired', 'closed', 'sold_out', 'cancelled'];

export default function RescueManage() {
  const s = useRestaurantStrings();
  const { t } = useI18n();
  const { data, error, reload } = useRestaurantData();
  const [status, setStatus] = useState<RescueOfferStatus>('active');
  const all = data ? [...data.offers, ...data.pastOffers] : [];
  const count = (key: RescueOfferStatus) => all.filter((o) => o.status === key).length;
  const items = new Map(data?.menu.map((m) => [m.id, m]));
  return (
    <Screen>
      <Header title={s.rescue.title} subtitle={s.rescue.endsNote} />
      <Button title={s.rescue.create} onPress={() => router.push('/rescue-form')} />
      {!data ? <LoadState error={error} reload={reload} /> : (
        <>
          <ErrorNote error={error} />
          <Chips
            options={STATUSES.filter((key) => key !== 'cancelled' || count(key) > 0).map((key) => ({ key, label: `${t(`offerStatus.${key}`)} (${count(key)})` }))}
            selected={[status]}
            onPress={setStatus}
          />
          {count(status) === 0 ? <Empty icon="tag" text={status === 'active' ? s.rescue.empty : s.rescue.emptyFilter} /> : null}
          {all.filter((o) => o.status === status).slice(0, 20).map((o) => <OfferCard key={o.id} offer={o} item={items.get(o.menuItemId)} onChanged={reload} />)}
        </>
      )}
    </Screen>
  );
}
