import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useAdminStrings } from '../../../src/components/admin/strings.ts';
import { Chips, Empty, ErrorNote, FormScreen, Header, LoadState, Row, SuccessNote } from '../../../src/components/restaurant/ui.tsx';
import { useSingleAction } from '../../../src/components/restaurant/useSingleAction.ts';
import { Button, Card, TextField } from '../../../src/components/shared/index.ts';
import { useApi } from '../../../src/hooks/useApi.ts';
import { interpolate, useI18n } from '../../../src/i18n/index.tsx';
import { api } from '../../../src/services/index.ts';
import { spacing, typography } from '../../../src/theme/index.ts';
import type { ApprovalStatus, Restaurant } from '../../../src/types/index.ts';

const STATUSES: ApprovalStatus[] = ['pending', 'approved', 'rejected'];

export default function AdminApprovals() {
  const strings = useAdminStrings();
  const s = strings.approvals;
  const { locale } = useI18n();
  const { data, error, reload } = useApi(() => api.listRestaurants({ includeUnapproved: true }), []);
  useFocusEffect(useCallback(() => void reload(), [reload]));
  const [status, setStatus] = useState<ApprovalStatus>('pending');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const { busy, run } = useSingleAction();
  const [done, setDone] = useState<string | null>(null);

  const decide = (r: Restaurant, next: ApprovalStatus) =>
    run(async () => {
      setBusyId(r.id);
      const res = await api.setRestaurantApproval(r.id, next); // the backend checks the admin role
      setFailure(res.ok ? null : res.error);
      setDone(res.ok ? interpolate(next === 'approved' ? s.approvedNote : s.rejectedNote, { name: r.name }) : null);
      await reload();
    });
  const ask = (r: Restaurant, next: 'approved' | 'rejected') => {
    const yes = next === 'approved';
    Alert.alert(yes ? s.approveTitle : s.rejectTitle, interpolate(yes ? s.approveBody : s.rejectBody, { name: r.name }), [
      { text: s.cancel, style: 'cancel' },
      { text: yes ? s.approve : s.reject, style: yes ? 'default' : 'destructive', onPress: () => void decide(r, next) },
    ]);
  };

  const q = query.trim().toLocaleLowerCase(locale);
  const shown = (data ?? []).filter((r) => r.approvalStatus === status && `${r.name} ${r.location}`.toLocaleLowerCase(locale).includes(q));
  return (
    <FormScreen inTabs>
      <Header title={s.title} />
      {!data ? <LoadState error={error} reload={reload} /> : (
        <>
          <Chips
            options={STATUSES.map((key) => ({ key, label: `${s[key]} (${data.filter((r) => r.approvalStatus === key).length})` }))}
            selected={[status]}
            onPress={setStatus}
          />
          <TextField label={s.search} value={query} onChangeText={setQuery} />
          <SuccessNote text={done} />
          <ErrorNote error={failure ?? error} />
          {shown.length === 0 ? <Empty text={s.empty} /> : null}
          {shown.map((r) => (
            <Card key={r.id}>
              <Text style={typography.subheading}>{r.name}</Text>
              {r.description ? <Text style={typography.body}>{r.description}</Text> : null}
              <Row label={s.location} value={r.location} />
              {r.phone ? <Row label={strings.approvals.phone} value={r.phone} /> : null}
              {r.contactEmail ? <Row label={strings.approvals.email} value={r.contactEmail} /> : null}
              <Row label={s.cuisine} value={r.cuisine} />
              <Row label={s.hours} value={`${r.openTime}–${r.closeTime}`} />
              <Row label={s.walk} value={interpolate(s.minutes, { count: r.walkMinutes })} />
              <Row label={s.wait} value={interpolate(s.minutes, { count: r.avgWaitMinutes })} />
              {r.approvalStatus !== 'approved' ? (
                <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                  <Button style={{ flex: 1 }} title={s.approve} onPress={() => ask(r, 'approved')} loading={busy && busyId === r.id} disabled={busy} />
                  {r.approvalStatus === 'pending' ? (
                    <Button style={{ flex: 1 }} title={s.reject} variant="danger" onPress={() => ask(r, 'rejected')} disabled={busy} />
                  ) : null}
                </View>
              ) : null}
            </Card>
          ))}
        </>
      )}
    </FormScreen>
  );
}
