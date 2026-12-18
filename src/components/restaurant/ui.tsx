import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View, type ColorValue, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '../../i18n/index.tsx';
import { colors, radius, shadow, spacing, typography } from '../../theme/index.ts';
import type { FoodCategory } from '../../types/index.ts';
import { Button, Card, Screen } from '../shared/index.ts';
import { Icon, type IconName } from './Icon.tsx';
import { useRestaurantStrings } from './strings.ts';

/** Light background version of a theme color (hex alpha). */
export const tint = (color: string) => `${color}26`;

// ---------------------------------------------------------------- navigation

/** Title row. `back` adds a back link for screens pushed on top of the tabs. */
export function Header({ title, subtitle, back, action }: {
  title: string;
  subtitle?: string;
  back?: boolean;
  action?: { label: string; icon: IconName; onPress: () => void };
}) {
  const s = useRestaurantStrings();
  return (
    <View style={{ gap: spacing.xs }}>
      {back ? (
        <Pressable accessibilityRole="button" hitSlop={8} style={styles.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
          <Icon name="back" />
          <Text style={styles.linkText}>{s.common.back}</Text>
        </Pressable>
      ) : null}
      <View style={styles.between}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title} accessibilityRole="header">{title}</Text>
          {subtitle ? <Text style={typography.caption}>{subtitle}</Text> : null}
        </View>
        {action ? (
          <Pressable accessibilityRole="button" accessibilityLabel={action.label} onPress={action.onPress} style={styles.round}>
            <Icon name={action.icon} size={22} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export function Link({ label, onPress, danger, icon }: { label: string; onPress: () => void; danger?: boolean; icon?: IconName }) {
  const color = danger ? colors.error : colors.primary;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={6} style={styles.link}>
      {icon ? <Icon name={icon} size={16} color={color} /> : null}
      <Text style={[styles.linkText, { color }]}>{label}</Text>
    </Pressable>
  );
}

/** Leave pushed screens and open a tab of the current area. */
export function openTab(href: string) {
  if (router.canDismiss()) router.dismissAll();
  router.navigate(href as Parameters<typeof router.navigate>[0]);
}

export const tabIcon = (name: IconName) => ({ color }: { color: ColorValue }) => <Icon name={name} size={24} color={color} />;
export const tabOptions = {
  headerShown: false,
  tabBarActiveTintColor: colors.primary,
  tabBarInactiveTintColor: colors.textMuted,
  tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border, ...(Platform.OS === 'web' && { height: 62 }) },
  tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
  sceneStyle: { backgroundColor: colors.background },
} as const;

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

// ---------------------------------------------------------------- feedback

/** Loading / error states. Render it while `data` is null. */
export function LoadState({ error, reload }: { error: string | null; reload: () => void }) {
  const { t } = useI18n();
  if (!error) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
        <Text style={typography.caption}>{t('app.loading')}</Text>
      </View>
    );
  }
  return (
    <Card>
      <Callout icon="alert" color={colors.error} text={t(error)} />
      <Button title={t('app.retry')} variant="ghost" onPress={reload} />
    </Card>
  );
}

/** Tinted message box. The text stays dark so it is readable on every tint. */
export function Callout({ icon, color, text }: { icon: IconName; color: string; text: string }) {
  return (
    <View style={[styles.callout, { backgroundColor: tint(color) }]}>
      <Icon name={icon} size={18} color={color === colors.warning ? colors.text : color} />
      <Text style={styles.calloutText}>{text}</Text>
    </View>
  );
}

/** Shown above existing data when an action or a background refresh failed. */
export function ErrorNote({ error }: { error: string | null }) {
  const { t } = useI18n();
  return error ? <View accessibilityRole="alert"><Callout icon="alert" color={colors.error} text={t(error)} /></View> : null;
}

/** Confirmation that an action worked. */
export function SuccessNote({ text }: { text: string | null }) {
  return text ? <View accessibilityRole="alert"><Callout icon="check" color={colors.success} text={text} /></View> : null;
}

export function Empty({ text, icon = 'info' }: { text: string; icon?: IconName }) {
  return (
    <Card style={styles.empty}>
      <IconCircle name={icon} />
      <Text style={[typography.caption, { textAlign: 'center' }]}>{text}</Text>
    </Card>
  );
}

// ---------------------------------------------------------------- building blocks

export function IconCircle({ name, color = colors.primary, size = 40 }: { name: IconName; color?: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: tint(color), alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={name} size={size / 2} color={color === colors.warning ? colors.text : color} />
    </View>
  );
}

