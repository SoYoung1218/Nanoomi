-- Inline profile photos belong in nanumi_profiles, not the JWT user metadata.
-- Only remove a duplicate whose original is already preserved in the profile row.
update auth.users u
set raw_user_meta_data=jsonb_set(u.raw_user_meta_data,'{nanumi_profile,photo}','""'::jsonb,false)
where coalesce(u.raw_user_meta_data #>> '{nanumi_profile,photo}','') like 'data:image/%'
  and exists (
    select 1 from public.nanumi_profiles p
    where p.id=u.id and p.photo_url=u.raw_user_meta_data #>> '{nanumi_profile,photo}'
  );
