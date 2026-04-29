-- Run once in Supabase → SQL Editor if kit_requests is missing columns the app expects.
-- Adjust table/schema names if yours differ.

ALTER TABLE public.kit_requests
	ADD COLUMN IF NOT EXISTS founder_name text,
	ADD COLUMN IF NOT EXISTS email text,
	ADD COLUMN IF NOT EXISTS company_name text,
	ADD COLUMN IF NOT EXISTS city_id uuid REFERENCES public.city_profiles (id) ON DELETE SET NULL,
	ADD COLUMN IF NOT EXISTS custom_city_name text,
	ADD COLUMN IF NOT EXISTS use_case_template_id uuid REFERENCES public.use_case_templates (id) ON DELETE SET NULL,
	ADD COLUMN IF NOT EXISTS custom_use_case_description text,
	ADD COLUMN IF NOT EXISTS data_needs_description text,
	ADD COLUMN IF NOT EXISTS tech_stack text,
	ADD COLUMN IF NOT EXISTS stakeholders text[] DEFAULT '{}',
	ADD COLUMN IF NOT EXISTS complexity text;

COMMENT ON COLUMN public.kit_requests.city_id IS 'FK to city_profiles; null when user enters a custom city.';
