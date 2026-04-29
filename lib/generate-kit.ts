import { callClaude } from "@/lib/anthropic";
import { createSupabaseAdmin } from "@/lib/supabaseAdmin";
import { isUuid } from "@/lib/uuid";

export const ARTIFACT_TYPE_DATASET = "Synthetic Dataset";
export const ARTIFACT_TYPE_API_SCHEMA = "API Schema";
export const ARTIFACT_TYPE_ARCHITECTURE =
	"Architecture Diagram (text-based)";

type JsonRecord = Record<string, unknown>;

export type GenerateKitResult =
	| { ok: true; artifact_ids: string[] }
	| { ok: false; status: number; error: string };

function str(v: unknown, fallback = "Not specified"): string {
	if (v == null || v === "") return fallback;
	return String(v);
}

function formatKeyDepartments(v: unknown): string {
	if (v == null) return "Not specified";
	if (Array.isArray(v)) return v.map(String).join(", ") || "Not specified";
	return String(v);
}

function parseCustomCityName(custom: string | null): string {
	if (!custom?.trim()) return "Unknown city";
	return custom.split(",")[0].trim();
}

function parseCustomState(custom: string | null): string {
	if (!custom?.includes(",")) return "";
	return custom.split(",").slice(1).join(",").trim() || "";
}

type KitRequestRow = JsonRecord;
type CityRow = JsonRecord | null;
type UseCaseRow = JsonRecord | null;

type KitContext = {
	use_case_name: string;
	city_name: string;
	state: string;
	population: string;
	crm_system: string;
	permitting_system: string;
	key_departments: string;
	generation_context: string;
	dataset_description: string;
	tech_stack: string;
	company_name: string;
	architecture_use_case_line: string;
	work_order_system: string;
};

function buildKitContext(
	kit: KitRequestRow,
	city: CityRow,
	uc: UseCaseRow
): KitContext {
	const useCaseName = str(
		uc?.title ?? uc?.name ?? kit.custom_use_case_description,
		"General municipal services"
	);
	const cityName = str(
		city?.city_name ?? parseCustomCityName(kit.custom_city_name as string | null),
		"Unknown city"
	);
	const state = str(
		city?.state ?? parseCustomState(kit.custom_city_name as string | null),
		"—"
	);
	return {
		use_case_name: useCaseName,
		city_name: cityName,
		state,
		population: str(city?.population, "Not specified"),
		crm_system: str(city?.crm_system, "Not specified"),
		permitting_system: str(city?.permitting_system, "Not specified"),
		key_departments: formatKeyDepartments(city?.key_departments),
		generation_context: str(
			uc?.generation_context ?? uc?.description,
			"Standard operational workflows for this service area."
		),
		dataset_description: str(kit.data_needs_description, ""),
		tech_stack: str(kit.tech_stack, "Not specified"),
		company_name: str(kit.company_name, "Not specified"),
		architecture_use_case_line: str(
			kit.custom_use_case_description ?? uc?.title ?? uc?.name ?? useCaseName,
			useCaseName
		),
		work_order_system: str(city?.work_order_system, "Not specified"),
	};
}

function interpolate(template: string, ctx: KitContext): string {
	return template
		.replace(/\{\{use_case_name\}\}/g, ctx.use_case_name)
		.replace(/\{\{city_name\}\}/g, ctx.city_name)
		.replace(/\{\{state\}\}/g, ctx.state)
		.replace(/\{\{population\}\}/g, ctx.population)
		.replace(/\{\{crm_system\}\}/g, ctx.crm_system)
		.replace(/\{\{permitting_system\}\}/g, ctx.permitting_system)
		.replace(/\{\{key_departments\}\}/g, ctx.key_departments)
		.replace(/\{\{generation_context\}\}/g, ctx.generation_context)
		.replace(/\{\{dataset_description\}\}/g, ctx.dataset_description)
		.replace(/\{\{tech_stack\}\}/g, ctx.tech_stack)
		.replace(/\{\{company_name\}\}/g, ctx.company_name)
		.replace(
			/\{\{custom_use_case or use_case_name\}\}/g,
			ctx.architecture_use_case_line
		)
		.replace(/\{\{work_order_system\}\}/g, ctx.work_order_system);
}

const DATASET_SYSTEM = `You are a government data expert. Generate realistic synthetic government datasets for demo purposes. Output only valid JSON with no explanation or markdown. The JSON should be an array of records.`;

const DATASET_USER_TEMPLATE = `Generate 25 realistic synthetic records for a {{use_case_name}} demo for the {{city_name}}, {{state}}. 

City context:
- Population: {{population}}
- Key systems: {{crm_system}}, {{permitting_system}}
- Key departments: {{key_departments}}

Use case context:
{{generation_context}}

Dataset description from the startup:
{{dataset_description}}

Return a JSON array of 25 records. Each record should feel like real government data - realistic dates, addresses, status values, and IDs. Include a mix of statuses and realistic distributions.`;

const API_SCHEMA_SYSTEM = `You are a government systems architect. Generate OpenAPI 3.0 specifications for government system integrations. Output only valid YAML with no explanation.`;

