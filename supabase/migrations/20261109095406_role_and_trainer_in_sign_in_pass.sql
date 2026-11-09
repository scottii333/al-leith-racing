-- Real sign-in (decision 0028): the sign-in pass tells the app who the person is, so the app never
-- reads the database for it. The system admin sets these columns through our API, never an app.

-- The person's full name, shown on their Account. Trainers use their name from the team.
alter table public.profiles add column full_name text;

-- Which trainer on the team this account is (for example "burke"). Only trainers have one, and
-- one trainer has one account.
alter table public.profiles add column trainer_key text;

alter table public.profiles
  add constraint profiles_trainer_key_matches_role
  check ((role = 'trainer') = (trainer_key is not null));

alter table public.profiles
  add constraint profiles_trainer_key_format
  check (trainer_key ~ '^[a-z]{2,30}$');

create unique index profiles_one_account_per_trainer on public.profiles (trainer_key);

alter table public.profiles
  add constraint profiles_full_name_length
  check (char_length(full_name) between 1 and 120);

comment on column public.profiles.full_name is 'The full name shown on the person''s Account. Set by the system admin.';
comment on column public.profiles.trainer_key is 'For a trainer account: which trainer on the team it is. Set by the system admin.';

-- Runs each time a sign-in pass is made or refreshed, and adds the role, the trainer and the name.
-- It only reads profiles and runs as Supabase's own sign-in service, never as an app user.
create function public.custom_access_token_hook(event jsonb)
  returns jsonb
  language plpgsql
  stable
  set search_path = ''
as $$
declare
  claims jsonb := event -> 'claims';
  profile record;
begin
  select role, trainer_key, full_name
    into profile
    from public.profiles
    where id = (event ->> 'user_id')::uuid;

  claims := jsonb_set(claims, '{app_role}', coalesce(to_jsonb(profile.role), to_jsonb('user'::text)));
  claims := jsonb_set(claims, '{trainer_key}', coalesce(to_jsonb(profile.trainer_key), 'null'::jsonb));
  claims := jsonb_set(claims, '{full_name}', coalesce(to_jsonb(profile.full_name), 'null'::jsonb));

  return jsonb_set(event, '{claims}', claims);
end;
$$;

comment on function public.custom_access_token_hook(jsonb) is
  'Adds app_role, trainer_key and full_name to the sign-in pass. Only the sign-in service may run it.';

-- Only Supabase's sign-in service may run the hook and read profiles for it.
grant usage on schema public to supabase_auth_admin;
grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;
revoke execute on function public.custom_access_token_hook(jsonb) from public, anon, authenticated;

grant select on table public.profiles to supabase_auth_admin;

create policy "The sign-in service can read profiles to build the pass"
  on public.profiles
  for select
  to supabase_auth_admin
  using (true);
