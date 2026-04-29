import { NextResponse } from "next/server";
import { callClaude } from "@/lib/anthropic";
import { parseJsonArray } from "@/lib/json-from-claude";
import { createSupabaseAdmin } from "@/lib/supabase";
import { isUuid } from "@/lib/uuid";

export const runtime = "nodejs";
export const maxDuration = 120;

const SYSTEM =
	"You are a government organizational expert. Generate realistic city government org chart data for govtech sales intelligence. Output only valid JSON.";

type Body = { city_id?: string };

function str(v: unknown, fb = "Not specified"): string {
	if (v == null || v === "") return fb;
	return String(v);
}

function formatDepts(v: unknown): string {
	if (v == null) return "Not specified";
	if (Array.isArray(v)) return v.map(String).join(", ") || "Not specified";
	return String(v);
}

export async function POST(request: Request) {
	let body: Body;
	try {
		body = (await request.json()) as Body;
	} catch {
		return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
	}

	const city_id = body.city_id?.trim();
	if (!city_id || !isUuid(city_id)) {
		return NextResponse.json(
			{ ok: false, error: "Missing or invalid city_id" },
			{ status: 400 }
		);
	}

	try {
		const supabase = createSupabaseAdmin();
		const { data: city, error: cErr } = await supabase
			.from("city_profiles")
			.select("*")
			.eq("id", city_id)
			.maybeSingle();

		if (cErr || !city) {
			return NextResponse.json(
				{ ok: false, error: cErr?.message ?? "City not found" },
				{ status: 404 }
			);
		}

		const c = city as Record<string, unknown>;
		const user = `Generate a realistic org chart for ${str(c.city_name)}, ${str(c.state)} focused on departments most relevant to govtech sales.
Known systems: ${str(c.crm_system)}, ${str(c.permitting_system)}
Known departments: ${formatDepts(c.key_departments)}
Generate 6-8 departments. For each include:

department_name
parent_department (null if top level)
head_of_department (realistic name)
head_title (realistic government title)
relevance_to_govtech (1 sentence on why this department matters for tech sales)
budget_owner (boolean)

Return as a JSON array.`;

		const raw = await callClaude(SYSTEM, user);
		const arr = parseJsonArray(raw);

		await supabase.from("city_org_chart").delete().eq("city_id", city_id);

		const rows: Record<string, unknown>[] = [];

		for (const item of arr) {
			if (!item || typeof item !== "object") continue;
			const o = item as Record<string, unknown>;
			const parent = o.parent_department;
			const { data: row, error: insErr } = await supabase
				.from("city_org_chart")
				.insert({
					city_id,
					department_name: String(o.department_name ?? "Department"),
					parent_department:
						parent === null || parent === undefined || parent === ""
							? null
							: String(parent),
					head_of_department: String(o.head_of_department ?? ""),
					head_title: String(o.head_title ?? ""),
					relevance_to_govtech: String(o.relevance_to_govtech ?? ""),
					budget_owner: Boolean(o.budget_owner),
				})
				.select("*")
				.single();

			if (insErr) {
				return NextResponse.json(
					{ ok: false, error: insErr.message },
					{ status: 500 }
				);
			}
			rows.push(row as Record<string, unknown>);
		}

		return NextResponse.json({ ok: true, departments: rows });
	} catch (e) {
		const msg = e instanceof Error ? e.message : "Generation failed";
		return NextResponse.json({ ok: false, error: msg }, { status: 500 });
	}
}
