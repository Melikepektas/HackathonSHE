/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  calculateImpact, calculateWasteRisk, checkItemSafety, ecoAwardsForReservation, filterNewAwards,
  isStrongPassword, isUniversityEmail, parseDomains, rankRescueOffers, recommendFood, recommendPortion,
  recommendRestaurantsForGroup, tallyVotes, canTransition, effectiveOfferStatus, matchesOfferFilter, effectiveWaitMinutes,
} from '../src/algorithms/index.ts';
import { createSeed } from '../src/data/seed.ts';
import type { Reservation, StudentPreferences } from '../src/types/index.ts';

// Fixed "now" at 18:00 local so restaurants are open and closing pressure is deterministic.
const NOW = new Date(); NOW.setHours(18, 0, 0, 0);
const db = createSeed(NOW);
const deniz = db.preferences.find((p) => p.userId === 'u-deniz')!; // vegetarian, peanuts + sesame

test('allergens are a hard exclusion, never just a penalty', () => {
  const res = recommendFood({ prefs: deniz, context: { hunger: 'medium', now: NOW }, restaurants: db.restaurants, menuItems: db.menuItems, rescueOffers: db.rescueOffers });
  const ids = res.recommendations.map((r) => r.menuItem.id);
  for (const r of res.recommendations) {
    assert.ok(!(r.menuItem.allergens ?? []).some((a) => deniz.allergies.includes(a)), `${r.menuItem.id} contains an allergen`);
    assert.equal(r.allergenInfoUnknown, false);
  }
  assert.ok(!ids.includes('m-quinoa-bowl'), 'sesame item excluded');
  assert.ok(!ids.includes('m-simit'), 'sesame simit excluded');
  assert.ok(res.excluded.some((e) => e.menuItemId === 'm-quinoa-bowl' && e.code === 'allergen'));
});

test('unknown allergen info is excluded for allergic users and flagged for others', () => {
  const unknown = db.menuItems.find((m) => m.id === 'm-daily-special')!;
  const s = checkItemSafety(unknown, deniz);
  assert.equal(s.safe, false);
  assert.equal(s.code, 'allergen_unknown');
  const noAllergy: StudentPreferences = { ...deniz, allergies: [], diets: ['none'] };
  const res = recommendFood({ prefs: noAllergy, context: { hunger: 'medium', now: NOW }, restaurants: db.restaurants, menuItems: db.menuItems });
  const rec = res.recommendations.find((r) => r.menuItem.id === 'm-daily-special');
  assert.ok(rec, 'included for users without allergies');
  assert.equal(rec!.allergenInfoUnknown, true);
  assert.ok(rec!.warnings.some((w) => w.key === 'warn.allergenUnknown'));
});

test('diet rules: vegetarian excludes meat, vegan excludes dairy, free-text allergies match ingredients', () => {
  const res = recommendFood({ prefs: deniz, context: { hunger: 'high', now: NOW }, restaurants: db.restaurants, menuItems: db.menuItems });
  assert.ok(!res.recommendations.some((r) => !r.menuItem.isVegetarian));
  const vegan = { allergies: [], diets: ['vegan' as const] };
  assert.equal(checkItemSafety(db.menuItems.find((m) => m.id === 'm-sutlac')!, vegan).safe, false);
  const other = { allergies: [], diets: ['none' as const], otherAllergies: ['chickpea'] };
  assert.equal(checkItemSafety(db.menuItems.find((m) => m.id === 'm-chickpea-stew')!, other).safe, false);
});

test('pending restaurants never appear in recommendations', () => {
  const res = recommendFood({ prefs: { ...deniz, allergies: [], diets: ['none'] }, context: { hunger: 'medium', now: NOW }, restaurants: db.restaurants, menuItems: db.menuItems });
  assert.ok(!res.recommendations.some((r) => r.restaurant.approvalStatus !== 'approved'));
});

