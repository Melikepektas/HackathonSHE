# ReBite

**Eat Smart. Waste Less.** ReBite is a mobile app for campus food: it helps students pick the right meal, and helps campus restaurants rescue food before it goes to waste. It works on any university campus.

Built with Expo (SDK 58) + Expo Router, React Native, TypeScript and Supabase. It runs in **Expo Go**, and the app is in English and Turkish.

> **Presenting?** See [DEMO.md](DEMO.md) for the 5-minute flow and known limitations.

## Quick start (demo mode, no backend needed)

```bash
npm install
npx expo start
```

Scan the QR code with the Camera app (iPhone) or Expo Go. Without Supabase keys the app runs in **demo mode**. It uses realistic sample data stored on the device, and a yellow banner on every screen marks it as demo data.

### Demo accounts (password for all: `demo1234`)

| Role | Email | Notes |
|---|---|---|
| Student | `deniz@demo.edu` | Vegetarian, allergic to peanuts and sesame, budget 250 |
| Student | `ece@demo.edu` | Vegan, soy allergy, budget 150 |
| Student | `mert@demo.edu` | Halal, budget 200 |
| Restaurant | `kitchen@demo.edu` | Campus Kitchen (Demo), approved |
| Restaurant | `newcafe@demo.edu` | Sunrise Café, **pending approval** |
| Admin | `admin@demo.edu` | Approves restaurants |

On the login screen you can also tap a demo account to sign in. Demo login is **not secure**. It is only for the jury demo.

## Live mode (Supabase)

1. Create a Supabase project.
2. Run every file in `supabase/migrations/` in filename order in the SQL editor (or `supabase db push`).
3. Optionally run the statements in `supabase/seed.sql` to restrict email domains and promote your first admin.
4. `cp .env.example .env` and fill in `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`. Use the **anon** key only. Never put the service-role key in the app.
5. Restart `npx expo start`.

Security is enforced in the database through Row Level Security. Roles cannot be self-escalated, restaurants start as pending, EcoPoints are written only by triggers (with duplicate protection), and health data can be read only by its owner.

## Checks

```bash
npm run typecheck
npm test
```

## Project layout

```
app/                 Expo Router screens (_layout, index, (auth), (student), (restaurant), (admin))
src/algorithms/      Recommendation, smart portion, waste risk, EcoPoints, impact, group matching
src/services/        Typed API contract + demo and Supabase implementations
src/types/           Shared domain types
src/data/            Demo seed data
src/theme/ src/i18n/ src/hooks/ src/components/shared/
supabase/            SQL migrations and seed notes
tests/               node --test suites
legacy-web/          Earlier React + Vite web prototype (kept for reference)
```

See **AGENTS.md** for team ownership and integration rules.
