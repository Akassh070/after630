# After630 Website — Project Guide for AI Agents

> Read this first. It explains what the site is, how the code is organised,
> where data lives, the rules the code relies on, and how to make common
> changes safely. It was written from the source as of commit `0696b2d`
> (Nov 2026). If this guide and the code disagree, the code wins. Fix the guide.

---

## 1. What this site is

**After630** (`https://after630.club`) is an Indian company that runs **curated
group trips**. Many travellers come solo. The site is a **discovery and
enquiry site only**:

- Visitors browse trips, open a trip page, and pick a departure, origin city,
  package and traveller count.
- The site then opens **WhatsApp** (`wa.me`) with a pre-filled enquiry message.
- The After630 team confirms availability, payment and booking **by hand**.

There is **no** checkout, payment, login, user account, database, CMS or
backend API. Every page is statically rendered from TypeScript content files.

**The main product rule:** the site never pretends that an enquiry is a booking
and never makes up data. Every WhatsApp message says "this is an enquiry, not
a booking". A missing price shows "Price on enquiry". A missing date shows
"To be announced". A missing or invalid WhatsApp number gives `null`, never a
fake link. The unit tests enforce most of this, so keep it when you change code.

**Community first, then trips.** After630 is building a community in Ahmedabad
through evening events. The plan is short trips nearby with that audience, then
longer ones. The long-term goal is still the travel company.

**Current state (29 Dec 2026):** no trip and no event is scheduled. The January
2027 Sainj Valley trip was called off, so it is `published: false` in
`content/trips.ts` and its old URL redirects to `/trips` (`public/_redirects`).
**No After630 trip has run yet.** Never imply past trips, trip reviews or past
travellers. The site says events are planned "every month"; don't promise more, and
don't say a date is coming until there is one. WhatsApp is a one-to-one chat, not
a group, so don't write "join our group". The legal
pages are drafts that still need legal approval. Meta Pixel is built in but
turned off.

---

## 2. Tech stack

| Thing | Choice |
|---|---|
| Framework | **Next.js 16.4.6**, App Router, React 19.3. ⚠️ This version differs from older Next.js. Before using unfamiliar Next APIs, check `node_modules/next/dist/docs/` (see `AGENTS.md`). For example, route `params` is a **Promise** and must be `await`ed. |
| Language | TypeScript (strict). Path alias `@/*` → `src/*` |
| Styling | Plain CSS + **CSS Modules**. No Tailwind and no UI kit. Design tokens are in `src/styles/tokens.css`. |
| Font | Manrope via `next/font/google` (CSS var `--font-manrope`) |
| Images | Cloudinary (cloud `idavlcrv`) through a **custom `next/image` loader** |
| Unit tests | Vitest (`tests/unit`, node env) |
| E2E tests | Playwright + `@axe-core/playwright` (`tests/e2e`, Chromium, port 3100) |
| Package manager | npm |
| Runtime deps | Only `next`, `react`, `react-dom` |

### Commands

```bash
npm run dev          # local dev server, http://localhost:3000
npm run build        # production build (works with NO env file)
npm run preview      # serve the static export (out/) via Cloudflare's local runtime
npm run lint         # ESLint (next core-web-vitals + typescript)
npm run typecheck    # tsc --noEmit
npm run test:unit    # Vitest
npm run test:e2e     # Playwright: builds and starts on :3100 with AFTER630_TRIP_SOURCE=qa
npm run images:upload  # upload new src/content/images.ts entries to Cloudinary (needs API key/secret)
```

Before you call a change done, run `typecheck`, `lint` and `test:unit`. If the
change touches UI, also run `test:e2e`.

---

## 3. Directory map

