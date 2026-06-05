import { callClaude } from "./anthropic";
import { filterFeaturedCities } from "./featured-cities";
import { ALLOWED_SIGNAL_TYPES } from "./intelligence-ui";
import { parseJsonArray } from "./json-from-claude";
import { parsePublishedDateString } from "./published-date";
import { createSupabaseAdmin } from "./supabaseAdmin";

const PERPLEXITY_URL = "https://api.perplexity.ai/chat/completions";
const PERPLEXITY_MODEL = "sonar";
const LOOKBACK_DAYS = 30;
const DELAY_BETWEEN_CITIES_MS = 3000;

export type SignalRefreshResult = {
	city_id: string;
	city_name: string;
	state: string;
	inserted: number;
	skipped: number;
	error?: string;
};

export type RefreshAllResult = {
	cities_processed: number;
	total_inserted: number;
	total_skipped: number;
	results: SignalRefreshResult[];
};

type ParsedSignal = {
	signal_type: string;
	title: string;
	summary: string;
	published_date: string;
	relevance_score: number;
	source_url: string | null;
};

function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

function lookbackStartDate(): string {
	const d = new Date();
	d.setUTCDate(d.getUTCDate() - LOOKBACK_DAYS);
	return d.toISOString().slice(0, 10);
}

function todayDateString(): string {
	return new Date().toISOString().slice(0, 10);
}

function normalizeTitle(title: string): string {
	return title.trim().toLowerCase().replace(/\s+/g, " ");
}

function toISODate(v: unknown): string | null {
	return parsePublishedDateString(v);
}

async function callPerplexityQuery(prompt: string): Promise<string> {
	const key = process.env.PERPLEXITY_API_KEY?.trim();
	if (!key) throw new Error("PERPLEXITY_API_KEY is not set");

	const res = await fetch(PERPLEXITY_URL, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${key}`,
		},
		body: JSON.stringify({
			model: PERPLEXITY_MODEL,
			messages: [{ role: "user", content: prompt }],
			search_recency_filter: "month",
		}),
	});

	const raw = await res.text();
	if (!res.ok) {
		throw new Error(`Perplexity ${res.status}: ${raw.slice(0, 500)}`);
	}

	const parsed = JSON.parse(raw) as {
		choices?: Array<{ message?: { content?: string } }>;
	};
	const text = parsed.choices?.[0]?.message?.content?.trim();
	if (!text) throw new Error("Perplexity returned empty content");
	return text;
}

const RESEARCH_SUFFIX = (since: string, until: string) =>
	`Time window: ${since} through ${until}. List each finding as a bullet with: short headline, publication date (YYYY-MM-DD), and full source URL. Only include items you can tie to a real URL from search results. Do not invent events or URLs.`;

async function researchRecentSignals(
	cityName: string,
	state: string
): Promise<string> {
	const since = lookbackStartDate();
	const until = todayDateString();
	const suffix = RESEARCH_SUFFIX(since, until);

	const queries = [
		`${cityName} ${state} city government RFP RFQ ITB procurement software data digital services technology contract bid`,
		`${cityName} ${state} city council budget bond ordinance vote technology modernization infrastructure spending`,
		`${cityName} ${state} city CIO IT director innovation digital transformation strategic plan grant federal state funding`,
		`${cityName} ${state} city news audit cybersecurity staffing 311 housing transportation public safety municipal priorities`,
	];

	const sections: string[] = [];
	for (let i = 0; i < queries.length; i++) {
		const query = queries[i];
		const prompt = `${query}\n\n${suffix}`;
		if (process.env.DEBUG_SIGNAL_REFRESH === "1") {
			console.log(`[${cityName}] Perplexity query ${i + 1}/${queries.length}:`, query);
		}
		const text = await callPerplexityQuery(prompt);
		sections.push(`## Search ${i + 1}\nQuery: ${query}\n\n${text}`);
		if (i < queries.length - 1) {
			await sleep(1500);
		}
	}

	return sections.join("\n\n");
}

