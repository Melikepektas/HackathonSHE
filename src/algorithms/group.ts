import type {
  GroupRestaurantRecommendation,
  GroupVote,
  MenuItem,
  Reason,
  Restaurant,
  StudentPreferences,
  VoteTally,
} from '../types/index.ts';
import { checkItemSafety } from './recommendation.ts';

/**
 * Group Recommendation: a restaurant is good for the group when every member
 * has at least one SAFE (allergy + diet) item within THEIR budget.
 * Score = 70% coverage + 20% favourite-category matches + 10% proximity.
 */
export function recommendRestaurantsForGroup(params: {
  members: StudentPreferences[];
  restaurants: Restaurant[];
  menuItems: MenuItem[];
}): GroupRestaurantRecommendation[] {
  const { members, restaurants, menuItems } = params;
  if (members.length === 0) return [];
  const out: GroupRestaurantRecommendation[] = [];

  for (const r of restaurants) {
    if (r.approvalStatus !== 'approved') continue;
    const items = menuItems.filter((m) => m.restaurantId === r.id && m.isAvailable && m.inventory > 0);
    if (items.length === 0) continue;

    const satisfied: string[] = [];
    let favMatches = 0;
    for (const m of members) {
      const ok = items.filter(
        (i) => checkItemSafety(i, m).safe && Math.min(...i.portions.filter((p) => p.isActive !== false).map((p) => p.price)) <= m.dailyBudget,
      );
      if (ok.length > 0) {
        satisfied.push(m.userId);
        if (ok.some((i) => m.favoriteCategories.includes(i.category))) favMatches++;
      }
    }
    const coverage = satisfied.length / members.length;
    // Walking distance: everyone's limit counts; the strictest member decides.
    const maxWalk = Math.min(...members.map((m) => m.maxWalkMinutes));
    const proximity = Math.max(0, 1 - r.walkMinutes / Math.max(maxWalk, 1));
    const tooFar = members.filter((m) => r.walkMinutes > m.maxWalkMinutes).length;
    const walkPenalty = 0.15 * (tooFar / members.length);
    const score = Math.max(0, Math.round(100 * (0.7 * coverage + 0.2 * (favMatches / members.length) + 0.1 * proximity - walkPenalty)));

    const reasons: Reason[] = [{ key: 'group.coverage', params: { count: satisfied.length, total: members.length } }];
    if (favMatches > 0) reasons.push({ key: 'group.favorites', params: { count: favMatches } });
    if (coverage < 1) reasons.push({ key: 'group.notEveryone' });
    if (tooFar === 0) reasons.push({ key: 'group.walkOk', params: { minutes: r.walkMinutes } });
    else reasons.push({ key: 'group.walkTooFar', params: { minutes: r.walkMinutes, count: tooFar } });

    out.push({ restaurant: r, score, satisfiedMemberIds: satisfied, reasons });
  }
  return out.sort((a, b) => b.score - a.score || a.restaurant.name.localeCompare(b.restaurant.name));
}

/** One vote per user per group: the latest vote wins. Sorted by votes desc. */
export function tallyVotes(votes: GroupVote[]): VoteTally[] {
  const latest = new Map<string, GroupVote>();
  for (const v of votes) {
    const prev = latest.get(v.userId);
    if (!prev || prev.createdAt <= v.createdAt) latest.set(v.userId, v);
  }
  const tally = new Map<string, VoteTally>();
  for (const v of latest.values()) {
    const t = tally.get(v.restaurantId) ?? { restaurantId: v.restaurantId, votes: 0, voterIds: [] };
    t.votes++;
    t.voterIds.push(v.userId);
    tally.set(v.restaurantId, t);
  }
  return [...tally.values()].sort((a, b) => b.votes - a.votes || a.restaurantId.localeCompare(b.restaurantId));
}
