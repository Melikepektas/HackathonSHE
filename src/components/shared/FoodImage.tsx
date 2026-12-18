import { useState } from 'react';
import { Image, StyleSheet, Text, View, type ImageStyle, type ViewStyle } from 'react-native';
import { colors, radius } from '../../theme/index.ts';
import type { FoodCategory } from '../../types/index.ts';
import { AppIcon } from './AppIcon.tsx';

const TINT: Record<FoodCategory, string> = {
  soup: '#F3E3C7', main: '#E3EFE7', salad: '#DCEBD2', sandwich: '#F1E6D3', pasta: '#F6E7C9',
  dessert: '#F4DCDC', breakfast: '#FBEFD0', drink: '#DDE9F0', bowl: '#E2EEDF',
};

/**
 * Menu item / restaurant image with an offline-safe fallback.
 * If `uri` is missing or fails to load, renders a tinted placeholder with an icon,
 * so the demo never depends on remote images. Placeholders are illustrative only.
 */
export function FoodImage({ uri, category = 'main', label, style, height = 140 }: {
  uri?: string | null; category?: FoodCategory; label?: string; style?: ViewStyle; height?: number;
}) {
  const [failed, setFailed] = useState(false);
  if (uri && !failed) {
    return (
      <Image
        source={{ uri }}
        onError={() => setFailed(true)}
        style={[styles.img, { height }, style as ImageStyle]}
        accessibilityLabel={label}
        resizeMode="cover"
      />
    );
  }
  return (
    <View style={[styles.ph, { height, backgroundColor: TINT[category] ?? colors.surfaceMuted }, style]} accessibilityLabel={label}>
      <AppIcon name="food" size={Math.min(40, height / 3)} color={colors.primary} />
      {label ? <Text style={styles.label} numberOfLines={1}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  img: { width: '100%', borderRadius: radius.md, backgroundColor: colors.surfaceMuted },
  ph: { width: '100%', borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', gap: 6 },
  label: { color: colors.primary, fontWeight: '600', fontSize: 13, paddingHorizontal: 12 },
});
