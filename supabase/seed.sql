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

-- Practice trainer and owner, to try both views of the members' area (decision 0027).
-- example.com is reserved for examples, so these addresses can never reach a real person.

-- Practice trainer. Fake account, this computer only.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
) values (
  '00000000-0000-0000-0000-000000000000',
  '00000000-0000-4000-8000-000000000002',
  'authenticated',
  'authenticated',
  'trainer@example.com',
  extensions.crypt('123456', extensions.gen_salt('bf')),
  now(),
  '{"provider": "email", "providers": ["email"]}',
  '{}',
  now(),
  now(),
  '', '', '', ''
);

insert into auth.identities (
  id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
) values (
  '00000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000002',
  'email',
  '{"sub": "00000000-0000-4000-8000-000000000002", "email": "trainer@example.com", "email_verified": true}',
  now(),
  now(),
  now()
);

-- Practice owner. Fake account, this computer only.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
) values (
  '00000000-0000-0000-0000-000000000000',
  '00000000-0000-4000-8000-000000000003',
  'authenticated',
  'authenticated',
  'owner@example.com',
  extensions.crypt('123456', extensions.gen_salt('bf')),
  now(),
  '{"provider": "email", "providers": ["email"]}',
  '{}',
  now(),
  now(),
  '', '', '', ''
);

insert into auth.identities (
  id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
) values (
  '00000000-0000-4000-8000-000000000003',
  '00000000-0000-4000-8000-000000000003',
  '00000000-0000-4000-8000-000000000003',
  'email',
  '{"sub": "00000000-0000-4000-8000-000000000003", "email": "owner@example.com", "email_verified": true}',
  now(),
  now(),
  now()
);

update public.profiles set role = 'trainer' where id = '00000000-0000-4000-8000-000000000002';
update public.profiles set role = 'owner' where id = '00000000-0000-4000-8000-000000000003';
