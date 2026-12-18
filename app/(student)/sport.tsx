import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { api } from '@/services';
import { Card } from '@/components/shared';
import { colors as c, typography as f } from '@/theme';
import { Chip, H, Note, Page, Row, toggle, useLoad, useStudent } from '@/components/student/ui';
import { Meal } from '@/components/student/food';
import {
  buildWeek,
  parseSettings,
  SPORT_FOCUS,
  SPORTS,
  weekday,
  type Focus,
  type Slot,
  type Sport,
  type SportSettings,
} from '@/components/student/sport';

const NAMES: Record<Sport, [tr: string, en: string]> = {
  football: ['Futbol', 'Football'], basketball: ['Basketbol', 'Basketball'], gym: ['Fitness / ağırlık', 'Gym / weights'], running: ['Koşu', 'Running'],
  swimming: ['Yüzme', 'Swimming'], cycling: ['Bisiklet', 'Cycling'], tennis: ['Tenis', 'Tennis'], yoga: ['Yoga / pilates', 'Yoga / pilates'],
};
const DAYS: [string, string][] = [['Pzt', 'Mon'], ['Sal', 'Tue'], ['Çar', 'Wed'], ['Per', 'Thu'], ['Cum', 'Fri'], ['Cmt', 'Sat'], ['Paz', 'Sun']];
const SLOTS: Record<Slot, [string, string]> = {
  before: ['Antrenmandan önce', 'Before training'], after: ['Antrenmandan sonra', 'After training'], balanced: ['Dengeli öğün', 'Balanced meal'],
};
const ADVICE: Record<Focus, [string, string]> = {
  endurance: [
    'Uzun süreli sporlarda ana enerji kaynağı karbonhidrattır. Antrenmandan birkaç saat önce pilav, makarna veya bulgur gibi bir öğün, sonrasında karbonhidratla birlikte protein uygundur.',
    'Carbohydrate is the main fuel for endurance sports. Have a meal such as rice, pasta or bulgur a few hours before training, and carbohydrate with protein afterwards.',
  ],
  strength: [
    'Ağırlık çalışmasından sonra protein kasların onarımına yardım eder. Öncesinde enerji için karbonhidrat da içeren bir öğün uygundur.',
    'After weight training, protein helps muscles repair. Before it, a meal that also has carbohydrate gives you energy.',
  ],
  mixed: [
    'Koşu ve ani hareket içeren sporlarda öncesinde karbonhidrat, sonrasında proteinle birlikte karbonhidrat uygundur.',
    'For sports that mix running and short bursts, have carbohydrate before, and protein with carbohydrate afterwards.',
  ],
  light: [
    'Hafif tempolu çalışmalarda özel bir öğün gerekmez. Sebze ve protein içeren dengeli öğünler yeterlidir.',
    'Lighter sessions need no special meal. Balanced meals with vegetables and protein are enough.',
  ],
};

