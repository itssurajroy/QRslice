-- Migration 0017: assignable printed QR inventory (standees / cards /
-- stickers sold to shops). One printed code, qrslice.com/q/{code}, whose
-- destination the admin (or the buyer, via claim) can set and change at
-- any time, so stock is printed once and never reprinted per menu.
--
-- Apply AFTER 0015_hosted_pages.sql (and after 0016 if a parallel slice
-- adds one) in the Supabase SQL editor. Safe & idempotent: tables,
-- policies and triggers are created only if missing (policies are
-- dropped and recreated with the same definitions).
--
-- Why a new table instead of reusing public.dynamic_qrs:
-- * dynamic_qrs.profile_id and destination_url are NOT NULL, so a blank,
--   unassigned printed code cannot exist there.
-- * dynamic_qrs is anon-readable while active; printed inventory (buyer
--   name/phone, sale price, notes, claim PIN hash) must never be.
-- * Inventory lifecycle (generated/printed/sold/assigned/active/paused)
--   and sale fields have no home in dynamic_qrs.
-- Scan telemetry also gets its own table so shop-standee scans never mix
-- into a creator's dynamic_qr_scans analytics.
--
-- Claim security (see src/lib/qr-assignments.functions.ts):
-- * A code is claimable only while status = 'sold' (admin marks it sold
--   first), so photographing unsold stock cannot hijack it.
-- * Claiming also needs the one-time claim PIN printed on the admin
--   print sheet / back label, never on the customer-facing standee.
--   Only its SHA-256 hash is stored; the hash is cleared on claim or on
--   manual admin assignment, and the admin can rotate the PIN.
-- * The claim write is a single conditional UPDATE (status='sold', no
--   owner, no destination, PIN hash matches), so two claimants cannot
--   both win and an assigned code can never be re-claimed.
--
-- RLS: anon gets nothing. Authenticated admins (has_role) get full CRUD.
-- A buyer who claimed a code can SELECT their own rows; every write
-- still goes through a server function that re-checks ownership, plan
-- limits and destination safety with the service role. The public
-- /q/{code} redirect resolves server-side only.

