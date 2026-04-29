import type { Metadata } from "next";
import { notFound } from "next/navigation";
import IntelligenceCityClient from "@/components/IntelligenceCityClient";
import SiteBackground from "@/components/SiteBackground";
import SiteHeader from "@/components/SiteHeader";
import { fetchCityIntelligencePage } from "@/lib/fetch-city-intelligence-page";

export const dynamic = "force-dynamic";

type Props = {
	params: Promise<{ cityId: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { cityId } = await params;
	const data = await fetchCityIntelligencePage(cityId);
	if (!data) {
		return { title: "City not found | Civic Foundry" };
	}
	const name = String(data.city.city_name ?? "City");
	const st = data.city.state != null && String(data.city.state) !== ""
		? `, ${data.city.state}`
		: "";
	return {
		title: `${name}${st} | Intelligence | Civic Foundry`,
		description: `Buying signals, org chart, and contacts for ${name}.`,
	};
}

export default async function CityIntelligencePage({ params }: Props) {
	const { cityId } = await params;
	const initial = await fetchCityIntelligencePage(cityId);
	if (!initial) {
		notFound();
	}

	return (
		<SiteBackground>
			<SiteHeader />
			<IntelligenceCityClient cityId={cityId} initial={initial} />
		</SiteBackground>
	);
}
