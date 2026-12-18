import { useState } from 'react';
import { Icon, Progress } from '@/components/student/visual';
import { Chip, Row } from '@/components/student/ui';
import { Text, View } from 'react-native';

import { api } from '@/services';
import { Card, MetricCard, MetricGrid } from '@/components/shared';
import { colors as c, typography as f } from '@/theme';
import {
  Page,
  H,
  Note,
  useStudent,
  useLoad,
  useLabels,
} from '@/components/student/ui';
export default function Impact() {
  const { id, t, l, locale } = useStudent(),
    label = useLabels(),
    q = useLoad(() => api.getImpact(id), [id], 30000),
    a = q.data,
    tx = useLoad(() => api.listEcoTransactions(id), [id], 30000);
  const [scope, select] = useState<'campus' | 'friends'>('campus');
  const board = useLoad(
    () => api.getLeaderboard(id, scope, 100),
    [id, scope],
    30000,
  );
  return (
    <Page back title={l('Etkim', 'My impact')}>
      {q.state}
      {a && (
        <>
          <Card style={{ backgroundColor: c.primary, padding: 22 }}>
            <Icon name="coins" size={30} color={c.secondary} />
            <Text style={{ ...f.title, color: c.onPrimary }}>
              {a.ecoPoints} EcoPoints
            </Text>
            <Text style={{ ...f.body, color: c.onPrimary }}>
              {t('impact.rescuedMeals')} · {a.rescuedMeals}
            </Text>
          </Card>
          <MetricGrid>
            <MetricCard
              icon="food"
              value={a.rescuedMeals}
              label={t('impact.rescuedMeals')}
            />
            <MetricCard
              icon="credit-card"
              value={a.moneySaved}
              unit="₺"
              label={t('impact.moneySaved')}
            />
            <MetricCard
              icon="feather"
              value={a.estimatedFoodWasteAvoidedKg}
              unit="kg"
              estimate
              label={l('Önlenen israf', 'Waste avoided')}
            />
            <MetricCard
              icon="cloud"
              value={a.estimatedCo2AvoidedKg}
              unit="kg"
              estimate
              label={l('Önlenen CO₂e', 'CO₂e avoided')}
            />
          </MetricGrid>
          <Note>
            {t('impact.estimateLabel')} · {t('impact.estimateNote')}
          </Note>
          <Card>
            <H>{l('Örnek ödüller', 'Sample rewards')}</H>
            {[100, 250].map((x, j) => (
              <View key={x} style={{ gap: 6 }}>
                <Note>
                  {j ? l('Bez çanta', 'Tote bag') : l('Kahve', 'Coffee')} · {x}{' '}
                  EcoPoints
                </Note>
                <Progress value={a.ecoPoints / x} />
              </View>
            ))}
          </Card>
        </>
      )}
      <Card>
        <Row>
          <Icon name="trophy" />
          <H>{l('Puan sıralaması', 'Leaderboard')}</H>
        </Row>
        <Row>
          {(['campus', 'friends'] as const).map((v) => (
            <Chip
              key={v}
              label={v === 'campus' ? 'Campus' : l('Arkadaşlar', 'Friends')}
              active={scope === v}
              on={() => select(v)}
            />
          ))}
        </Row>
        {board.state}
        {board.data
          ?.filter((x) => x.rank <= 3 || x.isMe)
          .map((x) => (
            <View
              key={x.userId}
              style={{
                flexDirection: 'row',
                gap: 8,
                alignItems: 'center',
                borderRadius: 14,
                padding: 10,
                backgroundColor: x.isMe ? c.primary : c.background,
              }}
            >
              <Text
                style={{
                  ...f.subheading,
                  color: x.isMe ? c.onPrimary : c.primary,
                }}
              >
                #{x.rank}
              </Text>
              <Text style={{ flex: 1, color: x.isMe ? c.onPrimary : c.text }}>
                {x.displayName}
                {x.isMe ? l(' (Sen)', ' (You)') : ''}
              </Text>
              <Text
                style={{
                  fontWeight: '700',
                  color: x.isMe ? c.onPrimary : c.primary,
                }}
              >
                {x.ecoPoints}
              </Text>
            </View>
          ))}
        {!!board.data?.length && !board.data.some((x) => x.isMe) && (
          <Note>
            {l(
              'Sıran dönen listede yok.',
              'Your rank is outside the returned list.',
            )}
          </Note>
        )}
      </Card>
      <H>{l('Puan geçmişi', 'Points history')}</H>
      {tx.state}
      {tx.data?.map((x) => (
        <Card key={x.id}>
          <H>
            {x.points > 0 ? '+' : ''}
            {x.points} · {label(x.reason)}
          </H>
          <Note>{new Date(x.createdAt).toLocaleDateString(locale)}</Note>
        </Card>
      ))}
    </Page>
  );
}
