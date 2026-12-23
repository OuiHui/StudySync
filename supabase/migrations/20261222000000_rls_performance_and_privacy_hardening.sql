-- Migration: RLS Performance Hardening, Privacy Enforcement, and Account Cleanup
-- Implements:
--   1. Non-exposed `private` schema with STABLE SECURITY DEFINER helpers (SET search_path = '')
--   2. InitPlan caching via (SELECT auth.uid()) and inverted membership subqueries
--   3. Explicit TO authenticated policies & locked-down anon/authenticated grants
--   4. Missing B-tree & composite indexes on RLS filter columns
--   5. Email privacy redaction for non-owner / non-friend RPC lookups + public_profiles view
--   6. Revoke anon execute on cleanup_e2e_data()
--   7. SECURITY DEFINER delete_my_account() cascading deletion helper

-- ============================================================================
-- 1. Non-exposed schema & STABLE SECURITY DEFINER helpers
-- ============================================================================
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE OR REPLACE FUNCTION private.user_group_ids()
RETURNS SETOF UUID
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
    SELECT gm.group_id
    FROM public.group_members gm
    WHERE gm.user_id = (SELECT auth.uid());
$$;

CREATE OR REPLACE FUNCTION private.user_created_group_ids()
RETURNS SETOF UUID
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
    SELECT sg.id
    FROM public.study_groups sg
    WHERE sg.created_by = (SELECT auth.uid());
$$;

CREATE OR REPLACE FUNCTION private.user_admin_group_ids()
RETURNS SETOF UUID
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
    SELECT gm.group_id
    FROM public.group_members gm
    WHERE gm.user_id = (SELECT auth.uid())
      AND gm.role = 'admin'
    UNION
    SELECT sg.id
    FROM public.study_groups sg
    WHERE sg.created_by = (SELECT auth.uid());
$$;

CREATE OR REPLACE FUNCTION private.user_friend_ids()
RETURNS SETOF UUID
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
    SELECT CASE
        WHEN f.user_id = (SELECT auth.uid()) THEN f.friend_id
        ELSE f.user_id
    END
    FROM public.friendships f
    WHERE f.status = 'accepted'
      AND (f.user_id = (SELECT auth.uid()) OR f.friend_id = (SELECT auth.uid()));
$$;

CREATE OR REPLACE FUNCTION private.user_conversation_ids()
RETURNS SETOF UUID
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
    SELECT c.id
    FROM public.conversations c
    WHERE c.created_by = (SELECT auth.uid())
       OR c.group_id IN (SELECT private.user_group_ids())
       OR c.group_id IN (SELECT private.user_created_group_ids())
    UNION
    SELECT cp.conversation_id
    FROM public.conversation_participants cp
    WHERE cp.user_id = (SELECT auth.uid());
$$;

CREATE OR REPLACE FUNCTION private.is_group_member(p_user_id UUID, p_group_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.group_members gm
        WHERE gm.user_id = p_user_id
          AND gm.group_id = p_group_id
    );
$$;

CREATE OR REPLACE FUNCTION private.is_group_creator(p_user_id UUID, p_group_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.study_groups sg
        WHERE sg.id = p_group_id
          AND sg.created_by = p_user_id
    );
$$;

CREATE OR REPLACE FUNCTION private.is_group_admin(p_user_id UUID, p_group_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.group_members gm
        WHERE gm.group_id = p_group_id
          AND gm.user_id = p_user_id
          AND gm.role = 'admin'
    ) OR EXISTS (
        SELECT 1
        FROM public.study_groups sg
        WHERE sg.id = p_group_id
          AND sg.created_by = p_user_id
    );
$$;

