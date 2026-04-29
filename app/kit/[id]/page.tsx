import type { Metadata } from "next";
import Link from "next/link";
import KitResultsView from "@/components/KitResultsView";
import SiteBackground from "@/components/SiteBackground";
import SiteHeader from "@/components/SiteHeader";
import { fetchKitBundle } from "@/lib/kit-bundle";

export const dynamic = "force-dynamic";

type Props = {
	params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { id } = await params;
	const short = id.length > 8 ? `${id.slice(0, 8)}…` : id;
	// Avoid a second DB round-trip here (page already loads the bundle).
	return {
		title: `Demo Kit (${short}) | Civic Foundry`,
		description:
			"Review your demo kit artifacts: dataset, API schema, and architecture notes.",
	};
}

export default async function KitRequestPage({ params }: Props) {
	const { id } = await params;

	let bundle: Awaited<ReturnType<typeof fetchKitBundle>> = null;
	try {
		bundle = await fetchKitBundle(id);
	} catch {
		return (
			<SiteBackground>
				<SiteHeader />
				<div className="flex min-h-[60vh] flex-col items-center justify-center px-6">
					<p className="text-slate-600 dark:text-slate-400">
						Something went wrong loading this kit.
					</p>
					<Link
						href="/"
						className="mt-6 inline-flex rounded-full bg-gradient-to-r from-indigo-600 to-cyan-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25"
					>
						Back to home
					</Link>
				</div>
			</SiteBackground>
		);
	}

	if (!bundle) {
		return (
			<SiteBackground>
				<SiteHeader />
				<div className="flex min-h-[60vh] flex-col items-center justify-center px-6">
					<h1 className="text-xl font-bold text-slate-900 dark:text-white">
						Kit not found
					</h1>
					<p className="mt-2 max-w-sm text-center text-slate-600 dark:text-slate-400">
						This link may be wrong or the request was removed.
					</p>
					<Link
						href="/"
						className="mt-8 inline-flex rounded-full bg-gradient-to-r from-indigo-600 to-cyan-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25"
					>
						Back to home
					</Link>
				</div>
			</SiteBackground>
		);
	}

	return <KitResultsView initial={bundle} />;
}
