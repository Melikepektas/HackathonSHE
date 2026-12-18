# ReBite integration contract (v3)

Everything goes through `import { api } from '../../src/services/index.ts'` (adjust the relative path, or use `@/services`). Types come from `src/types/index.ts`. Every method returns `Result<T>`, which is `{ ok: true, data }` or `{ ok: false, error }`, where `error` is an i18n key you render with `t(error)`. Demo and live modes share the same semantics.

## Breaking change: reservation status (P0)

`'reserved'` no longer exists. The new type is `ReservationStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show'`.

| Status | Meaning | Label key (`t('reservationStatus.x')`) EN / TR |
|---|---|---|
| `pending` | Student reserved it; the restaurant has not confirmed it | Awaiting Confirmation / Onay Bekliyor |
| `confirmed` | The restaurant accepted it; the student can collect | Ready for Pickup / Teslim Alınmayı Bekliyor |
| `completed` | Collected (terminal, awards EcoPoints once) | Completed / Tamamlandı |
| `cancelled` | Cancelled (terminal, stock restored once) | Cancelled / İptal Edildi |
| `no_show` | Confirmed but never collected (terminal, no restock) | No-show / Gelmedi |

- Allowed moves: `RESERVATION_TRANSITIONS` in `src/types` (pending→confirmed|cancelled, confirmed→completed|cancelled|no_show). Anything else fails with `errors.invalidTransition`.
- Helpers in `src/algorithms`: `canTransition(from, to)`, `isActiveReservation(status)` (pending or confirmed), and `ACTIVE_RESERVATION_STATUSES`.
- Restaurant: `api.setReservationStatus(id, 'confirmed' | 'completed' | 'cancelled' | 'no_show'): Result<Reservation>`. Repeating the same status is a no-op, so you never get double EcoPoints or double restock.
- Student: `api.cancelReservation(id): Result<Reservation>` works while the reservation is pending or confirmed.
- Stock is taken once, at `createReservation`. It is returned once, on cancel. Confirming does not touch stock.
- New fields on `Reservation`: `confirmedAt` and `cancelledAt` (`string | null`).
- **Zeynep:** replace `'reserved'` in `reservations-manage.tsx` (lines 13, 19 and 70), in `restaurant/logic.ts` (`pendingFor`, `summarize`) and in `restaurant/strings.ts`. Add a Confirm button for `pending`; show Complete and No-show for `confirmed`.
- **Berfin:** `bookings.tsx:45` should use `isActiveReservation(x.status)`. Show the label so students see the difference between "awaiting confirmation" and "ready for pickup".

## Rescue offers (P0, Zeynep)

`RescueOfferStatus = 'active' | 'sold_out' | 'expired' | 'closed' | 'cancelled'`. The status is computed by the service, so an active offer whose `pickupEnd` has passed comes back as `expired`. Only `active` offers accept reservations.

```ts
api.listRestaurantOffers(restaurantId: string, filter?: RescueOfferFilter): Promise<Result<RescueOffer[]>>
//   filter: 'all' (default) | 'active' | 'history' | 'expired' | 'closed' | 'sold_out' | 'cancelled'
api.updateRescueOffer(offerId: string, patch: UpdateRescueOfferInput): Promise<Result<RescueOffer>>
//   UpdateRescueOfferInput = { rescuePrice?, quantity?, pickupStart?, pickupEnd? }   (active offers only)
api.closeRescueOffer(offerId: string): Promise<Result<RescueOffer>>   // reservations are untouched
```

- `quantity` cannot go below the units already reserved (`errors.quantityBelowReserved`). `remaining` is recalculated.
- Editing a closed, expired or sold-out offer fails with `errors.offerNotEditable`.
- `useRestaurantData` can switch from `listRescueOffers()` to `listRestaurantOffers(restaurant.id)` to get history as well.
- Labels: `t('offerStatus.x')`.

## Portions (P0)

- `MenuItem.portions` now holds **active portions only**. Removed ones are in `MenuItem.inactivePortions?`, for management screens. `PortionOption.isActive: boolean`.
- `api.removePortion(menuItemId, size): Result<MenuItem>` and `api.setPortionActive(menuItemId, size, active): Result<MenuItem>`.
- `api.updateMenuItem(id, { portions })` replaces the selectable set. Sizes you leave out are soft-removed, not deleted.
- Reserving an inactive portion fails with `errors.portionUnavailable`. Old reservations stay valid.
- `api.deleteMenuItem(id)` is now a soft delete. The item disappears from menus, and its reservations and offer history stay.
- In `MenuItemInput.portions[]`, `isActive` is optional.

## Admin routing (P0)

Admins now land on `/admin-dashboard` (`HOME_ROUTE.admin`). This works once `feat/business-admin`, which adds `app/(admin)/(tabs)/admin-dashboard.tsx`, is in main. Approvals stay at `/approvals`. `RoleGate role="admin"` still blocks everyone else.

## Admin user list and student count (P1, Zeynep)

