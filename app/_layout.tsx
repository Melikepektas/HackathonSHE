import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Alert, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../src/hooks/useAuth.tsx';
import { I18nProvider } from '../src/i18n/index.tsx';
import { colors } from '../src/theme/index.ts';
import { webAlert } from '../src/webAlert.ts';

const isWeb = Platform.OS === 'web';
if (isWeb) Alert.alert = webAlert as typeof Alert.alert;

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <I18nProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          {/* In a browser the app keeps a phone-like width. */}
          <View style={isWeb ? { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center' } : { flex: 1 }}>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
          </View>
        </AuthProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}
