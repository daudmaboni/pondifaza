-- Admins can log in with a full password instead of the 4-digit PIN.
alter table public.users add column if not exists password_hash text;
comment on column public.users.password_hash is 'bcrypt hash of an admin password. Admins with a password must log in at /ingia/admin; customers use the 4-digit PIN.';
