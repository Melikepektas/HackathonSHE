import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useAdminStrings } from '../../../src/components/admin/strings.ts';
import { ActionButton, ActionRow, Chips, Empty, ErrorNote, FormScreen, Header, IconCircle, LoadState, Meta, Pill, Row, SuccessNote } from '../../../src/components/restaurant/ui.tsx';
import { useSingleAction } from '../../../src/components/restaurant/useSingleAction.ts';
import { Card, TextField } from '../../../src/components/shared/index.ts';
import { useApi } from '../../../src/hooks/useApi.ts';
import { interpolate, useI18n } from '../../../src/i18n/index.tsx';
import { api } from '../../../src/services/index.ts';
import { colors, spacing, typography } from '../../../src/theme/index.ts';
import type { ApprovalStatus, Restaurant } from '../../../src/types/index.ts';

const STATUSES: ApprovalStatus[] = ['pending', 'approved', 'rejected'];

const APPROVAL_COLOR: Record<ApprovalStatus, string> = { pending: colors.warning, approved: colors.success, rejected: colors.error };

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
          {shown.length === 0 ? <Empty icon="store" text={s.empty} /> : null}
          {shown.map((r) => (
            <Card key={r.id} style={{ gap: spacing.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                <IconCircle name="store" size={48} />
                <View style={{ flex: 1, gap: spacing.xs }}>
                  <Text style={typography.subheading}>{r.name}</Text>
                  <Pill label={s[r.approvalStatus]} color={APPROVAL_COLOR[r.approvalStatus]} />
                </View>
              </View>
              {r.description ? <Text style={typography.body}>{r.description}</Text> : null}
              <Row icon="pin" label={s.location} value={r.location} />
              {r.phone ? <Row icon="phone" label={s.phone} value={r.phone} /> : null}
              {r.contactEmail ? <Row icon="mail" label={s.email} value={r.contactEmail} /> : null}
              {!r.phone && !r.contactEmail ? <Meta icon="info" text={s.noContact} /> : null}
              <Row icon="menu" label={s.cuisine} value={r.cuisine || '–'} />
              <Row icon="clock" label={s.hours} value={`${r.openTime}–${r.closeTime}`} />
              {r.approvalStatus !== 'approved' ? (
                <ActionRow>
                  <ActionButton variant="primary" icon="check" title={s.approve} onPress={() => ask(r, 'approved')} loading={busy && busyId === r.id} disabled={busy} />
                  {r.approvalStatus === 'pending' ? <ActionButton variant="danger" icon="close" title={s.reject} onPress={() => ask(r, 'rejected')} disabled={busy} /> : null}
                </ActionRow>
              ) : null}
            </Card>
          ))}
        </>
      )}
    </FormScreen>
  );
}
