# Vantage — QA & UI Validation Portal

A QA portal for visual diffs, accessibility checks, performance audits, and issue
triage. Originally a static design prototype; now a full **Next.js 15** app backed by
**Neon Postgres** (via Prisma) and deployable to **Vercel**.

## Features

- **Dashboard** — KPIs, recent test runs, open issues by severity, Core Web Vitals.
- **Test runs** — interactive QA checklist whose pass/fail/skip state persists.
- **Visual diff** — baseline vs. current build comparison slider.
- **Issues** — searchable/filterable triage list; resolve/reopen persists to the DB.
- **Performance** — runs **real Google PageSpeed Insights / Lighthouse** audits per site.
- **➕ Add website dropdown** (top bar) — register sites to test & monitor; persisted.
- **⬇ Export** (top bar) — download Issues / Test runs / Sites as **XLSX or CSV**.

## Tech stack

Next.js (App Router, TS) · Prisma ORM · Neon Postgres · ExcelJS · PageSpeed Insights API.

## Local setup

```bash
npm install                       # also runs `prisma generate`
cp .env.example .env              # then fill in the values (see below)
npx prisma migrate dev --name init
npm run db:seed                   # loads demo projects/issues/runs/checklist
npm run dev                       # http://localhost:3000
```

### Environment variables (`.env`)

| Variable | What it is |
| --- | --- |
| `DATABASE_URL` | Neon **pooled** connection string (runtime). |
| `DIRECT_URL` | Neon **direct** connection string (used by Prisma Migrate). |
| `GOOGLE_PSI_API_KEY` | Google PageSpeed Insights API key (optional but recommended). |

Create a free database at [neon.tech](https://neon.tech) and copy both connection
strings. Create the PSI key in the Google Cloud Console (enable "PageSpeed Insights API").

## Deploy to Vercel

1. Push this repo to GitHub.
2. In the Vercel dashboard, **Import** the GitHub repo.
3. Add a database: **Storage → Create → Neon** (Vercel injects `DATABASE_URL`
   automatically), or paste your own `DATABASE_URL` / `DIRECT_URL`.
4. Add the `GOOGLE_PSI_API_KEY` environment variable.
5. Deploy. The build runs `prisma generate && prisma migrate deploy && next build`,
   so the schema is applied on every deploy. After the first deploy, seed once with
   `npm run db:seed` pointed at the production `DATABASE_URL` (optional — the app works
   empty; just add sites via the dropdown).

## Project layout

```
app/
  layout.tsx, globals.css, page.tsx        # shell + ported design system
  api/{bootstrap,sites,issues,checklist,audit,export}/route.ts
components/
  Portal.tsx                               # client app: shell, views, dropdown, export
  icons.tsx
lib/
  prisma.ts  data.ts  psi.ts  types.ts
prisma/
  schema.prisma  seed.ts
```
