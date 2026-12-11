-- Issue 31, step 2 of 2: delete "Fodboldkampe" (no umbrella interest, decided by Jesper).
-- Apply only after the previous migration AND after import-events tags matches
-- with the new interests, or the nightly import fails on a missing interest.
-- Relations, event and tag links go with it (on delete cascade); user_interests
-- has no cascade, so those rows are removed first. The previous migration has
-- given those users the four new interests.
delete from public.user_interests
where interest_id in (select interest_id from public.interests where slug = 'fodboldkampe');

delete from public.interests where slug = 'fodboldkampe';