```
src/
  app/                         Routes (App Router). Server components unless noted.
    layout.tsx                 Root: Manrope font, metadata/OG, SkipLink, SiteHeader, <main>, SiteFooter,
                               WhatsAppFloat, MetaPixel (only if an ID is set)
    page.tsx                   / (home)
    trips/page.tsx             /trips (explorer; wraps the client TripExplorer in <Suspense>)
    trips/[slug]/page.tsx      /trips/:slug (generateStaticParams + generateMetadata)
    about/ experiences/ contact/ faq/          secondary pages
    privacy/ terms/ cancellation-refunds/      legal pages (shared LegalPage component)
    not-found.tsx              404
    sitemap.ts robots.ts manifest.ts           SEO / PWA metadata routes
    globals.css                imports styles/tokens.css; global classes (.container, .eyebrow, .btnPrimary…)
    favicon.ico icon.svg apple-icon.png
  components/
    layout/    SiteHeader (client, mobile nav), SiteFooter, SkipLink, WhatsAppFloat (client)
    ui/        Button, Dialog (native <dialog>), Accordion, SmartImage, ImageSlideshow, Breadcrumb,
               Notice, Pill, StatusBadge, SectionHeading, WhatsAppIcon, InstagramIcon
    home/      Hero, NextTrip, Announcement, HowItWorks, HomeFaq  (styles: home.module.css)
    events/    LastGathering, UpcomingEvents (also used on the homepage), and the event pages' parts
    trips/     TripsHero, TripExplorer (client), TripCard, FeatureTripCard (trips.module.css)
    trip/      TripHeader, Gallery (client, lightbox), Overview, Itinerary, Inclusions, Logistics,
               TripFaq, EnquirySection (client, main logic), DepartureFromUrl (client),
               TripCommunity, Refunds, RealMoments, RelatedTrips, EndCta (trip.module.css)
    contact/   EnquiryComposer (client): general enquiry form → WhatsApp message
    faq/       FaqExplorer (client): search + category filter + accordion
    legal/     LegalPage: renders LegalPageContent, shows a draft notice until approved
    analytics/ MetaPixel (client), TrackViewContent (client)
    secondary/ secondary.module.css: shared styles for about/experiences/contact/faq/legal/404
  content/                     ALL copy and data (edit these to change what the site says)
    site.ts                    siteCopy: WhatsApp number, Instagram, Cloudinary cloud, site URL,
                               allowIndexing, metaPixelId, tagline, footer columns
    nav.ts                     primaryNav (one nav set used site-wide)
    trips.ts                   realTrips: the live trip catalog
    trips.qa.ts                qaTrips: fictional fixtures, only when AFTER630_TRIP_SOURCE=qa
    images.ts                  imageManifest: every Cloudinary photo (key → publicId, alt, sourceUrl)
    faq.ts                     site FAQ (categories: Booking, Trip Details, Payments, Changes, Safety)
    legal/                     privacy.ts, terms.ts, cancellation.ts (+ types.ts: LegalPageContent)
  lib/
    config.ts                  siteConfig: validated config (env override → site.ts default)
    trips/types.ts             THE Trip data model
    trips/repository.ts        the ONLY read path for trip data
    trips/availability.ts      status → EnquiryMode logic, date/price formatting
    trips/filters.ts           /trips filter state, URL parse/serialize, filter/sort, facets, labels
    whatsapp.ts                wa.me link + every enquiry message template
    images.ts                  img(key): the ONLY way to reference a manifest photo
    cloudinary-loader.ts       custom next/image loader
    meta-pixel.ts              safe no-op fbq wrapper
    useFocusTrap.ts            focus trap hook (mobile filter sheet)
  styles/tokens.css            design tokens (colors, radii, shadows, motion, hover)
public/
  brand/                       after630-logo-ink.svg (header), -white.svg (footer), og-square.png (OG + QA fallback)
  images/trips/15-strangers-and-stories.webp   Himachal trip artwork (local, not Cloudinary)
  android-chrome-*.png         PWA icons
scripts/upload-images-to-cloudinary.mjs        backs `npm run images:upload`
tests/unit/  tests/e2e/                        see §10
README.md, IMPLEMENTATION_REPORT.md            human docs (partly stale, see §12)
```

