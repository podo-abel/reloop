# Reloop frontend

React + TypeScript + Tailwind CSS, built with Vite.

- `src/pages/`: one file per page (home, explore, sign in, sign up, cart, dashboards)
- `src/components/`: shared pieces (header, footer, product card, dashboard layout)
- `src/auth/`: who is signed in, and the page guard for roles
- `src/lib/`: the API client and small helpers
- `tailwind.config.js`: design tokens copied from the approved Stitch homepage

Start it with `npm run dev` (the Laravel backend must be running on port 8000). See `../README.md`.
