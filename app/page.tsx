import SiteBackground from "@/components/SiteBackground";
import SiteHeader from "@/components/SiteHeader";
import WaitlistCta from "@/components/WaitlistCta";
import Link from "next/link";

const FEATURES = [
	{
		title: "City Intelligence",
		description:
			"Org charts, budget cycles, and buying signals for your target cities.",
		href: "/intelligence",
		icon: "🗺️",
	},
	{
		title: "Demo Kit Builder",
		description:
			"City-specific synthetic data and API schemas built for your demos.",
		href: "/build",
		icon: "⚡",
	},
	{
		title: "Pilot Readiness",
		description:
			"Champion maps and pilot briefs your internal contact can circulate.",
		href: "/build",
		icon: "📋",
	},
] as const;

const featureCardClass =
	"rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition-all hover:border-indigo-200 hover:shadow-md hover:shadow-indigo-500/5";

export default function Home() {
	return (
		<SiteBackground>
			<SiteHeader />
			<div className="mx-auto max-w-6xl px-6 pb-10 pt-10 sm:pb-14 sm:pt-12">
				<section className="mx-auto w-full max-w-5xl text-center">
					<h1 className="bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-800 bg-clip-text text-5xl font-extrabold tracking-tight text-transparent sm:text-7xl dark:from-white dark:via-slate-100 dark:to-cyan-200">
						Everything You Need to Win a Pilot
					</h1>
					<p className="mx-auto mt-6 max-w-3xl text-lg leading-relaxed text-slate-600 dark:text-slate-300 sm:text-xl sm:leading-relaxed">
						Civic Foundry generates complete demo and readiness kits tailored to
						your target city in days, not months.
					</p>
					<div className="mt-8 flex justify-center">
						<WaitlistCta source="homepage" size="lg" />
					</div>
				</section>
			</div>

			<section className="border-t border-slate-200/90 bg-white text-slate-900">
				<div className="mx-auto max-w-6xl px-6 py-12 sm:py-16">
					<div className="mx-auto max-w-5xl text-center">
						<p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
							What you get
						</p>
						<h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
							Three tools, one workflow
						</h2>
					</div>

					<div className="mx-auto mt-12 grid max-w-5xl gap-5 sm:grid-cols-2 lg:grid-cols-3">
						{FEATURES.map((feature) => (
							<Link
								key={feature.title}
								href={feature.href}
								className={`group ${featureCardClass} text-left`}
							>
								<div className="inline-flex size-10 items-center justify-center rounded-xl bg-indigo-50 text-xl ring-1 ring-indigo-100">
									{feature.icon}
								</div>
								<h3 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-indigo-700">
									{feature.title}
								</h3>
								<p className="mt-2 text-sm leading-relaxed text-slate-600">
									{feature.description}
								</p>
								<span className="mt-4 inline-flex text-sm font-semibold text-indigo-600">
									Explore →
								</span>
							</Link>
						))}
					</div>
				</div>
			</section>
		</SiteBackground>
	);
}
