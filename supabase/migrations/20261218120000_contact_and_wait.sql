-- Optional restaurant contact text and per-item waiting time.
-- Run after 20261218000000_init.sql. Safe to run more than once.
alter table public.restaurants add column if not exists contact text;
alter table public.menu_items add column if not exists wait_minutes int check (wait_minutes between 0 and 240);
