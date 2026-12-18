# ReBite: team rules for humans and AI agents

**Eat Smart. Waste Less.** A campus food app that works on any university campus. Never name a specific university.

Stack: Expo SDK 58 + Expo Router, React Native 0.88, TypeScript (strict), Supabase, Expo Go. UI strings in English and Turkish.

## Ownership

| Area | Owner | Branch |
|---|---|---|
| Root config (`package.json`, `app.json`, `tsconfig.json`, `.env.example`), `app/_layout.tsx`, `app/index.tsx`, `app/(auth)/`, `src/services/`, `src/algorithms/`, `src/types/`, `src/data/`, `src/theme/`, `src/i18n/`, `src/hooks/`, `src/components/shared/`, `supabase/`, `tests/`, `AGENTS.md` | Melike (core backend) | `feat/core-backend` |
| `app/(student)/`, `src/components/student/` | Berfin (student UI) | `feat/student-ui` |
| `app/(restaurant)/`, `app/(admin)/`, `src/components/restaurant/`, `src/components/admin/` | Zeynep (restaurant + admin UI) | `feat/business-admin` |

- Only edit files you own. Need a change in someone else's area? Ask them, or open a small PR and tag them.
- Need a new shared type, service method, string or dependency? Ask Melike, or open a small PR against the core files.
- No force pushes. Never delete someone else's work. Never commit `.env` or any key.
- Add dependencies only with `npx expo install <pkg>`, and only packages that run in **Expo Go** (no custom native code).

## How UI code talks to data

```ts
import { api } from '@/services';            // or a relative path: '../../src/services'
import type { MenuItem } from '@/types';
const res = await api.listRestaurants();
if (res.ok) use(res.data); else setError(t(res.error)); // errors are i18n keys
```

- **Always** go through `api` (`src/services/contracts.ts` lists every method). Never call Supabase directly from screens.
- `api.source` is `'demo'` or `'live'`. `<Screen>` already shows the demo banner.
- Hooks: `useAuth()` gives `session`, `restaurant`, `signIn`, `register`, `signOut`. `useApi(() => api.x(), [deps])` gives `{ data, error, loading, reload }`. `useI18n()` gives `t`, `reason`, `locale`, `setLocale`.
- Algorithm results carry `reasons: Reason[]`. Render them with `const { reason } = useI18n(); reason(r)`.
- Shared UI: `Screen`, `Card`, `Button`, `TextField`, `Badge`, `RiskBadge`, `LanguageToggle`, `RoleGate` from `src/components/shared`.
- Theme: `import { colors, spacing, radius, typography } from '@/theme'`. No hard-coded colors.
- Text: add keys to **both** `src/i18n/en.ts` and `src/i18n/tr.ts`. No hard-coded user-facing strings.

## Routing

- `app/index.tsx` sends users to their area by role: student → `/home`, restaurant → `/dashboard` (or `/pending` until approved), admin → `/admin-dashboard` (from `app/(admin)/(tabs)/admin-dashboard.tsx`; approvals stay at `/approvals`).
- Each role group's `_layout.tsx` wraps its content in `<RoleGate role="...">`. Keep that wrapper.
- Reservation and offer statuses: see `docs/integration-contract.md`. Never compare against the removed `'reserved'` status.
- Route groups don't add URL segments, so **file names must be unique across groups**. Use prefixes when in doubt, e.g. `(restaurant)/menu-manage.tsx` and not `(restaurant)/menu.tsx` if a student `menu.tsx` exists.

## Product rules (do not break)

- Allergies are a **hard filter**, not a ranking penalty. Unknown allergen info (`allergens === null`) is shown as unknown, never as "safe".
- Show the allergy disclaimer (`t('app.allergyDisclaimer')`) wherever meals are recommended.
- Health fields (height, weight, goal, activity) are private to the owner. Never show them to friends, groups or restaurants.
- Environmental numbers are **estimates**: always label them (`t('impact.estimateLabel')`).
- Admin is never selectable at registration. Restaurant accounts need admin approval.
- Demo data must always look like demo data (the banner, and "(Demo)" in names).
- No buttons that do nothing.

## Commands

```bash
npm install
npx expo start        # scan the QR code with Expo Go on iPhone
npm run typecheck     # tsc --noEmit
npm test              # algorithm + demo service tests (node --test)
```
