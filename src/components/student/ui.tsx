import { Icon } from './visual';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { createContext, useCallback, useState, type ReactNode } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { useAuth, useI18n } from '@/hooks';
import { colors as c, typography as font } from '@/theme';
import { Screen, Button } from '@/components/shared';
import type { HungerLevel, Result } from '@/types';
export const Limits = createContext({
  hunger: 'medium' as HungerLevel,
  wait: '30',
  setWait: (v: string) => {},
  setHunger: (v: HungerLevel) => {},
});
export function useStudent() {
  const i = useI18n(),
    auth = useAuth();
  const l = (tr: string, en: string) => (i.locale === 'tr' ? tr : en);
  const user = auth.session?.user;
  async function act<T>(call: Promise<Result<T>>, done: (data: T) => void) {
    try {
      const r = await call;
      if (r.ok) done(r.data);
      else Alert.alert(i.t(r.error));
    } catch {
      Alert.alert(l('Bağlantıyı kontrol et', 'Check your connection'));
    }
  }
  return { ...i, ...auth, l, user, id: user?.id ?? '', act };
}
export function useLoad<T>(
  fn: () => Promise<Result<T>>,
  deps: unknown[],
  refreshMs = 0,
) {
  const [data, set] = useState<T>(),
    [error, fail] = useState(''),
    [n, bump] = useState(0);
  const { l, t } = useStudent();
  useFocusEffect(
    useCallback(() => {
      let live = true;
      set(undefined);
      fail('');
      let timer: ReturnType<typeof setTimeout> | undefined;
      const load = async () => {
        try {
          const r = await fn();
          if (live) {
            if (r.ok) {
              set(r.data);
              fail('');
            } else fail(t(r.error));
          }
        } catch {
          if (live) fail(l('Bağlantı hatası', 'Connection error'));
        } finally {
          if (live && refreshMs) timer = setTimeout(load, refreshMs);
        }
      };
      void load();
      return () => {
        live = false;
        clearTimeout(timer);
      };
    }, [...deps, n, refreshMs]),
  );
  const reload = () => bump((x) => x + 1);
  return {
    data,
    reload,
    state: error ? (
      <Button title={error + ' ↻'} onPress={reload} />
    ) : data === undefined ? (
      <ActivityIndicator
        accessibilityLabel={l('Yükleniyor…', 'Loading…')}
        color={c.primary}
      />
    ) : Array.isArray(data) && !data.length ? (
      <Note>{l('Sonuç yok', 'No results')}</Note>
    ) : null,
  };
}
export function Page({
  title,
  children,
  back = false,
}: {
  title: string;
  children: ReactNode;
  back?: boolean;
}) {
  const { l } = useStudent();
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Screen style={{ paddingBottom: 60 }}>
        {back && (
          <Pressable
            onPress={() =>
              router.canGoBack() ? router.back() : router.navigate('/home')
            }
          >
            <Text style={font.subheading}>‹ {l('Geri', 'Back')}</Text>
          </Pressable>
        )}
        <Row>
          {title === 'ReBite' && <Icon name="sprout" size={32} />}
          <Text
            accessibilityRole="header"
            style={{
              ...font.title,
              flexShrink: 1,
              letterSpacing: -0.6,
              color: c.primary,
            }}
          >
            {title}
          </Text>
        </Row>
        {children}
      </Screen>
    </KeyboardAvoidingView>
  );
}
export function H({ children }: { children: ReactNode }) {
  return <Text style={font.heading}>{children}</Text>;
}
export function Note({ children }: { children: ReactNode }) {
  return <Text style={[font.caption, { lineHeight: 19 }]}>{children}</Text>;
}
export function Row({ children }: { children: ReactNode }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 8,
      }}
    >
      {children}
    </View>
  );
}
export function Chip({
  label,
  on,
  active = false,
}: {
  label: string;
  on: () => void;
  active?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={on}
      style={({ pressed }) => ({
        opacity: pressed ? 0.6 : 1,
        maxWidth: '100%',
        borderRadius: 24,
        paddingHorizontal: 10,
        paddingVertical: 12,
        backgroundColor: active ? c.primary : c.card,
        borderWidth: 1,
        borderColor: active ? c.primary : c.border,
      })}
    >
      <Text
        style={{
          textAlign: 'center',
          fontWeight: '600',
          color: active ? c.onPrimary : c.primary,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export function Field({
  label,
  value,
  set,
  num = false,
}: {
  label: string;
  value: string;
  set: (s: string) => void;
  num?: boolean;
}) {
  return (
    <View style={{ gap: 5 }}>
      <Note>{label}</Note>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize="none"
        keyboardType={num ? 'number-pad' : 'default'}
        value={value}
        onChangeText={(s) => set(num ? s.replace(/\D/g, '') : s)}
        style={{
          ...font.body,
          padding: 12,
          minHeight: 46,
          backgroundColor: c.card,
          borderRadius: 14,
          borderColor: c.border,
          borderWidth: 1,
        }}
      />
    </View>
  );
}
export function toggle<T>(a: T[], v: T) {
  return a.includes(v) ? a.filter((x) => x !== v) : [...a, v];
}
export function useLabels() {
  const { l } = useStudent();
  const names: Record<string, string> = {
    gluten: 'Glüten',
    milk: 'Süt',
    eggs: 'Yumurta',
    peanuts: 'Yer fıstığı',
    tree_nuts: 'Sert kabuklu yemiş',
    soy: 'Soya',
    sesame: 'Susam',
    fish: 'Balık',
    crustaceans: 'Kabuklular',
    molluscs: 'Yumuşakçalar',
    celery: 'Kereviz',
    mustard: 'Hardal',
    sulphites: 'Sülfit',
    lupin: 'Acı bakla',
    vegetarian: 'Vejetaryen',
    vegan: 'Vegan',
    halal: 'Helal',
    gluten_free: 'Glütensiz',
    lactose_free: 'Laktozsuz',
    reserved: 'Aktif',
    completed: 'Tamamlandı',
    cancelled: 'İptal edildi',
    no_show: 'Alınmadı',
    rescue_completed: 'Yemek kurtarma',
    small_portion_choice: 'Küçük porsiyon',
    reservation_completed: 'Rezervasyon',
    admin_adjustment: 'Puan düzeltmesi',
  };
  return (s: string) => l(names[s] ?? s, s.replace(/_/g, ' '));
}
