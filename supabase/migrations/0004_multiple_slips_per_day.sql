-- The admin can post more than one slip per tier per day.
alter table public.slips drop constraint if exists slips_slip_date_tier_key;
-- Keep day lookups fast now that the unique index is gone.
create index if not exists slips_date_tier_idx on public.slips (slip_date, tier, published_at);
