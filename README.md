# After630 — Phase 1 Website

A Next.js (App Router, TypeScript) implementation of After630's Phase 1 discovery
website: browse curated group trips and enquire on WhatsApp. The team confirms
booking by hand, or people pay online with Cashfree where that is turned on (see
"Online payment" below). The owner manages
events in the admin panel at `/admin`.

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
| `npm run test:unit` | Vitest — payments, trip filters, availability state machine, WhatsApp message builders, image manifest/loader |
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
(`tests/e2e/meta-pixel.spec.ts`). Privacy Policy section 5 describes
the pixel: keep the two in step.

## Project structure

```
src/
  app/            Routes (App Router) — one folder per page, plus sitemap.ts/robots.ts
  components/
    layout/       Header, footer, skip link
    ui/           Button, Dialog, Accordion, SmartImage, Notice, StatusBadge, Breadcrumb...
    home/ trips/ trip/ contact/ faq/ legal/   Page-specific sections
  lib/
    trips/        Trip types, repository (single read path), filters, availability state machine
    payments/     Cashfree, seats, bookings, form rules
    whatsapp.ts   Message builders + wa.me link construction — never fabricates a number
    config.ts     Validated env access
    images.ts     img() — the only way components read the image manifest
    cloudinary-loader.ts   Custom next/image loader (see "Images" above)
  content/        Site copy, nav, FAQ, legal text, live trips, QA fixtures, images.ts manifest
scripts/
  upload-images-to-cloudinary.mjs   `npm run images:upload`
tests/
  unit/           Vitest
  e2e/            Playwright (navigation, explore-trips, trip-details, payments, accessibility, responsive)
```

## Admin panel (`/admin`)

Create, edit, preview, publish and cancel events, and upload photos and videos,
without touching code. It needs `MONGODB_URI`, `MONGODB_DB` and the
`CLOUDINARY_*` keys. Trips, bookings and page text aren't in it yet: see
[docs/ADMIN_PANEL_PLAN.md](docs/ADMIN_PANEL_PLAN.md).

**Create the login, or set a new password when it's forgotten:**

```bash
npm run admin:password
```

The first time the panel is opened, it copies the events from
`src/content/events.ts` into the database. From then on events are edited in the
panel, and changes to that file do nothing.

`npm run build` reads the events, so the database must be reachable from the
machine that builds (MongoDB Atlas → Network Access). After that, pages already
built keep working even when the database is down.

## Online payment (Cashfree)

People can pay on the site for an event or trip date that has online booking
turned on. WhatsApp is always offered next to it. Everything runs inside this
Next.js app, with bookings saved in MongoDB. For now, see
bookings in MongoDB, and payments and refunds in the Cashfree dashboard.

**Set up:** fill in the "Online payment" block of `.env.example` in `.env.local`.

**Turn it on for an event:** in the admin panel, under "Price & booking".

**Turn it on for a trip** (`src/content/trips.ts`): set `ageLimit: { min: 18, max: 45 }`
on the trip and `onlineSeats: 12` on each departure that can be paid for online.
The package needs a `priceINR`.

`seats` and `onlineSeats` are the seats sold **on the website**. The site doesn't
know about seats sold on WhatsApp, so leave those out of the number.

**Try it:** build and start with the test event and trip, analytics off:

```bash
export AFTER630_TRIP_SOURCE=qa NEXT_PUBLIC_META_PIXEL_ID=disabled NEXT_PUBLIC_GA_MEASUREMENT_ID=disabled
npm run build && npm run start
```

Then open `/events/qa-pay-event` or `/trips/qa-published-trip`. They never appear on
the live site. In sandbox mode no real money moves.

**Booking status in MongoDB** (`bookings` collection):

| Status | Meaning |
|---|---|
| `pending` | Not paid yet. No seat is kept. |
| `paid` | Paid, seat confirmed |
| `expired` | Not paid within 16 minutes |
| `needs_refund` | Paid, but no seat was left (`no_seat`) or the amount was wrong (`wrong_amount`) |
| `refunded` | The automatic refund went through |

A seat is taken only when the payment arrives, so nobody can block seats without
paying. If two people pay for the last seat, the first keeps it and the other gets
a full refund **automatically**.

**When you must act:** a `needs_refund` booking with `refundReason: wrong_amount`, or
with `refundStatus` `REJECTED` or `CANCELLED`, needs a refund by hand in Cashfree.
`ONHOLD` means your Cashfree balance is too low: add balance and it goes through.
Leave the others alone, or the automatic refund fails. Refunds for people who cancel
are also made by hand.

Refunding a `paid` booking doesn't free its seat. To sell it again, raise the event's
or date's seat number by the seats refunded.

**Cron, every 5 minutes on the live server.** It settles bookings whose customer
closed the page before coming back, and retries refunds:

```bash
curl -fsS -X POST -H "Authorization: Bearer $PAYMENTS_CRON_SECRET" https://after630.club/api/payments/reconcile
```

## Deploying

Step-by-step server setup (in Hinglish): [docs/DIGITALOCEAN_GUIDE.md](docs/DIGITALOCEAN_GUIDE.md).

The site needs a **Node server**. Content pages are still built ahead of time;
the booking pages and `/api/payments/*` run on the server.

```bash
npm ci
npm run build
npm run start            # port 3000; put nginx in front and keep it running (e.g. systemd or pm2)
```

nginx must pass requests to that port and set `X-Forwarded-For`, which the
payment rate limit uses. Run one server process: the limit is kept in memory.

> `after630.club` was served as static files by nginx on DigitalOcean when
> payments were added (Dec 2026). Move it to `npm run start` **before** merging
> the payment work into `main`, or the deploy can break.

Security headers and redirects are in `next.config.ts`.

Pages are rebuilt when the admin panel publishes, and every ten minutes at most, so
an event becomes "Completed" by itself after its end time.

The domain and search-engine indexing are built in. Optional overrides, set
**before** the build:

| Variable | Use |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | A different domain (e.g. a staging URL). |
| `NEXT_PUBLIC_ALLOW_INDEXING` | `false` to block search engines (e.g. on staging). |
| `NEXT_PUBLIC_LEGAL_APPROVED` | `true` once Privacy/Terms/Cancellation text is legally approved. Until then those 3 pages show a draft notice, are `noindex`, and are left out of `sitemap.xml`. |

The live server needs the payment variables, with live Cashfree keys and its own
`MONGODB_DB`. Never put the Cloudinary API secret on it.

**Before taking real money:** finish Cashfree KYC, whitelist the domain, and test
that Cashfree's webhook reaches `/api/payments/webhook` on a public test URL. The
webhook address is sent with every order when `PAYMENTS_BASE_URL` is https.
