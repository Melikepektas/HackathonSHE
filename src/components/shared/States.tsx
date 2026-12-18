import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../../i18n/index.tsx';
import { colors, spacing, typography } from '../../theme/index.ts';
import { AppIcon, type IconName, type ICONS } from './AppIcon.tsx';
import { Button } from './Button.tsx';

export function LoadingState({ label }: { label?: string }) {
  const { t } = useI18n();
  return (
    <View style={styles.box} accessibilityRole="progressbar" accessibilityLabel={label ?? t('app.loading')}>
      <ActivityIndicator color={colors.primary} size="large" />
      <Text style={typography.caption}>{label ?? t('app.loading')}</Text>
    </View>
  );
}

export function EmptyState({ title, message, icon = 'empty', actionLabel, onAction }: {
  title: string; message?: string; icon?: keyof typeof ICONS | IconName; actionLabel?: string; onAction?: () => void;
}) {
  return (
    <View style={styles.box}>
      <AppIcon name={icon} size={36} color={colors.secondary} />
      <Text style={[typography.subheading, styles.center]}>{title}</Text>
      {message ? <Text style={[typography.caption, styles.center]}>{message}</Text> : null}
      {actionLabel && onAction ? <Button title={actionLabel} variant="soft" onPress={onAction} /> : null}
    </View>
  );
}

/** `error` is an i18n key from the service layer (e.g. 'errors.network'). */
export function ErrorState({ error, onRetry }: { error: string; onRetry?: () => void }) {
  const { t } = useI18n();
  return (
    <View style={styles.box} accessibilityRole="alert">
      <AppIcon name={error === 'errors.network' ? 'offline' : 'error'} size={36} color={colors.error} />
      <Text style={[typography.body, styles.center]}>{t(error)}</Text>
      {onRetry ? <Button title={t('app.retry')} variant="soft" onPress={onRetry} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', gap: spacing.md, paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg },
  center: { textAlign: 'center' },
});
