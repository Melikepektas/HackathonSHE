import { Image, View, Text, Pressable, Animated } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { colors as c, typography as f } from '@/theme';
import type { MenuItem } from '@/types';
import { useI18n } from '@/hooks';
const icons = {
  house: require('./art/house.png'),
  compass: require('./art/compass.png'),
  leaf: require('./art/leaf.png'),
  users: require('./art/users.png'),
  'user-round': require('./art/user-round.png'),
  sprout: require('./art/sprout.png'),
  ticket: require('./art/ticket.png'),
  coins: require('./art/coins.png'),
  footprints: require('./art/footprints.png'),
  clock: require('./art/clock.png'),
  cloud: require('./art/cloud.png'),
  wallet: require('./art/wallet.png'),
  utensils: require('./art/utensils.png'),
  trophy: require('./art/trophy.png'),
  'chevron-right': require('./art/chevron-right.png'),
  'sliders-horizontal': require('./art/sliders-horizontal.png'),
  languages: require('./art/languages.png'),
  'log-out': require('./art/log-out.png'),
  'circle-check': require('./art/circle-check.png'),
  recycle: require('./art/recycle.png'),
};
export type SymbolName = keyof typeof icons;
export function Icon({
  name,
  size = 22,
  color = c.primary,
}: {
  name: SymbolName;
  size?: number;
  color?: string;
}) {
  return (
    <Image
      accessible={false}
      source={icons[name]}
      style={{ height: size, width: size, tintColor: color }}
    />
  );
}
const photos = {
  soup: require('./art/539451.jpg'),
  salad: require('./art/1640777.jpg'),
  pasta: require('./art/1279330.jpg'),
  dessert: require('./art/376464.jpg'),
  breakfast: require('./art/1351238.jpg'),
  sandwich: require('./art/2097090.jpg'),
  bowl: require('./art/3026808.jpg'),
  main: require('./art/2474661.jpg'),
  drink: require('./art/leaf.png'),
};
export function Photo({
  item,
  compact = false,
}: {
  item: MenuItem;
  compact?: boolean;
}) {
  const { locale } = useI18n();
  const [failed, fail] = useState('');
  const uri = item.imageUrl?.trim();
  const remote = uri && uri !== failed && uri.startsWith('https://');
  return (
    <View
      style={{
        borderRadius: 17,
        overflow: 'hidden',
        backgroundColor: c.background,
      }}
    >
      <Image
        accessible={false}
        source={remote ? { uri } : photos[item.category]}
        onError={() => fail(uri ?? '')}
        style={[
          { width: '100%', height: 'auto', aspectRatio: compact ? 3 : 2 },
          !remote && item.category === 'drink' && { tintColor: c.secondary },
        ]}
        resizeMode={!remote && item.category === 'drink' ? 'center' : 'cover'}
      />
      {!remote && (
        <Text
          style={{
            position: 'absolute',
            bottom: 8,
            right: 8,
            backgroundColor: c.card,
            color: c.textMuted,
            paddingVertical: 3,
            paddingHorizontal: 8,
            borderRadius: 10,
            fontSize: 11,
          }}
        >
          {locale === 'tr' ? 'Temsili' : 'Illustrative'}
        </Text>
      )}
    </View>
  );
}
export function Progress({ value }: { value: number }) {
  const pct = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.timing(pct, {
      toValue: Math.max(0, Math.min(1, value)),
      duration: 320,
      useNativeDriver: false,
    });
    a.start();
    return () => a.stop();
  }, [value, pct]);
  return (
    <View style={{ height: 7, backgroundColor: c.border, borderRadius: 7 }}>
      <Animated.View
        style={{
          height: 7,
          borderRadius: 7,
          backgroundColor: c.success,
          width: pct.interpolate({
            inputRange: [0, 1],
            outputRange: ['0%', '100%'],
          }),
        }}
      />
    </View>
  );
}
export function LinkRow({
  name,
  title,
  onPress,
}: {
  name: SymbolName;
  title: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        gap: 12,
        alignItems: 'center',
        paddingVertical: 12,
        opacity: pressed ? 0.55 : 1,
      })}
    >
      <Icon name={name} />
      <Text style={{ ...f.subheading, flex: 1 }}>{title}</Text>
      <Icon name="chevron-right" size={18} />
    </Pressable>
  );
}
