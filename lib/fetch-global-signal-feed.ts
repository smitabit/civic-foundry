import { fetchFeaturedCityIds } from "@/lib/featured-cities";
import { sortSignalsByPublishedDateDesc } from "@/lib/intelligence-ui";
import { createSupabaseAdmin } from "@/lib/supabase";

export type GlobalSignalFeedItem = {
	id: string;
	city_id: string;
	signal_type: string;
	title: string;
	summary: string;
	published_date: string;
	relevance_score: number;
	source_url?: string | null;
	city: { id: string; city_name?: string; state?: string | null } | null;
};

/** Most recent buying signals across all cities (newest first). */
export async function fetchGlobalSignalFeed(
	limit = 10
): Promise<GlobalSignalFeedItem[]> {
	const supabase = createSupabaseAdmin();
	const featuredCityIds = await fetchFeaturedCityIds(supabase);
	if (featuredCityIds.length === 0) return [];

	let query = supabase
		.from("city_signals")
		.select(
			"id, city_id, signal_type, title, summary, published_date, relevance_score, source_url"
		)
		.in("city_id", featuredCityIds)
		.order("published_date", { ascending: false })
		.order("created_at", { ascending: false })
		.limit(limit);

	const { data: feed, error } = await query;

	if (error?.message.includes("source_url")) {
		const fallback = await supabase
			.from("city_signals")
			.select(
				"id, city_id, signal_type, title, summary, published_date, relevance_score"
			)
			.in("city_id", featuredCityIds)
			.order("published_date", { ascending: false })
			.order("created_at", { ascending: false })
			.limit(limit);
		if (fallback.error) throw new Error(fallback.error.message);
		return buildFeed(fallback.data ?? [], supabase);
	}

	if (error) {
		throw new Error(error.message);
	}

	return buildFeed(feed ?? [], supabase);
}

async function buildFeed(
	rows: Record<string, unknown>[],
	supabase: ReturnType<typeof createSupabaseAdmin>
): Promise<GlobalSignalFeedItem[]> {
	const cityIds = [...new Set(rows.map((r) => String((r as { city_id: string }).city_id)))];

	const citiesMap = new Map<
		string,
		{ id: string; city_name?: string; state?: string | null }
	>();
	if (cityIds.length) {
		const { data: cities } = await supabase
			.from("city_profiles")
			.select("id, city_name, state")
			.in("id", cityIds);
		for (const c of cities ?? []) {
			const row = c as { id: string; city_name?: string; state?: string | null };
			citiesMap.set(String(row.id), row);
		}
	}

	const mapped = rows.map((s) => {
		const row = s as {
			id: string;
			city_id: string;
			signal_type: string;
			title: string;
			summary: string;
			published_date: string;
			relevance_score: number;
			source_url?: string | null;
		};
		return {
			...row,
			relevance_score: Number(row.relevance_score) || 5,
			source_url: row.source_url ?? null,
			city: citiesMap.get(row.city_id) ?? null,
		};
	});

	return sortSignalsByPublishedDateDesc(mapped) as GlobalSignalFeedItem[];
}
