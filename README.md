# Wishly — wishlists with secret gift reservations

[![CI](https://github.com/korfantiJulia/Wishly/actions/workflows/ci.yml/badge.svg)](https://github.com/korfantiJulia/Wishly/actions/workflows/ci.yml)

Create a wishlist for any occasion, add gifts by pasting a link from any shop,
and share one link with friends. Friends **secretly reserve** gifts: other
guests see that a gift is taken, the owner doesn't — so the surprise survives.

> **Live demo: [wishly-rosy.vercel.app](https://wishly-rosy.vercel.app)** (press
> _Try the demo_, no sign-up needed) · Built with Next.js 16 (App Router), React 19,
> Prisma 7, PostgreSQL and Auth.js.

| Owner's list                                   | What a guest sees                              |
| ---------------------------------------------- | ---------------------------------------------- |
| ![Owner view](docs/screenshots/owner-list.png) | ![Guest view](docs/screenshots/guest-view.png) |
| **Secret Santa after the draw**                | **Mobile**                                     |
| ![Secret Santa](docs/screenshots/santa.png)    | ![Mobile](docs/screenshots/mobile.png)         |

## Features

- **Wishlists and gifts** — create, edit, delete; priority, price, notes.
- **Add a gift by link** — the server downloads the shop page and reads
  Open Graph, JSON-LD and microdata to fill in title, image and price.
  Shops that block automated requests (Amazon) get the name from the link
  right away, and an optional headless-browser worker fills in the rest.
- **"Add to Wishly" button** (bookmarklet, `/bookmarklet`) — for shops that
  block servers altogether (Amazon, Sephora). It runs in the user's own
  browser on the product page, sends only meta tags, the JSON-LD product and
  a few known elements to `/add` in the URL fragment, and the same parser
  fills in the form there. No request to the shop is made by our server.
- **Share link** `/s/[shareId]` — works without an account.
- **Secret reservations** — guests reserve with their name and can cancel
  later; the owner never receives reservation data.
- **Race-safe** — two guests reserving the same gift at once: exactly one wins.
- **Secret Santa** — invite people with a link, set a budget, date and
  exclusions (e.g. couples), draw names. Each participant sees only whom they
  give to and gets their recipient's wishlist to reserve a gift secretly.
- **Link previews** in messengers — `generateMetadata` + a generated Open Graph
  image (with Cyrillic support).
- **Try the demo** — one click creates a temporary account with sample lists,
  a reserved gift and a drawn Secret Santa game; it's deleted after 24 hours.
- **Privacy and account deletion** — `/privacy` explains what is stored;
  `/account` deletes the account with all its data, and its sessions stop
  working at once on every device.
- **Sign in with Google** (Auth.js), plus a passwordless dev login for local
  development and tests.

## Tech stack

| Concern         | Choice                                                      |
| --------------- | ----------------------------------------------------------- |
| Framework       | Next.js 16 App Router, React 19, TypeScript, Cache Components |
| Styling         | Tailwind CSS 4                                              |
| Forms           | react-hook-form + zod (one schema for client and server)    |
| Database        | PostgreSQL (Docker locally, Neon in production) + Prisma 7  |
| Auth            | Auth.js v5 with the Prisma adapter, JWT sessions            |
| Tests           | Vitest (unit), Playwright (e2e, desktop + mobile)           |

## Key decisions and trade-offs

**Hiding reservations on the server, not in the UI.** Hiding a badge with CSS
would still send the data to the browser (visible in DevTools). The owner's
query doesn't select reservations at all, and the result is shaped again by a
pure, unit-tested function (`src/lib/reservations/view.ts`). Other guests only
learn "taken", never by whom, and the guest token never leaves the server.
An e2e test asserts that the owner's HTML contains no trace of a reservation.

**Reservations in their own table with `itemId @unique`.** Instead of
"check if free, then update" (two guests can both pass the check), the action
simply inserts and lets the database's unique index pick the winner; the
loser gets a friendly message (`P2002` → "Someone has just reserved this gift").
A separate table also keeps the owner's queries away from reservation data.

**Guests without accounts.** A random token in an `httpOnly` cookie remembers
which reservations a browser made, so a guest can cancel only their own.

**Server Actions validate everything again.** They are public HTTP endpoints,
so every action re-parses input with the same zod schema the form used, and
ownership is part of each query (`where: { id, ownerId }`).
`proxy.ts` only does an optimistic redirect; real checks live next to the data.

**Fetching user-supplied URLs (SSRF).** The link preview runs on our server,
so every hop (including redirects) must resolve to a public IP — no
`localhost`, private ranges or the cloud metadata endpoint. Requests have a
timeout and a size limit. Known gap: DNS could change between the check and
the request (DNS rebinding); pinning the resolved IP would close it.

**Headless-browser fallback for blocked shops.** Some shops (Amazon) answer a
plain `fetch()` with a captcha page. The form then fills in the name from the
URL slug at once and enqueues a job (pg-boss on the same Postgres). A separate
worker process (`npm run worker:preview`) opens the page in headless Chromium
and stores the parsed result on the job, while the form polls for it and only
fills fields the user hasn't edited. Why this shape:
- Chromium stays out of the Next.js process: it is heavy, can hang, and
  doesn't run on serverless hosting. The site keeps working without it.
- Kept cheap: one shared browser, 2 pages at a time, JavaScript off, only the
  main HTML document is downloaded (images, CSS, scripts, iframes are aborted),
  results cached for an hour, at most 3 queued jobs per user.
- Off by default (`BROWSER_PREVIEW_ENABLED`). It worked against Amazon from a
  home connection; datacenter IPs and frequent requests are likely to get a
  captcha again, and scraping may go against a shop's terms.
- SSRF: the start URL, every request let through and the final URL are
  checked, but Chromium follows redirects and resolves DNS on its own, so the
  worker must run in a network without access to internal services.

**Secret Santa: the secret lives on the server.** A participant's query only
selects their own recipient; other assignments are never read, so they can't
leak into the page or the RSC payload, not even for the organizer. The draw is
a pure, unit-tested function (randomized backtracking that respects
exclusions in both directions). Joining, leaving, exclusions and the draw run
in transactions that lock the game row (`SELECT … FOR UPDATE`), so nobody can
join halfway through a draw and end up without a pair.

**Images from arbitrary shops are not optimized.** Routing them through
`next/image` optimization would turn the app into an open image proxy, so only
trusted hosts are listed in `remotePatterns`; the rest are rendered
`unoptimized`.

**Cache Components.** Pages are a static shell; anything that reads the
database, cookies or params streams in behind `<Suspense>`/`loading.tsx`.
Data is not cached (it changes per user), mutations call `revalidatePath`.

**Design tokens and motion in CSS.** Colors, radii, shadows and easing curves
live in `@theme` in `globals.css` under semantic names (`brand`, `coral`,
`sand`), so the whole look can change in one file. Animations are plain CSS
(no animation library): a press scale on buttons, a staggered fade-and-rise
for grids, a blur crossfade for reservation states and a one-time reveal of
the Secret Santa name. Hover effects only apply to devices that can hover,
and `prefers-reduced-motion` keeps the fades but drops all movement. Gift
cards in a grid share one height (`auto-rows-fr`, titles clamped to two
lines).

## Getting started

Requirements: Node.js 22+ (developed on Node 24), Docker.

```bash
npm install                 # also runs `prisma generate`
cp .env.example .env        # then set AUTH_SECRET (npx auth secret) and AUTH_DEV_LOGIN=true
npm run db:up               # PostgreSQL in Docker on port 5433
npm run db:migrate          # apply migrations
npm run db:seed             # demo user (demo@wishly.local) with two lists
npm run dev                 # http://localhost:3000
```

Optional: to fill in price and photo for shops that block previews (Amazon),
set `BROWSER_PREVIEW_ENABLED=true` and run the worker next to the app:

```bash
npx playwright install chromium-headless-shell   # once
npm run worker:preview
```

Sign in with the dev login (pre-filled with the demo user), or configure Google
OAuth by setting `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`
(redirect URI: `http://localhost:3000/api/auth/callback/google`).

### Scripts

| Command                  | What it does                                         |
| ------------------------ | ---------------------------------------------------- |
| `npm run dev`            | Development server                                   |
| `npm run build`          | Production build                                     |
| `npm run lint`           | ESLint                                               |
| `npm run typecheck`      | Generate route types and run `tsc`                   |
| `npm test`               | Unit tests (Vitest)                                  |
| `npm run test:e2e`       | Builds the app and runs Playwright (needs the DB)    |
| `npm run worker:preview` | Headless-browser worker for blocked shops (optional) |
| `npm run format`         | Prettier                                             |
| `npm run db:studio`      | Browse the database                                  |

## Deployment (Vercel + Neon)

1. Import the GitHub repo on [Vercel](https://vercel.com/new). Keep the
   defaults: the `vercel-build` script runs `prisma migrate deploy` and then
   `next build`, so the database schema is updated on every deploy.
2. In the project, open **Storage → Create → Neon** and connect it. This sets
   `DATABASE_URL` (pooled, for the app) and `DATABASE_URL_UNPOOLED` (direct,
   for migrations).
3. In **Settings → Environment Variables** add:
   - `AUTH_SECRET`: a random string (`npx auth secret` or
     `openssl rand -base64 32`);
   - `AUTH_DEMO_LOGIN=true`: the "Try the demo" button.

   Do **not** set `AUTH_DEV_LOGIN` (it lets anyone sign in as anyone).
4. Redeploy. That's it: visitors can try the app with the demo button.
5. Optional, Google sign-in: create an OAuth client, add
   `https://<your-domain>/api/auth/callback/google` as a redirect URI and set
   `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.

The headless-browser worker (`BROWSER_PREVIEW_ENABLED`) can't run on Vercel;
leave it off there. The "Add to Wishly" bookmarklet covers shops that block
servers.

## Project structure

```
src/
  app/                    routes (App Router)
    lists/…               owner pages (protected)
    s/[shareId]/          public page + opengraph-image
    santa/…               Secret Santa: games, invite page (protected)
    login/                sign-in page
  auth.ts                 Auth.js config
  proxy.ts                optimistic auth redirect
  components/             UI and forms (client components where needed)
  lib/
    actions/              Server Actions
    data/                 database access (server-only)
    link-preview/         page fetching + HTML parsing (+ tests),
                          browser fallback queue (queue.ts, browser-*.ts)
    reservations/view.ts  who-sees-what rules (+ tests)
    santa/draw.ts         Secret Santa draw algorithm (+ tests)
    schemas.ts            zod schemas shared by client and server
prisma/                   schema, migrations, seed
e2e/                      Playwright tests
scripts/                  link-preview-worker.ts (headless-browser worker)
```

## Testing

- **Unit (Vitest):** HTML parser on saved fixture pages (Open Graph, JSON-LD
  `@graph`, microdata, broken markup), price parsing (`2 899,00 грн`,
  `$1,299.99`…), the SSRF IP filter and the reservation visibility rules.
- **Unit (Vitest), continued:** the Secret Santa draw (exclusions, impossible
  draws, a seeded random) and the bookmarklet data parser — 85 tests in all.
- **E2E (Playwright, desktop + mobile):** auth redirect; owner creates a list →
  guest reserves → another guest sees "taken" → owner sees nothing; two guests
  reserving simultaneously; a full Secret Santa game; the "Add to Wishly"
  bookmarklet on a saved shop page; the demo account; deleting an account.
- **CI (GitHub Actions):** lint, formatting, types, unit and e2e tests against
  a Postgres service on every push and pull request.

Lighthouse (production build, local): 92–99 performance, 100 accessibility,
100 best practices. SEO on share pages is lower on purpose: they are `noindex`.
