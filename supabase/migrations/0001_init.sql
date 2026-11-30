-- PondiFaza initial schema.
-- Design choice: the browser never talks to the database. Every read and write
-- goes through Next.js server code using the service-role key, which checks the
-- session and VIP access itself. RLS is still ON for every table with NO
-- policies, so the public anon key can read nothing even if it leaks.

create extension if not exists pgcrypto;

-- Users -----------------------------------------------------------------------
create table public.users (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 40),
  phone text not null unique check (phone ~ '^\+255[67][0-9]{8}$'),
  is_admin boolean not null default false,
  pin_hash text,
  failed_pins integer not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now()
);

create table public.otp_codes (
  phone text primary key,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0,
  sent_at timestamptz not null default now()
);

-- Slips and picks -------------------------------------------------------------
create type public.tier as enum ('free', 'vip');
create type public.pick_state as enum ('pending', 'won', 'lost', 'void');

create table public.slips (
  id uuid primary key default gen_random_uuid(),
  slip_date date not null,
  tier public.tier not null,
  status public.pick_state not null default 'pending',
  published_at timestamptz not null default now(),
  first_kickoff_at timestamptz not null,
  created_by uuid references public.users(id),
  unique (slip_date, tier),
  -- A slip can only be published before its first match starts.
  check (published_at < first_kickoff_at)
);

create table public.picks (
  id uuid primary key default gen_random_uuid(),
  slip_id uuid not null references public.slips(id) on delete restrict,
  fixture_id bigint not null,
  league text not null,
  home text not null,
  away text not null,
  kickoff_at timestamptz not null,
  selection jsonb not null,
  odds numeric(8,2) not null check (odds > 1),
  state public.pick_state not null default 'pending',
  home_goals integer,
  away_goals integer,
  review_reason text,
  settled_at timestamptz,
  position smallint not null default 0,
  unique (slip_id, fixture_id)
);

create index picks_pending_idx on public.picks (kickoff_at) where state = 'pending';
create index slips_date_idx on public.slips (slip_date desc);

-- Picks are locked once their match starts. After kickoff only the result
-- columns may change (that is the results engine or a logged admin review).
create or replace function public.guard_pick_update() returns trigger
language plpgsql as $$
begin
  if now() >= old.kickoff_at and (
       new.selection is distinct from old.selection or
       new.odds is distinct from old.odds or
       new.fixture_id is distinct from old.fixture_id or
       new.kickoff_at is distinct from old.kickoff_at or
       new.slip_id is distinct from old.slip_id) then
    raise exception 'Pick % is locked: its match has started', old.id;
  end if;
  return new;
end $$;

create trigger picks_locked_after_kickoff
before update on public.picks
for each row execute function public.guard_pick_update();

create or replace function public.forbid_delete() returns trigger
language plpgsql as $$
begin
  raise exception 'Published % rows cannot be deleted', tg_table_name;
end $$;

create trigger slips_no_delete before delete on public.slips
for each row execute function public.forbid_delete();
create trigger picks_no_delete before delete on public.picks
for each row execute function public.forbid_delete();

-- Recompute a slip from its picks in one statement (atomic).
create or replace function public.recompute_slip(p_slip uuid) returns public.pick_state
language plpgsql as $$
declare
  v public.pick_state;
begin
  select case
    when bool_or(state = 'lost') then 'lost'
    when bool_or(state = 'pending') then 'pending'
    when bool_and(state = 'void') then 'void'
    else 'won' end::public.pick_state
  into v from public.picks where slip_id = p_slip;

  update public.slips set status = coalesce(v, 'pending') where id = p_slip;
  return v;
end $$;

-- Subscriptions and payments --------------------------------------------------
create type public.payment_status as enum ('pending', 'paid', 'rejected');

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id),
  plan text not null check (plan in ('wiki', 'mwezi')),
  amount_tzs integer not null check (amount_tzs > 0),
  reference text not null unique,          -- transaction ID; unique stops double use
  status public.payment_status not null default 'pending',
  note text,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references public.users(id)
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  payment_id uuid unique references public.payments(id),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create index subscriptions_user_idx on public.subscriptions (user_id, ends_at desc);

-- Confirm a payment and grant VIP in one transaction. A renewal before expiry
-- starts when the current VIP ends, so nobody loses paid days.
create or replace function public.confirm_payment(p_payment uuid, p_admin uuid, p_days integer)
returns public.subscriptions
language plpgsql as $$
declare
  pay public.payments;
  start_at timestamptz;
  sub public.subscriptions;
begin
  select * into pay from public.payments where id = p_payment for update;
  if pay.id is null then raise exception 'Payment not found'; end if;
  if pay.status <> 'pending' then raise exception 'Payment already %', pay.status; end if;

  select greatest(now(), coalesce(max(ends_at), now())) into start_at
  from public.subscriptions where user_id = pay.user_id;

  update public.payments
     set status = 'paid', decided_at = now(), decided_by = p_admin
   where id = p_payment;

  insert into public.subscriptions (user_id, starts_at, ends_at, payment_id)
  values (pay.user_id, start_at, start_at + make_interval(days => p_days), p_payment)
  returning * into sub;

  return sub;
end $$;

-- Audit log (append-only for the app) -------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.users(id),
  action text not null,
  entity text not null,
  entity_id text not null,
  before_data jsonb,
  after_data jsonb,
  reason text,
  created_at timestamptz not null default now()
);

create trigger audit_no_delete before delete on public.audit_log
for each row execute function public.forbid_delete();

create or replace function public.forbid_update() returns trigger
language plpgsql as $$
begin
  raise exception 'audit_log is append-only';
end $$;

create trigger audit_no_update before update on public.audit_log
for each row execute function public.forbid_update();

-- Lock everything down for anon/authenticated roles ----------------------------
alter table public.users enable row level security;
alter table public.otp_codes enable row level security;
alter table public.slips enable row level security;
alter table public.picks enable row level security;
alter table public.payments enable row level security;
alter table public.subscriptions enable row level security;
alter table public.audit_log enable row level security;
-- No policies on purpose: only the service role (server) can read or write.
