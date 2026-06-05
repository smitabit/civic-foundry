"use client";

import { useCallback, useState } from "react";

type Props = {
	/** Where the signup came from, e.g. intelligence_hub, city_signals */
	source: string;
	cityId?: string;
	className?: string;
	size?: "default" | "lg";
};

const WAITLIST_URL = process.env.NEXT_PUBLIC_WAITLIST_URL?.trim();

export default function WaitlistCta({ source, cityId, className = "", size = "default" }: Props) {
	const [open, setOpen] = useState(false);
	const [email, setEmail] = useState("");
	const [busy, setBusy] = useState(false);
	const [done, setDone] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const submit = useCallback(async () => {
		const addr = email.trim();
		if (!addr) {
			setError("Enter your email.");
			return;
		}
		setBusy(true);
		setError(null);
		try {
			const res = await fetch("/api/waitlist", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					email: addr,
					source,
					...(cityId ? { city_id: cityId } : {}),
				}),
			});
			const data = (await res.json()) as { ok?: boolean; error?: string };
			if (!res.ok || !data.ok) {
				throw new Error(data.error ?? "Could not join waitlist");
			}
			setDone(true);
		} catch (e) {
			setError(e instanceof Error ? e.message : "Could not join waitlist");
		} finally {
			setBusy(false);
		}
	}, [email, source, cityId]);

	const buttonClass =
		size === "lg"
			? "rounded-full bg-gradient-to-r from-indigo-600 to-cyan-600 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-indigo-500/25 transition-all hover:from-indigo-700 hover:to-cyan-700 sm:px-10 sm:py-4 sm:text-lg"
			: "rounded-full border border-indigo-200 bg-indigo-50 px-5 py-2.5 text-sm font-semibold text-indigo-800 transition-colors hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200 dark:hover:bg-indigo-950";

	if (WAITLIST_URL) {
		return (
			<a
				href={WAITLIST_URL}
				target="_blank"
				rel="noopener noreferrer"
				className={`inline-flex ${buttonClass} ${className}`}
			>
				Want more? Join our waitlist
			</a>
		);
	}

	return (
		<>
			<button
				type="button"
				onClick={() => {
					setOpen(true);
					setDone(false);
					setError(null);
				}}
				className={`${buttonClass} ${className}`}
			>
				Want more? Join our waitlist
			</button>

			{open && (
				<div
					className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
					role="dialog"
					aria-modal="true"
					aria-labelledby="waitlist-title"
					onClick={(e) => {
						if (e.target === e.currentTarget) setOpen(false);
					}}
				>
					<div className="w-full max-w-md rounded-2xl border border-white/50 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-slate-950">
						<h3
							id="waitlist-title"
							className="text-lg font-bold text-slate-900 dark:text-white"
						>
							Join the waitlist
						</h3>
						<p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
							Get more cities, deeper signals, and early access as we expand.
						</p>
						{done ? (
							<p className="mt-4 text-sm font-medium text-emerald-700 dark:text-emerald-300">
								You&apos;re on the list — we&apos;ll be in touch.
							</p>
						) : (
							<>
								<label className="mt-4 block text-sm font-medium text-slate-700 dark:text-slate-300">
									Email
									<input
										type="email"
										value={email}
										onChange={(e) => setEmail(e.target.value)}
										placeholder="you@company.com"
										className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
									/>
								</label>
								{error && (
									<p className="mt-2 text-sm text-red-600" role="alert">
										{error}
									</p>
								)}
							</>
						)}
						<div className="mt-6 flex justify-end gap-2">
							<button
								type="button"
								onClick={() => setOpen(false)}
								className="rounded-full px-4 py-2 text-sm font-semibold text-slate-600"
							>
								{done ? "Close" : "Cancel"}
							</button>
							{!done && (
								<button
									type="button"
									onClick={() => void submit()}
									disabled={busy}
									className="rounded-full bg-gradient-to-r from-indigo-600 to-cyan-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
								>
									{busy ? "Joining…" : "Join waitlist"}
								</button>
							)}
						</div>
					</div>
				</div>
			)}
		</>
	);
}
