-- Run in Supabase SQL Editor if POST /api/watchlist fails with:
--   "there is no unique or exclusion constraint matching the ON CONFLICT specification"
--
-- Cause: `founder_watchlist` already existed when you ran intelligence_tables.sql,
-- so CREATE TABLE IF NOT EXISTS did not add UNIQUE (founder_email, city_id).

ALTER TABLE public.founder_watchlist
	ADD CONSTRAINT founder_watchlist_founder_email_city_id_key
	UNIQUE (founder_email, city_id);

-- If you see "already exists", the constraint is fine — no action needed.
-- If you see a duplicate-key error, remove duplicate rows first, then re-run.