const API_SCHEMA_USER_TEMPLATE = `Generate an OpenAPI 3.0 YAML specification for a {{city_name}} {{use_case_name}} integration.

The startup's product uses: {{tech_stack}}
The city uses these systems: CRM: {{crm_system}}, Permitting: {{permitting_system}}

Generate realistic REST API endpoints that a govtech startup would need to integrate with this city's systems for the {{use_case_name}} use case. Include:
- GET endpoints to fetch records
- POST endpoint to create/update records  
- Realistic field names matching government data conventions
- Example request/response bodies using the city's actual system names
- Authentication section noting API key or OAuth2`;

const ARCH_SYSTEM = `You are a solution architect for government technology. Generate clear integration architecture descriptions in Markdown.`;

const ARCH_USER_TEMPLATE = `Create a clear integration architecture description for a {{company_name}} deployment in {{city_name}}.

The startup's product: {{custom_use_case or use_case_name}}
Tech stack: {{tech_stack}}
City systems: {{crm_system}}, {{permitting_system}}, {{work_order_system}}
Key departments: {{key_departments}}

Format as Markdown with these sections:
## Integration Overview
(2-3 sentence summary)

## Data Flow
(numbered step-by-step description of how data moves between systems)

## System Touchpoints
(table with: System Name | Integration Type | Data Exchanged | Owner Department)

## Technical Requirements
(bullet list of what the city's IT team would need to enable)

## Security & Compliance Notes
(bullet list of relevant considerations for this city)`;

function fullPromptJson(system: string, user: string): string {
	return JSON.stringify({ system, user });
}

export async function generateKitArtifacts(
	kitRequestId: string
): Promise<GenerateKitResult> {
	if (!isUuid(kitRequestId)) {
		return { ok: false, status: 400, error: "Invalid kit_request_id UUID" };
	}

	const supabase = createSupabaseAdmin();

	const { data: kit, error: kitErr } = await supabase
		.from("kit_requests")
		.select("*")
		.eq("id", kitRequestId)
		.maybeSingle();

	if (kitErr) {
		return { ok: false, status: 500, error: kitErr.message };
	}
	if (!kit) {
		return { ok: false, status: 404, error: "Kit request not found" };
	}

	const k = kit as KitRequestRow;
	let city: CityRow = null;
	if (k.city_id) {
		const { data } = await supabase
			.from("city_profiles")
			.select("*")
			.eq("id", k.city_id)
			.maybeSingle();
		city = (data as CityRow) ?? null;
	}

	let useCase: UseCaseRow = null;
	if (k.use_case_template_id) {
		const { data } = await supabase
			.from("use_case_templates")
			.select("*")
			.eq("id", k.use_case_template_id)
			.maybeSingle();
		useCase = (data as UseCaseRow) ?? null;
	}

	const ctx = buildKitContext(k, city, useCase);
	const complexity = String(k.complexity ?? "standard").toLowerCase();

	const includeArchitecture =
		complexity === "standard" || complexity === "advanced";

	const steps: Array<{
		artifact_type: string;
		content_format: string;
		system: string;
		userTemplate: string;
	}> = [
		{
			artifact_type: ARTIFACT_TYPE_DATASET,
			content_format: "json",
			system: DATASET_SYSTEM,
			userTemplate: DATASET_USER_TEMPLATE,
		},
		{
			artifact_type: ARTIFACT_TYPE_API_SCHEMA,
			content_format: "yaml",
			system: API_SCHEMA_SYSTEM,
			userTemplate: API_SCHEMA_USER_TEMPLATE,
		},
	];

	if (includeArchitecture) {
		steps.push({
			artifact_type: ARTIFACT_TYPE_ARCHITECTURE,
			content_format: "markdown",
			system: ARCH_SYSTEM,
			userTemplate: ARCH_USER_TEMPLATE,
		});
	}

	const artifactIds: string[] = [];

	try {
		const { error: genStatusErr } = await supabase
			.from("kit_requests")
			.update({ status: "generating" })
			.eq("id", kitRequestId);
		if (genStatusErr) {
			throw new Error(genStatusErr.message);
		}

		await supabase
			.from("kit_artifacts")
			.delete()
			.eq("kit_request_id", kitRequestId);

		for (const step of steps) {
			const user = interpolate(step.userTemplate, ctx);
			const content = await callClaude(step.system, user);
			const generation_prompt = fullPromptJson(step.system, user);

			const { data: row, error: insErr } = await supabase
				.from("kit_artifacts")
				.insert({
					kit_request_id: kitRequestId,
					artifact_type: step.artifact_type,
					content,
					content_format: step.content_format,
					generation_method: "ai_generated",
					generation_prompt,
				})
				.select("id")
				.single();

			if (insErr || !row?.id) {
				throw new Error(insErr?.message ?? "Failed to save artifact");
			}
			artifactIds.push(row.id as string);
		}

		const { error: updErr } = await supabase
			.from("kit_requests")
			.update({ status: "complete" })
			.eq("id", kitRequestId);

		if (updErr) {
			throw new Error(updErr.message);
		}

		return { ok: true, artifact_ids: artifactIds };
	} catch (e) {
		await supabase
			.from("kit_requests")
			.update({ status: "pending" })
			.eq("id", kitRequestId);
		const message = e instanceof Error ? e.message : "Generation failed";
		return { ok: false, status: 500, error: message };
	}
}
