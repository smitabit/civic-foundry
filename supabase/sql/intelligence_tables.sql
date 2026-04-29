-- Intelligence + watchlist (run in Supabase SQL Editor)

CREATE TABLE IF NOT EXISTS public.city_signals (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
	city_id uuid NOT NULL REFERENCES public.city_profiles (id) ON DELETE CASCADE,
	signal_type text NOT NULL,
	title text NOT NULL,
	summary text NOT NULL,
	published_date date NOT NULL,
	relevance_score int NOT NULL DEFAULT 5,
	is_ai_generated boolean NOT NULL DEFAULT false,
	created_at timestamptz NOT NULL DEFAULT now ()
);

CREATE INDEX IF NOT EXISTS city_signals_city_id_idx ON public.city_signals (city_id);
CREATE INDEX IF NOT EXISTS city_signals_published_date_idx ON public.city_signals (published_date DESC);

CREATE TABLE IF NOT EXISTS public.city_org_chart (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
	city_id uuid NOT NULL REFERENCES public.city_profiles (id) ON DELETE CASCADE,
	department_name text NOT NULL,
	parent_department text,
	head_of_department text,
	head_title text,
	relevance_to_govtech text,
	budget_owner boolean NOT NULL DEFAULT false,
	created_at timestamptz NOT NULL DEFAULT now ()
);

CREATE INDEX IF NOT EXISTS city_org_chart_city_id_idx ON public.city_org_chart (city_id);

CREATE TABLE IF NOT EXISTS public.founder_watchlist (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
	founder_email text NOT NULL,
	city_id uuid NOT NULL REFERENCES public.city_profiles (id) ON DELETE CASCADE,
	use_case text NOT NULL,
	priority text NOT NULL CHECK (priority IN ('high', 'medium', 'low')),
	created_at timestamptz NOT NULL DEFAULT now (),
	UNIQUE (founder_email, city_id)
);

CREATE INDEX IF NOT EXISTS founder_watchlist_email_idx ON public.founder_watchlist (founder_email);

CREATE TABLE IF NOT EXISTS public.city_contacts (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
	city_id uuid NOT NULL REFERENCES public.city_profiles (id) ON DELETE CASCADE,
	name text NOT NULL,
	title text,
	department text,
	economic_buyer boolean NOT NULL DEFAULT false,
	champion_profile boolean NOT NULL DEFAULT false,
	notes text,
	created_at timestamptz NOT NULL DEFAULT now ()
);

CREATE INDEX IF NOT EXISTS city_contacts_city_id_idx ON public.city_contacts (city_id);

CREATE TABLE IF NOT EXISTS public.city_budget_cycles (
	city_id uuid PRIMARY KEY REFERENCES public.city_profiles (id) ON DELETE CASCADE,
	fiscal_year_label text,
	procurement_portal_url text,
	department_request_due date,
	proposal_due date,
	approval_due date,
	fiscal_year_start date,
	outreach_window_start date,
	outreach_window_end date,
	outreach_note text,
	updated_at timestamptz NOT NULL DEFAULT now ()
);

-- If founder_watchlist already existed without UNIQUE(founder_email, city_id),
-- upserts from the API can fail. Run: supabase/sql/ensure_founder_watchlist_unique.sql