CREATE TABLE IF NOT EXISTS public.qr_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- 8-12 chars from a 32-symbol alphabet with no 0/O/1/I look-alikes
  -- (ABCDEFGHJKLMNPQRSTUVWXYZ23456789): 8 chars is ~1.1e12 codes, so a
  -- printed code cannot be guessed or enumerated in practice.
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-HJ-NP-Z2-9]{8,12}$'),
  -- What the printed piece is sold as. Drives the print headline/design;
  -- the destination can still be repointed to anything later.
  product_type text NOT NULL DEFAULT 'custom' CHECK (product_type IN (
    'menu', 'review', 'upi', 'wifi', 'instagram', 'profile', 'custom'
  )),
  print_format text NOT NULL DEFAULT 'standee' CHECK (print_format IN (
    'standee', 'card', 'sticker'
  )),
  batch_label text NOT NULL DEFAULT '' CHECK (char_length(batch_label) <= 80),
  -- Internal label, e.g. "Table 4" or the shop it was printed for.
  label text NOT NULL DEFAULT '' CHECK (char_length(label) <= 120),
  status text NOT NULL DEFAULT 'generated' CHECK (status IN (
    'generated', 'printed', 'sold', 'assigned', 'active', 'paused'
  )),
  -- Destination. destination_url is the resolved absolute target the
  -- redirect uses (https://... or upi://pay?...); the typed columns say
  -- where it came from so the admin UI can show and edit it honestly.
  destination_type text CHECK (destination_type IN (
    'hosted', 'profile', 'external', 'review', 'instagram', 'upi'
  )),
  destination_url text CHECK (
    destination_url IS NULL
    OR destination_url ~ '^(https://|upi://pay\?)'
  ),
  destination_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  destination_hosted_type text CHECK (destination_hosted_type IN (
    'menu', 'services', 'pay', 'contact', 'wifi',
    'offers', 'event', 'feedback', 'book'
  )),
  destination_hosted_slug text NOT NULL DEFAULT ''
    CHECK (destination_hosted_slug = '' OR destination_hosted_slug ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  destination_label text NOT NULL DEFAULT '' CHECK (char_length(destination_label) <= 160),
  -- Buyer / owner. owner_profile_id is set when the buyer claims the
  -- code (or the admin assigns it to a shop's profile); buyer_name and
  -- buyer_phone are the admin's sale record and are admin-only data.
  owner_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  buyer_name text NOT NULL DEFAULT '' CHECK (char_length(buyer_name) <= 120),
  buyer_phone text NOT NULL DEFAULT '' CHECK (char_length(buyer_phone) <= 24),
  sale_price_inr numeric(12, 2) CHECK (
    sale_price_inr IS NULL OR (sale_price_inr >= 0 AND sale_price_inr <= 10000000)
  ),
  sold_at timestamptz,
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 1000),
  pause_reason text NOT NULL DEFAULT '' CHECK (char_length(pause_reason) <= 200),
  -- Claim: hash only, cleared once claimed/assigned. claim_expires_at is
  -- set when the code is marked sold (server default: 90 days).
  claim_pin_hash text CHECK (
    claim_pin_hash IS NULL OR claim_pin_hash ~ '^[0-9a-f]{64}$'
  ),
  claim_expires_at timestamptz,
  claimed_by uuid,
  claimed_at timestamptz,
  scans_count bigint NOT NULL DEFAULT 0 CHECK (scans_count >= 0),
  last_scanned_at timestamptz,
  created_by uuid,
  assigned_by uuid,
  assigned_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- A live or pre-assigned code must always have somewhere to go.
  CHECK (
    status NOT IN ('assigned', 'active') OR destination_url IS NOT NULL
  )
);

CREATE TABLE IF NOT EXISTS public.qr_assignment_scans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES public.qr_assignments(id) ON DELETE CASCADE,
  code text NOT NULL,
  device_type text CHECK (device_type IN ('mobile', 'tablet', 'desktop', 'bot')),
  referrer text CHECK (referrer IS NULL OR char_length(referrer) <= 500),
  ip_hash text CHECK (ip_hash IS NULL OR char_length(ip_hash) <= 64),
  scanned_at timestamptz NOT NULL DEFAULT now()
);

-- Audit trail: generation, print/sale status changes, assignment,
-- claim attempts (success and failure), pause/unassign, PIN rotation.
-- detail never carries buyer phone or the claim PIN.
CREATE TABLE IF NOT EXISTS public.qr_assignment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid REFERENCES public.qr_assignments(id) ON DELETE CASCADE,
  code text NOT NULL DEFAULT '',
  actor_user_id uuid,
  actor_kind text NOT NULL DEFAULT 'system' CHECK (actor_kind IN (
    'admin', 'owner', 'claim', 'system'
  )),
  action text NOT NULL CHECK (char_length(action) BETWEEN 1 AND 60),
  detail jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(detail) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS qr_assignments_status_idx
  ON public.qr_assignments (status, created_at DESC);
CREATE INDEX IF NOT EXISTS qr_assignments_batch_idx
  ON public.qr_assignments (batch_label, created_at DESC);
CREATE INDEX IF NOT EXISTS qr_assignments_owner_idx
  ON public.qr_assignments (owner_profile_id)
  WHERE owner_profile_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS qr_assignments_product_idx
  ON public.qr_assignments (product_type, status);
CREATE INDEX IF NOT EXISTS qr_assignment_scans_assignment_idx
  ON public.qr_assignment_scans (assignment_id, scanned_at DESC);
CREATE INDEX IF NOT EXISTS qr_assignment_events_assignment_idx
  ON public.qr_assignment_events (assignment_id, created_at DESC);

ALTER TABLE public.qr_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_assignment_scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_assignment_events ENABLE ROW LEVEL SECURITY;

-- Grants: least privilege. Anon gets nothing at all (the redirect and
-- the claim page resolve through server functions). Authenticated gets
-- table privileges, but the policies below limit CRUD to admins and
-- SELECT to the owning buyer. Service role bypasses RLS for the server
-- functions, which re-check admin/owner/plan on every call.
REVOKE ALL ON public.qr_assignments FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.qr_assignment_scans FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.qr_assignment_events FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.qr_assignments TO authenticated;
GRANT SELECT ON public.qr_assignment_scans TO authenticated;
GRANT SELECT ON public.qr_assignment_events TO authenticated;
GRANT ALL ON public.qr_assignments, public.qr_assignment_scans,
             public.qr_assignment_events TO service_role;

