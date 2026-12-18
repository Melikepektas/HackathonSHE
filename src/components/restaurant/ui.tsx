import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '../../i18n/index.tsx';
import { colors, radius, spacing, typography } from '../../theme/index.ts';
import { Button, Card, Screen } from '../shared/index.ts';
import { useRestaurantStrings } from './strings.ts';

/** Title row. `back` adds a back link for screens pushed on top of the tabs. */
export function Header({ title, back, action }: { title: string; back?: boolean; action?: { label: string; onPress: () => void } }) {
  const s = useRestaurantStrings();
  return (
    <View style={{ gap: spacing.xs }}>
      {back ? <Link label={`‹ ${s.common.back}`} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} /> : null}
      <View style={styles.between}>
        <Text style={[typography.title, { flex: 1 }]} accessibilityRole="header">{title}</Text>
        {action ? <Link label={action.label} onPress={action.onPress} /> : null}
      </View>
    </View>
  );
}

export function Link({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={styles.link}>
      <Text style={[styles.linkText, danger && { color: colors.error }]}>{label}</Text>
    </Pressable>
  );
}

/** Leave pushed screens and open a tab of the current area. */
export function openTab(href: string) {
  if (router.canDismiss()) router.dismissAll();
  router.navigate(href as Parameters<typeof router.navigate>[0]);
}

/**
 * Screen with inputs: keeps the focused field above the keyboard. Pushed screens also
 * clear the home indicator; inside tabs (`inTabs`) the tab bar already does that.
 */
export function FormScreen({ children, inTabs }: { children: ReactNode; inTabs?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <Screen scroll={false} style={{ padding: 0 }}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: (inTabs ? 0 : insets.bottom) + spacing.xl }}
      >
        {children}
      </ScrollView>
    </Screen>
  );
}

/** Loading / error states. Render it while `data` is null. */
export function LoadState({ error, reload }: { error: string | null; reload: () => void }) {
  const { t } = useI18n();
  if (!error) return <View style={styles.center}><ActivityIndicator color={colors.primary} accessibilityLabel={t('app.loading')} /></View>;
  return (
    <Card>
      <Text style={typography.body}>{t(error)}</Text>
      <Button title={t('app.retry')} variant="ghost" onPress={reload} />
    </Card>
  );
}

/** Shown above existing data when a background refresh failed. */
export function ErrorNote({ error }: { error: string | null }) {
  const { t } = useI18n();
  return error ? <Text accessibilityRole="alert" style={styles.error}>{t(error)}</Text> : null;
}

/** Confirmation that an action worked. */
export function SuccessNote({ text }: { text: string | null }) {
  return text ? <Text accessibilityRole="alert" style={styles.success}>{`✓ ${text}`}</Text> : null;
}

export const Empty = ({ text }: { text: string }) => <Card><Text style={typography.caption}>{text}</Text></Card>;

export function Stat({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <Card style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={typography.caption}>{label}</Text>
      {note ? <Text style={styles.note}>{note}</Text> : null}
    </Card>
  );
}
export const StatGrid = ({ children }: { children: ReactNode }) => <View style={styles.grid}>{children}</View>;

export function Section({ title, action, children }: { title: string; action?: { label: string; onPress: () => void }; children: ReactNode }) {
  return (
    <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
      <View style={styles.between}>
        <Text style={[typography.heading, { flex: 1 }]} accessibilityRole="header">{title}</Text>
        {action ? <Link {...action} /> : null}
      </View>
      {children}
    </View>
  );
}

export function Chips<T extends string>({ options, selected, onPress }: { options: { key: T; label: string }[]; selected: T[]; onPress: (key: T) => void }) {
  return (
    <View style={styles.chips}>
      {options.map((o) => {
        const on = selected.includes(o.key);
        return (
          <Pressable key={o.key} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onPress(o.key)} style={[styles.chip, on && styles.chipOn]}>
            <Text style={[styles.chipText, on && { color: colors.onPrimary }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.between}>
      <Text style={[typography.body, { flex: 1 }]}>{label}</Text>
      <Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: colors.primary, false: colors.border }} />
    </View>
  );
}

export function Row({ label, value }: { label: string; value: string | number }) {
  return (
    <View style={styles.between}>
      <Text style={typography.caption}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export function Bar({ ratio, color = colors.secondary }: { ratio: number; color?: string }) {
  const pct = Math.round(100 * Math.min(1, Math.max(0, ratio)));
  return <View style={styles.track}><View style={[styles.fill, { width: `${pct}%`, backgroundColor: color }]} /></View>;
}

/** Seven small columns, one per day, each labelled with its count. */
export function TrendBars({ days }: { days: { date: Date; count: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <View style={styles.trend}>
      {days.map((d) => (
        <View key={d.date.toISOString()} style={styles.day}>
          <Text style={styles.note}>{d.count}</Text>
          <View style={{ width: '60%', height: Math.max(3, (72 * d.count) / max), borderRadius: 4, backgroundColor: d.count ? colors.primary : colors.border }} />
          <Text style={styles.note}>{`${d.date.getDate()}.${d.date.getMonth() + 1}`}</Text>
        </View>
      ))}
    </View>
  );
}

export const tabIcon = (glyph: string) => ({ focused }: { focused: boolean }) => (
  <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }} allowFontScaling={false}>{glyph}</Text>
);
export const tabOptions = {
  headerShown: false,
  tabBarActiveTintColor: colors.primary,
  tabBarInactiveTintColor: colors.textMuted,
  tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
  sceneStyle: { backgroundColor: colors.background },
} as const;

const styles = StyleSheet.create({
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  link: { minHeight: 32, justifyContent: 'center', alignSelf: 'flex-start' },
  linkText: { color: colors.primary, fontSize: 15, fontWeight: '700' },
  center: { padding: spacing.xxl, alignItems: 'center' },
  error: { color: colors.error, fontSize: 14 },
  success: { color: colors.success, fontSize: 15, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  stat: { flexGrow: 1, flexBasis: '45%', gap: spacing.xs },
  statValue: { fontSize: 24, fontWeight: '700', color: colors.primary },
  note: { fontSize: 11, color: colors.textMuted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: spacing.md, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  rowValue: { fontSize: 15, fontWeight: '600', color: colors.text, flexShrink: 1, textAlign: 'right' },
  track: { height: 8, borderRadius: radius.pill, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: 8, borderRadius: radius.pill },
  trend: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  day: { flex: 1, alignItems: 'center', gap: spacing.xs },
});
