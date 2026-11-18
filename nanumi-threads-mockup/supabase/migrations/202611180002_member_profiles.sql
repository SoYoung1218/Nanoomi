create table if not exists public.nanumi_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (nickname ~ '^[가-힣a-zA-Z0-9_]{2,12}$'),
  photo_url text not null default '',
  role text not null default 'receiver' check (role in ('receiver','giver')),
  marketing boolean not null default false,
  terms_accepted_at timestamptz not null,
  privacy_accepted_at timestamptz not null
);
create unique index if not exists nanumi_profiles_nickname_unique on public.nanumi_profiles(lower(nickname));
alter table public.nanumi_profiles enable row level security;
revoke all on public.nanumi_profiles from anon;
grant select,insert,update,delete on public.nanumi_profiles to authenticated;
drop policy if exists "own profile" on public.nanumi_profiles;
create policy "own profile" on public.nanumi_profiles for all to authenticated
  using ((select auth.uid())=id) with check ((select auth.uid())=id);
create or replace function public.nanumi_nickname_available(candidate text)
returns boolean language sql stable security definer set search_path=''
as $$
  select auth.uid() is not null
    and candidate ~ '^[가-힣a-zA-Z0-9_]{2,12}$'
    and not exists (select 1 from public.nanumi_profiles where lower(nickname)=lower(candidate) and id<>auth.uid());
$$;
revoke all on function public.nanumi_nickname_available(text) from public,anon;
grant execute on function public.nanumi_nickname_available(text) to authenticated;
