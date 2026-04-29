import type { Metadata } from "next";
import IntelligenceHubClient from "@/components/IntelligenceHubClient";
import SiteBackground from "@/components/SiteBackground";
import SiteHeader from "@/components/SiteHeader";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
	title: "Market Intelligence | Civic Foundry",
	description:
		"Track buying signals, org charts, and budget cycles for your target cities.",
};

export default function IntelligencePage() {
	return (
		<SiteBackground>
			<SiteHeader />
			<IntelligenceHubClient />
		</SiteBackground>
	);
}
