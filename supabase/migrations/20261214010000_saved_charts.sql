-- The chart library: birth charts a member or class member uploaded for the Oracle to read (a picture or PDF
-- from another app, a website or a printout). The chart-read function saves each one: the placements read from
-- it, the Oracle's reading, a small picture, and the original file in the private "charts" storage bucket.
-- Each member sees her own. A class host (Maggie, Shannon) also sees the charts of the members of her classes,
-- so she can prepare their 1:1 readings; members are told so when they upload.
create table if not exists public.saved_charts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  file_name text not null default '' check (char_length(file_name) <= 120),
  file_path text,
  media_type text not null,
  thumb text not null default '' check (char_length(thumb) <= 150000),
  read jsonb not null,
  person_id text check (char_length(person_id) <= 40),
  created_at timestamptz not null default now()
);
create index if not exists saved_charts_by_user on public.saved_charts (user_id, created_at desc);
alter table public.saved_charts enable row level security;

-- True when the signed-in person hosts a class that this user is in.
create or replace function public.is_my_student(p_user text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from cohort_members h join cohort_members m on m.cohort_id = h.cohort_id
    where h.user_id = auth.uid() and h.role = 'host' and m.user_id::text = p_user
  )
$$;
revoke all on function public.is_my_student(text) from public, anon;
grant execute on function public.is_my_student(text) to authenticated;

drop policy if exists "read own charts" on public.saved_charts;
create policy "read own charts" on public.saved_charts for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "hosts read their students' charts" on public.saved_charts;
create policy "hosts read their students' charts" on public.saved_charts for select to authenticated using (public.is_my_student(user_id::text));
drop policy if exists "rename own charts" on public.saved_charts;
create policy "rename own charts" on public.saved_charts for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "delete own charts" on public.saved_charts;
create policy "delete own charts" on public.saved_charts for delete to authenticated using (user_id = (select auth.uid()));
-- Only the function adds charts (after the Oracle has read them), and members may change only the name and link.
revoke insert, update on public.saved_charts from anon, authenticated;
grant update (name, person_id) on public.saved_charts to authenticated;

-- The original files, private. Paths are <user id>/<chart id>.<ext>.
insert into storage.buckets (id, name, public, file_size_limit) values ('charts', 'charts', false, 10485760) on conflict (id) do nothing;
drop policy if exists "read own chart files" on storage.objects;
create policy "read own chart files" on storage.objects for select to authenticated using (bucket_id = 'charts' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "hosts read students' chart files" on storage.objects;
create policy "hosts read students' chart files" on storage.objects for select to authenticated using (bucket_id = 'charts' and public.is_my_student((storage.foldername(name))[1]));
drop policy if exists "delete own chart files" on storage.objects;
create policy "delete own chart files" on storage.objects for delete to authenticated using (bucket_id = 'charts' and (storage.foldername(name))[1] = (select auth.uid())::text);
