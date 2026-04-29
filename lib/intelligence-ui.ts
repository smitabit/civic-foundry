export const SIGNAL_TYPE_ORDER = [
	"leadership_change",
	"budget_approved",
	"rfp_published",
	"strategic_plan",
	"news",
	"grant_awarded",
	"contract_expiring",
] as const;

export type SignalType = (typeof SIGNAL_TYPE_ORDER)[number] | string;

export function signalTypeBadgeClass(t: string): string {
	const x = t.toLowerCase();
	const map: Record<string, string> = {
		leadership_change:
			"bg-purple-100 text-purple-900 ring-purple-200/80 dark:bg-purple-950/60 dark:text-purple-200 dark:ring-purple-800/60",
		budget_approved:
			"bg-emerald-100 text-emerald-900 ring-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-200 dark:ring-emerald-800/60",
		rfp_published:
			"bg-red-100 text-red-900 ring-red-200/80 dark:bg-red-950/60 dark:text-red-200 dark:ring-red-800/60",
		strategic_plan:
			"bg-blue-100 text-blue-900 ring-blue-200/80 dark:bg-blue-950/60 dark:text-blue-200 dark:ring-blue-800/60",
		news: "bg-slate-200 text-slate-800 ring-slate-300/80 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-600/60",
		grant_awarded:
			"bg-amber-100 text-amber-900 ring-amber-200/80 dark:bg-amber-950/60 dark:text-amber-200 dark:ring-amber-800/60",
		contract_expiring:
			"bg-orange-100 text-orange-900 ring-orange-200/80 dark:bg-orange-950/60 dark:text-orange-200 dark:ring-orange-800/60",
	};
	return (
		map[x] ??
		"bg-slate-100 text-slate-800 ring-slate-200/80 dark:bg-slate-800 dark:text-slate-200"
	);
}

export function priorityBadgeClass(p: string): string {
	switch (p.toLowerCase()) {
		case "high":
			return "bg-red-100 text-red-900 ring-red-200/70 dark:bg-red-950/50 dark:text-red-200";
		case "medium":
			return "bg-amber-100 text-amber-900 ring-amber-200/70 dark:bg-amber-950/50 dark:text-amber-200";
		case "low":
			return "bg-emerald-100 text-emerald-900 ring-emerald-200/70 dark:bg-emerald-950/50 dark:text-emerald-200";
		default:
			return "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200";
	}
}

export function formatSignalDate(isoDate: string): string {
	const d = new Date(`${isoDate}T12:00:00`);
	if (Number.isNaN(d.getTime())) return isoDate;
	const now = new Date();
	const diffMs = now.getTime() - d.getTime();
	const diffDays = Math.floor(diffMs / 86400000);
	if (diffDays <= 0) return "Today";
	if (diffDays === 1) return "1 day ago";
	if (diffDays < 7) return `${diffDays} days ago`;
	return d.toLocaleDateString("en-US", { month: "long", day: "numeric" });
}

export function startOfUtcWeekDateString(): string {
	const now = new Date();
	const day = now.getUTCDay();
	const diff = day === 0 ? 6 : day - 1;
	const mon = new Date(
		Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - diff)
	);
	return mon.toISOString().slice(0, 10);
}
