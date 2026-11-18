begin;
create temporary table signup_policy_checks(name text, passed boolean);
do $$
declare ticket uuid; evt jsonb; response jsonb;
begin
 evt := jsonb_build_object('user',jsonb_build_object('email','policy-fixture@example.invalid','app_metadata',jsonb_build_object('provider','email'),'user_metadata','{}'::jsonb));
 insert into signup_policy_checks values('direct signup without approval denied',public.nanumi_signup_policy_hook(evt) ? 'error');
 ticket := public.nanumi_prepare_signup('policy-fixture@example.invalid');
 evt := jsonb_set(evt,'{user,user_metadata}',jsonb_build_object('nanumi_signup_approval',ticket));
 response := public.nanumi_signup_policy_hook(evt);
 insert into signup_policy_checks values('valid single-use approval accepted',response='{}'::jsonb);
 insert into signup_policy_checks values('approval replay denied',public.nanumi_signup_policy_hook(evt) ? 'error');
 ticket := public.nanumi_prepare_signup('other-policy-fixture@example.invalid');
 evt := jsonb_set(evt,'{user,user_metadata}',jsonb_build_object('nanumi_signup_approval',ticket));
 insert into signup_policy_checks values('approval for another email denied',public.nanumi_signup_policy_hook(evt) ? 'error');
 ticket := public.nanumi_prepare_signup('policy-fixture@example.invalid');
 update nanumi_private.signup_approvals set expires_at=clock_timestamp()-interval '1 second' where token=ticket;
 evt := jsonb_set(evt,'{user,user_metadata}',jsonb_build_object('nanumi_signup_approval',ticket));
 insert into signup_policy_checks values('expired approval denied',public.nanumi_signup_policy_hook(evt) ? 'error');
 evt := jsonb_set(evt,'{user,app_metadata,provider}','"google"');
 insert into signup_policy_checks values('Google signup unchanged',public.nanumi_signup_policy_hook(evt)='{}'::jsonb);
end $$;
insert into signup_policy_checks values
('guest cannot issue approvals',not has_function_privilege('anon','public.nanumi_prepare_signup(text)','execute')),
('member cannot issue approvals',not has_function_privilege('authenticated','public.nanumi_prepare_signup(text)','execute')),
('guest cannot call hook',not has_function_privilege('anon','public.nanumi_signup_policy_hook(jsonb)','execute')),
('Auth can execute hook',has_function_privilege('supabase_auth_admin','public.nanumi_signup_policy_hook(jsonb)','execute')),
('private approvals RLS enabled',(select relrowsecurity from pg_class where oid='nanumi_private.signup_approvals'::regclass)),
('member cannot read approvals',not has_table_privilege('authenticated','nanumi_private.signup_approvals','select'));
select * from signup_policy_checks order by name;
rollback;
