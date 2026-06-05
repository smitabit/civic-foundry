import { NextResponse } from "next/server";
import { callClaude } from "@/lib/anthropic";
import { ALLOWED_SIGNAL_TYPES, SIGNAL_TYPE_ORDER } from "@/lib/intelligence-ui";
import {
	extractPublishedDateFromText,
	parsePublishedDateString,
} from "@/lib/published-date";
import { parseJsonArray } from "@/lib/json-from-claude";
import { createSupabaseAdmin } from "@/lib/supabase";
import { isUuid } from "@/lib/uuid";

export const runtime = "nodejs";
export const maxDuration = 120;

const SYSTEM =
	"You are a government market intelligence analyst. Generate realistic city intelligence for GovTech founders targeting a specific city. Cover procurement triggers and broader city dynamics. Output only valid JSON.";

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
		const user = `Generate 5 realistic city intelligence signals for GovTech founders targeting ${str(c.city_name)}, ${str(c.state)} (population: ${str(c.population)}).
The city uses these systems: CRM: ${str(c.crm_system)}, Permitting: ${str(c.permitting_system)}
Key departments: ${formatDepts(c.key_departments)}
For each signal generate:

signal_type (one of: ${SIGNAL_TYPE_ORDER.join(", ")})
title (concise headline, max 10 words)
summary (3-4 sentences: what happened, why it matters for city operations, what it could mean for a GovTech founder)
published_date (exact YYYY-MM-DD of the news article or announcement; use the real publication date, never January 1 as a default)
relevance_score (1-10)

Return as a JSON array of 5 objects.`;

		const raw = await callClaude(SYSTEM, user);
		const arr = parseJsonArray(raw);

		const allowed = ALLOWED_SIGNAL_TYPES;

		const saved: Record<string, unknown>[] = [];

		for (const item of arr) {
			if (!item || typeof item !== "object") continue;
			const o = item as Record<string, unknown>;
			const signal_type = allowed.has(String(o.signal_type).toLowerCase())
				? String(o.signal_type).toLowerCase()
				: "news";
			const title = String(o.title ?? "Signal").slice(0, 200);
			const summary = String(o.summary ?? "");
			const published_date =
				parsePublishedDateString(o.published_date) ??
				extractPublishedDateFromText(summary);
			if (!published_date) continue;
			const relevance_score = Math.min(
				10,
				Math.max(1, Number(o.relevance_score) || 5)
			);

			const { data: row, error: insErr } = await supabase
				.from("city_signals")
				.insert({
					city_id,
					signal_type,
					title,
					summary,
					published_date,
					relevance_score,
					is_ai_generated: true,
				})
				.select("*")
				.single();

			if (insErr) {
				return NextResponse.json(
					{ ok: false, error: insErr.message },
					{ status: 500 }
				);
			}
			saved.push(row as Record<string, unknown>);
		}

		return NextResponse.json({ ok: true, signals: saved });
	} catch (e) {
		const msg = e instanceof Error ? e.message : "Generation failed";
		return NextResponse.json({ ok: false, error: msg }, { status: 500 });
	}
}
