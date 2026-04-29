import type { ReactNode } from "react";

/**
 * Soft gradient + grid mesh used across marketing, intake, and kit pages.
 */
export default function SiteBackground({ children }: { children: ReactNode }) {
	return (
		<div className="relative min-h-screen bg-gradient-to-b from-slate-50 via-white to-cyan-50/50 text-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-cyan-950/25 dark:text-slate-100">
			<div
				className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(148,163,184,0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.07)_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] dark:bg-[linear-gradient(to_right,rgba(148,163,184,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.06)_1px,transparent_1px)]"
				aria-hidden
			/>
			<div
				className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[min(100%,48rem)] -translate-x-1/2 rounded-full bg-gradient-to-r from-indigo-400/25 via-cyan-400/20 to-teal-400/25 blur-3xl dark:from-indigo-500/15 dark:via-cyan-500/10 dark:to-teal-500/15"
				aria-hidden
			/>
			<div className="relative z-10">{children}</div>
		</div>
	);
}
