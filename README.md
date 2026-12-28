# Events Hub

A full-stack college event discovery, seat booking, and host management platform built with **React + Vite + Tailwind CSS** and **Supabase (Postgres, Auth, Row Level Security)**.

**Live Demo:** https://events-hub-theta.vercel.app

## Features
- **Separate Student & Host Auth Portals** (`/student/login`, `/student/signup`, `/host/login`, `/host/signup`) with email confirmation redirect handling (`/auth/callback`) and role-based routing.
- **Role Security Enforced in Postgres** — `profiles.role` (`student`, `host_pending`, `host`, `admin`) can only be set to `student` or `host_pending` on signup; client updates cannot modify `role`.
- **Student Portal:** Home hero & search, Browse/Filter Events (past events hidden), Event Details with announcements & atomic seat booking, **My Passes** (stat cards, All/Upcoming/Past tabs, search, category filter, cancel pass, printable **QR code pass**), notifications bell, and profile editor.
- **Host Portal:** Analytics dashboard (total events, upcoming, registrations, seats filled %, attendance rate), My Events CRUD (Publish/Unpublish, Edit, Delete confirmation), Event Registrations roster, **CSV Export**, **QR / Registration ID Check-in**, and **Post Announcement** (auto-notifies all confirmed students via trigger).
- **Minimal Admin Portal** (`/admin`, `/admin/hosts`): Approve/reject pending host accounts, remove any event, view all users.

## Local Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your Supabase publishable (`anon`) key:
   ```env
   VITE_SUPABASE_URL=https://yategpzljcpeyinpavoa.supabase.co
   VITE_SUPABASE_ANON_KEY=your_publishable_anon_key
   VITE_ENFORCE_COLLEGE_DOMAIN=false
   ```
3. Run `supabase/migrations/001_initial_schema.sql` in **Supabase Dashboard → SQL Editor**.
4. Approve a host user in **Table Editor → `profiles`** (change `role` from `host_pending` to `host`), then optionally run `supabase/seed.sql` after replacing `REPLACE_WITH_HOST_USER_UUID`.
5. Start the dev server:
   ```bash
   npm run dev
   ```

## Database Design (Interview Notes)
- **`profiles`**: 1:1 with `auth.users(id)`. Stores role (`student`, `host_pending`, `host`, `admin`) plus student fields (`student_id`, `department`, `year`) and host org fields (`phone`, `host_type`, `organization_name`, `organization_description`). Protected by a `BEFORE UPDATE` trigger (`prevent_profile_role_change`) so users cannot escalate their own privileges.
- **`events`**: Linked to `profiles(id)` via `host_id`. Check constraints guarantee `total_seats > 0` and `registration_deadline::date <= event_date`.
- **`registrations`**: Join table between `events` and `profiles` with a `UNIQUE (event_id, student_id)` constraint, unique `qr_code` token, and `checked_in` / `checked_in_at` columns. Bookings go through the atomic `register_for_event()` PL/pgSQL RPC which locks the event row (`FOR UPDATE`) to prevent overbooking race conditions and enforces published status, future date, deadline, and seat limits inside the database.
- **`announcements` & `notifications`**: Inserting an announcement fires an `AFTER INSERT` trigger that fans out notification rows to every student with a confirmed registration on that event.
- **Row Level Security (RLS)** is enabled on all 5 tables; `events_with_stats` computes `seats_left`, `confirmed_count`, and `checked_in_count` via `SECURITY DEFINER` helpers without leaking private student emails or phones.

## Screenshots
Capture these pages to showcase in your portfolio or GitHub README:
1. **Home Page** (`/`) — Hero, search bar, category chips, featured upcoming events.
2. **Browse Events** (`/events`) — Card grid with search, category filters, and seats left.
3. **Event Details** (`/events/:id`) — Banner, description, seats progress bar, deadline, announcements, and Register button.
4. **Student My Passes** (`/student/passes`) — Stat cards, All/Upcoming/Past tabs, and printable QR code pass modal.
5. **Host Dashboard** (`/host/dashboard`) — Analytics cards (total events, upcoming, registrations, seats filled %, attendance rate).
6. **Host Event Form & My Events** (`/host/events`, `/host/events/new`) — Create/edit form, publish toggle, delete confirmation.
7. **Event Registrations & Check-In** (`/host/events/:id/registrations`) — Roster table, QR check-in bar, announcement box, and CSV export.
8. **Admin Host Approvals** (`/admin/hosts`) — Approve/reject pending host accounts.
9. **Mobile View** — Responsive sidebar drawer and single-column event cards.

## Deployment (Vercel / Netlify)
1. Push this repo to GitHub (`.env` is gitignored).
2. Import into **Vercel** or **Netlify**:
   - Build command: `npm run build`
   - Output directory: `dist`
3. Add environment variables in the host dashboard:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_ENFORCE_COLLEGE_DOMAIN` (`true` or `false`)
4. In **Supabase Dashboard → Authentication → URL Configuration**:
   - Set **Site URL** to your deployed URL (e.g. `https://your-app.vercel.app`).
   - Add `https://your-app.vercel.app/auth/callback` and `http://localhost:5173/auth/callback` to **Redirect URLs**.
5. SPA routing rewrites are already included (`vercel.json` for Vercel and `public/_redirects` for Netlify).