-- qr_assignments policies ------------------------------------------------
DROP POLICY IF EXISTS "admin read qr assignments" ON public.qr_assignments;
CREATE POLICY "admin read qr assignments" ON public.qr_assignments
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR (owner_profile_id IS NOT NULL AND public.owns_profile(owner_profile_id))
  );

DROP POLICY IF EXISTS "admin insert qr assignments" ON public.qr_assignments;
CREATE POLICY "admin insert qr assignments" ON public.qr_assignments
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "admin update qr assignments" ON public.qr_assignments;
CREATE POLICY "admin update qr assignments" ON public.qr_assignments
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "admin delete qr assignments" ON public.qr_assignments;
CREATE POLICY "admin delete qr assignments" ON public.qr_assignments
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Scans / events: admin reads all; a claiming buyer reads their own
-- code's scans and audit rows. No direct writes for anyone but the
-- service role (server functions).
DROP POLICY IF EXISTS "read qr assignment scans" ON public.qr_assignment_scans;
CREATE POLICY "read qr assignment scans" ON public.qr_assignment_scans
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR EXISTS (
      SELECT 1 FROM public.qr_assignments a
      WHERE a.id = assignment_id
        AND a.owner_profile_id IS NOT NULL
        AND public.owns_profile(a.owner_profile_id)
    )
  );

DROP POLICY IF EXISTS "read qr assignment events" ON public.qr_assignment_events;
CREATE POLICY "read qr assignment events" ON public.qr_assignment_events
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR EXISTS (
      SELECT 1 FROM public.qr_assignments a
      WHERE a.id = assignment_id
        AND a.owner_profile_id IS NOT NULL
        AND public.owns_profile(a.owner_profile_id)
    )
  );

-- updated_at maintenance ---------------------------------------------------
CREATE OR REPLACE FUNCTION public.qr_assignments_touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS qr_assignments_touch_trg ON public.qr_assignments;
CREATE TRIGGER qr_assignments_touch_trg
  BEFORE UPDATE ON public.qr_assignments
  FOR EACH ROW EXECUTE FUNCTION public.qr_assignments_touch_updated_at();

-- Atomic scan recording for the public resolver: insert the telemetry
-- row and bump the counter in one call, so concurrent scans of a busy
-- shop standee never lose counts to a read-modify-write race. Service
-- role only; the resolver rate-limits before calling it.
CREATE OR REPLACE FUNCTION public.qr_assignment_record_scan(
  _assignment_id uuid,
  _code text,
  _device_type text,
  _referrer text,
  _ip_hash text
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.qr_assignment_scans
    (assignment_id, code, device_type, referrer, ip_hash)
  VALUES (_assignment_id, _code, _device_type, _referrer, _ip_hash);
  UPDATE public.qr_assignments
  SET scans_count = scans_count + 1, last_scanned_at = now()
  WHERE id = _assignment_id;
END;
$$;
REVOKE ALL ON FUNCTION public.qr_assignment_record_scan(uuid, text, text, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.qr_assignment_record_scan(uuid, text, text, text, text)
  TO service_role;

COMMENT ON TABLE public.qr_assignments IS
  'Assignable printed QR inventory (qrslice.com/q/{code}) sold as standees/cards/stickers. Migration 0017, apply after 0015 (and 0016 if present). Admin-only CRUD via has_role; anon has no access; public redirect and claim resolve in server functions. Claim PIN is stored as a SHA-256 hash only.';
COMMENT ON TABLE public.qr_assignment_scans IS
  'Scan telemetry for assignable printed QRs. Written only by the /q/{code} server resolver (service role) after rate-limit checks.';
COMMENT ON TABLE public.qr_assignment_events IS
  'Audit trail for assignable printed QRs: generation, sale, assignment, claim attempts, pause/unassign, PIN rotation. Never stores buyer phone or claim PIN.';
