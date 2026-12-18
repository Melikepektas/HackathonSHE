import { Progress } from '@/components/student/visual';
import { useState } from 'react';

import { api } from '@/services';
import { Card, Button, ToneBadge, EmptyState } from '@/components/shared';

import {
  Page,
  H,
  Note,
  Row,
  Chip,
  Field,
  useStudent,
  useLoad,
  toggle,
} from '@/components/student/ui';
export default function Social() {
  const { id, l, act } = useStudent(),
    [search, S] = useState(''),
    [members, M] = useState<string[]>([]),
    [name, N] = useState(''),
    [group, G] = useState('');
  const [creating, create] = useState(false);
  const friends = useLoad(() => api.listFriends(id), [id]),
    groups = useLoad(() => api.listGroups(id), [id]);
  return (
    <Page title={l('Birlikte ye', 'Eat together')}>
      <Row>
        <Chip
          label={l('Gruplar', 'Groups')}
          active={!creating}
          on={() => create(false)}
        />
        <Chip
          label={l('Arkadaşlar', 'Friends')}
          active={creating}
          on={() => create(true)}
        />
      </Row>
      {creating && (
        <>
          <Card>
            <Field
              label={l('Ad veya e-posta ile ara', 'Search by name or email')}
              value={search}
              set={S}
            />
            <Button
              disabled={!search.includes('@')}
              title={l('E-posta ile davet et', 'Invite by email')}
              onPress={() =>
                act(api.sendFriendRequest(id, search.trim()), () => {
                  S('');
                  friends.reload();
                })
              }
            />
          </Card>
          <H>{l('Arkadaşlar', 'Friends')}</H>
          {friends.state}
          <Note>
            {l(
              'Grubuna eklemek için arkadaşlarını seç.',
              'Select friends to add to your group.',
            )}
          </Note>
          {friends.data
            ?.filter(
              (x) =>
                x.status !== 'declined' &&
                (x.user.fullName + x.user.email)
                  .toLowerCase()
                  .includes(search.toLowerCase()),
            )
            .map((x) =>
              x.status === 'accepted' ? (
                <Chip
                  key={x.friendshipId}
                  active={members.includes(x.user.id)}
                  label={x.user.fullName}
                  on={() => M(toggle(members, x.user.id))}
                />
              ) : (
                <Card key={x.friendshipId}>
                  <Note>{x.user.fullName}</Note>
                  {x.direction === 'incoming' ? (
                    <Row>
                      {[true, false].map((v) => (
                        <Chip
                          key={String(v)}
                          label={
                            v ? l('Kabul', 'Accept') : l('Reddet', 'Decline')
                          }
                          on={() =>
                            act(
                              api.respondFriendRequest(x.friendshipId, v),
                              friends.reload,
                            )
                          }
                        />
                      ))}
                    </Row>
                  ) : (
                    <Note>{l('Bekliyor', 'Pending')}</Note>
                  )}
                </Card>
              ),
            )}
          <Card>
            <Field label={l('Grup adı', 'Group name')} value={name} set={N} />
            <Button
              title={
                l('Grup oluştur', 'Create group') + ' (' + members.length + ')'
              }
              disabled={!members.length || !name.trim()}
              onPress={() =>
                act(api.createGroup(id, name, members), (g) => {
                  M([]);
                  N('');
                  groups.reload();
                  G(g.id);
                  create(false);
                })
              }
            />
          </Card>
        </>
      )}
      {!creating && (
        <>
          <H>{l('Gruplarım', 'My groups')}</H>
          {groups.state}
          <Row>
            {groups.data?.map((x) => (
              <Chip
                key={x.id}
                label={x.name}
                active={group === x.id}
                on={() => G(x.id)}
              />
            ))}
          </Row>
          {!groups.data?.length && (
            <Chip
              label={l(
                'Arkadaş seç ve grup oluştur',
                'Choose friends and create group',
              )}
              on={() => create(true)}
            />
          )}
          {group && <Vote key={group} group={group} />}
        </>
      )}
    </Page>
  );
}
function Vote({ group }: { group: string }) {
  const { id, l, act, reason, t } = useStudent(),
    info = useLoad(() => api.getGroup(group), [group], 15000),
    places = useLoad(() => api.getGroupRecommendations(group), [group], 15000),
    [walk, W] = useState('');
  const visible = places.data?.filter(
    (x) => !walk || x.restaurant.walkMinutes <= Number(walk),
  );
  const d = info.data,
    winner = places.data?.find(
      (x) => x.restaurant.id === d?.group.decidedRestaurantId,
    );
  return (
    <>
      <H>{l('Oylama', 'Voting')}</H>
      {info.state}
      {d && (
        <Card>
          <Note>
            {l('Katılım', 'Participation')} · {d.votes.length} /{' '}
            {d.members.length}
          </Note>
          <Progress value={d.votes.length / Math.max(1, d.members.length)} />
        </Card>
      )}
      <Note>{d?.members.map((x) => x.fullName).join(' · ')}</Note>
      {winner && (
        <H>
          {l('Kazanan', 'Winner')} · {winner.restaurant.name}
        </H>
      )}
      <Field
        num
        label={l(
          'Ek filtre · En fazla yürüyüş (dk)',
          'Extra filter · Max walk (min)',
        )}
        value={walk}
        set={W}
      />
      <Note>{t('app.allergyDisclaimer')}</Note>
      {places.state}
      {!!places.data?.length && !visible?.length && (
        <EmptyState
          title={l(
            'Bu sürede restoran bulunamadı',
            'No restaurants within this walking time',
          )}
          actionLabel={l('Filtreyi kaldır', 'Clear filter')}
          onAction={() => W('')}
        />
      )}
      {visible?.map(({ restaurant: r, reasons }) => (
        <Card key={r.id}>
          <H>{r.name}</H>
          {reasons.map((x, i) =>
            x.key === 'group.walkOk' || x.key === 'group.walkTooFar' ? (
              <ToneBadge
                key={i}
                label={reason(x)}
                tone={x.key === 'group.walkOk' ? 'success' : 'warning'}
              />
            ) : (
              <Note key={i}>{reason(x)}</Note>
            ),
          )}
          <Progress
            value={
              (d?.tally.find((x) => x.restaurantId === r.id)?.votes ?? 0) /
              Math.max(1, d?.members.length ?? 1)
            }
          />
          <Button
            variant={
              d?.votes.some((x) => x.userId === id && x.restaurantId === r.id)
                ? 'primary'
                : 'ghost'
            }
            title={
              (d?.votes.some((x) => x.userId === id && x.restaurantId === r.id)
                ? '✓ '
                : '') +
              l('Oy ver', 'Vote') +
              ' · ' +
              (d?.tally.find((x) => x.restaurantId === r.id)?.votes ?? 0)
            }
            onPress={() => act(api.castVote(group, id, r.id), info.reload)}
          />
        </Card>
      ))}
      <Button
        variant="ghost"
        title={l('Oyları yenile', 'Refresh votes')}
        onPress={() => {
          info.reload();
          places.reload();
        }}
      />
    </>
  );
}
