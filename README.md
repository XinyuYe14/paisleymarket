# Paisley Markets – proof of concept

COMP10020 Internet Technologies, CW2. A reusable booking platform for markets and seasonal events,
launched with the new **Paisley Christmas Market**. Visitors browse events, stalls and the programme;
traders apply online; organisers review applications, allocate pitches and message traders.

**Stack:** Next.js 15 (App Router, Server Actions) · Supabase (PostgreSQL, Auth, Row Level Security) · Vercel

## Features

| Area | What it does |
|---|---|
| Events (reusable) | Every market is a row in `events` with its own dates, stall types, fees and site plan. Organisers can create a new event (e.g. an Easter fair) from the admin page without changing code. |
| Publicity | Event page with dates, opening hours, description and an OpenStreetMap map. |
| Catalogue of stalls | Public directory of approved stalls with category filter. |
| Site plan | Interactive floor plan of pitches; booked pitches are coloured by category. |
| What's on | Programme of the event (lights switch-on, music, Santa's grotto), managed by organisers. |
| Applications for stalls | Trader accounts, application form with server-side validation and confirmation, status tracking, withdraw. |
| Organiser dashboard | Review, approve (with pitch) or reject applications with a note; stats; manage pitches and visibility. |
| Payment via third party | Approved traders see a "Pay with Stripe" button (Stripe Payment Link, test mode); organisers record the payment status. |
| Communication | Organisers post messages that appear on the dashboard of every trader who applied to that event. |
| Data protection (GDPR) | Consent checkbox with timestamp, privacy notice, download my data (JSON), delete my account, Row Level Security so users only see their own data. |
| Tracking | Optional cookieless Umami analytics with custom events on the "Apply" and "Pay" buttons. |

## Run it locally

1. Install Node.js 20 or newer.
2. Create a free project at https://supabase.com (region: EU – Frankfurt `eu-central-1`, used by the live project).
3. In Supabase, open **SQL Editor**, paste the contents of `supabase/schema.sql` and click **Run**.
   This creates the tables and two example events (Christmas market and Easter fair).
   For a project created before 1 Dec 2026, also run `supabase/migrations/002_fee_snapshot_and_atomic_decisions.sql`.
4. In Supabase, open **Authentication → Sign In / Providers → Email** and switch **Confirm email** off (simpler for testing).
5. Copy `.env.local.example` to `.env.local` and fill in the values from **Project Settings → API**.
6. Install and start:

   ```bash
   npm install
   npm run dev
   ```

7. Open http://localhost:3000, create an account, then make yourself an organiser in the SQL Editor:

   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'YOUR-EMAIL');
   ```

### Optional: Stripe test payments

In the Stripe dashboard (test mode) create a **Payment Link**, then paste it into
**Admin → Event settings → Stripe payment link**. Use Stripe's test card `4242 4242 4242 4242`.

## Deploy

Import the GitHub repository in Vercel, add the same environment variables, and deploy.
In Supabase → Authentication → URL Configuration, set the Site URL to your Vercel address.

## Project structure

| Path | Purpose |
|---|---|
| `app/page.js` | Home: the next upcoming event |
| `app/events/` | All events, and each event's overview, stalls & site plan, programme and application form |
| `app/login/` | Sign in / create account |
| `app/dashboard/` | Trader dashboard: applications, payment, messages, my data |
| `app/api/my-data/` | Download my data (GDPR right of access) |
| `app/admin/` | Organiser dashboard and server actions |
| `app/privacy/` | Privacy notice |
| `components/` | Header, event navigation, event home, site plan |
| `lib/events.js` | Loading events and shared helpers |
| `lib/supabase/` | Supabase clients for server and middleware |
| `supabase/schema.sql` | Tables, seed data, triggers and Row Level Security policies |

## Credits

Photographs: Gundula Vogel and Aleksandra S on Pexels (Pexels Licence). Map © OpenStreetMap contributors.
