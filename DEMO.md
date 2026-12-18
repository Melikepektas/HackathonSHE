# ReBite: demo guide

**Ready mode: DEMO.** It runs on one device, with sample data stored on that device. **Live mode (Supabase) is not verified**: no project or credentials were available while building it.

## 1. Install and start (about 3 minutes)

```bash
git clone https://github.com/Melikepektas/HackathonSHE.git && cd HackathonSHE
npm install
npx expo start            # scan the QR code with the iPhone Camera, which opens Expo Go
```

With no `.env` file, the app starts in demo mode, and a yellow **DEMO DATA** bar shows on every screen. If you have a `.env` with Supabase keys but want the demo anyway, set `EXPO_PUBLIC_DEMO_MODE=true`.

## 2. Demo accounts (all passwords: `demo1234`)

You can also tap an account on the login screen.

| Role | Email | Use it to show |
|---|---|---|
| Student | `deniz@demo.edu` | Allergy-safe recommendations (peanut and sesame never appear), Impact, leaderboard |
| Student | `mert@demo.edu` | Rescue reservation flow |
| Restaurant | `kitchen@demo.edu` | Campus Kitchen (Demo): menu, waste risk, rescue offers, reservations |
| Restaurant | `newcafe@demo.edu` | A restaurant still waiting for approval |
| Admin | `admin@demo.edu` | Approvals, users, campus analytics |

## 3. Five-minute presentation flow

1. **Restaurant** (`kitchen@demo.edu`): open the menu and waste risk, then publish a rescue offer on a high-risk item.
2. **Student** (`mert@demo.edu`): open Rescue, pick the offer and a portion, then reserve. The status is **Awaiting Confirmation**.
3. **Restaurant**: in Reservations, **Confirm** it (the status becomes Ready for Pickup), then **Complete** it.
4. **Student**: the reservation is **Completed**, EcoPoints rise by 20 (once only), and Impact and the leaderboard update.
5. **Admin** (`admin@demo.edu`): the dashboard shows registered students and active students separately. Approve Sunrise Café, then open campus analytics.

Logging out and in as another role **keeps** the demo data. This is how the full flow runs on one phone.

## 4. Known limitations

- Demo data lives on **one device**. Two phones do **not** see each other's changes. Run the whole demo on one device.
- To start fresh, `api.resetDemoData()` restores the sample data, or you can reinstall Expo Go data.
- Environmental numbers (kg of food, CO₂e) are **estimates** from configurable factors in `src/algorithms/config.ts`.
- Allergen data comes from the restaurants. Items with unknown allergens are never shown as safe.
- Live mode has not been run against a real Supabase project.

## 5. Live mode (optional, not verified)

1. Create a Supabase project, then run every file in `supabase/migrations/` **in filename order**.
2. Copy `.env.example` to `.env`, and set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` (use the anon key only, **never** the service-role key).
3. Optionally set `EXPO_PUBLIC_UNIVERSITY_EMAIL_DOMAINS`.
4. Sign up in the app, then make that account the first admin with `supabase/seed.sql`.
5. Live mode does share data across devices, through Supabase.

## 6. Checks

```bash
npm run typecheck
npm test                 # 34 tests, including the 15-step flow at service level (tests/e2e.test.ts)
```
