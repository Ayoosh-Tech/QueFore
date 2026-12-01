# QueFore

**Know the queue. Plan ahead.**

QueFore is a community-powered queue intelligence and discovery platform. It helps people
see how busy essential services are (banks, fuel stations, pharmacies and hospitals) before
they travel, so they save time, avoid unnecessary journeys, and can find less crowded
alternatives nearby.

Built for the Mavuly Hackathon 2026 (App Track). Pilot area: Kano State, Nigeria.

## Features

- **Discovery dashboard:** search, category filters, list and interactive map views,
  "near me" distance sorting, latest report times, queue status and confidence.
- **QueFore Trust:** transparent confidence levels (low, medium, high) based on report
  freshness, independent contributors, agreement and conflict. Old reports expire. Repeat
  reports cannot inflate confidence. See `docs/TRUST_MODEL.md`.
- **Smart alternatives:** less crowded nearby locations in the same category, with plain
  reasons. Unknown or stale information is never treated as a short queue.
- **Queue reporting:** anonymous or signed-in reports, short/moderate/long levels, optional
  estimated wait, duplicate prevention, and rate limiting.
- **Optional accounts:** email/password sign-in with JWT, contribution history and a
  reputation count of independently confirmed reports. Browsing never requires an account.
- **Offline support (PWA):** previously viewed data is cached and clearly labelled with its
  age. Reports made offline are saved on the device and sent when connectivity returns. They
  are shown as "waiting to send" until the server confirms them.
- **English and Hausa:** language selector with separate translation files. The Hausa text
  is a draft pending review by a native speaker.
- **Responsive design:** mobile-first, from 375px to 1440px, with a hamburger menu on mobile.

## Important honesty notes

- All locations and reports in the seed data are **fictional demonstration data**, marked
  "DEMO" in the interface. They are not real businesses and not genuine queue reports.
- QueFore is not affiliated with any bank, fuel station, pharmacy, hospital or government
  agency. No partnerships are implied.
- Confidence levels describe the strength of community evidence. They are not official
  verification.

## Tech stack

| Layer    | Tools |
|----------|-------|
| Frontend | React, Vite, JavaScript, React Router, CSS, Lucide React, Leaflet, React Leaflet, vite-plugin-pwa, IndexedDB |
| Backend  | Node.js, Express, MongoDB, Mongoose, JWT, bcryptjs, express-rate-limit |
| Hosting  | Vercel (frontend), Render (API), MongoDB Atlas (database), GitHub (code) |

All components are free and open-source, with free tiers for hosting and database.

## Project structure

```
QueFore/
  client/          React + Vite frontend (PWA)
    src/
      components/  Navbar, LocationCard, MapView, ReportForm, StatusBadges
      pages/       Landing, Dashboard, LocationDetail, Auth, Profile
      i18n/        en.json, ha.json, LanguageContext.jsx
      lib/         api client, IndexedDB store, offline sync, geo helpers
      context/     AuthContext
  server/          Express + MongoDB API
    src/
      models/      Location, Report, User
      routes/      auth, locations, reports
      services/    confidence (trust engine), alternatives, reputation
      middleware/  JWT auth, rate limits, error handling
      seed/        fictional demonstration data and seed script
    tests/         automated tests for the trust rules
  docs/            TRUST_MODEL.md, WINDOWS_GUIDE.md, DEPLOYMENT.md
```

## Quick start (Windows)

See **`docs/WINDOWS_GUIDE.md`** for a step-by-step beginner guide. In brief:

```
cd server
copy .env.example .env        (then edit .env with your MongoDB and JWT values)
npm install
npm run seed
npm run dev

# in a second terminal
cd client
npm install
npm run dev
```

Open http://localhost:5173.

## Tests

```
cd server
npm test
```

The test suite covers the trust rules (freshness, expiry, independent contributors, conflict,
tie-breaking), the alternative-recommendation rules, and reputation counting.

## Build

```
cd client
npm run build
```

## Deployment

See **`docs/DEPLOYMENT.md`**.

## Known limitations

- The API integration test (full user journey against a live database) is not yet included.
  Only the pure trust logic has automated tests.
- Hausa translations are drafts and need native-speaker review.
- Anonymous identity is approximated from IP address and browser, so people sharing a network
  and browser may share an identity.
- Demonstration data must be replaced with verified genuine locations before any real use.
- There is no admin moderation tool yet. Abuse prevention relies on rate limits, duplicate
  checks and reduced weight for anonymous reports.
- Map tiles require internet access. Offline, the map may show only cached markers or be blank.
- Push notifications, payments and ticket booking are intentionally out of scope.