/** Status badge: a colored dot plus text, so the color is never the only signal. */
export function Pill({ label, color = colors.secondary, centered }: { label: string; color?: string; centered?: boolean }) {
  return (
    <View style={[styles.pill, { backgroundColor: tint(color) }, centered && { alignSelf: 'center' }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.pillText}>{label}</Text>
    </View>
  );
}

const CATEGORY_ICON: Record<FoodCategory, IconName> = {
  soup: 'soup', main: 'menu', salad: 'salad', sandwich: 'sandwich', pasta: 'pasta', dessert: 'dessert', breakfast: 'breakfast', drink: 'drink', bowl: 'bowl',
};

/** The item's photo, or an icon of its category when there is none or it fails to load. */
export function Thumb({ category, imageUrl, size = 56 }: { category?: FoodCategory; imageUrl?: string | null; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (imageUrl && !failed) {
    return <Image source={{ uri: imageUrl }} onError={() => setFailed(true)} style={{ width: size, height: size, borderRadius: radius.md }} accessible={false} />;
  }
  return <IconCircle name={category ? CATEGORY_ICON[category] : 'menu'} size={size} />;
}

/** Button with an optional icon; sits next to the shared Button in rows. */
export function ActionButton({ title, icon, onPress, variant = 'ghost', disabled, loading }: {
  title: string;
  icon?: IconName;
  onPress: () => void;
  variant?: 'primary' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
}) {
  const color = variant === 'primary' ? colors.onPrimary : variant === 'danger' ? colors.error : colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.action,
        variant === 'primary' ? { backgroundColor: colors.primary, borderColor: colors.primary } : { borderColor: variant === 'danger' ? colors.error : colors.border },
        { opacity: disabled && !loading ? 0.5 : pressed ? 0.8 : 1 },
      ]}
    >
      {loading ? <ActivityIndicator color={color} /> : (
        <>
          {icon ? <Icon name={icon} size={18} color={color} /> : null}
          <Text style={[styles.actionText, { color }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}
export const ActionRow = ({ children }: { children: ReactNode }) => <View style={styles.actionRow}>{children}</View>;

// ---------------------------------------------------------------- metrics

export function Stat({ label, value, icon, color, onPress }: { label: string; value: string | number; icon?: IconName; color?: string; onPress?: () => void }) {
  const body = (
    <>
      {icon ? (
        <View style={styles.between}>
          <IconCircle name={icon} color={color} size={36} />
          {onPress ? <Icon name="chevron" size={16} color={colors.textMuted} /> : null}
        </View>
      ) : null}
      <Text style={styles.statValue}>{value}</Text>
      <Text style={typography.caption}>{label}</Text>
    </>
  );
  if (!onPress) return <View style={styles.stat}>{body}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value}`} onPress={onPress} style={({ pressed }) => [styles.stat, pressed && { opacity: 0.8 }]}>
      {body}
    </Pressable>
  );
}
export const StatGrid = ({ children }: { children: ReactNode }) => <View style={styles.grid}>{children}</View>;

/** Green headline card: one large number, then smaller supporting numbers. */
export function Hero({ icon, label, value, note, facts, onPress }: {
  icon: IconName;
  label: string;
  value: string | number;
  note?: string;
  facts: { label: string; value: string | number }[];
  onPress?: () => void;
}) {
  const body = (
    <>
      <View style={styles.between}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 }}>
          <Icon name={icon} size={18} color={colors.onPrimary} />
          <Text style={[styles.heroLabel, { flex: 1 }]}>{label}</Text>
        </View>
        {onPress ? <Icon name="chevron" color={colors.onPrimary} /> : null}
      </View>
      <Text style={styles.heroValue}>{value}</Text>
      <View style={styles.heroFacts}>
        {facts.map((f) => (
          <View key={f.label} style={{ flex: 1, gap: 2 }}>
            <Text style={styles.heroFact}>{f.value}</Text>
            <Text style={styles.heroNote}>{f.label}</Text>
          </View>
        ))}
      </View>
      {note ? <Text style={styles.heroNote}>{note}</Text> : null}
    </>
  );
  if (!onPress) return <View style={styles.hero}>{body}</View>;
  return <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value}`} onPress={onPress} style={styles.hero}>{body}</Pressable>;
}

export function QuickAction({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.quick, pressed && { opacity: 0.8 }]}>
      <IconCircle name={icon} size={36} />
      <Text style={styles.quickText}>{label}</Text>
    </Pressable>
  );
}

/** Full-width navigation row with an optional count. */
export function ListLink({ icon, title, text, count, onPress }: { icon: IconName; title: string; text?: string; count?: number; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.listLink, pressed && { opacity: 0.8 }]}>
      <IconCircle name={icon} />
      <View style={{ flex: 1 }}>
        <Text style={typography.subheading}>{title}</Text>
        {text ? <Text style={typography.caption}>{text}</Text> : null}
      </View>
      {count ? <View style={styles.count}><Text style={styles.countText}>{count}</Text></View> : null}
      <Icon name="chevron" color={colors.textMuted} />
    </Pressable>
  );
}

