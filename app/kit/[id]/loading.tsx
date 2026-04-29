import SiteBackground from "@/components/SiteBackground";
import SiteHeader from "@/components/SiteHeader";

export default function KitLoading() {
	return (
		<SiteBackground>
			<SiteHeader />
			<main className="mx-auto max-w-3xl px-6 py-10 sm:py-14">
				<div className="h-9 max-w-xl animate-pulse rounded-lg bg-slate-200/90 dark:bg-slate-700/80" />
				<div className="mt-3 h-5 max-w-md animate-pulse rounded bg-slate-200/80 dark:bg-slate-700/60" />
				<div className="mt-12 h-48 animate-pulse rounded-2xl border border-white/40 bg-white/50 dark:border-white/10 dark:bg-slate-900/40" />
			</main>
		</SiteBackground>
	);
}
