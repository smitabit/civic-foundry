import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function trimEnv(v: string | undefined): string {
	return (v ?? "").trim();
}

function isValidSupabaseHttpUrl(url: string): boolean {
	if (!url) return false;
	try {
		const u = new URL(url);
		return u.protocol === "https:" || u.protocol === "http:";
	} catch {
		return false;
	}
}

const supabaseUrl = trimEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
const supabaseKey = trimEnv(
	process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
		process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

let browserClient: SupabaseClient | null = null;

/**
 * Browser-only Supabase client. Returns null if env is missing (avoids throwing
 * during SSR/prerender when `createClient` would reject an empty URL).
 */
export function getSupabaseBrowser(): SupabaseClient | null {
	if (typeof window === "undefined") {
		return null;
	}
	if (!supabaseUrl || !supabaseKey) {
		console.warn(
			"[supabase] Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY)."
		);
		return null;
	}
	if (!isValidSupabaseHttpUrl(supabaseUrl)) {
		console.warn(
			"[supabase] NEXT_PUBLIC_SUPABASE_URL must be your Project URL (https://xxxx.supabase.co from Dashboard → Settings → API). It cannot be an API key."
		);
		return null;
	}
	if (!browserClient) {
		browserClient = createClient(supabaseUrl, supabaseKey);
	}
	return browserClient;
}

export type SupabaseClientType = NonNullable<
	ReturnType<typeof getSupabaseBrowser>
>;
