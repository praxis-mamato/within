-- Live group classes (cohorts). A seat is bought through a Stripe payment link and claimed in the app by
-- the claim-seat function, which checks the payment with Stripe. Members (and the hosts) can read the
-- member list of their own cohort and talk in its chat. Hosts are added by hand (role = 'host').
create table if not exists public.cohort_members (
  cohort_id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text not null,
  email text,
  role text not null default 'member' check (role in ('member', 'host')),
  stripe_session_id text unique,
  birth_details text,
  joined_at timestamptz not null default now(),
  primary key (cohort_id, user_id)
);
alter table public.cohort_members enable row level security;

create or replace function public.is_cohort_member(p_cohort text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from cohort_members where cohort_id = p_cohort and user_id = auth.uid())
$$;
revoke all on function public.is_cohort_member(text) from public, anon;
grant execute on function public.is_cohort_member(text) to authenticated;

drop policy if exists "members see their cohort" on public.cohort_members;
create policy "members see their cohort" on public.cohort_members for select to authenticated using (public.is_cohort_member(cohort_id));

-- The members' chat. Members read and post in their own cohort, and can delete their own messages.
create table if not exists public.cohort_messages (
  id bigint generated always as identity primary key,
  cohort_id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists cohort_messages_by_cohort on public.cohort_messages (cohort_id, created_at desc);
alter table public.cohort_messages enable row level security;

drop policy if exists "members read chat" on public.cohort_messages;
create policy "members read chat" on public.cohort_messages for select to authenticated using (public.is_cohort_member(cohort_id));
drop policy if exists "members post" on public.cohort_messages;
create policy "members post" on public.cohort_messages for insert to authenticated with check (user_id = (select auth.uid()) and public.is_cohort_member(cohort_id));
drop policy if exists "delete own message" on public.cohort_messages;
create policy "delete own message" on public.cohort_messages for delete to authenticated using (user_id = (select auth.uid()));

-- Column grants: members never see each other's email, birth details or payment ids.
revoke select on public.cohort_members from anon, authenticated;
grant select (cohort_id, user_id, display_name, role, joined_at) on public.cohort_members to authenticated;