async function structureSignalsFromResearch(
	cityName: string,
	state: string,
	research: string
): Promise<ParsedSignal[]> {
	const since = lookbackStartDate();
	const system =
		"You extract structured city intelligence for GovTech founders from verified research. Output ONLY a JSON array with no markdown or explanation. Never invent events, dates, or URLs not supported by the research.";

	const signalTypes = [...ALLOWED_SIGNAL_TYPES].join(" | ");
	const user = `Extract city intelligence signals for ${cityName}, ${state} from this research.

Rules:
- Only include items with published_date between ${since} and today
- Each object must have: signal_type, title, summary, published_date, relevance_score, source_url
- signal_type: ${signalTypes}
  - policy_change: ordinances, council votes, regulatory or legislative direction
  - operational_pressure: audits, outages, backlogs, staffing crises, vendor failures
  - news: other verifiable municipal developments with GovTech relevance
  - use the most specific type when it fits; use news when nothing else applies
- title: max 10 words, factual headline
- summary: 3-4 sentences. First state what happened (facts only). Then explain why it matters for city operations and what it could mean for GovTech founders — implications must follow logically from the reported facts, not speculation
- published_date: YYYY-MM-DD from the source bullet (exact article/announcement date, not a placeholder)
- relevance_score: 1-10 (how useful this is for a founder learning this market)
- source_url: required full https URL from the research; omit the entire item if no URL is available
- Include every research bullet that has both a YYYY-MM-DD date and an http(s) URL, even if spread across multiple search sections
- Do not return [] only because some sections were inconclusive — extract all qualifying bullets from the full research
- Skip generic portal homepages unless the research describes a specific dated announcement on that page
- If research says nothing was found, return []

Research:
${research}`;

	const raw = await callClaude(system, user, 8192);
	if (process.env.DEBUG_SIGNAL_REFRESH === "1") {
		console.log(`[${cityName}] Claude raw preview:`, raw.slice(0, 600));
	}
	const arr = parseJsonArray(raw);
	const sinceDate = lookbackStartDate();
	const out: ParsedSignal[] = [];
	let droppedNoUrl = 0;
	let droppedOther = 0;

	for (const item of arr) {
		if (!item || typeof item !== "object") continue;
		const o = item as Record<string, unknown>;
		const signalType = String(o.signal_type ?? "").toLowerCase();
		const title = String(o.title ?? "").trim();
		const summary = String(o.summary ?? "").trim();
		const publishedDate = toISODate(o.published_date);
		const sourceUrl = o.source_url ? String(o.source_url).trim() : null;
		const validSource =
			sourceUrl && sourceUrl.startsWith("http") ? sourceUrl : null;
		if (
			!ALLOWED_SIGNAL_TYPES.has(signalType) ||
			!title ||
			!summary ||
			!publishedDate ||
			publishedDate < sinceDate
		) {
			droppedOther += 1;
			continue;
		}
		if (!validSource) {
			droppedNoUrl += 1;
			continue;
		}
		out.push({
			signal_type: signalType,
			title: title.slice(0, 200),
			summary,
			published_date: publishedDate,
			relevance_score: Math.min(10, Math.max(1, Number(o.relevance_score) || 5)),
			source_url: validSource,
		});
	}

	if (process.env.DEBUG_SIGNAL_REFRESH === "1") {
		console.log(
			`[${cityName}] Claude raw items: ${arr.length}, kept: ${out.length}, dropped (no url): ${droppedNoUrl}, dropped (other): ${droppedOther}`
		);
		if (arr.length > 0 && out.length === 0) {
			console.log(`[${cityName}] first raw item:`, arr[0]);
		}
	}

	return out;
}

export async function refreshSignalsForCity(
	cityId: string,
	cityName: string,
	state: string
): Promise<SignalRefreshResult> {
	const supabase = createSupabaseAdmin();
	const result: SignalRefreshResult = {
		city_id: cityId,
		city_name: cityName,
		state,
		inserted: 0,
		skipped: 0,
	};

	try {
		const { data: existing, error: exErr } = await supabase
			.from("city_signals")
			.select("title, published_date")
			.eq("city_id", cityId);

		if (exErr) throw new Error(exErr.message);

		const existingKeys = new Set(
			(existing ?? []).map(
				(r) =>
					`${normalizeTitle(String((r as { title: string }).title))}|${String((r as { published_date: string }).published_date)}`
			)
		);

		const research = await researchRecentSignals(cityName, state);
		await sleep(2000);
		const signals = await structureSignalsFromResearch(
			cityName,
			state,
			research
		);

		if (process.env.DEBUG_SIGNAL_REFRESH === "1") {
			console.log(`[${cityName}] research preview:`, research.slice(0, 800));
			console.log(`[${cityName}] structured count:`, signals.length);
			if (signals.length > 0) {
				console.log(`[${cityName}] sample:`, signals[0]);
			}
		}

		for (const s of signals) {
			const key = `${normalizeTitle(s.title)}|${s.published_date}`;
			if (existingKeys.has(key)) {
				result.skipped += 1;
				continue;
			}

			const row: Record<string, unknown> = {
				city_id: cityId,
				signal_type: s.signal_type,
				title: s.title,
				summary: s.summary,
				published_date: s.published_date,
				relevance_score: s.relevance_score,
				is_ai_generated: false,
				source_url: s.source_url,
			};

			const ins = await supabase.from("city_signals").insert(row);
			if (ins.error) {
				if (ins.error.message.includes("source_url")) {
					throw new Error(
						`${ins.error.message} — run supabase/sql/city_signals_source_url.sql`
					);
				}
				throw new Error(ins.error.message);
			}

			existingKeys.add(key);
			result.inserted += 1;
		}
	} catch (e) {
		result.error = e instanceof Error ? e.message : String(e);
	}

	return result;
}

export async function refreshAllCitySignals(): Promise<RefreshAllResult> {
	const supabase = createSupabaseAdmin();
	const { data: cities, error } = await supabase
		.from("city_profiles")
		.select("id, city_name, state")
		.order("city_name", { ascending: true });

	if (error) throw new Error(error.message);

	const list = filterFeaturedCities(
		(cities ?? []) as { id: string; city_name: string; state: string | null }[]
	);
	const results: SignalRefreshResult[] = [];

	for (let i = 0; i < list.length; i++) {
		const c = list[i] as {
			id: string;
			city_name: string;
			state: string | null;
		};
		const state = String(c.state ?? "").trim() || "—";
		results.push(
			await refreshSignalsForCity(c.id, String(c.city_name), state)
		);
		if (i < list.length - 1) {
			await sleep(DELAY_BETWEEN_CITIES_MS);
		}
	}

	return {
		cities_processed: results.length,
		total_inserted: results.reduce((n, r) => n + r.inserted, 0),
		total_skipped: results.reduce((n, r) => n + r.skipped, 0),
		results,
	};
}
