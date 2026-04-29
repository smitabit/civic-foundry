import DemoKitCTA from "@/components/DemoKitCTA";
import SiteBackground from "@/components/SiteBackground";
import SiteHeader from "@/components/SiteHeader";

export default function Home() {
	return (
		<SiteBackground>
			<SiteHeader />
			<main className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-4xl flex-col justify-center px-6 py-16 sm:py-24">
				<div className="mx-auto w-full max-w-2xl text-center sm:text-left">
					<p className="inline-flex rounded-full border border-indigo-200/80 bg-indigo-50/90 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-800 shadow-sm dark:border-indigo-500/30 dark:bg-indigo-950/50 dark:text-indigo-200">
						GovTech demo kits
					</p>
					<h1 className="mt-6 bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-800 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-6xl dark:from-white dark:via-slate-100 dark:to-cyan-200">
						Civic Foundry
					</h1>
					<p className="mt-5 text-lg leading-relaxed text-slate-600 dark:text-slate-300 sm:text-xl">
						Generate demo-ready data kits for specific cities and use cases —
						synthetic data, API shapes, and architecture you can show buyers.
					</p>
					<DemoKitCTA />
				</div>
			</main>
		</SiteBackground>
	);
}
