import { router } from 'expo-router';
import { Text } from 'react-native';
import { ProfileForm } from '../../src/components/restaurant/ProfileForm.tsx';
import { useRestaurantStrings } from '../../src/components/restaurant/strings.ts';
import { FormScreen, Header, Row, Section } from '../../src/components/restaurant/ui.tsx';
import { Button, Card, LanguageToggle } from '../../src/components/shared/index.ts';
import { useAuth } from '../../src/hooks/useAuth.tsx';
import { useI18n } from '../../src/i18n/index.tsx';
import { typography } from '../../src/theme/index.ts';

export default function RestaurantProfile() {
  const s = useRestaurantStrings();
  const { t } = useI18n();
  const { session, restaurant, signOut } = useAuth();
  return (
    <FormScreen>
      <Header back title={s.profile.title} />
      {restaurant ? (
        <>
          <Card><Row label={s.profile.status} value={s.profile[restaurant.approvalStatus]} /></Card>
          <ProfileForm restaurant={restaurant} />
        </>
      ) : null}
      <Section title={s.profile.settings}>
        <Card>
          <Text style={typography.body}>{session?.user.email}</Text>
          <Text style={typography.caption}>{t('app.language')}</Text>
          <LanguageToggle />
          <Button title={t('auth.logout')} variant="ghost" onPress={async () => { await signOut(); router.replace('/login'); }} />
        </Card>
      </Section>
    </FormScreen>
  );
}
