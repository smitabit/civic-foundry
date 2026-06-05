import { isFeaturedCityName } from "@/lib/featured-cities";
import { sortSignalsByPublishedDateDesc } from "@/lib/intelligence-ui";
import { createSupabaseAdmin } from "@/lib/supabase";

export type CityIntelligencePayload = {
	city: Record<string, unknown>;
	contacts: Record<string, unknown>[];
	orgChart: Record<string, unknown>[];
	signals: Record<string, unknown>[];
	budgetCycle: Record<string, unknown> | null;
};

export async function fetchCityIntelligencePage(
	cityId: string
): Promise<CityIntelligencePayload | null> {
	const supabase = createSupabaseAdmin();

	const { data: city, error: cErr } = await supabase
		.from("city_profiles")
		.select("*")
		.eq("id", cityId)
		.maybeSingle();

	if (cErr || !city) {
		return null;
	}

	if (!isFeaturedCityName(String((city as { city_name?: string }).city_name ?? ""))) {
		return null;
	}

	const [contactsRes, orgRes, signalsRes, budgetRes] = await Promise.all([
		supabase
			.from("city_contacts")
			.select("*")
			.eq("city_id", cityId)
			.order("name", { ascending: true }),
		supabase
			.from("city_org_chart")
			.select("*")
			.eq("city_id", cityId)
			.order("department_name", { ascending: true }),
		supabase
			.from("city_signals")
			.select("*")
			.eq("city_id", cityId)
			.order("relevance_score", { ascending: false })
			.order("published_date", { ascending: false }),
		supabase.from("city_budget_cycles").select("*").eq("city_id", cityId).maybeSingle(),
	]);

	return {
		city: city as Record<string, unknown>,
		contacts: (contactsRes.data ?? []) as Record<string, unknown>[],
		orgChart: (orgRes.data ?? []) as Record<string, unknown>[],
		signals: sortSignalsByPublishedDateDesc(
			(signalsRes.data ?? []) as Record<string, unknown>[]
		),
		budgetCycle: (budgetRes.data as Record<string, unknown> | null) ?? null,
	};
}
