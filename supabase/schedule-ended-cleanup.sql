-- Run after deploying cleanup-ended-giveaways and applying migration 202611260013.
-- Store the same random secret in Edge Function NANUMI_CLEANUP_SECRET and Vault
-- nanumi_cleanup_secret. Never commit the actual secret or use a public app key.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

do $$ begin
  if not exists(select 1 from vault.decrypted_secrets where name='nanumi_cleanup_secret') then
    raise exception 'Configure nanumi_cleanup_secret in Vault before enabling cleanup';
  end if;
end $$;

select cron.schedule('nanumi-ended-giveaways-cleanup','* * * * *',$job$
  select net.http_post(
    url := 'https://hcvtcbdxzvyrdkfkbcvu.supabase.co/functions/v1/cleanup-ended-giveaways',
    headers := jsonb_build_object('Content-Type','application/json','x-cleanup-secret',
      (select decrypted_secret from vault.decrypted_secrets where name='nanumi_cleanup_secret' limit 1)),
    body := '{}'::jsonb,
    timeout_milliseconds := 10000
  );
$job$);