test('recommendations are ranked, deterministic and explained', () => {
  const a = recommendFood({ prefs: deniz, context: { hunger: 'medium', now: NOW }, restaurants: db.restaurants, menuItems: db.menuItems, rescueOffers: db.rescueOffers });
  const b = recommendFood({ prefs: deniz, context: { hunger: 'medium', now: NOW }, restaurants: db.restaurants, menuItems: db.menuItems, rescueOffers: db.rescueOffers });
  assert.deepEqual(a.recommendations.map((r) => r.menuItem.id), b.recommendations.map((r) => r.menuItem.id));
  for (let i = 1; i < a.recommendations.length; i++) assert.ok(a.recommendations[i - 1].score >= a.recommendations[i].score);
  assert.ok(a.recommendations.every((r) => r.reasons.length > 0 && r.score >= 0 && r.score <= 100));
});

test('budget is respected', () => {
  const res = recommendFood({ prefs: { ...deniz, allergies: [], diets: ['none'] }, context: { hunger: 'high', budget: 60, now: NOW }, restaurants: db.restaurants, menuItems: db.menuItems });
  for (const r of res.recommendations) {
    const price = r.rescueOffer && r.rescueOffer.portionSize === r.portion.size ? r.rescueOffer.rescuePrice : r.portion.price;
    assert.ok(price <= 60, `${r.menuItem.id} costs ${price}`);
  }
});

test('waste risk score: bounds and categories', () => {
  const high = calculateWasteRisk({ remaining: 20, preparedToday: 20, minutesToClose: 10, pendingReservations: 0 });
  const low = calculateWasteRisk({ remaining: 2, preparedToday: 40, minutesToClose: 600, pendingReservations: 2 });
  assert.equal(high.category, 'high');
  assert.equal(low.category, 'low');
  assert.ok(high.score <= 100 && low.score >= 0);
  assert.equal(calculateWasteRisk({ remaining: 0, preparedToday: 10, minutesToClose: 5, pendingReservations: 0 }).score, 0);
  const mid = calculateWasteRisk({ remaining: 10, preparedToday: 20, minutesToClose: 120, pendingReservations: 3 });
  assert.equal(mid.category, 'medium');
});

test('rescue offers: high risk first and allergy-safe only', () => {
  const ranked = rankRescueOffers({ offers: db.rescueOffers, menuItems: db.menuItems, restaurants: db.restaurants, prefs: deniz, now: NOW });
  assert.ok(!ranked.some((r) => r.menuItem.id === 'm-quinoa-bowl'), 'sesame offer excluded for Deniz');
  const order = { high: 2, medium: 1, low: 0 };
  for (let i = 1; i < ranked.length; i++) assert.ok(order[ranked[i - 1].wasteRisk.category] >= order[ranked[i].wasteRisk.category]);
});

test('smart portion follows hunger and steps down for budget', () => {
  const pasta = db.menuItems.find((m) => m.id === 'm-veg-pasta')!;
  assert.equal(recommendPortion({ item: pasta, hunger: 'low' })!.size, 'small');
  assert.equal(recommendPortion({ item: pasta, hunger: 'high' })!.size, 'large');
  const capped = recommendPortion({ item: pasta, hunger: 'high', budget: 100 })!;
  assert.ok(capped.portion.price <= 100);
  assert.notEqual(capped.size, 'large');
  const soup = db.menuItems.find((m) => m.id === 'm-lentil-soup')!; // no large
  assert.equal(recommendPortion({ item: soup, hunger: 'high' })!.size, 'regular');
});

test('EcoPoints: only completed reservations, no duplicates', () => {
  const r: Reservation = { id: 'x', userId: 'u', restaurantId: 'r', menuItemId: 'm', rescueOfferId: 'o', portionSize: 'small', quantity: 1, unitPrice: 10, originalUnitPrice: 20, status: 'confirmed', pickupCode: 'RB', createdAt: '' };
  assert.deepEqual(ecoAwardsForReservation(r), []);
  const done = { ...r, status: 'completed' as const };
  const awards = ecoAwardsForReservation(done);
  assert.equal(awards.length, 2);
  const existing = awards.map((a, i) => ({ ...a, id: String(i), userId: 'u', createdAt: '' }));
  assert.deepEqual(filterNewAwards(ecoAwardsForReservation(done), existing, 'u'), []);
  assert.equal(filterNewAwards([...awards, ...awards], [], 'u').length, 2);
});

