export const STAKEHOLDER_OPTIONS = [
	"CTO",
	"IT Director",
	"Procurement Officer",
	"Department Head",
	"Innovation Office",
	"Mayor's Office",
] as const;

export type StakeholderOption = (typeof STAKEHOLDER_OPTIONS)[number];

export const COMPLEXITY_OPTIONS = [
	{
		value: "simple" as const,
		label: "Simple",
		description: "Basic dataset + API schema",
	},
	{
		value: "standard" as const,
		label: "Standard",
		description: "Dataset + API schema + architecture diagram",
	},
	{
		value: "advanced" as const,
		label: "Advanced",
		description: "Everything + pilot brief + procurement path map",
	},
];

export type Complexity = (typeof COMPLEXITY_OPTIONS)[number]["value"];

export type CityProfileRow = {
	id: string;
	city_name: string;
	state: string | null;
};

export type UseCaseTemplateRow = {
	id: string;
	name: string | null;
	title: string | null;
};

export function useCaseLabel(row: UseCaseTemplateRow): string {
	return (row.title ?? row.name ?? "Untitled").trim() || "Untitled";
}

/** Normalize `select('*')` rows from `use_case_templates` for the intake UI. */
export function normalizeUseCaseRows(raw: unknown): UseCaseTemplateRow[] {
	if (!Array.isArray(raw)) return [];
	return raw.map((row) => {
		const r = row as Record<string, unknown>;
		return {
			id: String(r.id ?? ""),
			name: (r.name as string | null) ?? null,
			title: (r.title as string | null) ?? null,
		};
	});
}

export type KitRequestInsert = {
	founder_name: string;
	email: string;
	company_name: string;
	/** FK to city_profiles.id (DB column is often `city_id`) */
	city_id: string | null;
	custom_city_name: string | null;
	use_case_template_id: string | null;
	custom_use_case_description: string | null;
	data_needs_description: string;
	tech_stack: string;
	stakeholders: string[];
	complexity: Complexity;
};
