-- pgTAP test suite for StudySync RLS security, privacy, and role isolation
-- Run with: supabase test db

BEGIN;
SELECT plan(6);

-- 1. Confirm RLS is enabled on all core tables
SELECT ok(
    (SELECT bool_and(relrowsecurity)
     FROM pg_class c
     JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public'
       AND c.relname IN (
           'profiles',
           'study_groups',
           'group_members',
           'study_sessions',
           'notes',
           'messages',
           'friendships'
       )),
    'RLS is enabled on all 7 core public tables'
);

-- 2. Confirm anon cannot read private profiles or friendships
SET LOCAL ROLE anon;
SELECT throws_ok(
    'SELECT count(*) FROM public.profiles',
    '42501',
    NULL,
    'anon role is denied SELECT on public.profiles'
);

SELECT throws_ok(
    'SELECT count(*) FROM public.friendships',
    '42501',
    NULL,
    'anon role is denied SELECT on public.friendships'
);

-- 3. Confirm anon cannot invoke cleanup_e2e_data
SELECT throws_ok(
    'SELECT public.cleanup_e2e_data()',
    '42501',
    NULL,
    'anon role is denied EXECUTE on public.cleanup_e2e_data()'
);

-- 4. Confirm anon cannot invoke delete_my_account
SELECT throws_ok(
    'SELECT public.delete_my_account()',
    '42501',
    NULL,
    'anon role is denied EXECUTE on public.delete_my_account()'
);

-- 5. Confirm private schema helper functions exist
RESET ROLE;
SELECT ok(
    EXISTS (
        SELECT 1
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'private'
          AND p.proname = 'user_group_ids'
          AND p.prosecdef = true
          AND p.provolatile = 's'
    ),
    'private.user_group_ids() exists as SECURITY DEFINER STABLE'
);

SELECT * FROM finish();
ROLLBACK;