CREATE OR REPLACE FUNCTION private.is_mutual_friend(p_other_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
    SELECT p_other_user_id = (SELECT auth.uid())
        OR p_other_user_id IN (SELECT private.user_friend_ids());
$$;

CREATE OR REPLACE FUNCTION private.user_owns_note(p_note_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.notes n
        WHERE n.id = p_note_id
          AND n.created_by = (SELECT auth.uid())
    );
$$;

CREATE OR REPLACE FUNCTION private.note_shared_with_user_groups(p_note_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.note_group_shares ngs
        WHERE ngs.note_id = p_note_id
          AND ngs.group_id IN (SELECT private.user_group_ids())
    );
$$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA private FROM PUBLIC;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA private TO authenticated;

-- Upgrade existing public helper functions to STABLE with empty search_path
CREATE OR REPLACE FUNCTION public.is_conversation_participant(_user_id UUID, _conversation_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.conversation_participants cp
        WHERE cp.user_id = _user_id
          AND cp.conversation_id = _conversation_id
    );
$$;

CREATE OR REPLACE FUNCTION public.can_access_conversation(_user_id UUID, _conversation_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.conversations c
        WHERE c.id = _conversation_id
          AND (
              c.created_by = _user_id
              OR public.is_conversation_participant(_user_id, _conversation_id)
              OR (c.group_id IS NOT NULL AND (
                  private.is_group_member(_user_id, c.group_id)
                  OR private.is_group_creator(_user_id, c.group_id)
              ))
          )
    );
$$;

-- ============================================================================
-- 2. Enable RLS & Lock Down Role Grants across core tables
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.note_group_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_invitations ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
    public.profiles,
    public.study_groups,
    public.group_members,
    public.study_sessions,
    public.session_participants,
    public.session_goals,
    public.notes,
    public.note_group_shares,
    public.conversations,
    public.conversation_participants,
    public.messages,
    public.friendships,
    public.notifications,
    public.group_invitations
FROM anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
    public.profiles,
    public.study_groups,
    public.group_members,
    public.study_sessions,
    public.session_participants,
    public.session_goals,
    public.notes,
    public.note_group_shares,
    public.conversations,
    public.conversation_participants,
    public.messages,
    public.friendships,
    public.notifications,
    public.group_invitations
TO authenticated;

-- Allow anon read-only access solely on study_groups for public browsing
GRANT SELECT ON TABLE public.study_groups TO anon;

-- ============================================================================
-- 3. Optimized RLS Policies with (SELECT auth.uid()) & Inverted Subqueries
-- ============================================================================

-- profiles
DROP POLICY IF EXISTS "Users can read all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;

CREATE POLICY "Users can read all profiles"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Users can insert their own profile"
    ON public.profiles FOR INSERT
    TO authenticated
    WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can update their own profile"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING ((SELECT auth.uid()) = user_id)
    WITH CHECK ((SELECT auth.uid()) = user_id);

-- study_groups
DROP POLICY IF EXISTS "Anyone can read study groups" ON public.study_groups;
DROP POLICY IF EXISTS "Users can manage groups they created" ON public.study_groups;

CREATE POLICY "Anyone can read study groups"
    ON public.study_groups FOR SELECT
    TO anon, authenticated
    USING (is_public = true OR (SELECT auth.uid()) IS NOT NULL);

CREATE POLICY "Users can manage groups they created"
    ON public.study_groups FOR ALL
    TO authenticated
    USING ((SELECT auth.uid()) = created_by)
    WITH CHECK ((SELECT auth.uid()) = created_by);

-- group_members
DROP POLICY IF EXISTS "Users can insert own memberships" ON public.group_members;
DROP POLICY IF EXISTS "Users can delete memberships" ON public.group_members;

CREATE POLICY "Users can insert own memberships"
    ON public.group_members FOR INSERT
    TO authenticated
    WITH CHECK (
        (SELECT auth.uid()) = user_id
        AND (
            public.group_is_public(group_id)
            OR private.is_group_creator((SELECT auth.uid()), group_id)
        )
    );

CREATE POLICY "Users can delete memberships"
    ON public.group_members FOR DELETE
    TO authenticated
    USING (
        (SELECT auth.uid()) = user_id
        OR group_id IN (SELECT private.user_admin_group_ids())
    );

-- study_sessions
DROP POLICY IF EXISTS "Realtime study_sessions select policy" ON public.study_sessions;
CREATE POLICY "Users can read accessible study sessions"
    ON public.study_sessions FOR SELECT
    TO authenticated
    USING (
        is_public = true
        OR created_by = (SELECT auth.uid())
        OR group_id IN (SELECT private.user_group_ids())
        OR group_id IN (SELECT private.user_created_group_ids())
    );

-- session_participants
DROP POLICY IF EXISTS "Realtime session_participants select policy" ON public.session_participants;
CREATE POLICY "Users can read session participants"
    ON public.session_participants FOR SELECT
    TO authenticated
    USING (
        user_id = (SELECT auth.uid())
        OR session_id IN (
            SELECT ss.id
            FROM public.study_sessions ss
            WHERE ss.is_public = true
               OR ss.created_by = (SELECT auth.uid())
               OR ss.group_id IN (SELECT private.user_group_ids())
        )
    );

-- session_goals
DROP POLICY IF EXISTS "Session participants can manage goals" ON public.session_goals;
DROP POLICY IF EXISTS "Realtime session_goals select policy" ON public.session_goals;

CREATE POLICY "Users can view accessible session goals"
    ON public.session_goals FOR SELECT
    TO authenticated
    USING (
        session_id IN (
            SELECT ss.id
            FROM public.study_sessions ss
            WHERE ss.is_public = true
               OR ss.created_by = (SELECT auth.uid())
               OR ss.group_id IN (SELECT private.user_group_ids())
        )
    );

CREATE POLICY "Session participants can manage goals"
    ON public.session_goals FOR ALL
    TO authenticated
    USING (
        session_id IN (
            SELECT ss.id
            FROM public.study_sessions ss
            WHERE ss.created_by = (SELECT auth.uid())
               OR EXISTS (
                   SELECT 1
                   FROM public.session_participants sp
                   WHERE sp.session_id = ss.id
                     AND sp.user_id = (SELECT auth.uid())
                     AND sp.status = 'active'
               )
        )
    )
    WITH CHECK (
        session_id IN (
            SELECT ss.id
            FROM public.study_sessions ss
            WHERE ss.created_by = (SELECT auth.uid())
               OR EXISTS (
                   SELECT 1
                   FROM public.session_participants sp
                   WHERE sp.session_id = ss.id
                     AND sp.user_id = (SELECT auth.uid())
                     AND sp.status = 'active'
               )
        )
    );

-- notes (remove permissive 'group' leak; enforce owner / group share / friends / public)
DROP POLICY IF EXISTS "Realtime notes select policy" ON public.notes;
DROP POLICY IF EXISTS "Users can view their own notes" ON public.notes;
DROP POLICY IF EXISTS "Users can view notes" ON public.notes;
DROP POLICY IF EXISTS "Note owners can update their own notes" ON public.notes;
DROP POLICY IF EXISTS "Note owners can delete their own notes" ON public.notes;
DROP POLICY IF EXISTS "Users can delete notes they own or host" ON public.notes;

CREATE POLICY "Users can view notes"
    ON public.notes FOR SELECT
    TO authenticated
    USING (
        (SELECT auth.uid()) = created_by
        OR permission_level = 'public'
        OR private.note_shared_with_user_groups(id)
        OR (permission_level = 'friends' AND private.is_mutual_friend(created_by))
    );

CREATE POLICY "Note owners can update their own notes"
    ON public.notes FOR UPDATE
    TO authenticated
    USING ((SELECT auth.uid()) = created_by)
    WITH CHECK ((SELECT auth.uid()) = created_by);

CREATE POLICY "Users can delete notes they own or host"
    ON public.notes FOR DELETE
    TO authenticated
    USING (
        (SELECT auth.uid()) = created_by
        OR session_id IN (
            SELECT ss.id
            FROM public.study_sessions ss
            WHERE ss.created_by = (SELECT auth.uid())
        )
    );

-- note_group_shares
DROP POLICY IF EXISTS "Note owners can share notes" ON public.note_group_shares;
DROP POLICY IF EXISTS "Note owners can unshare notes" ON public.note_group_shares;

CREATE POLICY "Note owners can share notes"
    ON public.note_group_shares FOR INSERT
    TO authenticated
    WITH CHECK (
        private.user_owns_note(note_id)
        AND group_id IN (SELECT private.user_group_ids())
    );

CREATE POLICY "Note owners can unshare notes"
    ON public.note_group_shares FOR DELETE
    TO authenticated
    USING (private.user_owns_note(note_id));

-- conversations & conversation_participants & messages
DROP POLICY IF EXISTS "Users can view conversations" ON public.conversations;
DROP POLICY IF EXISTS "Users can create conversations" ON public.conversations;

CREATE POLICY "Users can view conversations"
    ON public.conversations FOR SELECT
    TO authenticated
    USING (id IN (SELECT private.user_conversation_ids()));

CREATE POLICY "Users can create conversations"
    ON public.conversations FOR INSERT
    TO authenticated
    WITH CHECK (created_by = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Users can view conversation participants" ON public.conversation_participants;
DROP POLICY IF EXISTS "Users can insert conversation participants" ON public.conversation_participants;

CREATE POLICY "Users can view conversation participants"
    ON public.conversation_participants FOR SELECT
    TO authenticated
    USING (
        user_id = (SELECT auth.uid())
        OR conversation_id IN (SELECT private.user_conversation_ids())
    );

CREATE POLICY "Users can insert conversation participants"
    ON public.conversation_participants FOR INSERT
    TO authenticated
    WITH CHECK (
        user_id = (SELECT auth.uid())
        OR conversation_id IN (
            SELECT c.id
            FROM public.conversations c
            WHERE c.created_by = (SELECT auth.uid())
               OR c.group_id IN (SELECT private.user_admin_group_ids())
        )
    );

DROP POLICY IF EXISTS "Users can view messages" ON public.messages;
DROP POLICY IF EXISTS "Users can send messages" ON public.messages;

CREATE POLICY "Users can view messages"
    ON public.messages FOR SELECT
    TO authenticated
    USING (conversation_id IN (SELECT private.user_conversation_ids()));

CREATE POLICY "Users can send messages"
    ON public.messages FOR INSERT
    TO authenticated
    WITH CHECK (
        sender_id = (SELECT auth.uid())
        AND conversation_id IN (SELECT private.user_conversation_ids())
    );

-- friendships
DROP POLICY IF EXISTS "Users can view their own friendships" ON public.friendships;
DROP POLICY IF EXISTS "Users can create friend requests" ON public.friendships;
DROP POLICY IF EXISTS "Users can update their friendships" ON public.friendships;
DROP POLICY IF EXISTS "Users can delete their friendships" ON public.friendships;

CREATE POLICY "Users can view their own friendships"
    ON public.friendships FOR SELECT
    TO authenticated
    USING ((SELECT auth.uid()) = user_id OR (SELECT auth.uid()) = friend_id);

CREATE POLICY "Users can create friend requests"
    ON public.friendships FOR INSERT
    TO authenticated
    WITH CHECK ((SELECT auth.uid()) = user_id AND status = 'pending');

CREATE POLICY "Users can update their friendships"
    ON public.friendships FOR UPDATE
    TO authenticated
    USING ((SELECT auth.uid()) = user_id OR (SELECT auth.uid()) = friend_id)
    WITH CHECK ((SELECT auth.uid()) = user_id OR (SELECT auth.uid()) = friend_id);

CREATE POLICY "Users can delete their friendships"
    ON public.friendships FOR DELETE
    TO authenticated
    USING ((SELECT auth.uid()) = user_id OR (SELECT auth.uid()) = friend_id);

-- notifications
DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can update their own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can delete their own notifications" ON public.notifications;

CREATE POLICY "Users can view their own notifications"
    ON public.notifications FOR SELECT
    TO authenticated
    USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can update their own notifications"
    ON public.notifications FOR UPDATE
    TO authenticated
    USING ((SELECT auth.uid()) = user_id)
    WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can delete their own notifications"
    ON public.notifications FOR DELETE
    TO authenticated
    USING ((SELECT auth.uid()) = user_id);

-- group_invitations
DROP POLICY IF EXISTS "Users can view group invitations" ON public.group_invitations;
DROP POLICY IF EXISTS "Users can insert group invitations" ON public.group_invitations;
DROP POLICY IF EXISTS "Users can update group invitations" ON public.group_invitations;
DROP POLICY IF EXISTS "Users can delete group invitations" ON public.group_invitations;

CREATE POLICY "Users can view group invitations"
    ON public.group_invitations FOR SELECT
    TO authenticated
    USING (
        (SELECT auth.uid()) = invited_user_id
        OR (SELECT auth.uid()) = invited_by_id
        OR group_id IN (SELECT private.user_group_ids())
        OR group_id IN (SELECT private.user_created_group_ids())
    );

CREATE POLICY "Users can insert group invitations"
    ON public.group_invitations FOR INSERT
    TO authenticated
    WITH CHECK ((SELECT auth.uid()) = invited_by_id);

CREATE POLICY "Users can update group invitations"
    ON public.group_invitations FOR UPDATE
    TO authenticated
    USING (
        (SELECT auth.uid()) = invited_user_id
        OR (SELECT auth.uid()) = invited_by_id
        OR group_id IN (SELECT private.user_group_ids())
        OR group_id IN (SELECT private.user_created_group_ids())
    );

CREATE POLICY "Users can delete group invitations"
    ON public.group_invitations FOR DELETE
    TO authenticated
    USING (
        (SELECT auth.uid()) = invited_user_id
        OR (SELECT auth.uid()) = invited_by_id
        OR group_id IN (SELECT private.user_created_group_ids())
    );

-- ============================================================================
-- 4. Missing B-tree & Composite Indexes for RLS Filter Columns
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_profiles_user_id
    ON public.profiles (user_id);

CREATE INDEX IF NOT EXISTS idx_study_groups_created_by
    ON public.study_groups (created_by);

CREATE INDEX IF NOT EXISTS idx_study_sessions_created_by
    ON public.study_sessions (created_by);

CREATE INDEX IF NOT EXISTS idx_session_participants_user_session
    ON public.session_participants (user_id, session_id);

CREATE INDEX IF NOT EXISTS idx_messages_sender_id
    ON public.messages (sender_id);

CREATE INDEX IF NOT EXISTS idx_conversations_created_by
    ON public.conversations (created_by);

CREATE INDEX IF NOT EXISTS idx_conversations_group_id
    ON public.conversations (group_id)
    WHERE group_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_conversation_participants_user_conv
    ON public.conversation_participants (user_id, conversation_id);

CREATE INDEX IF NOT EXISTS idx_notifications_user_read
    ON public.notifications (user_id, read);

CREATE INDEX IF NOT EXISTS idx_group_invitations_group_id
    ON public.group_invitations (group_id);

CREATE INDEX IF NOT EXISTS idx_group_invitations_invited_user
    ON public.group_invitations (invited_user_id);

CREATE INDEX IF NOT EXISTS idx_group_invitations_invited_by
    ON public.group_invitations (invited_by_id);

-- ============================================================================
-- 5. Email Privacy Protection for Non-Owner / Non-Friend Lookups
-- ============================================================================
CREATE OR REPLACE VIEW public.public_profiles
WITH (security_invoker = true) AS
SELECT
    id,
    user_id,
    display_name,
    avatar_url,
    bio,
    major,
    year,
    top_subjects,
    gradient_from,
    gradient_to,
    study_hours,
    created_at,
    updated_at
FROM public.profiles;

GRANT SELECT ON public.public_profiles TO authenticated;

-- Redact email for non-mutual/non-owner rows in get_user_friends
CREATE OR REPLACE FUNCTION public.get_user_friends(
    target_user_id UUID,
    current_user_id UUID
)
RETURNS TABLE (
    friend_user_id UUID,
    display_name TEXT,
    email TEXT,
    major TEXT,
    gradient_from TEXT,
    gradient_to TEXT,
    avatar_url TEXT,
    is_mutual BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
DECLARE
    v_caller UUID := (SELECT auth.uid());
    v_can_view_list BOOLEAN;
BEGIN
    IF v_caller IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    v_can_view_list := (target_user_id = v_caller) OR private.is_mutual_friend(target_user_id);
    IF NOT v_can_view_list THEN
        RETURN;
    END IF;

    RETURN QUERY
    SELECT
        fid AS friend_user_id,
        COALESCE(p.display_name, 'Student')::TEXT AS display_name,
        CASE
            WHEN fid = v_caller OR private.is_mutual_friend(fid) THEN COALESCE(p.email, '')::TEXT
            ELSE ''::TEXT
        END AS email,
        COALESCE(p.major, '')::TEXT AS major,
        COALESCE(p.gradient_from, 'from-blue-400')::TEXT AS gradient_from,
        COALESCE(p.gradient_to, 'to-blue-600')::TEXT AS gradient_to,
        p.avatar_url::TEXT AS avatar_url,
        (fid = v_caller OR private.is_mutual_friend(fid)) AS is_mutual
    FROM (
        SELECT CASE WHEN f.user_id = target_user_id THEN f.friend_id ELSE f.user_id END AS fid
        FROM public.friendships f
        WHERE (f.user_id = target_user_id OR f.friend_id = target_user_id)
          AND f.status = 'accepted'
    ) friends_cte
    LEFT JOIN public.profiles p ON p.user_id = fid
    ORDER BY COALESCE(p.display_name, 'Student');
END;
$$;

-- ============================================================================
-- 6. Tighten E2E cleanup helper & revoke anon execute
-- ============================================================================
CREATE OR REPLACE FUNCTION public.cleanup_e2e_data()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    DELETE FROM public.study_groups WHERE name ILIKE 'E2E Test Group%';
    DELETE FROM public.study_sessions WHERE title ILIKE 'E2E Session%';
    DELETE FROM public.notes WHERE title ILIKE 'E2E Test Note%';
END;
$$;

REVOKE ALL ON FUNCTION public.cleanup_e2e_data() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cleanup_e2e_data() TO authenticated;

-- ============================================================================
-- 7. Account Deletion Cascade Helper
-- ============================================================================
CREATE OR REPLACE FUNCTION public.delete_my_account()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id UUID := (SELECT auth.uid());
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    DELETE FROM public.notifications WHERE user_id = v_user_id OR sender_id = v_user_id;
    DELETE FROM public.group_invitations WHERE invited_user_id = v_user_id OR invited_by_id = v_user_id;
    DELETE FROM public.session_participants WHERE user_id = v_user_id;
    DELETE FROM public.group_members WHERE user_id = v_user_id;
    DELETE FROM public.conversation_participants WHERE user_id = v_user_id;
    DELETE FROM public.friendships WHERE user_id = v_user_id OR friend_id = v_user_id;
    DELETE FROM public.notes WHERE created_by = v_user_id;
    DELETE FROM public.profiles WHERE user_id = v_user_id;
    DELETE FROM auth.users WHERE id = v_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_my_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;
