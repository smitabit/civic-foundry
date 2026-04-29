import * as dotenv from "dotenv";
import { resolve } from "path";
dotenv.config({ path: resolve(process.cwd(), ".env.local") });

import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@supabase/supabase-js";

const PERPLEXITY_URL = "https://api.perplexity.ai/chat/completions";
const PERPLEXITY_MODEL = "sonar";
const CLAUDE_MODEL = "claude-sonnet-4-20250514";

type CityArgs = { city: string; state: string };

type StructuredPayload = {
	city_profile?: Record<string, unknown>;
	org_chart?: Record<string, unknown>[];
	budget_cycle?: Record<string, unknown> | null;
	contacts?: Record<string, unknown>[];
	signals?: Record<string, unknown>[];
};

function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

function mustEnv(name: string): string {
	const v = process.env[name]?.trim();
	if (!v) throw new Error(`${name} is not set`);
	return v;
}

function createSupabaseAdminForScript() {
	const url = mustEnv("NEXT_PUBLIC_SUPABASE_URL");
	const secret = mustEnv("SUPABASE_SECRET_KEY");
	return createClient(url, secret, {
		auth: { persistSession: false, autoRefreshToken: false },
	});
}

function cleanStr(v: unknown): string | null {
	if (v == null) return null;
	const s = String(v).trim();
	return s ? s : null;
}

function toNum(v: unknown): number | null {
	if (v == null || v === "") return null;
	const n = Number(v);
	return Number.isFinite(n) ? n : null;
}

function toBool(v: unknown, fb = false): boolean {
	if (typeof v === "boolean") return v;
	if (typeof v === "string") {
		const x = v.trim().toLowerCase();
		if (x === "true") return true;
		if (x === "false") return false;
	}
	return fb;
}

function toISODateOrNull(v: unknown): string | null {
	const s = cleanStr(v);
	if (!s) return null;
	if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
	const d = new Date(s);
	if (Number.isNaN(d.getTime())) return null;
	return d.toISOString().slice(0, 10);
}

function getCityArgsFromCli(): CityArgs {
	const city = process.argv[2]?.trim();
	const state = process.argv[3]?.trim();
	if (!city || !state) {
		throw new Error('Usage: npm run populate:city -- "Long Beach" "CA"');
	}
	return { city, state };
}

async function callPerplexityQuery(prompt: string): Promise<string> {
	const key = mustEnv("PERPLEXITY_API_KEY");

	const res = await fetch(PERPLEXITY_URL, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${key}`,
		},
		body: JSON.stringify({
			model: PERPLEXITY_MODEL,
			messages: [{ role: "user", content: prompt }],
		}),
	});

	const raw = await res.text();
	if (!res.ok) {
		throw new Error(`Perplexity ${res.status}: ${raw.slice(0, 600)}`);
	}

	const parsed = JSON.parse(raw) as {
		choices?: Array<{ message?: { content?: string } }>;
	};
	const text = parsed.choices?.[0]?.message?.content?.trim();
	if (!text) throw new Error("Perplexity returned empty content");
	return text;
}

async function callPerplexity(city: string, state: string): Promise<string> {
	const queries = [
		`${city} ${state} city government CIO IT director innovation office staff names titles LinkedIn`,
		`${city} ${state} city government software systems Salesforce Accela Tyler Technologies procurement contracts`,
		`${city} ${state} city fiscal year budget calendar procurement threshold direct award limit`,
		`${city} ${state} city open data portal 311 technology initiatives 2024 2025`,
	];

	const sections: string[] = [];
	for (let i = 0; i < queries.length; i++) {
		const query = queries[i];
		console.log(`Perplexity focused search ${i + 1}/4: ${query}`);
		const text = await callPerplexityQuery(query);
		sections.push(`## Focused search ${i + 1}\nQuery: ${query}\n\n${text}`);
		// Small stagger between calls to reduce rate-limit pressure.
		if (i < queries.length - 1) {
			await sleep(1000);
		}
	}

	return sections.join("\n\n");
}

