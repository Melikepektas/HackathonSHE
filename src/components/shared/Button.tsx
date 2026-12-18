import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { buttonColors, radius, spacing } from '../../theme/index.ts';

/** 'soft' added in v2; existing variants unchanged. */
type Variant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger';

export function Button({
  title, onPress, variant = 'primary', disabled, loading, style, icon, accessibilityLabel,
}: {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  /** Optional leading icon, e.g. <AppIcon name="check" size={18} color="#fff" /> */
  icon?: ReactNode;
  accessibilityLabel?: string;
}) {
  const c = disabled ? buttonColors.disabled : buttonColors[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: pressed ? c.pressed : c.bg, borderColor: c.border },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={c.fg} />
      ) : (
        <View style={styles.row}>
          {icon}
          <Text style={[styles.text, { color: c.fg }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 48, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: spacing.lg, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  text: { fontSize: 16, fontWeight: '600' },
});
