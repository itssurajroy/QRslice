-- Migration 0013: free-tools usage events for signed-in users.
-- Safe & idempotent. Apply after 0012 in the Supabase SQL editor.
--
-- Privacy: one row per meaningful tool action, storing ONLY the tool
-- slug, the event type, the user id and a timestamp. QR payload contents
-- (URLs, UPI IDs, WiFi passwords, vCard data, bio text, invoice data,
-- scanned content) are never stored. Signed-out visitors write nothing:
-- there is no anon grant or policy on this table.
--
-- Existing tables do not fit this: block_events is profile-scoped and
-- paid-gated (migration 0004), so tool usage gets its own table.

CREATE TABLE IF NOT EXISTS public.tool_usage_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tool_slug text NOT NULL CHECK (tool_slug IN (
    'url-qr-generator',
    'upi-qr-generator',
    'wifi-qr-generator',
    'whatsapp-qr-generator',
    'vcard-qr-generator',
    'custom-qr-generator',
    'link-in-bio-qr-generator',
    'qr-generator',
    'qr-code-scanner',
    'utm-builder',
    'bio-generator',
    'income-calculator',
    'invoice-generator',
    'rate-calculator'
  )),
  event_type text NOT NULL CHECK (event_type IN (
    'open',
    'generate',
    'download_png',
    'download_svg',
    'download',
    'copy',
    'scan',
    'calculate',
    'export'
  )),
  created_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.tool_usage_events IS
  'Counts-only free-tool usage for signed-in users. Stores tool slug, event type and timestamp only; never QR payload contents.';

CREATE INDEX IF NOT EXISTS tool_usage_events_user_created_idx
  ON public.tool_usage_events (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS tool_usage_events_user_tool_idx
  ON public.tool_usage_events (user_id, tool_slug);

ALTER TABLE public.tool_usage_events ENABLE ROW LEVEL SECURITY;

-- Least privilege: signed-in users insert and read only their own rows.
-- No UPDATE/DELETE grant, no anon access.
REVOKE ALL ON public.tool_usage_events FROM PUBLIC, anon;
GRANT SELECT, INSERT ON public.tool_usage_events TO authenticated;
GRANT ALL ON public.tool_usage_events TO service_role;

DROP POLICY IF EXISTS "users insert own tool events" ON public.tool_usage_events;
CREATE POLICY "users insert own tool events"
  ON public.tool_usage_events
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "users read own tool events" ON public.tool_usage_events;
CREATE POLICY "users read own tool events"
  ON public.tool_usage_events
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Admin read follows the existing pattern (public.has_role, migration 0003).
DROP POLICY IF EXISTS "admin read tool events" ON public.tool_usage_events;
CREATE POLICY "admin read tool events"
  ON public.tool_usage_events
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- One-call summary for the dashboard "Free Tools" analytics tab.
-- SECURITY DEFINER with an explicit auth.uid() scope, same style as
-- creator_event_counts (migration 0004). Counts are computed server-side
-- so totals stay exact no matter how many events the user has.
CREATE OR REPLACE FUNCTION public.tool_usage_summary()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;
  RETURN jsonb_build_object(
    'total', (
      SELECT count(*) FROM public.tool_usage_events WHERE user_id = _uid
    ),
    'downloads', (
      SELECT count(*) FROM public.tool_usage_events
      WHERE user_id = _uid
        AND event_type IN ('download_png', 'download_svg', 'download', 'export')
    ),
    'last7', (
      SELECT count(*) FROM public.tool_usage_events
      WHERE user_id = _uid AND created_at >= now() - interval '7 days'
    ),
    'last30', (
      SELECT count(*) FROM public.tool_usage_events
      WHERE user_id = _uid AND created_at >= now() - interval '30 days'
    ),
    'perTool', COALESCE((
      SELECT jsonb_agg(row_to_json(t) ORDER BY t.total DESC)
      FROM (
        SELECT
          tool_slug,
          count(*)::bigint AS total,
          count(*) FILTER (
            WHERE event_type IN ('download_png', 'download_svg', 'download', 'export')
          )::bigint AS downloads,
          max(created_at) AS last_used_at
        FROM public.tool_usage_events
        WHERE user_id = _uid
        GROUP BY tool_slug
      ) t
    ), '[]'::jsonb),
    'recent', COALESCE((
      SELECT jsonb_agg(row_to_json(r))
      FROM (
        SELECT tool_slug, event_type, created_at
        FROM public.tool_usage_events
        WHERE user_id = _uid
        ORDER BY created_at DESC
        LIMIT 20
      ) r
    ), '[]'::jsonb),
    'daily', COALESCE((
      SELECT jsonb_agg(row_to_json(d) ORDER BY d.day)
      FROM (
        SELECT
          to_char(day, 'YYYY-MM-DD') AS day,
          count(e.id)::bigint AS count
        FROM generate_series(
          date_trunc('day', now()) - interval '29 days',
          date_trunc('day', now()),
          interval '1 day'
        ) AS day
        LEFT JOIN public.tool_usage_events e
          ON e.user_id = _uid
          AND e.created_at >= day
          AND e.created_at < day + interval '1 day'
        GROUP BY day
      ) d
    ), '[]'::jsonb)
  );
END;
$$;
REVOKE ALL ON FUNCTION public.tool_usage_summary() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.tool_usage_summary() TO authenticated, service_role;
