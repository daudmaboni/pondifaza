-- Manual payments: the numbers customers send money to, managed from the admin.
create table if not exists public.pay_methods (
  id uuid primary key default gen_random_uuid(),
  network text not null check (network in ('mpesa', 'mixx', 'airtel', 'halopesa', 'lipa')),
  number text not null check (char_length(number) between 3 and 20),
  account_name text not null check (char_length(account_name) between 2 and 60),
  enabled boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.pay_methods enable row level security;
-- No policies on purpose: only the service role (server) can read or write.

-- Which network the customer paid with, and the number they paid from,
-- so the admin can match the payment quickly.
alter table public.payments add column if not exists network text;
alter table public.payments add column if not exists payer_phone text;
