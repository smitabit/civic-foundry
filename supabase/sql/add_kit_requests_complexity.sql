-- Run in Supabase → SQL Editor if submit fails with:
-- "Could not find the 'complexity' column of 'kit_requests' in the schema cache"

ALTER TABLE public.kit_requests
	ADD COLUMN IF NOT EXISTS complexity text;

COMMENT ON COLUMN public.kit_requests.complexity IS 'simple | standard | advanced';
