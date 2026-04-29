import type { Metadata } from "next";
import BuildIntakeForm from "@/components/BuildIntakeForm";
import SiteBackground from "@/components/SiteBackground";
import SiteHeader from "@/components/SiteHeader";

export const metadata: Metadata = {
	title: "Build your demo kit | Civic Foundry",
	description:
		"Multi-step intake to scope your city demo kit, stakeholders, and complexity.",
};

type BuildPageProps = {
	searchParams?: Promise<{ cityId?: string }>;
};

export default async function BuildPage({ searchParams }: BuildPageProps) {
	const sp = searchParams ? await searchParams : {};
	const raw = sp.cityId;
	const initialCityId =
		typeof raw === "string" && raw.trim() ? raw.trim() : null;

	return (
		<SiteBackground>
			<SiteHeader />
			<main className="mx-auto max-w-2xl px-6 py-10 sm:py-14">
				<h1 className="text-center text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
					Build your demo kit
				</h1>
				<p className="mx-auto mt-3 max-w-lg text-center text-slate-600 dark:text-slate-400">
					Answer a few questions so we can tailor datasets, APIs, and collateral
					to your city and buyers.
				</p>
				<div className="mt-10">
					<BuildIntakeForm initialCityId={initialCityId} />
				</div>
			</main>
		</SiteBackground>
	);
}
