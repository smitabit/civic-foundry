-- Optional source URL for research-backed signals (run in Supabase SQL Editor)

ALTER TABLE public.city_signals
	ADD COLUMN IF NOT EXISTS source_url text;

CREATE INDEX IF NOT EXISTS city_signals_published_date_city_idx
	ON public.city_signals (city_id, published_date DESC);
