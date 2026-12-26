-- Migration 0033: Real User Testimonials (moderation-gated)
-- Public can only read approved testimonials. Users cannot self-approve.

CREATE TABLE IF NOT EXISTS public.testimonials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 80),
  role text CHECK (role IS NULL OR char_length(trim(role)) <= 80),
  quote text NOT NULL CHECK (char_length(trim(quote)) BETWEEN 10 AND 400),
  rating integer CHECK (rating IS NULL OR (rating BETWEEN 1 AND 5)),
  approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS testimonials_approved_idx ON public.testimonials (approved, created_at DESC);

ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "testimonials_select_approved" ON public.testimonials;
CREATE POLICY "testimonials_select_approved" ON public.testimonials
  FOR SELECT USING (approved = true);

DROP POLICY IF EXISTS "testimonials_insert_unapproved" ON public.testimonials;
CREATE POLICY "testimonials_insert_unapproved" ON public.testimonials
  FOR INSERT WITH CHECK (approved = false);
