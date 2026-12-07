# Barberly

A barber discovery & booking single-page app — landing page, role-tabbed
sign up / sign in (Customer or Barber), and a signed-in barbers page.

Built as a plain **Vite + React** SPA with client-side routing
(`react-router-dom`) and Supabase auth, deployed as a static site on Vercel.

## Stack

- Vite + `@vitejs/plugin-react`
- React 19 + `react-router-dom`
- Tailwind CSS v4 (`@tailwindcss/vite`) + shadcn/ui components
- Supabase (`@supabase/supabase-js`) for auth
- TanStack Query for client data/cache

## Routes

| Path       | Page                               |
| ---------- | ---------------------------------- |
| `/`        | Landing page                       |
| `/login`   | Sign in / sign up (role tabs)      |
| `/barbers` | Signed-in home (auth-gated)        |

Sign-in redirects to `/barbers`; Sign Out returns to `/login`. Unknown paths
render a 404 page. `/barbers` is gated client-side and redirects to `/login`
when signed out.

## Development

Requires Node.js and npm.

```sh
git clone https://github.com/waynekuo-dev/pixel-perfect-replica.git
cd pixel-perfect-replica
npm install
npm run dev
```

Other scripts:

```sh
npm run build     # production build -> dist/
npm run preview   # preview the production build locally
npm test          # run the routing tests (vitest)
```

## Environment

Client config is read from `VITE_`-prefixed variables (see `.env`):

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

## Deployment (Vercel)

Static SPA. `vercel.json` rewrites every path to `/index.html` so client-side
deep links (`/login`, `/barbers`) resolve instead of 404-ing:

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

Build command `npm run build`, output directory `dist/`.
