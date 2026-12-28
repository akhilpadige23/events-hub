-- =============================================================================
-- MRDU Portal (CampusEvents) — Seed Data (6 Realistic Future Events)
-- File: supabase/seed.sql
--
-- INSTRUCTIONS:
-- 1. First create a host account via /host/signup (or Supabase Auth).
-- 2. Approve that user in Supabase Dashboard -> Table Editor -> profiles
--    by changing their `role` from 'host_pending' to 'host'.
-- 3. Copy that host user's UUID from profiles.id.
-- 4. Replace 'REPLACE_WITH_HOST_USER_UUID' below with the real UUID.
-- 5. Run this script in Supabase Dashboard -> SQL Editor.
-- =============================================================================

with host_ref as (
  select 'REPLACE_WITH_HOST_USER_UUID'::uuid as host_id
)
insert into public.events (
  host_id,
  title,
  description,
  category,
  event_date,
  event_time,
  venue,
  registration_deadline,
  total_seats,
  image_url,
  status
)
select
  h.host_id,
  v.title,
  v.description,
  v.category,
  v.event_date,
  v.event_time,
  v.venue,
  v.registration_deadline,
  v.total_seats,
  v.image_url,
  v.status
from host_ref h
cross join (
  values
    (
      'MRDU HackSprint 2027 — 24hr Hackathon',
      'Team up to build real-world campus solutions across AI, Web, FinTech, and Sustainability. Mentors from industry, snacks provided, and prizes worth ₹75,000 for top teams.',
      'Technical',
      current_date + interval '18 days',
      '09:00'::time,
      'Main Innovation Lab, Block C',
      (current_date + interval '15 days')::timestamptz + interval '23 hours 59 minutes',
      120,
      'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80',
      'published'
    ),
    (
      'Rhythm & Raag: Annual Cultural Night',
      'An evening celebrating music, classical dance, band battles, and theatrical performances by MRDU students. Open to all departments — grab your seat early!',
      'Cultural',
      current_date + interval '25 days',
      '17:30'::time,
      'University Open Air Amphitheatre',
      (current_date + interval '23 days')::timestamptz + interval '18 hours',
      300,
      'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80',
      'published'
    ),
    (
      'Inter-Department Futsal Championship',
      'Fast-paced 5-a-side knockouts across all departments. Register your individual spectator or player slot and bring your squad spirit to the turf.',
      'Sports',
      current_date + interval '12 days',
      '07:30'::time,
      'MRDU Sports Complex — Turf 1',
      (current_date + interval '10 days')::timestamptz + interval '20 hours',
      80,
      'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1200&q=80',
      'published'
    ),
    (
      'Hands-On UI/UX Design with Figma',
      'Learn wireframing, auto-layout, design systems, and interactive prototyping from scratch. Bring your laptop — you will leave with a polished mobile app prototype.',
      'Workshops',
      current_date + interval '9 days',
      '14:00'::time,
      'Seminar Hall 2, Academic Block A',
      (current_date + interval '7 days')::timestamptz + interval '23 hours 59 minutes',
      60,
      'https://images.unsplash.com/photo-1531403009284-440f080d1e12?auto=format&fit=crop&w=1200&q=80',
      'published'
    ),
    (
      'Shutterbugs Campus Photo Walk',
      'Join the Photography Club for a golden-hour campus walk exploring composition, street portraits, and mobile color grading. All cameras and smartphones welcome.',
      'Clubs',
      current_date + interval '6 days',
      '16:30'::time,
      'Central Lawn Fountain (Meetup Point)',
      (current_date + interval '5 days')::timestamptz + interval '20 hours',
      35,
      'https://images.unsplash.com/photo-1452587925148-ce544e77e70d?auto=format&fit=crop&w=1200&q=80',
      'published'
    ),
    (
      'Cloud & DevOps Bootcamp: Docker to Vercel',
      'Practical deployment session covering containers, CI/CD pipelines, environment security, and zero-downtime releases for student full-stack projects.',
      'Technical',
      current_date + interval '32 days',
      '10:00'::time,
      'Computer Center 4, Block B',
      (current_date + interval '29 days')::timestamptz + interval '23 hours 59 minutes',
      50,
      'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
      'published'
    )
) as v(
  title,
  description,
  category,
  event_date,
  event_time,
  venue,
  registration_deadline,
  total_seats,
  image_url,
  status
);
