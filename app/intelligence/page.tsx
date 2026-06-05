import type { Metadata } from "next";
import IntelligenceHubClient from "@/components/IntelligenceHubClient";
import SiteBackground from "@/components/SiteBackground";
import SiteHeader from "@/components/SiteHeader";
import {
	fetchGlobalSignalFeed,
	type GlobalSignalFeedItem,
} from "@/lib/fetch-global-signal-feed";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
	title: "Market Intelligence | Civic Foundry",
	description:
		"Track buying signals, org charts, and budget cycles for your target cities.",
};

export default async function IntelligencePage() {
	let initialSignalFeed: GlobalSignalFeedItem[] = [];
	try {
		initialSignalFeed = await fetchGlobalSignalFeed(10);
	} catch {
		initialSignalFeed = [];
	}

	return (
		<SiteBackground>
			<SiteHeader />
			<IntelligenceHubClient initialSignalFeed={initialSignalFeed} />
		</SiteBackground>
	);
}
