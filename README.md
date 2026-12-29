# After630 — Phase 1 Website

A Next.js (App Router, TypeScript) implementation of After630's Phase 1 discovery
website: browse curated group trips and enquire on WhatsApp. The team confirms
availability, payment and booking manually — there is no checkout, login or
automated confirmation in this phase.

This project was built from the approved HTML/CSS/JS design handoff and the
UX implementation spec (see `../handoff/` in the parent directory for the
original source material and product boundaries).

## Quick start

```bash
npm install
cp .env.example .env.local   # fill in real values when you have them — see below
npm run dev
```

Open http://localhost:3000.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Local dev server |
| `npm run build` | Production build |
| `npm run start` | Serve a production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test:unit` | Vitest — trip filters, availability state machine, WhatsApp message builders, image manifest/loader |
| `npm run test:e2e` | Playwright — navigation, filters, trip detail, accessibility, responsive (see below) |
| `npm run images:upload` | Uploads any new/changed entries in `src/content/images.ts` to Cloudinary (see below) |

## Configuration (`.env.local`)

Copy `.env.example` and fill in values as they become available. Nothing is
required to run the site locally — every missing value degrades to an honest
"not connected yet" UI state rather than a guess or a placeholder that looks
real. See `.env.example` for the full list and what each one controls
(WhatsApp number, trip data source, contact details, indexing, legal
approval).

### Trip data (`AFTER630_TRIP_SOURCE`)

- `live` (default) — shows only the published trips in `src/content/trips.ts`.
- `qa` — adds fictional fixtures for the Playwright suite to exercise the departure selector and availability states.

## Adding a real trip

Add an entry to `realTrips` in `src/content/trips.ts`, following the `Trip`
type in `src/lib/trips/types.ts`. Leave `priceINR`/dates out entirely rather
than guessing — the UI shows "To be announced" / "Price on enquiry" for
anything unset. Set `endDate` on a departure when the return date is confirmed.

## Images (Cloudinary)

Every photo on the site — trip galleries, hero/section backgrounds, the
About/Past Experiences pages — is hosted on Cloudinary and delivered through
a custom `next/image` loader (`src/lib/cloudinary-loader.ts`).
Brand assets and photo fallbacks also use local files so they can load
independently of Cloudinary.

**Adding or replacing a photo:**

1. Add an entry to `src/content/images.ts` (pick a unique key, a descriptive
   `publicId` under an `after630/<area>/` folder, an `alt`, and a
   `sourceUrl` Cloudinary should fetch the photo from — any public image
   URL works, not only Unsplash).
2. Run `npm run images:upload` (reads `.env.local` for Cloudinary
   credentials — copy `.env.example` and fill those three in first). It
   skips entries already on Cloudinary, so it's safe to re-run any time.
3. Reference it from a component with `img("your-key")` from
   `src/lib/images.ts` — never hard-code a Cloudinary or source URL in a
   component, and never read `imageManifest` directly.

Real trip photos (once the owner supplies them) go the same way, e.g.
`after630/trips/<slug>/01.jpg`.

**Cloudinary env vars**: none are needed to build or run the site — the
cloud name (public by design; it's in every image URL) is built in via
`src/content/site.ts`, and `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` only overrides
it. `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` are needed **only** to
run `npm run images:upload` locally; keep them in `.env.local`, never on the
web server, and never prefixed `NEXT_PUBLIC_` (a unit test in
`tests/unit/images.test.ts` guards against that mistake).

## Meta Pixel

Built in but **off** until an ID is added. To turn it on, paste the Pixel ID
(digits only, from Meta Events Manager) into `metaPixelId` in
`src/content/site.ts`, then rebuild/redeploy. Nothing else to change.

What it sends once on:

| Event | When |
|---|---|
| `PageView` | Every page, including in-app navigation (no full reload) |
| `ViewContent` | A trip detail page — trip slug, name and category |
| `Contact` | Someone clicks a WhatsApp link (`method: whatsapp`) |

With no ID, no Meta script loads and no request goes to Facebook
(`tests/e2e/meta-pixel.spec.ts`). Before switching it on, update the Privacy
Policy's "Cookies and analytics" section (it currently says no tracking is
used) and consider a cookie-consent prompt.

## Project structure

```
src/
  app/            Routes (App Router) — one folder per page, plus sitemap.ts/robots.ts
  components/
    layout/       Header, footer, skip link, demo banner
    ui/           Button, Dialog, Accordion, SmartImage, Notice, StatusBadge, Breadcrumb...
    home/ trips/ trip/ contact/ faq/ legal/   Page-specific sections
  lib/
    trips/        Trip types, repository (single read path), filters, availability state machine
    whatsapp.ts   Message builders + wa.me link construction — never fabricates a number
    config.ts     Validated env access
    images.ts     img() — the only way components read the image manifest
    cloudinary-loader.ts   Custom next/image loader (see "Images" above)
  content/        Site copy, nav, FAQ, legal text, live trips, QA fixtures, images.ts manifest
