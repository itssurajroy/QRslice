-- Migration 0023: widen tool_usage_events.tool_slug to all 84 free tools.
-- Apply AFTER 0013_tool_usage_events.sql, 0014_tool_usage_slugs.sql and
-- 0016_tool_slugs_v2.sql (and after 0015, 0017-0022 in sequence).
--
-- Safe & idempotent: re-running replaces the CHECK constraint with the
-- same full 84-slug list. The existing constraint name is not assumed --
-- every CHECK constraint on public.tool_usage_events whose definition
-- mentions tool_slug is dropped first, then one named constraint is added.
-- No rows are touched; existing events keep working because the new list
-- is a superset of the 0016 list (66 slugs + 18 generator-hub slugs).
-- Slug list mirrors TOOL_SLUGS in src/lib/tools-catalog.ts (the single
-- source of truth). Until this is applied, analytics events for the
-- newest tools fail silently by design (counts-only, fire-and-forget)
-- and the tools themselves work normally.

DO $$
DECLARE
  _constraint record;
BEGIN
  IF to_regclass('public.tool_usage_events') IS NULL THEN
    RAISE EXCEPTION 'public.tool_usage_events does not exist. Apply migration 0013 before 0023.';
  END IF;

  FOR _constraint IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public'
      AND rel.relname = 'tool_usage_events'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) ILIKE '%tool_slug%'
  LOOP
    EXECUTE format(
      'ALTER TABLE public.tool_usage_events DROP CONSTRAINT %I',
      _constraint.conname
    );
  END LOOP;

  ALTER TABLE public.tool_usage_events
    ADD CONSTRAINT tool_usage_events_tool_slug_check
    CHECK (tool_slug IN (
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
      'rate-calculator',
      'google-review-qr-generator',
      'menu-qr-generator',
      'instagram-qr-generator',
      'social-qr-generator',
      'pdf-qr-generator',
      'bulk-qr-generator',
      'qr-poster-maker',
      'business-card-qr-generator',
      'event-qr-generator',
      'email-qr-generator',
      'phone-qr-generator',
      'location-qr-generator',
      'text-qr-generator',
      'gst-calculator',
      'emi-calculator',
      'discount-calculator',
      'hashtag-generator',
      'qr-safety-checker',
      'youtube-qr-generator',
      'linkedin-qr-generator',
      'telegram-qr-generator',
      'facebook-qr-generator',
      'x-qr-generator',
      'tiktok-qr-generator',
      'discord-qr-generator',
      'reddit-qr-generator',
      'pinterest-qr-generator',
      'sms-qr-generator',
      'spotify-qr-generator',
      'apple-music-qr-generator',
      'soundcloud-qr-generator',
      'twitch-qr-generator',
      'google-maps-qr-generator',
      'google-forms-qr-generator',
      'google-meet-qr-generator',
      'google-drive-qr-generator',
      'zoom-qr-generator',
      'calendly-qr-generator',
      'notion-qr-generator',
      'paypal-qr-generator',
      'razorpay-qr-generator',
      'amazon-storefront-qr-generator',
      'shopify-store-qr-generator',
      'crypto-wallet-qr-generator',
      'tripadvisor-qr-generator',
      'zomato-qr-generator',
      'airbnb-qr-generator',
      'google-play-qr-generator',
      'app-store-qr-generator',
      'github-qr-generator',
      'image-qr-generator',
      'secret-message-qr-generator',
      'snapchat-qr-generator',
      'line-qr-generator',
      'gmail-qr-generator',
      'facetime-qr-generator',
      'linktree-qr-generator',
      'mp3-audio-qr-generator',
      'google-docs-qr-generator',
      'google-slides-qr-generator',
      'mecard-qr-generator',
      'canva-qr-generator',
      'booking-form-qr-generator',
      'etsy-qr-generator',
      'pix-qr-generator',
      'coupon-qr-generator',
      'booking-com-qr-generator',
      'feedback-qr-generator',
      'app-download-qr-generator',
      'rickroll-qr-generator'
    ));
END
$$;

COMMENT ON CONSTRAINT tool_usage_events_tool_slug_check
  ON public.tool_usage_events IS
  'All 84 free-tool slugs from src/lib/tools-catalog.ts TOOL_SLUGS (migration 0023, after 0013/0014/0016).';

-- Verification (run manually after applying; expect one row whose
-- definition lists all 84 slugs):
-- SELECT conname, pg_get_constraintdef(oid)
-- FROM pg_constraint
-- WHERE conrelid = 'public.tool_usage_events'::regclass
--   AND conname = 'tool_usage_events_tool_slug_check';
