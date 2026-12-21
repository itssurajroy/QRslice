-- Migration 0016: widen tool_usage_events.tool_slug to all 66 free tools.
-- Apply AFTER 0013_tool_usage_events.sql and 0014_tool_usage_slugs.sql.
-- (0015 is the hosted-pages migration; it is independent of this one, so
-- 0015 and 0016 can be applied in either order relative to each other,
-- but both must come after 0013/0014 for this constraint to widen.)
--
-- Safe & idempotent: re-running replaces the CHECK constraint with the
-- same full 66-slug list. The existing constraint name is not assumed --
-- every CHECK constraint on public.tool_usage_events whose definition
-- mentions tool_slug is dropped first, then one named constraint is added.
-- No rows are touched; existing events keep working because the new list
-- is a superset of the 0014 list. Slug list mirrors TOOL_SLUGS in
-- src/lib/tools-catalog.ts (the single source of truth). Until this is
-- applied, analytics events for the new tools fail silently by design
-- (counts-only, fire-and-forget) and the tools themselves work normally.

DO $$
DECLARE
  _constraint record;
BEGIN
  IF to_regclass('public.tool_usage_events') IS NULL THEN
    RAISE EXCEPTION 'public.tool_usage_events does not exist. Apply migration 0013 before 0016.';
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
      'secret-message-qr-generator'
    ));
END
$$;

COMMENT ON CONSTRAINT tool_usage_events_tool_slug_check
  ON public.tool_usage_events IS
  'All 66 free-tool slugs from src/lib/tools-catalog.ts TOOL_SLUGS (migration 0016, after 0013/0014).';
