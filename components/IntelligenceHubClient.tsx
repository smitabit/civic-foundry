"use client";

import WaitlistCta from "@/components/WaitlistCta";
import Link from "next/link";
import { useCallback, useState } from "react";
import type { GlobalSignalFeedItem } from "@/lib/fetch-global-signal-feed";
import {
	formatSignalDate,
	formatSignalTypeLabel,
	priorityBadgeClass,
	signalTypeBadgeClass,
} from "@/lib/intelligence-ui";

type CityMini = { id: string; city_name?: string; state?: string | null };

type WatchRow = {
	id: string;
	city_id: string;
	use_case: string;
	priority: string;
	city?: CityMini | null;
	recent_signals: Record<string, unknown>[];
	signals_this_week: number;
};

type SignalRow = GlobalSignalFeedItem;

function RelevanceDots({ score }: { score: number }) {
	const n = Math.min(10, Math.max(1, Math.round(score)));
	return (
		<div className="flex gap-0.5" title={`${n}/10`}>
			{Array.from({ length: 10 }, (_, i) => (
				<span
					key={i}
					className={`size-1.5 rounded-full ${i < n ? "bg-indigo-500" : "bg-slate-200 dark:bg-slate-600"}`}
				/>
			))}
		</div>
	);
}

function SignalFeedItem({ s }: { s: SignalRow }) {
	const city = s.city;
	const place =
		city?.city_name && city?.state
			? `${city.city_name}, ${city.state}`
			: city?.city_name ?? "City";
	return (
		<article className="rounded-xl border border-white/50 bg-white/80 p-4 shadow-sm backdrop-blur-sm dark:border-white/10 dark:bg-slate-950/50">
			<div className="flex flex-wrap items-center gap-2">
				<span
					className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${signalTypeBadgeClass(s.signal_type)}`}
				>
					{formatSignalTypeLabel(s.signal_type)}
				</span>
				<span className="text-xs font-medium text-slate-500 dark:text-slate-400">
					{place}
				</span>
				<span className="text-xs text-slate-400">
					{formatSignalDate(s.published_date, s.summary)}
				</span>
				<RelevanceDots score={s.relevance_score} />
			</div>
			<h3 className="mt-2 font-semibold text-slate-900 dark:text-white">
				{s.title}
			</h3>
			<p className="mt-1 text-sm text-slate-600 dark:text-slate-300 line-clamp-3">
				{s.summary}
			</p>
			{s.source_url ? (
				<a
					href={s.source_url}
					target="_blank"
					rel="noopener noreferrer"
					className="mt-2 inline-flex text-xs font-semibold text-indigo-600 hover:underline dark:text-cyan-400"
				>
					Source →
				</a>
			) : null}
		</article>
	);
}

type Props = {
	initialSignalFeed: SignalRow[];
};

export default function IntelligenceHubClient({ initialSignalFeed }: Props) {
	const [email, setEmail] = useState("");
	const [loading, setLoading] = useState(false);
	const [watchlist, setWatchlist] = useState<WatchRow[]>([]);
	const [loadError, setLoadError] = useState<string | null>(null);

	const [modalOpen, setModalOpen] = useState(false);
	const [cities, setCities] = useState<{ id: string; city_name: string; state: string | null }[]>(
		[]
	);
	const [modalCity, setModalCity] = useState("");
	const [modalUseCase, setModalUseCase] = useState("");
	const [modalPriority, setModalPriority] = useState<"high" | "medium" | "low">("medium");
	const [modalEmail, setModalEmail] = useState("");
	const [modalBusy, setModalBusy] = useState(false);
	const [modalError, setModalError] = useState<string | null>(null);

	const loadWatchlist = useCallback(async (emailOverride?: string) => {
		const addr = (emailOverride ?? email).trim();
		if (!addr) return;
		setLoading(true);
		setLoadError(null);
		try {
			const res = await fetch(
				`/api/watchlist?founder_email=${encodeURIComponent(addr)}`
			);
			const data = (await res.json()) as {
				ok?: boolean;
				watchlist?: WatchRow[];
				error?: string;
			};
			if (!res.ok || !data.ok) {
				throw new Error(data.error ?? "Failed to load");
			}
			setWatchlist(data.watchlist ?? []);
		} catch (e) {
			setLoadError(e instanceof Error ? e.message : "Failed to load watchlist");
			setWatchlist([]);
		} finally {
			setLoading(false);
		}
	}, [email]);

	const openModal = useCallback(async () => {
		setModalError(null);
		setModalEmail(email.trim());
		setModalOpen(true);
		setModalBusy(true);
		try {
			const { getIntakeFormOptions } = await import("@/app/build/actions");
			const { cities: c } = await getIntakeFormOptions();
			setCities(c.map((x) => ({ id: x.id, city_name: x.city_name, state: x.state })));
		} catch {
			setCities([]);
		} finally {
			setModalBusy(false);
		}
	}, [email]);

	const submitWatchlist = useCallback(async () => {
		setModalError(null);
		if (!modalEmail.trim() || !modalCity || !modalUseCase.trim()) {
			setModalError("Email, city, and use case are required.");
			return;
		}
		setModalBusy(true);
		try {
			const res = await fetch("/api/watchlist", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					founder_email: modalEmail.trim(),
					city_id: modalCity,
					use_case: modalUseCase.trim(),
					priority: modalPriority,
				}),
			});
			const data = (await res.json()) as { ok?: boolean; error?: string };
			if (!res.ok || !data.ok) {
				throw new Error(data.error ?? "Save failed");
			}
			setModalOpen(false);
			const saved = modalEmail.trim();
			setEmail(saved);
			await loadWatchlist(saved);
		} catch (e) {
			setModalError(e instanceof Error ? e.message : "Save failed");
		} finally {
			setModalBusy(false);
		}
	}, [
		modalEmail,
		modalCity,
		modalUseCase,
		modalPriority,
		loadWatchlist,
	]);

	return (
		<>
			<div className="mx-auto max-w-6xl px-6 py-10 sm:py-14">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
							Market Intelligence
						</h1>
						<p className="mt-2 max-w-2xl text-slate-600 dark:text-slate-400">
							Track buying signals, org charts, and budget cycles for your target
							cities
						</p>
					</div>
					<button
						type="button"
						onClick={() => void openModal()}
						className="inline-flex shrink-0 justify-center rounded-full bg-gradient-to-r from-indigo-600 to-cyan-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25"
					>
						Add city to watchlist
					</button>
				</div>

				<div className="mt-10 grid gap-10 lg:grid-cols-2">
					<section>
						<h2 className="text-lg font-bold text-slate-900 dark:text-white">
							Your watchlist
						</h2>
						<p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
							Enter your email to load saved cities.
						</p>
						<div className="mt-4 flex flex-col gap-2 sm:flex-row">
							<input
								type="email"
								value={email}
								onChange={(e) => setEmail(e.target.value)}
								placeholder="you@company.com"
								className="w-full rounded-xl border border-slate-200/90 bg-white/90 px-4 py-2.5 text-sm dark:border-slate-600 dark:bg-slate-900/60"
							/>
							<button
								type="button"
								onClick={() => void loadWatchlist()}
								disabled={loading}
								className="rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white dark:bg-white dark:text-slate-900 disabled:opacity-50"
							>
								{loading ? "Loading…" : "Load watchlist"}
							</button>
						</div>
						{loadError && (
							<p className="mt-3 text-sm text-red-600" role="alert">
								{loadError}
							</p>
						)}

						<div className="mt-8 space-y-4">
							{watchlist.map((w) => {
									const c = w.city;
									const label =
										c?.city_name && c?.state
											? `${c.city_name}, ${c.state}`
											: c?.city_name ?? "City";
									return (
										<div
											key={w.id}
											className="rounded-2xl border border-white/50 bg-white/85 p-5 shadow-md backdrop-blur-sm dark:border-white/10 dark:bg-slate-950/50"
										>
											<div className="flex flex-wrap items-start justify-between gap-2">
												<div>
													<h3 className="font-bold text-slate-900 dark:text-white">
														{label}
													</h3>
													<p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
														{w.use_case}
													</p>
												</div>
												<span
													className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ${priorityBadgeClass(w.priority)}`}
												>
													{w.priority}
												</span>
											</div>
											<p className="mt-3 text-xs text-slate-500">
												New signals this week:{" "}
												<span className="font-semibold text-slate-800 dark:text-slate-200">
													{w.signals_this_week}
												</span>
											</p>
											<div className="mt-4 flex flex-wrap gap-2">
												<Link
													href={`/intelligence/${w.city_id}`}
													className="inline-flex rounded-full border border-slate-300/90 px-4 py-2 text-sm font-semibold text-slate-800 dark:border-slate-600 dark:text-slate-100"
												>
													View intelligence
												</Link>
												<Link
													href={`/build?cityId=${w.city_id}`}
													className="inline-flex rounded-full bg-gradient-to-r from-indigo-600 to-cyan-600 px-4 py-2 text-sm font-semibold text-white"
												>
													Build demo kit
												</Link>
											</div>
										</div>
									);
								})}
							{email && !loading && watchlist.length === 0 && !loadError && (
								<p className="text-sm text-slate-500">No cities on your watchlist yet.</p>
							)}
						</div>
					</section>

					<section>
						<h2 className="text-lg font-bold text-slate-900 dark:text-white">
							Latest buying signals
						</h2>
						<p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
							10 most recent signals across focus cities.
						</p>
						<div className="mt-6 space-y-4">
							{initialSignalFeed.map((s) => (
								<SignalFeedItem key={s.id} s={s} />
							))}
							{initialSignalFeed.length === 0 && (
								<p className="text-sm text-slate-500">No signals yet.</p>
							)}
						</div>
						<div className="mt-6 flex justify-center">
							<WaitlistCta source="intelligence_hub" />
						</div>
					</section>
				</div>
			</div>

			{modalOpen && (
				<div
					className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
					role="dialog"
					aria-modal="true"
					onClick={(e) => {
						if (e.target === e.currentTarget) setModalOpen(false);
					}}
				>
					<div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-white/50 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-slate-950">
						<h3 className="text-lg font-bold text-slate-900 dark:text-white">
							Add city to watchlist
						</h3>
						<div className="mt-4 space-y-4">
							<label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
								Email
								<input
									type="email"
									value={modalEmail}
									onChange={(e) => setModalEmail(e.target.value)}
									className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
								/>
							</label>
							<label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
								City
								<select
									value={modalCity}
									onChange={(e) => setModalCity(e.target.value)}
									disabled={modalBusy}
									className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
								>
									<option value="">Select a city</option>
									{cities.map((c) => (
										<option key={c.id} value={c.id}>
											{c.state ? `${c.city_name}, ${c.state}` : c.city_name}
										</option>
									))}
								</select>
							</label>
							<label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
								Use case
								<input
									type="text"
									value={modalUseCase}
									onChange={(e) => setModalUseCase(e.target.value)}
									className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
								/>
							</label>
							<fieldset>
								<legend className="text-sm font-medium text-slate-700 dark:text-slate-300">
									Priority
								</legend>
								<div className="mt-2 flex gap-4">
									{(["high", "medium", "low"] as const).map((p) => (
										<label key={p} className="flex items-center gap-2 text-sm capitalize">
											<input
												type="radio"
												name="prio"
												checked={modalPriority === p}
												onChange={() => setModalPriority(p)}
											/>
											{p}
										</label>
									))}
								</div>
							</fieldset>
						</div>
						{modalError && (
							<p className="mt-3 text-sm text-red-600">{modalError}</p>
						)}
						<div className="mt-6 flex justify-end gap-2">
							<button
								type="button"
								onClick={() => setModalOpen(false)}
								className="rounded-full px-4 py-2 text-sm font-semibold text-slate-600"
							>
								Cancel
							</button>
							<button
								type="button"
								onClick={() => void submitWatchlist()}
								disabled={modalBusy}
								className="rounded-full bg-gradient-to-r from-indigo-600 to-cyan-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
							>
								{modalBusy ? "Saving…" : "Save"}
							</button>
						</div>
					</div>
				</div>
			)}
		</>
	);
}
