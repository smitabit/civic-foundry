-- Waitlist emails from in-app CTAs (run in Supabase SQL Editor)
-- Inserts go through /api/waitlist using SUPABASE_SECRET_KEY (bypasses RLS).
-- Enable RLS with no public policies so anon/authenticated clients cannot read or write.

CREATE TABLE IF NOT EXISTS public.waitlist_signups (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
	email text NOT NULL,
	source text,
	city_id uuid REFERENCES public.city_profiles (id) ON DELETE SET NULL,
	created_at timestamptz NOT NULL DEFAULT now ()
);

CREATE INDEX IF NOT EXISTS waitlist_signups_email_idx ON public.waitlist_signups (email);
CREATE INDEX IF NOT EXISTS waitlist_signups_created_at_idx ON public.waitlist_signups (created_at DESC);

ALTER TABLE public.waitlist_signups ENABLE ROW LEVEL SECURITY;