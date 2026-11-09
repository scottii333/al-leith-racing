-- FAKE DEVELOPMENT DATA. Runs only on this computer, on `supabase db reset`.
-- It is never applied to the deployed project: deployed databases get migrations only.
-- The weak password below is for practice. A deployed admin is created separately with a strong one.

-- The system admin for development. Fixed id so the seed gives the same result every time.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
) values (
  '00000000-0000-0000-0000-000000000000',
  '00000000-0000-4000-8000-000000000001',
  'authenticated',
  'authenticated',
  'it01@midline-investment.com',
  extensions.crypt('123456', extensions.gen_salt('bf')),
  now(),
  '{"provider": "email", "providers": ["email"]}',
  '{}',
  now(),
  now(),
  '', '', '', ''
);

-- Sign-in by email and password needs a matching "identity" row.
insert into auth.identities (
  id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
) values (
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000001',
  'email',
  '{"sub": "00000000-0000-4000-8000-000000000001", "email": "it01@midline-investment.com", "email_verified": true}',
  now(),
  now(),
  now()
);

-- The profile was created automatically with the lowest role. Promote this one account.
update public.profiles
set role = 'system_admin'
where id = '00000000-0000-4000-8000-000000000001';

-- Practice trainers and one practice owner, to try each view of the members' area (decision 0027).
-- example.com is reserved for examples, so these addresses can never reach a real person.
-- Password for all of them: 1234567890 (practice only). In real life the system admin invites people.
-- trainer1 to trainer14 follow the team from A to Z; local-accounts.md lists which trainer is which.
with accounts (id, email, role) as (
  select
    format('00000000-0000-4000-8000-0000000001%s', lpad(n::text, 2, '0'))::uuid,
    format('trainer%s@example.com', n),
    'trainer'::public.app_role
  from generate_series(1, 14) as n
  union all
  select '00000000-0000-4000-8000-000000000200'::uuid, 'khadija@example.com', 'owner'::public.app_role
),
new_users as (
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  )
  select
    '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email,
    extensions.crypt('1234567890', extensions.gen_salt('bf')), now(),
    '{"provider": "email", "providers": ["email"]}', '{}', now(), now(),
    '', '', '', ''
  from accounts
  returning id, email
)
insert into auth.identities (
  id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
)
select
  id, id, id::text, 'email',
  jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true),
  now(), now(), now()
from new_users;

-- Each profile was created automatically as "user" (no access). Give the practice accounts their
-- role, and link each trainer account to its trainer on the team (A to Z by full name).
update public.profiles as p
set role = 'trainer', trainer_key = t.trainer_key
from (values
  ('00000000-0000-4000-8000-000000000101'::uuid, 'harmash'),  -- trainer1: Ahmad Bin Harmash
  ('00000000-0000-4000-8000-000000000102'::uuid, 'mehairbi'),  -- trainer2: Ahmed Al Mehairbi
  ('00000000-0000-4000-8000-000000000103'::uuid, 'cintra'),  -- trainer3: Antonio Cintra
  ('00000000-0000-4000-8000-000000000104'::uuid, 'watrigant'),  -- trainer4: Damien de Watrigant
  ('00000000-0000-4000-8000-000000000105'::uuid, 'watson'),  -- trainer5: Doug Watson
  ('00000000-0000-4000-8000-000000000106'::uuid, 'monfort'),  -- trainer6: François Monfort
  ('00000000-0000-4000-8000-000000000107'::uuid, 'bietolini'),  -- trainer7: Gianluca Bietolini
  ('00000000-0000-4000-8000-000000000108'::uuid, 'hadhrami'),  -- trainer8: Ibrahim Al Hadhrami
  ('00000000-0000-4000-8000-000000000109'::uuid, 'reynier'),  -- trainer9: Jérôme Reynier
  ('00000000-0000-4000-8000-000000000110'::uuid, 'olascoaga'),  -- trainer10: Julio Olascoaga
  ('00000000-0000-4000-8000-000000000111'::uuid, 'burke'),  -- trainer11: Karl Burke
  ('00000000-0000-4000-8000-000000000112'::uuid, 'alaoui'),  -- trainer12: Tahnon Alaoui
  ('00000000-0000-4000-8000-000000000113'::uuid, 'fourcy'),  -- trainer13: Thomas Fourcy
  ('00000000-0000-4000-8000-000000000114'::uuid, 'demeaulte')  -- trainer14: Xavier Thomas-Demeaulte
) as t (id, trainer_key)
where p.id = t.id;

update public.profiles
set role = 'owner', full_name = 'Khadija'
where id = '00000000-0000-4000-8000-000000000200';

update public.profiles
set full_name = 'Practice System Admin'
where id = '00000000-0000-4000-8000-000000000001';
