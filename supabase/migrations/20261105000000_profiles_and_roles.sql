-- Who a person is in our system: one profile per sign-in account, with a role.
-- Roles stay at two until a screen really needs more (see mobile/docs/decisions/0017).

create type public.app_role as enum ('system_admin', 'user');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'user',
  created_at timestamptz not null default now()
);

comment on table public.profiles is 'One row per sign-in account. The role says what the person may do.';

-- Row Level Security: the database itself refuses anything not allowed below.
alter table public.profiles enable row level security;

-- A signed-in person may read only their own profile.
create policy "A person can read their own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

-- There is deliberately no insert, update or delete rule: nobody can change a role from an app.
-- Only our server (with the service key) and migrations can. Remove the default rights too.
revoke all on public.profiles from anon;
revoke insert, update, delete on public.profiles from authenticated;

-- Every new account gets a profile with the lowest role, so nobody starts as an admin by accident.
create function public.create_profile_for_new_user()
  returns trigger
  language plpgsql
  security definer
  set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

revoke execute on function public.create_profile_for_new_user() from public, anon, authenticated;

create trigger create_profile_after_sign_up
  after insert on auth.users
  for each row execute function public.create_profile_for_new_user();
