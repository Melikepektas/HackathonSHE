import { Text } from 'react-native';
import { WASTE_RISK } from '../../src/algorithms/index.ts';
import { riskRows } from '../../src/components/restaurant/logic.ts';
import { RiskCard } from '../../src/components/restaurant/RiskCard.tsx';
import { useRestaurantStrings } from '../../src/components/restaurant/strings.ts';
import { Empty, ErrorNote, FormScreen, Header, LoadState } from '../../src/components/restaurant/ui.tsx';
import { useRestaurantData } from '../../src/components/restaurant/useRestaurantData.ts';
import { interpolate } from '../../src/i18n/index.tsx';
import { typography } from '../../src/theme/index.ts';

export default function WasteRiskScreen() {
  const s = useRestaurantStrings();
  const { data, error, reload } = useRestaurantData();
  const now = new Date();
  const rows = data ? riskRows(data.menu, data.restaurant, data.reservations, data.offers, now) : [];
  return (
    <FormScreen>
      <Header back title={s.risk.title} />
      <Text style={typography.caption}>{`${s.risk.intro} ${interpolate(s.risk.scale, { medium: WASTE_RISK.mediumFrom, high: WASTE_RISK.highFrom })}`}</Text>
      {!data ? <LoadState error={error} reload={reload} /> : (
        <>
          <ErrorNote error={error} />
          {rows.length === 0 ? <Empty icon="check" text={s.dashboard.noStock} /> : null}
          {rows.map((row) => <RiskCard key={row.item.id} row={row} restaurant={data.restaurant} now={now} />)}
        </>
      )}
    </FormScreen>
  );
}
