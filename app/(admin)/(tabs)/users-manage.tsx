import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text } from 'react-native';
import { useAdminStrings } from '../../../src/components/admin/strings.ts';
import { dateOnly } from '../../../src/components/restaurant/logic.ts';
import { Chips, Empty, ErrorNote, Header, LoadState, Row } from '../../../src/components/restaurant/ui.tsx';
import { Badge, Card, Screen, TextField } from '../../../src/components/shared/index.ts';
import { useApi } from '../../../src/hooks/useApi.ts';
import { interpolate, useI18n } from '../../../src/i18n/index.tsx';
import { api, ok } from '../../../src/services/index.ts';
import { typography } from '../../../src/theme/index.ts';
import type { Profile, Restaurant, Result, UserRole } from '../../../src/types/index.ts';

type Filter = 'all' | UserRole;
type Directory = { users: Profile[]; restaurants: Restaurant[] };
const FILTERS: Filter[] = ['all', 'student', 'restaurant', 'admin'];
const LIMIT = 50;

/** Read-only directory: the shared service has no account actions besides restaurant approval. */
export default function UsersManage() {
  const strings = useAdminStrings();
  const s = strings.users;
  const { t, locale } = useI18n();
  const { data, error, reload } = useApi<Directory>(async (): Promise<Result<Directory>> => {
    const [users, restaurants] = await Promise.all([api.listUsers(), api.listRestaurants({ includeUnapproved: true })]);
    if (!users.ok) return users;
    if (!restaurants.ok) return restaurants;
    return ok({ users: users.data, restaurants: restaurants.data });
  }, []);
  useFocusEffect(useCallback(() => void reload(), [reload]));
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');

  const roleName = (r: UserRole) => (r === 'student' ? t('auth.roleStudent') : r === 'restaurant' ? t('auth.roleRestaurant') : strings.settings.role);
  // Only restaurant accounts have a status in the shared data model.
  const status = (u: Profile) => {
    const r = data?.restaurants.find((x) => x.ownerId === u.id);
    return r ? strings.approvals[r.approvalStatus] : s.noRestaurant;
  };
  const q = query.trim().toLocaleLowerCase(locale);
  const shown = (data?.users ?? []).filter((u) => (filter === 'all' || u.role === filter) && `${u.fullName} ${u.email}`.toLocaleLowerCase(locale).includes(q));
  return (
    <Screen>
      <Header title={s.title} />
      {!data ? <LoadState error={error} reload={reload} /> : (
        <>
          <Chips
            options={FILTERS.map((key) => ({ key, label: `${s[key]} (${data.users.filter((u) => key === 'all' || u.role === key).length})` }))}
            selected={[filter]}
            onPress={setFilter}
          />
          <TextField label={s.search} value={query} onChangeText={setQuery} autoCapitalize="none" autoCorrect={false} />
          <ErrorNote error={error} />
          {shown.length === 0 ? <Empty text={s.empty} /> : null}
          {shown.slice(0, LIMIT).map((u) => (
            <Card key={u.id}>
              <Text style={typography.subheading}>{u.fullName}</Text>
              <Text style={typography.caption}>{u.email}</Text>
              <Badge label={roleName(u.role)} />
              {u.role === 'restaurant' ? <Row label={s.status} value={status(u)} /> : null}
              <Row label={s.joined} value={dateOnly(u.createdAt)} />
            </Card>
          ))}
          {shown.length > LIMIT ? <Text style={typography.caption}>{interpolate(s.more, { count: LIMIT })}</Text> : null}
        </>
      )}
    </Screen>
  );
}
