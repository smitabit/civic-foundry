import DemoKitCTA from "@/components/DemoKitCTA";
import SiteBackground from "@/components/SiteBackground";
import SiteHeader from "@/components/SiteHeader";

export default function Home() {
	return (
		<SiteBackground>
			<SiteHeader />
			<main className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center px-6 py-16 sm:py-24">
				<section className="mx-auto max-w-5xl text-center">
					<p className="inline-flex rounded-full border border-indigo-200/80 bg-indigo-50/90 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-800 shadow-sm dark:border-indigo-500/30 dark:bg-indigo-950/50 dark:text-indigo-200">
						GovTech demo kits
					</p>
					<h1 className="mt-6 bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-800 bg-clip-text text-5xl font-extrabold tracking-tight text-transparent sm:text-7xl dark:from-white dark:via-slate-100 dark:to-cyan-200">
						Everything You Need to Win a Pilot
					</h1>
					<p className="mx-auto mt-8 max-w-3xl text-lg leading-relaxed text-slate-600 dark:text-slate-300 sm:text-2xl sm:leading-relaxed">
						Civic Foundry generates complete demo and readiness kits tailored to
						your target city in days, not months.
					</p>
					<div className="mt-12">
						<DemoKitCTA />
					</div>
				</section>
			</main>
		</SiteBackground>
	);
}
