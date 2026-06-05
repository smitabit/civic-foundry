import { NextResponse } from "next/server";
import { isFeaturedCityName } from "@/lib/featured-cities";
import { createSupabaseAdmin } from "@/lib/supabase";
import { isUuid } from "@/lib/uuid";
import {
	sortSignalsByPublishedDateDesc,
	startOfUtcWeekDateString,
} from "@/lib/intelligence-ui";

export const runtime = "nodejs";

const PRIORITIES = new Set(["high", "medium", "low"]);

function isValidEmail(e: string): boolean {
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());
}

type PostBody = {
	founder_email?: string;
	city_id?: string;
	use_case?: string;
	priority?: string;
};

export async function POST(request: Request) {
	let body: PostBody;
	try {
		body = (await request.json()) as PostBody;
	} catch {
		return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
	}

	const founder_email = body.founder_email?.trim().toLowerCase();
	const city_id = body.city_id?.trim();
	const use_case = body.use_case?.trim();
	const priority = body.priority?.trim().toLowerCase();

	if (!founder_email || !isValidEmail(founder_email)) {
		return NextResponse.json(
			{ ok: false, error: "Valid founder_email required" },
			{ status: 400 }
		);
	}
	if (!city_id || !isUuid(city_id)) {
		return NextResponse.json(
			{ ok: false, error: "Valid city_id required" },
			{ status: 400 }
		);
	}
	if (!use_case) {
		return NextResponse.json(
			{ ok: false, error: "use_case required" },
			{ status: 400 }
		);
	}
	if (!priority || !PRIORITIES.has(priority)) {
		return NextResponse.json(
			{ ok: false, error: "priority must be high, medium, or low" },
			{ status: 400 }
		);
	}

	try {
		const supabase = createSupabaseAdmin();

		const { data: cityRow, error: cityErr } = await supabase
			.from("city_profiles")
			.select("city_name")
			.eq("id", city_id)
			.maybeSingle();
		if (cityErr) {
			return NextResponse.json({ ok: false, error: cityErr.message }, { status: 500 });
		}
		if (
			!cityRow ||
			!isFeaturedCityName(String((cityRow as { city_name?: string }).city_name ?? ""))
		) {
			return NextResponse.json(
				{ ok: false, error: "That city is not available yet." },
				{ status: 400 }
			);
		}

		// Avoid upsert + ON CONFLICT: older tables may lack UNIQUE(founder_email, city_id).
		const { data: existing, error: findErr } = await supabase
			.from("founder_watchlist")
			.select("id")
			.eq("founder_email", founder_email)
			.eq("city_id", city_id)
			.maybeSingle();

		if (findErr) {
			return NextResponse.json({ ok: false, error: findErr.message }, { status: 500 });
		}

		const row = {
			founder_email,
			city_id,
			use_case,
			priority,
		};

		if (existing?.id) {
			const { data, error } = await supabase
				.from("founder_watchlist")
				.update({ use_case, priority })
				.eq("id", existing.id)
				.select("id")
				.single();
			if (error) {
				return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
			}
			return NextResponse.json({ ok: true, id: data?.id });
		}

		const { data, error } = await supabase
			.from("founder_watchlist")
			.insert(row)
			.select("id")
			.single();

		if (error) {
			return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
		}
		return NextResponse.json({ ok: true, id: data?.id });
	} catch (e) {
		const msg = e instanceof Error ? e.message : "Save failed";
		return NextResponse.json({ ok: false, error: msg }, { status: 500 });
	}
}

export async function GET(request: Request) {
	const { searchParams } = new URL(request.url);
	const founder_email = searchParams.get("founder_email")?.trim().toLowerCase();

	if (!founder_email || !isValidEmail(founder_email)) {
		return NextResponse.json(
			{ ok: false, error: "founder_email query param required" },
			{ status: 400 }
		);
	}

	try {
		const supabase = createSupabaseAdmin();
		const { data: items, error: wErr } = await supabase
			.from("founder_watchlist")
			.select("id, city_id, use_case, priority, created_at")
			.eq("founder_email", founder_email)
			.order("created_at", { ascending: false });

		if (wErr) {
			return NextResponse.json({ ok: false, error: wErr.message }, { status: 500 });
		}

		const list = items ?? [];
		const cityIds = [...new Set(list.map((r) => (r as { city_id: string }).city_id))];

		const citiesMap = new Map<string, Record<string, unknown>>();
		if (cityIds.length) {
			const { data: cities } = await supabase
				.from("city_profiles")
				.select("id, city_name, state")
				.in("id", cityIds);
			for (const c of cities ?? []) {
				const row = c as Record<string, unknown>;
				citiesMap.set(String(row.id), row);
			}
		}

		const weekStart = startOfUtcWeekDateString();

		const watchlist = (
			await Promise.all(
			list.map(async (raw) => {
				const w = raw as {
					id: string;
					city_id: string;
					use_case: string;
					priority: string;
					created_at: string;
				};
				const city = citiesMap.get(w.city_id);

				const { data: recent } = await supabase
					.from("city_signals")
					.select("id, signal_type, title, summary, published_date, relevance_score")
					.eq("city_id", w.city_id)
					.order("published_date", { ascending: false })
					.limit(3);

				const { count } = await supabase
					.from("city_signals")
					.select("id", { count: "exact", head: true })
					.eq("city_id", w.city_id)
					.gte("published_date", weekStart);

				return {
					...w,
					city,
					recent_signals: recent ?? [],
					signals_this_week: count ?? 0,
				};
			})
		)
		).filter((w) => {
			const name = String(
				(w.city as { city_name?: string } | undefined)?.city_name ?? ""
			);
			return isFeaturedCityName(name);
		});

		let signal_feed: Record<string, unknown>[] = [];
		if (cityIds.length) {
			const { data: feed } = await supabase
				.from("city_signals")
				.select("id, city_id, signal_type, title, summary, published_date, relevance_score")
				.in("city_id", cityIds)
				.order("published_date", { ascending: false })
				.limit(20);
			signal_feed = sortSignalsByPublishedDateDesc(
				(feed ?? []).map((s) => {
					const row = s as { city_id: string };
					return {
						...row,
						city: citiesMap.get(row.city_id) ?? null,
					};
				}) as Record<string, unknown>[]
			);
		}

		return NextResponse.json({
			ok: true,
			watchlist,
			signal_feed,
		});
	} catch (e) {
		const msg = e instanceof Error ? e.message : "Load failed";
		return NextResponse.json({ ok: false, error: msg }, { status: 500 });
	}
}
