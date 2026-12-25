-- Migration 0031: Follows and Email Subscriptions
-- Enables follower counts, self-follow protection, and private email capture with consent & unsubscribe token.

CREATE TABLE IF NOT EXISTS public.follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT follows_unique_pair UNIQUE (follower_id, profile_id)
);

CREATE INDEX IF NOT EXISTS follows_profile_id_idx ON public.follows (profile_id);
CREATE INDEX IF NOT EXISTS follows_follower_id_idx ON public.follows (follower_id);

-- Prevent users from following their own profile
CREATE OR REPLACE FUNCTION public.prevent_self_follow()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  target_owner uuid;
BEGIN
  SELECT user_id INTO target_owner FROM public.profiles WHERE id = NEW.profile_id;
  IF target_owner IS NOT NULL AND target_owner = NEW.follower_id THEN
    RAISE EXCEPTION 'Cannot follow your own profile';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_self_follow ON public.follows;
CREATE TRIGGER trg_prevent_self_follow
  BEFORE INSERT OR UPDATE ON public.follows
  FOR EACH ROW EXECUTE FUNCTION public.prevent_self_follow();

ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "follows_select_own" ON public.follows;
CREATE POLICY "follows_select_own" ON public.follows
  FOR SELECT USING (auth.uid() = follower_id);

DROP POLICY IF EXISTS "follows_insert_own" ON public.follows;
CREATE POLICY "follows_insert_own" ON public.follows
  FOR INSERT WITH CHECK (auth.uid() = follower_id);

DROP POLICY IF EXISTS "follows_delete_own" ON public.follows;
CREATE POLICY "follows_delete_own" ON public.follows
  FOR DELETE USING (auth.uid() = follower_id);

-- Public aggregate count RPC (never exposes follower identities)
CREATE OR REPLACE FUNCTION public.get_profile_follower_count(p_profile_id uuid)
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT count(*)::bigint FROM public.follows WHERE profile_id = p_profile_id;
$$;

-- Email subscriptions (consent-gated, unsubscribe token, private emails)
CREATE TABLE IF NOT EXISTS public.profile_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  email text NOT NULL,
  consent boolean NOT NULL DEFAULT false,
  notify_updates boolean NOT NULL DEFAULT true,
  unsubscribe_token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profile_subscriptions_unique UNIQUE (profile_id, email)
);

CREATE INDEX IF NOT EXISTS profile_subscriptions_profile_id_idx
  ON public.profile_subscriptions (profile_id);

ALTER TABLE public.profile_subscriptions ENABLE ROW LEVEL SECURITY;

-- Only the profile owner can read their own subscribers; anon/public cannot read emails.
DROP POLICY IF EXISTS "subscriptions_select_owner" ON public.profile_subscriptions;
CREATE POLICY "subscriptions_select_owner" ON public.profile_subscriptions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = profile_subscriptions.profile_id
        AND p.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "subscriptions_delete_owner" ON public.profile_subscriptions;
CREATE POLICY "subscriptions_delete_owner" ON public.profile_subscriptions
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = profile_subscriptions.profile_id
        AND p.user_id = auth.uid()
    )
  );