test('impact: estimates flagged, only rescue meals counted', () => {
  const s = calculateImpact({ userId: 'u-deniz', reservations: db.reservations, menuItems: db.menuItems, ecoTransactions: db.ecoTransactions });
  assert.equal(s.isEstimate, true);
  assert.equal(s.rescuedMeals, 1);
  assert.equal(s.estimatedFoodWasteAvoidedKg, 0.42);
  assert.equal(s.estimatedCo2AvoidedKg, 1.05);
  assert.equal(s.moneySaved, 55);
  assert.equal(s.ecoPoints, 28);
});

test('group recommendation honours every member restriction; votes one per user', () => {
  const members = db.preferences;
  const recs = recommendRestaurantsForGroup({ members, restaurants: db.restaurants, menuItems: db.menuItems });
  assert.ok(recs.length > 0);
  assert.ok(!recs.some((r) => r.restaurant.id === 'r-newcafe'));
  for (let i = 1; i < recs.length; i++) assert.ok(recs[i - 1].score >= recs[i].score);
  const tally = tallyVotes([
    { id: '1', groupId: 'g', userId: 'a', restaurantId: 'r1', createdAt: '2026-01-01T10:00:00Z' },
    { id: '2', groupId: 'g', userId: 'a', restaurantId: 'r2', createdAt: '2026-01-01T11:00:00Z' },
    { id: '3', groupId: 'g', userId: 'b', restaurantId: 'r2', createdAt: '2026-01-01T10:00:00Z' },
  ]);
  assert.deepEqual(tally.map((t) => [t.restaurantId, t.votes]), [['r2', 2]]);
});

test('university email and password validation', () => {
  const d = parseDomains(' Uni.edu , @campus.edu.tr ');
  assert.deepEqual(d, ['uni.edu', 'campus.edu.tr']);
  assert.ok(isUniversityEmail('a@uni.edu', d));
  assert.ok(isUniversityEmail('a@student.uni.edu', d));
  assert.ok(!isUniversityEmail('a@gmail.com', d));
  assert.ok(!isUniversityEmail('a@eviluni.edu', d));
  assert.ok(isUniversityEmail('a@gmail.com', []));
  assert.ok(isStrongPassword('demo1234'));
  assert.ok(!isStrongPassword('abcdefgh'));
  assert.ok(!isStrongPassword('a1'));
});

test('reservation transitions', () => {
  assert.ok(canTransition('pending', 'confirmed'));
  assert.ok(canTransition('pending', 'cancelled'));
  assert.ok(canTransition('confirmed', 'completed'));
  assert.ok(canTransition('confirmed', 'cancelled'));
  assert.ok(!canTransition('pending', 'completed'));
  assert.ok(!canTransition('completed', 'cancelled'));
  assert.ok(!canTransition('cancelled', 'confirmed'));
});

test('offer effective status and filters', () => {
  const o = db.rescueOffers[0];
  assert.equal(effectiveOfferStatus({ ...o, pickupEnd: new Date(Date.now() - 1000).toISOString() }), 'expired');
  assert.equal(effectiveOfferStatus({ ...o, remaining: 0 }), 'sold_out');
  assert.ok(matchesOfferFilter('closed', 'history'));
  assert.ok(!matchesOfferFilter('active', 'history'));
});

test('item waiting time overrides restaurant average; inactive portions never chosen', () => {
  const r = db.restaurants[0];
  assert.equal(effectiveWaitMinutes({ waitMinutes: 3 }, r), 3);
  assert.equal(effectiveWaitMinutes({ waitMinutes: null }, r), r.avgWaitMinutes);
  assert.equal(effectiveWaitMinutes({ waitMinutes: -5 }, r), r.avgWaitMinutes);
  const pasta = db.menuItems.find((m) => m.id === 'm-veg-pasta')!;
  const noLarge = { ...pasta, portions: pasta.portions.map((p) => (p.size === 'large' ? { ...p, isActive: false } : p)) };
  assert.notEqual(recommendPortion({ item: noLarge, hunger: 'high' })!.size, 'large');
});
