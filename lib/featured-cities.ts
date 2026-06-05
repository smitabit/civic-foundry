import type { SupabaseClient } from "@supabase/supabase-js";

/** Default focus cities when FEATURED_CITY_NAMES is unset. */
const DEFAULT_FEATURED_CITY_NAMES = [
	"San Francisco",
	"San José",
	"Los Angeles",
	"Oakland",
	"Long Beach",
] as const;

/** Strip accents so "San Jose" matches "San José". */
export function normalizeCityNameKey(name: string): string {
	return name
		.trim()
		.toLowerCase()
		.normalize("NFD")
		.replace(/\p{M}/gu, "");
}

/** Comma-separated list from env, or product defaults. */
export function getFeaturedCityNames(): string[] {
	const raw = process.env.FEATURED_CITY_NAMES?.trim();
	if (!raw) return [...DEFAULT_FEATURED_CITY_NAMES];
	return raw
		.split(",")
		.map((s) => s.trim())
		.filter(Boolean);
}

const featuredKeys = (): Set<string> =>
	new Set(getFeaturedCityNames().map(normalizeCityNameKey));

export function isFeaturedCityName(name: string): boolean {
	const key = normalizeCityNameKey(name);
	if (!key) return false;
	return featuredKeys().has(key);
}

export function filterFeaturedCities<
	T extends { city_name?: string | null },
>(cities: T[]): T[] {
	return cities.filter((c) => isFeaturedCityName(String(c.city_name ?? "")));
}

export async function fetchFeaturedCityIds(
	supabase: SupabaseClient
): Promise<string[]> {
	const { data, error } = await supabase
		.from("city_profiles")
		.select("id, city_name");
	if (error) throw new Error(error.message);
	return filterFeaturedCities(
		(data ?? []) as { id: string; city_name?: string | null }[]
	).map((c) => String(c.id));
}
