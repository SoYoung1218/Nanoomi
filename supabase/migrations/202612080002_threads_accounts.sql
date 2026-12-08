begin;
create table if not exists public.nanumi_threads_accounts (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 threads_user_id text not null, username text not null,
 token_cipher text not null, expires_at timestamptz not null,
 updated_at timestamptz not null default now()
);
create table if not exists public.nanumi_threads_oauth_states (
 state_hash text primary key, owner_id uuid not null references auth.users(id) on delete cascade,
 return_url text not null, expires_at timestamptz not null
);
alter table public.nanumi_threads_accounts enable row level security;
alter table public.nanumi_threads_oauth_states enable row level security;
revoke all on public.nanumi_threads_accounts,public.nanumi_threads_oauth_states from anon,authenticated;
alter table public.nanumi_threads_posts add column if not exists owner_id uuid references auth.users(id) on delete cascade;
alter table public.nanumi_threads_posts add column if not exists threads_post_id text;
create index if not exists nanumi_threads_posts_owner on public.nanumi_threads_posts(owner_id);
-- Only the authenticated backend can verify ownership and publish links.
revoke insert,update,delete on public.nanumi_threads_posts from anon,authenticated;
grant select,insert,update,delete on public.nanumi_threads_accounts,public.nanumi_threads_oauth_states,public.nanumi_threads_posts to service_role;
grant usage,select on sequence public.nanumi_threads_posts_id_seq to service_role;
commit;
