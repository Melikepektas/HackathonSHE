-- Optional setup. Run in the Supabase SQL editor AFTER all migrations.

-- 1) Restrict sign-ups to your university domains (an empty table allows any domain):
-- insert into public.allowed_email_domains (domain) values ('university.edu');

-- 2) Create the first admin. Sign up in the app first (as a student), then run:
-- update public.profiles set role = 'admin' where email = 'you@university.edu';
--
--    This works once migration 20261218120000_admin_bootstrap_fix.sql is applied, because the
--    SQL editor is a trusted context. On a database WITHOUT that migration, use:
-- begin;
-- alter table public.profiles disable trigger guard_profile_update;
-- update public.profiles set role = 'admin' where email = 'you@university.edu';
-- alter table public.profiles enable trigger guard_profile_update;
-- commit;