async function structureWithClaude(
	city: string,
	state: string,
	research: string
): Promise<StructuredPayload> {
	mustEnv("ANTHROPIC_API_KEY");
	const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY ?? "" });

	const system =
		"You are a data structuring assistant. Convert government research into structured JSON that exactly matches database schemas. Output ONLY valid JSON with no explanation, markdown, or backticks. If a field cannot be found in the research, use null. Never invent or guess data.";

	const user = `Convert this government research about ${city}, ${state} into structured JSON matching exactly this schema:

{
  "city_profile": {
    "city_name": "${city}",
    "state": "${state}",
    "population": number or null,
    "crm_system": "string or null",
    "permitting_system": "string or null",
    "finance_system": "string or null",
    "hr_system": "string or null",
    "work_order_system": "string or null",
    "pilot_threshold_dollars": number or null,
    "direct_contract_threshold": number or null,
    "fiscal_year_end": "string like 'June 30' or null",
    "procurement_portal_url": "string or null",
    "open_data_portal_url": "string or null",
    "has_311_data": boolean,
    "has_budget_data": boolean,
    "has_permit_data": boolean,
    "key_departments": "comma separated string or null",
    "innovation_office_notes": "string or null",
    "it_department_notes": "string or null",
    "data_confidence": "verified | partial | inferred"
  },
  "org_chart": [
    {
      "department_name": "string",
      "parent_department": "string or null",
      "head_of_department": "string or null",
      "head_title": "string or null",
      "relevance_to_govtech": "1 sentence string",
      "budget_owner": boolean
    }
  ],
  "budget_cycle": {
    "fiscal_year_start": "string or null",
    "fiscal_year_end": "string or null",
    "budget_proposal_month": "string or null",
    "budget_approval_month": "string or null",
    "department_request_deadline": "string or null",
    "best_outreach_window": "string describing best months to reach budget owners or null",
    "notes": "string or null"
  },
  "contacts": [
    {
      "name": "string or null",
      "title": "string",
      "department": "string",
      "is_economic_buyer": boolean,
      "is_champion_profile": boolean,
      "notes": "string or null"
    }
  ],
  "signals": [
    {
      "signal_type": "one of: leadership_change | budget_approved | rfp_published | strategic_plan | news | grant_awarded | contract_expiring",
      "title": "concise headline under 10 words",
      "summary": "2-3 sentences on why this matters for a govtech startup",
      "published_date": "YYYY-MM-DD format or null",
      "relevance_score": number between 1 and 10
    }
  ]
}

Here is the research:
${research}`;

	const claudeResponse = await anthropic.messages.create({
		model: CLAUDE_MODEL,
		max_tokens: 16384,
		system,
		messages: [{ role: "user", content: user }],
	});

	let parsed: unknown;
	try {
		const rawText =
			claudeResponse.content[0]?.type === "text"
				? claudeResponse.content[0].text
				: "";
		const cleaned = rawText.replace(/```json|```/g, "").trim();
		parsed = JSON.parse(cleaned);
	} catch (err) {
		console.error("Failed to parse Claude response:", err);
		console.error("Raw response:", claudeResponse.content[0]);
		process.exit(1);
	}

	if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
		throw new Error("Claude response was not a JSON object");
	}

	return parsed as StructuredPayload;
}

