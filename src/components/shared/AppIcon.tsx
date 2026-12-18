import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import { colors } from '../../theme/index.ts';

/**
 * Shared line icons (Feather set from @expo/vector-icons — bundled in Expo Go).
 * Any Feather name works: https://icons.expo.fyi (filter "Feather").
 * Prefer the semantic names in ICONS so both UIs stay consistent.
 */
export type IconName = ComponentProps<typeof Feather>['name'];

export const ICONS = {
  home: 'home', explore: 'compass', rescue: 'feather', groups: 'users', impact: 'bar-chart-2', profile: 'user',
  dashboard: 'grid', menu: 'list', reservations: 'calendar', analytics: 'trending-up', approvals: 'check-circle',
  users: 'users', settings: 'settings', logout: 'log-out', search: 'search', filter: 'filter', add: 'plus',
  edit: 'edit-2', delete: 'trash-2', close: 'x', check: 'check', time: 'clock', location: 'map-pin', phone: 'phone',
  email: 'mail', points: 'award', warning: 'alert-triangle', error: 'alert-circle', info: 'info', empty: 'inbox',
  offline: 'wifi-off', refresh: 'refresh-cw', next: 'chevron-right', food: 'coffee', star: 'star', allergy: 'shield',
} as const satisfies Record<string, IconName>;

export function AppIcon({ name, size = 22, color = colors.text, ...rest }: { name: IconName | keyof typeof ICONS; size?: number; color?: string } & Omit<ComponentProps<typeof Feather>, 'name' | 'size' | 'color'>) {
  const glyph = (ICONS as Record<string, IconName>)[name] ?? (name as IconName);
  return <Feather name={glyph} size={size} color={color} {...rest} />;
}

/** For Expo Router tabs: tabBarIcon: tabBarIcon('home') */
export const tabBarIcon = (name: keyof typeof ICONS | IconName) =>
  ({ color, size }: { color: string; size: number }) => <AppIcon name={name} color={color} size={size} />;
