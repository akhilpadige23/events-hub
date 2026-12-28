-- =============================================================================
-- MRDU Portal (CampusEvents) — Initial Schema, Triggers, Functions & RLS
-- File: supabase/migrations/001_initial_schema.sql
--
-- Run this entire script in: Supabase Dashboard -> SQL Editor -> New Query
-- Safe to run on a fresh Supabase project (uses IF NOT EXISTS / OR REPLACE).
-- =============================================================================

-- Enable pgcrypto for gen_random_uuid() and secure QR token generation
create extension if not exists pgcrypto;

-- =============================================================================
-- 1. TABLES
-- =============================================================================

-- 1.1 Profiles (extends auth.users, 1 row per user, 1 role per account)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null unique,
  role text not null default 'student'
    check (role in ('student', 'host_pending', 'host', 'admin')),

  -- Student fields
  student_id text,
  department text,
  year text,

  -- Host / Organization fields
  phone text,
  host_type text check (host_type is null or host_type in ('Club', 'Department', 'Student Body', 'Faculty')),
  club_name text,
  organization_name text,
  organization_description text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 1.2 Events
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 3),
  description text not null default '',
  category text not null check (category in ('Technical', 'Cultural', 'Sports', 'Workshops', 'Clubs')),
  event_date date not null,
  event_time time not null,
  venue text not null check (char_length(trim(venue)) >= 2),
  registration_deadline timestamptz not null,
  total_seats integer not null check (total_seats > 0),
  image_url text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint deadline_before_event_date check (registration_deadline::date <= event_date)
);

-- 1.3 Registrations (student event passes)
create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled')),
  qr_code text not null unique default ('MRDU-' || upper(encode(gen_random_bytes(8), 'hex'))),
  checked_in boolean not null default false,
  checked_in_at timestamptz,
  registered_at timestamptz not null default now(),
  constraint unique_event_student unique (event_id, student_id)
);

-- 1.4 Announcements (host broadcasts to registered students of an event)
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  host_id uuid not null references public.profiles(id) on delete cascade,
  message text not null check (char_length(trim(message)) >= 1),
  created_at timestamptz not null default now()
);

-- 1.5 Notifications (per-user confirmations & event announcements)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  message text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Helpful indexes for performance
create index if not exists idx_events_host_id on public.events(host_id);
create index if not exists idx_events_status_date on public.events(status, event_date);
create index if not exists idx_events_category on public.events(category);
create index if not exists idx_registrations_event_id on public.registrations(event_id);
create index if not exists idx_registrations_student_id on public.registrations(student_id);
create index if not exists idx_registrations_qr_code on public.registrations(qr_code);
create index if not exists idx_announcements_event_id on public.announcements(event_id);
create index if not exists idx_notifications_user_read on public.notifications(user_id, read);

-- =============================================================================
-- 2. HELPER FUNCTIONS (SECURITY DEFINER with fixed search_path)
-- =============================================================================

create or replace function public.get_my_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.is_approved_host()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'host'
  );
$$;

-- Returns seats remaining for an event
create or replace function public.get_seats_left(p_event_id uuid)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select greatest(
    0,
    e.total_seats - coalesce((
      select count(*)::integer
      from public.registrations r
      where r.event_id = e.id and r.status = 'confirmed'
    ), 0)
  )
  from public.events e
  where e.id = p_event_id;
$$;

-- Returns true if the current user is the owning host of the given event
create or replace function public.is_event_host(p_event_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.events e
    where e.id = p_event_id and e.host_id = auth.uid()
  );
$$;

