// ReBite design tokens. Import from '@/theme' — never hard-code colors in screens.

export const colors = {
  primary: '#245C43',
  secondary: '#83B692',
  background: '#F8F5EC',
  card: '#FFFFFF',
  text: '#24332B',
  textMuted: '#5E6B63',
  border: '#E4DFD1',
  warning: '#E9B44C',
  error: '#D9534F',
  success: '#2E7D57',
  onPrimary: '#FFFFFF',
  riskLow: '#83B692',
  riskMedium: '#E9B44C',
  riskHigh: '#D9534F',
  // --- added in v2 (backward compatible) ---
  primaryPressed: '#1B4633',
  primarySoft: '#E3EFE7', // tinted background for selected chips / soft buttons
  secondarySoft: '#EAF3EC',
  warningSoft: '#FBF0D6',
  errorSoft: '#F8E1E0',
  surfaceMuted: '#F1EDE2', // inputs on cards, skeletons, image placeholders
  disabled: '#C9C4B8',
  onDisabled: '#6F6A60',
  overlay: 'rgba(36, 51, 43, 0.45)',
  info: '#3B6E8F',
  infoSoft: '#E2ECF2',
} as const;

export const radius = { sm: 8, md: 16, lg: 24, pill: 999 } as const;
export const borderRadius = radius.md;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const fontSize = { xs: 12, sm: 13, md: 15, lg: 17, xl: 20, xxl: 28, display: 34 } as const;
export const fontWeight = { regular: '400', medium: '500', semibold: '600', bold: '700' } as const;

export const typography = {
  title: { fontSize: 28, fontWeight: '700' as const, color: colors.text },
  heading: { fontSize: 20, fontWeight: '700' as const, color: colors.text },
  subheading: { fontSize: 16, fontWeight: '600' as const, color: colors.text },
  body: { fontSize: 15, fontWeight: '400' as const, color: colors.text },
  caption: { fontSize: 13, fontWeight: '400' as const, color: colors.textMuted },
  // added in v2
  display: { fontSize: 34, fontWeight: '700' as const, color: colors.text, letterSpacing: -0.5 },
  label: { fontSize: 13, fontWeight: '600' as const, color: colors.text },
  metric: { fontSize: 28, fontWeight: '700' as const, color: colors.primary },
};

export const shadow = {
  shadowColor: '#000',
  shadowOpacity: 0.06,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 2,
};

 /** Elevation levels (v2). `shadow` above equals shadows.sm. */
export const shadows = {
  none: { shadowOpacity: 0, elevation: 0 },
  sm: shadow,
  md: { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
  lg: { shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 8 },
};

/** Button colors per variant and state (v2). Used by the shared Button. */
export const buttonColors = {
  primary: { bg: colors.primary, pressed: colors.primaryPressed, fg: colors.onPrimary, border: colors.primary },
  secondary: { bg: colors.secondary, pressed: '#6FA17F', fg: colors.onPrimary, border: colors.secondary },
  soft: { bg: colors.primarySoft, pressed: '#D2E5D9', fg: colors.primary, border: colors.primarySoft },
  ghost: { bg: 'transparent', pressed: colors.primarySoft, fg: colors.primary, border: colors.primary },
  danger: { bg: colors.error, pressed: '#B94440', fg: colors.onPrimary, border: colors.error },
  disabled: { bg: colors.disabled, pressed: colors.disabled, fg: colors.onDisabled, border: colors.disabled },
} as const;

export type Tone = 'neutral' | 'success' | 'warning' | 'error' | 'info' | 'primary';
/** Background / foreground pairs for badges and banners (v2). */
export const toneColors: Record<Tone, { bg: string; fg: string }> = {
  neutral: { bg: colors.surfaceMuted, fg: colors.text },
  success: { bg: colors.secondarySoft, fg: colors.success },
  warning: { bg: colors.warningSoft, fg: '#8A6412' },
  error: { bg: colors.errorSoft, fg: '#A63A37' },
  info: { bg: colors.infoSoft, fg: colors.info },
  primary: { bg: colors.primarySoft, fg: colors.primary },
};

/** Status → tone. Keys match ReservationStatus and RescueOfferStatus (v2). */
export const reservationTone = {
  pending: 'warning', confirmed: 'info', completed: 'success', cancelled: 'neutral', no_show: 'error',
} as const satisfies Record<string, Tone>;
export const offerTone = {
  active: 'success', sold_out: 'primary', expired: 'neutral', closed: 'neutral', cancelled: 'error',
} as const satisfies Record<string, Tone>;

export const riskColor = (c: 'low' | 'medium' | 'high') =>
  c === 'high' ? colors.riskHigh : c === 'medium' ? colors.riskMedium : colors.riskLow;

export const theme = {
  colors, radius, borderRadius, spacing, typography, fontSize, fontWeight, shadow, shadows, buttonColors, toneColors,
  reservationTone, offerTone,
};
export type Theme = typeof theme;
