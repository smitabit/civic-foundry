"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import type { CityIntelligencePayload } from "@/lib/fetch-city-intelligence-page";
import {
	formatSignalDate,
	signalTypeBadgeClass,
} from "@/lib/intelligence-ui";

type Tab = "overview" | "org" | "signals" | "contacts";

type Props = {
	cityId: string;
	initial: CityIntelligencePayload;
};

function str(v: unknown, fb = "—"): string {
	if (v == null || v === "") return fb;
	return String(v);
}

function RelevanceDots({ score }: { score: number }) {
	const n = Math.min(10, Math.max(1, Math.round(Number(score) || 5)));
	return (
		<div className="flex gap-0.5">
			{Array.from({ length: 10 }, (_, i) => (
				<span
					key={i}
					className={`size-1.5 rounded-full ${i < n ? "bg-indigo-500" : "bg-slate-200 dark:bg-slate-600"}`}
				/>
			))}
		</div>
	);
}

export default function IntelligenceCityClient({ cityId, initial }: Props) {
	const router = useRouter();
	const [tab, setTab] = useState<Tab>("overview");
	const [busy, setBusy] = useState(false);
	const [sigFilter, setSigFilter] = useState<string>("all");
	const [expanded, setExpanded] = useState<Set<string>>(new Set());

	const city = initial.city;
	const cityName = str(city.city_name);
	const state = str(city.state);

	const orgRoots = useMemo(
		() =>
			initial.orgChart.filter(
				(r) => !r.parent_department || String(r.parent_department) === ""
			),
		[initial.orgChart]
	);

	const childrenOf = useCallback(
		(parentName: string) =>
			initial.orgChart.filter(
				(r) => String(r.parent_department) === parentName
			),
		[initial.orgChart]
	);

	const filteredSignals = useMemo(() => {
		if (sigFilter === "all") return initial.signals;
		return initial.signals.filter(
			(s) => String(s.signal_type).toLowerCase() === sigFilter
		);
	}, [initial.signals, sigFilter]);

	const refresh = useCallback(async () => {
		router.refresh();
	}, [router]);

	const runGenerateSignals = useCallback(async () => {
		setBusy(true);
		try {
			const res = await fetch("/api/generate-signals", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ city_id: cityId }),
			});
			const data = (await res.json()) as { ok?: boolean; error?: string };
			if (!res.ok || !data.ok) {
				throw new Error(data.error ?? "Failed");
			}
			await refresh();
		} catch (e) {
			alert(e instanceof Error ? e.message : "Failed");
		} finally {
			setBusy(false);
		}
	}, [cityId, refresh]);

	const runGenerateOrg = useCallback(async () => {
		setBusy(true);
		try {
			const res = await fetch("/api/generate-org-chart", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ city_id: cityId }),
			});
			const data = (await res.json()) as { ok?: boolean; error?: string };
			if (!res.ok || !data.ok) {
				throw new Error(data.error ?? "Failed");
			}
			await refresh();
		} catch (e) {
			alert(e instanceof Error ? e.message : "Failed");
		} finally {
			setBusy(false);
		}
	}, [cityId, refresh]);

	const tabs: { id: Tab; label: string }[] = [
		{ id: "overview", label: "Overview" },
		{ id: "org", label: "Org chart" },
		{ id: "signals", label: "Buying signals" },
		{ id: "contacts", label: "Key contacts" },
	];

	const budget = initial.budgetCycle;

	return (
		<div className="mx-auto max-w-5xl px-6 py-8 sm:py-12">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<Link
						href="/intelligence"
						className="text-sm font-semibold text-indigo-600 hover:text-indigo-800 dark:text-cyan-400"
					>
						← Market intelligence
					</Link>
					<h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
						{cityName}
						{state !== "—" ? `, ${state}` : ""}
					</h1>
				</div>
				<Link
					href={`/build?cityId=${cityId}`}
					className="inline-flex justify-center rounded-full bg-gradient-to-r from-indigo-600 to-cyan-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md"
				>
					Build demo kit for this city
				</Link>
			</div>

			<nav className="mt-8 flex flex-wrap gap-2 border-b border-slate-200/80 pb-2 dark:border-slate-700/80">
				{tabs.map((t) => (
					<button
						key={t.id}
						type="button"
						onClick={() => setTab(t.id)}
						className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
							tab === t.id
								? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
								: "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/80"
						}`}
					>
						{t.label}
					</button>
				))}
			</nav>

			<div className="mt-8">
				{tab === "overview" && (
					<div className="space-y-8">
						<section className="grid gap-4 sm:grid-cols-2">
							<div className="rounded-2xl border border-white/50 bg-white/80 p-5 dark:border-white/10 dark:bg-slate-950/50">
								<h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
									Population
								</h3>
								<p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
									{str(city.population)}
								</p>
							</div>
							<div className="rounded-2xl border border-white/50 bg-white/80 p-5 dark:border-white/10 dark:bg-slate-950/50">
								<h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
									Fiscal year
								</h3>
								<p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
									{budget ? str(budget.fiscal_year_label) : "—"}
								</p>
							</div>
							<div className="rounded-2xl border border-white/50 bg-white/80 p-5 sm:col-span-2 dark:border-white/10 dark:bg-slate-950/50">
								<h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
									Procurement portal
								</h3>
								{budget?.procurement_portal_url ? (
									<a
										href={String(budget.procurement_portal_url)}
										target="_blank"
										rel="noopener noreferrer"
										className="mt-1 block text-indigo-600 underline dark:text-cyan-400"
									>
										{String(budget.procurement_portal_url)}
									</a>
								) : (
									<p className="mt-1 text-slate-600">Not on file</p>
								)}
							</div>
						</section>

						<section>
							<h3 className="font-bold text-slate-900 dark:text-white">Tech stack</h3>
							<div className="mt-3 flex flex-wrap gap-2">
								{(
									[
										["CRM", city.crm_system],
										["Permitting", city.permitting_system],
										["Finance", city.finance_system],
										["HR", city.hr_system],
										["Work orders", city.work_order_system],
									] as [string, unknown][]
								).map(([label, val]) => (
									<span
										key={label}
										className="rounded-full border border-slate-200/90 bg-white/90 px-3 py-1 text-xs font-medium text-slate-800 dark:border-slate-600 dark:bg-slate-900/60 dark:text-slate-200"
									>
										{label}: {str(val, "—")}
									</span>
								))}
							</div>
						</section>

						<section>
							<h3 className="font-bold text-slate-900 dark:text-white">
								Budget cycle timeline
							</h3>
							<ol className="mt-4 space-y-3">
								{(
									[
										["Department request", budget?.department_request_due],
										["Proposal", budget?.proposal_due],
										["Approval", budget?.approval_due],
										["Fiscal year start", budget?.fiscal_year_start],
									] as [string, unknown][]
								).map(([label, d]) => (
									<li
										key={label}
										className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-900/40"
									>
										<span className="font-medium text-slate-800 dark:text-slate-200">
											{label}
										</span>
										<span className="text-sm text-slate-500">
											{d ? String(d) : "—"}
										</span>
									</li>
								))}
							</ol>
							{budget != null &&
							budget.outreach_window_start != null &&
							budget.outreach_window_start !== "" &&
							budget.outreach_window_end != null &&
							budget.outreach_window_end !== "" ? (
								<p className="mt-4 rounded-xl border border-emerald-200/80 bg-emerald-50/90 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100">
									<strong>Best outreach window:</strong>{" "}
									{String(budget.outreach_window_start)} →{" "}
									{String(budget.outreach_window_end)}
									{budget.outreach_note != null &&
									String(budget.outreach_note) !== ""
										? ` — ${String(budget.outreach_note)}`
										: ""}
								</p>
							) : null}
						</section>

						<button
							type="button"
							onClick={() => void runGenerateSignals()}
							disabled={busy}
							className="rounded-full bg-gradient-to-r from-indigo-600 to-cyan-600 px-6 py-3 text-sm font-semibold text-white disabled:opacity-50"
						>
							{busy ? "Working…" : "Generate signals"}
						</button>
					</div>
				)}

				{tab === "org" && (
					<div>
						<div className="mb-4 flex items-center justify-between gap-4">
							<h3 className="font-bold text-slate-900 dark:text-white">Org chart</h3>
							<button
								type="button"
								onClick={() => void runGenerateOrg()}
								disabled={busy}
								className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 dark:border-slate-600 dark:text-slate-200 disabled:opacity-50"
							>
								{initial.orgChart.length ? "Regenerate" : "Generate org chart"}
							</button>
						</div>
						{initial.orgChart.length === 0 ? (
							<div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center dark:border-slate-600">
								<p className="text-slate-600 dark:text-slate-400">
									No org chart yet. Generate one to see departments and buyers.
								</p>
								<button
									type="button"
									onClick={() => void runGenerateOrg()}
									disabled={busy}
									className="mt-4 rounded-full bg-gradient-to-r from-indigo-600 to-cyan-600 px-6 py-2.5 text-sm font-semibold text-white"
								>
									Generate org chart
								</button>
							</div>
						) : (
							<>
								<div className="space-y-4">
									{orgRoots.map((root) => {
										const name = String(root.department_name);
										const gold = Boolean(root.budget_owner);
										const kids = childrenOf(name);
										return (
											<div
												key={String(root.id)}
												className={`rounded-2xl border bg-white/85 p-4 dark:bg-slate-950/50 ${
													gold
														? "border-amber-400 ring-2 ring-amber-300/60 dark:border-amber-500 dark:ring-amber-700/50"
														: "border-white/50 dark:border-white/10"
												}`}
											>
												<h4 className="font-bold text-slate-900 dark:text-white">
													{name}
												</h4>
												<p className="text-sm text-slate-600 dark:text-slate-300">
													{String(root.head_of_department)} —{" "}
													{String(root.head_title)}
												</p>
												<p className="mt-2 text-sm text-slate-500">
													{String(root.relevance_to_govtech)}
												</p>
												{kids.length > 0 && (
													<div className="mt-4 space-y-2 border-l-2 border-indigo-200 pl-4 dark:border-indigo-800">
														{kids.map((ch) => (
															<div
																key={String(ch.id)}
																className={`rounded-xl border p-3 ${
																	ch.budget_owner
																		? "border-amber-400 bg-amber-50/50 dark:border-amber-600 dark:bg-amber-950/20"
																		: "border-slate-200/80 dark:border-slate-700"
																}`}
															>
																<p className="font-semibold text-slate-900 dark:text-white">
																	{String(ch.department_name)}
																</p>
																<p className="text-xs text-slate-600">
																	{String(ch.head_of_department)} —{" "}
																	{String(ch.head_title)}
																</p>
																<p className="mt-1 text-xs text-slate-500">
																	{String(ch.relevance_to_govtech)}
																</p>
															</div>
														))}
													</div>
												)}
											</div>
										);
									})}
								</div>
								<div className="mt-10 overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-700">
									<table className="min-w-full text-left text-sm">
										<thead className="bg-slate-50 dark:bg-slate-900/80">
											<tr>
												<th className="p-3 font-semibold">Department</th>
												<th className="p-3 font-semibold">Head</th>
												<th className="p-3 font-semibold">Title</th>
												<th className="p-3 font-semibold">Budget owner</th>
												<th className="p-3 font-semibold">Relevance</th>
											</tr>
										</thead>
										<tbody>
											{initial.orgChart.map((r) => (
												<tr
													key={String(r.id)}
													className="border-t border-slate-100 dark:border-slate-800"
												>
													<td className="p-3">{String(r.department_name)}</td>
													<td className="p-3">{String(r.head_of_department)}</td>
													<td className="p-3">{String(r.head_title)}</td>
													<td className="p-3">{r.budget_owner ? "Yes" : "No"}</td>
													<td className="p-3 text-slate-600">
														{String(r.relevance_to_govtech)}
													</td>
												</tr>
											))}
										</tbody>
									</table>
								</div>
							</>
						)}
					</div>
				)}

				{tab === "signals" && (
					<div>
						<div className="mb-4 flex flex-wrap items-center justify-between gap-3">
							<div className="flex flex-wrap gap-2">
								{[
									"all",
									"leadership_change",
									"budget_approved",
									"rfp_published",
									"strategic_plan",
									"news",
									"grant_awarded",
									"contract_expiring",
								].map((f) => (
									<button
										key={f}
										type="button"
										onClick={() => setSigFilter(f)}
										className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
											sigFilter === f
												? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
												: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
										}`}
									>
										{f.replace(/_/g, " ")}
									</button>
								))}
							</div>
							<button
								type="button"
								onClick={() => void runGenerateSignals()}
								disabled={busy}
								className="rounded-full bg-gradient-to-r from-indigo-600 to-cyan-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
							>
								Generate more signals
							</button>
						</div>
						<div className="space-y-4">
							{filteredSignals.map((s) => {
								const id = String(s.id);
								const open = expanded.has(id);
								return (
									<article
										key={id}
										className="rounded-xl border border-white/50 bg-white/80 p-4 dark:border-white/10 dark:bg-slate-950/50"
									>
										<div className="flex flex-wrap items-center gap-2">
											<span
												className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ring-1 ${signalTypeBadgeClass(String(s.signal_type))}`}
											>
												{String(s.signal_type).replace(/_/g, " ")}
											</span>
											<span className="text-xs text-slate-500">
												{formatSignalDate(String(s.published_date))}
											</span>
											<RelevanceDots score={Number(s.relevance_score)} />
										</div>
										<h4 className="mt-2 font-semibold text-slate-900 dark:text-white">
											{String(s.title)}
										</h4>
										<p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
											{String(s.summary)}
										</p>
										<button
											type="button"
											className="mt-2 text-sm font-semibold text-indigo-600 dark:text-cyan-400"
											onClick={() => {
												setExpanded((prev) => {
													const n = new Set(prev);
													if (n.has(id)) n.delete(id);
													else n.add(id);
													return n;
												});
											}}
										>
											{open ? "Hide" : "Why this matters"} ▾
										</button>
										{open && (
											<p className="mt-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-700 dark:bg-slate-900/80 dark:text-slate-200">
												{String(s.summary)}
											</p>
										)}
									</article>
								);
							})}
						</div>
					</div>
				)}

				{tab === "contacts" && (
					<div>
						{initial.contacts.length === 0 ? (
							<div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center dark:border-slate-600">
								<p className="text-slate-600 dark:text-slate-400">
									Contacts coming soon — we are building verified contact data.
								</p>
							</div>
						) : (
							<div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-700">
								<table className="min-w-full text-left text-sm">
									<thead className="bg-slate-50 dark:bg-slate-900/80">
										<tr>
											<th className="p-3 font-semibold">Name</th>
											<th className="p-3 font-semibold">Title</th>
											<th className="p-3 font-semibold">Department</th>
											<th className="p-3 font-semibold">Tags</th>
											<th className="p-3 font-semibold">Notes</th>
										</tr>
									</thead>
									<tbody>
										{initial.contacts.map((c) => (
											<tr
												key={String(c.id)}
												className="border-t border-slate-100 dark:border-slate-800"
											>
												<td className="p-3 font-medium">{String(c.name)}</td>
												<td className="p-3">{str(c.title)}</td>
												<td className="p-3">{str(c.department)}</td>
												<td className="p-3">
													<div className="flex flex-wrap gap-1">
														{c.economic_buyer ? (
															<span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
																Economic buyer
															</span>
														) : null}
														{c.champion_profile ? (
															<span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-900 dark:bg-blue-950/60 dark:text-blue-200">
																Champion profile
															</span>
														) : null}
													</div>
												</td>
												<td className="p-3 text-slate-600">{str(c.notes)}</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						)}
					</div>
				)}
			</div>
		</div>
	);
}
