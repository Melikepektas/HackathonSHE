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
} as const;

export const radius = { sm: 8, md: 16, lg: 24, pill: 999 } as const;
export const borderRadius = radius.md;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const typography = {
  title: { fontSize: 28, fontWeight: '700' as const, color: colors.text },
  heading: { fontSize: 20, fontWeight: '700' as const, color: colors.text },
  subheading: { fontSize: 16, fontWeight: '600' as const, color: colors.text },
  body: { fontSize: 15, fontWeight: '400' as const, color: colors.text },
  caption: { fontSize: 13, fontWeight: '400' as const, color: colors.textMuted },
};

export const shadow = {
  shadowColor: '#000',
  shadowOpacity: 0.06,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 2,
};

export const riskColor = (c: 'low' | 'medium' | 'high') =>
  c === 'high' ? colors.riskHigh : c === 'medium' ? colors.riskMedium : colors.riskLow;

export const theme = { colors, radius, borderRadius, spacing, typography, shadow };
export type Theme = typeof theme;
