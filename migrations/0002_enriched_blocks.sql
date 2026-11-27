-- ENRICHED BLOCKS MIGRATION
-- Supports enriched creator media and blocks: video, audio, price_list, countdown, custom_html, social_grid

ALTER TABLE public.blocks DROP CONSTRAINT IF EXISTS blocks_type_check;
ALTER TABLE public.blocks ADD CONSTRAINT blocks_type_check CHECK (type IN (
  'link',
  'header',
  'image',
  'video',
  'audio',
  'social',
  'social_grid',
  'product',
  'upi',
  'email',
  'qr',
  'price_list',
  'countdown',
  'custom_html'
));

-- Update policies to include paid checks for audio, price_list, countdown, and custom_html
ALTER POLICY "public read active blocks" ON public.blocks
  USING ((active AND public.profile_public(profile_id) AND (type NOT IN ('product','email','price_list','custom_html','audio','countdown') OR public.profile_paid(profile_id))) OR public.owns_profile(profile_id));

ALTER POLICY "owner insert blocks" ON public.blocks
  WITH CHECK (public.owns_profile(profile_id) AND (type NOT IN ('product','email','price_list','custom_html','audio','countdown') OR public.profile_paid(profile_id)));

ALTER POLICY "owner update blocks" ON public.blocks
  USING (public.owns_profile(profile_id))
  WITH CHECK (public.owns_profile(profile_id) AND (type NOT IN ('product','email','price_list','custom_html','audio','countdown') OR public.profile_paid(profile_id) OR NOT active));
