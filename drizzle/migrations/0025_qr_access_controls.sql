-- Phase 3: Password protection, one-time/disposable QR, expiry, scan limits,
-- and opt-in email scan alerts (default OFF).
-- STATUS: Pending application to live Supabase database.

ALTER TABLE public.qr_assignments
  ADD COLUMN IF NOT EXISTS password_hash text,
  ADD COLUMN IF NOT EXISTS one_time boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS max_scans integer,
  ADD COLUMN IF NOT EXISTS scan_alert_email_enabled boolean NOT NULL DEFAULT false;

-- Basic sanity check so max_scans cannot be negative or zero when set.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'qr_assignments_max_scans_positive'
  ) THEN
    ALTER TABLE public.qr_assignments
      ADD CONSTRAINT qr_assignments_max_scans_positive
      CHECK (max_scans IS NULL OR max_scans > 0);
  END IF;
END $$;