-- Safe public host display helpers (never exposes email, phone, or student_id)
create or replace function public.get_host_display_name(p_host_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(organization_name, club_name, full_name)
  from public.profiles
  where id = p_host_id;
$$;

create or replace function public.get_host_type(p_host_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select host_type
  from public.profiles
  where id = p_host_id;
$$;

create or replace function public.get_checked_in_count(p_event_id uuid)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::integer
  from public.registrations
  where event_id = p_event_id
    and status = 'confirmed'
    and checked_in = true;
$$;

-- =============================================================================
-- 3. VIEWS (computed seats_left and confirmed_count)
-- =============================================================================

create or replace view public.events_with_stats
with (security_invoker = true) as
select
  e.*,
  public.get_host_display_name(e.host_id) as organization_display_name,
  public.get_host_type(e.host_id) as host_type,
  public.get_seats_left(e.id) as seats_left,
  greatest(0, e.total_seats - public.get_seats_left(e.id)) as confirmed_count,
  public.get_checked_in_count(e.id) as checked_in_count
from public.events e;

-- =============================================================================
-- 4. TRIGGERS (Auto-profile, Role lock, Updated-at, Announcement notifications)
-- =============================================================================

-- 4.1 Keep updated_at current
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_events_updated_at on public.events;
create trigger trg_events_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

-- 4.2 Auto-create profile on auth.users signup.
-- SECURITY: Client metadata can ONLY request 'host_pending' at most.
-- Any attempt to pass 'host' or 'admin' is forced to 'student'.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_requested_role text;
  v_assigned_role text;
  v_host_type text;
begin
  v_requested_role := coalesce(new.raw_user_meta_data->>'requested_role', 'student');

  -- Strictly restrict client-requested role to 'student' or 'host_pending'
  if v_requested_role = 'host_pending' then
    v_assigned_role := 'host_pending';
  else
    v_assigned_role := 'student';
  end if;

  v_host_type := new.raw_user_meta_data->>'host_type';
  if v_host_type not in ('Club', 'Department', 'Student Body', 'Faculty') then
    v_host_type := null;
  end if;

  insert into public.profiles (
    id,
    full_name,
    email,
    role,
    student_id,
    department,
    year,
    phone,
    host_type,
    club_name,
    organization_name,
    organization_description
  ) values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)),
    lower(new.email),
    v_assigned_role,
    nullif(trim(coalesce(new.raw_user_meta_data->>'student_id', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data->>'department', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data->>'year', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data->>'phone', '')), ''),
    v_host_type,
    nullif(trim(coalesce(new.raw_user_meta_data->>'club_name', new.raw_user_meta_data->>'organization_name', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data->>'organization_name', new.raw_user_meta_data->>'club_name', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data->>'organization_description', '')), '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4.3 Prevent role/id/email privilege escalation on profile updates.
-- Only Supabase SQL Editor / service_role (where auth.uid() is null) OR an admin
-- can change a user's role.
create or replace function public.prevent_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.id is distinct from old.id then
    raise exception 'Cannot change profile id';
  end if;

  if new.role is distinct from old.role then
    -- Allow service_role / Supabase Dashboard SQL Editor (auth.uid() is null)
    -- or an authenticated admin user.
    if auth.uid() is not null and not public.is_admin() then
      raise exception 'Role changes are not permitted from client accounts. Contact an admin.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_prevent_profile_role_change on public.profiles;
create trigger trg_prevent_profile_role_change
  before update on public.profiles
  for each row execute function public.prevent_profile_role_change();

-- 4.4 Automatically notify confirmed students when a host posts an announcement
create or replace function public.notify_registered_students_on_announcement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event_title text;
begin
  select title into v_event_title from public.events where id = new.event_id;

  insert into public.notifications (user_id, message)
  select
    r.student_id,
    'Update for "' || coalesce(v_event_title, 'Event') || '": ' || new.message
  from public.registrations r
  where r.event_id = new.event_id
    and r.status = 'confirmed';

  return new;
end;
$$;

drop trigger if exists trg_notify_on_announcement on public.announcements;
create trigger trg_notify_on_announcement
  after insert on public.announcements
  for each row execute function public.notify_registered_students_on_announcement();

-- =============================================================================
-- 5. ATOMIC RPC FUNCTIONS (Enforce business rules in the database)
-- =============================================================================

-- 5.1 Register for an event (enforces published, future date, deadline, seats left, no duplicates)
create or replace function public.register_for_event(p_event_id uuid)
returns public.registrations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_event public.events%rowtype;
  v_existing public.registrations%rowtype;
  v_confirmed_count integer;
  v_result public.registrations%rowtype;
begin
  if v_user_id is null then
    raise exception 'You must be logged in to register for an event.';
  end if;

  -- Lock the event row to prevent overbooking under concurrent requests
  select * into v_event
  from public.events
  where id = p_event_id
  for update;

  if not found then
    raise exception 'Event not found.';
  end if;

  if v_event.status <> 'published' then
    raise exception 'This event is not open for registration.';
  end if;

  if v_event.event_date < current_date then
    raise exception 'This event has already ended.';
  end if;

  if v_event.registration_deadline < now() then
    raise exception 'Registration deadline has passed.';
  end if;

  -- Check if user already has a registration row
  select * into v_existing
  from public.registrations
  where event_id = p_event_id and student_id = v_user_id;

  if found and v_existing.status = 'confirmed' then
    raise exception 'You are already registered for this event.';
  end if;

  -- Check seats left
  select count(*)::integer into v_confirmed_count
  from public.registrations
  where event_id = p_event_id and status = 'confirmed';

  if v_confirmed_count >= v_event.total_seats then
    raise exception 'This event is full. No seats left.';
  end if;

  -- Insert new or re-confirm cancelled registration
  if found and v_existing.status = 'cancelled' then
    update public.registrations
    set
      status = 'confirmed',
      checked_in = false,
      checked_in_at = null,
      registered_at = now()
    where id = v_existing.id
    returning * into v_result;
  else
    insert into public.registrations (event_id, student_id, status)
    values (p_event_id, v_user_id, 'confirmed')
    returning * into v_result;
  end if;

  -- Create confirmation notification
  insert into public.notifications (user_id, message)
  values (
    v_user_id,
    'Registration confirmed for "' || v_event.title || '" on ' || to_char(v_event.event_date, 'DD Mon YYYY') || '. Pass ID: ' || v_result.qr_code
  );

  return v_result;
end;
$$;

-- 5.2 Cancel own registration
create or replace function public.cancel_registration(p_registration_id uuid)
returns public.registrations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_reg public.registrations%rowtype;
  v_event_title text;
begin
  if v_user_id is null then
    raise exception 'You must be logged in.';
  end if;

  select * into v_reg
  from public.registrations
  where id = p_registration_id and student_id = v_user_id;

  if not found then
    raise exception 'Registration not found.';
  end if;

  if v_reg.status = 'cancelled' then
    return v_reg;
  end if;

  update public.registrations
  set status = 'cancelled'
  where id = p_registration_id
  returning * into v_reg;

  select title into v_event_title from public.events where id = v_reg.event_id;

  insert into public.notifications (user_id, message)
  values (
    v_user_id,
    'Your pass for "' || coalesce(v_event_title, 'Event') || '" has been cancelled.'
  );

  return v_reg;
end;
$$;

-- 5.3 Host check-in by QR code or registration UUID
create or replace function public.check_in_registration(p_event_id uuid, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_trimmed text := trim(coalesce(p_code, ''));
  v_reg public.registrations%rowtype;
  v_student_name text;
  v_student_id text;
begin
  if v_user_id is null then
    raise exception 'Not authenticated.';
  end if;

  if not (public.is_event_host(p_event_id) or public.is_admin()) then
    raise exception 'Access denied: you do not host this event.';
  end if;

  select * into v_reg
  from public.registrations
  where event_id = p_event_id
    and (upper(qr_code) = upper(v_trimmed) or id::text = v_trimmed);

  if not found then
    raise exception 'No registration found matching "%" for this event.', v_trimmed;
  end if;

  if v_reg.status <> 'confirmed' then
    raise exception 'This pass was cancelled and cannot be checked in.';
  end if;

  select full_name, student_id into v_student_name, v_student_id
  from public.profiles
  where id = v_reg.student_id;

  if v_reg.checked_in then
    return jsonb_build_object(
      'already_checked_in', true,
      'registration_id', v_reg.id,
      'qr_code', v_reg.qr_code,
      'student_name', v_student_name,
      'student_id', v_student_id,
      'checked_in_at', v_reg.checked_in_at
    );
  end if;

  update public.registrations
  set checked_in = true, checked_in_at = now()
  where id = v_reg.id
  returning * into v_reg;

  return jsonb_build_object(
    'already_checked_in', false,
    'registration_id', v_reg.id,
    'qr_code', v_reg.qr_code,
    'student_name', v_student_name,
    'student_id', v_student_id,
    'checked_in_at', v_reg.checked_in_at
  );
end;
$$;

-- 5.4 Host/Admin attendee list for an event (returns safe student columns)
create or replace function public.get_event_registrations(p_event_id uuid)
returns table (
  registration_id uuid,
  event_id uuid,
  student_profile_id uuid,
  full_name text,
  email text,
  student_id text,
  department text,
  year text,
  status text,
  qr_code text,
  checked_in boolean,
  checked_in_at timestamptz,
  registered_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated.';
  end if;

  if not (public.is_event_host(p_event_id) or public.is_admin()) then
    raise exception 'Access denied: you can only view registrations for your own events.';
  end if;

  return query
  select
    r.id as registration_id,
    r.event_id,
    p.id as student_profile_id,
    p.full_name,
    p.email,
    p.student_id,
    p.department,
    p.year,
    r.status,
    r.qr_code,
    r.checked_in,
    r.checked_in_at,
    r.registered_at
  from public.registrations r
  join public.profiles p on p.id = r.student_id
  where r.event_id = p_event_id
  order by r.registered_at desc;
end;
$$;

-- 5.5 Admin approve or reject host request
create or replace function public.admin_set_host_role(p_user_id uuid, p_new_role text)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Access denied: admin role required.';
  end if;

  if p_new_role not in ('host', 'student', 'host_pending') then
    raise exception 'Invalid target role: %', p_new_role;
  end if;

  update public.profiles
  set role = p_new_role
  where id = p_user_id
  returning * into v_profile;

  if not found then
    raise exception 'User profile not found.';
  end if;

  insert into public.notifications (user_id, message)
  values (
    p_user_id,
    case
      when p_new_role = 'host' then 'Your host account has been approved! You can now access the Host Dashboard and create events.'
      when p_new_role = 'student' then 'Your host request was not approved. Your account has been set to Student.'
      else 'Your host request status was updated to Pending.'
    end
  );

  return v_profile;
end;
$$;

-- =============================================================================
-- 6. ROW LEVEL SECURITY (RLS) ON ALL TABLES
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.registrations enable row level security;
alter table public.announcements enable row level security;
alter table public.notifications enable row level security;

-- -----------------------------------------------------------------------------
-- 6.1 PROFILES policies
-- -----------------------------------------------------------------------------
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- No direct client DELETE or INSERT (profile rows are created by trigger only)

-- -----------------------------------------------------------------------------
-- 6.2 EVENTS policies
-- -----------------------------------------------------------------------------
-- Anyone (logged in or anonymous) can read published events.
-- Hosts can also read their own draft events. Admins can read all events.
drop policy if exists "events_select_published_or_owner" on public.events;
create policy "events_select_published_or_owner"
  on public.events for select
  using (
    status = 'published'
    or host_id = auth.uid()
    or public.is_admin()
  );

-- Only approved hosts (role = 'host') can create events, and ONLY with host_id = auth.uid().
-- host_pending and students have NO insert access.
drop policy if exists "events_insert_host_only" on public.events;
create policy "events_insert_host_only"
  on public.events for insert
  with check (
    public.is_approved_host()
    and host_id = auth.uid()
  );

-- Only owning approved host (or admin) can update events.
drop policy if exists "events_update_owner_only" on public.events;
create policy "events_update_owner_only"
  on public.events for update
  using (
    (public.is_approved_host() and host_id = auth.uid())
    or public.is_admin()
  )
  with check (
    (public.is_approved_host() and host_id = auth.uid())
    or public.is_admin()
  );

-- Only owning approved host (or admin) can delete events.
drop policy if exists "events_delete_owner_only" on public.events;
create policy "events_delete_owner_only"
  on public.events for delete
  using (
    (public.is_approved_host() and host_id = auth.uid())
    or public.is_admin()
  );

-- -----------------------------------------------------------------------------
-- 6.3 REGISTRATIONS policies
-- -----------------------------------------------------------------------------
-- Students can read ONLY their own registrations.
-- Hosts can read registrations ONLY for their own events.
-- Admins can read all registrations.
drop policy if exists "registrations_select_own_or_event_host" on public.registrations;
create policy "registrations_select_own_or_event_host"
  on public.registrations for select
  using (
    student_id = auth.uid()
    or public.is_event_host(event_id)
    or public.is_admin()
  );

-- Students can insert only their own registration if event is published,
-- date not passed, deadline not passed, and seats remain.
-- (Frontend uses register_for_event() RPC for atomic row-locked booking;
--  this policy also blocks direct forged REST inserts.)
drop policy if exists "registrations_insert_student_checked" on public.registrations;
create policy "registrations_insert_student_checked"
  on public.registrations for insert
  with check (
    student_id = auth.uid()
    and status = 'confirmed'
    and exists (
      select 1 from public.events e
      where e.id = event_id
        and e.status = 'published'
        and e.event_date >= current_date
        and e.registration_deadline >= now()
        and public.get_seats_left(e.id) > 0
    )
  );

-- Students can update (cancel) only their own registration.
-- Hosts can update check-in status only for registrations on their own events.
drop policy if exists "registrations_update_own_or_event_host" on public.registrations;
create policy "registrations_update_own_or_event_host"
  on public.registrations for update
  using (
    student_id = auth.uid()
    or public.is_event_host(event_id)
    or public.is_admin()
  )
  with check (
    student_id = auth.uid()
    or public.is_event_host(event_id)
    or public.is_admin()
  );

-- -----------------------------------------------------------------------------
-- 6.4 ANNOUNCEMENTS policies
-- -----------------------------------------------------------------------------
drop policy if exists "announcements_select_visible" on public.announcements;
create policy "announcements_select_visible"
  on public.announcements for select
  using (
    exists (
      select 1 from public.events e
      where e.id = event_id
        and (e.status = 'published' or e.host_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists "announcements_insert_event_host" on public.announcements;
create policy "announcements_insert_event_host"
  on public.announcements for insert
  with check (
    public.is_approved_host()
    and host_id = auth.uid()
    and public.is_event_host(event_id)
  );

drop policy if exists "announcements_delete_event_host" on public.announcements;
create policy "announcements_delete_event_host"
  on public.announcements for delete
  using (
    (public.is_approved_host() and host_id = auth.uid())
    or public.is_admin()
  );

-- -----------------------------------------------------------------------------
-- 6.5 NOTIFICATIONS policies
-- -----------------------------------------------------------------------------
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications for select
  using (user_id = auth.uid());

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
  on public.notifications for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- =============================================================================
-- 7. GRANTS (Required in addition to RLS policies on Supabase Postgres)
-- =============================================================================
grant usage on schema public to anon, authenticated;

grant select, update on public.profiles to authenticated;
grant select on public.events to anon, authenticated;
grant insert, update, delete on public.events to authenticated;
grant select, insert, update on public.registrations to authenticated;
grant select on public.announcements to anon, authenticated;
grant insert, delete on public.announcements to authenticated;
grant select, update on public.notifications to authenticated;

grant select on public.events_with_stats to anon, authenticated;
grant execute on function public.get_seats_left(uuid) to anon, authenticated;
grant execute on function public.get_host_display_name(uuid) to anon, authenticated;
grant execute on function public.get_host_type(uuid) to anon, authenticated;
grant execute on function public.get_checked_in_count(uuid) to anon, authenticated;
grant execute on function public.register_for_event(uuid) to authenticated;
grant execute on function public.cancel_registration(uuid) to authenticated;
grant execute on function public.check_in_registration(uuid, text) to authenticated;
grant execute on function public.get_event_registrations(uuid) to authenticated;
grant execute on function public.admin_set_host_role(uuid, text) to authenticated;

-- =============================================================================
-- 8. BACKFILL PROFILES FOR PRE-EXISTING auth.users (safe / idempotent)
-- =============================================================================
insert into public.profiles (
  id,
  full_name,
  email,
  role,
  student_id,
  department,
  year
)
select
  u.id,
  coalesce(nullif(trim(u.raw_user_meta_data->>'full_name'), ''), split_part(u.email, '@', 1)),
  lower(u.email),
  case
    when u.raw_user_meta_data->>'requested_role' = 'host_pending' then 'host_pending'
    else 'student'
  end,
  nullif(trim(coalesce(u.raw_user_meta_data->>'student_id', '')), ''),
  nullif(trim(coalesce(u.raw_user_meta_data->>'department', '')), ''),
  nullif(trim(coalesce(u.raw_user_meta_data->>'year', '')), '')
from auth.users u
where not exists (
  select 1 from public.profiles p where p.id = u.id
)
on conflict (id) do nothing;
