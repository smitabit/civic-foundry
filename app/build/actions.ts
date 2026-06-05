"use server";

import {
	fetchFeaturedCityIds,
	filterFeaturedCities,
} from "@/lib/featured-cities";
import { createSupabaseAdmin } from "@/lib/supabaseAdmin";
import {
	normalizeUseCaseRows,
	type CityProfileRow,
	type KitRequestInsert,
	type UseCaseTemplateRow,
} from "@/lib/intake";

export type IntakeOptionsResult = {
	cities: CityProfileRow[];
	useCases: UseCaseTemplateRow[];
	error: string | null;
};

function friendlySupabaseNetworkError(raw: string): string {
	const m = raw.toLowerCase();
	if (
		m.includes("fetch failed") ||
		m.includes("enotfound") ||
		m.includes("getaddrinfo") ||
		m.includes("networkerror")
	) {
		return (
			"Cannot reach Supabase (DNS/network). Check NEXT_PUBLIC_SUPABASE_URL in .env.local " +
			"(Supabase → Settings → API → Project URL, e.g. https://abcd1234.supabase.co). " +
			"If the URL is correct, try another network or DNS (some school/work Wi‑Fi block *.supabase.co)."
		);
	}
	return raw;
}

/**
 * Load dropdown options on the server (avoids browser "Failed to fetch" to Supabase
 * from ad blockers, extensions, or env not available client-side).
 */
export async function getIntakeFormOptions(): Promise<IntakeOptionsResult> {
	let supabase;
	try {
		supabase = createSupabaseAdmin();
	} catch {
		return {
			cities: [],
			useCases: [],
			error:
				"Server is not configured for Supabase (missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY).",
		};
	}

	const errParts: string[] = [];

	const citiesRes = await supabase
		.from("city_profiles")
		.select("id, city_name, state")
		.order("city_name");

	let cities: CityProfileRow[] = [];
	if (citiesRes.error) {
		errParts.push(`Cities: ${friendlySupabaseNetworkError(citiesRes.error.message)}`);
	} else {
		cities = filterFeaturedCities(
			(citiesRes.data ?? []) as CityProfileRow[]
		);
	}

	let ucRes = await supabase
		.from("use_case_templates")
		.select("*")
		.order("name");
	if (ucRes.error) {
		ucRes = await supabase
			.from("use_case_templates")
			.select("*")
			.order("title");
	}
	if (ucRes.error) {
		ucRes = await supabase
			.from("use_case_templates")
			.select("*")
			.order("id");
	}

	let useCases: UseCaseTemplateRow[] = [];
	if (ucRes.error) {
		errParts.push(
			`Use cases: ${friendlySupabaseNetworkError(ucRes.error.message)}`
		);
	} else {
		useCases = normalizeUseCaseRows(ucRes.data);
	}

	// One clear banner if both failed the same way (typical DNS/network).
	const joined = errParts.join(" ");
	const deduped =
		errParts.length === 2 &&
		errParts[0].startsWith("Cities:") &&
		errParts[1].startsWith("Use cases:") &&
		errParts[0].slice(8) === errParts[1].slice(11)
			? errParts[0].replace(/^Cities:\s*/, "")
			: joined;

	return {
		cities,
		useCases,
		error: errParts.length ? deduped : null,
	};
}

export type SubmitKitResult =
	| { ok: true; id: string }
	| { ok: false; error: string };

export async function submitKitRequest(
	payload: KitRequestInsert
): Promise<SubmitKitResult> {
	let supabase;
	try {
		supabase = createSupabaseAdmin();
	} catch {
		return {
			ok: false,
			error:
				"Server is not configured for Supabase (missing URL or SUPABASE_SECRET_KEY).",
		};
	}

	const { data, error } = await supabase
		.from("kit_requests")
		.insert({
			founder_name: payload.founder_name,
			email: payload.email,
			founder_email: payload.email,
			company_name: payload.company_name,
			city_id: payload.city_id,
			custom_city_name: payload.custom_city_name,
			use_case_template_id: payload.use_case_template_id,
			custom_use_case_description: payload.custom_use_case_description,
			data_needs_description: payload.data_needs_description,
			tech_stack: payload.tech_stack,
			stakeholders: payload.stakeholders,
			complexity: payload.complexity,
		})
		.select("id")
		.single();

	if (error) {
		return { ok: false, error: error.message };
	}
	if (!data?.id) {
		return { ok: false, error: "No row returned after insert." };
	}
	return { ok: true, id: data.id };
}
