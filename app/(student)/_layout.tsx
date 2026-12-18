import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { RoleGate } from '@/components/shared';
import { colors } from '@/theme';
import { useStudent, Limits } from '@/components/student/ui';
import { useState } from 'react';
import type { HungerLevel } from '@/types';
export default function Layout() {
  const { l } = useStudent();
  const [hunger, setHunger] = useState<HungerLevel>('medium');
  const [wait, setWait] = useState('30');
  const tabs = [
    ['home', '⌂', l('Ana sayfa', 'Home')],
    ['explore', '◎', l('Keşfet', 'Explore')],
    ['rescue', '♻', l('Kurtar', 'Rescue')],
    ['social', '☏', l('Sosyal', 'Social')],
    ['profile', '◉', l('Profil', 'Profile')],
  ];
  return (
    <RoleGate role="student">
      <Limits.Provider value={{ hunger, setHunger, wait, setWait }}>
        <Tabs
          backBehavior="history"
          screenOptions={{
            headerShown: false,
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
                tabBarIcon: ({ color }) => (
                  <Text style={{ color, fontSize: 23 }}>{icon}</Text>
                ),
              }}
            />
          ))}
          {['smart', 'bookings', 'preferences', 'impact'].map((name) => (
            <Tabs.Screen key={name} name={name} options={{ href: null }} />
          ))}
        </Tabs>
      </Limits.Provider>
    </RoleGate>
  );
}
