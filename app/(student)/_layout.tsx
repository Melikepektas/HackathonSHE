import { Icon } from '@/components/student/visual';
import { useWindowDimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';
import { Alert } from 'react-native';
import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { RoleGate } from '@/components/shared';
import { colors } from '@/theme';
import { useStudent, Limits } from '@/components/student/ui';
import { useState } from 'react';
import type { HungerLevel } from '@/types';
export default function Layout() {
  const { l, id } = useStudent();
  const [hunger, setHunger] = useState<HungerLevel>('medium');
  const [wait, setWait] = useState('30');
  const [loaded, setLoaded] = useState('');
  const key = 'rebite.student.limits.' + id;
  useEffect(() => {
    if (!id) return;
    let live = true;
    setHunger('medium');
    setWait('30');
    AsyncStorage.getItem(key)
      .then((raw) => {
        if (!live || !raw) return;
        const data = JSON.parse(raw);
        if (['low', 'medium', 'high'].includes(data.hunger))
          setHunger(data.hunger);
        if (typeof data.wait === 'string' && /^\d+$/.test(data.wait))
          setWait(data.wait);
      })
      .catch(() => {
        if (live)
          Alert.alert(l('Tercihler okunamadı', 'Could not load preferences'));
      })
      .finally(() => {
        if (live) setLoaded(key);
      });
    return () => {
      live = false;
    };
  }, [key]);
  async function saveLimits(value: string) {
    setWait(value);
    try {
      await AsyncStorage.setItem(key, JSON.stringify({ wait: value, hunger }));
    } catch {
      Alert.alert(
        l(
          'Bekleme ve açlık tercihleri cihaza kaydedilemedi.',
          'Wait and hunger settings could not be saved on this device.',
        ),
      );
    }
  }
  const { width } = useWindowDimensions();
  const tabs = [
    ['home', 'house', l(width < 350 ? 'Ana' : 'Ana sayfa', 'Home')],
    ['explore', 'compass', l('Keşfet', 'Explore')],
    ['rescue', 'leaf', l('Kurtar', 'Rescue')],
    ['social', 'users', l('Sosyal', 'Social')],
    ['profile', 'user-round', l('Profil', 'Profile')],
  ] as const;
  return (
    <RoleGate role="student">
      {loaded === key ? (
        <Limits.Provider
          value={{ hunger, setHunger, wait, setWait: saveLimits }}
        >
          <Tabs
            backBehavior="history"
            screenOptions={{
              headerShown: false,
              tabBarLabelPosition: 'below-icon',
              tabBarLabelStyle: {
                fontSize: width < 350 ? 10 : 11,
                fontWeight: '600',
              },
              tabBarHideOnKeyboard: true,
              tabBarAllowFontScaling: false,
              tabBarActiveTintColor: colors.primary,
              tabBarInactiveTintColor: colors.textMuted,
              tabBarStyle: { backgroundColor: colors.card },
            }}
          >
            {tabs.map(([name, icon, title]) => (
              <Tabs.Screen
                key={name}
                name={name}
                options={{
                  title,
                  tabBarIcon: ({ focused }) => (
                    <Icon
                      name={icon}
                      color={focused ? colors.primary : colors.textMuted}
                      size={focused ? 24 : 22}
                    />
                  ),
                }}
              />
            ))}
            {['smart', 'bookings', 'preferences', 'impact'].map((name) => (
              <Tabs.Screen key={name} name={name} options={{ href: null }} />
            ))}
          </Tabs>
        </Limits.Provider>
      ) : (
        <Text>{l('Yükleniyor…', 'Loading…')}</Text>
      )}
    </RoleGate>
  );
}
