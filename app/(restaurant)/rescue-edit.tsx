import { useLocalSearchParams } from 'expo-router';
import { OfferEditForm } from '../../src/components/restaurant/OfferEditForm.tsx';
import { useRestaurantStrings } from '../../src/components/restaurant/strings.ts';
import { Empty, FormScreen, Header, LoadState } from '../../src/components/restaurant/ui.tsx';
import { useRestaurantData } from '../../src/components/restaurant/useRestaurantData.ts';

export default function RescueEdit() {
  const s = useRestaurantStrings();
  const { offerId } = useLocalSearchParams<{ offerId?: string }>();
  const { data, error, reload } = useRestaurantData();
  const offer = data?.offers.find((o) => o.id === offerId);
  return (
    <FormScreen>
      <Header back title={s.rescue.editTitle} />
      {!data ? <LoadState error={error} reload={reload} /> : offer ? <OfferEditForm offer={offer} data={data} /> : <Empty text={s.rescue.ended} />}
    </FormScreen>
  );
}
