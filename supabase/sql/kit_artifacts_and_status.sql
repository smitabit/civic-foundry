-- kit_artifacts: stores AI-generated outputs per kit request
CREATE TABLE IF NOT EXISTS public.kit_artifacts (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid (),
	kit_request_id uuid NOT NULL REFERENCES public.kit_requests (id) ON DELETE CASCADE,
	artifact_type text NOT NULL,
	content text NOT NULL,
	content_format text NOT NULL,
	generation_method text NOT NULL DEFAULT 'ai_generated',
	generation_prompt text NOT NULL,
	created_at timestamptz NOT NULL DEFAULT now ()
);

CREATE INDEX IF NOT EXISTS kit_artifacts_kit_request_id_idx ON public.kit_artifacts (kit_request_id);

-- Optional: track pipeline state on kit_requests
ALTER TABLE public.kit_requests
	ADD COLUMN IF NOT EXISTS status text DEFAULT 'pending';

COMMENT ON COLUMN public.kit_requests.status IS 'e.g. pending | generating | complete';