scripts/
  upload-images-to-cloudinary.mjs   `npm run images:upload`
tests/
  unit/           Vitest
  e2e/            Playwright (navigation, explore-trips, trip-details, accessibility, responsive)
```

## What's implemented

See `IMPLEMENTATION_REPORT.md` for the full route/feature list, test results,
visual notes versus the original design handoff, and what the owner still
needs to supply before a real launch.

## Deploying

The site is a **static export** (`output: "export"`) hosted on **Cloudflare
Workers static assets** (free plan) — see `wrangler.jsonc`. There is no Node
server: `npm run build` writes plain HTML/CSS/JS to `out/`, and Cloudflare
serves it. It builds with **no env file at all** (WhatsApp, Instagram and the
Cloudinary cloud name are built in via `src/content/site.ts`).

**One-time Cloudflare setup:** Workers & Pages → Create → Import a repository →
this repo. Build command `npm run build`, deploy command `npx wrangler deploy`.
Then add the custom domain `after630.club` under the Worker's Settings → Domains.
Every push to `main` then builds and deploys automatically.

**Daily rebuild (currently off):** a static page freezes date-based content at build time (a
community event only shows as "Completed" after a rebuild).
`.github/workflows/daily-rebuild.yml` can trigger a rebuild every night at 00:05 IST,
but its schedule is commented out. Until it is back on, mark finished events `Completed` by hand and push.
Set it up once: Worker → Settings → Builds → Deploy Hooks → create a hook for
`main`, then save its URL as the GitHub secret `CLOUDFLARE_DEPLOY_HOOK_URL`.

Local checks:

```bash
npm run build
npm run preview          # serves out/ through Cloudflare's local runtime on :3000
npm run deploy           # manual deploy from your machine (needs `npx wrangler login`)
```

Response headers (security headers, long cache for `/_next/static/*`) are in
`public/_headers`; rewrites/redirects in `public/_redirects`. `next.config.ts`
`headers()`, ISR (`revalidate`), proxy and server actions do **not** work in a
static export — don't add them.

Nothing else needs configuring for launch: the domain (`https://after630.club`)
and search-engine indexing (on) are built in too. Optional overrides, set as
Cloudflare build variables **before** the build (they're inlined at build time):

| Variable | Use |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | A different domain (e.g. a staging URL). |
| `NEXT_PUBLIC_ALLOW_INDEXING` | `false` to block search engines (e.g. on staging). |
| `NEXT_PUBLIC_LEGAL_APPROVED` | `true` once Privacy/Terms/Cancellation text is legally approved — until then those 3 pages show a draft notice, are `noindex`, and are left out of `sitemap.xml`. |

Do **not** add `.env.local` values (it holds the Cloudinary API secret) to
Cloudflare — the site doesn't need them. See `IMPLEMENTATION_REPORT.md`
§"Launch blockers" for content still outstanding (real trips, legal copy).
