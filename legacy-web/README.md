# GreenBite

Sustainable campus food recommendation platform for university students and campus restaurants.

> Connect the right food with the right students before it becomes waste.

## Tech stack

- React + Vite (JavaScript)
- Tailwind CSS v4 (design tokens in `src/index.css`)
- React Router
- Lucide icons
- Supabase (planned; not connected yet)

## Run locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints (default http://localhost:5173).

## Project structure

```
src/
  components/
    illustrations/  SVG illustrations
    layout/         Page layouts (public header/footer, auth split screen)
    ui/             Reusable UI parts (Button, Logo, TextField, Notice)
  constants/        App-wide constants (account roles and routes)
  pages/            Route screens (Welcome, auth/*, 404)
  utils/            Helpers (form validation)
```

## Status

Prototype. Authentication is not connected yet; the app uses sample data only.