```ts
api.listUsers(query?: { role?: 'student' | 'restaurant' | 'admin' | 'all'; search?: string }): Promise<Result<AdminUserList>>
// AdminUserList = { users: AdminUserSummary[]; counts: AdminUserCounts }
// AdminUserSummary = { id, displayName, email, role, status: 'active'|'pending'|'rejected', registeredAt, restaurantId?, restaurantName?, reservationCount? }
// AdminUserCounts = { totalUsers, students, activeStudents, restaurants, pendingRestaurants, admins }
```

`counts` always cover every user, whatever the filter. **Dashboard fix:** use `counts.students` for "students" instead of `summary.studentIds.length`, and show `counts.activeStudents` as a separate "active students" stat. The method is admin only (`errors.forbidden` otherwise; in live mode the `admin_list_users` RPC checks `is_admin()`). It never returns passwords or health data.

## Leaderboard (Berfin)

```ts
api.getLeaderboard(userId, scope?: 'campus' | 'friends', limit = 20): Promise<Result<LeaderboardEntry[]>>
// LeaderboardEntry = { rank, userId, displayName, ecoPoints, rescuedMeals, isMe }
```

## Menu item waiting time (P1)

- `MenuItem.waitMinutes?: number | null`, in **minutes**, from 0 to 240. `null` means "use `Restaurant.avgWaitMinutes`".
- Show it with `effectiveWaitMinutes(item, restaurant)` from `src/algorithms`. Recommendations already use it.
- Set it through `addMenuItem` and `updateMenuItem`. A negative or out-of-range value fails with `errors.invalidWaitTime`.
- **Berfin:** `food.tsx` lines 111 and 214–216 use `restaurant.avgWaitMinutes`. Switch to `effectiveWaitMinutes(item, restaurant)`.

## Restaurant contact (P1)

- `Restaurant.phone?: string | null` and `Restaurant.contactEmail?: string | null` are the public business contacts. This is not the owner's login email.
- Owners set them with `api.updateRestaurant(id, { phone, contactEmail })` (errors: `errors.invalidPhone`, `auth.errors.invalidEmail`). Only the owner or an admin can update.
- Registration accepts them under `restaurant.phone` and `restaurant.contactEmail`.
- Students may show both on restaurant details. Nothing else about the owner is exposed.

## Database

Run `supabase/migrations/20261218100000_integration_fixes.sql` after the init migration. It is non-destructive: it adds columns, converts `reserved` rows to `pending`, adds triggers and RPCs, and changes the reservation foreign keys to `ON DELETE RESTRICT` so history can't be deleted.

## New i18n keys

`reservationStatus.*`, `offerStatus.*`, `accountStatus.*`, and `errors.invalidTransition`, `errors.offerNotEditable`, `errors.quantityBelowReserved`, `errors.invalidPickupWindow`, `errors.invalidPhone`, `errors.invalidWaitTime`.

## v3 additions (Phase 3), all backward compatible

### Analytics
```ts
api.getRestaurantAnalytics(restaurantId): Promise<Result<RestaurantAnalytics>>   // owner or admin
api.getCampusAnalytics(): Promise<Result<CampusAnalytics>>                         // admin only
// ActivityAnalytics: reservationsByStatus, totalReservations, rescuedMeals, estimatedFoodWasteAvoidedKg,
//   estimatedCo2AvoidedKg, moneySaved, rescueRevenue, ecoPointsAwarded, offersByStatus, topItems, completionRate, isEstimate
// CampusAnalytics adds users: AdminUserCounts and restaurants: { total, approved, pending, rejected }
```

### Group recommendations
Reasons now include `group.walkOk` or `group.walkTooFar`. Restaurants farther than a member's `maxWalkMinutes` rank lower.

### Theme (`src/theme`): new tokens, old ones unchanged
- Colors: `primaryPressed`, `primarySoft`, `secondarySoft`, `warningSoft`, `errorSoft`, `surfaceMuted`, `disabled`, `onDisabled`, `overlay`, `info`, `infoSoft`.
- `fontSize`, `fontWeight`, `shadows.{none,sm,md,lg}`, `buttonColors[variant]`, `toneColors[tone]`, `reservationTone` and `offerTone` (status → tone).
- Typography: `display`, `label`, `metric`.

### Shared components (`src/components/shared`)
| Component | Use |
|---|---|
| `AppIcon name="home"`, `ICONS`, `tabBarIcon('home')` | Feather line icons from `@expo/vector-icons` (included in Expo Go). Use these instead of emoji tab icons. |
| `LoadingState`, `EmptyState title icon actionLabel onAction`, `ErrorState error onRetry` | Loading, empty and error screens. `error` is the service's i18n key. |
| `StatusBadge reservation={status}` / `offer={status}` / `account={status}` | A translated, colour-coded chip. |
| `MetricCard label value unit icon estimate`, `MetricGrid` | KPI tiles. `estimate` adds the "Estimate" label. |
| `FoodImage uri category label height` | An image that falls back to an offline placeholder when it fails. No remote image is needed. |
| `Button variant="soft"`, plus an `icon` prop | New variant. Pressed and disabled colours now come from the theme. |
| `ConnectionError` | A retry screen, used by routing when a load fails. |

### Images
`MenuItem.imageUrl` (already existed) and the new `Restaurant.imageUrl` are both optional. The sample data ships **no photos**: `FoodImage` draws a tinted placeholder, so nothing implies a real restaurant meal.
