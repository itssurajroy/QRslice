-- Migration 0010: Concurrency & RLS Hardening
-- Safe & idempotent: adds active payout uniqueness and atomic download token consumption RPC.

-- 1. Enforce at most one active ('requested' or 'processing') payout per creator profile
CREATE UNIQUE INDEX IF NOT EXISTS idx_payouts_one_active_per_profile
  ON public.payouts (profile_id)
  WHERE status IN ('requested', 'processing');

-- 2. Atomic download token consumption RPC (prevents concurrent max_downloads bypass)
CREATE OR REPLACE FUNCTION public.consume_download_token(_token_id uuid)
RETURNS TABLE (downloads_used integer, max_downloads integer)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.download_tokens
  SET downloads_used = public.download_tokens.downloads_used + 1
  WHERE id = _token_id
    AND public.download_tokens.downloads_used < public.download_tokens.max_downloads
  RETURNING public.download_tokens.downloads_used, public.download_tokens.max_downloads;
$$;

REVOKE ALL ON FUNCTION public.consume_download_token(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_download_token(uuid) TO service_role;
