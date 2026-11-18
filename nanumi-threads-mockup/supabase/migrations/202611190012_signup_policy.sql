-- Signup approvals contain no passwords. Only the Edge Function's managed service
-- role can issue a short-lived, single-use approval after validating the password.
begin;
create schema if not exists nanumi_private;
revoke all on schema nanumi_private from public, anon, authenticated;
create table if not exists nanumi_private.signup_approvals (
 token uuid primary key default gen_random_uuid(),
 email text not null,
 expires_at timestamptz not null default (clock_timestamp()+interval '2 minutes'),
 consumed_at timestamptz
);
alter table nanumi_private.signup_approvals enable row level security;
revoke all on nanumi_private.signup_approvals from public, anon, authenticated;
create or replace function public.nanumi_prepare_signup(candidate_email text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare ticket uuid;
begin
 if candidate_email is null or length(candidate_email)>254 or candidate_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then raise exception 'Invalid email'; end if;
 delete from nanumi_private.signup_approvals where expires_at < clock_timestamp();
 -- Bound ticket issuance before calling Auth; native Auth rate limits still apply.
 perform pg_advisory_xact_lock(190012);
 if (select count(*) from nanumi_private.signup_approvals where email=lower(trim(candidate_email))) >= 3
 or (select count(*) from nanumi_private.signup_approvals) >= 200 then raise exception 'Signup rate limited'; end if;
 insert into nanumi_private.signup_approvals(email) values(lower(trim(candidate_email))) returning token into ticket;
 return ticket;
end $$;
revoke all on function public.nanumi_prepare_signup(text) from public, anon, authenticated;
grant execute on function public.nanumi_prepare_signup(text) to service_role;
create or replace function public.nanumi_signup_policy_hook(event jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare supplied text; approved uuid; provider text;
begin
 provider := coalesce(event#>>'{user,app_metadata,provider}','email');
 -- Existing OAuth signup and admin-issued invitations retain their normal flow.
 if provider <> 'email' or nullif(event#>>'{user,invited_at}','') is not null then return '{}'::jsonb; end if;
 supplied := event#>>'{user,user_metadata,nanumi_signup_approval}';
 if supplied is null or supplied !~ '^[0-9a-fA-F-]{36}$' then
  return jsonb_build_object('error',jsonb_build_object('http_code',422,'message','나누미 회원가입 화면에서 다시 시도해 주세요.'));
 end if;
 update nanumi_private.signup_approvals set consumed_at=clock_timestamp()
 where token::text=lower(supplied) and email=lower(trim(event#>>'{user,email}'))
 and consumed_at is null and expires_at>clock_timestamp() returning token into approved;
 if approved is null then
  return jsonb_build_object('error',jsonb_build_object('http_code',422,'message','가입 확인이 만료됐어요. 회원가입 화면에서 다시 시도해 주세요.'));
 end if;
 return '{}'::jsonb;
end $$;
revoke all on function public.nanumi_signup_policy_hook(jsonb) from public, anon, authenticated;
grant execute on function public.nanumi_signup_policy_hook(jsonb) to supabase_auth_admin;
commit;
