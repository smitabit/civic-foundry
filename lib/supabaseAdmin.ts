import { createClient } from "@supabase/supabase-js";

function isValidSupabaseHttpUrl(url: string): boolean {
	try {
		const u = new URL(url);
		return u.protocol === "https:" || u.protocol === "http:";
	} catch {
		return false;
	}
}

/**
 * Server-only client using the secret key (bypasses RLS). Use only in Route Handlers,
 * Server Actions, or `server-only` modules — never import from client components.
 */
export function createSupabaseAdmin() {
	const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
	const secret = (process.env.SUPABASE_SECRET_KEY ?? "").trim();
	if (!url || !secret) {
		throw new Error(
			"createSupabaseAdmin: set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY"
		);
	}
	if (!isValidSupabaseHttpUrl(url)) {
		throw new Error(
			"NEXT_PUBLIC_SUPABASE_URL must be your Supabase Project URL (https://....supabase.co), not an API key."
		);
	}
	return createClient(url, secret, {
		auth: { persistSession: false, autoRefreshToken: false },
	});
}