async function writeToSupabase(
	city: string,
	state: string,
	payload: StructuredPayload
): Promise<{
	profileAction: "created" | "updated";
	orgCount: number;
	budgetAction: "created_or_updated";
	contactCount: number;
	signalCount: number;
	nullFields: string[];
	dataConfidence: string;
}> {
	const supabase = createSupabaseAdminForScript();
	const profile = payload.city_profile ?? {};
	const nullFields = Object.entries(profile)
		.filter(([k, v]) => k !== "data_confidence" && (v == null || v === ""))
		.map(([k]) => k);
	const dataConfidence = cleanStr(profile.data_confidence) ?? "partial";

	const profileRow = {
		city_name: city,
		state,
		population: toNum(profile.population),
		crm_system: cleanStr(profile.crm_system),
		permitting_system: cleanStr(profile.permitting_system),
		finance_system: cleanStr(profile.finance_system),
		hr_system: cleanStr(profile.hr_system),
		work_order_system: cleanStr(profile.work_order_system),
		pilot_threshold_dollars: toNum(profile.pilot_threshold_dollars),
		direct_contract_threshold: toNum(profile.direct_contract_threshold),
		fiscal_year_end: cleanStr(profile.fiscal_year_end),
		procurement_portal_url: cleanStr(profile.procurement_portal_url),
		open_data_portal_url: cleanStr(profile.open_data_portal_url),
		has_311_data: toBool(profile.has_311_data, false),
		has_budget_data: toBool(profile.has_budget_data, false),
		has_permit_data: toBool(profile.has_permit_data, false),
		key_departments: cleanStr(profile.key_departments),
		innovation_office_notes: cleanStr(profile.innovation_office_notes),
		it_department_notes: cleanStr(profile.it_department_notes),
	};

	const { data: existing, error: existingErr } = await supabase
		.from("city_profiles")
		.select("id")
		.eq("city_name", city)
		.eq("state", state)
		.maybeSingle();
	if (existingErr) {
		throw new Error(`City lookup failed: ${existingErr.message}`);
	}

	let cityId = "";
	let profileAction: "created" | "updated" = "created";
	if (existing?.id) {
		profileAction = "updated";
		cityId = String(existing.id);
		const { error } = await supabase
			.from("city_profiles")
			.update(profileRow)
			.eq("id", cityId);
		if (error) throw new Error(`City update failed: ${error.message}`);
	} else {
		const { data, error } = await supabase
			.from("city_profiles")
			.insert(profileRow)
			.select("id")
			.single();
		if (error || !data?.id) {
			throw new Error(`City insert failed: ${error?.message ?? "missing id"}`);
		}
		cityId = String(data.id);
	}

	const orgRowsRaw = Array.isArray(payload.org_chart) ? payload.org_chart : [];
	const orgRows = orgRowsRaw
		.map((r) => ({
			city_id: cityId,
			department_name: cleanStr(r.department_name),
			parent_department: cleanStr(r.parent_department),
			head_of_department: cleanStr(r.head_of_department),
			head_title: cleanStr(r.head_title),
			relevance_to_govtech: cleanStr(r.relevance_to_govtech),
			budget_owner: toBool(r.budget_owner, false),
		}))
		.filter((r) => r.department_name);

	{
		const { error } = await supabase
			.from("city_org_chart")
			.delete()
			.eq("city_id", cityId);
		if (error) throw new Error(`Org chart cleanup failed: ${error.message}`);
	}
	if (orgRows.length) {
		const { error } = await supabase.from("city_org_chart").insert(orgRows);
		if (error) throw new Error(`Org chart insert failed: ${error.message}`);
	}

	const budget = payload.budget_cycle ?? {};
	const budgetRowPreferred = {
		city_id: cityId,
		fiscal_year_start: cleanStr(budget.fiscal_year_start),
		fiscal_year_end: cleanStr(budget.fiscal_year_end),
		budget_proposal_month: cleanStr(budget.budget_proposal_month),
		budget_approval_month: cleanStr(budget.budget_approval_month),
		department_request_deadline: cleanStr(budget.department_request_deadline),
		best_outreach_window: cleanStr(budget.best_outreach_window),
		notes: cleanStr(budget.notes),
	};
	const budgetWrite = await supabase
		.from("city_budget_cycles")
		.upsert(budgetRowPreferred, { onConflict: "city_id" });
	if (budgetWrite.error) {
		const fallback = {
			city_id: cityId,
			fiscal_year_start: cleanStr(budget.fiscal_year_start),
			fiscal_year_end: cleanStr(budget.fiscal_year_end),
			budget_proposal_month: cleanStr(budget.budget_proposal_month),
			budget_approval_month: cleanStr(budget.budget_approval_month),
			department_request_deadline: cleanStr(budget.department_request_deadline),
			best_outreach_window: cleanStr(budget.best_outreach_window),
			notes: cleanStr(budget.notes),
		};
		const fallbackWrite = await supabase
			.from("city_budget_cycles")
			.upsert(fallback, { onConflict: "city_id" });
		if (fallbackWrite.error) {
			throw new Error(
				`Budget cycle upsert failed: ${budgetWrite.error.message}; fallback failed: ${fallbackWrite.error.message}`
			);
		}
	}

	const contactRowsRaw = Array.isArray(payload.contacts) ? payload.contacts : [];
	const contactRowsPreferred = contactRowsRaw
		.map((c) => ({
			city_id: cityId,
			name: cleanStr(c.name),
			title: cleanStr(c.title),
			department: cleanStr(c.department),
			is_economic_buyer: toBool(c.is_economic_buyer, false),
			is_champion_profile: toBool(c.is_champion_profile, false),
			notes: cleanStr(c.notes),
		}))
		.filter((c) => c.title && c.department);

	{
		const { error } = await supabase
			.from("city_contacts")
			.delete()
			.eq("city_id", cityId);
		if (error) throw new Error(`Contacts cleanup failed: ${error.message}`);
	}
	if (contactRowsPreferred.length) {
		const ins = await supabase.from("city_contacts").insert(contactRowsPreferred);
		if (ins.error) {
			const contactRowsFallback = contactRowsRaw
				.map((c) => ({
					city_id: cityId,
					name: cleanStr(c.name),
					title: cleanStr(c.title),
					department: cleanStr(c.department),
					economic_buyer: toBool(c.is_economic_buyer, false),
					champion_profile: toBool(c.is_champion_profile, false),
					notes: cleanStr(c.notes),
				}))
				.filter((c) => c.title && c.department);
			const fallbackIns = await supabase
				.from("city_contacts")
				.insert(contactRowsFallback);
			if (fallbackIns.error) {
				throw new Error(
					`Contacts insert failed: ${ins.error.message}; fallback failed: ${fallbackIns.error.message}`
				);
			}
		}
	}

	const allowed = new Set([
		"leadership_change",
		"budget_approved",
		"rfp_published",
		"strategic_plan",
		"news",
		"grant_awarded",
		"contract_expiring",
	]);
	const signalRowsRaw = Array.isArray(payload.signals) ? payload.signals : [];
	const signalRows = signalRowsRaw
		.map((s) => {
			const signalType = cleanStr(s.signal_type)?.toLowerCase();
			const title = cleanStr(s.title);
			const summary = cleanStr(s.summary);
			const publishedDate = toISODateOrNull(s.published_date);
			if (
				!signalType ||
				!allowed.has(signalType) ||
				!title ||
				!summary ||
				!publishedDate
			) {
				return null;
			}
			return {
				city_id: cityId,
				signal_type: signalType,
				title,
				summary,
				published_date: publishedDate,
				relevance_score: Math.min(10, Math.max(1, toNum(s.relevance_score) ?? 5)),
				is_ai_generated: false,
			};
		})
		.filter((x): x is NonNullable<typeof x> => x !== null);

	if (signalRows.length) {
		const { error } = await supabase.from("city_signals").insert(signalRows);
		if (error) throw new Error(`Signals insert failed: ${error.message}`);
	}

	return {
		profileAction,
		orgCount: orgRows.length,
		budgetAction: "created_or_updated",
		contactCount: contactRowsPreferred.length,
		signalCount: signalRows.length,
		nullFields,
		dataConfidence,
	};
}

