-- Optional setup after running migrations.

-- 1) Restrict sign-ups to your university domains (empty table = allow any domain):
-- insert into public.allowed_email_domains (domain) values ('university.edu');

-- 2) Create the first admin: sign up normally in the app, then run (in the SQL editor,
--    which runs as the database owner and bypasses the role guard):
-- update public.profiles set role = 'admin' where email = 'you@university.edu';
