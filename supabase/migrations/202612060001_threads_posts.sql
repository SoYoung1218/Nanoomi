begin;
-- Curated public permalinks, matched explicitly to a concert round.
-- Writes are restricted to the backend/service role; browser users can only read.
create table if not exists public.nanumi_threads_posts (
 id bigint generated always as identity primary key,
 event_id text not null references public.nanumi_events(id) on delete cascade,
 author text not null check(author ~ '^[A-Za-z0-9._]{1,30}$'),
 published_at timestamptz not null,
 summary text not null check(char_length(summary) between 1 and 280),
 url text not null check(url ~ '^https://www\.threads\.com/@[A-Za-z0-9._]+/post/[A-Za-z0-9_-]+$'),
 created_at timestamptz not null default now(),
 unique(event_id,url)
);
alter table public.nanumi_threads_posts enable row level security;
grant select on public.nanumi_threads_posts to anon,authenticated;
do $$begin
 if not exists(select 1 from pg_policies where schemaname='public' and tablename='nanumi_threads_posts' and policyname='Public linked Threads posts') then
  create policy "Public linked Threads posts" on public.nanumi_threads_posts for select to anon,authenticated using(true);
 end if;
end$$;
create index if not exists nanumi_threads_posts_event_latest on public.nanumi_threads_posts(event_id,published_at desc);
commit;
