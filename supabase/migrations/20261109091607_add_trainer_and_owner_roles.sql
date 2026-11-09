-- Two more roles for the members' area (asked for by the owner, 2026-11-09).
-- A trainer posts their own video updates and adds their own races and horses.
-- An owner sees every trainer's updates, races and horses.
-- "user" stays the default: a new account has no access until the system admin gives it a role.
-- Why: mobile/docs/decisions/0027-trainer-and-owner-roles.md

alter type public.app_role add value if not exists 'trainer';
alter type public.app_role add value if not exists 'owner';

comment on type public.app_role is
  'What a person may do. user: no access yet (the default). owner: sees every trainer. trainer: posts and manages their own updates, races and horses. system_admin: admin work through our API.';
