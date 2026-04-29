-- Run the whole script in Supabase → SQL Editor once.
-- Adds every column the Civic Foundry intake + kit flow expects on public.kit_requests.
-- Each ALTER is separate so one missing FK table doesn’t block plain text columns.

ALTER TABLE public.kit_requests ADD COLUMN IF NOT EXISTS founder_name text;
ALTER TABLE public.kit_requests ADD COLUMN IF NOT EXISTS email text;
-- App also sends founder_email (some schemas use this name with NOT NULL)
ALTER TABLE public.kit_requests ADD COLUMN IF NOT EXISTS founder_email text;
ALTER TABLE public.kit_requests ADD COLUMN IF NOT EXISTS company_name text;
ALTER TABLE public.kit_requests ADD COLUMN IF NOT EXISTS custom_city_name text;
ALTER TABLE public.kit_requests ADD COLUMN IF NOT EXISTS custom_use_case_description text;
ALTER TABLE public.kit_requests ADD COLUMN IF NOT EXISTS data_needs_description text;
ALTER TABLE public.kit_requests ADD COLUMN IF NOT EXISTS tech_stack text;
ALTER TABLE public.kit_requests ADD COLUMN IF NOT EXISTS complexity text;

ALTER TABLE public.kit_requests ADD COLUMN IF NOT EXISTS stakeholders text[] DEFAULT '{}';

-- FKs (skip these two lines if Supabase errors about missing referenced tables):
ALTER TABLE public.kit_requests ADD COLUMN IF NOT EXISTS city_id uuid REFERENCES public.city_profiles (id) ON DELETE SET NULL;
ALTER TABLE public.kit_requests ADD COLUMN IF NOT EXISTS use_case_template_id uuid REFERENCES public.use_case_templates (id) ON DELETE SET NULL;

-- If the two lines above fail, use these instead (no FK), then add FKs in the Table Editor:
-- ALTER TABLE public.kit_requests ADD COLUMN IF NOT EXISTS city_id uuid;
-- ALTER TABLE public.kit_requests ADD COLUMN IF NOT EXISTS use_case_template_id uuid;

-- Status for kit page + generation pipeline
ALTER TABLE public.kit_requests ADD COLUMN IF NOT EXISTS status text DEFAULT 'pending';
