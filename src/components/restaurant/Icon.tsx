import { Image, type ColorValue } from 'react-native';
import { colors } from '../../theme/index.ts';

// Lucide line icons as tintable PNGs, so no icon package is needed. License: icons/LICENSE.txt
const ICONS = {
  home: require('./icons/home.png'),
  menu: require('./icons/menu.png'),
  rescue: require('./icons/rescue.png'),
  orders: require('./icons/orders.png'),
  chart: require('./icons/chart.png'),
  store: require('./icons/store.png'),
  users: require('./icons/users.png'),
  settings: require('./icons/settings.png'),
  plus: require('./icons/plus.png'),
  box: require('./icons/box.png'),
  tag: require('./icons/tag.png'),
  clock: require('./icons/clock.png'),
  alert: require('./icons/alert.png'),
  check: require('./icons/check.png'),
  close: require('./icons/close.png'),
  edit: require('./icons/edit.png'),
  trash: require('./icons/trash.png'),
  eye: require('./icons/eye.png'),
  eyeOff: require('./icons/eyeOff.png'),
  chevron: require('./icons/chevron.png'),
  back: require('./icons/back.png'),
  search: require('./icons/search.png'),
  pin: require('./icons/pin.png'),
  phone: require('./icons/phone.png'),
  mail: require('./icons/mail.png'),
  cloud: require('./icons/cloud.png'),
  star: require('./icons/star.png'),
  user: require('./icons/user.png'),
  wallet: require('./icons/wallet.png'),
  gauge: require('./icons/gauge.png'),
  shield: require('./icons/shield.png'),
  logout: require('./icons/logout.png'),
  globe: require('./icons/globe.png'),
  refresh: require('./icons/refresh.png'),
  info: require('./icons/info.png'),
  calendar: require('./icons/calendar.png'),
  soup: require('./icons/soup.png'),
  salad: require('./icons/salad.png'),
  sandwich: require('./icons/sandwich.png'),
  pasta: require('./icons/pasta.png'),
  dessert: require('./icons/dessert.png'),
  breakfast: require('./icons/breakfast.png'),
  drink: require('./icons/drink.png'),
  bowl: require('./icons/bowl.png'),
} as const;
export type IconName = keyof typeof ICONS;

/** Decorative: always pair it with a visible text label. */
export function Icon({ name, size = 20, color = colors.primary }: { name: IconName; size?: number; color?: ColorValue }) {
  return <Image source={ICONS[name]} style={{ width: size, height: size, tintColor: color }} accessible={false} />;
}
