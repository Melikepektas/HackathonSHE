/// <reference types="node" />
// Run: node --experimental-strip-types --test src/components/student/sport.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDemoApi, memoryStorage } from '../../services/demoApi.ts';
import type { StudentPreferences } from '../../types/index.ts';
import { buildWeek, mealTags, parseSettings, SPORTS, weekday } from './sport.ts';

const recs = async (patch: Partial<StudentPreferences> = {}) => {
  const api = createDemoApi(memoryStorage());
  await api.signIn('mert@demo.edu', 'demo1234');
  await api.updatePreferences('u-mert', { diets: ['none'], allergies: [], dailyBudget: 1000, ...patch });
  const now = new Date();
  now.setHours(12, 30, 0, 0);
  const r = await api.getRecommendations('u-mert', { hunger: 'medium', now });
  assert.ok(r.ok);
  return r.data.recommendations;
};

test('tags come from whole words', () => {
  assert.deepEqual(mealTags({ name: 'Chicken & Rice Plate', description: '' }), ['carb', 'protein']);
  assert.deepEqual(mealTags({ name: 'Fried eggplant', description: '' }), []);
  assert.deepEqual(mealTags({ name: 'Menemen', description: 'Eggs with tomato' }), ['protein', 'vegetable']);
  assert.deepEqual(mealTags({ name: 'Mercimek çorbası', description: 'Havuçlu' }), ['protein', 'vegetable']);
});

test('training days follow the sport, rest days are balanced', async () => {
  const list = await recs();
  for (const sport of SPORTS) {
    const week = buildWeek({ sport, days: [0, 2] }, list);
    assert.equal(week.length, 7);
    assert.deepEqual(week[1].meals.map((m) => m.slot), ['balanced']);
    assert.deepEqual(week[0].meals.map((m) => m.slot), sport === 'yoga' ? ['balanced'] : ['before', 'after']);
    for (const d of week) for (const m of d.meals) assert.ok(!['dessert', 'drink'].includes(m.pick?.menuItem.category ?? ''));
  }
  const gym = buildWeek({ sport: 'gym', days: [0] }, list)[0].meals;
  assert.ok(gym[0].pick && mealTags(gym[0].pick.menuItem).includes('carb'));
  assert.ok(gym[1].pick && mealTags(gym[1].pick.menuItem).includes('protein'));
  assert.notEqual(gym[0].pick?.menuItem.id, gym[1].pick?.menuItem.id);
});

test('the plan never suggests a meal with the student’s allergens', async () => {
  const list = await recs({ allergies: ['milk', 'gluten'], diets: ['vegan'] });
  for (const sport of SPORTS) {
    for (const d of buildWeek({ sport, days: [0, 1, 2, 3, 4, 5, 6] }, list)) {
      for (const { pick } of d.meals) {
        if (!pick) continue;
        assert.ok(pick.menuItem.allergens && !pick.menuItem.allergens.includes('milk') && !pick.menuItem.allergens.includes('gluten'));
        assert.ok(pick.menuItem.isVegan);
      }
    }
  }
  assert.ok(buildWeek({ sport: 'gym', days: [0] }, []).every((d) => d.meals.every((m) => m.pick === null)));
});

test('broken saved settings are ignored', () => {
  for (const bad of [null, '', '{', '{"sport":"chess","days":[]}', '{"sport":"gym"}']) assert.equal(parseSettings(bad), null);
  assert.deepEqual(parseSettings('{"sport":"gym","days":[1,9,"x"]}'), { sport: 'gym', days: [1] });
  assert.equal(weekday(new Date(2026, 11, 18)), 4);
});