export default function SportPlan() {
  const { id, l, t } = useStudent();
  const key = 'rebite.student.sport.' + id;
  const [settings, setSettings] = useState<SportSettings | null>(null);
  // Midday, so restaurants that are closed right now still count for the week.
  const q = useLoad(async () => {
    const now = new Date();
    now.setHours(12, 30, 0, 0);
    const [prefs, recs] = await Promise.all([api.getPreferences(id), api.getRecommendations(id, { hunger: 'medium', now })]);
    if (!prefs.ok) return prefs;
    if (!recs.ok) return recs;
    // The shared budget check may use a rescue price; this plan shows regular prices, so compare those.
    return { ok: true as const, data: recs.data.recommendations.filter((r) => r.portion.price <= prefs.data.dailyBudget) };
  }, [id]);

  useEffect(() => {
    let live = true;
    setSettings(null);
    AsyncStorage.getItem(key)
      .then((raw) => { if (live) setSettings(parseSettings(raw)); })
      .catch(() => {});
    return () => { live = false; };
  }, [key]);

  const save = (next: SportSettings) => {
    setSettings(next);
    AsyncStorage.setItem(key, JSON.stringify(next)).catch(() =>
      Alert.alert(l('Spor seçimi bu cihaza kaydedilemedi.', 'Your sport could not be saved on this device.')),
    );
  };

  const week = useMemo(() => (settings && q.data ? buildWeek(settings, q.data) : null), [settings, q.data]);
  const today = weekday(new Date());

  return (
    <Page back title={l('Spor ve beslenme', 'Sport & nutrition')}>
      <Card>
        <H>{l('Hangi sporu yapıyorsun?', 'Which sport do you do?')}</H>
        <Row>
          {SPORTS.map((x) => (
            <Chip key={x} label={l(...NAMES[x])} active={settings?.sport === x} on={() => save({ sport: x, days: settings?.days ?? [0, 2, 4] })} />
          ))}
        </Row>
        {settings ? (
          <>
            <H>{l('Antrenman günlerin', 'Training days')}</H>
            <Row>
              {DAYS.map((d, i) => (
                <Chip key={d[1]} label={l(...d)} active={settings.days.includes(i)} on={() => save({ ...settings, days: toggle(settings.days, i) })} />
              ))}
            </Row>
            <Note>{l('Seçimin bu cihazda saklanır.', 'Your choice is saved on this device.')}</Note>
          </>
        ) : (
          <Note>{l('Sporunu seç, haftalık programını hazırlayalım.', 'Pick your sport to get a weekly plan.')}</Note>
        )}
      </Card>

      {settings ? (
        <>
          <Card>
            <Note>{l(...ADVICE[SPORT_FOCUS[settings.sport]])}</Note>
            <Note>{l('Gün boyunca su içmeyi unutma.', 'Remember to drink water during the day.')}</Note>
            <Note>
              {l(
                'Bu genel bilgidir, tıbbi veya diyetisyen önerisi değildir. Bir sağlık durumun varsa uzmana danış.',
                'This is general information, not medical or dietitian advice. If you have a health condition, ask a professional.',
              )}
            </Note>
          </Card>
          {q.state}
          {week ? (
            <>
              <H>{l('Bugün', 'Today')}</H>
              <Note>{t('app.allergyDisclaimer')}</Note>
              {week[today].meals.map(({ slot, pick }) => (
                <View key={slot} style={{ gap: 8 }}>
                  <Text style={{ ...f.subheading, color: c.primary }}>{l(...SLOTS[slot])}</Text>
                  {pick ? (
                    <Meal menuItem={pick.menuItem} restaurant={pick.restaurant} best={pick.portion.size} refresh={q.reload} />
                  ) : (
                    <Note>{l('Bugünkü menüde sana uygun bir yemek bulunamadı.', 'No suitable meal on today’s menu.')}</Note>
                  )}
                </View>
              ))}
              <H>{l('Haftalık program', 'Weekly plan')}</H>
              <Note>{l('Bugünün menüsüne, alerjilerine, beslenme tercihine ve bütçene göre hazırlandı.', 'Based on today’s menu, your allergies, diet and budget.')}</Note>
              {week.map((d) => (
                <Card key={d.day}>
                  <H>{`${l(...DAYS[d.day])} · ${d.training ? l('Antrenman', 'Training') : l('Dinlenme', 'Rest')}`}</H>
                  {d.meals.map(({ slot, pick }) => (
                    <View key={slot} style={{ gap: 2 }}>
                      <Note>{l(...SLOTS[slot])}</Note>
                      <Text style={f.body}>
                        {pick ? `${pick.menuItem.name} · ${pick.restaurant.name} · ${pick.portion.price}\u00A0₺` : l('Uygun yemek yok', 'No suitable meal')}
                      </Text>
                    </View>
                  ))}
                </Card>
              ))}
            </>
          ) : null}
        </>
      ) : null}
    </Page>
  );
}
