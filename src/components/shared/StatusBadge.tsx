import { StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../../i18n/index.tsx';
import { offerTone, radius, reservationTone, spacing, toneColors, type Tone } from '../../theme/index.ts';
import type { AccountStatus, RescueOfferStatus, ReservationStatus } from '../../types/index.ts';

export function ToneBadge({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const c = toneColors[tone];
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <Text style={[styles.text, { color: c.fg }]}>{label}</Text>
    </View>
  );
}

/** Translated, colour-coded status chip for reservations, offers or accounts. */
export function StatusBadge(props: { reservation: ReservationStatus } | { offer: RescueOfferStatus } | { account: AccountStatus }) {
  const { t } = useI18n();
  if ('reservation' in props) return <ToneBadge label={t(`reservationStatus.${props.reservation}`)} tone={reservationTone[props.reservation]} />;
  if ('offer' in props) return <ToneBadge label={t(`offerStatus.${props.offer}`)} tone={offerTone[props.offer]} />;
  const tone: Tone = props.account === 'active' ? 'success' : props.account === 'pending' ? 'warning' : 'error';
  return <ToneBadge label={t(`accountStatus.${props.account}`)} tone={tone} />;
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: spacing.sm + 2, paddingVertical: 3 },
  text: { fontSize: 12, fontWeight: '700' },
});