---

## 4. Routes

| Route | File | What it shows |
|---|---|---|
| `/` | `app/page.tsx` | In order: Hero (latest gathering's photo, WhatsApp button), LastGathering, UpcomingEvents (event card, or "The next date isn't fixed yet"), HowItWorks, NextTrip (only when a trip is published; dates link to `/trips/<slug>?departure=<id>`), Announcement (`Trip.announcement`, or `siteCopy.plan` with no trip), HomeFaq (the "Community Evenings" FAQs). |
| `/trips` | `app/trips/page.tsx` | TripsHero + TripExplorer: search, category chips, duration/region/month filters, sort, active-filter chips, empty state, mobile filter sheet. **All filter state is in the URL query.** |
| `/trips/[slug]` | `app/trips/[slug]/page.tsx` | TripHeader, Gallery, **EnquirySection** (straight after the photos on phones, right column on desktop, plus a mobile sticky bar), section subnav (lists only sections that have data), Overview, Itinerary, Inclusions, RealMoments, Logistics, TripCommunity and Refunds (only while the trip is open), TripFaq, RelatedTrips, EndCta (only when it isn't open). `?departure=<id>` preselects a date. An unknown slug calls `notFound()`. The page is static via `generateStaticParams`. |
| `/about` | `app/about/page.tsx` | Company story ("Our Story"), beliefs |
| `/experiences` | `app/experiences/page.tsx` | "Past Experiences": earlier storytelling/social events before the travel business. Placeholder imagery for now. |
| `/contact` | `app/contact/page.tsx` | WhatsApp + Instagram cards, EnquiryComposer, "what happens next" steps |
| `/faq` | `app/faq/page.tsx` | FaqExplorer + bottom CTA |
| `/privacy`, `/terms`, `/cancellation-refunds` | `app/*/page.tsx` → `LegalPage` | Draft legal text. `noindex`, left out of the sitemap, and shown with a draft notice until `NEXT_PUBLIC_LEGAL_APPROVED=true`. |
| 404 | `app/not-found.tsx` | Links home and to /trips |
| `/sitemap.xml` `/robots.txt` `/manifest.webmanifest` | `sitemap.ts` `robots.ts` `manifest.ts` | Generated from `siteConfig` and the public trips |

The nav (`content/nav.ts`) is Community (`/events`) · Trips · Our Story · FAQs,
plus a WhatsApp link in the header. **Trips is hidden in the header and footer
while no trip is published**, and `/trips` then says none is open. The logo goes
home. Footer columns come
from `siteCopy.footerColumns`.

---

## 5. The trip data model (`src/lib/trips/types.ts`)

All trip data has this shape. **To add a field, add it here. Don't add ad-hoc
props in components.**

```
Trip
 ├ id, slug, title, tagline?, blurb (card text), description? (overview text)
 ├ place (display string), destinations[], region? (north|south|east|west)
 ├ category: mountain | road | weekend | culture
 ├ tone (short label, e.g. "Mountain group trip")
 ├ status: draft | coming-soon | published | sold-out | postponed | cancelled | completed
 ├ published: boolean, featured?: boolean
 ├ duration?: { days?, nights? }
 ├ images: TripImage[]  { src, alt, licensedForUse, fit?: "contain" }
 ├ fallbackImage (local path, shown if a remote image fails)
 ├ announcement?: { title, text }                 honest notice, e.g. "This is our first trip"
 ├ itinerary?: { day, title, description, label? }[]   label replaces "Day N" on travel legs
 ├ inclusions?, exclusions?: string[]
 ├ pending?: string[]                        → "Still being confirmed" box. Remove items once settled
 ├ travelStay?: { label, value }[]           → "Travel & Stay" section
 ├ faq?: { question, answer }[]
 ├ policyUrls?: { terms?, cancellation? }   (defaults: /terms, /cancellation-refunds)
 └ departures: TripDeparture[]
      { id, localDate "YYYY-MM-DD", endDate?, note? (e.g. which evening it leaves), status: available|sold-out|postponed|cancelled,
        origins: { city, packages: { id, name, priceINR?, inclusions? }[] }[] }
```

Rules:
- **Leave unknown values out. Don't use placeholders.** Don't set `priceINR: 0`
  or invent a date. The UI shows "Price on enquiry" and "To be announced" for
  missing values.
- Each section component returns `null` when it has no data, and the subnav
  hides that section's link.
- Image `src` is either a local `/public` path (like the Himachal artwork) or
  `img("key").src` for a Cloudinary photo.

### Data access (`src/lib/trips/repository.ts`)

This is the **only** module that imports `content/trips*.ts`. Components and
pages call:

- `getPublicTrips()`: `published && status !== "draft"`. Includes `qaTrips`
  only when `AFTER630_TRIP_SOURCE=qa`.
- `getTripBySlug(slug)`, `getAllSlugs()`
- `getFeaturedTrips(limit=3)`: featured trips first, then the rest
- `getRelatedTrips(trip, limit=3)`: same category first

To move to a CMS or API later, only this file should need to change.

---

## 6. The enquiry state machine (`src/lib/trips/availability.ts`)

`getEnquiryMode(trip)` returns the single mode that drives `EnquirySection`.
Trip-level status takes priority over departure data:

| Condition (checked in order) | Mode | UI |
|---|---|---|
| status `sold-out` / `postponed` / `cancelled` | same name | Status badge. Primary button is "Explore other trips". Secondary button is "Ask about other dates" (alternate-dates message). |
| status `completed` | `completed` | Status only. Links to /experiences and /trips. No message. |
| status `published` **and** ≥1 departure `available` | `enquire` | Selectors for departure → origin → package → travellers (1–12). Each step unlocks the next. Sold-out departures are **never listed** (they aren't shown as disabled options either). The button stays disabled until the selection is complete. |
| anything else (no available departure, `coming-soon`…) | `future-dates` | "Ask About Future Dates" (future-dates message). Price shows "To be announced". |

Details in `EnquirySection.tsx`:
- If there is exactly 1 available departure × 1 origin × 1 package
  (`hasFixedPackage`, true for Himachal today), the form pre-selects them and
  the label reads "Price per person" instead of "Starting from".
- If there's a WhatsApp number, the button is a real `wa.me` link
  (new tab). If not, it opens `EnquiryPreviewDialog`, where the visitor can
  read and copy the message.
- Departures are radio buttons ("Choose your date"), not a dropdown.
- A mobile sticky bar shows until the card is properly in view
  (IntersectionObserver). With no date chosen its button is "Choose date" and
  scrolls to the card. After that it shows the date and opens WhatsApp.
- Departures don't expire by themselves. After a date passes, change its
  `status` in `content/trips.ts`.
- The refund steps on the trip page come from `refundTiers` in
  `content/legal/cancellation.ts`, the same source as the policy page.

Helpers: `getAvailableDepartures`, `formatDepartureDate` (en-IN, formats a
date range when `endDate` is set), `getTripDepartureLabel`,
`getStartingPriceINR` (cheapest priced package across available departures),
`formatPriceINR` (returns "Price on enquiry" when the price is missing).

---

## 7. WhatsApp (`src/lib/whatsapp.ts`): the conversion path

- `buildWaLink(number, message)` returns `https://wa.me/<digits>?text=<encoded>`,
  or **`null` if there's no number**. Callers must handle `null` by showing
  a copy-the-message UI or linking to `/contact`.
- Message templates. **Each one must say it is an enquiry, not a booking.**
  Tests check this.
  - `buildGreetingMessage` / `getGreetingWaLink`: used by the floating button,
    header, footer, contact card and FAQ CTA
  - `buildTripEnquiryMessage({tripTitle, departureDate, originCity, packageName, travellers})`
  - `buildFutureDatesMessage(title)`, `buildAlternateDatesMessage(title)`
  - `buildGeneralEnquiryMessage(fields)`: used by the Contact page composer
- `formatWhatsappDisplay("917016617715")` → `"+91 70166 17715"`
- `WhatsAppFloat` appears on every page. On phone-sized trip detail pages it
  hides itself so it doesn't cover the sticky enquiry bar.
- Official number: `917016617715` in `content/site.ts`.

---

## 8. Configuration (`src/lib/config.ts` → `siteConfig`)

Each value comes from an optional env var if set, otherwise from the default in
`src/content/site.ts`. **The site builds and runs with no env file.**
`NEXT_PUBLIC_*` values are inlined at build time, so set them before
`npm run build`.

| `siteConfig` key | Env override | Default / validation |
|---|---|---|
| `siteUrl` | `NEXT_PUBLIC_SITE_URL` | `https://after630.club` (trailing `/` stripped) |
| `whatsappNumber` | `NEXT_PUBLIC_AFTER630_WHATSAPP_NUMBER` | `917016617715`. Digits only, 10–15 long, otherwise `null` |
| `instagramUrl` | `NEXT_PUBLIC_INSTAGRAM_URL` | `https://www.instagram.com/after630club`. Must be an https instagram.com URL, otherwise `null` |
| `tripSource` | `AFTER630_TRIP_SOURCE` | `live`. `qa` adds the fixtures |
| `allowIndexing` | `NEXT_PUBLIC_ALLOW_INDEXING` (`true`/`false`) | `true` |
| `legalApproved` | `NEXT_PUBLIC_LEGAL_APPROVED` | `false` (only the exact string `"true"` turns it on) |
| `metaPixelId` | `NEXT_PUBLIC_META_PIXEL_ID` | `991343213555216`. Must be 8–20 digits, otherwise off |
| (Cloudinary cloud) | `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | `idavlcrv` (read directly by the loader and upload script) |

Secrets: only `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`, and only the
upload script uses them. They live in `.env.local`, which is gitignored. Never
give them a `NEXT_PUBLIC_` name (a unit test checks this), and never put them on
the web server.

Security headers (`next.config.ts`): `X-Content-Type-Options`, `X-Frame-Options:
SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`. `poweredByHeader: false`.
There's no CSP yet; adding one is a known follow-up that needs nonces.

---

## 9. Images

- **Cloudinary photos:** listed once in `src/content/images.ts`
  (`imageManifest`: key → `{ publicId, alt, sourceUrl }`). About 27 entries,
  with publicIds under `after630/{people,scenes,trips}/…`.
- Components **must** use `img("key")` from `src/lib/images.ts`, which
  returns `{ src: "cloudinary:<publicId>", alt }`. Don't hard-code
  Cloudinary or Unsplash URLs, and don't read `imageManifest` directly.
- `src/lib/cloudinary-loader.ts` (set in `next.config.ts` as
  `images.loader: "custom"`) turns `cloudinary:<id>` into
  `https://res.cloudinary.com/idavlcrv/image/upload/f_auto,q_auto,c_limit,w_<w>/<id>`.
  It passes any other `src` (local `/public` files) through unchanged.
- **To add a photo:** add a manifest entry (unique key and publicId, `alt`, and
  a public `sourceUrl`). Then run `npm run images:upload`; it skips entries that
  already exist and checks delivery afterwards. Finally use `img("key")`.
  Unit tests fail if an `img()` key is missing **or if a manifest entry is
  unused**, so add the entry and its usage together.
- Local images: logos in `public/brand/`, Himachal artwork in
  `public/images/trips/`. `SmartImage` and `ImageSlideshow` switch to a local
  `fallbackSrc` if a remote image fails to load.

---

## 10. Tests and the rules they protect

**Unit (`tests/unit`):**
- `availability.test.ts`: mode for each status. A missing price never shows
  as 0. The starting price picks the cheapest package.
- `filters.test.ts`: URL parse falls back to defaults on bad input,
  serialize only writes non-default keys and round-trips, AND-combined
  filters, sorts, and months come only from real non-cancelled departures.
- `whatsapp.test.ts`: `null` link with no number, encoding (newlines,
  emoji, `&`), the exact message for a given selection, every message says
  "not a booking", phone number formatting.
- `images.test.ts`: loader URL shape, every `img()` key exists, no unused
  entries, unique publicIds, no Unsplash URLs outside `sourceUrl`, no
  `NEXT_PUBLIC_` Cloudinary secrets.
- `meta-pixel.test.ts`: no events are sent without an ID, the event queue
  keeps order, ID validation.
- `seo.test.ts`: uses the real domain (never localhost), crawling allowed,
  legal pages left out of the sitemap, **and the sitemap lists no trip
  while none is published**. Update this test when you add or remove a live trip.

**E2E (`tests/e2e`):** `navigation`, `explore-trips`, `trip-details`,
`accessibility` (axe wcag2a/aa on every route, 0 serious/critical),
`responsive` (9 routes × 8 widths from 320 to 1440px: no horizontal overflow,
no clipped content; screenshots go to `./screenshots/`), `hover`,
`whatsapp`, `meta-pixel`. Playwright starts the server with
`AFTER630_TRIP_SOURCE=qa` and test number `919800000000`. The QA fixture
slugs are `qa-announced-trip`, `qa-published-trip`, `qa-sold-out-trip`, `qa-postponed-trip` and
`qa-future-trip`.

---

## 11. UI, accessibility and style conventions

- **Server components are the default.** Use `"use client"` only for
  interactive parts: SiteHeader, WhatsAppFloat, TripExplorer, EnquirySection,
  EnquiryPreviewDialog, Gallery, ImageSlideshow, SmartImage, Accordion, Dialog,
  FaqExplorer, EnquiryComposer, MetaPixel, TrackViewContent, and the loader.
- **Real controls only.** Use `Button`, which renders a `<button>`, a `<Link>`,
  or an external `<a target=_blank rel=noopener noreferrer>`. Never use
  `href="#"`. A disabled button must look disabled.
- Modals use the native `<dialog>` (`ui/Dialog`). Accordions set
  `aria-expanded`/`aria-controls`/`role=region`. The mobile filter sheet uses
  `useFocusTrap` (Esc closes it and focus returns to the trigger) and locks
  body scroll.
- Touch targets are at least 44px. Form fields are 16px on narrow screens so
  iOS doesn't zoom. A focus-visible ring appears on everything.
- **Hover:** put every `:hover` inside
  `@media (hover: hover) and (pointer: fine)`. Only add hover to elements you
  can click. Lift and zoom use the tokens `--hover-lift`, `--hover-lift-lg`,
  `--hover-zoom` and `--shadow-hover`. Under `prefers-reduced-motion`,
  transforms are turned off globally.
- **Colors:** use the tokens in `styles/tokens.css`. Muted text is
  `--color-muted`/`--color-body` (`#4f6b77`, AA-verified); don't add new grays.
  Label and link text uses `--color-blue-dark`. Brand ink is `#142b3b`.
- Two-column grids use `minmax(0, Nfr)`, never percentages plus `gap`
  (that combination caused clipping before).
- Each page has one `<h1>`, its own `title`/`description` metadata, and an
  `alternates.canonical`. The root title template is `"%s — After630"`.
- Buttons that open WhatsApp use the green `whatsapp` variant of `Button`. Keep
  green for that only.
- Copy tone: warm and inviting, and honest about what's real. Text says
  "enquire", never "book now".

---

## 12. Known gaps and stale docs (don't trust these blindly)

- `README.md` mentions `.env.example`, but **that file isn't in the repo**.
  The env vars are listed in §8 above.
- `README.md` and `IMPLEMENTATION_REPORT.md` mention a **`DemoBanner`
  component that no longer exists**.
- `IMPLEMENTATION_REPORT.md` §2 says the WhatsApp number is unset by default,
  and §8 says indexing is off by default. Both are **out of date**: both now
  have built-in defaults (see §8 of this guide).
- `public/images/fallback/` is empty. Trip fallbacks point at the trip
  artwork, and QA fallbacks point at `/brand/after630-og-square.png`.
- `.env.local` defines `NEXT_PUBLIC_WHATSAPP_NUMBER` and `MONGODB_URI`, but
  **no code reads either one**. The code reads
  `NEXT_PUBLIC_AFTER630_WHATSAPP_NUMBER`, and there is no database.
- `/experiences` and `/about` still use stock photos until the owner sends
  real event photos.
- The legal text in `src/content/legal/*.ts` is a draft. To publish approved
  text, replace those files and set `NEXT_PUBLIC_LEGAL_APPROVED=true`.
- Turning on Meta Pixel needs the Privacy Policy's "Cookies and analytics"
  section updated first (it currently says there's no tracking), and ideally
  a consent prompt.

---

## 13. Common tasks

**Publish a trip.** Besides the steps below: remove its line from
`public/_redirects` if it reuses the Sainj Valley slug, and update the "Do you run
trips too?" answer in `content/faq.ts`, `siteCopy.plan` and the "No trip is open
yet" line on `/about`. The nav link, homepage section and `/trips` list appear by
themselves.

**Add an event.** Add it to `content/events.ts`. An upcoming event must have its
times, venue, price, capacity and `details` (what's included and not, plan with
times, booking steps, refund rule). The build fails and lists what's missing.
Upcoming events use `UpcomingEventDetails`; finished ones keep the recap page.
`tests/unit/upcoming-event.fixture.ts` is a complete example to copy the shape from. The homepage and `/events` show it
until it ends, and the homepage photo and video switch once it has a `recap`.

**Add or change a trip.** Edit `realTrips` in `src/content/trips.ts` to match
the `Trip` type. Set `published: true` and a non-draft `status`. Leave unknown
prices and dates out. Use `featured: true` to put it first on the homepage.
Then update `tests/unit/seo.test.ts`, which asserts the live slug list.
`TripsHero` changes its text for zero, one or several trips (`tripCount`).

**Mark a trip sold out or postponed.** Change `status` on the trip (this sets
the whole trip's mode) or on one departure (that departure disappears from the
selector, and if none are left the mode becomes `future-dates`).

**Change a WhatsApp message.** Edit `src/lib/whatsapp.ts`, keep the
"enquiry, not a booking" wording, and update `tests/unit/whatsapp.test.ts`.

**Add a page.** Create `src/app/<route>/page.tsx` that exports `metadata` with a
title, description and canonical. Reuse `secondary.module.css` and
`Breadcrumb`. Add the route to `STATIC_ROUTES` in `app/sitemap.ts`, to
`content/nav.ts` or `siteCopy.footerColumns` if it should be linked, and to
the e2e route lists (accessibility and responsive).

**Change site-wide contact or SEO settings.** Edit `src/content/site.ts`
(number, Instagram, domain, indexing, pixel ID).

**Add a filter option.** Update the union type in `types.ts`, the arrays and
`*_LABELS` in `filters.ts`, and `CATEGORY_ORDER`/`DURATION_ORDER` in
`TripExplorer.tsx`. Facets only show values that real trips have.

**Deploy:** static export (`output: "export"`) on Cloudflare Workers static assets — see README §Deploying.
No Node server, so no ISR/`revalidate`, `next.config` `headers()`, proxy or server actions; headers live in
`public/_headers`. The nightly rebuild (`.github/workflows/daily-rebuild.yml`) is
off: after an event, set its `status` to `Completed` in `content/events.ts` and push. The live domain
(checked 29 Dec 2026) is served by nginx on a DigitalOcean server, which ignores `_redirects` and `_headers`,
so page redirects must also work inside the page (see `/experiences`).
Don't add `.env.local` values to Cloudflare.
