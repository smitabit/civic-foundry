import { createSupabaseAdmin } from "@/lib/supabaseAdmin";

export type KitArtifactSummary = {
	id: string;
	artifact_type: string;
	content: string;
	content_format: string;
	generation_method: string | null;
	created_at: string | null;
};

export type KitBundle = {
	kitRequestId: string;
	status: string;
	cityDisplayName: string;
	useCaseDisplayName: string;
	artifacts: KitArtifactSummary[];
};

type Row = Record<string, unknown>;

function parseCustomCityName(custom: string | null | undefined): string {
	if (!custom?.trim()) return "Unknown city";
	return custom.split(",")[0].trim();
}

function parseCustomState(custom: string | null | undefined): string {
	if (!custom?.includes(",")) return "";
	return custom.split(",").slice(1).join(",").trim() || "";
}

export async function fetchKitBundle(
	kitRequestId: string
): Promise<KitBundle | null> {
	const supabase = createSupabaseAdmin();

	const { data: kit, error: kitErr } = await supabase
		.from("kit_requests")
		.select("*")
		.eq("id", kitRequestId)
		.maybeSingle();

	if (kitErr || !kit) {
		return null;
	}

	const k = kit as Row;

	const [cityRes, ucRes, artRes] = await Promise.all([
		k.city_id
			? supabase
					.from("city_profiles")
					.select("city_name, state")
					.eq("id", k.city_id as string)
					.maybeSingle()
			: Promise.resolve({ data: null, error: null }),
		k.use_case_template_id
			? supabase
					.from("use_case_templates")
					.select("name, title")
					.eq("id", k.use_case_template_id as string)
					.maybeSingle()
			: Promise.resolve({ data: null, error: null }),
		supabase
			.from("kit_artifacts")
			.select(
				"id, artifact_type, content, content_format, generation_method, created_at"
			)
			.eq("kit_request_id", kitRequestId)
			.order("created_at", { ascending: true }),
	]);

	const city = (cityRes.data as Row | null) ?? null;
	const uc = (ucRes.data as Row | null) ?? null;

	const cityName = String(
		city?.city_name ?? parseCustomCityName(k.custom_city_name as string)
	);
	const state = String(
		city?.state ?? parseCustomState(k.custom_city_name as string)
	);
	const cityDisplayName = state ? `${cityName}, ${state}` : cityName;

	const useCaseDisplayName = String(
		uc?.title ??
			uc?.name ??
			k.custom_use_case_description ??
			"Demo kit"
	).trim();

	const artErr = artRes.error;
	const artifacts = artRes.data;
	const raw = (artErr ? [] : (artifacts ?? [])) as Row[];
	if (artErr) {
		console.warn("[kit-bundle] kit_artifacts query failed:", artErr.message);
	}

	return {
		kitRequestId,
		status: String(k.status ?? "pending").toLowerCase(),
		cityDisplayName,
		useCaseDisplayName,
		artifacts: raw.map((a) => ({
			id: String(a.id),
			artifact_type: String(a.artifact_type),
			content: String(a.content ?? ""),
			content_format: String(a.content_format ?? "text"),
			generation_method: a.generation_method
				? String(a.generation_method)
				: null,
			created_at: a.created_at ? String(a.created_at) : null,
		})),
	};
}