export async function populateCity(city: string, state: string): Promise<void> {
	const startIso = new Date().toISOString();
	console.log(`\n[${startIso}] Starting population for ${city}, ${state}`);
	try {
		console.log("STEP 1/4: Researching with Perplexity...");
		const research = await callPerplexity(city, state);
		console.log(`Perplexity response received (${research.length} chars).`);

		console.log("Waiting 3 seconds before Claude call...");
		await sleep(3000);

		console.log("STEP 2/4: Structuring with Claude...");
		const structured = await structureWithClaude(city, state, research);

		console.log("STEP 3/4: Writing to Supabase...");
		const result = await writeToSupabase(city, state, structured);

		console.log("STEP 4/4: Summary");
		console.log(`? Successfully populated ${city}, ${state}`);
		console.log(`   City profile: ${result.profileAction}`);
		console.log(`   Org chart: ${result.orgCount} departments inserted`);
		console.log(`   Budget cycle: ${result.budgetAction}`);
		console.log(`   Contacts: ${result.contactCount} contacts inserted`);
		console.log(`   Signals: ${result.signalCount} signals inserted`);
		console.log(`   Data confidence: ${result.dataConfidence}`);
		console.log(
			`??  Fields not found: ${result.nullFields.length ? result.nullFields.join(", ") : "none"}`
		);
	} catch (error) {
		const msg = error instanceof Error ? error.stack ?? error.message : String(error);
		console.error(`? Failed to populate ${city}, ${state}`);
		console.error(msg);
		throw error;
	}
}

async function main(): Promise<void> {
	const { city, state } = getCityArgsFromCli();
	await populateCity(city, state);
}

if (process.argv[1]?.includes("populate-city")) {
	main().catch(() => {
		process.exitCode = 1;
	});
}
