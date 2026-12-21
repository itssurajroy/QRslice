-- Migration 0021: QR claim PIN hardening (security slice 3).
--
-- Apply AFTER 0017_qr_assignments.sql (and after 0020 if a parallel
-- slice adds one) in the Supabase SQL editor. Safe & idempotent.
-- Do not apply automatically from app code; this file is reviewed and
-- applied by the owner like every other migration.
--
-- What changes:
-- * qr_assignments.claim_failed_attempts counts wrong-PIN attempts
--   against the current claim PIN, in total (not per minute).
-- * qr_assignments.claim_pin_invalidated_at records when the cap was
--   hit. At 10 failed attempts the server clears claim_pin_hash and
--   claim_expires_at, so the code cannot be claimed until an admin
--   rotates the PIN (rotation resets the counter).
-- * qr_assignment_record_claim_failure() increments atomically, so
--   parallel guesses cannot slip past the cap, and only ever touches
--   a still-sold, unowned, undestined code (a race loser after a
--   successful claim cannot harm the winner). Service role only.
--
-- App behaviour before this migration is applied: the server falls
-- back to counting claim_failed audit rows since the last PIN mint
-- and clears the hash itself at the cap, so the limit already holds;
-- this migration makes the counter atomic and queryable.
--
-- Also note (app-side, no SQL): claim PIN hashes are now
-- HMAC-SHA-256 keyed with the CLAIM_PIN_PEPPER server secret instead
-- of a plain SHA-256, and new claim windows last 14 days instead of
-- 90. PINs minted before that change will not verify afterwards;
-- admin-rotate outstanding PINs after setting CLAIM_PIN_PEPPER.

ALTER TABLE public.qr_assignments
  ADD COLUMN IF NOT EXISTS claim_failed_attempts integer NOT NULL DEFAULT 0
    CHECK (claim_failed_attempts >= 0),
  ADD COLUMN IF NOT EXISTS claim_pin_invalidated_at timestamptz;

CREATE OR REPLACE FUNCTION public.qr_assignment_record_claim_failure(
  _assignment_id uuid,
  _max_attempts integer
)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _attempts integer;
BEGIN
  UPDATE public.qr_assignments
  SET claim_failed_attempts = claim_failed_attempts + 1,
      claim_pin_hash = CASE
        WHEN claim_failed_attempts + 1 >= _max_attempts THEN NULL
        ELSE claim_pin_hash
      END,
      claim_expires_at = CASE
        WHEN claim_failed_attempts + 1 >= _max_attempts THEN NULL
        ELSE claim_expires_at
      END,
      claim_pin_invalidated_at = CASE
        WHEN claim_failed_attempts + 1 >= _max_attempts THEN now()
        ELSE claim_pin_invalidated_at
      END
  WHERE id = _assignment_id
    AND status = 'sold'
    AND owner_profile_id IS NULL
    AND destination_url IS NULL
    AND claim_pin_hash IS NOT NULL
  RETURNING claim_failed_attempts INTO _attempts;
  -- No row updated (already claimed/assigned/invalidated): report the
  -- stored counter so the caller still answers generically.
  IF _attempts IS NULL THEN
    SELECT claim_failed_attempts INTO _attempts
    FROM public.qr_assignments
    WHERE id = _assignment_id;
  END IF;
  RETURN COALESCE(_attempts, 0);
END;
$$;
REVOKE ALL ON FUNCTION public.qr_assignment_record_claim_failure(uuid, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.qr_assignment_record_claim_failure(uuid, integer)
  TO service_role;

COMMENT ON COLUMN public.qr_assignments.claim_failed_attempts IS
  'Wrong claim-PIN attempts against the current PIN, in total. At 10 the PIN is invalidated (hash cleared) and an admin rotation is required. Reset when a fresh PIN is minted. Migration 0021.';
COMMENT ON COLUMN public.qr_assignments.claim_pin_invalidated_at IS
  'When the claim PIN was invalidated by the failed-attempt cap. Cleared when a fresh PIN is minted. Migration 0021.';