export function Section({ title, action, children }: { title: string; action?: { label: string; onPress: () => void }; children: ReactNode }) {
  return (
    <View style={{ gap: spacing.md, marginTop: spacing.md }}>
      <View style={styles.between}>
        <Text style={[styles.section, { flex: 1 }]} accessibilityRole="header">{title}</Text>
        {action ? <Link {...action} /> : null}
      </View>
      {children}
    </View>
  );
}

/** Card for a group of related form fields. */
export function FormGroup({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <IconCircle name={icon} size={32} />
        <Text style={[styles.section, { flex: 1 }]} accessibilityRole="header">{title}</Text>
      </View>
      {children}
    </Card>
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

export function Row({ label, value, icon }: { label: string; value: string | number; icon?: IconName }) {
  return (
    <View style={styles.between}>
      {icon ? <Icon name={icon} size={16} color={colors.textMuted} /> : null}
      <Text style={[typography.caption, { flexShrink: 1 }, icon && { flex: 1 }]}>{label}</Text>
      <Text style={[styles.rowValue, { flexShrink: String(value).length > 14 ? 1 : 0 }]}>{value}</Text>
    </View>
  );
}

/** Small icon + text, for secondary facts inside cards. */
export function Meta({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={styles.meta}>
      <Icon name={icon} size={14} color={colors.textMuted} />
      <Text style={[typography.caption, { flexShrink: 1 }]}>{text}</Text>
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
          <Text style={styles.dayCount}>{d.count}</Text>
          <View style={{ width: '56%', height: Math.max(4, (80 * d.count) / max), borderRadius: 6, backgroundColor: d.count ? colors.primary : colors.border }} />
          <Text style={styles.dayLabel}>{`${d.date.getDate()}.${d.date.getMonth() + 1}`}</Text>
        </View>
      ))}
    </View>
  );
}

const surface: ViewStyle = { backgroundColor: colors.card, borderRadius: radius.md, ...shadow };

const styles = StyleSheet.create({
  title: { ...typography.title, fontSize: 26 },
  section: { ...typography.heading, fontSize: 18 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  back: { flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start', minHeight: 32 },
  round: { ...surface, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  link: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, alignSelf: 'flex-start' },
  linkText: { color: colors.primary, fontSize: 15, fontWeight: '700' },
  center: { padding: spacing.xxl, alignItems: 'center', gap: spacing.sm },
  callout: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.sm },
  calloutText: { flex: 1, color: colors.text, fontSize: 14, fontWeight: '600' },
  empty: { alignItems: 'center', paddingVertical: spacing.xl, gap: spacing.md },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4, flexShrink: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  pillText: { fontSize: 12, fontWeight: '700', color: colors.text, flexShrink: 1 },
  action: { flexGrow: 1, minHeight: 44, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: spacing.md, flexDirection: 'row', gap: spacing.sm, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontSize: 15, fontWeight: '600', textAlign: 'center', flexShrink: 1 },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  stat: { ...surface, flexGrow: 1, flexBasis: '45%', padding: spacing.lg, gap: spacing.xs },
  statValue: { fontSize: 26, fontWeight: '700', color: colors.text },
  hero: { ...surface, backgroundColor: colors.primary, borderRadius: radius.lg, padding: spacing.xl, gap: spacing.sm },
  heroLabel: { color: colors.onPrimary, fontSize: 15, fontWeight: '600' },
  heroValue: { color: colors.onPrimary, fontSize: 44, fontWeight: '700' },
  heroFacts: { flexDirection: 'row', gap: spacing.lg },
  heroFact: { color: colors.onPrimary, fontSize: 18, fontWeight: '700' },
  heroNote: { color: colors.onPrimary, fontSize: 13, opacity: 0.85 },
  quick: { ...surface, flexGrow: 1, flexBasis: '45%', padding: spacing.md, gap: spacing.sm },
  quickText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  listLink: { ...surface, flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  count: { minWidth: 26, height: 26, borderRadius: 13, paddingHorizontal: 6, backgroundColor: colors.warning, alignItems: 'center', justifyContent: 'center' },
  countText: { color: colors.text, fontSize: 13, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  rowValue: { fontSize: 15, fontWeight: '600', color: colors.text, textAlign: 'right' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1 },
  track: { height: 8, borderRadius: radius.pill, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: 8, borderRadius: radius.pill },
  trend: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  day: { flex: 1, alignItems: 'center', gap: spacing.xs },
  dayCount: { fontSize: 13, fontWeight: '700', color: colors.text },
  dayLabel: { fontSize: 11, color: colors.textMuted },
});
